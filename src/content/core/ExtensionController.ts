import { EventBus } from './EventBus';
import { ConfigManager } from './ConfigManager';
import { GridManager } from '../grid/GridManager';
import { GridDetector } from '../grid/GridDetector';
import { ContentFingerprint } from '../grid/ContentFingerprint';
import { DOMObserver } from '../observers/DOMObserver';
import { MessageHandler } from '../messaging/MessageHandler';
import { NotificationManager } from '../ui/NotificationManager';
import { ElementEffects } from '../ui/ElementEffects';
import { MESSAGE_TYPES, EVENTS, TIMINGS } from '../../shared/constants';
import {
  GridStructure,
  GridData,
  AnalyzedElement,
  ContentConfig,
  ElementToHide,
  DOMEventData,
  ContentMessageResponse
} from '../../shared/types/content';
import { HidingMethod } from '../../shared/types/core';
import { GridInstruction } from '../../shared/types/api';

interface MessageEventData {
  sendResponse: (response: ContentMessageResponse) => void;
  [key: string]: any;
}

export class ExtensionController {
  private isDisabled: boolean = false;
  private analysisTimeout: number | null = null;
  private eventBus: EventBus;
  private configManager: ConfigManager;
  private gridManager: GridManager;
  private domObserver: DOMObserver;
  private messageHandler: MessageHandler;
  private notificationManager: NotificationManager;
  private elementEffects: ElementEffects;
  private contentFingerprint: ContentFingerprint;
  private elementsAnalyzedInCurrentCycle: Map<string, AnalyzedElement>;

  constructor() {
    this.eventBus = new EventBus();
    this.configManager = new ConfigManager(this.eventBus);
    this.gridManager = new GridManager();
    this.domObserver = new DOMObserver(this.eventBus);
    this.messageHandler = new MessageHandler(this.eventBus);
    this.notificationManager = new NotificationManager();
    this.elementEffects = new ElementEffects();
    this.contentFingerprint = new ContentFingerprint();
    this.elementsAnalyzedInCurrentCycle = new Map();
    
    this.setupEventListeners();
    this.messageHandler.setupMessageListener();
  }

  private setupEventListeners(): void {
    this.eventBus.on<DOMEventData>(EVENTS.DOM_MUTATED, async (data) => {
      await this.handleDOMMutation(data);
    });

    this.eventBus.on("message:disable", ({ revive, sendResponse }: MessageEventData) => {
      this.handleDisable(revive, sendResponse);
    });

    this.eventBus.on("message:enable", ({ config, sendResponse }: MessageEventData) => {
      this.handleEnable(config, sendResponse);
    });

    this.eventBus.on(
      "message:hide-grid-children",
      ({ gridInstructions, totalFlaggedCount, sendResponse }: MessageEventData) => {
        this.handleHideGridChildren(gridInstructions, totalFlaggedCount, sendResponse);
      }
    );

    this.eventBus.on("message:stop-observing", ({ sendResponse }: MessageEventData) => {
      this.handleStopObserving(sendResponse);
    });

    this.eventBus.on(
      "message:unhide-element",
      ({ elementId, sendResponse }: MessageEventData) => {
        this.handleUnhideElement(elementId, sendResponse);
      }
    );

    this.eventBus.on(
      "message:restore-all-elements",
      ({ sendResponse }: MessageEventData) => {
        this.handleRestoreAllElements(sendResponse);
      }
    );

    this.eventBus.on("message:get-hidden-elements", ({ sendResponse }: MessageEventData) => {
      this.handleGetHiddenElements(sendResponse);
    });

    this.eventBus.on("message:url-changed", ({ url }: { url: string }) => {
      this.handleUrlChanged(url);
    });

    this.eventBus.on("message:error", ({ errorMessage, errorType, sendResponse }: MessageEventData) => {
      this.handleError(errorMessage, errorType, sendResponse);
    });

    this.eventBus.on<ContentConfig>(EVENTS.CONFIG_UPDATED, (config) => {
      this.handleConfigUpdate(config);
    });
  }

  private handleConfigUpdate(config: ContentConfig): void {
    if (!config) {
      return;
    }
    if (config.tagsToIgnore) {
      this.gridManager.setTagsToIgnore(config.tagsToIgnore);
      this.domObserver.setTagsToIgnore?.(config.tagsToIgnore);
    }
    if (config.showBlockCounter !== undefined) {
      this.notificationManager.setEnabled(config.showBlockCounter);
    }
  }

  /**
   * Check if toast notifications are enabled by querying background
   */
  private async isToastEnabled(): Promise<boolean> {
    try {
      const response = await this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_TOAST_ENABLED
      });

      if (response.success && response.data && 'showBlockCounter' in response.data) {
        return response.data.showBlockCounter as boolean;
      } else {
        return true; // Default to enabled if we can't get the setting
      }
    } catch (error) {
      return true; // Default to enabled if there's an error
    }
  }

  async enable(): Promise<void> {
    // Don't enable if page is not ready (prefetched or hidden)
    if (!this.isPageReady()) {
      return;
    }
    
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;

      if (!isExtensionEnabled) {
        this.isDisabled = true;
        return;
      }
    } catch (error) {
      // Continue if storage check fails
    }
    
    this.isDisabled = false;
    
    // Clear any existing blurs before re-analyzing
    this.elementEffects.clearAllBlurs();
    
    await this.configManager.setConfigFromUrl(window.location.href);
    
    // Auto-click Videos filter on YouTube search results
    await this.autoClickYouTubeVideosFilter();
    
    const shouldSkip = this.configManager.shouldSkipExtraction();
    
    if (!shouldSkip) {
      await this.performInitialExtraction();
    }
    
    this.eventBus.emit(EVENTS.EXTENSION_ENABLED);
  }

  async disable(revive: boolean = true): Promise<void> {
    this.isDisabled = true;
    
    this.domObserver.stopObserving();
    
    this.clearAnalysisTimeout();
    
    if (revive) {
      await this.elementEffects.restoreAllElements();
    }
    
    this.gridManager.reset();
    this.contentFingerprint.clear();
    this.notificationManager.hide();
    this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
  }

  private async autoClickYouTubeVideosFilter(): Promise<void> {
    // Only run on YouTube search results pages
    if (!window.location.href.includes('youtube.com/results')) {
      return;
    }

    // Retry logic in case filters haven't loaded
    const maxRetries = 5;
    const retryDelay = 500;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Wait before each attempt
        if (attempt > 0) {
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }

        // Find all chip renderers with more specific selectors
        const chips = document.querySelectorAll('yt-chip-cloud-chip-renderer[chip-style="STYLE_HOME_FILTER"]');
        
        if (chips.length === 0) {
          continue; // Retry if no chips found yet
        }

        for (const chip of chips) {
          // Look for the chip shape button text more specifically
          const buttonText = chip.querySelector('chip-shape button .ytChipShapeChip')?.textContent?.trim();
          
          if (buttonText === 'Videos') {
            // Check if it's not already selected
            const isSelected = chip.hasAttribute('selected') || 
                              chip.classList.contains('iron-selected') ||
                              chip.querySelector('button[aria-selected="true"]') !== null;
            
            if (!isSelected) {
              // Find the button and click it
              const button = chip.querySelector('chip-shape button') as HTMLElement || chip.querySelector('button') as HTMLElement;
              if (button) {
                button.click();
                console.log('Auto-clicked Videos filter on YouTube search');
                return; // Success, exit function
              }
            } else {
              // Already selected, nothing to do
              return;
            }
          }
        }
        
        // If we got here, Videos filter wasn't found, continue retrying
      } catch (error) {
        // Silently fail on errors and retry
        if (attempt === maxRetries - 1) {
          console.debug('Failed to auto-click Videos filter after retries:', error);
        }
      }
    }
  }

  private async performInitialExtraction(): Promise<void> {
    // Clear tracking of analyzed elements for new cycle
    this.elementsAnalyzedInCurrentCycle.clear();
    
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      return;
    }

    this.gridManager.findAllGridContainers();

    const elementsToBlur = this.gridManager.getElementsToBlur();
    const blurredCount = this.elementEffects.blurElements(elementsToBlur);

    const allGrids = this.gridManager.getAllGrids();
    const gridStructure: GridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: 0,
      grids: []
    };

    for (const grid of allGrids) {
      const childrenToAnalyze = [];
      for (const child of grid.children) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
        } else {
          // Include ALL grid children regardless of fingerprint status for re-analysis
          childrenToAnalyze.push(child);
          // Track that this element was sent for analysis
          const elementState = this.elementEffects.getElementState(child.element);
          this.elementsAnalyzedInCurrentCycle.set(child.id, {
            id: child.id,
            element: child.element,
            wasHidden: elementState.hidden === true
          });
        }
      }

      if (childrenToAnalyze.length > 0) {
        gridStructure.grids.push({
          id: grid.id,
          totalChildren: childrenToAnalyze.length,
          gridTag: this.gridManager.getBestAccessibilitySelector(grid.element),
          children: childrenToAnalyze.map(child => ({
            id: child.id,
            text: child.text,
            image: child.image
          }))
        });
      }
    }

    gridStructure.totalGrids = gridStructure.grids.length;

    if (gridStructure.totalGrids > 0) {
      this.sendGridStructureForAnalysis(gridStructure);

      for (const gridData of gridStructure.grids) {
        const grid = this.gridManager.getGridById(gridData.id);
        if (grid) {
          const elementsToStore = [];
          for (const childData of gridData.children) {
            const child = grid.children.find(c => c.id === childData.id);
            if (child && child.element) {
              elementsToStore.push(child.element);
            }
          }
      
          if (elementsToStore.length > 0) {
            this.contentFingerprint.storeFingerprints(elementsToStore);
          }
        }
      }
    }

    this.domObserver.startObserving();
  }

  private async handleUrlChanged(url: string): Promise<void> {
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    await this.configManager.setConfigFromUrl(url);
    
    // Auto-click Videos filter on YouTube search results
    await this.autoClickYouTubeVideosFilter();
  }

  private async handleDOMMutation(data: DOMEventData): Promise<void> {
    if (this.isDisabled) {
      return;
    }
    if (this.configManager.shouldSkipExtraction()) {
      return;
    }
    
    // Check if analysis is required before doing any work
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      return;
    }
    
    const previousGrids = this.gridManager.getAllGrids().map((grid) => ({
      id: grid.id,
      element: grid.element,
      childrenData: new Map(
        grid.children.map((child) => [child.id, child.text]),
      ),
    }));

    const newGrids = this.gridManager.findAllGridContainers();
    const currentGrids = this.gridManager.getAllGrids();
    const gridStructure: GridData[] = [];

    for (const grid of newGrids) {
      const childrenToAnalyze = [];

      for (const child of grid.children) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }

      if (childrenToAnalyze.length > 0) {
        this.elementEffects.blurElements(childrenToAnalyze);

        gridStructure.push({
          id: grid.id,
          totalChildren: grid.children.length,
          gridTag: this.gridManager.getBestAccessibilitySelector(grid.element),
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
            image: child.image,
          })),
        });
      }
    }

    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) continue;
      this.gridManager.updateGridChildren(currentGrid);
      
      const newChildren = currentGrid.children.filter(
        (child) => !previousGrid.childrenData.has(child.id),
      );

      const changedChildren = currentGrid.children.filter(
        (child) =>
          previousGrid.childrenData.has(child.id) &&
          previousGrid.childrenData.get(child.id) !== child.text,
      );

      const childrenToAnalyze = [];

      for (const child of [...newChildren, ...changedChildren]) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }

      if (childrenToAnalyze.length > 0) {
        this.elementEffects.blurElements(childrenToAnalyze);
        gridStructure.push({
          id: currentGrid.id,
          totalChildren: currentGrid.children.length,
          gridTag: this.gridManager.getBestAccessibilitySelector(currentGrid.element),
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
            image: child.image,
          })),
        });
      }
    }

    if (gridStructure.length > 0) {
      const analysisData: GridStructure = {
        timestamp: new Date().toISOString(),
        totalGrids: gridStructure.length,
        grids: gridStructure,
      };
      this.sendGridStructureForAnalysis(analysisData);

      for (const grid of gridStructure) {
        const gridObj = this.gridManager.getGridById(grid.id);
        if (gridObj) {
          const elementsToStore = [];
          for (const childData of grid.children) {
            const child = gridObj.children.find(c => c.id === childData.id);
            if (child && child.element) {
              elementsToStore.push(child.element);
            }
          }

          if (elementsToStore.length > 0) {
            this.contentFingerprint.storeFingerprints(elementsToStore);
          }
        }
      }
    }
  }
  
  /**
   * Check if page is ready for analysis (not prefetched)
   */
  private isPageReady(): boolean {
    return document.visibilityState === 'visible' && 
           !document.hidden && 
           window.location.href !== 'chrome://newtab/' &&
           window.location.href !== 'about:blank';
  }

  private async checkAnalysisRequired(): Promise<boolean> {
    // Don't analyze if we're on a prefetched/hidden page
    if (!this.isPageReady()) {
      return false;
    }
    
    try {
      const response = await this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
        gridStructure: null,
      });

      return response.data?.analysisRequired || false;
    } catch (error) {
      // If check fails, assume analysis is required and continue
      return true;
    }
  }

  private async sendGridStructureForAnalysis(gridStructure: GridStructure): Promise<void> {
    if (this.isDisabled || !gridStructure || gridStructure.totalGrids === 0) {
      return;
    }
    this.clearAnalysisTimeout();
    await this.autoCollapseElements();
    
    this.analysisTimeout = window.setTimeout(() => {
      if (!this.isDisabled) {
        this.elementEffects.clearAllBlurs();
      }
      this.analysisTimeout = null;
    }, TIMINGS.ANALYSIS_TIMEOUT);

    this.messageHandler
      .sendMessageToBackground({
        type: MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
        gridStructure: gridStructure,
      })
      .catch(() => {});

    this.eventBus.emit(EVENTS.ANALYSIS_REQUESTED, gridStructure);
  }

  private async autoCollapseElements(): Promise<void> {
    const tagsToCollapse = this.configManager.getTagsToCollapse();
    
    if (!tagsToCollapse || tagsToCollapse.length === 0) {
      return;
    }
    
    const hidingMethod = this.configManager.getHidingMethod();
    const hiddenCount = this.elementEffects.hideElementsBySelectors(tagsToCollapse, hidingMethod);
  }

  private clearAnalysisTimeout(): void {
    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }
  }

  private handleDisable(revive: boolean, sendResponse: (response: ContentMessageResponse) => void): void {
    this.disable(revive);
    
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension disabled and all functionality stopped",
      ),
    );
  }

  private async handleEnable(config: ContentConfig | undefined, sendResponse: (response: ContentMessageResponse) => void): Promise<void> {
    await this.enable();
    
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension enabled and functionality restored",
      ),
    );
  }

  private async handleHideGridChildren(
    gridInstructions: GridInstruction[],
    totalFlaggedCount: number | undefined,
    sendResponse: (response: ContentMessageResponse) => void
  ): Promise<void> {
    if (this.isDisabled) {
      sendResponse(
        this.messageHandler.createResponse(false, "Extension is disabled", {
          markedCount: 0,
        }),
      );
      return;
    }
    this.clearAnalysisTimeout();

    if (!gridInstructions || !Array.isArray(gridInstructions)) {
      sendResponse(
        this.messageHandler.createResponse(
          true,
          "No grid instructions provided",
          { markedCount: 0 },
        ),
      );
      return;
    }
    const clearedCount = this.elementEffects.clearAllBlurs();
    
    const elementsToHide = this.gridManager.getElementsToHide(gridInstructions);
    
    // Create a set of element IDs that should be hidden based on new instructions
    const elementsToHideIds = new Set(elementsToHide.map(el => el.id));
    
    // Find elements that were analyzed in this cycle, were previously hidden, 
    // but are NOT in the new hide instructions (should be unhidden)
    const elementsToUnhide: HTMLElement[] = [];
    for (const [elementId, analyzedElement] of this.elementsAnalyzedInCurrentCycle) {
      if (analyzedElement.wasHidden && !elementsToHideIds.has(elementId)) {
        elementsToUnhide.push(analyzedElement.element);
      }
    }
    
    // Unhide elements that were analyzed but no longer match the filter criteria
    if (elementsToUnhide.length > 0) {
      const unhiddenCount = await this.elementEffects.restoreElements(elementsToUnhide);
    }

    if (elementsToHide.length > 0) {
      const deletionResults = this.contentFingerprint.markFingerprintsAsDeleted(
        elementsToHide.map(el => el.element)
      );
    }
    const hidingMethod = this.configManager.getHidingMethod();
    const markedCount = this.elementEffects.hideElements(
      elementsToHide,
      hidingMethod,
    );

    // Use the total flagged count from background if provided, otherwise use markedCount
    const displayCount = totalFlaggedCount !== undefined ? totalFlaggedCount : markedCount;
    
    if (displayCount > 0) {
      const toastEnabled = await this.isToastEnabled();
      if (toastEnabled) {
        this.notificationManager.incrementBlockedCount(displayCount);
      }
      this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.GRID_CHILDREN_BLOCKED,
        count: displayCount,
        url: window.location.href
      });
      this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CONTENT_BLOCKED,
        blockedCount: displayCount,
        currentUrl: window.location.href,
      });
    }
    sendResponse(
      this.messageHandler.createResponse(true, "Grid children hidden", {
        markedCount,
      }),
    );
    this.eventBus.emit(EVENTS.GRID_CHILDREN_HIDDEN, { markedCount });
  }

  private handleStopObserving(sendResponse: (response: ContentMessageResponse) => void): void {
    this.domObserver.stopObserving();
    sendResponse(this.messageHandler.createResponse(true, "Observer stopped"));
  }

  private handleUnhideElement(elementId: string, sendResponse: (response: ContentMessageResponse) => void): void {
    if (this.isDisabled) {
      sendResponse(
        this.messageHandler.createResponse(false, "Extension is disabled"),
      );
      return;
    }

    if (!elementId) {
      sendResponse(
        this.messageHandler.createResponse(false, "Missing element ID"),
      );
      return;
    }
    const result = this.gridManager.findChildById(elementId);
    let success = false;

    if (result) {
      const unhiddenCount = this.elementEffects.unhideElements([
        {
          id: elementId,
          element: result.child.element,
        },
      ]);
      success = unhiddenCount > 0;
      if (success) {
        result.child.isHidden = false;
      }
    } else {
      const unhiddenCount = this.elementEffects.unhideElements([
        {
          id: elementId,
        },
      ]);
      success = unhiddenCount > 0;
    }
    const message = success ? "Element unhidden" : "Element not found";
    sendResponse(
      this.messageHandler.createResponse(success, message, { elementId }),
    );
  }

  private handleGetHiddenElements(sendResponse: (response: ContentMessageResponse) => void): void {
    const hiddenElements = this.gridManager.getHiddenElements();

    if (!Array.isArray(hiddenElements)) {
      sendResponse(
        this.messageHandler.createResponse(
          false,
          "Invalid hidden elements data",
        ),
      );
      return;
    }

    sendResponse(
      this.messageHandler.createResponse(true, "Hidden elements retrieved", {
        hiddenElements: hiddenElements,
        count: hiddenElements.length,
      }),
    );
  }

  private async handleRestoreAllElements(sendResponse: (response: ContentMessageResponse) => void): Promise<void> {
    try {
      const restoredCount = await this.elementEffects.restoreAllElements();

      sendResponse(
        this.messageHandler.createResponse(true, "All elements restored", {
          restoredCount: restoredCount,
        }),
      );
    } catch (error) {
      sendResponse(
        this.messageHandler.createResponse(false, `Error restoring elements: ${(error as Error).message}`),
      );
    }
  }

  private handleError(errorMessage: string, errorType: string, sendResponse: (response: ContentMessageResponse) => void): void {
    // Show error notification using the notification manager
    this.notificationManager.showError(errorMessage, errorType);
    
    if (sendResponse) {
      sendResponse(this.messageHandler.createResponse(true, "Error notification displayed"));
    }
  }

  destroy(): void {
    this.disable();
    this.configManager.destroy();
    this.gridManager.destroy();
    this.domObserver.destroy();
    this.messageHandler.destroy();
    this.notificationManager.destroy();
    this.elementEffects.destroy();
    this.contentFingerprint.clear();
    this.eventBus.destroy();
  }
}

export default ExtensionController;