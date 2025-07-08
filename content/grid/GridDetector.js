/**
 * Pure grid detection logic - no state management
 * Updated with "Highest Score v2" algorithm for improved grid detection
 */
class GridDetector {
  constructor() {
    this.tagsToIgnore = [];
    // PERFORMANCE TIER 1: Initialize a cache for element signatures.
    // A WeakMap is used so it doesn't prevent garbage collection of removed DOM elements.
    this.signatureCache = new WeakMap();
  }
  /**
   * Set tags to ignore during detection
   * @param {Array<string>} tags - Tag names to ignore
   */
  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags || [];
  }

  /**
   * Find all grid containers in the document
   * @returns {Array<HTMLElement>} Found grid containers
   */
  findAllGridContainers() {
    const foundGrids = new Set();
    let allElements;

    // PERFORMANCE TIER 1: Targeted Querying.
    // Instead of querying every element with "body *", we select only elements
    // that are at least the 3rd child of their parent. This is a strong heuristic
    // for finding items in a list and dramatically reduces the number of elements
    // to process from tens of thousands to a few hundred or thousand on complex pages.
    allElements = Array.from(
      document.querySelectorAll("body *:nth-child(n+3)")
    );

    // Combine hardcoded and custom tags to ignore
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map(tag => tag.toUpperCase())
    ]);

    for (const element of allElements) {
      // Skip invisible elements
      if (element.offsetWidth === 0 || element.offsetHeight === 0) continue;
      // Skip ignored tags
      if (allTagsToIgnore.has(element.tagName)) {
        continue;
      }

      // Skip if already inside a found grid
      let isProcessed = false;
      for (const grid of foundGrids) {
        if (grid.contains(element)) {
          isProcessed = true;
          break;
        }
      }
      if (isProcessed) continue;

      // Try to find grid container starting from this element
      const gridContainer = this.findGridContainer(element);

      if (gridContainer && !foundGrids.has(gridContainer) && this.isGridValid(gridContainer)) {
        // Additional check for ignored tags on the grid container itself
        if (allTagsToIgnore.has(gridContainer.tagName)) {
          continue;
        }
        foundGrids.add(gridContainer);
      }
    }
    
    const gridsArray = Array.from(foundGrids);
    
    return gridsArray;
  }

  /**
   * Find grid container starting from an element
   * @param {HTMLElement} startElement - Starting element
   * @returns {HTMLElement|null} Grid container or null
   */
  findGridContainer(startElement) {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement ? cardElement.parentElement : null;
  }

  /**
   * FINALIZED: Finds the ancestor with the highest score, based on a
   * hybrid of cluster strength and containment properties.
   * @param {HTMLElement} anchorElement - Starting element
   * @returns {HTMLElement|null} Card element or null
   */
  findCardAncestor(anchorElement) {
    let currentNode = anchorElement;
    let bestCandidate = null;
    let highestScore = 0;

    const maxDepth = GRID_VALIDATION.MAX_CARD_DEPTH || 15;
    const viewportWidth = document.documentElement.clientWidth;
    const MIN_SIMILAR_ITEMS = GRID_VALIDATION.MIN_SIMILAR_ITEMS || 3;

    for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
      currentNode = currentNode.parentElement;
      
      // Stop at body or html
      if (currentNode.tagName === 'BODY' || currentNode.tagName === 'HTML') break;

      // --- Gatekeeper 1: Locality Rule ---
      // Skip elements that are too wide (likely containers, not cards)
      const elementWidth = currentNode.getBoundingClientRect().width;
      const widthThreshold = GRID_VALIDATION.VIEWPORT_WIDTH_THRESHOLD || 0.9;
      if (elementWidth / viewportWidth > widthThreshold) continue;

      // --- Gatekeeper 2: Cluster Rule ---
      const parent = currentNode.parentElement;
      if (!parent) continue;

      // Check if this element is part of a repeating pattern
      const siblings = Array.from(parent.children);
      const ourSignature = this.generateDeepSignature(currentNode);
      const matchCount = siblings.filter(s => this.generateDeepSignature(s) === ourSignature).length;

      // Must have a minimum number of similar items to even be considered for scoring
      if (matchCount < MIN_SIMILAR_ITEMS) continue;

      // --- If gates are passed, calculate a score ---

      // Score Component A: Cluster Strength (rewards more matches, capped for stability)
      const CLUSTER_SCORE_CAP = GRID_VALIDATION.CLUSTER_SCORE_CAP || 10;
      const clusterStrengthScore = Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      // Score Component B: Containment Score (rewards complex containers over simple ones)
      const children = Array.from(currentNode.children);
      let containmentScore = 0.5; // Default score for elements with no children
      if (children.length > 0) {
        const simpleChildrenCount = children.filter(c => SIMPLE_CONTENT_TAGS.has(c.tagName)).length;
        const simplicityRatio = simpleChildrenCount / children.length;
        containmentScore = 1 - simplicityRatio; // High score for low simplicity
      }

      // Final Weighted Score
      const finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;

      if (finalScore > highestScore) {
        highestScore = finalScore;
        bestCandidate = currentNode;
      }
    }

    return bestCandidate;
  }

  /**
   * Generate a signature for an element based on its structure
   * @param {HTMLElement} el - Element to analyze
   * @returns {string} Signature string
   */
  generateDeepSignature(el) {
    if (!el) return '';
    
    // PERFORMANCE TIER 1: Check cache before computing.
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
    const structure = sortedKeys.map(key => `${key}:${counts[key]}`).join(',');
    
    signatureParts.push(structure);
    const finalSignature = signatureParts.join('|');
    
    // PERFORMANCE TIER 1: Store the newly computed signature in the cache.
    this.signatureCache.set(el, finalSignature);
    
    return finalSignature;
  }

  /**
   * Check if a grid container is valid
   * @param {HTMLElement} gridElement - Grid element to validate
   * @returns {boolean} Whether grid is valid
   */
  isGridValid(gridElement) {
    if (!gridElement || gridElement.children.length < GRID_VALIDATION.MIN_CHILDREN) {
      return false;
    }

    // Check if grid container is an ignored tag
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map(tag => tag.toUpperCase())
    ]);
    
    if (allTagsToIgnore.has(gridElement.tagName)) {
      return false;
    }

    // Check if children have meaningful text content
    const childrenWithText = Array.from(gridElement.children).filter(child => {
      const text = child.innerText;
      return text && text.trim().length > GRID_VALIDATION.MIN_TEXT_LENGTH;
    });

    const isValid = childrenWithText.length >= GRID_VALIDATION.MIN_CHILDREN;

    return isValid;
  }

  /**
   * Get valid children of a grid element
   * @param {HTMLElement} gridElement - Grid element
   * @returns {Array<HTMLElement>} Valid child elements
   */
  getValidGridChildren(gridElement) {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }

    const children = Array.from(gridElement.children);
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map(tag => tag.toUpperCase())
    ]);
    return children.filter(child => {
      if (allTagsToIgnore.has(child.tagName)) {
        return false;
      }
      if (child.offsetParent === null) {
        return false;
      }
      return true;
    });
  }
}