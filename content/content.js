console.log('🚀 Topaz content script loaded on:', window.location.href);

// Load CSS file
function loadCSS() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = chrome.runtime.getURL('content/content.css');
  document.head.appendChild(link);
}

// Load CSS as soon as possible
loadCSS();

let observer = null; // MutationObserver instance
let isObserving = false; // Prevents duplicate observers
let queue = new Set(); // Pending page texts waiting to be uploaded
let loadingOverlay = null; // Loading screen element
let lastSentText = ''; // Store the last text that was sent to avoid re-sending
let trackedDistractingContainers = new Map(); // Store containers marked as distracting

const manualTextToDelete = {
  "youtube": [
    "Shorts",
    "Playables"
  ]
}

// Loading screen functions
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
  console.log('🔄 Showing loading screen...');
  const overlay = createLoadingScreen();
  
  if (!document.body.contains(overlay)) {
    document.body.appendChild(overlay);
  }
  
  // Trigger animation
  setTimeout(() => {
    overlay.style.opacity = '1';
  }, 10);
}

function hideLoadingScreen() {
  console.log('✅ Hiding loading screen...');
  if (loadingOverlay) {
    loadingOverlay.style.opacity = '0';
    setTimeout(() => {
      if (loadingOverlay && document.body.contains(loadingOverlay)) {
        document.body.removeChild(loadingOverlay);
      }
    }, 300);
  }
}

// Utility functions for text processing and hashing
function normalise(str) {
  return str.replace(/\s+/g, ' ').trim(); // collapse whitespace
}

// Debounce function for batching uploads
function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

// Extract full page text as lowercase string
function extractFullPageText() {
  if (!document.body) return '';
  const text = document.body.innerText;
  return text.toLowerCase();
}

// Extract only new text that hasn't been sent before
function extractNewPageText() {
  if (!document.body) return '';
  
  const currentText = document.body.innerText.toLowerCase();
  
  // If this is the first extraction, return all text
  if (!lastSentText) {
    return currentText;
  }
  
  // Find new content by comparing with last sent text
  const newContent = findNewContent(lastSentText, currentText);
  
  return newContent;
}

// Helper function to find new content in current text that wasn't in previous text
function findNewContent(previousText, currentText) {
  // If current text is shorter, no new content
  if (currentText.length <= previousText.length) {
    return '';
  }
  
  // Simple approach: if current text contains all of previous text,
  // then new content is the difference
  if (currentText.includes(previousText)) {
    return currentText.replace(previousText, '').trim();
  }
  
  // More complex case: content might have been rearranged
  // Split into sentences/chunks and find what's new
  const previousChunks = new Set(previousText.split(/[.!?]\s+/).filter(chunk => chunk.trim().length > 10));
  const currentChunks = currentText.split(/[.!?]\s+/).filter(chunk => chunk.trim().length > 10);
  
  const newChunks = currentChunks.filter(chunk => !previousChunks.has(chunk));
  
  return newChunks.join(' ').trim();
}

// Initial extraction function (replaces extractAndSendPageText)
async function handleInitialExtraction() {
  console.log('🎯 Starting initial extraction...');
  
  // Show loading screen
  showLoadingScreen();
  
  // Ensure page is fully loaded before extracting text
  if (document.readyState !== 'complete') {
    console.log('⏳ Page not fully loaded, waiting...');
    window.addEventListener('load', () => {
      setTimeout(() => handleInitialExtraction(), 1000);
    });
    return;
  }
  
  // Additional check to ensure content is rendered
  if (!document.body || document.body.innerText.trim().length < 100) {
    console.log('⏳ Page content not ready, retrying...');
    setTimeout(() => handleInitialExtraction(), 2000);
    return;
  }
  
  try {
    // Extract new text from the page that hasn't been sent before
    const pageText = extractNewPageText();
    console.log('📄 Extracted new text length:', pageText.length);
    
    if (pageText.length > 100) {
      // Send the new page text
      sendMessageToBackground({
        type: 'ANALYZE_TEXT',
        text: pageText,
        currentUrl: window.location.href,
        timestamp: Date.now()
      });
      
      // Update the last sent text to current full page text
      lastSentText = extractFullPageText();
      console.log('💾 Updated lastSentText, total length:', lastSentText.length);
    } else {
      // No new content to analyze, hide loading screen
      setTimeout(() => hideLoadingScreen(), 1000);
    }
    
    // Notify background that initial extraction is complete
    sendMessageToBackground({
      type: 'EXTRACTION_COMPLETE',
      timestamp: Date.now()
    });
    
  } catch (error) {
    console.error('💥 Error during initial extraction:', error);
    hideLoadingScreen();
  }
}

// Start observing DOM changes
function startObserving() {
  if (isObserving || !document.body) {
    console.log('⚠️ Already observing or document not ready');
    return;
  }
  
  console.log('👁️ Starting DOM observation...');
  
  // Create debounced upload function
  const debouncedUpload = debounce(async () => {
    if (queue.size === 0) return;
    
    console.log('📤 Uploading latest new text');
    const latestNewText = Array.from(queue).pop(); // Get the most recent new text
    queue.clear();
    
    // Send latest new text to background
    sendMessageToBackground({
      type: 'ANALYZE_TEXT',
      text: latestNewText,
      currentUrl: window.location.href,
      timestamp: Date.now()
    });
    
    // Update the last sent text to current full page text after sending
    lastSentText = extractFullPageText();
    console.log('💾 Updated lastSentText after upload, total length:', lastSentText.length);
  }, 300);
  
  // Create debounced function for re-applying distracting styles
  const debouncedReapplyStyles = debounce(() => {
    reapplyDistractingStyles();
    cleanupTrackedContainers();
  }, 200);
  
  // Process DOM changes
  async function processDOMChanges() {
    try {
      // Re-apply distracting styles to tracked containers (debounced)
      debouncedReapplyStyles();
      
      // Get only new text that hasn't been sent before
      const newText = extractNewPageText();
      
      if (newText.length > 50) { // Lower threshold since we're only looking at new content
        console.log('🔄 Found new content, adding to queue. New text length:', newText.length);
        
        // Add to upload queue
        queue.add(newText);
        
        // Schedule upload
        debouncedUpload();
      } else {
        console.log('📝 DOM changes detected but no significant new content');
      }
    } catch (error) {
      console.error('💥 Error processing DOM changes:', error);
    }
  }
  
  // Create MutationObserver
  observer = new MutationObserver((mutations) => {
    let hasChanges = false;
    
    for (const mutation of mutations) {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        // Check if any added nodes contain significant text
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent || '';
            if (normalise(text).length >= 30) {
              hasChanges = true;
              break;
            }
          }
        }
      } else if (mutation.type === 'characterData') {
        const text = mutation.target.textContent || '';
        if (normalise(text).length >= 30) {
          hasChanges = true;
        }
      }
      
      if (hasChanges) break;
    }
    
    if (hasChanges) {
      processDOMChanges();
    }
  });
  
  // Start observing
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
  
  isObserving = true;
  console.log('✅ DOM observation started');
}

// Stop observing and reset state
function resetState() {
  console.log('🔄 Resetting content script state...');
  
  // Hide loading screen if it's showing
  hideLoadingScreen();
  
  // Clear queue
  queue.clear();
  
  // Reset last sent text
  lastSentText = '';
  console.log('💾 Reset lastSentText');
  
  // Clear tracked distracting containers
  trackedDistractingContainers.clear();
  console.log('🗑️ Cleared tracked distracting containers');
  
  // Stop observer
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  
  isObserving = false;
  console.log('✅ State reset complete');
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
    const maxDepth = 3; // How many levels deep to look.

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

    // Sort keys for a consistent signature string.
    const sortedKeys = Object.keys(counts).sort();
    const structure = sortedKeys.map(key => `${key}:${counts[key]}`).join(',');
    
    signatureParts.push(structure);
    return signatureParts.join('|');
}

function findCardAncestor(anchorElement) {
    const isDebuggingShorts = anchorElement.innerText && anchorElement.innerText.toLowerCase().includes('shorts');
    
    let currentNode = anchorElement;
    let bestCandidate = null;
    let highestScore = 0;

    const maxDepth = 100; // Max levels to ascend.
    const minSiblings = 2; // Must have at least this many siblings to be considered a list.
    
    if (isDebuggingShorts) {
        console.log(`🔍 SHORTS DEBUG: Starting findCardAncestor traversal`);
        console.log(`🔍 SHORTS DEBUG: Starting from anchor:`, anchorElement.tagName, anchorElement.className);
    }
    
    for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
        currentNode = currentNode.parentElement;
        if (currentNode.tagName === 'BODY') break;

        const parent = currentNode.parentElement;
        if (!parent) continue;

        const siblings = Array.from(parent.children).filter(c => c !== currentNode);
        
        if (isDebuggingShorts) {
            console.log(`🔍 SHORTS DEBUG: Level ${i}: ${currentNode.tagName}.${currentNode.className || 'no-class'} - Siblings: ${siblings.length}`);
        }
        
        if (siblings.length < minSiblings) continue;

        // Use the new, robust signature generation.
        const ourSignature = generateDeepSignature(currentNode);

        let matchCount = 0;
        for (const sibling of siblings) {
            if (generateDeepSignature(sibling) === ourSignature) {
                matchCount++;
            }
        }
        
        const matchPercentage = matchCount / siblings.length;
        
        if (isDebuggingShorts) {
            console.log(`🔍 SHORTS DEBUG: Level ${i}: Match count: ${matchCount}/${siblings.length} (${(matchPercentage * 100).toFixed(1)}%)`);
        }
        
        // Don't even consider layers with less than 50% structural similarity.
        if (matchCount < 4) {
            if (isDebuggingShorts) {
                console.log(`🔍 SHORTS DEBUG: Level ${i}: Skipping - too few matches (${matchCount} < 4)`);
            }
            continue;
        }

        // Calculate a confidence score.
        const siblingCountFactor = Math.min(siblings.length, 10) / 10; // Normalize sibling count (caps at 10)
        const confidenceScore = (matchPercentage * 0.7) + (siblingCountFactor * 0.3); // Weighted score

        if (isDebuggingShorts) {
            console.log(`🔍 SHORTS DEBUG: Level ${i}: Confidence score: ${confidenceScore.toFixed(3)} (current best: ${highestScore.toFixed(3)})`);
        }

        // If this level has a higher confidence score, it's our new best candidate.
        if (confidenceScore > highestScore) {
            highestScore = confidenceScore;
            bestCandidate = currentNode;
            
            if (isDebuggingShorts) {
                console.log(`🔍 SHORTS DEBUG: Level ${i}: NEW BEST CANDIDATE! ${currentNode.tagName}.${currentNode.className || 'no-class'}`);
            }
        }
    }

    if (isDebuggingShorts) {
        console.log(`🔍 SHORTS DEBUG: Final result - Best candidate:`, bestCandidate ? `${bestCandidate.tagName}.${bestCandidate.className || 'no-class'}` : 'none');
        console.log(`🔍 SHORTS DEBUG: Final confidence score: ${highestScore.toFixed(3)}`);
    }

    return bestCandidate;
}

// Helper function to get current site identifier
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

// Create a unique identifier for an element based on its position and characteristics
function createElementIdentifier(element) {
    if (!element) return null;
    
    const path = [];
    let current = element;
    
    // Build a path from element to body
    while (current && current !== document.body && path.length < 10) {
        let identifier = current.tagName.toLowerCase();
        
        // Add class information if available
        if (current.className && typeof current.className === 'string') {
            const cleanClasses = current.className.trim().replace(/\s+/g, ' ');
            if (cleanClasses && !cleanClasses.includes('topaz-')) {
                identifier += '.' + cleanClasses.split(' ').slice(0, 3).join('.');
            }
        }
        
        // Add ID if available
        if (current.id && !current.id.includes('topaz-')) {
            identifier += '#' + current.id;
        }
        
        // Add position among siblings
        const siblings = Array.from(current.parentElement?.children || []);
        const sameTagSiblings = siblings.filter(s => s.tagName === current.tagName);
        if (sameTagSiblings.length > 1) {
            const index = sameTagSiblings.indexOf(current);
            identifier += `:nth-of-type(${index + 1})`;
        }
        
        path.unshift(identifier);
        current = current.parentElement;
    }
    
    return path.join(' > ');
}

// Store a container as distracting
function trackDistractingContainer(element, searchText, overlayText = '🚫 DISTRACTING') {
    if (!element) return;
    
    const identifier = createElementIdentifier(element);
    if (!identifier) return;
    
    const containerInfo = {
        identifier: identifier,
        searchText: searchText,
        overlayText: overlayText,
        signature: generateDeepSignature(element),
        textContent: element.innerText?.substring(0, 100), // Store first 100 chars for verification
        timestamp: Date.now()
    };
    
    trackedDistractingContainers.set(identifier, containerInfo);
    console.log(`📌 Tracking distracting container: ${identifier}`);
}

// Re-apply distracting styling to all tracked containers that still exist
function reapplyDistractingStyles() {
    let reappliedCount = 0;
    
    trackedDistractingContainers.forEach((containerInfo, identifier) => {
        try {
            // Try to find the element using the stored identifier
            const elements = document.querySelectorAll(identifier.split(' > ').pop()); // Get the last part of the path
            
            for (const element of elements) {
                // Verify this is the right element by checking signature and text content
                const currentSignature = generateDeepSignature(element);
                const currentText = element.innerText?.substring(0, 100);
                
                if (currentSignature === containerInfo.signature || 
                    (currentText && currentText === containerInfo.textContent)) {
                    
                    // Check if element is already marked as distracting
                    if (!element.classList.contains('topaz-distracting-content')) {
                        // Re-apply distracting styles
                        element.classList.add('topaz-distracting-content');
                        
                        // Re-add overlay if it doesn't exist
                        if (!element.querySelector('.topaz-distracting-overlay')) {
                            const overlay = document.createElement('div');
                            overlay.className = 'topaz-distracting-overlay';
                            overlay.textContent = containerInfo.overlayText;
                            element.appendChild(overlay);
                        }
                        
                        reappliedCount++;
                        console.log(`🔄 Re-applied distracting style to: ${identifier}`);
                    }
                    break; // Found and processed the element
                }
            }
        } catch (error) {
            console.warn(`⚠️ Could not re-apply styling to: ${identifier}`, error);
        }
    });
    
    if (reappliedCount > 0) {
        console.log(`✅ Re-applied distracting styles to ${reappliedCount} containers`);
    }
    
    return reappliedCount;
}

// Clean up tracked containers that no longer exist in the DOM
function cleanupTrackedContainers() {
    const containersToRemove = [];
    
    trackedDistractingContainers.forEach((containerInfo, identifier) => {
        try {
            const elements = document.querySelectorAll(identifier.split(' > ').pop());
            let found = false;
            
            for (const element of elements) {
                const currentSignature = generateDeepSignature(element);
                const currentText = element.innerText?.substring(0, 100);
                
                if (currentSignature === containerInfo.signature || 
                    (currentText && currentText === containerInfo.textContent)) {
                    found = true;
                    break;
                }
            }
            
            if (!found) {
                containersToRemove.push(identifier);
            }
        } catch (error) {
            containersToRemove.push(identifier);
        }
    });
    
    // Remove containers that no longer exist
    containersToRemove.forEach(identifier => {
        trackedDistractingContainers.delete(identifier);
        console.log(`🗑️ Removed tracked container (no longer exists): ${identifier}`);
    });
    
    if (containersToRemove.length > 0) {
        console.log(`🧹 Cleaned up ${containersToRemove.length} outdated tracked containers`);
    }
}

function hideContentByText(textArray) {
    // Get manual chunks to delete based on current site
    const currentSite = getCurrentSite();
    const manualChunks = manualTextToDelete[currentSite] || [];
    
    // Combine LLM-provided chunks with manual chunks
    const allChunks = [...textArray, ...manualChunks];
    
    // Starting analysis - debugging only for "Shorts" chunk
    
    
    let hiddenCount = 0;
    const processedElements = new Set();

    allChunks.forEach((searchText, index) => {
        
        try {
            // Step 1: Find anchor element containing the text
            const anchorElement = findAnchorElement(searchText);
            if (!anchorElement) {
                if (searchText === "Shorts") {
                    console.warn(`❌ SHORTS DEBUG: Could not find anchor element for "Shorts"`);
                }
                return;
            }
            
            if (searchText === "Shorts") {
                console.log(`🔍 SHORTS DEBUG: Found anchor element:`, anchorElement);
                console.log(`🔍 SHORTS DEBUG: Anchor element tag:`, anchorElement.tagName);
                console.log(`🔍 SHORTS DEBUG: Anchor element text:`, anchorElement.innerText);
                console.log(`🔍 SHORTS DEBUG: Anchor element parent:`, anchorElement.parentElement);
            }

            // Step 2: Find the best card ancestor using confidence scoring
            const cardElement = findCardAncestor(anchorElement);
            if (!cardElement) {
                if (searchText === "Shorts") {
                    console.warn(`❌ SHORTS DEBUG: Could not identify a logical parent 'card' for Shorts section`);
                }
                return;
            }
            
            if (searchText === "Shorts") {
                console.log(`✅ SHORTS DEBUG: Identified parent 'card':`, cardElement);
                console.log(`🔍 SHORTS DEBUG: Card element tag:`, cardElement.tagName);
                console.log(`🔍 SHORTS DEBUG: Card element classes:`, cardElement.className);
                console.log(`🔍 SHORTS DEBUG: Card element structure:`, cardElement.outerHTML.substring(0, 200) + "...");
            }

            // Step 3: Check if we've already processed this element
            if (processedElements.has(cardElement)) {
                if (searchText === "Shorts") {
                    console.log(`⚠️ SHORTS DEBUG: Element already processed, skipping`);
                }
                return;
            }
            processedElements.add(cardElement);


            // Step 4: Highlight as distracting without affecting layout
            cardElement.classList.add('topaz-distracting-content');
            
            // Add overlay label that doesn't affect layout
            const overlay = document.createElement('div');
            overlay.className = 'topaz-distracting-overlay';
            overlay.textContent = '🚫 DISTRACTING';
            
            cardElement.appendChild(overlay);
            
            // Track this container for future re-application
            trackDistractingContainer(cardElement, searchText, '🚫 DISTRACTING');
            
            if (searchText === "Shorts") {
                console.log(`🎯 SHORTS DEBUG: Element highlighted as distracting`);
            }
            
            // Step 5: Animate then DELETE the card from DOM (uncomment to enable)
            // cardElement.classList.add('topaz-deleting');
            // setTimeout(() => { 
            //     // PERMANENTLY DELETE the element from the DOM
            //     if (cardElement.parentNode) {
            //         cardElement.parentNode.removeChild(cardElement);
            //     } else {
            //         cardElement.remove(); // Fallback method
            //     }
            //     console.log(`🗑️ Element permanently deleted from DOM for text: "${searchText}"`);
            // }, 300);

            hiddenCount++;

        } catch (error) {
            if (searchText === "Shorts") {
                console.error(`💥 SHORTS DEBUG: Error processing Shorts:`, error);
            }
        }
    });
    
    // Hide loading screen after content processing is complete
    setTimeout(() => {
        hideLoadingScreen();
    }, 500); // Small delay to ensure animations are complete
    
    console.log(`📊 Processing complete. Hidden: ${hiddenCount}, Tracked containers: ${trackedDistractingContainers.size}`);
    return hiddenCount;
}

let isInitialized = false;

function initializeTopaz() {
  if (isInitialized) return;
  console.log('🔧 Initializing Topaz content script...');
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
    console.error('💥 Error sending message to background:', error);
  });
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('📨 Message received:', message);
    
    switch (message.type) {
      
      case 'INITIAL_EXTRACTION':
        console.log('🎯 Initial extraction triggered from background');
        handleInitialExtraction();
        sendResponse({ success: true, message: 'Initial extraction started' });
        break;
        
      case 'START_OBSERVING':
        console.log('👁️ Start observing triggered from background');
        startObserving();
        sendResponse({ success: true, message: 'DOM observation started' });
        break;
        
      case 'RESET_STATE':
        console.log('🔄 Reset state triggered from background');
        resetState();
        sendResponse({ success: true, message: 'State reset complete' });
        break;
      
        
      case 'HIDE_CONTENT_BY_TEXT':
        console.log('🗑️ Hiding content with text chunks:', message.textChunks);
        
        if (message.textChunks && message.textChunks.length > 0) {
          const hiddenCount = hideContentByText(message.textChunks);
          sendResponse({ 
            success: true, 
            message: 'Content hidden using text chunks',
            hiddenCount: hiddenCount
          });
        } else {
          // No content to hide, just hide the loading screen
          console.log('ℹ️ No distracting content found, hiding loading screen');
          setTimeout(() => hideLoadingScreen(), 500);
          sendResponse({ 
            success: true, 
            message: 'No content to hide',
            hiddenCount: 0
          });
        }
        break;
        
      case 'REAPPLY_DISTRACTING_STYLES':
        console.log('🔄 Manually re-applying distracting styles');
        const reappliedCount = reapplyDistractingStyles();
        cleanupTrackedContainers();
        sendResponse({ 
          success: true, 
          message: 'Distracting styles re-applied',
          reappliedCount: reappliedCount,
          trackedCount: trackedDistractingContainers.size
        });
        break;
        
      default:
        console.warn('❓ Unknown message type:', message.type);
        sendResponse({ error: 'Unknown message type' });
    }
    
    return true;
  });
}

initializeTopaz(); 

