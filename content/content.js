/**************************************
 * INITIALIZATION & CONFIGURATION
 * Core variables and initial setup
 **************************************/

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

/**************************************
 * UTILITY FUNCTIONS
 * Helper functions used throughout the code
 **************************************/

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

/**************************************
 * DOM OBSERVATION & MUTATION HANDLING
 * Functions to observe and respond to DOM changes
 **************************************/

function startObserving() {
  if (contentObserver) {
    contentObserver.disconnect();
  }
  contentObserver = new MutationObserver(handleMutation);
  const observerConfig = {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["id", "src", "href", "data-topaz-state"], // Only monitor specific attributes, ignore class changes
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
  // Ignore mutations that only involve class changes for our blurred elements
  const relevantMutations = mutationsList.filter((mutation) => {
    // Skip if this is an attribute mutation affecting className on a blurred element
    if (
      mutation.type === "attributes" &&
      mutation.attributeName === "class" &&
      mutation.target.classList.contains("topaz-element-blurred")
    ) {
      return false;
    }
    return true;
  });

  // If all mutations were filtered out, stop processing
  if (relevantMutations.length === 0) return;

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

    sendGridStructureForAnalysis(analysisData, command);
  }
}

/**************************************
 * CONTENT EXTRACTION & ANALYSIS
 * Core functionality for finding and processing content
 **************************************/

async function observeAndExtractOnTransition(config) {
  await resetState();
  let containerToWatch = document.querySelector('main, [role="main"]');
  let isObservingBody = false;

  if (!containerToWatch) {
    containerToWatch = document.body;
    isObservingBody = true;
  }

  const transitionObserver = new MutationObserver((mutations, observer) => {
    let isSignificantChange = false;
    let totalNodesChanged = 0;

    if (isObservingBody) {
      totalNodesChanged = mutations.reduce(
        (acc, m) => acc + m.addedNodes.length + m.removedNodes.length,
        0,
      );
      if (totalNodesChanged > 100) {
        // This threshold can be adjusted
        isSignificantChange = true;
      }
    } else {
      // STANDARD: If we are watching a <main> element, any node addition is enough.
      if (mutations.some((mutation) => mutation.addedNodes.length > 0)) {
        isSignificantChange = true;
      }
    }

    if (isSignificantChange) {
      observer.disconnect();
      console.log(
        "[Topaz] Extraction pipeline: Called from transition observer",
        {
          reason: "significant DOM change detected",
          config: config ? config.configKey : null,
          totalNodesChanged,
          isObservingBody,
          url: window.location.href,
        },
      );
      handleInitialExtraction(config);
    }
  });

  // Observe with 'subtree' only if we're watching the whole body.
  transitionObserver.observe(containerToWatch, {
    childList: true,
    subtree: isObservingBody,
  });

  setTimeout(() => {
    transitionObserver.disconnect();
    console.log(
      "[Topaz] Extraction pipeline: Called from transition observer safety timeout",
      {
        reason: "safety timeout after 3 seconds",
        config: config ? config.configKey : null,
        url: window.location.href,
      },
    );
    handleInitialExtraction(config);
  }, 3000);
}

async function handleInitialExtraction(config = null) {
  console.log("[Topaz] Extraction pipeline: handleInitialExtraction called", {
    config: config ? config.configKey : null,
    command: config ? config.command : null,
    url: window.location.href,
    readyState: document.readyState,
    caller: new Error().stack.split("\n")[2]?.trim(), // Show caller function
  });

  await resetState();

  applyConfig(config);

  // This check is still useful for the very first load.
  if (document.readyState !== "complete") {
    console.log(
      "[Topaz] Extraction pipeline: Document not ready, waiting for load event",
      {
        readyState: document.readyState,
        url: window.location.href,
      },
    );
    window.addEventListener(
      "load",
      () => {
        console.log(
          "[Topaz] Extraction pipeline: Called from load event listener",
          {
            reason: "document load event fired",
            config: config ? config.configKey : null,
            url: window.location.href,
          },
        );
        handleInitialExtraction(config);
      },
      { once: true },
    );
    return;
  }

  gridTracker.findAllGridContainers();
  const blurredCount = gridTracker.blurAllGridElements();
  const gridStructure = gridTracker.getGridJSON();

  // Add debug print for blur state before sending for analysis
  console.log(`🔍 [Topaz Blur] Initial blur applied - awaiting API response`);

  console.log("[Topaz] Extraction pipeline: Sending for analysis", {
    totalGrids: gridStructure.totalGrids,
    blurredCount,
    command,
    url: window.location.href,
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
function createResponse(success, message = "", extraData = {}) {
  return {
    success: success,
    message: message,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    ...extraData,
  };
}

function sendGridStructureForAnalysis(gridStructure, command) {
  if (!gridStructure || gridStructure.totalGrids === 0) {
    return;
  }

  console.log(
    `🔍 [Topaz Blur] Sending ${gridStructure.totalGrids} grids for analysis`,
  );

  if (window.topazAnalysisTimeout) {
    clearTimeout(window.topazAnalysisTimeout);
    window.topazAnalysisTimeout = null;
  }

  window.topazAnalysisTimeout = setTimeout(() => {
    // Clear blurs after a delay if the API hasn't responded
    console.log(`🔍 [Topaz Blur] API timeout reached - clearing blurs`);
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
        handleInitialize(message, sendResponse);
        break;
      case "DISABLE":
        handleDisable(message, sendResponse);
        break;
      case "HIDE_GRID_CHILDREN":
        handleHideGridChildren(message, sendResponse);
        break;
      case "STOP_OBSERVING":
        handleStopObserving(message, sendResponse);
        break;
      case "UNHIDE_ELEMENT":
        handleUnhideElement(message, sendResponse);
        break;
      case "GET_HIDDEN_ELEMENTS":
        handleGetHiddenElements(message, sendResponse);
        break;
      default:
        sendResponse(
          createResponse(false, `Unknown message type: ${message.type}`),
        );
    }

    return true;
  });
}

/**************************************
 * EVENT LISTENERS & STARTUP
 * Navigation detection and initialization
 **************************************/

// Navigation API listener for SPA change detection
function setupSPANavigationListener() {
  if ("navigation" in window) {
    navigation.addEventListener("navigate", (event) => {
      console.log("[Topaz] Extraction pipeline: SPA navigation detected", {
        url: event.destination?.url || window.location.href,
        navigationType: event.navigationType || "unknown",
        userInitiated: event.userInitiated,
        readyState: document.readyState,
      });

      // Skip 'replace' navigation events, but process all others (push, reload, traverse)
      if (event.navigationType === "replace") {
        console.log(
          "[Topaz] Extraction pipeline: Skipping replace navigation event",
          {
            navigationType: event.navigationType,
            url: window.location.href,
          },
        );
        return;
      }

      const runInitialExtraction = () => {
        if (document.readyState === "complete") {
          console.log(
            "[Topaz] Extraction pipeline: Called from SPA navigation (document complete)",
            {
              reason: "SPA navigation + document complete",
              url: window.location.href,
              readyState: document.readyState,
            },
          );
          handleInitialExtraction();
        } else {
          window.addEventListener(
            "load",
            () => {
              console.log(
                "[Topaz] Extraction pipeline: Called from SPA navigation (after load)",
                {
                  reason: "SPA navigation + load event",
                  url: window.location.href,
                  readyState: document.readyState,
                },
              );
              handleInitialExtraction();
            },
            { once: true },
          );
        }
      };
      setTimeout(runInitialExtraction, 0);
    });
  }
}

/**************************************
 * MESSAGE HANDLERS
 * Functions to process extension messages
 **************************************/

// Handler functions for different message types
function handleInitialize(message, sendResponse) {
  console.log("[Topaz] Extraction pipeline: Called from message listener", {
    reason: "Initialize message from background",
    config: message.config ? message.config.configKey : null,
    url: window.location.href,
  });
  handleInitialExtraction(message.config);
  sendResponse(createResponse(true, "Initialize started"));
}

function handleDisable(message, sendResponse) {
  resetState();
  sendResponse(createResponse(true, "Extension disabled"));
}

function handleHideGridChildren(message, sendResponse) {
  // Clear analysis timeout since server responded
  if (window.topazAnalysisTimeout) {
    clearTimeout(window.topazAnalysisTimeout);
    window.topazAnalysisTimeout = null;
  }

  if (message.gridInstructions && Array.isArray(message.gridInstructions)) {
    // Add debug print before applying hiding instructions
    console.log(
      `🔍 [Topaz Blur] Received API instructions - preparing to hide content`,
    );

    const markedCount = gridTracker.hideGridChildrenByIds(
      message.gridInstructions,
    );

    // Add debug print after hiding is complete
    console.log(
      `🔍 [Topaz Blur] Completed hiding ${markedCount} elements based on API instructions`,
    );

    if (markedCount > 0 && this.sendMessageToBackground) {
      this.sendMessageToBackground({
        type: "CONTENT_BLOCKED",
        blockedCount: markedCount,
        currentUrl: window.location.href,
      });
    }
    sendResponse(createResponse(true, "Grid children hidden", { markedCount }));
  } else {
    sendResponse(
      createResponse(true, "No grid instructions provided", { markedCount: 0 }),
    );
  }
  gridTracker.clearAllBlurs();
  startObserving();
}

function handleStopObserving(message, sendResponse) {
  stopObserving();
  sendResponse(createResponse(true, "Observer stopped"));
}

function handleUnhideElement(message, sendResponse) {
  if (message.elementId) {
    const success = gridTracker.unhideElementById(message.elementId);
    const responseMessage = success ? "Element unhidden" : "Element not found";
    sendResponse(
      createResponse(success, responseMessage, {
        elementId: message.elementId,
      }),
    );
  } else {
    sendResponse(createResponse(false, "Missing element ID"));
  }
}

function handleGetHiddenElements(message, sendResponse) {
  const hiddenElements = gridTracker.getHiddenElements();

  if (!Array.isArray(hiddenElements)) {
    sendResponse(createResponse(false, "Invalid hidden elements data"));
    return;
  }

  const cleanHiddenElements = hiddenElements.map((item) => ({
    id: item.id,
    text: item.text,
  }));

  try {
    sendResponse(
      createResponse(true, "Hidden elements retrieved", {
        hiddenElements: cleanHiddenElements,
        count: cleanHiddenElements.length,
      }),
    );
  } catch (error) {
    sendResponse(
      createResponse(false, "Error sending hidden elements response"),
    );
  }
}

// Initialize extension
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    setupSPANavigationListener();
    setupMessageListener();
  });
} else {
  setupSPANavigationListener();
  setupMessageListener();
}
