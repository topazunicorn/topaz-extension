/**
 * Main controller that orchestrates all extension components
 */
class ExtensionController {
  constructor() {
    this.isDisabled = false;
    this.analysisTimeout = null;
    this.eventBus = new EventBus();
    this.configManager = new ConfigManager(this.eventBus);
    this.gridManager = new GridManager();
    this.domObserver = new DOMObserver(this.eventBus);
    this.navigationManager = new NavigationManager(this.eventBus);
    this.messageHandler = new MessageHandler(this.eventBus);
    this.notificationManager = new NotificationManager();
    this.elementEffects = new ElementEffects();
    this.contentFingerprint = new ContentFingerprint();
    this.setupEventListeners();
    this.messageHandler.setupMessageListener();
  }

  /**
   * Setup event listeners for coordination between components
   */
  setupEventListeners() {
    this.eventBus.on(EVENTS.DOM_MUTATED, (data) => {
      this.handleDOMMutation(data);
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

    // Listen for config updates to sync tagsToIgnore with GridManager
    this.eventBus.on(EVENTS.CONFIG_UPDATED, (config) => {
      this.handleConfigUpdate(config);
    });
  }

  async enable() {
    console.time("🧠 TOPAZ INITIAL: Config Loading");
    
    // Check if extension is disabled in storage
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
      
      if (!isExtensionEnabled) {
        console.log(
          "🧠 TOPAZ INITIAL: Extension disabled in storage, skipping initial extraction",
          { extensionEnabled: isExtensionEnabled }
        );
        this.isDisabled = true;
        console.timeEnd("🧠 TOPAZ INITIAL: Config Loading");
        return;
      }
    } catch (error) {
      console.warn("🧠 TOPAZ INITIAL: Could not check extension enabled state, proceeding with initialization", error);
    }
    
    this.isDisabled = false;
    await this.configManager.setConfigFromUrl(window.location.href);
    console.timeEnd("🧠 TOPAZ INITIAL: Config Loading");

    this.navigationManager.setupNavigationListeners();
    if (!this.configManager.shouldSkipExtraction()) {
      console.time("🧠 TOPAZ INITIAL: Grid Detection");
      this.performInitialExtraction();
      console.timeEnd("🧠 TOPAZ INITIAL: Grid Detection");
    }
    this.eventBus.emit(EVENTS.EXTENSION_ENABLED);
  }

  async disable() {
    console.log("🧠 TOPAZ DISABLE: Disabling extension");
    this.isDisabled = true;
    this.domObserver.stopObserving();
    this.navigationManager.removeNavigationListeners();
    this.clearAnalysisTimeout();
    await this.elementEffects.restoreAllElements();
    this.gridManager.reset();
    this.contentFingerprint.clear();
    this.notificationManager.hide();
    this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
  } 

  performInitialExtraction() {
    if (this.isDisabled || this.configManager.shouldSkipExtraction()) {
      return;
    }
    console.time("🧠 TOPAZ INITIAL: Grid Algorithm");
    this.gridManager.findAllGridContainers();
    console.timeEnd("🧠 TOPAZ INITIAL: Grid Algorithm");

    const elementsToBlur = this.gridManager.getElementsToBlur();
    this.elementEffects.blurElements(elementsToBlur);
    
    // Get grid structure and filter out duplicates
    const allGrids = this.gridManager.getAllGrids();
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: 0,
      grids: []
    };

    // Process each grid and filter children through fingerprinting
    console.group(`🚀 INITIAL EXTRACTION: Processing ${allGrids.length} detected grids`);
    for (const grid of allGrids) {
      console.group(`🔍 INITIAL GRID ANALYSIS: Grid ${grid.id} with ${grid.children.length} children`);
      console.log('Grid element:', grid.element);
      console.log('Grid text preview:', grid.element.innerText.substring(0, 100) + '...');
      
      const childrenToAnalyze = [];
      
      // Check each child's fingerprint and auto-delete status
      for (const child of grid.children) {
        console.group(`🔍 Child ${child.id} initial analysis check`);
        console.log('Child element:', child.element);
        console.log('Child text:', child.text);
        
        // Check if content should be auto-deleted based on previous AI decisions
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
        
        if (autoDeleteResult.shouldDelete) {
          console.log(`🗑️ AUTO-DELETE: Child ${child.id} matches previously deleted content (${autoDeleteResult.reason})`);
          
          // Immediately hide the element without analysis
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
          
          if (hiddenCount > 0) {
            console.log(`✅ AUTO-HIDDEN: Child ${child.id}`);
            this.notificationManager.incrementBlockedCount(hiddenCount);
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

      // Only add grid if it has children that need analysis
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

    // Send for analysis and store fingerprints
    if (gridStructure.totalGrids > 0) {
      console.group(`📤 SENDING FOR INITIAL ANALYSIS: ${gridStructure.totalGrids} grids with content`);
      
      let totalChildrenForAnalysis = 0;
      gridStructure.grids.forEach(grid => {
        totalChildrenForAnalysis += grid.children.length;
        console.log(`Grid ${grid.id}: ${grid.children.length} children`);
      });
      
      console.log(`📊 FINAL INITIAL ANALYSIS SUMMARY: ${totalChildrenForAnalysis} total children being sent for analysis`);
      
      this.sendGridStructureForAnalysis(gridStructure);
      
      // Store fingerprints of elements being analyzed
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
    console.log(
      "%c🚀 NAVIGATION DETECTED - NEW PAGE LOAD 🚀",
      "color: white; background: #ff6b6b; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
    );
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    // Clear fingerprints for new page
    this.contentFingerprint.clear();
    console.log("🧠 TOPAZ NAVIGATION: Cleared content fingerprints");

    console.time("🧠 TOPAZ NAVIGATION: Config Loading");
    await this.configManager.setConfigFromUrl(url);
    console.timeEnd("🧠 TOPAZ NAVIGATION: Config Loading");

    console.timeEnd("🧠 TOPAZ NAVIGATION: Total Navigation Time");
  }

  handleConfigUpdate(config) {
    if (!config || !config.tagsToIgnore) {
      return;
    }

    this.gridManager.setTagsToIgnore(config.tagsToIgnore);
  }

  handleDOMMutation(data) {
    if (this.isDisabled || this.configManager.shouldSkipExtraction()) {
      return;
    }

    console.time("🧠 TOPAZ MUTATION: Grid Algorithm");
    const previousGrids = this.gridManager.getAllGrids().map((grid) => ({
      id: grid.id,
      element: grid.element,
      childrenData: new Map(
        grid.children.map((child) => [child.id, child.text]),
      ),
    }));

    // Find new grids
    const newGrids = this.gridManager.findAllGridContainers();
    console.timeEnd("🧠 TOPAZ MUTATION: Grid Algorithm");
    const currentGrids = this.gridManager.getAllGrids();

    // Process new grids and changed grids
    const gridStructure = [];

    // Handle completely new grids
    for (const grid of newGrids) {
      console.group(`🆕 NEW GRID ANALYSIS: Grid ${grid.id} with ${grid.children.length} children`);
      console.log('Grid element:', grid.element);
      console.log('Grid text preview:', grid.element.innerText.substring(0, 100) + '...');
      
      const childrenToAnalyze = [];
      
      // Check each child's fingerprint and auto-delete status before adding
      for (const child of grid.children) {
        console.group(`🔍 Child ${child.id} analysis check`);
        console.log('Child element:', child.element);
        console.log('Child text:', child.text);
        
        // Check if content should be auto-deleted based on previous AI decisions
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
        
        if (autoDeleteResult.shouldDelete) {
          console.log(`🗑️ AUTO-DELETE: Child ${child.id} matches previously deleted content (${autoDeleteResult.reason})`);
          
          // Immediately hide the element without analysis
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
          
          if (hiddenCount > 0) {
            console.log(`✅ AUTO-HIDDEN: Child ${child.id}`);
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
          console.log(`✅ QUEUED FOR ANALYSIS: Child ${child.id}`);
        } else {
          console.log(`❌ SKIPPED (DUPLICATE): Child ${child.id}`);
        }
        console.groupEnd();
      }

      console.log(`📋 ANALYSIS SUMMARY: ${childrenToAnalyze.length}/${grid.children.length} children queued for analysis`);

      // Only add grid if it has children that need analysis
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
        
        console.log(`📤 ADDED TO ANALYSIS QUEUE: Grid ${grid.id} with ${childrenToAnalyze.length} children`);
      } else {
        console.log(`🚫 GRID SKIPPED: No new content to analyze`);
      }
      console.groupEnd();
    }

    // Handle existing grids with new or changed children
    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) continue;

      console.group(`🔄 EXISTING GRID ANALYSIS: Grid ${currentGrid.id}`);
      console.log('Grid element:', currentGrid.element);

      this.gridManager.updateGridChildren(currentGrid);

      // Find new children (not in previous snapshot)
      const newChildren = currentGrid.children.filter(
        (child) => !previousGrid.childrenData.has(child.id),
      );

      // Check for content changes in existing children
      const changedChildren = currentGrid.children.filter(
        (child) =>
          previousGrid.childrenData.has(child.id) &&
          previousGrid.childrenData.get(child.id) !== child.text,
      );

      console.log(`📊 CHANGE DETECTION: ${newChildren.length} new children, ${changedChildren.length} changed children`);

      // Filter out duplicates using fingerprinting
      const childrenToAnalyze = [];
      
      // Check new children
      console.group(`🆕 NEW CHILDREN ANALYSIS (${newChildren.length} found)`);
      for (const child of newChildren) {
        console.group(`🔍 New child ${child.id} analysis check`);
        console.log('Child element:', child.element);
        console.log('Child text:', child.text);
        
        // Check if content should be auto-deleted based on previous AI decisions
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
        
        if (autoDeleteResult.shouldDelete) {
          console.log(`🗑️ AUTO-DELETE: New child ${child.id} matches previously deleted content (${autoDeleteResult.reason})`);
          
          // Immediately hide the element without analysis
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
          
          if (hiddenCount > 0) {
            console.log(`✅ AUTO-HIDDEN: New child ${child.id}`);
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
          console.log(`✅ QUEUED FOR ANALYSIS: New child ${child.id}`);
        } else {
          console.log(`❌ SKIPPED (DUPLICATE): New child ${child.id}`);
        }
        console.groupEnd();
      }
      console.groupEnd();
      
      // Check changed children
      console.group(`🔄 CHANGED CHILDREN ANALYSIS (${changedChildren.length} found)`);
      for (const child of changedChildren) {
        console.group(`🔍 Changed child ${child.id} analysis check`);
        console.log('Child element:', child.element);
        console.log('Old text:', previousGrid.childrenData.get(child.id));
        console.log('New text:', child.text);
        
        // Check if content should be auto-deleted based on previous AI decisions
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
        
        if (autoDeleteResult.shouldDelete) {
          console.log(`🗑️ AUTO-DELETE: Changed child ${child.id} matches previously deleted content (${autoDeleteResult.reason})`);
          
          // Immediately hide the element without analysis
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);
          
          if (hiddenCount > 0) {
            console.log(`✅ AUTO-HIDDEN: Changed child ${child.id}`);
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
          console.log(`✅ QUEUED FOR ANALYSIS: Changed child ${child.id}`);
        } else {
          console.log(`❌ SKIPPED (DUPLICATE): Changed child ${child.id}`);
        }
        console.groupEnd();
      }
      console.groupEnd();

      console.log(`📋 ANALYSIS SUMMARY: ${childrenToAnalyze.length}/${newChildren.length + changedChildren.length} children queued for analysis`);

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
        
        console.log(`📤 ADDED TO ANALYSIS QUEUE: Grid ${currentGrid.id} with ${childrenToAnalyze.length} children`);
      } else {
        console.log(`🚫 GRID SKIPPED: No new content to analyze`);
      }
      console.groupEnd();
    }

    // Send for analysis if there are changes
    if (gridStructure.length > 0) {
      console.group(`📤 SENDING FOR ANALYSIS: ${gridStructure.length} grids with content`);
      
      let totalChildrenForAnalysis = 0;
      gridStructure.forEach(grid => {
        totalChildrenForAnalysis += grid.children.length;
        console.log(`Grid ${grid.id}: ${grid.children.length} children`);
      });
      
      console.log(`📊 FINAL ANALYSIS SUMMARY: ${totalChildrenForAnalysis} total children being sent for analysis`);
      
      const analysisData = {
        timestamp: new Date().toISOString(),
        totalGrids: gridStructure.length,
        grids: gridStructure,
      };

      this.sendGridStructureForAnalysis(analysisData);
      
      // Store fingerprints of elements being sent for analysis
      console.time("🧠 TOPAZ: Storing fingerprints");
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
            const results = this.contentFingerprint.storeFingerprints(elementsToStore);
            console.log(`📝 TOPAZ: Stored ${results.stored} fingerprints for grid ${grid.id}`);
          }
        }
      }
      console.timeEnd("🧠 TOPAZ: Storing fingerprints");
      console.groupEnd();
    } else {
      console.log(`🚫 NO ANALYSIS NEEDED: All content was duplicate or no changes detected`);
    }
    
    // Log fingerprint statistics
    const stats = this.contentFingerprint.getStats();
    console.log(`📊 TOPAZ Fingerprint Stats: ${stats.totalFingerprints} unique fingerprints stored (threshold: ${stats.hammingThreshold}, min length: ${stats.minTextLength})`);
  }

  sendGridStructureForAnalysis(gridStructure) {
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

    console.groupCollapsed(
      "%c📡 API REQUEST SENT - Grid Analysis",
      "color: white; background: #2563eb; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
    );

    // Show actual DOM elements being sent for analysis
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

  /**
   * Clear analysis timeout
   */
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
    console.groupCollapsed(
      "%c✅ API RESPONSE RECEIVED - Grid Analysis Complete",
      "color: white; background: #059669; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
    );

    // Show actual DOM elements being hidden
    if (gridInstructions && Array.isArray(gridInstructions)) {
      gridInstructions.forEach((instructionObj, index) => {
        console.log(`Instruction ${index + 1}:`, instructionObj);
        Object.entries(instructionObj).forEach(([gridId, childIds]) => {
          const gridObj = this.gridManager.getGridById(gridId);
          console.log(
            `Grid ${gridId} DOM element:`,
            gridObj ? gridObj.element : `Grid not found for ID: ${gridId}`,
          );
          console.groupCollapsed(`Hiding ${childIds.length} child elements:`);
          childIds.forEach((childId) => {
            const result = this.gridManager.findChildById(childId);
            if (result && result.child.element) {
              console.log(`  ${childId}:`, result.child.element);
            } else {
              console.log(`  ${childId}: Element not found`);
            }
          });
          console.groupEnd();
        });
      });
    }
    console.groupEnd();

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
        // Mark fingerprints of hidden elements as deleted for future auto-deletion
    if (elementsToHide.length > 0) {
      console.time("🧠 TOPAZ: Marking fingerprints as deleted");
      const deletionResults = this.contentFingerprint.markFingerprintsAsDeleted(
        elementsToHide.map(el => el.element)
      );
      console.timeEnd("🧠 TOPAZ: Marking fingerprints as deleted");
      
      console.log(`🗑️ DELETION TRACKING: Marked ${deletionResults.marked} new fingerprints as deleted (${deletionResults.alreadyDeleted} were already deleted)`);
    }
    const hidingMethod = this.configManager.getHidingMethod();
    const markedCount = this.elementEffects.hideElements(
      elementsToHide,
      hidingMethod,
    );
    

    
    if (markedCount > 0) {
      this.notificationManager.incrementBlockedCount(markedCount);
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

    // Find element in grid manager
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
      // Try to unhide without element reference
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

  /**
   * Destroy the controller and all components
   */
  destroy() {
    this.disable();
    this.configManager.destroy();
    this.gridManager.destroy();
    this.domObserver.destroy();
    this.navigationManager.destroy();
    this.messageHandler.destroy();
    this.notificationManager.destroy();
    this.elementEffects.destroy();
    this.contentFingerprint.clear();
    this.eventBus.destroy();
  }
}
