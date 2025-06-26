console.log('🚀 Topaz content script loaded on:', window.location.href);
var currTopazUUID = 1;

// Assign unique UUIDs to all DOM elements
function assignTopazUUIDs() {
  console.log('🏷️ Starting UUID assignment...');
  
  const allElements = document.body.querySelectorAll('*');
  let newUUIDs = 0;
  let existingUUIDs = 0;
  
  allElements.forEach(element => {
    // Only assign UUID if element doesn't already have one
    if (!element.hasAttribute('topaz-uuid')) {
      element.setAttribute('topaz-uuid', currTopazUUID.toString());
      currTopazUUID++;
      newUUIDs++;
    } else {
      existingUUIDs++;
      // Update currTopazUUID to be higher than existing UUIDs to avoid conflicts
      const existingUUID = parseInt(element.getAttribute('topaz-uuid'));
      if (existingUUID >= currTopazUUID) {
        currTopazUUID = existingUUID + 1;
      }
    }
  });
  
  console.log(`🏷️ UUID assignment complete: ${newUUIDs} new UUIDs assigned, ${existingUUIDs} existing UUIDs found`);
  console.log(`🏷️ Next available UUID: ${currTopazUUID}`);
}

function extractAndSendPageText() {
  // Ensure page is fully loaded before extracting text
  if (document.readyState !== 'complete') {
    console.log('⏳ Page not fully loaded, waiting...');
    window.addEventListener('load', () => {
      setTimeout(() => extractAndSendPageText(), 1000);
    });
    return;
  }
  
  // Additional check to ensure content is rendered
  if (!document.body || document.body.innerText.trim().length < 100) {
    console.log('⏳ Page content not ready, retrying...');
    setTimeout(() => extractAndSendPageText(), 2000);
    return;
  }
  
  const text = document.body.innerText;
  console.log('📄 Extracting text from fully loaded page:', text.length, 'characters');
  sendMessageToBackground({
    type: 'ANALYZE_TEXT',
    text: text,
    currentUrl: window.location.href,
    timestamp: Date.now()
  });
}


/**
 * Finds the most specific, visible element containing the search text.
 * @param {string} searchText
 * @returns {HTMLElement | null}
 */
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

/**
 * Generates a deep, recursive signature of an element's structure.
 * @param {HTMLElement} el The element to analyze.
 * @returns {string} A detailed structural signature.
 */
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

/**
 * Ascends the DOM and finds the ancestor with the highest "confidence score".
 * @param {HTMLElement} anchorElement The element to start from.
 * @returns {HTMLElement | null} The highest-scoring "card" element.
 */
function findCardAncestor(anchorElement) {
    let currentNode = anchorElement;
    let bestCandidate = null;
    let highestScore = 0;

    const maxDepth = 100; // Max levels to ascend.
    const minSiblings = 2; // Must have at least this many siblings to be considered a list.
    
    for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
        currentNode = currentNode.parentElement;
        if (currentNode.tagName === 'BODY') break;

        const parent = currentNode.parentElement;
        if (!parent) continue;

        const siblings = Array.from(parent.children).filter(c => c !== currentNode);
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
        // Don't even consider layers with less than 50% structural similarity.
        if (matchCount < 4) continue;

        // Calculate a confidence score.
        const siblingCountFactor = Math.min(siblings.length, 10) / 10; // Normalize sibling count (caps at 10)
        const confidenceScore = (matchPercentage * 0.7) + (siblingCountFactor * 0.3); // Weighted score

        // If this level has a higher confidence score, it's our new best candidate.
        if (confidenceScore > highestScore) {
            highestScore = confidenceScore;
            bestCandidate = currentNode;
        }
    }

    console.log(`Highest confidence score found: ${highestScore.toFixed(2)}`);
    return bestCandidate;
}


function hideContentByText(textArray) {
    console.log(`🔍 Starting "Structural-Analysis" algorithm for ${textArray.length} text strings:`, textArray);
    
    // Show confirmation dialog before proceeding
    const userConfirmed = confirm(`Topaz found ${textArray.length} startup/tech content items to hide. Do you want to proceed with hiding them?`);
    if (!userConfirmed) {
        console.log('❌ User cancelled content hiding');
        return 0;
    }
    
    let hiddenCount = 0;
    const processedElements = new Set();

    textArray.forEach((searchText, index) => {
        console.log(`🔍 Processing text ${index + 1}/${textArray.length}: "${searchText}"`);
        
        try {
            // Step 1: Find anchor element containing the text
            const anchorElement = findAnchorElement(searchText);
            if (!anchorElement) {
                console.warn(`❌ Could not find anchor element for text: "${searchText}"`);
                return;
            }
            console.log("✅ Found anchor element:", anchorElement);

            // Step 2: Find the best card ancestor using confidence scoring
            const cardElement = findCardAncestor(anchorElement);
            if (!cardElement) {
                console.warn(`❌ Could not identify a logical parent 'card' for text: "${searchText}"`);
                return;
            }
            console.log(`✅ Identified parent 'card' with highest confidence score:`, cardElement);

            // Step 3: Check if we've already processed this element
            if (processedElements.has(cardElement)) {
                console.log(`⚠️ Element already processed, skipping: "${searchText}"`);
                return;
            }
            processedElements.add(cardElement);

            // Step 4: Animate then DELETE the card from DOM
            cardElement.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
            cardElement.style.opacity = '0';
            cardElement.style.transform = 'scale(0.95)';
            
            setTimeout(() => { 
                // PERMANENTLY DELETE the element from the DOM
                if (cardElement.parentNode) {
                    cardElement.parentNode.removeChild(cardElement);
                } else {
                    cardElement.remove(); // Fallback method
                }
                console.log(`🗑️ Element permanently deleted from DOM for text: "${searchText}"`);
            }, 300);

            hiddenCount++;
            console.log(`✅ Successfully hidden element for text: "${searchText}"`);

        } catch (error) {
            console.error(`💥 Error processing text "${searchText}":`, error);
        }
    });

    console.log(`✅ Hiding complete: ${hiddenCount} elements hidden from ${textArray.length} text strings`);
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
      
      case 'EXTRACT_TEXT':
        console.log('🎹 Text extraction triggered from background');
        extractAndSendPageText();
        sendResponse({ success: true, message: 'Text extraction handled' });
        break;
        
      case 'HIDE_CONTENT_BY_TEXT':
        console.log('🗑️ Hiding content with text chunks:', message.textChunks);
        const hiddenCount = hideContentByText(message.textChunks);
        sendResponse({ 
          success: true, 
          message: 'Content hidden using text chunks',
          hiddenCount: hiddenCount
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

