// src/content/detection/GridDetector.ts

import { HARDCODED_TAGS_TO_IGNORE, SIMPLE_CONTENT_TAGS } from '../../shared/constants';

// Type definition for the signature generation logic.
type SignatureCounts = { [key: string]: number };

export class GridDetector {
  private tagsToIgnore: string[];
  private signatureCache: Map<Element, string>;
  private ancestorCache: Map<Element, HTMLElement | null>;

  constructor() {
    this.tagsToIgnore = [];
    this.signatureCache = new Map();
    this.ancestorCache = new Map();
  }

  /**
   * Sets the site-specific CSS selectors to ignore during detection.
   * @param tags - An array of CSS selectors.
   */
  public setTagsToIgnore(tags: string[]): void {
    this.tagsToIgnore = tags || [];
  }

  /**
   * Scans the entire document body to find all parent elements that contain grid-like content.
   * @returns An array of the container HTMLElements.
   */
  public findAllGridContainers(): HTMLElement[] {
    this.signatureCache.clear();
    this.ancestorCache.clear();

    const foundGrids = new Set<HTMLElement>();
    const allElements = Array.from(document.querySelectorAll("body *"));

    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];
    
    for (const element of allElements) {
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

      const gridContainer = this.findGridContainer(element);
      if (
        gridContainer &&
        !foundGrids.has(gridContainer) &&
        this.isGridValid(gridContainer) &&
        !this.matchesAnySelector(gridContainer, allSelectorsToIgnore)
      ) {
        foundGrids.add(gridContainer);
      }
    }

    return Array.from(foundGrids);
  }

  private findGridContainer(startElement: Element): HTMLElement | null {
    const cardElement = this.findCardAncestor(startElement);
    // A grid container is the direct parent of a repeating "card" element.
    return cardElement ? cardElement.parentElement : null;
  }

  /**
   * Traverses up the DOM tree to find the most likely "card" ancestor of a given element.
   * A "card" is a self-contained, repeating unit of content (like a Tweet or a video thumbnail block).
   */
  private findCardAncestor(anchorElement: Element): HTMLElement | null {
    if (this.ancestorCache.has(anchorElement)) {
      return this.ancestorCache.get(anchorElement) || null;
    }

    let currentNode: HTMLElement | null = anchorElement as HTMLElement;
    let bestCandidate: HTMLElement | null = null;
    let highestScore = 0;

    const MAX_DEPTH = 15;
    const MIN_SIMILAR_ITEMS = 3;
    const viewportWidth = document.documentElement.clientWidth;

    for (let i = 0; i < MAX_DEPTH && currentNode && currentNode.parentElement; i++) {
      currentNode = currentNode.parentElement;
      if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML") break;
      
      // Optimization: ignore full-width containers.
      if (currentNode.getBoundingClientRect().width / viewportWidth > 0.9) continue;
      
      const parent = currentNode.parentElement;
      if (!parent) continue;

      // --- Scoring Logic ---
      const siblings = Array.from(parent.children);
      const ourSignature = this.generateDeepSignature(currentNode);
      const matchCount = siblings.filter(s => this.generateDeepSignature(s) === ourSignature).length;

      if (matchCount < MIN_SIMILAR_ITEMS) continue;
      
      const CLUSTER_SCORE_CAP = 10;
      const clusterStrengthScore = Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      const children = Array.from(currentNode.children);
      let containmentScore = 0.5; // Default score
      if (children.length > 0) {
        const simpleChildrenCount = children.filter(c => SIMPLE_CONTENT_TAGS.has(c.tagName)).length;
        const simplicityRatio = simpleChildrenCount / children.length;
        containmentScore = 1 - simplicityRatio;
      }

      const finalScore = (clusterStrengthScore * 0.7) + (containmentScore * 0.3); // Weight cluster score more heavily

      if (finalScore > highestScore) {
        highestScore = finalScore;
        bestCandidate = currentNode;
      }
    }

    this.ancestorCache.set(anchorElement, bestCandidate);
    return bestCandidate;
  }

  /**
   * Generates a structural "fingerprint" of an element and its children up to a certain depth.
   * This is used to quickly check if two elements are structurally similar.
   */
  private generateDeepSignature(el: Element): string {
    if (this.signatureCache.has(el)) {
      return this.signatureCache.get(el)!;
    }

    const signatureParts = [el.tagName];
    const MAX_DEPTH = 3;

    const traverse = (node: Element, depth: number, counts: SignatureCounts) => {
      if (depth > MAX_DEPTH) return;
      for (const child of node.children) {
        const key = `d${depth}_${child.tagName}`;
        counts[key] = (counts[key] || 0) + 1;
        traverse(child, depth + 1, counts);
      }
    };

    const counts: SignatureCounts = {};
    traverse(el, 1, counts);
    
    const sortedKeys = Object.keys(counts).sort();
    const structure = sortedKeys.map(key => `${key}:${counts[key]}`).join(",");

    signatureParts.push(structure);
    const result = signatureParts.join("|");

    this.signatureCache.set(el, result);
    return result;
  }

  private isGridValid(gridElement: HTMLElement): boolean {
    if (gridElement.children.length < 2) return false;

    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => (child as HTMLElement).innerText && (child as HTMLElement).innerText.trim().length > 10,
    );
    
    const MIN_VALID_CHILDREN = 2;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }
  
  public getValidGridChildren(gridElement: HTMLElement): HTMLElement[] {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }
    
    const children = Array.from(gridElement.children);
    const validChildren: HTMLElement[] = [];

    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore,
    ];

    for (const child of children) {
      // Filter out children that match ignore selectors or are non-HTMLElements.
      if (!(child instanceof HTMLElement) || this.matchesAnySelector(child, allSelectorsToIgnore)) {
        continue;
      }
      validChildren.push(child);
    }
    return validChildren;
  }
  

  /**
   * Checks if an element matches any of the provided tag names or CSS selectors.
   */
  private matchesAnySelector(element: Element, selectors: (string | Set<string>)[]): boolean {
    for (const selector of selectors) {
      try {
        if (selector instanceof Set) {
          if (selector.has(element.tagName)) return true;
        } else if (typeof selector === 'string') {
          if (element.matches(selector)) return true;
        }
      } catch (e) {
        // Ignore invalid selectors
      }
    }
    return false;
  }
}