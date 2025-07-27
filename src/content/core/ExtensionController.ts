import EventBus from './EventBus.js';
import ConfigManager from './ConfigManager.js';
import GridManager from '../grid/GridManager.js';
import DOMObserver from '../observers/DOMObserver.js';
import MessageHandler from '../messaging/MessageHandler.js';
import NotificationManager from '../ui/NotificationManager.js';
import ElementEffects from '../ui/ElementEffects.js';
import ContentFingerprint from '../grid/ContentFingerprint.js';
import { MESSAGE_TYPES } from '../../shared/constants.js';
import { EVENTS, TIMINGS } from '../utils/constants.js';
import type { MessageResponse } from '../../shared/types/messaging.js';
import type { GridStructure, GridData } from '../../shared/types/content.js';

interface ElementToHide {
  id: string;
  element: Element;
}

interface AnalyzedElement {
  id: string;
  element: Element;
  wasHidden: boolean;
}

interface GridInstruction {
  [gridId: string]: string[];
}

interface AnalysisData {
  timestamp: string;
  totalGrids: number;
  grids: GridData[];
}

class ExtensionController {
  private isDisabled: boolean;
  private analysisTimeout: NodeJS.Timeout | null;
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
    this.isDisabled = false;
    this.analysisTimeout = null;
    this.eventBus = new EventBus();
    this.configManager = new ConfigManager(this.eventBus);
    this.gridManager = new GridManager();
    this.domObserver = new DOMObserver(this.eventBus);
    this.messageHandler = new MessageHandler(this.eventBus);
    this.notificationManager = new NotificationManager();
    this.elementEffects = new ElementEffects();
    this.contentFingerprint = new ContentFingerprint();
    this.elementsAnalyzedInCurrentCycle = new Map(); // Track elements sent for analysis
    this.setupEventListeners();
    this.messageHandler.setupMessageListener();
  }

  private setupEventListeners(): void {
    this.eventBus.on(EVENTS.DOM_MUTATED, async (data: any) => {
      await this.handleDOMMutation(data);
    });

    this.eventBus.on("message:disable", ({ revive, sendResponse }: any) => {
      this.handleDisable(revive, sendResponse);
    });

    this.eventBus.on("message:enable", ({ config, sendResponse }: any) => {
      this.handleEnable(config, sendResponse);
    });
    
    this.eventBus.on(
      "message:hide-grid-children",
      ({ gridInstructions, totalFlaggedCount, sendResponse }: any) => {
        this.handleHideGridChildren(gridInstructions, totalFlaggedCount, sendResponse);
      },
    );
    
    this.eventBus.on("message:stop-observing", ({ sendResponse }: any) => {
      this.handleStopObserving(sendResponse);
    });
    
    this.eventBus.on(
      "message:unhide-element",
      ({ elementId, sendResponse }: any) => {
        this.handleUnhideElement(elementId, sendResponse);
      },
    );

    this.eventBus.on(
      "message:restore-all-elements",
      ({ sendResponse }: any) => {
        this.handleRestoreAllElements(sendResponse);
      },
    );

    this.eventBus.on("message:get-hidden-elements", ({ sendResponse }: any) => {
      this.handleGetHiddenElements(sendResponse);
    });

    this.eventBus.on("message:url-changed", ({ url }: any) => {
      this.handleUrlChanged(url);
    });

    this.eventBus.on("message:error", ({ errorMessage, errorType, sendResponse }: any) => {
      this.handleError(errorMessage, errorType, sendResponse);
    });

    this.eventBus.on(EVENTS.CONFIG_UPDATED, (config: any) => {
      this.handleConfigUpdate(config);
    });
  }

  private handleConfigUpdate(config: any): void {
    if (!config) {
      return;
    }
    if (config.tagsToIgnore) {
      this.gridManager.setTagsToIgnore(config.tagsToIgnore);
      this.domObserver.setTagsToIgnore(config.tagsToIgnore);
    }
    if (config.showBlockCounter !== undefined) {
      this.notificationManager.setEnabled(config.showBlockCounter);
    }
  }

  /**
   * Check if toast notifications are enabled by querying background
   */
  async isToastEnabled(): Promise<boolean> {
    try {
      const response = await this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_TOAST_ENABLED
      });

      if (response.success) {
        return response.showBlockCounter;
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
      // Error handling
    }
    
    this.isDisabled = false;
    
    await this.configManager.setConfigFromUrl(window.location.href);
    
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

  async performInitialExtraction(): Promise<void> {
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
          if (hiddenCount > 0) {
            // Auto-delete notifications handled centrally in HIDE_GRID_CHILDREN
          }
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
          gridText: grid.element.innerText,
          children: childrenToAnalyze.map(child => ({
            id: child.id,
            text: child.text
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

  async handleUrlChanged(url: string): Promise<void> {
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    //this.contentFingerprint.clear();
    await this.configManager.setConfigFromUrl(url);
  }

  async handleDOMMutation(data: any): Promise<void> {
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
    const gridStructure = [];
    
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

          if (hiddenCount > 0) {
            // Auto-delete notifications handled centrally in HIDE_GRID_CHILDREN
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }

      if (childrenToAnalyze.length > 0) {
        this.elementEffects.blurElements(childrenToAnalyze);

        gridStructure.push({
          id: grid.id,
          gridText: grid.element.innerText,
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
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

      for (const child of newChildren) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            // Auto-delete notifications handled centrally in HIDE_GRID_CHILDREN
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }
      
      for (const child of changedChildren) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            // Auto-delete notifications handled centrally in HIDE_GRID_CHILDREN
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }
      
      if (childrenToAnalyze.length > 0) {
        this.elementEffects.blurElements(childrenToAnalyze);
        gridStructure.push({
          id: currentGrid.id,
          gridText: currentGrid.element.innerText,
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
          })),
        });
      }
    }

    if (gridStructure.length > 0) {
      const analysisData: AnalysisData = {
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

  async checkAnalysisRequired(): Promise<boolean> {
    // Don't analyze if we're on a prefetched/hidden page
    if (!this.isPageReady()) {
      return false;
    }
    
    try {
      const response = await this.messageHandler
        .sendMessageToBackground({
          type: MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
          gridStructure: null, // Not needed for the check
        });

      return response.analysisRequired;
    } catch (error) {
      // If check fails, assume analysis is required and continue
      return true;
    }
  }

  async sendGridStructureForAnalysis(gridStructure: GridStructure | AnalysisData): Promise<void> {
    if (this.isDisabled || !gridStructure || gridStructure.totalGrids === 0) {
      return;
    }
    this.clearAnalysisTimeout();
    await this.autoCollapseElements();
    this.analysisTimeout = setTimeout(() => {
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

  async autoCollapseElements(): Promise<void> {
    const tagsToCollapse = this.configManager.getTagsToCollapse();
    
    if (!tagsToCollapse || tagsToCollapse.length === 0) {
      return;
    }
    
    const hidingMethod = this.configManager.getHidingMethod();
    const hiddenCount = this.elementEffects.hideElementsBySelectors(tagsToCollapse, hidingMethod);
    
    if (hiddenCount > 0) {
      // Auto-collapsed elements don't contribute to the count
      // Count is handled centrally when background sends HIDE_GRID_CHILDREN
    }
  }

  private clearAnalysisTimeout(): void {
    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }
  }

  handleDisable(revive: boolean = true, sendResponse: (response: any) => void): void {
    this.disable(revive);
    
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension disabled and all functionality stopped",
      ),
    );
  }

  handleEnable(config: any, sendResponse: (response: any) => void): void {
    this.enable();
    
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension enabled and functionality restored",
      ),
    );
  }

  async handleHideGridChildren(gridInstructions: GridInstruction[], totalFlaggedCount: number, sendResponse: (response: any) => void): Promise<void> {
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
    const elementsToUnhide = [];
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

  handleStopObserving(sendResponse: (response: any) => void): void {
    this.domObserver.stopObserving();
    sendResponse(this.messageHandler.createResponse(true, "Observer stopped"));
  }

  handleUnhideElement(elementId: string, sendResponse: (response: any) => void): void {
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
        // @ts-ignore - Property may not exist on child interface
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

  handleGetHiddenElements(sendResponse: (response: any) => void): void {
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

  async handleRestoreAllElements(sendResponse: (response: any) => void): Promise<void> {
    try {
      const restoredCount = await this.elementEffects.restoreAllElements();

      sendResponse(
        this.messageHandler.createResponse(true, "All elements restored", {
          restoredCount: restoredCount,
        }),
      );
    } catch (error: any) {
      sendResponse(
        this.messageHandler.createResponse(false, `Error restoring elements: ${error.message}`),
      );
    }
  }

  handleError(errorMessage: string, errorType: string, sendResponse?: (response: any) => void): void {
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

// Global declaration for content script
declare global {
  interface Window {
    __topazController?: ExtensionController;
  }
}

export default ExtensionController;
