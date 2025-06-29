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

function resetState() {
  // Stop observing mutations
  if (contentObserver) {
    contentObserver.disconnect();
    contentObserver = null;
  }
  
  // Clear any pending batch timeout
  if (batchTimeout !== null) {
    clearTimeout(batchTimeout);
    batchTimeout = null;
  }
  
  // Clear the mutation batch
  if (mutationBatch.length > 0) {
    mutationBatch = [];
  }

}

function createLoadingScreen() {
  if (loadingOverlay) return loadingOverlay;
  loadingOverlay = document.createElement('div');
  loadingOverlay.id = 'topaz-loading-overlay';
  loadingOverlay.innerHTML = `
    <div class="topaz-loading-container">
      <div class="topaz-loading-content">
        <div class="topaz-loading-spinner"></div>
        <div class="topaz-loading-title">
          🔍 Analyzing Content
        </div>
        <div class="topaz-loading-subtitle">
          Detecting distracting elements...
        </div>
      </div>
    </div>
  `;
  return loadingOverlay;
}

function showLoadingScreen() {
  const overlay = createLoadingScreen();
  if (!document.body.contains(overlay)) {
    document.body.appendChild(overlay);
  }
  setTimeout(() => {
    overlay.style.opacity = '1';
  }, 10);
}

function hideLoadingScreen() {
  if (loadingOverlay) {
    loadingOverlay.style.opacity = '0';
    setTimeout(() => {
      if (loadingOverlay && document.body.contains(loadingOverlay)) {
        document.body.removeChild(loadingOverlay);
      }
    }, 300);
  }
}

function normalise(str) {
  return str.replace(/\s+/g, ' ').trim();
}

function removeCollapseTags() {
  let removedCount = 0;
  ytTagsToCollapse.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
        removedCount++;
      }
    });
  });
  
  return removedCount;
}

function extractFullPageText() {
  if (!document.body) {
    return '';
  }
  // Extract text only from elements matching ytTagToWatch
  const targetElements = document.querySelectorAll(ytTagToWatch);
  const text = Array.from(targetElements)
    .map(el => el.innerText || '')
    .join(' ');
  return text.toLowerCase();
}

// Define which tags/selectors to watch for changes
const ytTagToWatch = 'ytd-rich-item-renderer';
const ytTagsToCollapse = ['ytd-rich-section-renderer']

// Batching variables for mutation observer
let mutationBatch = [];
let batchTimeout = null;
const BATCH_DELAY = 500; // 500ms batching window

function startObserving() {
  contentObserver = new MutationObserver(handleMutation);
  contentObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: false,     // Don't watch attribute changes
    characterData: false   // Don't watch text content changes
  });
}

function handleMutation(mutations) {
  let relevantChanges = [];
  
  for (const mutation of mutations) {
    if (mutation.type === 'childList') {
      // Check added nodes
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          // Check if the added node itself matches our watched tags
          const matchingElements = findMatchingElements(node);
          if (matchingElements.length > 0) {
            relevantChanges.push(...matchingElements);
          }
        }
      }
    }
  }
  
  if (relevantChanges.length > 0) {
    // Add relevant changes to the current batch
    mutationBatch.push(...relevantChanges);
    
    // Set up batch processing timeout if not already set
    if (batchTimeout === null) {
      batchTimeout = setTimeout(() => {
        processMutationBatch();
      }, BATCH_DELAY);
    }
  }
}

function processMutationBatch() {
  if (mutationBatch.length > 0) {
    // Remove duplicates based on element reference
    const uniqueElements = [...new Set(mutationBatch)];
    
    // Process the batched elements
    handleRelevantChanges(uniqueElements);
    
    // Clear the batch and timeout
    mutationBatch = [];
    batchTimeout = null;
  } else {
    batchTimeout = null;
  }
}

function findMatchingElements(element) {
  const matches = [];
  
  // Check if element itself matches
  if (element.matches && element.matches(ytTagToWatch)) {
    matches.push(element);
  }
  
  // Check if element contains matching children
  try {
    const childMatches = element.querySelectorAll(ytTagToWatch);
    if (childMatches.length > 0) {
      matches.push(...Array.from(childMatches));
    }
  } catch (error) {
    // Silently handle error
  }
  
  return matches;
}

function handleRelevantChanges(elements) {
  // Remove predefined tags before text extraction
  removeCollapseTags();
  
  const combinedText = elements
    .map(el => el.innerText || '')
    .join(' ')
    .toLowerCase();

  if (combinedText.length > 100) {
    sendMessageToBackground({
      type: 'ANALYZE_PAGE_TEXT',
      pageText: combinedText
    });
  }
}

async function handleInitialExtraction() {
  if (document.readyState !== 'complete') {
    window.addEventListener('load', () => {
      setTimeout(() => handleInitialExtraction(), 1000);
    });
    return;
  }
  
  if (!document.body || document.body.innerText.trim().length < 100) {
    setTimeout(() => handleInitialExtraction(), 1000);
    return;
  }
  
  try {
    // Remove predefined tags before text extraction
    removeCollapseTags();
    
    const pageText = extractFullPageText();
    
    if (pageText.length > 100) {
      // Send message to background script for initial extraction
      sendMessageToBackground({
        type: 'ANALYZE_PAGE_TEXT',
        pageText: pageText
      });
    }
  } catch (error) {
    // Silently handle error
  }
}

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

    const maxDepth = 100;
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
        
        if (matchCount < 4) continue;

        const matchPercentage = matchCount / siblings.length;
        const siblingCountFactor = Math.min(siblings.length, 10) / 10;
        const confidenceScore = (matchPercentage * 0.7) + (siblingCountFactor * 0.3);

        if (confidenceScore > highestScore) {
            highestScore = confidenceScore;
            bestCandidate = currentNode;
        }
    }

    return bestCandidate;
}

function getCurrentSite() {
    const hostname = window.location.hostname.toLowerCase();
    
    if (hostname.includes('youtube.com')) {
        return 'youtube';
    } else if (hostname.includes('twitter.com') || hostname.includes('x.com')) {
        return 'twitter';
    } else if (hostname.includes('reddit.com')) {
        return 'reddit';
    } else if (hostname.includes('linkedin.com')) {
        return 'linkedin';
    } else if (hostname.includes('tiktok.com')) {
        return 'tiktok';
    } else if (hostname.includes('instagram.com')) {
        return 'instagram';
    } else if (hostname.includes('threads.net')) {
        return 'threads';
    } else if (hostname.includes('facebook.com')) {
        return 'facebook';
    }
    
    return 'unknown';
}

function markContentByText(textArray) {
    let markedCount = 0;
    const processedElements = new Set();

    textArray.forEach((searchText, index) => {
        console.log(`Trying to delete: "${searchText}"`);
        
        try {
            const anchorElement = findAnchorElement(searchText);
            if (!anchorElement) {
                console.log(`Failed to delete: "${searchText}" - No anchor element found`);
                return;
            }

            const cardElement = findCardAncestor(anchorElement);
            if (!cardElement) {
                console.log(`Failed to delete: "${searchText}" - No card ancestor found`);
                return;
            }

            if (processedElements.has(cardElement)) {
                console.log(`Failed to delete: "${searchText}" - Element already processed`);
                return;
            }
            processedElements.add(cardElement);

            // Add transition for smooth animation
            cardElement.style.transition = 'opacity 0.5s ease-out, transform 0.5s ease-out';
            
            // Start fade out animation
            cardElement.style.opacity = '0';
            cardElement.style.transform = 'scale(0.8)';
            
            // Make element invisible and non-clickable after animation completes
            setTimeout(() => {
                cardElement.style.display = 'none';
                cardElement.style.pointerEvents = 'none';
            }, 100);
            
            markedCount++;
            console.log(`Successfully deleted: "${searchText}"`);

        } catch (error) {
            console.log(`Failed to delete: "${searchText}" - Error occurred`);
        }
    });
    
    return markedCount;
}

let isInitialized = false;

function initializeTopaz() {
  if (isInitialized) {
    return;
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupTopaz);
  } else {
    setupTopaz();
  }
  
  isInitialized = true;
}

function setupTopaz() {
  setupMessageListener();
}

function sendMessageToBackground(message) {
  try {
    if (!chrome.runtime || !chrome.runtime.id) {
      return;
    }
    
    chrome.runtime.sendMessage(message).catch(error => {
      // Silently handle error
    });
  } catch (error) {
    // Silently handle error
  }
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'INITIAL_EXTRACTION':
        showLoadingScreen();
        handleInitialExtraction();
        sendResponse({ success: true, message: 'Initial extraction started' });
        break;

      case 'RESET_STATE':
        resetState();
        sendResponse({ success: true, message: 'State reset complete' });
        break;
        
      case 'HIDE_CONTENT_BY_TEXT':
        // Handle new structured video data
        if (message.videoAnalysis && message.videoAnalysis.chunks) {
          const brainrotTitles = message.videoAnalysis.chunks.map(v => v.title);
          
          if (brainrotTitles.length > 0) {
            const markedCount = markContentByText(brainrotTitles);
            
            sendResponse({ 
              success: true, 
              message: 'Content marked',
              markedCount: markedCount
            });
          } else {
            sendResponse({ 
              success: true, 
              message: 'No content to mark',
              markedCount: 0
            });
          }
          
          // Hide loading screen and start observer after initial processing
          hideLoadingScreen();
          if (!contentObserver) {
            startObserving();
          }
        } else {
          sendResponse({ 
            success: true, 
            message: 'No content to mark',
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
