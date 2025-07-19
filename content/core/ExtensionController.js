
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

    this.eventBus.on("message:disable", ({ sendResponse }) => {
      this.handleDisable(sendResponse);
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
  async enable() {
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;

      if (!isExtensionEnabled) {
        this.isDisabled = true;
        return;
      }
    } catch (error) {
      console.warn("🧠 TOPAZ INITIAL: Could not check extension enabled state, proceeding with initialization", error);
    }
    // COMMENTED OUT: Login functionality disabled
    // try {
    //   const response = await this.messageHandler.sendMessageToBackground({ type: MESSAGE_TYPES.GET_AUTH_STATE });

    //   if (!response?.authState?.isAuthenticated) {
    //     console.log("🧠 TOPAZ INITIAL: User not authenticated, skipping initial extraction");
    //     this.isDisabled = true;
    //     this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
    //     console.timeEnd("🧠 TOPAZ INITIAL: Config Loading");
    //     return;
    //   }
    // } catch (error) {
    //   console.warn("🧠 TOPAZ INITIAL: Could not check authentication status, proceeding with initialization", error);
    // }

    this.isDisabled = false;
    await this.configManager.setConfigFromUrl(window.location.href);
    console.timeEnd("🧠 TOPAZ INITIAL: Config Loading");

    const shouldSkip = this.configManager.shouldSkipExtraction();
    console.log('🔧 CONFIG: shouldSkipExtraction:', shouldSkip);
    console.log('🔧 CONFIG: Current config:', this.configManager.getConfig());
    
    if (!shouldSkip) {
      console.time("🧠 TOPAZ INITIAL: Grid Detection");
      await this.performInitialExtraction();
      console.timeEnd("🧠 TOPAZ INITIAL: Grid Detection");
    } else {
      console.log('🚫 TOPAZ INITIAL: Skipping extraction due to config');
    }
    this.eventBus.emit(EVENTS.EXTENSION_ENABLED);
  }

  async disable() {
    console.log("🧠 TOPAZ DISABLE: Disabling extension");
    this.isDisabled = true;
    this.domObserver.stopObserving();
    this.clearAnalysisTimeout();
    await this.elementEffects.restoreAllElements();
    this.gridManager.reset();
    this.contentFingerprint.clear();
    this.notificationManager.hide();
    this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
  }

  async performInitialExtraction() {
    if (this.isDisabled || this.configManager.shouldSkipExtraction()) {
      return;
    }
    console.log("🧠 TOPAZ INITIAL: Performing initial extraction");
    
    // Check if analysis is required before doing any work
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      console.log("🚫 TOPAZ INITIAL: No active profiles, skipping extraction");
      return;
    }
    
    this.gridManager.findAllGridContainers();

    const elementsToBlur = this.gridManager.getElementsToBlur();
    this.elementEffects.blurElements(elementsToBlur);

    const allGrids = this.gridManager.getAllGrids();
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: 0,
      grids: []
    };

    console.group(`🚀 INITIAL EXTRACTION: Processing ${allGrids.length} detected grids`);
    for (const grid of allGrids) {
      console.group(`🔍 INITIAL GRID ANALYSIS: Grid ${grid.id} with ${grid.children.length} children`);
      console.log('Grid element:', grid.element);
      console.log('Grid text preview:', grid.element.innerText.substring(0, 100) + '...');

      const childrenToAnalyze = [];

      for (const child of grid.children) {
        console.group(`🔍 Child ${child.id} initial analysis check`);
        console.log('Child element:', child.element);
        console.log('Child text:', child.text);

        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          console.log(`🗑️ AUTO-DELETE: Child ${child.id} matches previously deleted content (${autoDeleteResult.reason})`);

          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            console.log(`✅ AUTO-HIDDEN: Child ${child.id}`);
            if (this.configManager.getShowBlockCounter()) {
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
          console.log(`✅ QUEUED FOR INITIAL ANALYSIS: Child ${child.id}`);
        } else {
          console.log(`❌ SKIPPED (DUPLICATE): Child ${child.id}`);
        }
        console.groupEnd();
      }

      console.log(`📋 INITIAL ANALYSIS SUMMARY: ${childrenToAnalyze.length}/${grid.children.length} children queued for analysis`);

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
        console.log(`📤 ADDED TO INITIAL ANALYSIS QUEUE: Grid ${grid.id} with ${childrenToAnalyze.length} children`);
      } else {
        console.log(`🚫 GRID SKIPPED: No new content for initial analysis`);
      }
      console.groupEnd();
    }
    console.groupEnd();

    gridStructure.totalGrids = gridStructure.grids.length;

    if (gridStructure.totalGrids > 0) {
      console.group(`📤 SENDING FOR INITIAL ANALYSIS: ${gridStructure.totalGrids} grids with content`);

      let totalChildrenForAnalysis = 0;
      gridStructure.grids.forEach(grid => {
        totalChildrenForAnalysis += grid.children.length;
        console.log(`Grid ${grid.id}: ${grid.children.length} children`);
      });

      console.log(`📊 FINAL INITIAL ANALYSIS SUMMARY: ${totalChildrenForAnalysis} total children being sent for analysis`);

      this.sendGridStructureForAnalysis(gridStructure);

      console.time("🧠 TOPAZ INITIAL: Storing fingerprints");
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
            const results = this.contentFingerprint.storeFingerprints(elementsToStore);
            console.log(`📝 TOPAZ INITIAL: Stored ${results.stored} fingerprints for grid ${grid.id}`);
          }
        }
      }
      console.timeEnd("🧠 TOPAZ INITIAL: Storing fingerprints");
      console.groupEnd();
    } else {
      console.log(`🚫 NO INITIAL ANALYSIS NEEDED: All content was duplicate or no grids detected`);
    }

    const stats = this.contentFingerprint.getStats();
    console.log(`📊 TOPAZ Initial Fingerprint Stats: ${stats.totalFingerprints} unique fingerprints stored, ${stats.deletedFingerprints} deleted fingerprints tracked (threshold: ${stats.hammingThreshold}, min length: ${stats.minTextLength})`);

    this.domObserver.startObserving();
  }

  async handleUrlChanged(url) {
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    this.contentFingerprint.clear();
    await this.configManager.setConfigFromUrl(url);
  }

  async handleDOMMutation(data) {
    // Log detailed mutation information with actual DOM objects
    console.group(`🔄 DOM MUTATION DETECTED - ${data.mutations?.length || 0} mutations`);
    console.log('Full mutation data:', data);
    console.log('Timestamp:', data.timestamp);

    /*if (data.mutations && data.mutations.length > 0) {
      data.mutations.forEach((mutation, index) => {
        console.group(`Mutation ${index + 1}/${data.mutations.length} - Type: ${mutation.type}`);
        console.log('Target element:', mutation.target);
        console.log('Target tagName:', mutation.target?.tagName);
        console.log('Target className:', mutation.target?.className);
        console.log('Target id:', mutation.target?.id);

        if (mutation.addedNodes && mutation.addedNodes.length > 0) {
          console.log(`Added nodes (${mutation.addedNodes.length}):`, mutation.addedNodes);
          mutation.addedNodes.forEach((node, nodeIndex) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              console.log(`  Added element ${nodeIndex + 1}: ${node.tagName} (class: ${node.className}, id: ${node.id})`);
            }
          });
        }

        if (mutation.removedNodes && mutation.removedNodes.length > 0) {
          console.log(`Removed nodes (${mutation.removedNodes.length}):`, mutation.removedNodes);
          mutation.removedNodes.forEach((node, nodeIndex) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              console.log(`  Removed element ${nodeIndex + 1}: ${node.tagName} (class: ${node.className}, id: ${node.id})`);
            }
          });
        }

        if (mutation.attributeName) {
          console.log('Attribute changed:', mutation.attributeName);
          console.log('Old value:', mutation.oldValue);
          console.log('New value:', mutation.target?.getAttribute(mutation.attributeName));
        }

        console.groupEnd();
      });
      }*/
    console.groupEnd();

    console.log(`[Topaz mutation] DOM mutation triggered - Extension disabled: ${this.isDisabled}, Skip extraction: ${this.configManager.shouldSkipExtraction()}`);

    if (this.isDisabled) {
      console.log(`[Topaz mutation] 🚫 MUTATION SKIPPED: Extension is disabled`);
      return;
    }

    if (this.configManager.shouldSkipExtraction()) {
      console.log(`[Topaz mutation] 🚫 MUTATION SKIPPED: Extraction should be skipped (likely due to URL filtering or configuration)`);
      return;
    }
    
    // Check if analysis is required before doing any work
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      console.log(`[Topaz mutation] 🚫 MUTATION SKIPPED: No active profiles`);
      return;
    }
    
    console.log(`[Topaz mutation] ✅ Processing DOM mutation - URL: ${window.location.href}`);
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
            if (this.configManager.getShowBlockCounter()) {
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
            if (this.configManager.getShowBlockCounter()) {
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
            if (this.configManager.getShowBlockCounter()) {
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
      let totalChildrenForAnalysis = 0;
      gridStructure.forEach(grid => {
        totalChildrenForAnalysis += grid.children.length;
      });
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
    try {
      const response = await this.messageHandler
        .sendMessageToBackground({
          type: MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
          gridStructure: null, // Not needed for the check
        });

      return response.analysisRequired;
    } catch (error) {
      // If check fails, assume analysis is required and continue
      console.warn('Failed to check if analysis is required, assuming analysis is needed:', error);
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

    // Check if analysis is required
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      return;
    }

    console.groupCollapsed(
      "%c📡 API REQUEST SENT - Grid Analysis",
      "color: white; background: #2563eb; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
    );

    if (gridStructure && gridStructure.grids) {
      gridStructure.grids.forEach((grid, index) => {
        const gridObj = this.gridManager.getGridById(grid.id);
        console.log(
          `Grid ${index + 1} DOM element:`,
          gridObj ? gridObj.element : `Grid not found for ID: ${grid.id}`,
        );
        if (grid.children && grid.children.length > 0) {
          console.groupCollapsed("Children DOM elements:");
          grid.children.forEach((child) => {
            const result = this.gridManager.findChildById(child.id);
            console.log(
              `  ${child.id}:`,
              result
                ? result.child.element
                : `Element not found for ID: ${child.id}`,
            );
          });
          console.groupEnd();
        }
      });
    }
    console.groupEnd();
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

  handleDisable(sendResponse) {
    this.disable();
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
    console.log(`🚨 TOPAZ ERROR: ${errorType}:`, errorMessage);
    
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
