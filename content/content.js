function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}


loadCSS();
let loadingOverlay = null;
let contentObserver = null;
let tagsToIgnore = [];
let tagsToCollapse = [];
let command = null;

const gridTracker = new GridTracker();

function getSearchQuery() {
  const searchInput =
    document.querySelector('input[name="search_query"]') ||
    document.querySelector(".ytSearchboxComponentInput") ||
    document.querySelector('input[placeholder*="Search"]');
  return searchInput ? searchInput.value.trim() : "";
}

function resetState() {
  gridTracker.reset();
  if (window.topazMutationTimeout) {
    clearTimeout(window.topazMutationTimeout);
    window.topazMutationTimeout = null;
  }
  if (window.topazAnalysisTimeout) {
    clearTimeout(window.topazAnalysisTimeout);
    window.topazAnalysisTimeout = null;
  }
  stopObserving();
  tagsToIgnore = [];
  tagsToCollapse = [];
  command = null;
}


function startObserving() {
  if (contentObserver) {
    contentObserver.disconnect();
  }
  contentObserver = new MutationObserver(handleMutation);
  const observerConfig = {
    childList: true,
    subtree: true,
    attributes: false,
    characterData: true,
  };

  // Watch the entire body to catch all content changes (including infinite scroll)
  contentObserver.observe(document.body, observerConfig);
}

function stopObserving() {
  if (contentObserver) {
    contentObserver.disconnect();
    contentObserver = null;
  }
}

function handleMutation(mutationsList, observer) {
  const timeoutDuration = 100;

  // Track grid count before processing
  const gridCountBefore = gridTracker.getAllGrids().length;

  clearTimeout(window.topazMutationTimeout);
  window.topazMutationTimeout = setTimeout(() => {
    processMutations(mutationsList, gridCountBefore);
  }, timeoutDuration);
}

function processMutations(mutationsList, gridCountBefore) {
  const previousGrids = gridTracker.getAllGrids().map((grid) => ({
    id: grid.id,
    element: grid.element,
    childrenIds: new Set(grid.children.map((child) => child.id)),
  }));

  gridTracker.findAllGridContainers();
  const currentGrids = gridTracker.getAllGrids();
  const gridStructure = [];

  // Add new grids in their entirety
  const newGrids = currentGrids.slice(gridCountBefore);
  for (const grid of newGrids) {
    console.log('[Topaz BLUR] Blurring entire new grid:', {
      reason: 'New grid detected via mutation',
      gridId: grid.id,
      childrenCount: grid.children.length,
      trigger: 'processMutations - new grid',
      when: new Date().toISOString()
    });
    
    grid.children.forEach((child) => {
      console.log('[Topaz BLUR] Blurring child element:', {
        childId: child.id,
        text: child.text.substring(0, 50) + (child.text.length > 50 ? '...' : ''),
        parentGrid: grid.id,
        reason: 'Child of new grid',
        trigger: 'processMutations - new grid child'
      });
      gridTracker.blurElementById(child.id);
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
  for (const previousGrid of previousGrids) {
    const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
    if (!currentGrid) continue;

    gridTracker.updateGridChildren(currentGrid);

    const newChildren = currentGrid.children.filter(
      (child) => !previousGrid.childrenIds.has(child.id),
    );

    if (newChildren.length > 0) {
      console.log('[Topaz BLUR] Blurring new children in existing grid:', {
        reason: 'New children detected in existing grid',
        gridId: currentGrid.id,
        newChildrenCount: newChildren.length,
        trigger: 'processMutations - new children',
        when: new Date().toISOString()
      });

      newChildren.forEach((child) => {
        console.log('[Topaz BLUR] Blurring new child element:', {
          childId: child.id,
          text: child.text.substring(0, 50) + (child.text.length > 50 ? '...' : ''),
          parentGrid: currentGrid.id,
          reason: 'New child in existing grid',
          trigger: 'processMutations - new child'
        });
        gridTracker.blurElementById(child.id);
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

    sendGridStructureForAnalysis(analysisData, command);
  }
}

async function handleInitialExtraction(config = null) {
  await resetState();
  applyConfig(config);

  if (document.readyState !== "complete") {
    window.addEventListener("load", () => {
      handleInitialExtraction(config);
    }, { once: true });
    return;
  }
  
  gridTracker.findAllGridContainers();
  
  const allGrids = gridTracker.getAllGrids();
  console.log('[Topaz GRIDS] All grids found:', {
    totalGrids: allGrids.length,
    grids: allGrids.map(grid => ({
      id: grid.id,
      element: grid.element.tagName,
      childrenCount: grid.children.length,
      children: grid.children.map(child => ({
        id: child.id,
        text: child.text
      }))
    }))
  });
  
  console.log('[Topaz BLUR] Starting initial blur of all grid elements:', {
    reason: 'Initial page load extraction',
    trigger: 'handleInitialExtraction',
    when: new Date().toISOString(),
    totalGrids: allGrids.length
  });
  
  allGrids.forEach(grid => {
    console.log('[Topaz BLUR] Blurring entire grid on initial load:', {
      gridId: grid.id,
      childrenCount: grid.children.length,
      reason: 'Initial page load',
      trigger: 'handleInitialExtraction - grid'
    });
    
    grid.children.forEach(child => {
      console.log('[Topaz BLUR] Blurring child element on initial load:', {
        childId: child.id,
        parentGrid: grid.id,
        reason: 'Initial page load',
        trigger: 'handleInitialExtraction - child'
      });
    });
  });
  
  const blurredCount = gridTracker.blurAllGridElements();
  const gridStructure = gridTracker.getGridJSON();
  
  console.log('[Topaz BLUR] Initial blur complete:', {
    blurredCount,
    totalGrids: gridStructure.totalGrids,
    trigger: 'handleInitialExtraction complete'
  });
  
  sendGridStructureForAnalysis(gridStructure, command);
} 
function sendMessageToBackground(message) {
  if (chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage(message);
  }
}

// Utility function for setting up configuration
function applyConfig(config) {
  if (!config) {
    return false;
  }
  
  tagsToIgnore = config.tagsToIgnore || [];
  gridTracker.setTagsToIgnore(config.tagsToIgnore || []);
  tagsToCollapse = config.tagsToCollapse || [];
  command = config.command;
  
  return true;
}

// Utility function for standardized message responses
function createResponse(success, message = '', extraData = {}) {
  return {
    success: success,
    message: message,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    ...extraData
  };
}

function sendGridStructureForAnalysis(gridStructure, command) {
  if (!gridStructure || gridStructure.totalGrids === 0) {
    return;
  }

  if (window.topazAnalysisTimeout) {
    clearTimeout(window.topazAnalysisTimeout);
    window.topazAnalysisTimeout = null;
  }

  window.topazAnalysisTimeout = setTimeout(() => {
    gridTracker.clearAllBlurs();
    window.topazAnalysisTimeout = null;
  }, 3000);

  if (command === "search") {
    // Add search query for search results
    gridStructure.searchQuery = getSearchQuery();
    
    sendMessageToBackground({
      type: "GET_SEARCH_RESULTS",
      gridStructure: gridStructure,
    });
  } else {
    sendMessageToBackground({
      type: "ANALYZE_GRID_STRUCTURE",
      gridStructure: gridStructure,
    });
  }
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case "Initialize":
        handleInitialExtraction(message.config);
        sendResponse(createResponse(true, 'Initialize started'));
        break;
      case "GET_CONFIG":
        applyConfig(message.config);
        sendResponse(createResponse(true, 'Config retrieved', { config: message.config }));
        break;
      case "DISABLE":
        resetState();
        sendResponse(createResponse(true, 'Extension disabled'));
        break;
      case "HIDE_GRID_CHILDREN":
        if (window.topazAnalysisTimeout) {
          clearTimeout(window.topazAnalysisTimeout);
          window.topazAnalysisTimeout = null;
        }

        if (
          message.gridInstructions &&
          Array.isArray(message.gridInstructions)
        ) {
          console.log('[Topaz BLUR] Clearing temporary blurs and applying permanent hiding:', {
            reason: 'Server responded with hide instructions',
            instructionsCount: message.gridInstructions.length,
            trigger: 'HIDE_GRID_CHILDREN message',
            when: new Date().toISOString()
          });
          
          console.log('[Topaz BLUR] Clearing all temporary blurs:', {
            reason: 'About to apply permanent hiding',
            trigger: 'HIDE_GRID_CHILDREN - clear blurs'
          });
          gridTracker.clearAllBlurs();
          
          message.gridInstructions.forEach(instruction => {
            console.log('[Topaz BLUR] Permanently hiding element:', {
              elementId: instruction,
              reason: 'Server determined this should be hidden',
              trigger: 'HIDE_GRID_CHILDREN - permanent hide'
            });
          });
          
          const markedCount = gridTracker.hideGridChildrenByIds(message.gridInstructions);
          
          console.log('[Topaz BLUR] Permanent hiding complete:', {
            markedCount,
            reason: 'Server instructions processed',
            trigger: 'HIDE_GRID_CHILDREN complete'
          });
          
          if (markedCount > 0 && this.sendMessageToBackground) {
            this.sendMessageToBackground({
              type: "CONTENT_BLOCKED",
              blockedCount: markedCount,
              currentUrl: window.location.href,
            });
          }
          sendResponse(createResponse(true, 'Grid children hidden', { markedCount }));
        } else {
          sendResponse(createResponse(true, 'No grid instructions provided', { markedCount: 0 }));
        }
        startObserving();
        break;

      case "STOP_OBSERVING":
        stopObserving();
        sendResponse(createResponse(true, 'Observer stopped'));
        break;

      case "UNHIDE_ELEMENT":
        if (message.elementId) {
          const success = gridTracker.unhideElementById(message.elementId);
          const responseMessage = success ? "Element unhidden" : "Element not found";
          sendResponse(createResponse(success, responseMessage, { elementId: message.elementId }));
        } else {
          sendResponse(createResponse(false, "Missing element ID"));
        }
        break;

      case "GET_HIDDEN_ELEMENTS":
        const hiddenElements = gridTracker.getHiddenElements();

        if (!Array.isArray(hiddenElements)) {
          sendResponse(createResponse(false, "Invalid hidden elements data"));
          break;
        }
      
        const cleanHiddenElements = hiddenElements.map((item) => ({
          id: item.id,
          text: item.text,
        }));

        try {
          sendResponse(createResponse(true, 'Hidden elements retrieved', { 
            hiddenElements: cleanHiddenElements,
            count: cleanHiddenElements.length
          }));
        } catch (error) {
          sendResponse(createResponse(false, 'Error sending hidden elements response'));
        }
        break;

      default:
        sendResponse(createResponse(false, `Unknown message type: ${message.type}`));
    }

    return true;
  });
}
function setupSPANavigationListener() {
  if (window.navigation) {
    stopObserving();
    navigation.addEventListener('navigatesuccess', (event) => {
      setTimeout(() => {
        handleInitialExtraction(null);
      }, 0);
    });
    navigation.addEventListener('navigateerror', (event) => {
      console.error('[Topaz] SPA navigation failed:', event.error);
    });
  }
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    setupSPANavigationListener();
    setupMessageListener();
  });
} else {
  setupSPANavigationListener();
  setupMessageListener();
}
