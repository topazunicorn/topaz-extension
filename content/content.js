function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

const SIMPLE_CONTENT_TAGS = new Set([
  "P",
  "SPAN",
  "A",
  "LI",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "EM",
  "STRONG",
  "I",
  "B",
  "U",
  "SUB",
  "SUP",
  "CODE",
  "IMG",
]);

loadCSS();
let loadingOverlay = null;
let contentObserver = null;
let tagsToIgnore = [];
let tagsToCollapse = [];

class GridTracker {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
  }

  findAllGridContainers() {
    console.log(
      "🔍 GRID DETECTION: Starting findAllGridContainers on",
      window.location.href,
    );
    const foundGrids = new Set();
    const allElements = Array.from(document.querySelectorAll("body *"));
    console.log(
      "🔍 GRID DETECTION: Found",
      allElements.length,
      "total elements to check",
    );

    for (const element of allElements) {
      if (element.offsetWidth === 0 || element.offsetHeight === 0) continue;

      if (
        tagsToIgnore &&
        tagsToIgnore.includes(element.tagName.toLowerCase())
      ) {
        continue;
      }

      let isProcessed = false;
      for (const grid of foundGrids) {
        if (grid.contains(element)) {
          isProcessed = true;
          break;
        }
      }
      if (isProcessed) continue;

      const gridContainer = findGridContainer(element);

      if (
        gridContainer &&
        !foundGrids.has(gridContainer) &&
        isGridValid(gridContainer)
      ) {
        if (
          tagsToIgnore &&
          tagsToIgnore.includes(gridContainer.tagName.toLowerCase())
        ) {
          continue;
        }

        foundGrids.add(gridContainer);

        let existingGrid = this.getGridByElement(gridContainer);
        if (existingGrid) {
          this.updateGridChildren(existingGrid);
        } else {
          this.addGrid(gridContainer);
        }
      }
    }

    console.log(
      `🔍 GRID DETECTION: Found ${foundGrids.size} grids, ${this.getAllChildren().length} children`,
    );
    console.log(
      "🔍 GRID DETECTION: Grid details:",
      this.grids.map((g) => ({
        id: g.id,
        tagName: g.element.tagName,
        childCount: g.children.length,
        elementText: g.element.innerText?.substring(0, 100) + "...",
      })),
    );
  }

  getGridJSON() {
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: this.grids.length,
      grids: [],
    };

    for (const grid of this.grids) {
      const gridData = {
        id: grid.id,
        totalChildren: grid.children.length,
        gridText: grid.element.innerText,
        children: [],
      };

      for (const child of grid.children) {
        const childData = {
          id: child.id,
          text: child.text,
        };
        gridData.children.push(childData);
      }
      gridStructure.grids.push(gridData);
    }
    return gridStructure;
  }

  addGrid(gridElement) {
    if (!gridElement || !gridElement.nodeType) {
      return null;
    }

    const existingGrid = this.grids.find((g) => g.element === gridElement);
    if (existingGrid) {
      return existingGrid;
    }

    const gridId = `g${++this.gridIndex}`;
    const gridObject = {
      id: gridId,
      element: gridElement,
      children: [],
    };

    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);

    return gridObject;
  }

  updateGridChildren(gridObject) {
    if (
      !gridObject ||
      !gridObject.element ||
      !document.contains(gridObject.element)
    ) {
      return false;
    }

    const children = Array.from(gridObject.element.children);
    const newChildren = [];

    const HARDCODED_TAGS_TO_IGNORE = new Set([
      "script",
      "style",
      "link",
      "noscript",
    ]);
    const configurableTagsLower = tagsToIgnore
      ? tagsToIgnore.map((tag) => tag.toLowerCase())
      : [];
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...configurableTagsLower,
    ]);

    children.forEach((child, index) => {
      if (allTagsToIgnore.has(child.tagName.toLowerCase())) {
        return;
      }

      if (child.offsetParent === null) {
        return;
      }

      const childId = `${gridObject.id}c${index}`;
      const childObject = {
        id: childId,
        element: child,
        text: child.innerText,
      };

      newChildren.push(childObject);
    });

    gridObject.children = newChildren;
    return true;
  }

  refreshAllGrids() {
    const refreshResults = [];

    for (const grid of this.grids) {
      const oldChildrenIds = new Set(grid.children.map((child) => child.id));

      if (this.updateGridChildren(grid)) {
        const newChildren = grid.children.filter(
          (child) => !oldChildrenIds.has(child.id),
        );

        if (newChildren.length > 0) {
          const gridData = {
            id: grid.id,
            gridText: grid.element.innerText,
            children: [],
          };

          for (const child of newChildren) {
            const childData = {
              id: child.id,
              text: child.text,
            };
            gridData.children.push(childData);
          }

          refreshResults.push(gridData);
        }
      }
    }

    return refreshResults;
  }

  getGridByElement(element) {
    return this.grids.find((g) => g.element === element);
  }

  getGridById(id) {
    return this.grids.find((g) => g.id === id);
  }

  getAllGrids() {
    return this.grids;
  }

  getAllChildren() {
    return this.grids.flatMap((grid) => grid.children);
  }

  highlightAllGrids() {
    this.clearAllHighlights();

    if (this.grids.length === 0) {
      return;
    }

    const highestZIndex = Array.from(
      document.querySelectorAll("body *"),
    ).reduce(
      (max, el) =>
        Math.max(max, parseInt(window.getComputedStyle(el).zIndex, 10) || 0),
      0,
    );

    this.grids.forEach((gridObj, index) => {
      const grid = gridObj.element;
      const hue = (index * 137.5) % 360;
      const gridColor = `hsl(${hue}, 90%, 55%)`;
      const gridShadow = `0 0 25px 5px hsla(${hue}, 90%, 55%, 0.6)`;
      const gridBg = `hsla(${hue}, 90%, 55%, 0.1)`;

      grid.classList.add("topaz-grid-highlighted");
      grid.style.zIndex = highestZIndex + 1;
      grid.style.backgroundColor = gridBg;
      grid.style.outline = `4px solid ${gridColor}`;
      grid.style.boxShadow = gridShadow;
      grid.setAttribute("data-highlighted", "grid");

      for (const childObj of gridObj.children) {
        const child = childObj.element;
        child.classList.add("topaz-child-highlighted");
        child.style.zIndex = highestZIndex + 1;
        child.style.outline = `2px dotted ${gridColor}`;
        child.setAttribute("data-highlighted", "child");
      }
    });

    return this.grids;
  }

  clearAllHighlights() {
    const highlightedElements = document.querySelectorAll("[data-highlighted]");
    const markedElements = document.querySelectorAll(
      '[data-topaz-state="marked-for-deletion"]',
    );

    if (highlightedElements.length > 0) {
      highlightedElements.forEach((el) => {
        el.style.cssText = "";
        el.classList.remove(
          "topaz-grid-highlighted",
          "topaz-child-highlighted",
        );
        el.removeAttribute("data-highlighted");
      });
    }

    if (markedElements.length > 0) {
      markedElements.forEach((el) => {
        el.style.outline = "";
        el.style.outlineOffset = "";
        el.style.backgroundColor = "";
        el.style.boxShadow = "";
        el.removeAttribute("data-topaz-state");
      });
    }
  }

  blurElementById(elementId) {
    let targetElement = null;

    const grid = this.getGridById(elementId);
    if (grid) {
      targetElement = grid.element;
    } else {
      for (const grid of this.grids) {
        const child = grid.children.find((c) => c.id === elementId);
        if (child) {
          targetElement = child.element;
          break;
        }
      }
    }

    if (!targetElement || !document.contains(targetElement)) {
      return false;
    }

    const blurOverlay = document.createElement("div");
    blurOverlay.className = "topaz-blur-overlay";
    blurOverlay.dataset.topazBlurId = elementId;

    const rect = targetElement.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft =
      window.pageXOffset || document.documentElement.scrollLeft;

    blurOverlay.style.top = `${rect.top + scrollTop}px`;
    blurOverlay.style.left = `${rect.left + scrollLeft}px`;
    blurOverlay.style.width = `${rect.width}px`;
    blurOverlay.style.height = `${rect.height}px`;

    document.body.appendChild(blurOverlay);

    blurOverlay.style.opacity = "0";
    requestAnimationFrame(() => {
      blurOverlay.style.opacity = "1";
    });

    return true;
  }

  removeBlurById(elementId) {
    const blurOverlay = document.querySelector(
      `[data-topaz-blur-id="${elementId}"]`,
    );
    if (blurOverlay) {
      blurOverlay.style.opacity = "0";
      setTimeout(() => {
        if (document.contains(blurOverlay)) {
          document.body.removeChild(blurOverlay);
        }
      }, 300);
      return true;
    }
    return false;
  }

  clearAllBlurs() {
    const blurOverlays = document.querySelectorAll(".topaz-blur-overlay");
    blurOverlays.forEach((overlay) => {
      overlay.style.opacity = "0";
      setTimeout(() => {
        if (document.contains(overlay)) {
          document.body.removeChild(overlay);
        }
      }, 300);
    });
  }

  blurAllGridElements() {
    let successfulBlurs = 0;

    for (const grid of this.grids) {
      for (const child of grid.children) {
        if (!child.element || !document.contains(child.element)) {
          continue;
        }

        const blurOverlay = document.createElement("div");
        blurOverlay.className = "topaz-blur-overlay";
        blurOverlay.dataset.topazBlurId = child.id;

        const rect = child.element.getBoundingClientRect();
        const scrollTop =
          window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft =
          window.pageXOffset || document.documentElement.scrollLeft;

        blurOverlay.style.top = `${rect.top + scrollTop}px`;
        blurOverlay.style.left = `${rect.left + scrollLeft}px`;
        blurOverlay.style.width = `${rect.width}px`;
        blurOverlay.style.height = `${rect.height}px`;

        document.body.appendChild(blurOverlay);

        blurOverlay.style.opacity = "0";
        requestAnimationFrame(() => {
          blurOverlay.style.opacity = "1";
        });

        successfulBlurs++;
      }
    }

    return successfulBlurs;
  }
}

const gridTracker = new GridTracker();

function hideGridChildrenByIds(gridInstructions) {
  let totalHidden = 0;
  let totalAttempted = 0;

  for (const instructionObj of gridInstructions) {
    for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
      const grid = gridTracker.getGridById(gridId);
      if (!grid) {
        continue;
      }

      for (const childId of childIdsToHide) {
        totalAttempted++;

        const child = grid.children.find((c) => c.id === childId);
        if (!child) {
          continue;
        }

        if (child.element && document.contains(child.element)) {
          if (
            tagsToIgnore &&
            tagsToIgnore.includes(child.element.tagName.toLowerCase())
          ) {
            continue;
          }

          gridTracker.removeBlurById(child.id);

          child.element.style.display = "none";
          child.element.dataset.topazState = "hidden";
          child.isHidden = true;
          totalHidden++;
        }
      }
    }
  }

  console.log(`Hide: Attempted ${totalAttempted}, hidden ${totalHidden}`);
  return totalHidden;
}

function findGridContainer(startElement) {
  const cardElement = findCardAncestor(startElement);
  return cardElement && cardElement.parentElement
    ? cardElement.parentElement
    : null;
}

function isGridValid(gridElement) {
  if (!gridElement || gridElement.children.length < 2) return false;
  const childrenWithText = Array.from(gridElement.children).filter(
    (child) => child.innerText && child.innerText.trim().length > 10,
  );
  const MIN_VALID_CHILDREN = 2;
  return childrenWithText.length >= MIN_VALID_CHILDREN;
}

function generateDeepSignature(el) {
  if (!el) return "";
  const signatureParts = [el.tagName];
  const maxDepth = 3;

  function traverse(node, depth, counts) {
    if (depth > maxDepth) return;

    for (const child of node.children) {
      const key = `d${depth}_${child.tagName}`;
      counts[key] = (counts[key] || 0) + 1;
      traverse(child, depth + 1, counts);
    }
  }

  const counts = {};
  traverse(el, 1, counts);
  const sortedKeys = Object.keys(counts).sort();
  const structure = sortedKeys.map((key) => `${key}:${counts[key]}`).join(",");

  signatureParts.push(structure);
  return signatureParts.join("|");
}

function findCardAncestor(anchorElement) {
  let currentNode = anchorElement;
  let bestCandidate = null;
  let highestScore = 0;

  const maxDepth = 15;
  const viewportWidth = document.documentElement.clientWidth;
  const MIN_SIMILAR_ITEMS = 3;

  for (
    let i = 0;
    i < maxDepth && currentNode && currentNode.parentElement;
    i++
  ) {
    currentNode = currentNode.parentElement;
    if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML") break;

    const elementWidth = currentNode.getBoundingClientRect().width;
    if (elementWidth / viewportWidth > 0.9) continue;

    const parent = currentNode.parentElement;
    if (!parent) continue;

    const siblings = Array.from(parent.children);
    const ourSignature = generateDeepSignature(currentNode);
    const matchCount = siblings.filter(
      (s) => generateDeepSignature(s) === ourSignature,
    ).length;

    if (matchCount < MIN_SIMILAR_ITEMS) continue;
    const CLUSTER_SCORE_CAP = 10;
    const clusterStrengthScore =
      Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

    const children = Array.from(currentNode.children);
    let containmentScore = 0.5;
    if (children.length > 0) {
      const simpleChildrenCount = children.filter((c) =>
        SIMPLE_CONTENT_TAGS.has(c.tagName),
      ).length;
      const simplicityRatio = simpleChildrenCount / children.length;
      containmentScore = 1 - simplicityRatio;
    }

    const finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;

    if (finalScore > highestScore) {
      highestScore = finalScore;
      bestCandidate = currentNode;
    }
  }

  return bestCandidate;
}

function resetState() {
  if (contentObserver) {
    contentObserver.disconnect();
    contentObserver = null;
  }
  gridTracker.grids = [];
  gridTracker.gridIndex = 0;
}

async function createLoadingScreen() {
  if (loadingOverlay) return loadingOverlay;

  loadingOverlay = document.createElement("div");
  loadingOverlay.id = "topaz-loading-overlay";

  try {
    const response = await fetch(chrome.runtime.getURL("content/loading.html"));
    const html = await response.text();
    loadingOverlay.innerHTML = html;
  } catch (error) {
    // Silent fallback
  }
  return loadingOverlay;
}

async function showLoadingScreen() {
  const overlay = await createLoadingScreen();
  if (!document.body.contains(overlay)) {
    document.body.appendChild(overlay);
  }
  document.body.style.overflow = "hidden";
  setTimeout(() => {
    overlay.style.opacity = "1";
  }, 10);
}

function hideLoadingScreen() {
  if (loadingOverlay) {
    loadingOverlay.style.opacity = "0";
    document.body.style.overflow = "";
    setTimeout(() => {
      if (loadingOverlay && document.body.contains(loadingOverlay)) {
        document.body.removeChild(loadingOverlay);
      }
    }, 300);
  }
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
  console.log("👁️ OBSERVER: Starting mutation observer setup");
  if (contentObserver) {
    contentObserver.disconnect();
  }
  contentObserver = new MutationObserver(handleMutation);
  const observerConfig = {
    childList: true,
    subtree: true,
    attributes: false,
    characterData: false,
  };

  // Watch the main content area for new grids being added
  const mainContent =
    document.querySelector("div#contents") ||
    document.querySelector("div#primary") ||
    document.body;
  console.log(
    "👁️ OBSERVER: Observing main content area:",
    mainContent.tagName,
    mainContent.id || mainContent.className,
  );
  contentObserver.observe(mainContent, observerConfig);
  console.log("👁️ OBSERVER: Mutation observer setup complete");
}

function stopObserving() {
  if (contentObserver) {
    contentObserver.disconnect();
    contentObserver = null;
  }
}

function handleMutation(mutationsList, observer) {
  console.log("🔄 MUTATION: Detected", mutationsList.length, "mutations");
  const timeoutDuration = 100;
  clearTimeout(window.topazMutationTimeout);
  window.topazMutationTimeout = setTimeout(() => {
    processMutations(mutationsList);
  }, timeoutDuration);
}

function processMutations(mutationsList) {
  console.log("🔄 MUTATION: Processing", mutationsList.length, "mutations");

  // Check if new elements were added
  const hasNewElements = mutationsList.some(
    (mutation) =>
      mutation.type === "childList" && mutation.addedNodes.length > 0,
  );

  if (!hasNewElements) {
    console.log("🔄 MUTATION: No new elements added, skipping");
    return;
  }

  console.log("🔄 MUTATION: New elements detected, rescanning for grids");
  const oldGridCount = gridTracker.getAllGrids().length;

  // Rescan for new grids
  gridTracker.findAllGridContainers();
  const newGridCount = gridTracker.getAllGrids().length;

  if (newGridCount > oldGridCount) {
    console.log("🔄 MUTATION: Found", newGridCount - oldGridCount, "new grids");

    // Get the new grids and blur their children
    const newGrids = gridTracker.getAllGrids().slice(oldGridCount);
    const newGridData = [];

    for (const grid of newGrids) {
      // Blur all children in new grids
      for (const child of grid.children) {
        gridTracker.blurElementById(child.id);
      }

      // Prepare data for analysis
      const gridData = {
        id: grid.id,
        gridText: grid.element.innerText,
        children: grid.children.map((child) => ({
          id: child.id,
          text: child.text,
        })),
      };
      newGridData.push(gridData);
    }

    if (newGridData.length > 0) {
      console.log(
        "🔄 MUTATION: Sending",
        newGridData.length,
        "new grids to background",
      );
      sendMessageToBackground({
        type: "ANALYZE_GRID_STRUCTURE",
        gridStructure: {
          timestamp: new Date().toISOString(),
          totalGrids: newGridData.length,
          grids: newGridData,
        },
      });
    }
  } else {
    console.log("🔄 MUTATION: No new grids found");
  }
}

async function handleInitialExtraction() {
  console.log("🚀 INIT: Starting initial extraction on", window.location.href);
  // Wait for document to be complete
  if (document.readyState !== "complete") {
    console.log("🚀 INIT: Document not complete, waiting for load event");
    window.addEventListener("load", () =>
      setTimeout(handleInitialExtraction, 2000),
    );
    return;
  }

  // Wait for body content to be substantial
  if (!document.body || document.body.innerText.trim().length < 100) {
    console.log("🚀 INIT: Body content too small, waiting 1s");
    setTimeout(handleInitialExtraction, 1000);
    return;
  }

  console.log("🚀 INIT: Waiting for dynamic content to load");
  // Wait for dynamic content to load (especially for SPAs like YouTube)
  await waitForDynamicContent();

  gridTracker.findAllGridContainers();
  gridTracker.blurAllGridElements();
  const gridStructure = gridTracker.getGridJSON();
  if (gridStructure && gridStructure.totalGrids > 0) {
    sendMessageToBackground({
      type: "ANALYZE_GRID_STRUCTURE",
      gridStructure: gridStructure,
    });
  } else {
    hideLoadingScreen();
  }
}

async function waitForDynamicContent() {
  const maxWaitTime = 10000; // Max 10 seconds
  const checkInterval = 50; // Check every 500ms
  const startTime = Date.now();
  let lastContentLength = 0;
  let stableCount = 0;

  return new Promise((resolve) => {
    const checkContent = () => {
      const currentTime = Date.now();
      const currentContentLength = document.body.innerText.length;

      // If content hasn't changed for 3 consecutive checks, consider it stable
      if (currentContentLength === lastContentLength) {
        stableCount++;
      } else {
        stableCount = 0;
        lastContentLength = currentContentLength;
      }

      // Content is stable or max wait time reached
      if (stableCount >= 3 || currentTime - startTime >= maxWaitTime) {
        resolve();
        return;
      }

      // Continue checking
      setTimeout(checkContent, checkInterval);
    };

    checkContent();
  });
}

function initializeTopaz() {
  gridTracker.clearAllHighlights();
  resetState();
  handleInitialExtraction();
}

function sendMessageToBackground(message) {
  if (chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage(message);
  }
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case "Initialize":
        if (message.config) {
          tagsToIgnore = message.config.tagsToIgnore;
          tagsToCollapse = message.config.tagsToCollapse;
        }
        handleInitialExtraction();
        sendResponse({ success: true });
        break;

      case "RESET_STATE":
        resetState();
        gridTracker.clearAllHighlights();
        sendResponse({ success: true });
        break;

      case "HIDE_GRID_CHILDREN":
        if (
          message.gridInstructions &&
          Array.isArray(message.gridInstructions)
        ) {
          const markedCount = hideGridChildrenByIds(message.gridInstructions);
          sendResponse({
            success: true,
            markedCount: markedCount,
          });
        } else {
          sendResponse({
            success: true,
            markedCount: 0,
          });
        }
        gridTracker.clearAllBlurs();
        hideLoadingScreen();
        startObserving();
        break;

      case "STOP_OBSERVING":
        stopObserving();
        sendResponse({ success: true });
        break;

      default:
        sendResponse({ error: "Unknown message type" });
    }

    return true;
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupMessageListener);
} else {
  setupMessageListener();
}
