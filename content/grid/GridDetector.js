/**
 * Pure grid detection logic - no state management
 * Updated with "Highest Score v2" algorithm and enhanced dynamic programming
 */
class GridDetector {
  constructor() {
    this.tagsToIgnore = [];
  }

  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags || [];
  }


  findAllGridContainers() {
    const foundGrids = new Set();
    const allElements = Array.from(document.querySelectorAll("body *"));

    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map((tag) => tag.toUpperCase()),
    ]);

    for (const element of allElements) {
      // Skip invisible or already processed elements
      if (element.offsetWidth === 0 || element.offsetHeight === 0) continue;
      if (allTagsToIgnore.has(element.tagName)) {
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
        if (allTagsToIgnore.has(gridContainer.tagName)) {
          continue;
        }
        foundGrids.add(gridContainer);
      }
    }

    const gridsArray = Array.from(foundGrids);
    return gridsArray;
  }

  findGridContainer(startElement) {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement
      ? cardElement.parentElement
      : null;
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

      // Ignore elements that are nearly the width of the viewport
      const elementWidth = currentNode.getBoundingClientRect().width;
      if (elementWidth / viewportWidth > 0.9) continue;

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
      const CLUSTER_SCORE_CAP = 10;
      const clusterStrengthScore =
        Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      // 2. Containment Score: Does this element look like a container?
      // (A good container has complex children, not just simple text tags)
      const children = Array.from(currentNode.children);
      let containmentScore = 0.5; // Default score
      if (children.length > 0) {
        const simpleChildrenCount = children.filter((c) =>
          SIMPLE_CONTENT_TAGS.has(c.tagName),
        ).length;
        const simplicityRatio = simpleChildrenCount / children.length;
        containmentScore = 1 - simplicityRatio; // Higher score for less simple children
      }

      // Combine scores (cluster strength is more important)
      const finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;

      if (finalScore > highestScore) {
        highestScore = finalScore;
        bestCandidate = currentNode;
      }
    }
    return bestCandidate;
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

  isGridValid(gridElement) {
    if (!gridElement || gridElement.children.length < 2) return false;

    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map((tag) => tag.toUpperCase()),
    ]);
    if (allTagsToIgnore.has(gridElement.tagName)) {
      return false;
    }

    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => child.innerText && child.innerText.trim().length > 10,
    );
    const MIN_VALID_CHILDREN = 2;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }

  getValidGridChildren(gridElement) {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }
    const children = Array.from(gridElement.children);
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map((tag) => tag.toUpperCase()),
    ]);

    const validChildren = [];
    
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      
      if (allTagsToIgnore.has(child.tagName)) {
        continue;
      }
      
      if (child.offsetParent === null) {
        continue;
      }
      
      validChildren.push(child);
    }
    
    return validChildren;
  }
}
