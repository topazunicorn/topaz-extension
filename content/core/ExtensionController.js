
class ExtensionController {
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
    this.setupEventListeners();
    this.messageHandler.setupMessageListener();
  }

  setupEventListeners() {
    this.eventBus.on(EVENTS.DOM_MUTATED, async (data) => {
      await this.handleDOMMutation(data);
    });

    this.eventBus.on("message:disable", ({ revive, sendResponse }) => {
      this.handleDisable(revive, sendResponse);
    });

    this.eventBus.on("message:enable", ({ config, sendResponse }) => {
      this.handleEnable(config, sendResponse);
    });
    this.eventBus.on(
      "message:hide-grid-children",
      ({ gridInstructions, sendResponse }) => {
        this.handleHideGridChildren(gridInstructions, sendResponse);
      },
    );
    this.eventBus.on("message:stop-observing", ({ sendResponse }) => {
      this.handleStopObserving(sendResponse);
    });
    this.eventBus.on(
      "message:unhide-element",
      ({ elementId, sendResponse }) => {
        this.handleUnhideElement(elementId, sendResponse);
      },
    );

    this.eventBus.on(
      "message:restore-all-elements",
      ({ sendResponse }) => {
        this.handleRestoreAllElements(sendResponse);
      },
    );

    this.eventBus.on("message:get-hidden-elements", ({ sendResponse }) => {
      this.handleGetHiddenElements(sendResponse);
    });

    this.eventBus.on("message:url-changed", ({ url }) => {
      this.handleUrlChanged(url);
    });

    this.eventBus.on("message:error", ({ errorMessage, errorType, sendResponse }) => {
      this.handleError(errorMessage, errorType, sendResponse);
    });

    this.eventBus.on("message:zap-mode-toggle", ({ enabled, sendResponse }) => {
      this.handleZapModeToggle(enabled, sendResponse);
    });

    this.eventBus.on(EVENTS.CONFIG_UPDATED, (config) => {
      this.handleConfigUpdate(config);
    });
  }

  handleConfigUpdate(config) {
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
    if (config.tagsToCollapse) {
      this.autoCollapseElements();
    }
  }

  /**
   * Check if toast notifications are enabled by querying background
   */
  async isToastEnabled() {
    try {
      const response = await this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_TOAST_ENABLED
      });

      if (response.success) {
        return response.showBlockCounter;
      } else {
        console.warn('Failed to get toast enabled state, defaulting to true:', response.error);
        return true; // Default to enabled if we can't get the setting
      }
    } catch (error) {
      console.error('Error checking toast enabled state:', error);
      return true; // Default to enabled if there's an error
    }
  }
  async enable() {
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;

      if (!isExtensionEnabled) {
        this.isDisabled = true;
        return;
      }
    } catch (error) {
    }
    console.time("[blur timing debug] enable duration");
    this.isDisabled = false;
    await this.configManager.setConfigFromUrl(window.location.href);
    
    // Auto-collapse elements based on config
    await this.autoCollapseElements();
    
    const shouldSkip = this.configManager.shouldSkipExtraction();
    if (!shouldSkip) {
      await this.performInitialExtraction();
    }
    this.eventBus.emit(EVENTS.EXTENSION_ENABLED);
  }

  async disable(revive = true) {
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

  async performInitialExtraction() {
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      return;
    }
    
    this.gridManager.findAllGridContainers();

    const elementsToBlur = this.gridManager.getElementsToBlur();
    console.log("[blur timing debug] About to blur", elementsToBlur.length, "elements");
    const blurredCount = this.elementEffects.blurElements(elementsToBlur);
    console.log("[blur timing debug] Blurred", blurredCount, "elements successfully");
    console.timeEnd("[blur timing debug] DOM content loaded to blur completion");

    const allGrids = this.gridManager.getAllGrids();
    const gridStructure = {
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
            const toastEnabled = await this.isToastEnabled();
            if (toastEnabled) {
              this.notificationManager.incrementBlockedCount(hiddenCount);
            }
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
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

  async handleUrlChanged(url) {
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    this.contentFingerprint.clear();
    await this.configManager.setConfigFromUrl(url);
    
    // Auto-collapse elements for the new URL
    await this.autoCollapseElements();
  }

  async handleDOMMutation(data) {
    if (this.isDisabled) {
      return;
    }

    if (this.configManager.shouldSkipExtraction()) {
      return;
    }
    
    // Check if analysis is required before doing any work
    console.time("[blur timing debug] checkAnalysisRequired duration (DOM mutation)");
    const analysisRequired = await this.checkAnalysisRequired();
    console.timeEnd("[blur timing debug] checkAnalysisRequired duration (DOM mutation)");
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
    console.time("[blur timing debug] findAllGridContainers duration (DOM mutation)");
    const newGrids = this.gridManager.findAllGridContainers();
    console.timeEnd("[blur timing debug] findAllGridContainers duration (DOM mutation)");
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
            const toastEnabled = await this.isToastEnabled();
            if (toastEnabled) {
              this.notificationManager.incrementBlockedCount(hiddenCount);
            }
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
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
            const toastEnabled = await this.isToastEnabled();
            if (toastEnabled) {
              this.notificationManager.incrementBlockedCount(hiddenCount);
            }
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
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
            const toastEnabled = await this.isToastEnabled();
            if (toastEnabled) {
              this.notificationManager.incrementBlockedCount(hiddenCount);
            }
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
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
      const analysisData = {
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
    
    // Auto-collapse any new elements that match tagsToCollapse selectors
    await this.autoCollapseElements();
  }
  
  async checkAnalysisRequired() {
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

  async sendGridStructureForAnalysis(gridStructure) {
    if (this.isDisabled || !gridStructure || gridStructure.totalGrids === 0) {
      return;
    }
    this.clearAnalysisTimeout();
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

  clearAnalysisTimeout() {
    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }
  }

  handleDisable(revive = true, sendResponse) {
    this.disable(revive);
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension disabled and all functionality stopped",
      ),
    );
  }

  handleEnable(config, sendResponse) {
    this.enable(config);
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension enabled and functionality restored",
      ),
    );
  }

  handleHideGridChildren(gridInstructions, sendResponse) {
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

    if (markedCount > 0) {
      if (this.configManager.getShowBlockCounter()) {
        this.notificationManager.incrementBlockedCount(markedCount);
      }
      this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CONTENT_BLOCKED,
        blockedCount: markedCount,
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

  handleStopObserving(sendResponse) {
    this.domObserver.stopObserving();
    sendResponse(this.messageHandler.createResponse(true, "Observer stopped"));
  }

  handleUnhideElement(elementId, sendResponse) {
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

  handleGetHiddenElements(sendResponse) {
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

  async handleRestoreAllElements(sendResponse) {
    try {
      const restoredCount = await this.elementEffects.restoreAllElements();

      sendResponse(
        this.messageHandler.createResponse(true, "All elements restored", {
          restoredCount: restoredCount,
        }),
      );
    } catch (error) {
      sendResponse(
        this.messageHandler.createResponse(false, `Error restoring elements: ${error.message}`),
      );
    }
  }

  handleError(errorMessage, errorType, sendResponse) {
    // Show error notification using the notification manager
    this.notificationManager.showError(errorMessage, errorType);
    
    if (sendResponse) {
      sendResponse(this.messageHandler.createResponse(true, "Error notification displayed"));
    }
  }

  /**
   * Automatically collapse elements based on tagsToCollapse config
   */
  async autoCollapseElements() {
    const tagsToCollapse = this.configManager.getTagsToCollapse();
    
    if (!tagsToCollapse || tagsToCollapse.length === 0) {
      return;
    }
    
    console.log('🔧 AUTO-COLLAPSE: Hiding elements matching selectors:', tagsToCollapse);
    
    const hidingMethod = this.configManager.getHidingMethod();
    const hiddenCount = this.elementEffects.hideElementsBySelectors(tagsToCollapse, hidingMethod);
    
    if (hiddenCount > 0) {
      console.log(`✅ AUTO-COLLAPSE: Hidden ${hiddenCount} elements`);
      
      // Update block counter if enabled
      const toastEnabled = await this.isToastEnabled();
      if (toastEnabled) {
        this.notificationManager.incrementBlockedCount(hiddenCount);
      }
      
      // Report to background
      this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CONTENT_BLOCKED,
        blockedCount: hiddenCount,
        currentUrl: window.location.href,
      });
    }
  }

  handleZapModeToggle(enabled, sendResponse) {
    console.log('⚡ Zap mode toggle received:', enabled);
    
    this.isZapModeEnabled = enabled;
    
    if (enabled) {
      this.startZapMode();
    } else {
      this.stopZapMode();
    }
    
    if (sendResponse) {
      sendResponse(this.messageHandler.createResponse(true, `Zap mode ${enabled ? 'enabled' : 'disabled'}`));
    }
  }

  startZapMode() {
    console.log('⚡ Starting zap mode hover detection');
    
    // Clear any existing hover detection
    this.stopZapMode();
    
    // Store references for cleanup
    this.zapModeData = {
      currentHighlightedElement: null,
      hoverCheckInterval: null,
      originalStyles: new Map(),
      clickPreventionOverlay: null
    };
    
    // Function to highlight an element with orange border
    const highlightElement = (element) => {
      if (element && element !== this.zapModeData.currentHighlightedElement) {
        // Remove previous highlight
        this.removeHighlight();
        
        // Store original styles
        this.zapModeData.originalStyles.set(element, {
          outline: element.style.outline,
          boxShadow: element.style.boxShadow
        });
        
        // Apply new highlight
        element.style.outline = '3px solid #ff9823';
        element.style.boxShadow = '0 0 10px rgba(255, 152, 35, 0.5)';
        
        this.zapModeData.currentHighlightedElement = element;
      }
    };
    
    // Function to remove highlight
    this.removeHighlight = () => {
      if (this.zapModeData.currentHighlightedElement) {
        const element = this.zapModeData.currentHighlightedElement;
        const originalStyles = this.zapModeData.originalStyles.get(element);
        
        if (originalStyles) {
          element.style.outline = originalStyles.outline;
          element.style.boxShadow = originalStyles.boxShadow;
          this.zapModeData.originalStyles.delete(element);
        }
        
        this.zapModeData.currentHighlightedElement = null;
      }
    };
    
    // Function to check hover every 100ms
    const checkHover = () => {
      // Temporarily hide overlay to allow elementFromPoint to detect underlying elements
      if (this.zapModeData.clickPreventionOverlay) {
        this.zapModeData.clickPreventionOverlay.style.pointerEvents = 'none';
      }
      
      const hoveredElement = document.elementFromPoint(this.lastMouseX || 0, this.lastMouseY || 0);
      console.log("hoveredElement",hoveredElement)
      
      // Restore overlay immediately after detection
      if (this.zapModeData.clickPreventionOverlay) {
        this.zapModeData.clickPreventionOverlay.style.pointerEvents = 'auto';
      }
      
      if (hoveredElement) {
        // Use GridDetector to find the card ancestor
        const cardAncestor = this.gridManager.gridDetector.findCardAncestor(hoveredElement);
        
        if (cardAncestor) {
          highlightElement(cardAncestor);
        } else {
          this.removeHighlight();
        }
      } else {
        this.removeHighlight();
      }
    };
    
    // Track mouse position
    this.zapModeMouseHandler = (event) => {
      this.lastMouseX = event.clientX;
      this.lastMouseY = event.clientY;
    };
    
    // Create click prevention overlay
    this.zapModeData.clickPreventionOverlay = document.createElement('div');
    this.zapModeData.clickPreventionOverlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 999999;
      pointer-events: auto;
      background: transparent;
      cursor: crosshair;
    `;
    document.body.appendChild(this.zapModeData.clickPreventionOverlay);
    
    // Add click prevention handler
    this.zapModeClickPrevention = (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      return false;
    };
    
    // Block all click events on the overlay and document
    this.zapModeData.clickPreventionOverlay.addEventListener('click', this.zapModeClickPrevention, true);
    this.zapModeData.clickPreventionOverlay.addEventListener('mousedown', this.zapModeClickPrevention, true);
    this.zapModeData.clickPreventionOverlay.addEventListener('mouseup', this.zapModeClickPrevention, true);
    document.addEventListener('click', this.zapModeClickPrevention, true);
    document.addEventListener('mousedown', this.zapModeClickPrevention, true);
    document.addEventListener('mouseup', this.zapModeClickPrevention, true);
    
    // Start tracking mouse position
    document.addEventListener('mousemove', this.zapModeMouseHandler, { passive: true });
    
    // Start hover checking interval
    this.zapModeData.hoverCheckInterval = setInterval(checkHover, 1000);
    
    console.log('⚡ Zap mode hover detection started with click prevention');
  }

  stopZapMode() {
    console.log('⚡ Stopping zap mode hover detection');
    
    if (this.zapModeData) {
      // Clear interval
      if (this.zapModeData.hoverCheckInterval) {
        clearInterval(this.zapModeData.hoverCheckInterval);
        this.zapModeData.hoverCheckInterval = null;
      }
      
      // Remove highlight
      this.removeHighlight();
      
      // Remove click prevention overlay
      if (this.zapModeData.clickPreventionOverlay) {
        this.zapModeData.clickPreventionOverlay.remove();
        this.zapModeData.clickPreventionOverlay = null;
      }
      
      // Clear stored data
      this.zapModeData = null;
    }
    
    // Remove click prevention handlers
    if (this.zapModeClickPrevention) {
      document.removeEventListener('click', this.zapModeClickPrevention, true);
      document.removeEventListener('mousedown', this.zapModeClickPrevention, true);
      document.removeEventListener('mouseup', this.zapModeClickPrevention, true);
      this.zapModeClickPrevention = null;
    }
    
    // Remove mouse handler
    if (this.zapModeMouseHandler) {
      document.removeEventListener('mousemove', this.zapModeMouseHandler);
      this.zapModeMouseHandler = null;
    }
    
    // Clear mouse position
    this.lastMouseX = null;
    this.lastMouseY = null;
    
    console.log('⚡ Zap mode hover detection stopped');
  }

  destroy() {
    this.disable();
    this.configManager.destroy();
    this.gridManager.destroy();
    this.domObserver.destroy();
    this.messageHandler.destroy();
    this.notificationManager.destroy();
    this.elementEffects.destroy();
  }
}
