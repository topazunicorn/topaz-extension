
/**
 * Pure grid detection logic - no state management
 * Updated with "Highest Score v2" algorithm and enhanced dynamic programming
 */
class GridDetector {
  constructor() {
    this.tagsToIgnore = [];
    // DP Cache 1: For element structural signatures.
    this.signatureCache = new WeakMap();
    // DP ENHANCEMENT: DP Cache 2: For ancestor scores.
    this.scoreCache = new WeakMap();
  }

  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags || [];
  }


  findAllGridContainers() {
    console.time("🧠 Grid Detection");
    const foundGrids = new Set();
    let allElements;

    allElements = Array.from(
      document.querySelectorAll("body *:nth-child(n+3)"),
    );

    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map((tag) => tag.toUpperCase()),
    ]);

    for (const element of allElements) {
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
    console.timeEnd("🧠 Grid Detection");
    console.log(`🧠 Found ${gridsArray.length} grids`);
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

    const maxDepth = GRID_VALIDATION.MAX_CARD_DEPTH || 15;
    const viewportWidth = document.documentElement.clientWidth;
    const MIN_SIMILAR_ITEMS = GRID_VALIDATION.MIN_SIMILAR_ITEMS || 3;

    for (
      let i = 0;
      i < maxDepth && currentNode && currentNode.parentElement;
      i++
    ) {
      currentNode = currentNode.parentElement;

      if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML")
        break;

      let finalScore = -1; // Use -1 to indicate not yet calculated

      // DP ENHANCEMENT: Check the score cache first.
      if (this.scoreCache.has(currentNode)) {
        finalScore = this.scoreCache.get(currentNode);
      } else {
        // --- Gatekeeper 1: Locality Rule ---
        const elementWidth = currentNode.getBoundingClientRect().width;
        const widthThreshold = GRID_VALIDATION.VIEWPORT_WIDTH_THRESHOLD || 0.9;
        if (elementWidth / viewportWidth > widthThreshold) {
          // Store a score of 0 to prevent re-checking this invalid node.
          this.scoreCache.set(currentNode, 0);
          continue;
        }

        // --- Gatekeeper 2: Cluster Rule ---
        const parent = currentNode.parentElement;
        if (!parent) continue;

        const siblings = Array.from(parent.children);
        const ourSignature = this.generateDeepSignature(currentNode);
        const matchCount = siblings.filter(
          (s) => this.generateDeepSignature(s) === ourSignature,
        ).length;

        if (matchCount < MIN_SIMILAR_ITEMS) {
          // Store a score of 0 to prevent re-checking this invalid node.
          this.scoreCache.set(currentNode, 0);
          continue;
        }

        // --- If gates are passed, calculate a score ---
        const CLUSTER_SCORE_CAP = GRID_VALIDATION.CLUSTER_SCORE_CAP || 10;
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

        // Calculate the final score
        finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;

        // DP ENHANCEMENT: Store the newly computed score in the cache.
        this.scoreCache.set(currentNode, finalScore);
      }

      if (finalScore > highestScore) {
        highestScore = finalScore;
        bestCandidate = currentNode;
      }
    }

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
    const structure = sortedKeys
      .map((key) => `${key}:${counts[key]}`)
      .join(",");
    signatureParts.push(structure);

    const finalSignature = signatureParts.join("|");
    this.signatureCache.set(el, finalSignature);
    return finalSignature;
  }

  isGridValid(gridElement) {
    if (
      !gridElement ||
      gridElement.children.length < GRID_VALIDATION.MIN_CHILDREN
    ) {
      return false;
    }
    const allTagsToIgnore = new Set([
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore.map((tag) => tag.toUpperCase()),
    ]);
    if (allTagsToIgnore.has(gridElement.tagName)) {
      return false;
    }

    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => {
        const text = child.innerText;
        return text && text.trim().length > GRID_VALIDATION.MIN_TEXT_LENGTH;
      },
    );
    return childrenWithText.length >= GRID_VALIDATION.MIN_CHILDREN;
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
      
      // Debug: Check specifically for ytd-continuation-item-renderer
      if (child.tagName === 'YTD-CONTINUATION-ITEM-RENDERER') {
        console.log('🎯 GridDetector: Found ytd-continuation-item-renderer element');
        console.log('📋 GridDetector: child.tagName:', child.tagName);
        console.log('🚫 GridDetector: allTagsToIgnore.has(child.tagName):', allTagsToIgnore.has(child.tagName));
        console.log('📍 GridDetector: child.offsetParent:', child.offsetParent);
        console.log('👁️ GridDetector: child.offsetParent === null:', child.offsetParent === null);
      }
      
      if (allTagsToIgnore.has(child.tagName)) {
        if (child.tagName === 'YTD-CONTINUATION-ITEM-RENDERER') {
          console.log('❌ GridDetector: ytd-continuation-item-renderer filtered out by tagsToIgnore');
        }
        continue;
      }
      
      if (child.offsetParent === null) {
        if (child.tagName === 'YTD-CONTINUATION-ITEM-RENDERER') {
          console.log('❌ GridDetector: ytd-continuation-item-renderer filtered out by offsetParent check');
        }
        continue;
      }
      
      if (child.tagName === 'YTD-CONTINUATION-ITEM-RENDERER') {
        console.log('✅ GridDetector: ytd-continuation-item-renderer passed all checks. HELLO');
        console.log('🔍 GridDetector: HARDCODED_TAGS_TO_IGNORE:', Array.from(HARDCODED_TAGS_TO_IGNORE));
        console.log('🔍 GridDetector: this.tagsToIgnore:', this.tagsToIgnore);
        console.log('🔍 GridDetector: allTagsToIgnore (combined):', Array.from(allTagsToIgnore));
      }
      
      validChildren.push(child);
    }
    
    return validChildren;
  }
}
