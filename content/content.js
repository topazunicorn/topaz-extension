function loadCSS() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = chrome.runtime.getURL('content/content.css');
  document.head.appendChild(link);
}

loadCSS();

let observer = null;
let isObserving = false;
let queue = new Set();
let loadingOverlay = null;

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

function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

function extractFullPageText() {
  if (!document.body) {
    console.log('⚠️ EXTRACT TEXT: No document body found');
    return '';
  }
  const text = document.body.innerText;
  console.log('📄 EXTRACT TEXT - Full page text extracted:', {
    length: text.length,
    preview: text.substring(0, 500) + '...',
    fullText: text // Log full text for debugging
  });
  return text.toLowerCase();
}

async function handleInitialExtraction() {
  console.log('🚀 INITIAL EXTRACTION: Starting...');
  showLoadingScreen();
  
  if (document.readyState !== 'complete') {
    console.log('⏳ INITIAL EXTRACTION: Document not ready, waiting...');
    window.addEventListener('load', () => {
      setTimeout(() => handleInitialExtraction(), 100);
    });
    return;
  }
  
  if (!document.body || document.body.innerText.trim().length < 100) {
    console.log('⏳ INITIAL EXTRACTION: Not enough content yet, waiting...');
    setTimeout(() => handleInitialExtraction(), 100);
    return;
  }
  
  try {
    const pageText = extractFullPageText();
    
    if (pageText.length > 100) {
      console.log('📤 INITIAL EXTRACTION: Sending text to background:', {
        textLength: pageText.length,
        url: window.location.href
      });
      
      sendMessageToBackground({
        type: 'ANALYZE_TEXT',
        text: pageText,
        currentUrl: window.location.href,
        timestamp: Date.now()
      });
    } else {
      console.log('⚠️ INITIAL EXTRACTION: Text too short, not sending');
      setTimeout(() => hideLoadingScreen(), 1000);
    }
    
    sendMessageToBackground({
      type: 'EXTRACTION_COMPLETE',
      timestamp: Date.now()
    });
    
  } catch (error) {
    console.error('❌ INITIAL EXTRACTION: Error occurred:', error);
    hideLoadingScreen();
  }
}

function startObserving() {
  if (isObserving || !document.body) {
    console.log('⚠️ OBSERVER: Already observing or no body element');
    return;
  }
  
  console.log('👁️ OBSERVER: Starting DOM observation...');
  
  const debouncedUpload = debounce(async () => {
    if (queue.size === 0) return;
    
    const latestNewText = Array.from(queue).pop();
    queue.clear();
    
    console.log('📤 OBSERVER: Sending new dynamic content to background:', {
      textLength: latestNewText.length,
      preview: latestNewText.substring(0, 200) + '...'
    });
    
    sendMessageToBackground({
      type: 'ANALYZE_TEXT',
      text: latestNewText,
      currentUrl: window.location.href,
      timestamp: Date.now()
    });
  }, 300);
  
  observer = new MutationObserver((mutations) => {
    const newTextChunks = [];
    let mutationCount = 0;
    
    for (const mutation of mutations) {
      mutationCount++;
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent || '';
            const normalizedText = normalise(text);
            if (normalizedText.length >= 30) {
              newTextChunks.push(normalizedText.toLowerCase());
            }
          }
        }
      } else if (mutation.type === 'characterData') {
        const text = mutation.target.textContent || '';
        const normalizedText = normalise(text);
        if (normalizedText.length >= 30) {
          newTextChunks.push(normalizedText.toLowerCase());
        }
      }
    }
    
    if (newTextChunks.length > 0) {
      console.log(`👁️ OBSERVER: Detected ${newTextChunks.length} new text chunks from ${mutationCount} mutations`);
      const combinedNewText = newTextChunks.join(' ');
      queue.add(combinedNewText);
      debouncedUpload();
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
  
  isObserving = true;
  console.log('✅ OBSERVER: DOM observation started successfully');
}

function resetState() {
  hideLoadingScreen();
  queue.clear();
  
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  
  isObserving = false;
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

function hideContentByText(textArray) {
    console.log('🎯 HIDE CONTENT: Starting to hide distracting content');
    console.log('📋 HIDE CONTENT: Received chunks to hide:', {
        count: textArray.length,
        chunks: textArray
    });
    
    let hiddenCount = 0;
    const processedElements = new Set();

    textArray.forEach((searchText, index) => {
        console.log(`\n🔍 Processing chunk ${index + 1}/${textArray.length}: "${searchText}"`);
        
        try {
            const anchorElement = findAnchorElement(searchText);
            if (!anchorElement) {
                console.log(`  ❌ No anchor element found for: "${searchText}"`);
                return;
            }
            console.log(`  ✅ Found anchor element:`, {
                tag: anchorElement.tagName,
                text: anchorElement.innerText.substring(0, 100) + '...',
                element: anchorElement
            });

            const cardElement = findCardAncestor(anchorElement);
            if (!cardElement) {
                console.log(`  ❌ No card ancestor found for anchor element`);
                return;
            }
            console.log(`  ✅ Found card element:`, {
                tag: cardElement.tagName,
                className: cardElement.className,
                innerText: cardElement.innerText.substring(0, 200) + '...',
                element: cardElement
            });

            if (processedElements.has(cardElement)) {
                console.log(`  ⚠️ Card element already processed, skipping`);
                return;
            }
            processedElements.add(cardElement);

            cardElement.classList.add('topaz-distracting-content');
            
            const overlay = document.createElement('div');
            overlay.className = 'topaz-distracting-overlay';
            overlay.textContent = '🚫 DISTRACTING';
            
            cardElement.appendChild(overlay);
            
            hiddenCount++;
            console.log(`  ✅ Successfully hidden element ${hiddenCount}`);

        } catch (error) {
            console.error(`  ❌ Error processing chunk "${searchText}":`, error);
        }
    });
    
    console.log(`\n📊 HIDE CONTENT: Summary - Hidden ${hiddenCount} elements out of ${textArray.length} chunks`);
    
    setTimeout(() => {
        hideLoadingScreen();
    }, 500);
    
    return hiddenCount;
}

let isInitialized = false;

function initializeTopaz() {
  if (isInitialized) return;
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
  chrome.runtime.sendMessage(message).catch(error => {
  });
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('📨 CONTENT SCRIPT: Received message:', {
      type: message.type,
      message: message,
      sender: sender
    });
    
    switch (message.type) {
      case 'INITIAL_EXTRACTION':
        console.log('🚀 CONTENT SCRIPT: Initial extraction requested');
        handleInitialExtraction();
        sendResponse({ success: true, message: 'Initial extraction started' });
        break;
        
      case 'START_OBSERVING':
        console.log('👁️ CONTENT SCRIPT: Start observing requested');
        startObserving();
        sendResponse({ success: true, message: 'DOM observation started' });
        break;
        
      case 'RESET_STATE':
        console.log('🔄 CONTENT SCRIPT: Reset state requested');
        resetState();
        sendResponse({ success: true, message: 'State reset complete' });
        break;
        
      case 'HIDE_CONTENT_BY_TEXT':
        console.log('🎯 CONTENT SCRIPT: Hide content requested');
        if (message.textChunks && message.textChunks.length > 0) {
          console.log('📋 Text chunks received:', message.textChunks);
          const hiddenCount = hideContentByText(message.textChunks);
          sendResponse({ 
            success: true, 
            message: 'Content hidden using text chunks',
            hiddenCount: hiddenCount
          });
        } else {
          console.log('⚠️ No text chunks to hide');
          setTimeout(() => hideLoadingScreen(), 500);
          sendResponse({ 
            success: true, 
            message: 'No content to hide',
            hiddenCount: 0
          });
        }
        break;
        
      default:
        console.warn('⚠️ CONTENT SCRIPT: Unknown message type:', message.type);
        sendResponse({ error: 'Unknown message type' });
    }
    
    return true;
  });
}

initializeTopaz(); 

