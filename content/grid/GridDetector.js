/* global HARDCODED_TAGS_TO_IGNORE, SIMPLE_CONTENT_TAGS */
/**
 * Detects and validates grid layouts in the DOM
 * Uses scoring algorithm to identify repetitive grid patterns
 * @class
 */
// eslint-disable-next-line no-unused-vars
class GridDetector {
  /**
   * Create a GridDetector instance
   */
  constructor() {
    /**
     * CSS selectors to ignore during grid detection
     * @type {string[]}
     */
    this.tagsToIgnore = [];

    /**
     * Cache for element signatures to improve performance
     * @type {Map<HTMLElement, string>}
     */
    this.signatureCache = new Map();

    /**
     * Cache for ancestor lookups
     * @type {Map<HTMLElement, HTMLElement|null>}
     */
    this.ancestorCache = new Map();

    /**
     * Cache for computed styles to avoid reflows
     * @type {Map<HTMLElement, CSSStyleDeclaration>}
     */
    this.styleCache = new Map();

    /**
     * Cache for selector matching results
     * @type {Map<string, boolean>}
     */
    this.selectorMatchCache = new Map();
  }

  /**
   * Set tags/selectors to ignore during grid detection
   * @param {string[]} tags - Array of CSS selectors to ignore
   */
  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags || [];
  }

  /**
   * Find all valid grid containers in the document
   * Uses caching and scoring algorithm to identify grids
   * @returns {HTMLElement[]} Array of grid container elements
   */
  findAllGridContainers() {
    // Clear caches at the start of each run to ensure data is not stale
    this.signatureCache.clear();
    this.ancestorCache.clear();
    this.styleCache.clear();
    this.selectorMatchCache.clear();

    const foundGrids = new Set();

    // Use more specific selectors to reduce candidate elements
    // Target common grid container patterns instead of all elements
    const candidateSelectors = [
      'div[class*="grid"]',
      'div[class*="list"]',
      'div[class*="feed"]',
      'div[class*="card"]',
      'div[class*="item"]',
      'ul',
      'ol',
      'section',
      'main > div',
      'article',
    ];

    const allElements = [];
    for (const selector of candidateSelectors) {
      try {
        const elements = document.querySelectorAll(selector);
        allElements.push(...Array.from(elements));
      } catch (e) {
        // Skip invalid selectors
        continue;
      }
    }

    // Remove duplicates
    const uniqueElements = [...new Set(allElements)];

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [...HARDCODED_TAGS_TO_IGNORE, ...this.tagsToIgnore];

    for (const element of uniqueElements) {
      // Early exit: Check if element matches any CSS selector to ignore
      if (this.matchesAnySelectorCached(element, allSelectorsToIgnore)) {
        continue;
      }

      // Early exit: Check if element is already inside a found grid
      let isProcessed = false;
      for (const grid of foundGrids) {
        if (grid.contains(element)) {
          isProcessed = true;
          break;
        }
      }
      if (isProcessed) continue;

      // Find, validate, and add the grid
      const gridContainer = this.findGridContainer(element);
      if (!gridContainer || foundGrids.has(gridContainer)) {
        continue;
      }

      // Early exit: Quick validation before expensive checks
      if (!this.isGridValidQuick(gridContainer)) {
        continue;
      }

      // Full validation
      if (this.isGridValid(gridContainer)) {
        // Check if grid container matches any CSS selector to ignore
        if (this.matchesAnySelectorCached(gridContainer, allSelectorsToIgnore)) {
          continue;
        }

        foundGrids.add(gridContainer);
      }
    }

    const gridsArray = Array.from(foundGrids);
    return gridsArray;
  }

  /**
   * Find the grid container for a given element
   * @param {HTMLElement} startElement - Starting element
   * @returns {HTMLElement|null} Grid container or null if not found
   */
  findGridContainer(startElement) {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement ? cardElement.parentElement : null;
  }

  /**
   * Find the best card ancestor for an element using scoring algorithm
   * Traverses up the DOM tree and scores each potential card element
   * @param {HTMLElement} anchorElement - Starting anchor element
   * @returns {HTMLElement|null} Best card ancestor or null if none found
   */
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

    for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
      currentNode = currentNode.parentElement;
      if (currentNode.tagName === 'BODY' || currentNode.tagName === 'HTML') break;

      // Cache bounding rect to avoid multiple reflows
      let elementWidth;
      if (this.styleCache.has(currentNode)) {
        elementWidth = this.styleCache.get(currentNode).width;
      } else {
        const rect = currentNode.getBoundingClientRect();
        elementWidth = rect.width;
        this.styleCache.set(currentNode, { width: elementWidth });
      }

      if (elementWidth / viewportWidth > 0.9) continue;
      const parent = currentNode.parentElement;
      if (!parent) continue;

      // --- Scoring Logic ---

      // 1. Cluster Score: How many siblings have the same structure?
      const siblings = Array.from(parent.children);
      const ourSignature = this.generateDeepSignature(currentNode);
      const matchCount = siblings.filter(
        (s) => this.generateDeepSignature(s) === ourSignature
      ).length;

      if (matchCount < MIN_SIMILAR_ITEMS) continue;
      const CLUSTER_SCORE_CAP = 10;
      const clusterStrengthScore = Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      // 2. Containment Score: Does this element look like a container?
      const children = Array.from(currentNode.children);
      let containmentScore = 0.5; // Default score
      if (children.length > 0) {
        const simpleChildrenCount = children.filter((c) =>
          SIMPLE_CONTENT_TAGS.has(c.tagName)
        ).length;
        const simplicityRatio = simpleChildrenCount / children.length;
        containmentScore = 1 - simplicityRatio;
      }

      // Combine scores (cluster strength is more important)
      const finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;

      if (finalScore > highestScore) {
        highestScore = finalScore;
        bestCandidate = currentNode;
      }
    }

    this.ancestorCache.set(anchorElement, bestCandidate);
    return bestCandidate;
  }

  /**
   * Generate a structural signature for an element
   * Creates a signature based on tag name and child structure (up to 3 levels deep)
   * Used to identify similar elements for grid detection
   * @param {HTMLElement} el - Element to generate signature for
   * @returns {string} Structural signature string
   */
  generateDeepSignature(el) {
    if (!el) return '';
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
    const structure = sortedKeys.map((key) => `${key}:${counts[key]}`).join(',');

    signatureParts.push(structure);
    const result = signatureParts.join('|');

    this.signatureCache.set(el, result);
    return result;
  }

  /**
   * Quick validation check for grid elements (early exit optimization)
   * @param {HTMLElement} gridElement - Grid element to validate
   * @returns {boolean} True if grid might be valid (fast check)
   */
  isGridValidQuick(gridElement) {
    // Fast checks that don't require iteration
    if (!gridElement || gridElement.children.length < 2) {
      return false;
    }

    // Check if element is visible (quick DOM property check)
    if (gridElement.offsetParent === null && gridElement.tagName !== 'BODY') {
      return false;
    }

    return true;
  }

  /**
   * Validate if a grid element meets minimum requirements
   * Checks for minimum children count and valid structure
   * @param {HTMLElement} gridElement - Grid element to validate
   * @returns {boolean} True if grid is valid
   */
  isGridValid(gridElement) {
    if (!gridElement || gridElement.children.length < 2) return false;

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [...HARDCODED_TAGS_TO_IGNORE, ...this.tagsToIgnore];

    // Check if grid element matches any CSS selector to ignore
    if (this.matchesAnySelector(gridElement, allSelectorsToIgnore)) {
      return false;
    }

    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => child.innerText && child.innerText.trim().length > 10
    );
    const MIN_VALID_CHILDREN = 2;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }

  /**
   * Get valid children from a grid element
   * Filters out ignored elements and extracts child data
   * @param {HTMLElement} gridElement - Grid element to extract children from
   * @returns {Array<{id: string, element: HTMLElement, text: string}>} Array of valid grid children
   */
  getValidGridChildren(gridElement) {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }
    const children = Array.from(gridElement.children);

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [...HARDCODED_TAGS_TO_IGNORE, ...this.tagsToIgnore];

    const validChildren = [];

    for (let i = 0; i < children.length; i++) {
      const child = children[i];

      // Check if child matches any CSS selector to ignore
      if (this.matchesAnySelector(child, allSelectorsToIgnore)) {
        continue;
      }

      /* 
      if (child.offsetParent === null) {
        continue;
      }
      */

      validChildren.push(child);
    }

    return validChildren;
  }

  /**
   * Check if an element matches any of the provided CSS selectors
   * @param {Element} element - The element to check
   * @param {Array} selectors - Array of CSS selectors to test against
   * @returns {boolean} - True if element matches any selector
   */
  /**
   * Check if element matches any of the given CSS selectors (with caching)
   * @param {HTMLElement} element - Element to check
   * @param {string[]|Set<string>} selectors - Array or Set of CSS selectors
   * @returns {boolean} True if element matches any selector
   */
  matchesAnySelectorCached(element, selectors) {
    if (!element || !selectors || selectors.length === 0) {
      return false;
    }

    // Create cache key from element and selectors
    const cacheKey = `${element.tagName}_${element.className}_${Array.from(selectors).join(',')}`;

    if (this.selectorMatchCache.has(cacheKey)) {
      return this.selectorMatchCache.get(cacheKey);
    }

    const result = this.matchesAnySelector(element, selectors);
    this.selectorMatchCache.set(cacheKey, result);
    return result;
  }

  /**
   * Check if element matches any of the given CSS selectors
   * @param {HTMLElement} element - Element to check
   * @param {string[]|Set<string>} selectors - Array or Set of CSS selectors
   * @returns {boolean} True if element matches any selector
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
        console.warn(`Invalid CSS selector: ${selector}`, e);
      }
    }

    return false;
  }
}
