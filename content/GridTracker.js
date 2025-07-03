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

class GridTracker {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
    this.tagsToIgnore = [];
  }

  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags;
  }

  findAllGridContainers() {
    const foundGrids = new Set();
    const allElements = Array.from(document.querySelectorAll("body *"));

    for (const element of allElements) {
      if (element.offsetWidth === 0 || element.offsetHeight === 0) continue;

      if (
        this.tagsToIgnore &&
        this.tagsToIgnore.includes(element.tagName.toLowerCase())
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

      const gridContainer = this.findGridContainer(element);

      if (
        gridContainer &&
        !foundGrids.has(gridContainer) && 
        this.isGridValid(gridContainer)
      ) {
        if (
          this.tagsToIgnore &&
          this.tagsToIgnore.includes(gridContainer.tagName.toLowerCase())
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
    const configurableTagsLower = this.tagsToIgnore
      ? this.tagsToIgnore.map((tag) => tag.toUpperCase())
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
    let syncedCount = 0;

    // First, find all DOM elements that are hidden by Topaz
    const hiddenDomElements = document.querySelectorAll(
      '[data-topaz-state="hidden"]',
    );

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
        } else if (!isNowHidden && wasHidden) {
          child.isHidden = false;
        }
      }
    }

    // If we found hidden DOM elements but didn't sync them all, try to find their grids
    if (hiddenDomElements.length > syncedCount) {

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
          }
        }
      }

      syncedCount += additionalSynced;

      // If still not all synced, try to find parent grids for untracked hidden elements
      if (syncedCount < hiddenDomElements.length) {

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
                break;
              }
              parent = parent.parentElement;
            }
          }
        });
      }
    }

    return syncedCount;
  }

  getHiddenElements() {
    // First sync the hidden states from DOM
    this.syncHiddenStates();

    const hiddenElements = [];

    for (const grid of this.grids) {

      for (const child of grid.children) {

        // Check if element exists
        if (!child.element) {
          continue;
        }

        // Check if element is in document
        if (!document.contains(child.element)) {
          continue;
        }

        // Check if element is hidden - now simplified since we synced
        if (child.isHidden === true) {
          const hiddenItem = {
            text: child.text || child.element.innerText,
            id: child.id,
          };
          hiddenElements.push(hiddenItem);
        }
      }
    }

    // Validate the array before returning
    if (!Array.isArray(hiddenElements)) {
      return [];
    }

    // Validate each element in the array
    const validatedElements = hiddenElements.filter((item) => {
      if (!item || typeof item !== "object") {
        return false;
      }
      if (!item.id || !item.text) {
        return false;
      }
      return true;
    });

    return validatedElements;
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

  hideGridChildrenByIds(gridInstructions) {
    let totalHidden = 0;
    let totalAttempted = 0;

    for (const instructionObj of gridInstructions) {
      for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
        const grid = this.getGridById(gridId);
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
              this.tagsToIgnore &&
              this.tagsToIgnore.includes(child.element.tagName.toLowerCase())
            ) {
              continue;
            }
            this.removeBlurById(child.id);

            child.element.style.display = "none";
            child.element.dataset.topazState = "hidden";
            child.isHidden = true;
            totalHidden++;
          }
        }
      }
    }

    return totalHidden;
  }

  unhideElementById(elementId) {
    // First try to find it as a grid
    const grid = this.getGridById(elementId);
    if (grid && grid.element && document.contains(grid.element)) {
      grid.element.style.removeProperty("display");
      grid.element.removeAttribute("data-topaz-state");
      return true;
    }

    // Then try to find it as a child in any grid
    for (const grid of this.getAllGrids()) {
      const child = grid.children.find((c) => c.id === elementId);
      if (child && child.element && document.contains(child.element)) {
        // Remove the display: none style completely
        child.element.style.removeProperty("display");
        child.element.removeAttribute("data-topaz-state");
        child.isHidden = false;

        return true;
      }
    }
    return false;
  }

  generateDeepSignature(el) {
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

  findCardAncestor(anchorElement) {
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
      const ourSignature = this.generateDeepSignature(currentNode);
      const matchCount = siblings.filter(
        (s) => this.generateDeepSignature(s) === ourSignature,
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

  findGridContainer(startElement) {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement
      ? cardElement.parentElement
      : null;
  }

  isGridValid(gridElement) {
    if (!gridElement || gridElement.children.length < 2) return false;
    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => child.innerText && child.innerText.trim().length > 10,
    );
    const MIN_VALID_CHILDREN = 2;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }

  async reset() {
    await this.clearAllBlurs();
    this.grids = [];
    this.gridIndex = 0;
  }
}
