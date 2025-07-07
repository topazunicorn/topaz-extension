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
    this.skipExtraction = false;
    this.hidingMethod = "display";
    this.mutationTimeout = null;
    this.analysisTimeout = null;
    this.loadingOverlay = null;
    this.isDisabled = false;
    this.messageListenerSetup = false;
    this.handleMutation = this.handleMutation.bind(this);
    this.processMutations = this.processMutations.bind(this);
    this.setupMessageListener = this.setupMessageListener.bind(this);
    this.setupSPANavigationListener = this.setupSPANavigationListener.bind(this);
  }

  resetState() {
    this.tagsToIgnore = [];
    this.tagsToCollapse = [];
    this.command = null;
    this.skipExtraction = false;
    this.hidingMethod = "display";
  }

  disable() {
    this.gridTracker.reset();
    this.isDisabled = true;
    this.stopObserving();

    if (window.navigation) {
      if (this.navigationStartHandler) {
        window.navigation.removeEventListener('navigate', this.navigationStartHandler);
        this.navigationStartHandler = null;
      }
      if (this.navigationSuccessHandler) {
        window.navigation.removeEventListener('navigatesuccess', this.navigationSuccessHandler);
        this.navigationSuccessHandler = null;
      }
      if (this.navigationErrorHandler) {
        window.navigation.removeEventListener('navigateerror', this.navigationErrorHandler);
        this.navigationErrorHandler = null;
      }
    }
    window.removeEventListener('load', arguments.callee);
    window.removeEventListener('DOMContentLoaded', arguments.callee);

    this.clearTimeouts();
    this.tagsToIgnore = [];
    this.tagsToCollapse = [];
    this.command = null;
  }

  enable(config = null) {
    this.isDisabled = false;
    
    if (config) {
      this.applyConfig(config, true);
    } else {
      this.applyConfig({
        tagsToIgnore: [],
        tagsToCollapse: [],
        command: null
      }, true);
    }
    
    this.setupSPANavigationListener();
    
    if (!this.messageListenerSetup) {
      this.setupMessageListener();
      this.messageListenerSetup = true;
    }
    
    if (!this.isDisabled) {
      handleInitialExtraction(config);
    }
  }

  startObserving() {
    if (this.isDisabled || this.skipExtraction) {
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
    if (this.isDisabled) {
      return;
    }
    
    const timeoutDuration = 500;
    const gridCountBefore = this.gridTracker.getAllGrids().length;

    clearTimeout(this.mutationTimeout);
    this.mutationTimeout = setTimeout(() => {
      this.processMutations(mutationsList, gridCountBefore);
    }, timeoutDuration);
  }

  processMutations(mutationsList, gridCountBefore) {
    if (this.isDisabled) {
      return;
    }
    
    const previousGrids = this.gridTracker.getAllGrids().map((grid) => ({
      id: grid.id,
      element: grid.element,
      childrenIds: new Set(grid.children.map((child) => child.id)),
    }));

    this.gridTracker.findAllGridContainers();
    const currentGrids = this.gridTracker.getAllGrids();
    const gridStructure = [];

    const newGrids = currentGrids.slice(gridCountBefore);
    
    for (const grid of newGrids) {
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

    let newChildrenCount = 0;
    
    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) {
        continue;
      }

      this.gridTracker.updateGridChildren(currentGrid);

      const newChildren = currentGrid.children.filter(
        (child) => !previousGrid.childrenIds.has(child.id),
      );

      if (newChildren.length > 0) {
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

    if (gridStructure.length > 0) {
      const analysisData = {
        timestamp: new Date().toISOString(),
        totalGrids: gridStructure.length,
        grids: gridStructure,
      };

      this.sendGridStructureForAnalysis(analysisData);
    }
  }

  applyConfig(config, forceApply = false) {
    if (this.isDisabled && !forceApply) {
      return false;
    }
    
    if (!config) {
      return false;
    }
    
    this.tagsToIgnore = config.tagsToIgnore || [];
    this.gridTracker.setTagsToIgnore(config.tagsToIgnore || []);
    this.tagsToCollapse = config.tagsToCollapse || [];
    this.command = config.command;
    this.skipExtraction = config.skipExtraction || false;
    this.hidingMethod = config.hidingMethod || "display";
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
    if (this.isDisabled) {
      return;
    }
    
    if (!gridStructure || gridStructure.totalGrids === 0) {
      return;
    }

    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }

    this.analysisTimeout = setTimeout(() => {
      if (!this.isDisabled) {
        this.gridTracker.clearAllBlurs();
      }
      this.analysisTimeout = null;
    }, 3000);

    sendMessageToBackground({
      type: "ANALYZE_GRID_STRUCTURE",
      gridStructure: gridStructure,
    });
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case "GET_CONFIG":
          this.applyConfig(message.config);
          sendResponse(this.createResponse(true, 'Config retrieved', { config: message.config }));
          break;
        case "DISABLE":
          this.disable();
          sendResponse(this.createResponse(true, 'Extension disabled and all functionality stopped'));
          break;
        case "ENABLE":
          this.enable(message.config || null);
          sendResponse(this.createResponse(true, 'Extension enabled and functionality restored'));
          break;
        case "HIDE_GRID_CHILDREN":
          if (this.isDisabled) {
            sendResponse(this.createResponse(false, 'Extension is disabled', { markedCount: 0 }));
            break;
          }
          if (this.analysisTimeout) {
            clearTimeout(this.analysisTimeout);
            this.analysisTimeout = null;
          }
          if (
            message.gridInstructions &&
            Array.isArray(message.gridInstructions)
          ) {
            this.gridTracker.clearAllBlurs();
            
            const markedCount = this.gridTracker.hideGridChildrenByIds(message.gridInstructions, this.hidingMethod);
            
            if (markedCount > 0) {
              sendMessageToBackground({
                type: "CONTENT_BLOCKED",
                blockedCount: markedCount,
                currentUrl: window.location.href,
              });
            }
            sendResponse(this.createResponse(true, 'Grid children hidden', { markedCount }));
          } else {
            sendResponse(this.createResponse(true, 'No grid instructions provided', { markedCount: 0 }));
          }
          
          this.startObserving();
          break;

        case "STOP_OBSERVING":
          this.stopObserving();
          sendResponse(this.createResponse(true, 'Observer stopped'));
          break;
        case "UNHIDE_ELEMENT":
          if (this.isDisabled) {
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
    if (this.navigationStartHandler) {
      window.navigation.removeEventListener('navigate', this.navigationStartHandler);
    }
    if (this.navigationSuccessHandler) {
      window.navigation.removeEventListener('navigatesuccess', this.navigationSuccessHandler);
    }
    if (this.navigationErrorHandler) {
      window.navigation.removeEventListener('navigateerror', this.navigationErrorHandler);
    }
  
    this.navigationStartHandler = () => {
      this.stopObserving();
      this.clearTimeouts();
      this.gridTracker.clearAllBlurs();
    };
  
    this.navigationSuccessHandler = () => {
      this.clearTimeouts();
      const runExtraction = () => {
        if (this.isDisabled) {
          return;
        }
        this.startObserving();
      };

      if (document.readyState === 'complete') {
        setTimeout(runExtraction, 0);
      } else {
        const onLoad = () => {
          window.removeEventListener('load', onLoad);
          setTimeout(runExtraction, 0);
        };
        window.addEventListener('load', onLoad, { once: true });
      }
    };
  
    this.navigationErrorHandler = () => {};
  
    window.navigation.addEventListener('navigate', this.navigationStartHandler);
    window.navigation.addEventListener('navigatesuccess', this.navigationSuccessHandler);
    window.navigation.addEventListener('navigateerror', this.navigationErrorHandler);
  }
  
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
  if (stateManagement.isExtensionDisabled() || stateManagement.skipExtraction) {
    return;
  }

  if (document.readyState !== 'complete') {
    window.addEventListener('load', () => handleInitialExtraction(config), { once: true });
    return;
  }

  gridTracker.findAllGridContainers();
  const blurredCount = gridTracker.blurAllGridElements();
  const gridStructure = gridTracker.getGridJSON();

  stateManagement.sendGridStructureForAnalysis(gridStructure);
  stateManagement.startObserving();
}

function sendMessageToBackground(message) {
  if (chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        // ... existing code ...
      }
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    stateManagement.setupMessageListener();
    stateManagement.messageListenerSetup = true;
  });
} else {
  stateManagement.setupMessageListener();
  stateManagement.messageListenerSetup = true;
}
