/**
 * Main controller that orchestrates all extension components
 */
class ExtensionController {
  constructor() {
    this.isDisabled = false;
    this.analysisTimeout = null;

    // Initialize EventBus
    this.eventBus = new EventBus();

    // Initialize all managers
    this.configManager = new ConfigManager(this.eventBus);
    this.gridManager = new GridManager();
    this.domObserver = new DOMObserver(this.eventBus);
    this.navigationManager = new NavigationManager(this.eventBus);
    this.messageHandler = new MessageHandler(this.eventBus);
    this.notificationManager = new NotificationManager();
    this.elementEffects = new ElementEffects();

    // Setup event listeners
    this.setupEventListeners();

    // Setup message listener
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

  disable() {
    this.isDisabled = true;
    this.domObserver.stopObserving();
    this.navigationManager.removeNavigationListeners();
    this.clearAnalysisTimeout();
    this.elementEffects.restoreAllElements();
    this.gridManager.reset();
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
    const gridStructure = this.gridManager.getGridJSON();
    this.sendGridStructureForAnalysis(gridStructure);
    this.domObserver.startObserving();
  }

  async handleUrlChanged(url) {
    console.log(
      "%c🚀 NAVIGATION DETECTED - NEW PAGE LOAD 🚀",
      "color: white; background: #ff6b6b; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
    );

    console.time("🧠 TOPAZ NAVIGATION: Total Navigation Time");
    console.log("🧠 TOPAZ NAVIGATION: URL changed to:", url);

    this.clearAnalysisTimeout();
    this.gridManager.reset();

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
      this.elementEffects.blurElements(grid.children);

      gridStructure.push({
        id: grid.id,
        gridText: grid.element.innerText,
        children: grid.children.map((child) => ({
          id: child.id,
          text: child.text,
        })),
      });
    }

    // Handle existing grids with new or changed children
    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) continue;

      this.gridManager.updateGridChildren(currentGrid);

      const newChildren = currentGrid.children.filter(
        (child) => !previousGrid.childrenData.has(child.id),
      );

      // Also check for content changes in existing children
      const changedChildren = currentGrid.children.filter(
        (child) =>
          previousGrid.childrenData.has(child.id) &&
          previousGrid.childrenData.get(child.id) !== child.text,
      );

      const childrenToAnalyze = [...newChildren, ...changedChildren];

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

    // Send for analysis if there are changes
    if (gridStructure.length > 0) {
      const analysisData = {
        timestamp: new Date().toISOString(),
        totalGrids: gridStructure.length,
        grids: gridStructure,
      };

      this.sendGridStructureForAnalysis(analysisData);
    }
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
    console.time("🧠 TOPAZ API: Analysis Response Time");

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
    console.timeEnd("🧠 TOPAZ API: Analysis Response Time");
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
    this.eventBus.destroy();
  }
}
