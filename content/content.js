function loadCSS() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = chrome.runtime.getURL('content/content.css');
  document.head.appendChild(link);
}

loadCSS();
let loadingOverlay = null;
let contentObserver = null;


class GridTracker {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
  }

  addGrid(gridElement, gridSelector = null) {
    if (!gridElement || !gridElement.nodeType) {
      console.warn('Invalid grid element provided');
      return null;
    }

    const existingGrid = this.grids.find(g => g.element === gridElement);
    if (existingGrid) {
      console.log('Grid already being tracked:', existingGrid.id);
      return existingGrid;
    }

    const gridId = `grid_${++this.gridIndex}`;
    const gridObject = {
      id: gridId,
      element: gridElement,
      children: [],
    };

    this.updateGridChildren(gridObject);
    
    this.grids.push(gridObject);
    console.log(`📊 Grid added: ${gridId} with ${gridObject.children.length} children`);
    
    return gridObject;
  }

  // Update children for a specific grid
  updateGridChildren(gridObject) {
    if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
      console.warn('Grid element no longer exists in DOM');
      return false;
    }

    // Get all direct children
    const children = Array.from(gridObject.element.children);
    const newChildren = [];

    children.forEach((child, index) => {
      const childId = `${gridObject.id}_child_${index}`;
      const childObject = {
        id: childId,
        element: child,
        index: index,
        text: child.innerText
      };

      newChildren.push(childObject);
      newChildrenMap.set(child, childObject);
    });

    gridObject.children = newChildren;
    gridObject.childrenMap = newChildrenMap;

    console.log(`📊 Grid ${gridObject.id} updated: ${newChildren.length} children`);
    return true;
  }

  refreshAllGrids() {
    let updatedCount = 0;
    for (const grid of this.grids) {
      if (this.updateGridChildren(grid)) {
        updatedCount++;
      }
    }
    console.log(`🔄 Refreshed ${updatedCount} grids`);
    return updatedCount;
  }
}

// Create global grid tracker instance
const gridTracker = new GridTracker();

function findAnchorElement(searchText) {
  const normalizedText = searchText.toLowerCase();
  let bestCandidate = null;
  const allElements = document.querySelectorAll('body *');

  for (const el of allElements) {
      if (el.offsetWidth === 0 && el.offsetHeight === 0) continue;
      if (!el.innerText || !el.innerText.toLowerCase().includes(normalizedText)) continue;
      
      let isDeepest = true;
      for (const child of el.children) {
          if (child.innerText && child.innerText.toLowerCase().includes(normalizedText)) {
              isDeepest = false;
              break;
          }
      }

      if (isDeepest) {
          bestCandidate = el;
          break; 
      }
  }
  return bestCandidate;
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
  const minSiblings = 2;
  
  for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
      currentNode = currentNode.parentElement;
      if (currentNode.tagName === 'BODY') break;

      const parent = currentNode.parentElement;
      if (!parent) continue;

      const siblings = Array.from(parent.children).filter(c => c !== currentNode);
      if (siblings.length < minSiblings) continue;

      const ourSignature = generateDeepSignature(currentNode);

      let matchCount = 0;
      for (const sibling of siblings) {
          if (generateDeepSignature(sibling) === ourSignature) {
              matchCount++;
          }
      }
      
      const matchPercentage = matchCount / siblings.length;

      if (matchPercentage < 0.5) continue;

      const siblingCountFactor = Math.min(siblings.length, 10) / 10;
      const confidenceScore = (matchPercentage * 0.7) + (siblingCountFactor * 0.3);

      if (confidenceScore > highestScore) {
          highestScore = confidenceScore;
          bestCandidate = currentNode;
      }
  }

  console.log(`Highest confidence score found: ${highestScore.toFixed(2)}`);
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
  
  const pageText = document.body.innerText;
  if (pageText && pageText.trim().length > 0) {
    sendMessageToBackground({
      type: 'ANALYZE_PAGE_TEXT',
      pageText: pageText
    });
  } else {
    hideLoadingScreen();
  }
  
  if (!contentObserver) startObserving();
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
          console.log('📋 Config applied:', { tagsToIgnore, tagsToCollapse });
        }
        handleInitialExtraction();
        sendResponse({ success: true });
        break;

      case 'RESET_STATE':
        resetState();
        sendResponse({ success: true });
        break;
        
      case 'HIDE_CONTENT_BY_TEXT':
        if (message.videoAnalysis && Array.isArray(message.videoAnalysis)) {
          const hiddenCount = hideContentByTitles(message.videoAnalysis);
          sendResponse({ 
            success: true, 
            markedCount: hiddenCount
          });
          
          hideLoadingScreen();
          if (!contentObserver) {
            startObserving();
          }
        } else { 
          hideLoadingScreen();
          if (!contentObserver) startObserving();
          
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
