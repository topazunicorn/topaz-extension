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

// Site-specific configuration (will be set by background script)
let ytTagToWatch = ['ytd-rich-item-renderer']; // Default fallback
let ytTagsToCollapse = ['ytd-rich-section-renderer', 'ytd-item-section-renderer']; // Default fallback

function resetState() {
  console.log(`🔄 MutationObserver: Resetting state...`);
  
  if (contentObserver) {
    console.log(`🛑 MutationObserver: Disconnecting existing observer`);
    contentObserver.disconnect();
    contentObserver = null;
  }

  if (batchTimer !== null) {
    console.log(`⏰ MutationObserver: Clearing batch timer`);
    clearTimeout(batchTimer);
    batchTimer = null;
  }
  
  const pendingCount = pending.size;
  pending.clear();
  console.log(`🧹 MutationObserver: Cleared ${pendingCount} pending elements`);
  
  // Ensure body scrolling is restored in case loading screen was interrupted
  document.body.style.overflow = '';
  
  // Hide loading screen if it's still showing
  hideLoadingScreen();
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
  
  // Prevent body scrolling while loading screen is active
  document.body.style.overflow = 'hidden';
  
  setTimeout(() => {
    overlay.style.opacity = '1';
  }, 10);
}

function hideLoadingScreen() {
  if (loadingOverlay) {
    loadingOverlay.style.opacity = '0';
    
    // Restore body scrolling
    document.body.style.overflow = '';
    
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
  let hiddenCount = 0;
  ytTagsToCollapse.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      element.style.display = 'none';
      hiddenCount++;
    });
  });
  return hiddenCount;
}

function extractFullPageText() {
  if (!document.body) {
    console.log(`⚠️ MutationObserver: No document.body found`);
    return '';
  }
  
  const selector = ytTagToWatch.join(', ');
  const targetElements = document.querySelectorAll(selector);
  console.log(`🔍 MutationObserver: Found ${targetElements.length} elements matching "${ytTagToWatch.join(', ')}"`);
  
  if (targetElements.length > 0) {
    console.log(`📋 MutationObserver: Sample elements:`, Array.from(targetElements).slice(0, 3).map(el => ({
      tagName: el.tagName,
      className: el.className,
      textPreview: el.innerText?.substring(0, 50) + '...'
    })));
  }
  
  const text = Array.from(targetElements)
    .map(el => el.innerText || '')
    .join(' ');
    
  console.log(`📝 MutationObserver: Extracted ${text.length} characters total`);
  return text.toLowerCase();
}

const pending = new Set();        
let batchTimer = null;
const BATCH_DELAY = 500;         

function queue(el) {
  const wasEmpty = pending.size === 0;
  pending.add(el);
  
  console.log(`🎯 MutationObserver: Queued element`, {
    tagName: el.tagName,
    className: el.className,
    innerTextPreview: el.innerText?.substring(0, 100) + '...',
    pendingCount: pending.size,
    isNewTimer: batchTimer === null
  });
  
  if (batchTimer === null) {
    console.log(`⏱️ MutationObserver: Starting batch timer (${BATCH_DELAY}ms)`);
    batchTimer = setTimeout(flush, BATCH_DELAY);
  }
}

function flush() {
  const toProcess = [...pending];
  pending.clear();
  batchTimer = null;
  
  console.log(`🚀 MutationObserver: Flushing batch with ${toProcess.length} elements`);
  toProcess.forEach((el, index) => {
    console.log(`  ${index + 1}. ${el.tagName}.${el.className} - "${el.innerText?.substring(0, 50)}..."`);
  });
  
  if (toProcess.length > 0) {
    handleRelevantChanges(toProcess);
  } else {
    console.log(`⚠️ MutationObserver: No elements to process in batch`);
  }
}

function startObserving() {
  console.log(`👀 MutationObserver: Starting to observe mutations for "${ytTagToWatch.join(', ')}"`);
  
  contentObserver = new MutationObserver(muts => {
    console.log(`🔍 MutationObserver: Received ${muts.length} mutations`);
    
    let addedNodeCount = 0;
    let characterDataCount = 0;
    let elementsQueued = 0;
    
    for (const m of muts) {
      if (m.type === 'childList') {
        addedNodeCount += m.addedNodes.length;
        console.log(`📋 MutationObserver: childList mutation - ${m.addedNodes.length} nodes added, ${m.removedNodes.length} removed`);
        
        m.addedNodes.forEach(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;

          // a) the node *itself* matches any of our watched tags
          const matchesAnyTag = ytTagToWatch.some(tag => node.matches && node.matches(tag));
          if (matchesAnyTag) {
            console.log(`✅ MutationObserver: Direct match found - ${node.tagName}.${node.className}`);
            queue(node);
            elementsQueued++;
          }

          // b) or it *contains* matches
          const selector = ytTagToWatch.join(', ');
          const childMatches = node.querySelectorAll?.(selector);
          if (childMatches && childMatches.length > 0) {
            console.log(`✅ MutationObserver: Found ${childMatches.length} child matches in ${node.tagName}.${node.className}`);
            childMatches.forEach(child => {
              queue(child);
              elementsQueued++;
            });
          }
        });
      }
      if (m.type === 'characterData') {
        characterDataCount++;
        console.log(`📝 MutationObserver: characterData mutation on`, m.target);
        const selector = ytTagToWatch.join(', ');
        const container = m.target.parentElement?.closest(selector);
        if (container) {
          console.log(`✅ MutationObserver: Text change detected in container ${container.tagName}.${container.className}`);
          queue(container);
          elementsQueued++;
        } else {
          console.log(`❌ MutationObserver: Text change detected but no container found for`, m.target);
        }
      }

    }
    
    console.log(`📊 MutationObserver: Summary - Added nodes: ${addedNodeCount}, Text changes: ${characterDataCount}, Elements queued: ${elementsQueued}`);
  });

  /* Start observing the whole document */
  console.log(`🎬 MutationObserver: Starting observation with config:`, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: false
  });
  
  contentObserver.observe(document.body, {
    subtree: true,
    childList: true,

    /* Detect text-node edits */
    characterData: true,

    /* Detect attribute edits (disabled for performance) */
    attributes: false
  });
}



function handleRelevantChanges(elements) {
  // Remove predefined tags before text extraction
  removeCollapseTags();
  
  const combinedText = elements
    .map(el => el.innerText || '')
    .join(' ')
    .toLowerCase();

  if (combinedText.length > 100) {
    console.log(`🔄 Pipeline: New content detected, sending ${combinedText.length} chars for analysis`);
    
    sendMessageToBackground({
      type: 'ANALYZE_PAGE_TEXT',
      pageText: combinedText
    });
  } else {
    console.log('⚠️ Pipeline: New content too short, skipping analysis');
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
    console.log('🔄 Pipeline: Starting initial extraction...');
    showLoadingScreen();
    // Remove predefined tags before text extraction
    removeCollapseTags();
    
    const pageText = extractFullPageText();
    
    if (pageText.length > 100) {
      console.log(`📤 Pipeline: Sending ${pageText.length} chars to backend for analysis`);
      
      // Send message to background script for initial extraction
      sendMessageToBackground({
        type: 'ANALYZE_PAGE_TEXT',
        pageText: pageText
      });
    } else {
      console.log('⚠️ Pipeline: Not enough text extracted, skipping analysis');
    }
  } catch (error) {
    console.log('❌ Pipeline: Error during initial extraction:', error);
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
        console.log(`Trying to hide: "${searchText}"`);
        try {
            const anchorElement = findAnchorElement(searchText);
            if (!anchorElement) {
                console.log(`Failed to hide: "${searchText}" - No anchor element found`);
                return;
            }

            const cardElement = findCardAncestor(anchorElement);
            if (!cardElement) {
                console.log(`Failed to hide: "${searchText}" - No card ancestor found`);
                return;
            }

            if (processedElements.has(cardElement)) {
                console.log(`Failed to hide: "${searchText}" - Element already processed`);
                return;
            }
            processedElements.add(cardElement);

            // Hide distracting content
            cardElement.style.display = 'none';
            
            markedCount++;
            console.log(`Successfully hidden: "${searchText}"`);
        } catch (error) {
            console.log(`Failed to mark: "${searchText}" - Error occurred`);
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
      case 'SET_CONFIG':
        console.log('📋 Pipeline: Received site configuration', message.config);
        if (message.config) {
          ytTagToWatch = message.config.tagsToWatch || ytTagToWatch;
          ytTagsToCollapse = message.config.tagsToCollapse || ytTagsToCollapse;
          console.log('✅ Pipeline: Updated tags - Watch:', ytTagToWatch, 'Collapse:', ytTagsToCollapse);
        }
        sendResponse({ success: true, message: 'Configuration updated' });
        break;

      case 'INITIAL_EXTRACTION':
        handleInitialExtraction();
        sendResponse({ success: true, message: 'Initial extraction started' });
        break;

      case 'RESET_STATE':
        resetState();
        sendResponse({ success: true, message: 'State reset complete' });
        break;
        
      case 'HIDE_CONTENT_BY_TEXT':
        console.log('📥 Pipeline: Received analysis results from backend');
        
        // Handle new structured video data
        if (message.videoAnalysis && message.videoAnalysis.chunks) {
          const brainrotTitles = message.videoAnalysis.chunks.map(v => v.title);
          
          console.log(`🎯 Pipeline: Processing ${brainrotTitles.length} distracting titles`);
          
          if (brainrotTitles.length > 0) {
            const markedCount = markContentByText(brainrotTitles);
            
            console.log(`✅ Pipeline: Successfully hidden ${markedCount} elements`);
            
            sendResponse({ 
              success: true, 
              message: 'Content marked',
              markedCount: markedCount
            });
          } else {
            console.log('ℹ️ Pipeline: No distracting content found');
            
            sendResponse({ 
              success: true, 
              message: 'No content to mark',
              markedCount: 0
            });
          }
          
          // Hide loading screen and start observer after initial processing
          hideLoadingScreen();
          if (!contentObserver) {
            console.log(`🚀 Pipeline: Starting mutation observer after processing results`);
            startObserving();
          } else {
            console.log(`👁️ Pipeline: Mutation observer already running`);
          }
        } else {
          console.log('⚠️ Pipeline: Invalid message format received');
          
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
