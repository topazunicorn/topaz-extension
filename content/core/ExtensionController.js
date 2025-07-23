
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
    this.elementsAnalyzedInCurrentCycle = new Map(); // Track elements sent for analysis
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
      ({ gridInstructions, totalFlaggedCount, sendResponse }) => {
        this.handleHideGridChildren(gridInstructions, totalFlaggedCount, sendResponse);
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
  }

  /**
   * Get storage with retry mechanism for robustness
   */
  async getStorageWithRetry(keys, maxRetries = 3, delay = 100) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        if (!chrome.runtime || !chrome.runtime.id) {
          throw new Error('Extension context invalidated');
        }
        
        const result = await chrome.storage.local.get(keys);
        console.log(`🔍 [TOPAZ DEBUG] Storage access successful on attempt ${attempt}:`, result);
        return result;
      } catch (error) {
        console.warn(`🔍 [TOPAZ DEBUG] Storage access attempt ${attempt} failed:`, error.message);
        
        if (attempt === maxRetries) {
          throw new Error(`Storage access failed after ${maxRetries} attempts: ${error.message}`);
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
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
    console.log("🔍 [TOPAZ ENABLE] =================================");
    console.log("🔍 [TOPAZ ENABLE] ExtensionController.enable() called");
    console.log("🔍 [TOPAZ ENABLE] Timestamp:", new Date().toISOString());
    console.log("🔍 [TOPAZ ENABLE] Current URL:", window.location.href);
    console.log("🔍 [TOPAZ ENABLE] =================================");
    
    // Add extension context validation
    console.log("🔍 [TOPAZ ENABLE] Checking Chrome runtime...");
    console.log("🔍 [TOPAZ ENABLE] Chrome runtime exists:", !!chrome.runtime);
    console.log("🔍 [TOPAZ ENABLE] Chrome runtime ID:", chrome.runtime?.id);
    
    if (!chrome.runtime || !chrome.runtime.id) {
      console.error("🔍 [TOPAZ ENABLE] ❌ Extension context invalidated, cannot proceed");
      this.isDisabled = true;
      return;
    }
    console.log("🔍 [TOPAZ ENABLE] ✅ Chrome runtime validation passed");
    
    console.log("🔍 [TOPAZ ENABLE] Checking extension enabled state...");
    try {
      const result = await this.getStorageWithRetry(['extensionEnabled'], 3);
      const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
      console.log("🔍 [TOPAZ ENABLE] Extension enabled check result:", { result, isExtensionEnabled });

      if (!isExtensionEnabled) {
        console.log("🔍 [TOPAZ ENABLE] ❌ Extension is disabled globally, exiting");
        this.isDisabled = true;
        return;
      }
      console.log("🔍 [TOPAZ ENABLE] ✅ Extension is enabled globally");
    } catch (error) {
      console.warn("🔍 [TOPAZ ENABLE] ⚠️ Error checking extension enabled state, continuing with default:", error.message);
      // Continue with default enabled state rather than failing
    }
    
    console.time("[blur timing debug] enable duration");
    this.isDisabled = false;
    console.log("🔍 [TOPAZ ENABLE] Setting isDisabled to false");
    
    console.log("🔍 [TOPAZ ENABLE] Loading configuration...");
    console.log("🔍 [TOPAZ ENABLE] Calling configManager.setConfigFromUrl with:", window.location.href);
    try {
      await this.configManager.setConfigFromUrl(window.location.href);
      console.log("🔍 [TOPAZ ENABLE] ✅ Configuration loaded successfully");
    } catch (error) {
      console.warn("🔍 [TOPAZ ENABLE] ⚠️ Config loading failed, continuing with defaults:", error.message);
      console.warn("🔍 [TOPAZ ENABLE] Error stack:", error.stack);
      // Continue with default config - don't let config failures stop initialization
    }
    
    console.log("🔍 [TOPAZ ENABLE] Checking if extraction should be skipped...");
    const shouldSkip = this.configManager.shouldSkipExtraction();
    console.log("🔍 [TOPAZ ENABLE] shouldSkipExtraction result:", shouldSkip);
    console.log("🔍 [TOPAZ ENABLE] Current config:", this.configManager.getConfig());
    
    if (!shouldSkip) {
      console.log("🔍 [TOPAZ ENABLE] ✅ Proceeding with performInitialExtraction");
      try {
        await this.performInitialExtraction();
        console.log("🔍 [TOPAZ ENABLE] ✅ performInitialExtraction completed successfully");
      } catch (error) {
        console.error("🔍 [TOPAZ ENABLE] ❌ performInitialExtraction failed:", error);
        console.error("🔍 [TOPAZ ENABLE] Error stack:", error.stack);
      }
    } else {
      console.log("🔍 [TOPAZ ENABLE] ⏭️ Skipping extraction due to config (skipExtraction: true)");
    }
    
    console.log("🔍 [TOPAZ ENABLE] Emitting EXTENSION_ENABLED event");
    this.eventBus.emit(EVENTS.EXTENSION_ENABLED);
    console.log("🔍 [TOPAZ ENABLE] =================================");
    console.log("🔍 [TOPAZ ENABLE] ExtensionController.enable() completed");
    console.log("🔍 [TOPAZ ENABLE] =================================");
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
    console.log("🔍 [TOPAZ EXTRACT] =================================");
    console.log("🔍 [TOPAZ EXTRACT] performInitialExtraction() started");
    console.log("🔍 [TOPAZ EXTRACT] Timestamp:", new Date().toISOString());
    console.log("🔍 [TOPAZ EXTRACT] Current URL:", window.location.href);
    console.log("🔍 [TOPAZ EXTRACT] =================================");
    try {
      // Clear tracking of analyzed elements for new cycle
      console.log("🔍 [TOPAZ EXTRACT] Clearing elements analyzed in current cycle...");
      this.elementsAnalyzedInCurrentCycle.clear();
      console.log("🔍 [TOPAZ EXTRACT] Elements tracking cleared");
      
      console.log("🔍 [TOPAZ EXTRACT] Checking if analysis is required...");
      let analysisRequired;
      try {
        analysisRequired = await this.checkAnalysisRequired();
        console.log("🔍 [TOPAZ EXTRACT] checkAnalysisRequired result:", analysisRequired);
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ checkAnalysisRequired failed:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] checkAnalysisRequired stack:", error.stack);
        }
        analysisRequired = true; // Default to true on error
        console.log("🔍 [TOPAZ EXTRACT] Defaulting to analysis required due to error");
      }
      
      if (!analysisRequired) {
        console.log("🔍 [TOPAZ EXTRACT] ⏭️ Analysis not required, exiting performInitialExtraction");
        return;
      }
      console.log("🔍 [TOPAZ EXTRACT] ✅ Analysis required, proceeding with extraction");
      
      console.log("🔍 [TOPAZ EXTRACT] Finding all grid containers...");
      let foundGrids;
      try {
        foundGrids = this.gridManager.findAllGridContainers();
        console.log("🔍 [TOPAZ EXTRACT] ✅ Grid container search completed");
        console.log("🔍 [TOPAZ EXTRACT] Found grids:", foundGrids?.length || 0);
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ Grid container search failed:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] Grid container search stack:", error.stack);
        }
        return;
      }

      console.log("🔍 [TOPAZ EXTRACT] Getting elements to blur...");
      let elementsToBlur;
      try {
        elementsToBlur = this.gridManager.getElementsToBlur();
        console.log("🔍 [TOPAZ EXTRACT] Elements to blur count:", elementsToBlur.length);
        console.log("🔍 [TOPAZ EXTRACT] Elements to blur sample:", elementsToBlur.slice(0, 3).map(el => ({
          id: el.id,
          tagName: el.element?.tagName,
          className: el.element?.className?.substring(0, 50)
        })));
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ Failed to get elements to blur:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] getElementsToBlur stack:", error.stack);
        }
        elementsToBlur = [];
      }

      console.log("🔍 [TOPAZ EXTRACT] Blurring elements...");
      console.log("[blur timing debug] About to blur", elementsToBlur.length, "elements");
      let blurredCount = 0;
      try {
        blurredCount = this.elementEffects.blurElements(elementsToBlur);
        console.log("🔍 [TOPAZ EXTRACT] ✅ Blurred", blurredCount, "elements successfully");
        console.log("[blur timing debug] Blurred", blurredCount, "elements successfully");
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ Failed to blur elements:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] blurElements stack:", error.stack);
        }
      }
      console.timeEnd("[blur timing debug] DOM content loaded to blur completion");

      console.log("🔍 [TOPAZ EXTRACT] Getting all grids for analysis...");
      let allGrids;
      try {
        allGrids = this.gridManager.getAllGrids();
        console.log("🔍 [TOPAZ EXTRACT] Total grids for analysis:", allGrids.length);
        console.log("🔍 [TOPAZ EXTRACT] Grid summary:", allGrids.map(grid => ({
          id: grid.id,
          childrenCount: grid.children?.length || 0,
          element: grid.element?.tagName
        })));
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ Failed to get all grids:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] getAllGrids stack:", error.stack);
        }
        allGrids = [];
      }
      
      console.log("🔍 [TOPAZ EXTRACT] Building grid structure for analysis...");
      const gridStructure = {
        timestamp: new Date().toISOString(),
        totalGrids: 0,
        grids: []
      };
      try {
        for (const grid of allGrids) {
          const childrenToAnalyze = [];
          for (const child of grid.children) {
            let autoDeleteResult;
            try {
              autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
            } catch (error) {
              console.error("🔍 [TOPAZ EXTRACT] ❌ Error in checkForAutoDelete for child:", child, error);
              if (error && error.stack) {
                console.error("🔍 [TOPAZ EXTRACT] checkForAutoDelete stack:", error.stack);
              }
              autoDeleteResult = { shouldDelete: false };
            }
            if (autoDeleteResult.shouldDelete) {
              let hidingMethod;
              try {
                hidingMethod = this.configManager.getHidingMethod();
                const hiddenCount = this.elementEffects.hideElements([{
                  id: child.id,
                  element: child.element
                }], hidingMethod);
                if (hiddenCount > 0) {
                  // Auto-delete notifications handled centrally in HIDE_GRID_CHILDREN
                }
              } catch (error) {
                console.error("🔍 [TOPAZ EXTRACT] ❌ Error hiding element for auto-delete:", error);
                if (error && error.stack) {
                  console.error("🔍 [TOPAZ EXTRACT] hideElements stack:", error.stack);
                }
              }
            } else {
              // Include ALL grid children regardless of fingerprint status for re-analysis
              childrenToAnalyze.push(child);
              // Track that this element was sent for analysis
              let elementState;
              try {
                elementState = this.elementEffects.getElementState(child.element);
              } catch (error) {
                console.error("🔍 [TOPAZ EXTRACT] ❌ Error getting element state:", error);
                if (error && error.stack) {
                  console.error("🔍 [TOPAZ EXTRACT] getElementState stack:", error.stack);
                }
                elementState = {};
              }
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
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ Error building grid structure:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] build grid structure stack:", error.stack);
        }
      }

      gridStructure.totalGrids = gridStructure.grids.length;
      console.log("🔍 [TOPAZ DEBUG] Final grid structure:", gridStructure.totalGrids, "grids to analyze");

      console.log("🔍 [TOPAZ EXTRACT] Grid structure analysis complete:");
      console.log("🔍 [TOPAZ EXTRACT] Total grids to analyze:", gridStructure.totalGrids);
      console.log("🔍 [TOPAZ EXTRACT] Grid structure:", JSON.stringify(gridStructure, null, 2));

      if (gridStructure.totalGrids > 0) {
        console.log("🔍 [TOPAZ EXTRACT] ✅ Sending grid structure for analysis");
        try {
          this.sendGridStructureForAnalysis(gridStructure);
          console.log("🔍 [TOPAZ EXTRACT] ✅ Grid structure sent for analysis successfully");
        } catch (error) {
          console.error("🔍 [TOPAZ EXTRACT] ❌ Failed to send grid structure for analysis:", error);
          if (error && error.stack) {
            console.error("🔍 [TOPAZ EXTRACT] sendGridStructureForAnalysis stack:", error.stack);
          }
        }

        console.log("🔍 [TOPAZ EXTRACT] Storing fingerprints for analyzed elements...");
        let fingerprintCount = 0;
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
              try {
                this.contentFingerprint.storeFingerprints(elementsToStore);
                fingerprintCount += elementsToStore.length;
              } catch (error) {
                console.error("🔍 [TOPAZ EXTRACT] ❌ Failed to store fingerprints for grid", gridData.id, ":", error);
                if (error && error.stack) {
                  console.error("🔍 [TOPAZ EXTRACT] storeFingerprints stack:", error.stack);
                }
              }
            }
          }
        }
        console.log("🔍 [TOPAZ EXTRACT] ✅ Stored fingerprints for", fingerprintCount, "elements");
      } else {
        console.log("🔍 [TOPAZ EXTRACT] ⏭️ No grids found to analyze - extraction complete");
      }

      console.log("🔍 [TOPAZ EXTRACT] Starting DOM observer...");
      try {
        this.domObserver.startObserving();
        console.log("🔍 [TOPAZ EXTRACT] ✅ DOM observer started successfully");
      } catch (error) {
        console.error("🔍 [TOPAZ EXTRACT] ❌ Failed to start DOM observer:", error);
        if (error && error.stack) {
          console.error("🔍 [TOPAZ EXTRACT] startObserving stack:", error.stack);
        }
      }
      
      console.log("🔍 [TOPAZ EXTRACT] =================================");
      console.log("🔍 [TOPAZ EXTRACT] performInitialExtraction completed");
      console.log("🔍 [TOPAZ EXTRACT] =================================");
    } catch (fatalError) {
      console.error("🔍 [TOPAZ EXTRACT] ❌ Fatal error in performInitialExtraction:", fatalError);
      if (fatalError && fatalError.stack) {
        console.error("🔍 [TOPAZ EXTRACT] performInitialExtraction stack:", fatalError.stack);
      }
    }
  }

  async handleUrlChanged(url) {
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    //this.contentFingerprint.clear();
    await this.configManager.setConfigFromUrl(url);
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
  }
  
  async checkAnalysisRequired() {
    console.log("🔍 [TOPAZ DEBUG] checkAnalysisRequired() called");
    try {
      console.log("🔍 [TOPAZ DEBUG] Sending CHECK_ANALYSIS_REQUIRED message to background");
      const response = await this.messageHandler
        .sendMessageToBackground({
          type: MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
          currentUrl: window.location.href,
          gridStructure: null, // Not needed for the check
        });

      console.log("🔍 [TOPAZ DEBUG] Background response for CHECK_ANALYSIS_REQUIRED:", response);
      
      // Handle different response structures
      if (response && typeof response === 'object') {
        if ('analysisRequired' in response) {
          return response.analysisRequired;
        } else if (response.success && 'analysisRequired' in response) {
          return response.analysisRequired;
        } else if (response.success && response.data && 'analysisRequired' in response.data) {
          return response.data.analysisRequired;
        }
      }
      
      console.warn("🔍 [TOPAZ DEBUG] Unexpected response structure, defaulting to true:", response);
      return true;
    } catch (error) {
      console.error("🔍 [TOPAZ DEBUG] Error in checkAnalysisRequired:", error.message || error);
      console.log("🔍 [TOPAZ DEBUG] Defaulting to analysis required due to communication failure");
      // If check fails, assume analysis is required and continue
      return true;
    }
  }

  async sendGridStructureForAnalysis(gridStructure) {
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
      
      // Auto-collapsed elements don't contribute to the count
      // Count is handled centrally when background sends HIDE_GRID_CHILDREN
    }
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

  async handleHideGridChildren(gridInstructions, totalFlaggedCount, sendResponse) {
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
    console.log("🔍 [TOPAZ DEBUG] New elements to hide:", elementsToHide.length);
    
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
    
    console.log("🔍 [TOPAZ DEBUG] Analyzed elements that were hidden but not in new instructions:", elementsToUnhide.length);
    
    // Unhide elements that were analyzed but no longer match the filter criteria
    if (elementsToUnhide.length > 0) {
      const unhiddenCount = await this.elementEffects.restoreElements(elementsToUnhide);
      console.log("🔍 [TOPAZ DEBUG] Unhidden", unhiddenCount, "analyzed elements that no longer match criteria");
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
        console.log(`🎯 Showing toast notification: ${displayCount} items blocked`);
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

  destroy() {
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
