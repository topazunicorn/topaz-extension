class GridDetector {
  constructor() {
    this.tagsToIgnore = [];
    this.signatureCache = new Map();
    this.ancestorCache = new Map();
  }

  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags || [];
  }

  /**
   * Finds all grid-like structures on the page.
   * @returns {Array<HTMLElement>} An array of grid container elements.
   */
  findAllGridContainers() {
    // Clear caches at the start of each run to ensure data is not stale
    this.signatureCache.clear();
    this.ancestorCache.clear();

    const foundGridElements = new Set();

    const allElements = Array.from(document.querySelectorAll("body *"));

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];
    for (const element of allElements) {
      // Check if element matches any CSS selector to ignore
      if (this.matchesAnySelector(element, allSelectorsToIgnore)) {
        continue;
      }

      let isProcessed = false;
      for (const gridEl of foundGridElements) {
        if (gridEl.contains(element)) {
          isProcessed = true;
          break;
        }
      }
      if (isProcessed) continue;

      // Find, validate, and add the grid
      const gridContainer = this.findGridContainer(element);
      if (
        gridContainer &&
        !foundGridElements.has(gridContainer) &&
        this.isGridValid(gridContainer)
      ) {
        // Check if grid container matches any CSS selector to ignore
        if (this.matchesAnySelector(gridContainer, allSelectorsToIgnore)) {
          continue;
        }

        foundGridElements.add(gridContainer);
      }
    }
    
    return Array.from(foundGridElements);
  }

  findGridContainer(startElement) {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement
      ? cardElement.parentElement
      : null;
  }

  findCardAncestor(anchorElement) {
    if (this.ancestorCache.has(anchorElement)) {
      return this.ancestorCache.get(anchorElement);
    }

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

      // --- Scoring Logic ---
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
      let containmentScore = 0.5; // Default score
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

    this.ancestorCache.set(anchorElement, bestCandidate);
    return bestCandidate;
  }

  generateDeepSignature(el) {
    if (!el) return "";
    if (this.signatureCache.has(el)) {
      return this.signatureCache.get(el);
    }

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
    const result = signatureParts.join("|");

    this.signatureCache.set(el, result);
    return result;
  }

  isGridValid(gridElement) {
    if (!gridElement || gridElement.children.length < 2) return false;
    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];
    if (this.matchesAnySelector(gridElement, allSelectorsToIgnore)) {
      return false;
    }
    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => child.innerText && child.innerText.trim().length > 10,
    );
    const MIN_VALID_CHILDREN = 2;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }

  /**
   * Filters the children of a grid container and adds largest image data to each element.
   * @param {HTMLElement} gridElement - The grid container element.
   * @returns {Array<HTMLElement>} An array of valid child elements with largestImage property added.
   */
  getValidGridChildren(gridElement) {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }
    const children = Array.from(gridElement.children);
    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];
    const validChildren = [];

    for (const child of children) {
      if (this.matchesAnySelector(child, allSelectorsToIgnore)) {
        continue;
      }
      /* 
      if (child.offsetParent === null) {
        continue;
      }
      */
      
      // Find the largest image within this specific child and add it to the element
      const largestImageSrc = this.findLargestImageInElement(child);
      child.largestImage = largestImageSrc;
      
      validChildren.push(child);
    }

    return validChildren;
  }
  
  /**
   * (New Helper) Finds the largest image within an element based on its rendered pixel dimensions.
   * @param {HTMLElement} element - The parent element to search within.
   * @returns {string | null} The src URL of the largest image, or null if no images are found.
   */
  findLargestImageInElement(element) {
    const images = element.querySelectorAll('img');
    if (images.length === 0) {
      return null;
    }

    let largestImage = null;
    let maxArea = -1;

    for (const img of images) {
      // Use getBoundingClientRect to get the rendered size on the page, as it's more
      // accurate than offsetWidth/Height for elements affected by CSS transforms.
      const rect = img.getBoundingClientRect();
      const area = rect.width * rect.height;

      // Ensure the image has a visible area before considering it.
      if (area > maxArea) {
        maxArea = area;
        largestImage = img;
      }
    }

    // Return the `src` attribute which contains the image URL.
    return largestImage ? largestImage.src : null;
  }

  /**
   * Check if an element matches any of the provided CSS selectors.
   * @param {Element} element - The element to check.
   * @param {Array<string>} selectors - Array of CSS selectors to test against.
   * @returns {boolean} - True if element matches any selector.
   */
  matchesAnySelector(element, selectors) {
    if (!element || !selectors || selectors.length === 0) {
      return false;
    }

    for (const selector of selectors) {
      try {
        if (element.matches(selector)) {
          return true;
        }
      } catch (e) {
        // Invalid selector, skip it
      }
    }

    return false;
  }
}