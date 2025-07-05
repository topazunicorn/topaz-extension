function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

class StateManagement {
  constructor(gridTracker) {
    this.gridTracker = gridTracker;
    this.contentObserver = null;
    this.tagsToIgnore = [];
    this.tagsToCollapse = [];
    this.command = null;
    this.mutationTimeout = null;
    this.analysisTimeout = null;
    this.loadingOverlay = null;
    this.isDisabled = false;
    this.messageListenerSetup = false;
    
    // Bind methods to preserve 'this' context
    this.handleMutation = this.handleMutation.bind(this);
    this.processMutations = this.processMutations.bind(this);
    this.setupMessageListener = this.setupMessageListener.bind(this);
    this.setupSPANavigationListener = this.setupSPANavigationListener.bind(this);
  }

  resetState() {
    // Reset config variables only - keep listeners alive
    this.tagsToIgnore = [];
    this.tagsToCollapse = [];
    this.command = null;
  }

  disable() {
    this.gridTracker.clearAllBlurs();
    console.log('[Topaz] ENABLE/DISABLE: Disabling extension');
    
    // Set disabled state first to prevent any further actions
    this.isDisabled = true;
    
    // Kill all listeners and observers
    this.stopObserving();
    
    // Kill SPA navigation listeners
    if (window.navigation) {
      if (this.navigationSuccessHandler) {
        window.navigation.removeEventListener('navigatesuccess', this.navigationSuccessHandler);
        this.navigationSuccessHandler = null;
      }
      if (this.navigationErrorHandler) {
        window.navigation.removeEventListener('navigateerror', this.navigationErrorHandler);
        this.navigationErrorHandler = null;
      }
    }
    
    // Keep message listeners alive so we can receive Enable commands
    // Note: messageListenerSetup remains true since we don't remove the listener
    
    // Kill window listeners
    window.removeEventListener('load', arguments.callee);
    window.removeEventListener('DOMContentLoaded', arguments.callee);
    
    // Clear all timeouts
    this.clearTimeouts();
    
    // Reset grid tracker and state
    this.gridTracker.reset();
    this.tagsToIgnore = [];
    this.tagsToCollapse = [];
    this.command = null;
    
    console.log('[Topaz] ENABLE/DISABLE: Extension disabled');
  }

  enable(config = null) {
    console.log('[Topaz] ENABLE/DISABLE: Enabling extension');
    console.log('[Topaz] ENABLE/DISABLE: Config received:', config);
    console.log('[Topaz] ENABLE/DISABLE: Current state before enable:', {
      isDisabled: this.isDisabled,
      tagsToIgnore: this.tagsToIgnore,
      tagsToCollapse: this.tagsToCollapse,
      command: this.command,
      messageListenerSetup: this.messageListenerSetup,
      hasObserver: this.contentObserver !== null
    });
    
    // Reset disabled state
    this.isDisabled = false;
    console.log('[Topaz] ENABLE/DISABLE: Disabled state reset to false');
    
    // Apply config if provided
    if (config) {
      console.log('[Topaz] ENABLE/DISABLE: Applying provided config:', config);
      this.applyConfig(config, true); // Force apply during initialization
    } else {
      console.log('[Topaz] ENABLE/DISABLE: No config provided, applying defaults');
      // Set default values when no config is provided
      this.applyConfig({
        tagsToIgnore: [],
        tagsToCollapse: [],
        command: null
      }, true); // Force apply during initialization
    }
    
    console.log('[Topaz] ENABLE/DISABLE: State after config application:', {
      tagsToIgnore: this.tagsToIgnore,
      tagsToCollapse: this.tagsToCollapse,
      command: this.command
    });
    
    // Setup SPA navigation listener
    console.log('[Topaz] ENABLE/DISABLE: Setting up SPA navigation listener');
    this.setupSPANavigationListener();
    
    // Setup message listener (if not already set up)
    if (!this.messageListenerSetup) {
      console.log('[Topaz] ENABLE/DISABLE: Setting up message listener (first time)');
      this.setupMessageListener();
      this.messageListenerSetup = true;
    } else {
      console.log('[Topaz] ENABLE/DISABLE: Message listener already set up, skipping');
    }
    
    // Trigger initial extraction
    if (!this.isDisabled) {
      console.log('[Topaz] ENABLE/DISABLE: Triggering initial extraction with config:', config);
      handleInitialExtraction(config);
    } else {
      console.log('[Topaz] ENABLE/DISABLE: Extension is disabled, skipping initial extraction');
    }
    
    console.log('[Topaz] ENABLE/DISABLE: Extension enabled and extraction started');
    console.log('[Topaz] ENABLE/DISABLE: Final state after enable:', {
      isDisabled: this.isDisabled,
      tagsToIgnore: this.tagsToIgnore,
      tagsToCollapse: this.tagsToCollapse,
      command: this.command,
      messageListenerSetup: this.messageListenerSetup,
      hasObserver: this.contentObserver !== null
    });
  }

  startObserving() {
    // Don't start observing if extension is disabled
    if (this.isDisabled) {
      console.log('[Topaz] ENABLE/DISABLE: Skipping observer start - extension is disabled');
      return;
    }
    
    if (this.contentObserver) {
      this.contentObserver.disconnect();
    }
    this.contentObserver = new MutationObserver(this.handleMutation);
    const observerConfig = {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: true,
    };

    // Watch the entire body to catch all content changes (including infinite scroll)
    this.contentObserver.observe(document.body, observerConfig);
  }

  stopObserving() {
    if (this.contentObserver) {
      this.contentObserver.disconnect();
      this.contentObserver = null;
    }
  }

  clearTimeouts() {
    if (this.mutationTimeout) {
      clearTimeout(this.mutationTimeout);
      this.mutationTimeout = null;
    }
    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }
  }

  handleMutation(mutationsList, observer) {
    // Don't process mutations if extension is disabled
    if (this.isDisabled) {
      return;
    }
    
    const timeoutDuration = 100;

    // Track grid count before processing
    const gridCountBefore = this.gridTracker.getAllGrids().length;

    clearTimeout(this.mutationTimeout);
    this.mutationTimeout = setTimeout(() => {
      this.processMutations(mutationsList, gridCountBefore);
    }, timeoutDuration);
  }

  processMutations(mutationsList, gridCountBefore) {
    console.log('[Topaz] EXTRACTION: processMutations called with:', {
      mutationsCount: mutationsList.length,
      gridCountBefore: gridCountBefore,
      isDisabled: this.isDisabled
    });
    
    // Don't process mutations if extension is disabled
    if (this.isDisabled) {
      console.log('[Topaz] ENABLE/DISABLE: Skipping mutation processing - extension is disabled');
      return;
    }
    
    const previousGrids = this.gridTracker.getAllGrids().map((grid) => ({
      id: grid.id,
      element: grid.element,
      childrenIds: new Set(grid.children.map((child) => child.id)),
    }));

    console.log('[Topaz] EXTRACTION: Finding grid containers after mutations');
    this.gridTracker.findAllGridContainers();
    const currentGrids = this.gridTracker.getAllGrids();
    console.log('[Topaz] EXTRACTION: Grid detection results:', {
      previousGridCount: previousGrids.length,
      currentGridCount: currentGrids.length,
      gridCountBefore: gridCountBefore
    });
    
    const gridStructure = [];

    // Add new grids in their entirety
    const newGrids = currentGrids.slice(gridCountBefore);
    console.log('[Topaz] EXTRACTION: Processing new grids:', {
      newGridCount: newGrids.length,
      newGridIds: newGrids.map(g => g.id)
    });
    
    for (const grid of newGrids) {
      console.log('[Topaz] EXTRACTION: Processing new grid:', {
        gridId: grid.id,
        childrenCount: grid.children.length
      });
      
      grid.children.forEach((child) => {
        this.gridTracker.blurElementById(child.id);
      });

      gridStructure.push({
        id: grid.id,
        gridText: grid.element.innerText,
        children: grid.children.map((child) => ({
          id: child.id,
          text: child.text,
        })),
      });
    }

    // Add only new children from previously existing grids
    let newChildrenCount = 0;
    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) continue;

      this.gridTracker.updateGridChildren(currentGrid);

      const newChildren = currentGrid.children.filter(
        (child) => !previousGrid.childrenIds.has(child.id),
      );

      if (newChildren.length > 0) {
        console.log('[Topaz] EXTRACTION: Found new children in existing grid:', {
          gridId: currentGrid.id,
          newChildrenCount: newChildren.length
        });
        newChildrenCount += newChildren.length;
        
        newChildren.forEach((child) => {
          this.gridTracker.blurElementById(child.id);
        });

        gridStructure.push({
          id: currentGrid.id,
          gridText: currentGrid.element.innerText,
          children: newChildren.map((child) => ({
            id: child.id,
            text: child.text,
          })),
        });
      }
    }

    console.log('[Topaz] EXTRACTION: Mutation processing complete:', {
      totalNewGrids: newGrids.length,
      totalNewChildren: newChildrenCount,
      gridStructureLength: gridStructure.length,
      willSendForAnalysis: gridStructure.length > 0
    });

    if (gridStructure.length > 0) {
      const analysisData = {
        timestamp: new Date().toISOString(),
        totalGrids: gridStructure.length,
        grids: gridStructure,
      };

      console.log('[Topaz] EXTRACTION: Sending mutation-detected content for analysis');
      this.sendGridStructureForAnalysis(analysisData);
    } else {
      console.log('[Topaz] EXTRACTION: No new content detected - skipping analysis');
    }
  }

  applyConfig(config, forceApply = false) {
    console.log('[Topaz] ENABLE/DISABLE: applyConfig called with:', {
      config: config,
      forceApply: forceApply,
      isDisabled: this.isDisabled
    });
    
    // Don't apply config if extension is disabled (unless forced during initialization)
    if (this.isDisabled && !forceApply) {
      console.log('[Topaz] ENABLE/DISABLE: Skipping config application - extension is disabled');
      return false;
    }
    
    if (!config) {
      console.log('[Topaz] ENABLE/DISABLE: No config provided to applyConfig');
      return false;
    }
    
    console.log('[Topaz] ENABLE/DISABLE: Before applying config:', {
      currentTagsToIgnore: this.tagsToIgnore,
      currentTagsToCollapse: this.tagsToCollapse,
      currentCommand: this.command
    });
    
    this.tagsToIgnore = config.tagsToIgnore || [];
    this.gridTracker.setTagsToIgnore(config.tagsToIgnore || []);
    this.tagsToCollapse = config.tagsToCollapse || [];
    this.command = config.command;
    
    console.log('[Topaz] ENABLE/DISABLE: After applying config:', {
      newTagsToIgnore: this.tagsToIgnore,
      newTagsToCollapse: this.tagsToCollapse,
      newCommand: this.command
    });
    
    return true;
  }

  createResponse(success, message = '', extraData = {}) {
    return {
      success: success,
      message: message,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      ...extraData
    };
  }

  sendGridStructureForAnalysis(gridStructure) {
    console.log('[Topaz] EXTRACTION: sendGridStructureForAnalysis called');
    console.log('[Topaz] EXTRACTION: Grid structure to analyze:', {
      totalGrids: gridStructure ? gridStructure.totalGrids : 0,
      hasGrids: gridStructure && gridStructure.grids && gridStructure.grids.length > 0,
      gridSummary: gridStructure && gridStructure.grids ? gridStructure.grids.map(g => ({
        id: g.id,
        childrenCount: g.children ? g.children.length : 0
      })) : []
    });
    
    // Don't send for analysis if extension is disabled
    if (this.isDisabled) {
      console.log('[Topaz] ENABLE/DISABLE: Skipping grid structure analysis - extension is disabled');
      return;
    }
    
    if (!gridStructure || gridStructure.totalGrids === 0) {
      console.log('[Topaz] EXTRACTION: No grid structure to analyze - skipping');
      return;
    }

    console.log('[Topaz] EXTRACTION: Setting up analysis timeout (3s) for blur clearing');
    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }

    this.analysisTimeout = setTimeout(() => {
      console.log('[Topaz] EXTRACTION: Analysis timeout reached - clearing blurs');
      // Double-check disabled state before clearing blurs
      if (!this.isDisabled) {
        this.gridTracker.clearAllBlurs();
        console.log('[Topaz] EXTRACTION: Blurs cleared due to timeout');
      } else {
        console.log('[Topaz] EXTRACTION: Extension disabled - skipping blur clearing');
      }
      this.analysisTimeout = null;
    }, 3000);

    console.log('[Topaz] EXTRACTION: Sending grid structure to background for analysis');
    sendMessageToBackground({
      type: "ANALYZE_GRID_STRUCTURE",
      gridStructure: gridStructure,
    });
    console.log('[Topaz] EXTRACTION: Grid structure sent to background successfully');
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case "GET_CONFIG":
          console.log('[Topaz] ENABLE/DISABLE: GET_CONFIG message received:', {
            hasConfig: !!message.config,
            config: message.config,
            currentState: {
              isDisabled: this.isDisabled,
              tagsToIgnore: this.tagsToIgnore,
              tagsToCollapse: this.tagsToCollapse,
              command: this.command
            }
          });
          this.applyConfig(message.config);
          console.log('[Topaz] ENABLE/DISABLE: GET_CONFIG message processed successfully');
          sendResponse(this.createResponse(true, 'Config retrieved', { config: message.config }));
          break;
        case "DISABLE":
          this.disable();
          sendResponse(this.createResponse(true, 'Extension disabled and all functionality stopped'));
          break;
        case "ENABLE":
          console.log('[Topaz] ENABLE/DISABLE: ENABLE message received:', {
            hasConfig: !!message.config,
            config: message.config,
            currentState: {
              isDisabled: this.isDisabled,
              tagsToIgnore: this.tagsToIgnore,
              tagsToCollapse: this.tagsToCollapse,
              command: this.command
            }
          });
          // Use the centralized enable method with optional config
          this.enable(message.config || null);
          console.log('[Topaz] ENABLE/DISABLE: ENABLE message processed successfully');
          sendResponse(this.createResponse(true, 'Extension enabled and functionality restored'));
          break;
        case "HIDE_GRID_CHILDREN":
          console.log('[Topaz] EXTRACTION: HIDE_GRID_CHILDREN message received:', {
            hasInstructions: !!(message.gridInstructions && Array.isArray(message.gridInstructions)),
            instructionCount: message.gridInstructions ? message.gridInstructions.length : 0,
            instructions: message.gridInstructions,
            isDisabled: this.isDisabled
          });
          
          // Don't process hide instructions if extension is disabled
          if (this.isDisabled) {
            console.log('[Topaz] ENABLE/DISABLE: Skipping hide grid children - extension is disabled');
            sendResponse(this.createResponse(false, 'Extension is disabled', { markedCount: 0 }));
            break;
          }
          
          console.log('[Topaz] EXTRACTION: Clearing analysis timeout');
          if (this.analysisTimeout) {
            clearTimeout(this.analysisTimeout);
            this.analysisTimeout = null;
          }

          if (
            message.gridInstructions &&
            Array.isArray(message.gridInstructions)
          ) {
            console.log('[Topaz] EXTRACTION: Processing hide instructions - clearing blurs and applying permanent hiding');
            this.gridTracker.clearAllBlurs();
            
            const markedCount = this.gridTracker.hideGridChildrenByIds(message.gridInstructions);
            console.log('[Topaz] EXTRACTION: Hide instructions processed:', {
              markedCount: markedCount,
              willSendStats: markedCount > 0
            });
            
            if (markedCount > 0) {
              console.log('[Topaz] EXTRACTION: Sending content blocked stats to background');
              sendMessageToBackground({
                type: "CONTENT_BLOCKED",
                blockedCount: markedCount,
                currentUrl: window.location.href,
              });
            }
            sendResponse(this.createResponse(true, 'Grid children hidden', { markedCount }));
          } else {
            console.log('[Topaz] EXTRACTION: No valid grid instructions received');
            sendResponse(this.createResponse(true, 'No grid instructions provided', { markedCount: 0 }));
          }
          
          console.log('[Topaz] EXTRACTION: Restarting observer after hide operations');
          this.startObserving();
          break;

        case "STOP_OBSERVING":
          this.stopObserving();
          sendResponse(this.createResponse(true, 'Observer stopped'));
          break;

        case "UNHIDE_ELEMENT":
          // Don't process unhide if extension is disabled
          if (this.isDisabled) {
            console.log('[Topaz] ENABLE/DISABLE: Skipping unhide element - extension is disabled');
            sendResponse(this.createResponse(false, 'Extension is disabled'));
            break;
          }
          
          if (message.elementId) {
            const success = this.gridTracker.unhideElementById(message.elementId);
            const responseMessage = success ? "Element unhidden" : "Element not found";
            sendResponse(this.createResponse(success, responseMessage, { elementId: message.elementId }));
          } else {
            sendResponse(this.createResponse(false, "Missing element ID"));
          }
          break;

        case "GET_HIDDEN_ELEMENTS":
          const hiddenElements = this.gridTracker.getHiddenElements();

          if (!Array.isArray(hiddenElements)) {
            sendResponse(this.createResponse(false, "Invalid hidden elements data"));
            break;
          }
        
          const cleanHiddenElements = hiddenElements.map((item) => ({
            id: item.id,
            text: item.text,
          }));

          try {
            sendResponse(this.createResponse(true, 'Hidden elements retrieved', { 
              hiddenElements: cleanHiddenElements,
              count: cleanHiddenElements.length
            }));
          } catch (error) {
            sendResponse(this.createResponse(false, 'Error sending hidden elements response'));
          }
          break;

        default:
          sendResponse(this.createResponse(false, `Unknown message type: ${message.type}`));
      }

      return true;
    });
  }

  setupSPANavigationListener() {
    if (window.navigation) {
      // Remove existing listeners first to avoid duplicates
      if (this.navigationSuccessHandler) {
        window.navigation.removeEventListener('navigatesuccess', this.navigationSuccessHandler);
      }
      if (this.navigationErrorHandler) {
        window.navigation.removeEventListener('navigateerror', this.navigationErrorHandler);
      }
      
      // Create new handlers
      this.navigationSuccessHandler = (event) => {
        setTimeout(() => {
          // Don't extract if extension is disabled
          if (!this.isDisabled) {
            handleInitialExtraction(null);
          }
        }, 0);
      };
      
      this.navigationErrorHandler = (event) => {
        // Silent error handling
      };
      
      // Add the listeners
      this.stopObserving();
      window.navigation.addEventListener('navigatesuccess', this.navigationSuccessHandler);
      window.navigation.addEventListener('navigateerror', this.navigationErrorHandler);
    }
  }

  // Public getters for accessing state
  getTagsToIgnore() {
    return this.tagsToIgnore;
  }

  getTagsToCollapse() {
    return this.tagsToCollapse;
  }

  getCommand() {
    return this.command;
  }

  isObserving() {
    return this.contentObserver !== null;
  }

  isExtensionDisabled() {
    return this.isDisabled;
  }
}

loadCSS();
const gridTracker = new GridTracker();
const stateManagement = new StateManagement(gridTracker);

function getSearchQuery() {
  const searchInput =
    document.querySelector('input[name="search_query"]') ||
    document.querySelector(".ytSearchboxComponentInput") ||
    document.querySelector('input[placeholder*="Search"]');
  return searchInput ? searchInput.value.trim() : "";
}

async function handleInitialExtraction(config = null) {
  console.log('[Topaz] ENABLE/DISABLE: handleInitialExtraction called with:', {
    config: config,
    isDisabled: stateManagement.isExtensionDisabled(),
    documentReadyState: document.readyState,
    currentSettings: {
      tagsToIgnore: stateManagement.getTagsToIgnore(),
      tagsToCollapse: stateManagement.getTagsToCollapse(),
      command: stateManagement.getCommand()
    }
  });
  
  // Don't extract if extension is disabled
  if (stateManagement.isExtensionDisabled()) {
    console.log('[Topaz] ENABLE/DISABLE: Skipping initial extraction - extension is disabled');
    return;
  }
  
  // Config is already applied in the enable method, no need to apply again
  
  if (document.readyState !== "complete") {
    console.log('[Topaz] ENABLE/DISABLE: Document not ready, waiting for load event');
    window.addEventListener("load", () => {
      handleInitialExtraction(config);
    }, { once: true });
    return;
  }
  
  console.log('[Topaz] ENABLE/DISABLE: Document ready, starting grid extraction');
  gridTracker.findAllGridContainers();
  
  const allGrids = gridTracker.getAllGrids();
  console.log('[Topaz] ENABLE/DISABLE: Found grids:', {
    gridCount: allGrids.length,
    gridSummary: allGrids.map(g => ({ id: g.id, childCount: g.children.length }))
  });
  
  // Double-check disabled state before blurring elements
  if (stateManagement.isExtensionDisabled()) {
    console.log('[Topaz] ENABLE/DISABLE: Extension was disabled during extraction - skipping blur operations');
    return;
  }
  
  console.log('[Topaz] ENABLE/DISABLE: Starting blur operations');
  const blurredCount = gridTracker.blurAllGridElements();
  const gridStructure = gridTracker.getGridJSON();
  
  console.log('[Topaz] ENABLE/DISABLE: Blur operations complete:', {
    blurredCount: blurredCount,
    totalGrids: gridStructure.totalGrids,
    sendingForAnalysis: true
  });
  
  stateManagement.sendGridStructureForAnalysis(gridStructure);
}

function sendMessageToBackground(message) {
  console.log('[Topaz] EXTRACTION: sendMessageToBackground called with message:', {
    type: message.type,
    hasGridStructure: !!message.gridStructure,
    gridStructureSummary: message.gridStructure ? {
      totalGrids: message.gridStructure.totalGrids,
      timestamp: message.gridStructure.timestamp
    } : null
  });
  
  if (chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        console.log('[Topaz] EXTRACTION: Error sending message to background:', chrome.runtime.lastError.message);
      } else {
        console.log('[Topaz] EXTRACTION: Message sent to background successfully:', {
          messageType: message.type,
          response: response
        });
      }
    });
  } else {
    console.log('[Topaz] EXTRACTION: chrome.runtime.sendMessage not available');
  }
}

// Initial setup - only set up message listener to receive Enable/Disable commands
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    stateManagement.setupMessageListener();
    stateManagement.messageListenerSetup = true;
  });
} else {
  stateManagement.setupMessageListener();
  stateManagement.messageListenerSetup = true;
}
