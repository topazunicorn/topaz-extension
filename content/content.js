function loadCSS() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = chrome.runtime.getURL('content/content.css');
  document.head.appendChild(link);
}

const SIMPLE_CONTENT_TAGS = new Set(['P', 'SPAN', 'A', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'EM', 'STRONG', 'I', 'B', 'U', 'SUB', 'SUP', 'CODE', 'IMG']);

loadCSS();
let loadingOverlay = null;
let contentObserver = null;

class GridTracker {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
  }

  findAllGridContainers() {
    console.time("GridScanDuration");
    
    const foundGrids = new Set();
    const allElements = Array.from(document.querySelectorAll('body *'));

    for (const element of allElements) {
      if (element.offsetWidth === 0 || element.offsetHeight === 0) continue;
      
      let isProcessed = false;
      for (const grid of foundGrids) {
        if (grid.contains(element)) {
          isProcessed = true;
          break;
        }
      }
      if (isProcessed) continue;

      const gridContainer = findGridContainer(element);

      if (gridContainer && !foundGrids.has(gridContainer) && isGridValid(gridContainer)) {
        foundGrids.add(gridContainer);
        
        let existingGrid = this.getGridByElement(gridContainer);
        if (existingGrid) {
          this.updateGridChildren(existingGrid);
        } else {
          this.addGrid(gridContainer);
        }
      }
    }
    
    console.timeEnd("GridScanDuration");
    console.log(`🔍 Grid Discovery: Found ${foundGrids.size} grids with ${this.getAllChildren().length} total children`);
    
    // Highlight all discovered grids
    this.highlightAllGrids();
    console.log("foundGrids");
    console.log(JSON.stringify(this.getAllGrids(), null, 2));
  }
  
 

  getGridJSON() {
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: this.grids.length,
      grids: []
    };

    for (const grid of this.grids) {
      const gridData = {
        id: grid.id,
        totalChildren: grid.children.length,
        gridText: grid.element.innerText,
        children: []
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

    const existingGrid = this.grids.find(g => g.element === gridElement);
    if (existingGrid) {
      return existingGrid;
    }

    const gridId = `g${++this.gridIndex}`;
    const gridObject = {
      id: gridId,
      element: gridElement,
      children: []
    };

    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);
    
    return gridObject;
  }
  updateGridChildren(gridObject) {
    if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
      return false;
    }
  
    const children = Array.from(gridObject.element.children);
    const newChildren = [];
    const TAGS_TO_IGNORE = new Set(['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT']);
  
    children.forEach((child, index) => {
      if (TAGS_TO_IGNORE.has(child.tagName)) {
        return;
      }
  
      if (child.offsetParent === null) {
        return;
      }
  
      const childId = `${gridObject.id}c${index}`;
      const childObject = {
        id: childId,
        element: child,
        text: child.innerText
      };
  
      newChildren.push(childObject);
    });
  
    gridObject.children = newChildren;
    return true;
  }

  refreshAllGrids() {
    let updatedCount = 0;
    for (const grid of this.grids) {
      if (this.updateGridChildren(grid)) {
        updatedCount++;
      }
    }
    return updatedCount;
  }

  getGridByElement(element) {
    return this.grids.find(g => g.element === element);
  }

  getGridById(id) {
    return this.grids.find(g => g.id === id);
  }
  getAllGrids() {
    return this.grids;
  }
  getAllChildren() {
    return this.grids.flatMap(grid => grid.children);
  }

  highlightAllGrids() {
    this.clearAllHighlights();
    
    if (this.grids.length === 0) {
      console.warn("No valid grid containers to highlight.");
      return;
    }
    
    const highestZIndex = Array.from(document.querySelectorAll('body *'))
      .reduce((max, el) => Math.max(max, parseInt(window.getComputedStyle(el).zIndex, 10) || 0), 0);
    
    console.log(`🎨 Highlighting ${this.grids.length} stored grids`);

    this.grids.forEach((gridObj, index) => {
      const grid = gridObj.element;
      const hue = (index * 137.5) % 360;
      const gridColor = `hsl(${hue}, 90%, 55%)`;
      const gridShadow = `0 0 25px 5px hsla(${hue}, 90%, 55%, 0.6)`;
      const gridBg = `hsla(${hue}, 90%, 55%, 0.1)`;

      if (window.getComputedStyle(grid).position === 'static') grid.style.position = 'relative';
      grid.style.zIndex = highestZIndex + 1;
      grid.style.backgroundColor = gridBg;
      grid.style.outline = `4px solid ${gridColor}`;
      grid.style.outlineOffset = '2px';
      grid.style.boxShadow = gridShadow;
      grid.style.borderRadius = '12px';
      grid.style.transition = 'outline 0.3s ease, box-shadow 0.3s ease, background-color 0.3s ease';
      grid.setAttribute('data-highlighted', 'grid');

      // Highlight children with a dotted outline
      for (const childObj of gridObj.children) {
        const child = childObj.element;
        if (window.getComputedStyle(child).position === 'static') child.style.position = 'relative';
        child.style.zIndex = highestZIndex + 1;
        child.style.outline = `2px dotted ${gridColor}`;
        child.style.outlineOffset = '1px';
        child.style.borderRadius = '8px';
        child.setAttribute('data-highlighted', 'child');
      }
    });
    
    return this.grids;
  }

  clearAllHighlights() {
    const highlightedElements = document.querySelectorAll('[data-highlighted]');
    const markedElements = document.querySelectorAll('[data-topaz-state="marked-for-deletion"]');
    
    if (highlightedElements.length > 0) {
      console.log(`🎨 Clearing highlights from ${highlightedElements.length} elements`);
      highlightedElements.forEach(el => {
        el.style.cssText = '';
        el.removeAttribute('data-highlighted');
      });
    }
    
    if (markedElements.length > 0) {
      console.log(`🎨 Clearing deletion marks from ${markedElements.length} elements`);
      markedElements.forEach(el => {
        el.style.outline = '';
        el.style.outlineOffset = '';
        el.style.backgroundColor = '';
        el.style.boxShadow = '';
        el.removeAttribute('data-topaz-state');
      });
    }
  }
}


const gridTracker = new GridTracker();

function hideGridChildrenByIds(gridInstructions) {
  let totalMarkedCount = 0;
  const markedSample = [];

  for (const instructionObj of gridInstructions) {
    for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
      const grid = gridTracker.getGridById(gridId);
      if (!grid) {
        continue;
      }

      for (const childId of childIdsToHide) {
        const child = grid.children.find(c => c.id === childId);
        if (!child) {
          continue;
        }

        if (child.element && document.contains(child.element)) {
          // TEMPORARILY HIGHLIGHTING INSTEAD OF HIDING
          child.element.style.outline = '4px solid red';
          child.element.style.outlineOffset = '2px';
          child.element.style.backgroundColor = 'rgba(255, 0, 0, 0.2)';
          child.element.style.boxShadow = '0 0 15px rgba(255, 0, 0, 0.5)';
          child.element.dataset.topazState = 'marked-for-deletion';
          
          // COMMENTED OUT HIDING CODE - WILL USE LATER
          // child.element.style.display = 'none';
          // child.element.dataset.topazState = 'hidden';
          // child.isHidden = true;
          
          totalMarkedCount++;

          if (markedSample.length < 3) {
            markedSample.push(child.text?.substring(0, 80) + '...');
          }
        }
      }
    }
  }

  console.log(`🎯 Marked for Deletion: ${totalMarkedCount} items highlighted. Sample: ${markedSample.join(' | ')}`);
  return totalMarkedCount;
}



function findGridContainer(startElement) {
  const cardElement = findCardAncestor(startElement);
  return (cardElement && cardElement.parentElement) ? cardElement.parentElement : null;
}

function isGridValid(gridElement) {
  if (!gridElement || gridElement.children.length < 2) return false;
  const childrenWithText = Array.from(gridElement.children)
      .filter(child => child.innerText && child.innerText.trim().length > 10);
  const MIN_VALID_CHILDREN = 2;
  return childrenWithText.length >= MIN_VALID_CHILDREN;
}


function generateDeepSignature(el) {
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
  const structure = sortedKeys.map(key => `${key}:${counts[key]}`).join(',');
  
  signatureParts.push(structure);
  return signatureParts.join('|');
}


function findCardAncestor(anchorElement) {
  let currentNode = anchorElement;
  let bestCandidate = null;
  let highestScore = 0;
  
  const maxDepth = 15;
  const viewportWidth = document.documentElement.clientWidth;
  const MIN_SIMILAR_ITEMS = 3;

  for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
      currentNode = currentNode.parentElement;
      if (currentNode.tagName === 'BODY' || currentNode.tagName === 'HTML') break;

      const elementWidth = currentNode.getBoundingClientRect().width;
      if (elementWidth / viewportWidth > 0.9) continue;

      const parent = currentNode.parentElement;
      if (!parent) continue;

      const siblings = Array.from(parent.children);
      const ourSignature = generateDeepSignature(currentNode);
      const matchCount = siblings.filter(s => generateDeepSignature(s) === ourSignature).length;

      if (matchCount < MIN_SIMILAR_ITEMS) continue;
      const CLUSTER_SCORE_CAP = 10;
      const clusterStrengthScore = Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      const children = Array.from(currentNode.children);
      let containmentScore = 0.5;
      if (children.length > 0) {
          const simpleChildrenCount = children.filter(c => SIMPLE_CONTENT_TAGS.has(c.tagName)).length;
          const simplicityRatio = simpleChildrenCount / children.length;
          containmentScore = 1 - simplicityRatio;
      }

      const finalScore = (clusterStrengthScore * 0.6) + (containmentScore * 0.4);

      if (finalScore > highestScore) {
          highestScore = finalScore;
          bestCandidate = currentNode;
      }
  }

  return bestCandidate;
}


function resetState() {
  if (contentObserver) {
    contentObserver.disconnect();
    contentObserver = null;
  }

  document.body.style.overflow = '';
  hideLoadingScreen();
}

async function createLoadingScreen() {
  if (loadingOverlay) return loadingOverlay;
  
  loadingOverlay = document.createElement('div');
  loadingOverlay.id = 'topaz-loading-overlay';
  
  try {
    const response = await fetch(chrome.runtime.getURL('content/loading.html'));
    const html = await response.text();
    loadingOverlay.innerHTML = html;
  } catch (error) {
    console.error('Failed to load loading screen HTML:', error);
  }
  return loadingOverlay;
}

async function showLoadingScreen() {
  const overlay = await createLoadingScreen();
  if (!document.body.contains(overlay)) {
    document.body.appendChild(overlay);
  }
  document.body.style.overflow = 'hidden';
  setTimeout(() => {
    overlay.style.opacity = '1';
  }, 10);
}

function hideLoadingScreen() {
  if (loadingOverlay) {
    loadingOverlay.style.opacity = '0';
    document.body.style.overflow = '';
    setTimeout(() => {
      if (loadingOverlay && document.body.contains(loadingOverlay)) {
        document.body.removeChild(loadingOverlay);
      }
    }, 300);
  }
}

function removeCollapseTags() {
  let hiddenCount = 0;
  if (tagsToCollapse && tagsToCollapse.length > 0) {
    tagsToCollapse.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        element.style.display = 'none';
        hiddenCount++;
      });
    });
  }
  return hiddenCount;
}

async function handleInitialExtraction() {
  if (document.readyState !== 'complete') {
    window.addEventListener('load', () => setTimeout(handleInitialExtraction, 1000));
    return;
  }

  if (!document.body || document.body.innerText.trim().length < 100) {
    setTimeout(handleInitialExtraction, 1000);
    return;
  }

  await showLoadingScreen();
  removeCollapseTags();
  gridTracker.findAllGridContainers();
  const gridStructure = gridTracker.getGridJSON();
  if (gridStructure && gridStructure.totalGrids > 0) {
    console.log(`📤 Sending Analysis: ${gridStructure.totalGrids} grids, ${gridStructure.grids.reduce((sum, grid) => sum + grid.totalChildren, 0)} total items`);
    sendMessageToBackground({
      type: 'ANALYZE_GRID_STRUCTURE',
      gridStructure: gridStructure
    });
  } else {
    console.log('⚠️ No grids found for analysis');
    hideLoadingScreen();
  }
}

let isInitialized = false;

function initializeTopaz() {
  if (isInitialized) {
    return;
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupMessageListener);
  } else {
    setupMessageListener();
  }
  isInitialized = true;
}

function sendMessageToBackground(message) {
  try {
    if (!chrome.runtime || !chrome.runtime.id) {
      return;
    }
    
    chrome.runtime.sendMessage(message).catch(error => {});
  } catch (error) {}
}


function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'Initialize':
        if (message.config) {
          tagsToIgnore = message.config.tagsToIgnore;
          tagsToCollapse = message.config.tagsToCollapse;
        }
        handleInitialExtraction();
        sendResponse({ success: true });
        break;

      case 'RESET_STATE':
        resetState();
        gridTracker.clearAllHighlights();
        sendResponse({ success: true });
        break;
        
              case 'HIDE_GRID_CHILDREN':
          if (message.gridInstructions && Array.isArray(message.gridInstructions)) {
            console.log(`📥 Analysis Complete - Received ${message.gridInstructions.length} grid instructions:`);
            console.log(JSON.stringify(message.gridInstructions, null, 2));
            const markedCount = hideGridChildrenByIds(message.gridInstructions);
            sendResponse({ 
              success: true, 
              markedCount: markedCount
            });
            hideLoadingScreen();
          } else { 
            console.log('📥 Analysis Complete: No content to hide');
            hideLoadingScreen();
            sendResponse({ 
              success: true, 
              markedCount: 0
            });
          }
          break;

      default:
        sendResponse({ error: 'Unknown message type' });
    }
    
    return true;
  });
}

initializeTopaz(); 
