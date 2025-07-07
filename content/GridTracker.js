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
    let allElements;

    allElements = Array.from(document.querySelectorAll("body *"));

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

  getGridByElement(element) {
    return this.grids.find((g) => g.element === element);
  }

  getGridById(id) {
    return this.grids.find((g) => g.id === id);
  }

  getAllGrids() {
    return this.grids;
  }

  getHiddenElements() {
    const hiddenElements = [];

    for (const grid of this.grids) {
      const hiddenChildren = grid.children.filter((child) => child.isHidden);
      hiddenElements.push(...hiddenChildren);
    }

    return hiddenElements;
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

    // Apply blur directly to the element
    targetElement.classList.add("topaz-element-blurred");

    // Store the blur state on the element for tracking
    targetElement.dataset.topazBlurId = elementId;

    return true;
  }

  removeBlurById(elementId) {
    const blurredElement = document.querySelector(
      `[data-topaz-blur-id="${elementId}"]`,
    );
    if (blurredElement) {
      blurredElement.classList.remove("topaz-element-blurred");
      blurredElement.removeAttribute("data-topaz-blur-id");
      return true;
    }
    return false;
  }

  clearAllBlurs() {
    const blurredElements = document.querySelectorAll("[data-topaz-blur-id]");
    const count = blurredElements.length;

    blurredElements.forEach((element) => {
      element.classList.remove("topaz-element-blurred");
      element.removeAttribute("data-topaz-blur-id");
    });

    if (count > 0) {
      console.log(`🔍 [Topaz Blur] CLEAR ALL - ${count} elements unblurred`);
    }
  }

  blurAllGridElements() {
    let successfulBlurs = 0;

    for (const grid of this.grids) {
      for (const child of grid.children) {
        if (!child.element || !document.contains(child.element)) {
          continue;
        }

        // Apply blur directly to the element
        child.element.classList.add("topaz-element-blurred");

        // Store the blur state on the element for tracking
        child.element.dataset.topazBlurId = child.id;

        successfulBlurs++;
      }
    }

    return successfulBlurs;
  }

  hideGridChildrenByIds(gridInstructions, hidingMethod = "display") {
    let totalFlagged = 0;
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
            // Remove blur before hiding
            this.removeBlurById(child.id);

            // Play the beautiful animation first
            this.createHidingAnimation(child.element);
            
            // Apply hiding method after the animation completes
            setTimeout(() => {
              if (child.element && document.contains(child.element)) {
                if (hidingMethod === "height") {
                  // Use height collapse method (React-safe)
                  child.element.classList.add('topaz-collapsed-element');
                  child.element.dataset.topazState = "hidden";
                  child.isHidden = true;
                } else if (hidingMethod === "display") {
                  // Use traditional display: none method
                  child.element.style.display = "none";
                  child.element.dataset.topazState = "hidden";
                  child.isHidden = true;
                } else if (hidingMethod === "highlighting") {
                  // Use highlighting method (border around flagged content)
                  child.element.style.border = "3px solid #ff6b6b";
                  child.element.style.borderRadius = "8px";
                  child.element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
                  child.element.dataset.topazState = "flagged";
                  child.isFlagged = true;
                }
              }
            }, 400); // Match the animation duration
            
            totalFlagged++;

            // COMMENTED OUT: Original border flagging logic
            // // Add border to flagged tweet instead of hiding
            // child.element.style.border = "3px solid #ff6b6b";
            // child.element.style.borderRadius = "8px";
            // child.element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
            // child.element.dataset.topazState = "flagged";
            // child.isFlagged = true;
          }
        }
      }
    }

    // Add debug print for hidden elements based on hiding method
    if (hidingMethod === "height") {
      const hiddenElements = document.querySelectorAll(
        ".topaz-collapsed-element",
      ).length;
      if (hiddenElements > 0) {
        console.log(
          `🗑️ [Topaz Hide] Collapsed ${hiddenElements} elements (React-safe)`,
        );
      }
    } else if (hidingMethod === "display") {
      const hiddenElements = document.querySelectorAll(
        "[data-topaz-state='hidden']",
      ).length;
      if (hiddenElements > 0) {
        console.log(
          `🗑️ [Topaz Hide] Hidden ${hiddenElements} elements (display: none)`,
        );
      }
    } else if (hidingMethod === "highlighting") {
      const flaggedElements = document.querySelectorAll(
        "[data-topaz-state='flagged']",
      ).length;
      if (flaggedElements > 0) {
        console.log(
          `🚩 [Topaz Flag] Highlighted ${flaggedElements} elements with border`,
        );
      }
    }

    return totalFlagged;
  }

  unhideElementById(elementId) {
    // First try to find it as a grid
    const grid = this.getGridById(elementId);
    if (grid && grid.element && document.contains(grid.element)) {
      // Remove all possible hiding/flagging methods
      grid.element.classList.remove('topaz-collapsed-element');
      grid.element.style.removeProperty("display");
      grid.element.style.removeProperty("border");
      grid.element.style.removeProperty("border-radius");
      grid.element.style.removeProperty("box-shadow");
      grid.element.removeAttribute("data-topaz-state");
      return true;
    }

    // Then try to find it as a child in any grid
    for (const grid of this.getAllGrids()) {
      const child = grid.children.find((c) => c.id === elementId);
      if (child && child.element && document.contains(child.element)) {
        // Remove all possible hiding/flagging methods
        child.element.classList.remove('topaz-collapsed-element');
        child.element.style.removeProperty("display");
        child.element.style.removeProperty("border");
        child.element.style.removeProperty("border-radius");
        child.element.style.removeProperty("box-shadow");
        child.element.removeAttribute("data-topaz-state");
        child.isHidden = false;
        child.isFlagged = false;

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
    const structure = sortedKeys
      .map((key) => `${key}:${counts[key]}`)
      .join(",");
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
      if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML")
        break;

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

  createHidingAnimation(element) {
    if (!element || !document.contains(element)) {
      return;
    }

    // Get the element's position and dimensions
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Create the main hiding overlay with logo
    const overlay = document.createElement('div');
    overlay.className = 'topaz-deletion-overlay';
    overlay.style.left = `${centerX - 25}px`;
    overlay.style.top = `${centerY - 25}px`;
    overlay.style.width = '50px';
    overlay.style.height = '50px';
    
    // Add the Topaz logo
    const logo = document.createElement('img');
    logo.className = 'topaz-deletion-logo';
    logo.src = chrome.runtime.getURL('topaz.svg');
    logo.alt = 'Topaz';
    
    overlay.appendChild(logo);
    document.body.appendChild(overlay);

    // Start the zoom out animation
    overlay.classList.add('topaz-zoom-out');

    // Create particle explosion
    this.createParticleExplosion(centerX, centerY);

    // Clean up after animation
    setTimeout(() => {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    }, 500);

    // Temporarily fade out the original element for visual effect
    // This will be reset when display:none is applied
    element.style.transition = 'opacity 0.3s ease-out';
    element.style.opacity = '0';
  }

  createParticleExplosion(centerX, centerY) {
    const particleCount = 8;
    const particles = [];

    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.className = 'topaz-particle';
      
      // Position at center
      particle.style.left = `${centerX - 2}px`;
      particle.style.top = `${centerY - 2}px`;
      
      document.body.appendChild(particle);
      particles.push(particle);

      // Calculate direction for explosion (8 directions)
      const angle = (i / particleCount) * 2 * Math.PI;
      const distance = 30; // pixels to travel
      const endX = centerX + Math.cos(angle) * distance;
      const endY = centerY + Math.sin(angle) * distance;

      // Animate particle
      setTimeout(() => {
        particle.style.transition = 'all 0.5s ease-out';
        particle.style.left = `${endX - 2}px`;
        particle.style.top = `${endY - 2}px`;
        particle.classList.add('topaz-particle-explode');
      }, 50); // Small delay to ensure element is rendered
    }

    // Clean up particles
    setTimeout(() => {
      particles.forEach(particle => {
        if (particle.parentNode) {
          particle.parentNode.removeChild(particle);
        }
      });
    }, 500);
  }

  async reset() {

    this.clearAllBlurs();

    this.grids = [];
    this.gridIndex = 0;
  }
}
