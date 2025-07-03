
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
  logWithContext('info', 'Resetting state', {
    currentGrids: gridTracker.getAllGrids().length,
    hasTimeout: !!window.topazMutationTimeout,
    hasAnalysisTimeout: !!window.topazAnalysisTimeout
  });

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

function removeCollapseTags() {
  let hiddenCount = 0;
  if (tagsToCollapse && tagsToCollapse.length > 0) {
    tagsToCollapse.forEach((selector) => {
      const elements = document.querySelectorAll(selector);
      elements.forEach((element) => {
        element.style.display = "none";
        hiddenCount++;
      });
    });
  }
  return hiddenCount;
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
  // 1. Create temp variable of current grid tracker status
  const previousGrids = gridTracker.getAllGrids().map((grid) => ({
    id: grid.id,
    element: grid.element,
    childrenIds: new Set(grid.children.map((child) => child.id)),
  }));

  // 2. Find all grid containers (refresh)
  gridTracker.findAllGridContainers();
  const currentGrids = gridTracker.getAllGrids();

  // 3. Find differences and build analysis structure
  const gridStructure = [];

  // Add new grids in their entirety
  const newGrids = currentGrids.slice(gridCountBefore);
  for (const grid of newGrids) {
    // Blur all children in new grids
    grid.children.forEach((child) => gridTracker.blurElementById(child.id));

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

    // Update children for this grid
    gridTracker.updateGridChildren(currentGrid);

    // Find new children
    const newChildren = currentGrid.children.filter(
      (child) => !previousGrid.childrenIds.has(child.id),
    );

    if (newChildren.length > 0) {
      // Blur new children
      newChildren.forEach((child) => gridTracker.blurElementById(child.id));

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

  // 4. Send structure for analysis if there are changes
  if (gridStructure.length > 0) {
    const analysisData = {
      timestamp: new Date().toISOString(),
      totalGrids: gridStructure.length,
      grids: gridStructure,
    };

    logWithContext('info', 'Sending incremental grid changes for analysis', {
      totalGrids: analysisData.totalGrids
    });
    // Send incremental changes for analysis using the centralized function
    sendGridStructureForAnalysis(analysisData, command);
  }
}

async function observeAndExtractOnTransition(config) {
  logWithContext('info', 'Starting transition observer', {
    config: config ? config.configKey : 'no config'
  });
  await resetState();
  let containerToWatch = document.querySelector('main, [role="main"]');
  let isObservingBody = false;

  if (!containerToWatch) {
    containerToWatch = document.body;
    isObservingBody = true;
  }

  logWithContext('info', 'Watching container', {
    containerTag: containerToWatch.tagName,
    isObservingBody: isObservingBody,
    containerClass: containerToWatch.className
  });

  const transitionObserver = new MutationObserver((mutations, observer) => {
    let isSignificantChange = false;
    let totalNodesChanged = 0;

    if (isObservingBody) {
      totalNodesChanged = mutations.reduce(
        (acc, m) => acc + m.addedNodes.length + m.removedNodes.length, 0
      );
      if (totalNodesChanged > 100) { // This threshold can be adjusted
        isSignificantChange = true;
      }
    } else {
      // STANDARD: If we are watching a <main> element, any node addition is enough.
      if (mutations.some(mutation => mutation.addedNodes.length > 0)) {
        isSignificantChange = true;
      }
    }

    logWithContext('info', 'Mutation detected', {
      mutationsCount: mutations.length,
      totalNodesChanged: totalNodesChanged,
      isSignificantChange: isSignificantChange,
      isObservingBody: isObservingBody
    });

    if (isSignificantChange) {
      logWithContext('success', 'Significant change detected - triggering extraction', {
        delay: 500
      });
      
      // 3. The content has swapped. Stop observing and run the extraction.
      observer.disconnect();
      logWithContext('info', 'About to call handleInitialExtraction from transition observer');
      handleInitialExtraction(config);
    }
  });

  // Observe with 'subtree' only if we're watching the whole body.
  transitionObserver.observe(containerToWatch, {
    childList: true,
    subtree: isObservingBody, 
  });

  // console.log("⏰ CONTENT: Setting safety timeout (3s)");
  // // 4. Safety Timeout: Disconnect and run extraction after 3 seconds regardless.
  setTimeout(() => {
    logWithContext('warn', 'Safety timeout triggered - forcing extraction');
    transitionObserver.disconnect();
    handleInitialExtraction(config);
  }, 3000);
}

async function handleInitialExtraction(config = null) {
  logWithContext('info', 'handleInitialExtraction called', {
    config: config ? config.configKey : 'no config',
    command: config ? config.command : 'no command'
  });
  await resetState();

  applyConfig(config);

  // This check is still useful for the very first load.
  if (document.readyState !== "complete") {
    logWithContext('info', 'Document not ready, waiting for load event');
    window.addEventListener("load", () => handleInitialExtraction(config), { once: true });
    return;
  }

  logWithContext('info', 'Finding grid containers...');
  gridTracker.findAllGridContainers();
  
  logWithContext('info', 'About to blur all grid elements');
  const blurredCount = gridTracker.blurAllGridElements();
  logWithContext('success', 'Blurred elements', { count: blurredCount });
  
  const gridStructure = gridTracker.getGridJSON();
  logWithContext('info', 'Grid structure extracted', {
    totalGrids: gridStructure.totalGrids,
    command: command
  });

  // Send grid structure for analysis using the centralized function
  sendGridStructureForAnalysis(gridStructure, command);
}

async function waitForDynamicContent() {
  const maxWaitTime = 10000;
  const checkInterval = 100;
  const startTime = Date.now();
  let lastContentLength = 0;
  let stableCount = 0;
  return new Promise((resolve) => {
    const checkContent = () => {
      const currentTime = Date.now();
      const currentContentLength = document.body.innerText.length;

      if (currentContentLength === lastContentLength) {
        stableCount++;
      } else {
        stableCount = 0;
        lastContentLength = currentContentLength;
      }
      if (stableCount >= 3 || currentTime - startTime >= maxWaitTime) {
        resolve();
        return;
      }
      setTimeout(checkContent, checkInterval);
    };

    checkContent();
  });
}

function sendMessageToBackground(message) {
  if (chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage(message);
  }
}

// Utility function for consistent logging with context
function logWithContext(level, message, extraData = {}) {
  const contextData = {
    url: window.location.href,
    readyState: document.readyState,
    timestamp: new Date().toISOString(),
    ...extraData
  };
  
  const emoji = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : level === 'success' ? '✅' : '🔍';
  console.log(`${emoji} CONTENT: ${message}`, contextData);
}

// Utility function for setting up configuration
function applyConfig(config) {
  if (!config) {
    logWithContext('warn', 'No config provided');
    return false;
  }
  
  logWithContext('info', 'Applying configuration', {
    configKey: config.configKey,
    command: config.command
  });
  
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
    logWithContext('warn', 'Skipping analysis - no grids found');
    return;
  }

  logWithContext('info', 'Sending grid structure for analysis', {
    totalGrids: gridStructure.totalGrids,
    command: command
  });

  // Clear any existing timeout
  if (window.topazAnalysisTimeout) {
    clearTimeout(window.topazAnalysisTimeout);
    window.topazAnalysisTimeout = null;
  }

  // Set timeout for server response
  window.topazAnalysisTimeout = setTimeout(() => {
    logWithContext('error', 'Server timeout - no response within 3 seconds, resetting state', {
      totalGrids: gridStructure.totalGrids,
      command: command
    });
    
    // Clear blur overlays and reset to clean state
    gridTracker.clearAllBlurs();
    window.topazAnalysisTimeout = null;
  }, 3000);

  if (command === "search") {
    // Add search query for search results
    gridStructure.searchQuery = getSearchQuery();
    
    logWithContext('info', 'Sending search results request', {
      searchQuery: gridStructure.searchQuery,
      totalGrids: gridStructure.totalGrids
    });
    
    sendMessageToBackground({
      type: "GET_SEARCH_RESULTS",
      gridStructure: gridStructure,
    });
  } else {
    logWithContext('info', 'Sending grid analysis request', {
      totalGrids: gridStructure.totalGrids
    });
    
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
      case "URL_CHANGED":
        logWithContext('info', 'Received URL_CHANGED message', {
          config: message.config ? message.config.configKey : 'no config'
        });
        observeAndExtractOnTransition(message.config);
        sendResponse(createResponse(true, 'URL_CHANGED processing started'));
        break;
      case "DISABLE":
        resetState();
        sendResponse(createResponse(true, 'Extension disabled'));
        break;
      case "HIDE_GRID_CHILDREN":
        // Clear analysis timeout since server responded
        if (window.topazAnalysisTimeout) {
          clearTimeout(window.topazAnalysisTimeout);
          window.topazAnalysisTimeout = null;
          logWithContext('success', 'Server responded within timeout, clearing fallback timer');
        }

        if (
          message.gridInstructions &&
          Array.isArray(message.gridInstructions)
        ) {
          const markedCount = gridTracker.hideGridChildrenByIds(message.gridInstructions);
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
        gridTracker.clearAllBlurs();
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

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupMessageListener);
} else {
  setupMessageListener();
}
