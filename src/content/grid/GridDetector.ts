import { HARDCODED_TAGS_TO_IGNORE, SIMPLE_CONTENT_TAGS, GRID_VALIDATION } from '../../shared/constants';

export class GridDetector {
  private tagsToIgnore: string[] = [];
  private signatureCache: Map<Element, string> = new Map();
  private ancestorCache: Map<Element, Element | null> = new Map();

  setTagsToIgnore(tags: string[]): void {
    this.tagsToIgnore = tags || [];
  }

  findAllGridContainers(): HTMLElement[] {
    // Clear caches at the start of each run to ensure data is not stale
    this.signatureCache.clear();
    this.ancestorCache.clear();

    const foundGrids = new Set<HTMLElement>();
    const allElements = Array.from(document.querySelectorAll("body *")) as HTMLElement[];

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...Array.from(HARDCODED_TAGS_TO_IGNORE),
      ...this.tagsToIgnore
    ];

    for (const element of allElements) {
      // Check if element matches any CSS selector to ignore
      if (this.matchesAnySelector(element, allSelectorsToIgnore)) {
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

      // Find, validate, and add the grid
      const gridContainer = this.findGridContainer(element);
      if (
        gridContainer &&
        !foundGrids.has(gridContainer) &&
        this.isGridValid(gridContainer)
      ) {
        // Check if grid container matches any CSS selector to ignore
        if (this.matchesAnySelector(gridContainer, allSelectorsToIgnore)) {
          continue;
        }

        foundGrids.add(gridContainer);
      }
    }

    const gridsArray = Array.from(foundGrids);
    return gridsArray;
  }

  private findGridContainer(startElement: HTMLElement): HTMLElement | null {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement
      ? cardElement.parentElement as HTMLElement
      : null;
  }

  private findCardAncestor(anchorElement: Element): Element | null {
    if (this.ancestorCache.has(anchorElement)) {
      return this.ancestorCache.get(anchorElement)!;
    }

    let currentNode: Element | null = anchorElement;
    let bestCandidate: Element | null = null;
    let highestScore = 0;

    const maxDepth = GRID_VALIDATION.MAX_CARD_DEPTH;
    const viewportWidth = document.documentElement.clientWidth;
    const MIN_SIMILAR_ITEMS = GRID_VALIDATION.MIN_SIMILAR_ITEMS;

    for (
      let i = 0;
      i < maxDepth && currentNode && currentNode.parentElement;
      i++
    ) {
      currentNode = currentNode.parentElement;
      if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML") break;
      
      const elementWidth = currentNode.getBoundingClientRect().width;
      if (elementWidth / viewportWidth > GRID_VALIDATION.VIEWPORT_WIDTH_THRESHOLD) continue;
      
      const parent = currentNode.parentElement;
      if (!parent) continue;

      // --- Scoring Logic ---

      // 1. Cluster Score: How many siblings have the same structure?
      const siblings = Array.from(parent.children);
      const ourSignature = this.generateDeepSignature(currentNode);
      const matchCount = siblings.filter(
        (s) => this.generateDeepSignature(s) === ourSignature,
      ).length;

      if (matchCount < MIN_SIMILAR_ITEMS) continue;
      
      const CLUSTER_SCORE_CAP = GRID_VALIDATION.CLUSTER_SCORE_CAP;
      const clusterStrengthScore =
        Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      // 2. Containment Score: Does this element look like a container?
      const children = Array.from(currentNode.children);
      let containmentScore = 0.5; // Default score
      if (children.length > 0) {
        const simpleChildrenCount = children.filter((c) =>
          SIMPLE_CONTENT_TAGS.has(c.tagName),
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

  private generateDeepSignature(el: Element): string {
    if (!el) return "";
    if (this.signatureCache.has(el)) {
      return this.signatureCache.get(el)!;
    }

    const signatureParts = [el.tagName];
    const maxDepth = 3;

    interface DepthCounts {
      [key: string]: number;
    }

    function traverse(node: Element, depth: number, counts: DepthCounts): void {
      if (depth > maxDepth) return;
      for (const child of Array.from(node.children)) {
        const key = `d${depth}_${child.tagName}`;
        counts[key] = (counts[key] || 0) + 1;
        traverse(child, depth + 1, counts);
      }
    }

    const counts: DepthCounts = {};
    traverse(el, 1, counts);
    const sortedKeys = Object.keys(counts).sort();
    const structure = sortedKeys.map((key) => `${key}:${counts[key]}`).join(",");

    signatureParts.push(structure);
    const result = signatureParts.join("|");

    this.signatureCache.set(el, result);
    return result;
  }

  isGridValid(gridElement: HTMLElement): boolean {
    if (!gridElement || gridElement.children.length < GRID_VALIDATION.MIN_CHILDREN) return false;

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...Array.from(HARDCODED_TAGS_TO_IGNORE),
      ...this.tagsToIgnore
    ];

    // Check if grid element matches any CSS selector to ignore
    if (this.matchesAnySelector(gridElement, allSelectorsToIgnore)) {
      return false;
    }

    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => {
        const element = child as HTMLElement;
        return element.innerText && element.innerText.trim().length > GRID_VALIDATION.MIN_TEXT_LENGTH;
      }
    );
    
    const MIN_VALID_CHILDREN = GRID_VALIDATION.MIN_CHILDREN;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }

  getValidGridChildren(gridElement: HTMLElement): HTMLElement[] {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }
    const children = Array.from(gridElement.children) as HTMLElement[];

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...Array.from(HARDCODED_TAGS_TO_IGNORE),
      ...this.tagsToIgnore
    ];

    const validChildren: HTMLElement[] = [];

    for (let i = 0; i < children.length; i++) {
      const child = children[i];

      // Check if child matches any CSS selector to ignore
      if (this.matchesAnySelector(child, allSelectorsToIgnore)) {
        continue;
      }

      // Find and store the largest image URL for this child
      const imageSrc = this.findImageInElement(child);
      (child as any).image = imageSrc;

      validChildren.push(child);
    }

    return validChildren;
  }

  /**
   * Check if an element matches any of the provided CSS selectors
   */
  private matchesAnySelector(element: Element, selectors: string[]): boolean {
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

  
  /**
   * Given a parent DOM element, finds the URL of the largest visible image contained within it.
   *
   * @private
   * @param {HTMLElement | null} parentElement The DOM element to search within.
   * @returns {string | null} The URL of the largest qualifying image, or null if none are found.
   */
  private findImageInElement(parentElement: HTMLElement | null): string | null {
    // 1. Validate the input parameter
    if (!parentElement) {
      return null;
    }

    // 2. Define the minimum size threshold based on the viewport
    const minWidth: number = window.innerWidth * 0.10;
    const minHeight: number = window.innerHeight * 0.10;

    // 3. Initialize a variable with an inline type to track the largest image
    let image: { url: string | null; area: number } = {
      url: null,
      area: 0,
    };

    // 4. Get all descendant elements to check.
    const allElements: Element[] = Array.from(parentElement.querySelectorAll('*'));
    const elementsToCheck: Element[] = [parentElement, ...allElements];

    // 5. Iterate over all elements to find images
    elementsToCheck.forEach((element: Element) => {
      if (!(element instanceof HTMLElement)) {
        return; // Skip non-HTML elements
      }

      let imageUrl: string | null = null;

      // Case A: The element is an <img> tag
      if (element.tagName === 'IMG') {
        const imgElement = element as HTMLImageElement;
        if (imgElement.src) {
          imageUrl = imgElement.src;
        }
      }
      // Case B: The element has a CSS background-image
      else {
        const style: CSSStyleDeclaration = window.getComputedStyle(element);
        const bgImage: string = style.backgroundImage;

        if (bgImage && bgImage !== 'none' && bgImage.includes('url')) {
          const urlMatch: RegExpMatchArray | null = bgImage.match(/url\(['"]?([^'"]+)['"]?\)/);
          if (urlMatch && urlMatch[1]) {
            imageUrl = urlMatch[1];
          }
        }
      }

      // If an image URL was found, check its validity
      if (imageUrl) {
        const rect: DOMRect = element.getBoundingClientRect();

        // Check for visibility and minimum size
        if (element.offsetParent !== null && rect.width >= minWidth && rect.height >= minHeight) {
          const area: number = rect.width * rect.height;

          // If this image is larger than the current largest, update the record
          if (area > image.area) {
            image = {
              url: imageUrl,
              area: area,
            };
          }
        }
      }
    });

    // 6. Return the URL of the largest image found
    return image.url;
  }
}