// src/content/core/ExtensionController.ts

import { EventBus } from './EventBus';
import { ConfigManager } from './ConfigManager';
import { GridDetector } from '../detection/GridDetector';
import { GridManager } from '../detection/GridManager';
import { ContentFingerprint } from '../detection/ContentFingerprint';
import { DOMObserver, MutationEventPayload } from '../detection/DOMObserver';
import { MessageHandler } from '../messaging/MessageHandler';
import { ElementEffects } from '../ui/ElementEffects';
import { CONTENT_EVENTS, MESSAGE_TYPES } from '../../shared/constants';
import { GridStructure, GridChild } from '../../shared/types/content';

export class ExtensionController {
  private eventBus: EventBus;
  private configManager: ConfigManager;
  private domObserver: DOMObserver;
  private gridDetector: GridDetector;
  private gridManager: GridManager;
  private contentFingerprint: ContentFingerprint;
  private messageHandler: MessageHandler;
  private elementEffects: ElementEffects;
  private isEnabled: boolean;
  private analysisTimeout: number | null;
  private elementsAnalyzedInCurrentCycle: Map<string, { id: string; element: HTMLElement; wasHidden: boolean }>;

  constructor() {
    this.isEnabled = false;
    this.analysisTimeout = null;
    this.eventBus = new EventBus();
    this.configManager = new ConfigManager();
    this.gridDetector = new GridDetector();
    this.gridManager = new GridManager();
    this.domObserver = new DOMObserver(this.eventBus);
    this.messageHandler = new MessageHandler();
    this.elementEffects = new ElementEffects();
    this.contentFingerprint = new ContentFingerprint();
    this.elementsAnalyzedInCurrentCycle = new Map();

    this.setupEventListeners();
    this.setupMessageHandlers();
  }

  public async initialize(): Promise<void> {
    await this.configManager.loadConfig();
    this.configManager.setActiveConfig(window.location.href);
    this.enable();
  }

  public enable(): void {
    if (this.isEnabled) return;
    this.isEnabled = true;
    console.log("Content script enabled, DOM is ready.");
    const tagsToIgnore = this.configManager.getTagsToIgnore();
    this.gridManager.setTagsToIgnore(tagsToIgnore);
    
    // THE REFACTOR: The `enable` method now has a clear, sequential flow.
    // 1. Run the analysis on the content that exists right now.
    this.runAnalysisPipeline();
    // 2. ONLY THEN, start the observer to listen for future changes.
    this.domObserver.start();
  }

  public disable(): void {
    if (!this.isEnabled) return;
    this.isEnabled = false;
    this.domObserver.stop();
    this.elementEffects.restoreAllElements();
    this.gridManager.reset();
    this.contentFingerprint.clear();
  }

  private setupMessageHandlers(): void {
    this.messageHandler.onToggleExtension = (data) => data.enabled ? this.enable() : this.disable();
    this.messageHandler.onHideGridChildren = (elementIdsToHide: string[]) => this.handleHideGridChildren(elementIdsToHide);
    this.messageHandler.onUrlChanged = (url: string) => this.handleUrlChanged(url);
  }

  private setupEventListeners(): void {
    // THE REFACTOR: The event listener's job is now incredibly simple:
    // When the DOM mutates, just run the analysis pipeline again.
    this.eventBus.on(CONTENT_EVENTS.DOM_MUTATED, (payload: MutationEventPayload) => {
      this.runAnalysisPipeline();
    });
  }
  
  private async handleUrlChanged(url: string): Promise<void> {
    if (this.analysisTimeout) clearTimeout(this.analysisTimeout);
    this.gridManager.reset();
    this.configManager.setActiveConfig(url);
    const tagsToIgnore = this.configManager.getTagsToIgnore();
    this.gridManager.setTagsToIgnore(tagsToIgnore);
  }

  /**
   * THE REFACTOR: The unified, agnostic pipeline. It has ONE job: analyze the
   * current state of the DOM against its memory and process what's new.
   * It no longer knows or cares if it's the "initial run".
   */
  private runAnalysisPipeline(): void {
    if (!this.isEnabled) return;

    // The old `handleDOMMutation` logic is now the one true pipeline.
    const previousGrids = this.gridManager.getAllGrids().map(grid => ({
      id: grid.id,
      childrenData: new Map(grid.children.map(child => [child.id, child.text])),
    }));

    this.gridManager.findAllGridContainers();
    const currentGrids = this.gridManager.getAllGrids();
    const childrenToAnalyze: GridChild[] = [];

    for (const grid of currentGrids) {
      // Find what's new or changed compared to the previous state.
      const previousGrid = previousGrids.find(p => p.id === grid.id);
      const candidates = !previousGrid
        ? grid.children // If the grid is new, all its children are candidates.
        : grid.children.filter(c => {
            const previousText = previousGrid.childrenData.get(c.id);
            // A child is a candidate if it's new OR its text has changed.
            return previousText === undefined || previousText !== c.text;
          });

      // Process only the candidates.
      for (const child of candidates) {
        if (!child.element) continue;
        
        // The check for `!checkFingerprintExists` handles both initial run (where cache is empty)
        // and subsequent runs correctly. The `isInitialRun` flag was redundant.
        if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }
    }
    
    if (childrenToAnalyze.length > 0) {
      console.log(`Found ${childrenToAnalyze.length} new/changed items to analyze.`);
      this.elementEffects.blurElements(childrenToAnalyze);

      // We clear and track elements for every cycle to manage the un-blurring process.
      this.elementsAnalyzedInCurrentCycle.clear();
      for (const child of childrenToAnalyze) {
          if (!child.element) continue;
          this.elementsAnalyzedInCurrentCycle.set(child.id, {
            id: child.id,
            element: child.element,
            wasHidden: (this.elementEffects.getElementState(child.element) as any).hidden === true
          });
      }

      const gridsToPackage = this.packageChildrenIntoGrids(childrenToAnalyze, currentGrids);
      const finalStructure = this.gridManager.packageGridsForAnalysis(gridsToPackage);
      this.sendGridForAnalysis(finalStructure);
      this.contentFingerprint.storeFingerprints(childrenToAnalyze.map(c => c.element!));
    }
  }

  private async handleHideGridChildren(elementIdsToHide: string[]): Promise<void> {
    if (!this.isEnabled) return;
    if (this.analysisTimeout) clearTimeout(this.analysisTimeout);
    
    // Clear blurs from ALL elements analyzed in this cycle.
    this.elementEffects.clearAllBlurs();

    const elementsToHide = elementIdsToHide.map(id => {
      // This mapping logic can be simplified by delegating to the GridManager
      const allGrids = this.gridManager.getAllGrids();
      for (const grid of allGrids) {
          const child = grid.children.find(c => c.id === id);
          if (child && child.element) return { id, element: child.element };
      }
      return null;
    }).filter(Boolean) as { id: string; element: HTMLElement }[];
    
    if (elementsToHide.length > 0) {
      this.contentFingerprint.markFingerprintsAsDeleted(elementsToHide.map(e => e.element));
      const hidingMethod = this.configManager.getHidingMethod();
      this.elementEffects.hideElements(elementsToHide, hidingMethod);
    }
  }

  private sendGridForAnalysis(gridStructure: GridStructure): void {
    if (gridStructure.grids.length > 0) {
      this.messageHandler.sendGridForAnalysis(gridStructure);
      this.analysisTimeout = window.setTimeout(() => {
        if (this.isEnabled) this.elementEffects.clearAllBlurs();
      }, 3000);
    }
  }

  private packageChildrenIntoGrids(children: GridChild[], allGrids: any[]): any[] {
    const gridsToPackageMap = new Map<string, { id: string, element: HTMLElement, children: GridChild[] }>();
    for (const child of children) {
        const gridId = child.id.split('c')[0];
        if (!gridsToPackageMap.has(gridId)) {
            const originalGrid = allGrids.find(g => g.id === gridId);
            if (originalGrid) {
                gridsToPackageMap.set(gridId, { id: gridId, element: originalGrid.element, children: [] });
            }
        }
        gridsToPackageMap.get(gridId)?.children.push(child);
    }
    return Array.from(gridsToPackageMap.values());
  }
}