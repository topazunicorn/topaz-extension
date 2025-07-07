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
    this.notificationElement = null;
    this.notificationTimeout = null;
    this.fadeTimeout = null;
    this.blockedCount = 0;
    this.counterAnimationFrame = null;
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

      const oldChild = oldChildrenMap.get(childId);
      if (oldChild && oldChild.element === child && oldChild.isHidden) {
        childObject.isHidden = true;
      } else if (
        child.style.display === "none" ||
        child.dataset.topazState === "hidden"
      ) {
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

    targetElement.classList.add("topaz-element-blurred");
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
  }

  blurAllGridElements() {
    let successfulBlurs = 0;

    for (const grid of this.grids) {
      for (const child of grid.children) {
        if (!child.element || !document.contains(child.element)) {
          continue;
        }

        child.element.classList.add("topaz-element-blurred");
        child.element.dataset.topazBlurId = child.id;

        successfulBlurs++;
      }
    }

    return successfulBlurs;
  }

  hideGridChildrenByIds(gridInstructions, hidingMethod = "display") {
    let totalFlagged = 0;
    let totalAttempted = 0;
    let blockedThisTime = 0;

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
            if (child.element && document.contains(child.element)) {
              switch (hidingMethod) {
                case "height":
                  child.element.classList.add("topaz-collapsed-element");
                  child.element.dataset.topazState = "hidden";
                  child.isHidden = true;
                  break;
                case "display":
                  child.element.style.display = "none";
                  child.element.dataset.topazState = "hidden";
                  child.isHidden = true;
                  break;
                case "highlighting":
                  child.element.style.border = "3px solid #ff6b6b";
                  child.element.style.borderRadius = "8px";
                  child.element.style.boxShadow =
                    "0 0 10px rgba(255, 107, 107, 0.3)";
                  child.element.dataset.topazState = "flagged";
                  child.isFlagged = true;
                  break;
              }
            }
            totalFlagged++;
            blockedThisTime++;
          }
        }
      }
    }

    switch (hidingMethod) {
      case "height":
        const collapsedElements = document.querySelectorAll(
          ".topaz-collapsed-element",
        ).length;
        break;
      case "display":
        const hiddenElements = document.querySelectorAll(
          "[data-topaz-state='hidden']",
        ).length;
        break;
      case "highlighting":
        const flaggedElements = document.querySelectorAll(
          "[data-topaz-state='flagged']",
        ).length;
        break;
    }

    if (blockedThisTime > 0) {
      const oldCount = this.blockedCount;
      this.blockedCount += blockedThisTime;
      this.showNotification(blockedThisTime, oldCount);
    }

    return totalFlagged;
  }

  showNotification(count, startValue = null) {
    if (
      this.notificationElement &&
      document.contains(this.notificationElement)
    ) {
      this.updateNotificationCount(count);
      return;
    }

    this.notificationElement = document.createElement("div");
    this.notificationElement.className = "topaz-notification";

    this.notificationElement.addEventListener("click", () => {
      this.hideNotification();
    });

    const logo = document.createElement("img");
    logo.className = "topaz-notification-logo";
    logo.src = chrome.runtime.getURL("topaz.svg");
    logo.alt = "Topaz";

    const content = document.createElement("div");
    content.className = "topaz-notification-content";

    const title = document.createElement("div");
    title.className = "topaz-notification-title";

    title.innerHTML =
      'Topaz Block <span class="topaz-notification-counter">0</span>';

    content.appendChild(title);
    this.notificationElement.appendChild(logo);
    this.notificationElement.appendChild(content);

    document.body.appendChild(this.notificationElement);

    setTimeout(() => {
      this.notificationElement.classList.add("topaz-notification-visible");

      const counterElement = this.notificationElement.querySelector(
        ".topaz-notification-counter",
      );
      if (counterElement) {
        this.animateCounter(
          counterElement,
          startValue !== null ? startValue : 0,
          this.blockedCount,
        );
      }
    }, 10);

    this.resetNotificationTimeout();
  }

  updateNotificationCount(additionalCount) {
    if (!this.notificationElement) return;

    const counterElement = this.notificationElement.querySelector(
      ".topaz-notification-counter",
    );
    if (counterElement) {
      const currentDisplayValue = parseInt(counterElement.textContent) || 0;
      this.animateCounter(
        counterElement,
        currentDisplayValue,
        this.blockedCount,
      );
    }

    this.notificationElement.classList.add("topaz-notification-visible");

    this.resetNotificationTimeout();
    this.resetFadeTimeout();
  }

  animateCounter(element, startValue, endValue) {
    if (this.counterAnimationFrame) {
      cancelAnimationFrame(this.counterAnimationFrame);
      this.counterAnimationFrame = null;
    }

    if (startValue === endValue) {
      element.textContent = endValue;
      return;
    }

    const incrementSize = Math.abs(endValue - startValue);
    const duration = incrementSize <= 3 ? 400 : 800;
    const startTime = performance.now();

    const updateCounter = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const easedProgress =
        incrementSize <= 3
          ? 1 - Math.pow(1 - progress, 2)
          : 1 - Math.pow(1 - progress, 3);

      const prevValue = parseInt(element.textContent) || 0;
      const currentValue = Math.round(
        startValue + (endValue - startValue) * easedProgress,
      );

      if (currentValue !== prevValue && currentValue !== startValue) {
        element.classList.remove("topaz-notification-counter-pop");
        element.style.transform = "scale(1.4)";
        element.style.color = "#ffb74d";

        void element.offsetWidth;

        element.classList.add("topaz-notification-counter-pop");

        setTimeout(() => {
          if (element && document.contains(element)) {
            element.style.transform = "";
            element.style.color = "";
          }
        }, 600);
      }

      element.textContent = currentValue;

      if (progress < 1) {
        this.counterAnimationFrame = requestAnimationFrame(updateCounter);
      } else {
        element.textContent = endValue;
        this.counterAnimationFrame = null;
      }
    };

    this.counterAnimationFrame = requestAnimationFrame(updateCounter);
  }

  resetNotificationTimeout() {
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
      this.notificationTimeout = null;
    }

    this.notificationTimeout = setTimeout(() => {
      this.hideNotification();
    }, 5000);

    this.resetFadeTimeout();

    if (
      this.notificationElement &&
      this.notificationElement.classList.contains("topaz-notification-faded")
    ) {
      this.notificationElement.classList.remove("topaz-notification-faded");
    }
  }

  resetFadeTimeout() {
    if (this.fadeTimeout) {
      clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    if (
      this.notificationElement &&
      this.notificationElement.classList.contains("topaz-notification-faded")
    ) {
      this.notificationElement.classList.remove("topaz-notification-faded");
    }

    this.fadeTimeout = setTimeout(() => {
      if (this.notificationElement) {
        this.notificationElement.classList.add("topaz-notification-faded");
      }
    }, 2500);
  }

  hideNotification() {
    if (!this.notificationElement) return;

    this.notificationElement.classList.add("topaz-notification-hiding");
    this.notificationElement.classList.remove("topaz-notification-visible");

    setTimeout(() => {
      if (this.notificationElement && this.notificationElement.parentNode) {
        this.notificationElement.parentNode.removeChild(
          this.notificationElement,
        );
      }
      this.notificationElement = null;
      this.blockedCount = 0;

      if (this.counterAnimationFrame) {
        cancelAnimationFrame(this.counterAnimationFrame);
        this.counterAnimationFrame = null;
      }
    }, 500);

    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
      this.notificationTimeout = null;
    }

    if (this.fadeTimeout) {
      clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }
  }

  unhideElementById(elementId) {
    const grid = this.getGridById(elementId);
    if (grid && grid.element && document.contains(grid.element)) {
      grid.element.classList.remove("topaz-collapsed-element");
      grid.element.style.removeProperty("display");
      grid.element.style.removeProperty("border");
      grid.element.style.removeProperty("border-radius");
      grid.element.style.removeProperty("box-shadow");
      grid.element.removeAttribute("data-topaz-state");
      return true;
    }

    for (const grid of this.getAllGrids()) {
      const child = grid.children.find((c) => c.id === elementId);
      if (child && child.element && document.contains(child.element)) {
        child.element.classList.remove("topaz-collapsed-element");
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

    element.classList.add("topaz-hiding-animation");
  }

  async reset() {
    this.clearAllBlurs();
    this.undoAllHiding();
    this.globalCleanup();
    this.grids = [];
    this.gridIndex = 0;
  }

  undoAllHiding() {
    let restoredCount = 0;

    for (const grid of this.grids) {
      if (grid.element && document.contains(grid.element)) {
        if (this.restoreElement(grid.element)) {
          restoredCount++;
        }
      }

      for (const child of grid.children) {
        if (child.element && document.contains(child.element)) {
          if (this.restoreElement(child.element)) {
            restoredCount++;
            child.isHidden = false;
            child.isFlagged = false;
          }
        }
      }
    }
  }

  restoreElement(element) {
    if (!element || !document.contains(element)) {
      return false;
    }

    let wasRestored = false;

    if (element.classList.contains('topaz-collapsed-element')) {
      element.classList.remove('topaz-collapsed-element');
      wasRestored = true;
    }

    if (element.style.display === 'none' || element.dataset.topazState === 'hidden') {
      element.style.removeProperty('display');
      wasRestored = true;
    }

    if (element.dataset.topazState === 'flagged') {
      element.style.removeProperty('border');
      element.style.removeProperty('border-radius');
      element.style.removeProperty('box-shadow');
      wasRestored = true;
    }

    if (element.dataset.topazState) {
      element.removeAttribute('data-topaz-state');
      wasRestored = true;
    }

    if (element.classList.contains('topaz-hiding-animation')) {
      element.classList.remove('topaz-hiding-animation');
      wasRestored = true;
    }

    if (element.classList.contains('topaz-instant-hide')) {
      element.classList.remove('topaz-instant-hide');
      wasRestored = true;
    }

    return wasRestored;
  }

  globalCleanup() {
    let globalRestoredCount = 0;

    const collapsedElements = document.querySelectorAll('.topaz-collapsed-element');
    collapsedElements.forEach(element => {
      element.classList.remove('topaz-collapsed-element');
      element.removeAttribute('data-topaz-state');
      globalRestoredCount++;
    });

    const hiddenElements = document.querySelectorAll('[data-topaz-state="hidden"]');
    hiddenElements.forEach(element => {
      element.style.removeProperty('display');
      element.removeAttribute('data-topaz-state');
      globalRestoredCount++;
    });

    const flaggedElements = document.querySelectorAll('[data-topaz-state="flagged"]');
    flaggedElements.forEach(element => {
      element.style.removeProperty('border');
      element.style.removeProperty('border-radius');
      element.style.removeProperty('box-shadow');
      element.removeAttribute('data-topaz-state');
      globalRestoredCount++;
    });

    const animatedElements = document.querySelectorAll('.topaz-hiding-animation, .topaz-instant-hide');
    animatedElements.forEach(element => {
      element.classList.remove('topaz-hiding-animation', 'topaz-instant-hide');
      globalRestoredCount++;
    });
  }
}
