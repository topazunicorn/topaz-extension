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
let command = null;

class GridTracker {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
  }

  findAllGridContainers() {
    const foundGrids = new Set();
    const allElements = Array.from(document.querySelectorAll("body *"));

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

    // 🔍 DEBUG: Log grids found
    console.log("🔍 GRIDS DISCOVERY:", {
      totalGridsFound: this.grids.length,
      gridIds: this.grids.map((g) => g.id),
      gridSummary: this.grids.map((g) => ({
        id: g.id,
        tagName: g.element.tagName,
        childrenCount: g.children.length,
        textPreview: g.element.innerText,
      })),
    });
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

    // Store old children state before updating
    const oldChildrenMap = new Map();
    if (gridObject.children) {
      gridObject.children.forEach((child) => {
        oldChildrenMap.set(child.id, {
          isHidden: child.isHidden,
          element: child.element,
        });
      });
    }

    const children = Array.from(gridObject.element.children);
    const newChildren = [];

    const HARDCODED_TAGS_TO_IGNORE = new Set([
      "SCRIPT",
      "STYLE",
      "LINK",
      "NOSCRIPT",
    ]);
    const configurableTagsLower = tagsToIgnore
      ? tagsToIgnore.map((tag) => tag.toUpperCase())
      : [];
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...configurableTagsLower,
    ]);

    children.forEach((child, index) => {
      if (allTagsToIgnore.has(child.tagName)) {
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

      // Preserve hidden state from old children or check DOM state
      const oldChild = oldChildrenMap.get(childId);
      if (oldChild && oldChild.element === child && oldChild.isHidden) {
        // Preserve isHidden if it's the same element
        childObject.isHidden = true;
      } else if (
        child.style.display === "none" ||
        child.dataset.topazState === "hidden"
      ) {
        // Check DOM state for hidden elements
        childObject.isHidden = true;
      }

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

  syncHiddenStates() {
    console.log(`🔄 Syncing hidden states from DOM...`);
    let syncedCount = 0;

    // First, find all DOM elements that are hidden by Topaz
    const hiddenDomElements = document.querySelectorAll(
      '[data-topaz-state="hidden"]',
    );
    console.log(`🔍 Found ${hiddenDomElements.length} hidden DOM elements`);

    // Create a map of hidden elements for faster lookup
    const hiddenElementsMap = new Set();
    hiddenDomElements.forEach((el) => hiddenElementsMap.add(el));

    // Now sync the grid children with DOM state
    for (const grid of this.grids) {
      // First check if the grid itself might need refreshing
      if (grid.element && document.contains(grid.element)) {
        // Update children to catch any new elements
        this.updateGridChildren(grid);
      }

      for (const child of grid.children) {
        if (!child.element || !document.contains(child.element)) {
          continue;
        }

        // Check if this element is in our hidden set
        const wasHidden = child.isHidden;
        const isNowHidden =
          hiddenElementsMap.has(child.element) ||
          child.element.style.display === "none" ||
          child.element.dataset.topazState === "hidden";

        if (isNowHidden && !wasHidden) {
          child.isHidden = true;
          syncedCount++;
          console.log(
            `  ✅ Synced hidden state for ${child.id}: ${child.text?.substring(0, 50)}...`,
          );
        } else if (!isNowHidden && wasHidden) {
          child.isHidden = false;
          console.log(`  ✅ Synced unhidden state for ${child.id}`);
        }
      }
    }

    // If we found hidden DOM elements but didn't sync them all, try to find their grids
    if (hiddenDomElements.length > syncedCount) {
      console.log(
        `⚠️ Found ${hiddenDomElements.length} hidden DOM elements but only synced ${syncedCount}`,
      );
      console.log(
        `🔍 Attempting to find grids for unsynced hidden elements...`,
      );

      // Re-scan for grids to ensure we have all containers
      this.findAllGridContainers();

      // Try syncing again with the updated grid structure
      let additionalSynced = 0;
      for (const grid of this.grids) {
        for (const child of grid.children) {
          if (!child.element || !document.contains(child.element)) {
            continue;
          }

          if (!child.isHidden && hiddenElementsMap.has(child.element)) {
            child.isHidden = true;
            additionalSynced++;
            console.log(
              `  ✅ Additionally synced hidden state for ${child.id}`,
            );
          }
        }
      }

      syncedCount += additionalSynced;

      // If still not all synced, try to find parent grids for untracked hidden elements
      if (syncedCount < hiddenDomElements.length) {
        console.log(
          `🔍 Still missing ${hiddenDomElements.length - syncedCount} hidden elements. Searching for their parent grids...`,
        );

        hiddenDomElements.forEach((hiddenEl) => {
          // Check if this element is already tracked
          let isTracked = false;
          for (const grid of this.grids) {
            if (grid.children.some((child) => child.element === hiddenEl)) {
              isTracked = true;
              break;
            }
          }

          if (!isTracked) {
            // Try to find a parent grid for this element
            let parent = hiddenEl.parentElement;
            while (parent && parent !== document.body) {
              // Check if this parent is a grid
              const parentGrid = this.grids.find(
                (grid) => grid.element === parent,
              );
              if (parentGrid) {
                // Add this hidden element as a child of the grid
                const childId = `${parentGrid.id}c${parentGrid.children.length}`;
                const childObject = {
                  id: childId,
                  element: hiddenEl,
                  text: hiddenEl.innerText,
                  isHidden: true,
                };
                parentGrid.children.push(childObject);
                syncedCount++;
                console.log(
                  `  ✅ Added untracked hidden element to grid ${parentGrid.id}: ${childObject.text?.substring(0, 50)}...`,
                );
                break;
              }
              parent = parent.parentElement;
            }
          }
        });
      }
    }

    console.log(
      `🔄 Sync complete: ${syncedCount} elements marked as hidden out of ${hiddenDomElements.length} found in DOM`,
    );
    return syncedCount;
  }

  getHiddenElements() {
    // First sync the hidden states from DOM
    this.syncHiddenStates();

    const hiddenElements = [];

    console.log(`🔍 getHiddenElements: Starting scan...`);
    console.log(`📊 Total grids to check: ${this.grids.length}`);

    for (const grid of this.grids) {
      console.log(
        `\n🔍 Checking grid ${grid.id} with ${grid.children.length} children`,
      );

      for (const child of grid.children) {
        console.log(`  🔸 Checking child ${child.id}:`);

        // Check if element exists
        if (!child.element) {
          console.log(`    ❌ No element reference`);
          continue;
        }

        // Check if element is in document
        if (!document.contains(child.element)) {
          console.log(`    ❌ Element not in document`);
          continue;
        }

        // Log element state
        console.log(`    📋 Element state:`, {
          display: child.element.style.display,
          topazState: child.element.dataset.topazState,
          isHidden: child.isHidden,
          tagName: child.element.tagName,
          textPreview:
            (child.text || child.element.innerText).substring(0, 50) + "...",
        });

        // Check if element is hidden - now simplified since we synced
        if (child.isHidden === true) {
          const hiddenItem = {
            text: child.text || child.element.innerText,
            id: child.id,
          };
          hiddenElements.push(hiddenItem);
          console.log(`    ✅ Added to hidden elements:`, hiddenItem.id);
        } else {
          console.log(`    ⏭️ Not hidden, skipping`);
        }
      }
    }

    console.log(
      `\n📊 getHiddenElements: Found ${hiddenElements.length} hidden elements`,
    );
    console.log(
      `🔍 Hidden element IDs:`,
      hiddenElements.map((e) => e.id),
    );

    // Validate the array before returning
    if (!Array.isArray(hiddenElements)) {
      console.error(`❌ hiddenElements is not an array!`, hiddenElements);
      return [];
    }

    // Validate each element in the array
    const validatedElements = hiddenElements.filter((item) => {
      if (!item || typeof item !== "object") {
        console.error(`❌ Invalid hidden element item:`, item);
        return false;
      }
      if (!item.id || !item.text) {
        console.error(`❌ Hidden element missing id or text:`, item);
        return false;
      }
      return true;
    });

    console.log(
      `✅ Validated ${validatedElements.length} of ${hiddenElements.length} hidden elements`,
    );

    return validatedElements;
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

  // 🗑️ DEBUG: Log deletion instructions received
  console.log("🗑️ DELETION INSTRUCTIONS:", {
    instructionsReceived: gridInstructions,
    totalInstructionObjects: gridInstructions.length,
  });

  for (const instructionObj of gridInstructions) {
    for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
      const grid = gridTracker.getGridById(gridId);
      if (!grid) {
        console.log(`❌ Grid ${gridId} not found`);
        continue;
      }

      console.log(
        `🎯 Processing grid ${gridId} - attempting to hide ${childIdsToHide.length} children:`,
        childIdsToHide,
      );

      for (const childId of childIdsToHide) {
        totalAttempted++;
        const child = grid.children.find((c) => c.id === childId);
        if (!child) {
          console.log(`❌ Child ${childId} not found in grid ${gridId}`);
          continue;
        }

        if (child.element && document.contains(child.element)) {
          if (
            tagsToIgnore &&
            tagsToIgnore.includes(child.element.tagName.toLowerCase())
          ) {
            console.log(
              `⏭️ Child ${childId} skipped (tag ignored): ${child.element.tagName}`,
            );
            continue;
          }
          gridTracker.removeBlurById(child.id);

          console.log(`🎯 HIDING: Before state for ${childId}:`, {
            display: child.element.style.display,
            topazState: child.element.dataset.topazState,
            isHidden: child.isHidden,
          });

          child.element.style.display = "none";
          child.element.dataset.topazState = "hidden";
          child.isHidden = true;
          totalHidden++;

          console.log(`✅ HIDING: After state for ${childId}:`, {
            display: child.element.style.display,
            topazState: child.element.dataset.topazState,
            isHidden: child.isHidden,
          });

          console.log(
            `✅ Hidden child ${childId} (${child.element.tagName}): "${child.text}"`,
          );
        } else {
          console.log(`❌ Child ${childId} element not found or not in DOM`);
        }
      }
    }
  }

  // 🗑️ DEBUG: Log deletion summary
  console.log("🗑️ DELETION SUMMARY:", {
    totalAttempted: totalAttempted,
    totalHidden: totalHidden,
    successRate:
      totalAttempted > 0
        ? `${Math.round((totalHidden / totalAttempted) * 100)}%`
        : "0%",
  });

  // Verify hidden elements are tracked in GridTracker
  console.log("🔍 VERIFICATION: Checking GridTracker state after hiding...");
  const hiddenCount = gridTracker.getHiddenElements().length;
  console.log(`📊 GridTracker reports ${hiddenCount} hidden elements`);

  // Send stats update to background script
  if (totalHidden > 0) {
    sendMessageToBackground({
      type: "CONTENT_BLOCKED",
      blockedCount: totalHidden,
      currentUrl: window.location.href,
    });
  }

  return totalHidden;
}

function unhideElementById(elementId) {
  console.log(`🔄 ATTEMPTING TO UNHIDE ELEMENT: ${elementId}`);

  // First try to find it as a grid
  const grid = gridTracker.getGridById(elementId);
  if (grid && grid.element && document.contains(grid.element)) {
    console.log(`✅ FOUND GRID TO UNHIDE: ${elementId}`);
    grid.element.style.removeProperty("display");
    grid.element.removeAttribute("data-topaz-state");
    return true;
  }

  // Then try to find it as a child in any grid
  for (const grid of gridTracker.getAllGrids()) {
    const child = grid.children.find((c) => c.id === elementId);
    if (child && child.element && document.contains(child.element)) {
      console.log(`✅ FOUND CHILD TO UNHIDE: ${elementId} in grid ${grid.id}`);
      console.log(`🔍 ELEMENT STATE BEFORE:`, {
        display: child.element.style.display,
        topazState: child.element.dataset.topazState,
        isHidden: child.isHidden,
      });

      // Remove the display: none style completely
      child.element.style.removeProperty("display");
      child.element.removeAttribute("data-topaz-state");
      child.isHidden = false;

      console.log(`🔍 ELEMENT STATE AFTER:`, {
        display: child.element.style.display,
        topazState: child.element.dataset.topazState,
        isHidden: child.isHidden,
      });

      return true;
    }
  }

  console.log(`❌ ELEMENT NOT FOUND FOR UNHIDING: ${elementId}`);
  console.log(
    `🔍 AVAILABLE GRIDS:`,
    gridTracker.getAllGrids().map((g) => ({
      id: g.id,
      childrenIds: g.children.map((c) => c.id),
    })),
  );

  return false;
}

function getSearchQuery() {
  const searchInput =
    document.querySelector('input[name="search_query"]') ||
    document.querySelector(".ytSearchboxComponentInput") ||
    document.querySelector('input[placeholder*="Search"]');
  return searchInput ? searchInput.value.trim() : "";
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
  console.log("🔄 RESETTING STATE - starting comprehensive cleanup");

  // 1. Stop and clear observer
  if (contentObserver) {
    contentObserver.disconnect();
    contentObserver = null;
  }

  // 2. Clear timeout if it exists
  if (window.topazMutationTimeout) {
    clearTimeout(window.topazMutationTimeout);
    window.topazMutationTimeout = null;
  }

  // 3. Reset GridTracker state
  gridTracker.grids = [];
  gridTracker.gridIndex = 0;

  // 4. Clear all visual modifications (highlights, blurs, marks)
  gridTracker.clearAllHighlights();
  gridTracker.clearAllBlurs();

  // 6. Remove any remaining topaz-specific attributes and classes
  const topazElements = document.querySelectorAll(
    "[data-topaz-state], [data-topaz-blur-id], [data-highlighted]",
  );
  topazElements.forEach((el) => {
    el.removeAttribute("data-topaz-state");
    el.removeAttribute("data-topaz-blur-id");
    el.removeAttribute("data-highlighted");
    el.classList.remove("topaz-grid-highlighted", "topaz-child-highlighted");
    // Reset any inline styles that might have been applied
    if (el.style.cssText) {
      el.style.cssText = "";
    }
  });

  // 7. Remove all blur overlays
  const blurOverlays = document.querySelectorAll(".topaz-blur-overlay");
  blurOverlays.forEach((overlay) => {
    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  });

  // 9. Reset body overflow (in case loading screen left it modified)
  if (document.body.style.overflow) {
    document.body.style.overflow = "";
  }

  // 10. Reset configuration variables
  tagsToIgnore = [];
  tagsToCollapse = [];
  command = null;

  console.log("✅ STATE RESET COMPLETE - all modifications cleaned up");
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

  // 🔄 DEBUG: Log observer setup
  console.log("🔄 SETTING UP MUTATION OBSERVER - watching entire body");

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

  console.log("🔄 MUTATIONS DETECTED:", {
    totalMutations: mutationsList.length,
    mutationTypes: mutationsList.map((m) => m.type),
  });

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
    console.log("📤 SENDING CHANGES FOR ANALYSIS:", {
      totalGrids: gridStructure.length,
      totalChildren: gridStructure.reduce(
        (sum, grid) => sum + grid.children.length,
        0,
      ),
      newGridsCount: newGrids.length,
      gridIds: gridStructure.map((g) => g.id),
    });

    const analysisData = {
      timestamp: new Date().toISOString(),
      totalGrids: gridStructure.length,
      grids: gridStructure,
    };

    if (command === "search") {
      analysisData.searchQuery = getSearchQuery();
      sendMessageToBackground({
        type: "GET_SEARCH_RESULTS",
        gridStructure: analysisData,
      });
    } else {
      sendMessageToBackground({
        type: "ANALYZE_GRID_STRUCTURE",
        gridStructure: analysisData,
      });
    }
  }
}

async function handleInitialExtraction() {
  // Wait for document to be complete
  if (document.readyState !== "complete") {
    window.addEventListener("load", () =>
      setTimeout(handleInitialExtraction, 2000),
    );
    return;
  }

  // Wait for body content to be substantial
  if (!document.body || document.body.innerText.trim().length < 100) {
    setTimeout(handleInitialExtraction, 1000);
    return;
  }

  // Wait for dynamic content to load (especially for SPAs like YouTube)
  await waitForDynamicContent();

  gridTracker.findAllGridContainers();
  gridTracker.blurAllGridElements();
  const gridStructure = gridTracker.getGridJSON();
  if (command === "search") {
    // Extract search query from YouTube search input
    gridStructure.searchQuery = getSearchQuery();

    // SEARCH PIPELINE: Log search query extraction
    console.log("🔍 SEARCH QUERY EXTRACTED:", {
      searchQuery: gridStructure.searchQuery,
      totalGrids: gridStructure.totalGrids,
    });

    if (gridStructure && gridStructure.totalGrids > 0) {
      // 📤 DEBUG: Log data being sent for analysis
      console.log("📤 SENDING FOR SEARCH ANALYSIS:", {
        totalGrids: gridStructure.totalGrids,
        totalChildren: gridStructure.grids.reduce(
          (sum, grid) => sum + grid.totalChildren,
          0,
        ),
        searchQuery: gridStructure.searchQuery,
        gridIds: gridStructure.grids.map((g) => g.id),
      });
      sendMessageToBackground({
        type: "GET_SEARCH_RESULTS",
        gridStructure: gridStructure,
      });
    } else {
      console.log("❌ No grids found for search analysis");
      hideLoadingScreen();
    }
  } else {
    if (gridStructure && gridStructure.totalGrids > 0) {
      // 📤 DEBUG: Log data being sent for analysis
      console.log("📤 SENDING FOR ANALYSIS:", {
        command: command,
        totalGrids: gridStructure.totalGrids,
        totalChildren: gridStructure.grids.reduce(
          (sum, grid) => sum + grid.totalChildren,
          0,
        ),
        gridIds: gridStructure.grids.map((g) => g.id),
      });
      sendMessageToBackground({
        type: "ANALYZE_GRID_STRUCTURE",
        gridStructure: gridStructure,
      });
    } else {
      console.log("❌ No grids found for analysis");
      hideLoadingScreen();
    }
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

function sendMessageToBackground(message) {
  if (chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage(message);
  }
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log(`📨 CONTENT SCRIPT: Received message:`, message.type);

    switch (message.type) {
      case "Initialize":
        // Reset state first, then initialize
        resetState();

        if (message.config) {
          tagsToIgnore = message.config.tagsToIgnore;
          tagsToCollapse = message.config.tagsToCollapse;
          command = message.config.command;

          // SEARCH PIPELINE: Log config variables being set
          console.log("🔧 CONFIG VARIABLES SET:", {
            command: command,
            tagsToIgnore: tagsToIgnore,
            tagsToCollapse: tagsToCollapse,
            configUrl: message.config.url,
          });
        } else {
          console.log("⚠️ NO CONFIG RECEIVED");
        }
        handleInitialExtraction();
        sendResponse({ success: true });
        break;

      case "DISABLE":
        console.log("🔴 EXTENSION DISABLED - resetting state");
        resetState();
        stopObserving();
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

      case "UNHIDE_ELEMENT":
        console.log(`📨 RECEIVED UNHIDE_ELEMENT MESSAGE:`, message);
        if (message.elementId) {
          console.log(
            `🎯 ATTEMPTING TO UNHIDE ELEMENT ID: ${message.elementId}`,
          );
          const success = unhideElementById(message.elementId);
          console.log(`📊 UNHIDE RESULT:`, {
            success,
            elementId: message.elementId,
          });
          sendResponse({
            success: success,
            message: success ? "Element unhidden" : "Element not found",
          });
        } else {
          console.log(`❌ MISSING ELEMENT ID IN UNHIDE MESSAGE`);
          sendResponse({
            success: false,
            message: "Missing element ID",
          });
        }
        break;

      case "GET_HIDDEN_ELEMENTS":
        console.log(`📋 GETTING HIDDEN ELEMENTS FOR POPUP`);
        console.log(`📊 GridTracker state:`, {
          totalGrids: gridTracker.grids.length,
          totalChildren: gridTracker.getAllChildren().length,
        });

        const hiddenElements = gridTracker.getHiddenElements();
        console.log(`📊 FOUND ${hiddenElements.length} HIDDEN ELEMENTS`);

        // Validate the hidden elements array
        if (!Array.isArray(hiddenElements)) {
          console.error(
            `❌ getHiddenElements did not return an array!`,
            hiddenElements,
          );
          sendResponse({
            success: false,
            error: "Invalid hidden elements data",
          });
          break;
        }

        console.log(`🔍 Hidden elements array validation:`, {
          isArray: Array.isArray(hiddenElements),
          length: hiddenElements.length,
          firstElement: hiddenElements[0] || "none",
          allHaveId: hiddenElements.every((el) => el && el.id),
          allHaveText: hiddenElements.every((el) => el && el.text),
        });

        if (hiddenElements.length > 0) {
          console.log(`✅ Hidden elements details:`, hiddenElements);
        } else {
          console.log(
            `⚠️ No hidden elements found. Checking for DOM elements with display:none...`,
          );
          let domHiddenCount = 0;
          document
            .querySelectorAll('[style*="display: none"]')
            .forEach((el) => {
              if (el.dataset.topazState === "hidden") {
                domHiddenCount++;
                console.log(
                  `  Found hidden element in DOM:`,
                  el.tagName,
                  el.innerText.substring(0, 50),
                );
              }
            });
          console.log(
            `  Total DOM elements with topaz hidden state: ${domHiddenCount}`,
          );
        }

        // Create a clean copy of the array to avoid any reference issues
        const cleanHiddenElements = hiddenElements.map((item) => ({
          id: item.id,
          text: item.text,
        }));

        const responseData = {
          success: true,
          hiddenElements: cleanHiddenElements,
        };

        console.log(`📤 SENDING RESPONSE TO POPUP:`, responseData);
        console.log(
          `📊 Response contains ${responseData.hiddenElements.length} items`,
        );
        console.log(
          `🔍 Response data structure:`,
          JSON.stringify(responseData, null, 2),
        );

        try {
          sendResponse(responseData);
          console.log(`✅ Response sent successfully`);
        } catch (error) {
          console.error(`❌ Error sending response:`, error);
        }
        break;

      default:
        console.log(`❌ Unknown message type: ${message.type}`);
        sendResponse({ error: "Unknown message type" });
    }

    console.log(
      `📨 CONTENT SCRIPT: Message handling complete for: ${message.type}`,
    );
    return true;
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupMessageListener);
} else {
  setupMessageListener();
}
