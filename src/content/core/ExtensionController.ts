// src/content/core/ExtensionController.ts

import { EventBus } from './EventBus';
import { ConfigManager } from './ConfigManager';
import { GridDetector } from '../detection/GridDetector';
import { GridManager } from '../detection/GridManager';
import { ContentFingerprint } from '../detection/ContentFingerprint';
import { DOMObserver, MutationEventPayload } from '../detection/DOMObserver';
import { MessageHandler } from '../messaging/MessageHandler';
import { ElementEffects } from '../ui/ElementEffects';
import { CONTENT_EVENTS } from '../../shared/constants';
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
  private currentlyAnalyzedIds: Set<string> = new Set();

  constructor() {
    this.isEnabled = false;
    this.eventBus = new EventBus();
    this.configManager = new ConfigManager();
    this.gridDetector = new GridDetector();
    this.gridManager = new GridManager(this.gridDetector);
    this.contentFingerprint = new ContentFingerprint();
    this.domObserver = new DOMObserver(this.eventBus);
    this.messageHandler = new MessageHandler();
    this.elementEffects = new ElementEffects();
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
    this.gridDetector.setTagsToIgnore(tagsToIgnore);
    this.analyzeInitialPageContent();
    this.domObserver.start();
  }

  public disable(): void {
    if (!this.isEnabled) return;
    this.isEnabled = false;
    console.log("Content script disabled. Stopping observers and restoring elements.");
    this.domObserver.stop();
    this.elementEffects.restoreAll();
  }
  
  private setupMessageHandlers(): void {
    this.messageHandler.onToggleExtension = (data) => {
        data.enabled ? this.enable() : this.disable();
    };
    this.messageHandler.onHideGridChildren = (elementIdsToHide) => {
      if (!this.isEnabled) return;
      const hidingMethod = this.configManager.getHidingMethod();
      const hiddenCount = this.elementEffects.hideElementsByIds(
        elementIdsToHide, 
        this.gridManager, 
        hidingMethod
      );
      const allAnalyzedIds = Array.from(this.currentlyAnalyzedIds);
      const allowedElementIds = allAnalyzedIds.filter(id => !elementIdsToHide.includes(id));
      this.elementEffects.unblurElements(allowedElementIds);
      this.currentlyAnalyzedIds.clear();
      console.log(`Successfully hid ${hiddenCount} elements using method: ${hidingMethod}.`);
    };
  }

  private setupEventListeners(): void {
    this.eventBus.on(CONTENT_EVENTS.DOM_MUTATED, (payload: MutationEventPayload) => {
      console.log('DOM Mutation detected. Analyzing new content...');
      this.runAnalysisPipeline();
    });
  }

  private runAnalysisPipeline(): void {
    if (!this.isEnabled) return;

    this.gridManager.updateAndDiscoverGrids();
    const allTrackedGrids = this.gridManager.getAllTrackedGrids();
    if (allTrackedGrids.length === 0) return;

    const childrenToSend: GridChild[] = [];
    for (const grid of allTrackedGrids) {
      for (const child of grid.children) {
        if (!child.element) continue;
        const { isNew, fingerprint } = this.contentFingerprint.check(child.element);
        if (isNew) {
          childrenToSend.push(child);
          this.contentFingerprint.add(fingerprint);
        }
      }
    }
    
    if (childrenToSend.length === 0) return;
    
    console.log(`Blurring ${childrenToSend.length} new elements pending analysis.`);
    this.elementEffects.blurElements(childrenToSend);

    childrenToSend.forEach(child => this.currentlyAnalyzedIds.add(child.id));
    
    const gridsToPackageMap = new Map<string, { id: string, element: HTMLElement, children: GridChild[] }>();
    for (const child of childrenToSend) {
        const gridId = child.id.split('c')[0];
        if (!gridsToPackageMap.has(gridId)) {
            const originalGrid = allTrackedGrids.find(g => g.id === gridId);
            if (originalGrid) {
                gridsToPackageMap.set(gridId, { id: gridId, element: originalGrid.element, children: [] });
            }
        }
        gridsToPackageMap.get(gridId)?.children.push(child);
    }
    
    const gridsToPackage = Array.from(gridsToPackageMap.values());
    const finalStructure = this.gridManager.packageGridsForAnalysis(gridsToPackage);
    
    this.messageHandler.sendGridForAnalysis(finalStructure);
  }

  private analyzeInitialPageContent(): void {
    console.log('Analyzing initial page content...');
    this.runAnalysisPipeline();
    console.log("Initial analysis complete. Observer is now active for future changes.");
  }
}