console.log('🚀 Topaz content script loaded on:', window.location.href);

let isInitialized = false;

// Initialize the content script
function initializeTopaz() {
  if (isInitialized) return;
  
  console.log('🔧 Initializing Topaz content script...');
  
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupTopaz);
  } else {
    setupTopaz();
  }
  
  isInitialized = true;
}

// Main setup function
function setupTopaz() {
  setupMessageListener();
  setupKeyboardShortcuts();
}

// Function that gets called when tab changes occur
function readNaturalLanguage() {
  const text = document.body.innerText;
  
  // Send the extracted text to background script
  sendMessageToBackground({
    type: 'SCAN_CONTENT',
    text: text,
    url: window.location.href,
    timestamp: Date.now()
  });
}

function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('📨 Message received:', message);
    
    switch (message.type) {
      
      case 'READ_NATURAL_LANGUAGE':
        console.log('🎹 Keyboard shortcut triggered from background');
        readNaturalLanguage();
        sendResponse({ success: true, message: 'Read natural language handled' });
        break;
        
      case 'REMOVE_CHUNKS':
        console.log('🗑️ Removing chunks:', message.chunks);
        const removedCount = removeMatchingChunks(message.chunks);
        sendResponse({ 
          success: true, 
          message: 'Chunks processed',
          removedCount: removedCount
        });
        break;
        
      default:
        console.warn('❓ Unknown message type:', message.type);
        sendResponse({ error: 'Unknown message type' });
    }
    
    return true; // Keep message channel open for async response
  });
}

// Send message to background
function sendMessageToBackground(message) {
  chrome.runtime.sendMessage(message).catch(error => {
    console.error('💥 Error sending message to background:', error);
  });
}

// Setup keyboard shortcuts for undo functionality
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl+Shift+U to show hidden content
    if (e.ctrlKey && e.shiftKey && e.key === 'U') {
      showHiddenContent();
    }
  });
}

// Main function to remove matching chunks
function removeMatchingChunks(chunks) {
  let removedCount = 0;
  const processedContainers = new Set(); // Avoid processing same container twice
  
  chunks.forEach((chunk, index) => {
    console.log(`🔍 Searching for chunk ${index + 1}:`, chunk.text?.substring(0, 100) + '...');
    
    const container = findContentContainer(document.body, chunk);
    
    if (container && !processedContainers.has(container)) {
      processedContainers.add(container);
      console.log('✅ Found container:', container.tagName, container.className);
      
      // Add data attribute to track what was hidden
      container.setAttribute('data-topaz-hidden', 'true');
      container.setAttribute('data-topaz-reason', chunk.reason || 'Distracting content');
      
      // Smooth hide animation
      container.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      container.style.opacity = '0';
      container.style.transform = 'scale(0.98)';
      
      setTimeout(() => {
        // Hide instead of remove to allow undo
        container.style.display = 'none';
        console.log('🗑️ Container hidden successfully');
      }, 300);
      
      removedCount++;
    } else if (container) {
      console.log('⚠️ Container already processed');
    } else {
      console.log('❌ No suitable container found for chunk:', chunk.text?.substring(0, 50) + '...');
    }
  });
  
  console.log(`✅ Removal complete: ${removedCount}/${chunks.length} containers hidden`);
  return removedCount;
}

// Find the best container element to hide for a given chunk
function findContentContainer(root, chunk) {
  if (!chunk || !chunk.text) return null;
  
  // First, find all text nodes that match our chunk
  const matchingNodes = findAllTextMatches(root, chunk.text);
  if (matchingNodes.length === 0) return null;
  
  // For each match, find the best container
  const containers = matchingNodes.map(node => ({
    container: findBestContainer(node),
    score: 0
  }));
  
  // Score and return the best container
  containers.forEach(item => {
    item.score = scoreContainer(item.container, chunk.text);
  });
  
  containers.sort((a, b) => b.score - a.score);
  return containers[0]?.container || null;
}

// Find all text nodes that match the chunk
function findAllTextMatches(root, chunkText) {
  const matches = [];
  const normalizedChunk = normalizeForMatching(chunkText);
  
  // Create a more lenient word-based matcher
  const chunkWords = normalizedChunk.split(/\s+/).filter(w => w.length > 2);
  const minWords = Math.max(3, Math.floor(chunkWords.length * 0.6)); // At least 60% of words
  
  // Helper function to check if text contains any matching words (for pruning)
  function hasAnyMatchingWords(text) {
    const textWords = normalizeForMatching(text).split(/\s+/).filter(w => w.length > 2);
    return chunkWords.some(word => 
      textWords.some(textWord => 
        textWord.includes(word) || word.includes(textWord)
      )
    );
  }
  
  // Helper function to check if text has enough matching words (for final matching)
  function hasEnoughMatchingWords(text) {
    const textWords = normalizeForMatching(text).split(/\s+/).filter(w => w.length > 2);
    const matchingWords = chunkWords.filter(word => 
      textWords.some(textWord => 
        textWord.includes(word) || word.includes(textWord)
      )
    );
    return matchingWords.length >= minWords;
  }
  
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        // Skip scripts/styles entirely
        if (node.nodeType === 1 && (node.tagName === 'SCRIPT' || node.tagName === 'STYLE')) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // For element nodes, check if subtree contains ANY matching words
        if (node.nodeType === 1) {
          const elementText = node.innerText || '';
          
          // PRUNING: If element contains zero matching words, skip entire subtree
          if (!hasAnyMatchingWords(elementText)) {
            return NodeFilter.FILTER_REJECT; // Skip this entire subtree
          }
          
          return NodeFilter.FILTER_SKIP; // Continue to children, but don't process this element
        }
        
        // For text nodes, skip if empty
        if (node.nodeType === 3 && !node.textContent.trim()) {
          return NodeFilter.FILTER_SKIP;
        }
        
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );
  
  while (walker.nextNode()) {
    const node = walker.currentNode;
    
    // Only process text nodes for final matching
    if (node.nodeType === 3) {
      const nodeText = node.textContent;
      
      if (hasEnoughMatchingWords(nodeText)) {
        matches.push(node);
      }
    }
  }
  
  return matches;
}

// Find the best container element for hiding content
function findBestContainer(textNode) {
  let current = textNode.parentElement;
  let bestContainer = current;
  let lastSemanticBlock = current;
  
  const semanticBlocks = new Set([
    'ARTICLE', 'SECTION', 'DIV', 'ASIDE', 'NAV', 'MAIN',
    'HEADER', 'FOOTER', 'BLOCKQUOTE', 'FIGURE', 'LI'
  ]);
  
  const contentContainers = new Set([
    'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE', 'TD', 'TH'
  ]);
  
  while (current && current !== document.body) {
    const tag = current.tagName;
    
    // If we hit a major semantic block, this is likely our container
    if (semanticBlocks.has(tag)) {
      lastSemanticBlock = current;
      
      // Check if this element has reasonable size for a content block
      const rect = current.getBoundingClientRect();
      const hasReasonableSize = rect.width > 100 && rect.height > 50;
      
      // Check if it has a reasonable amount of text content
      const textLength = current.innerText.length;
      const hasEnoughContent = textLength > 50 && textLength < 5000;
      
      if (hasReasonableSize && hasEnoughContent) {
        bestContainer = current;
        
        // Don't go higher than necessary semantic blocks
        if (['ARTICLE', 'SECTION', 'MAIN'].includes(tag)) {
          break;
        }
      }
    }
    
    // If we hit a content container, mark it but keep looking
    if (contentContainers.has(tag)) {
      if (!bestContainer || bestContainer === current.parentElement) {
        bestContainer = current;
      }
    }
    
    current = current.parentElement;
  }
  
  return bestContainer || lastSemanticBlock;
}

// Score how well a container matches our criteria
function scoreContainer(container, chunkText) {
  if (!container) return 0;
  
  let score = 0;
  const containerText = normalizeForMatching(container.innerText);
  const chunkNormalized = normalizeForMatching(chunkText);
  
  // Prefer containers where chunk is a significant portion of the content
  const chunkRatio = chunkNormalized.length / containerText.length;
  if (chunkRatio > 0.3 && chunkRatio < 0.9) {
    score += 50;
  } else if (chunkRatio >= 0.9) {
    score += 30; // Too exact might be too granular
  }
  
  // Prefer semantic content containers
  const tag = container.tagName;
  const preferredTags = {
    'ARTICLE': 40,
    'SECTION': 35,
    'DIV': 20,
    'ASIDE': 30,
    'BLOCKQUOTE': 25,
    'P': 15,
    'LI': 15
  };
  score += preferredTags[tag] || 0;
  
  // Check for common content indicators
  const classList = Array.from(container.classList).join(' ').toLowerCase();
  const id = container.id.toLowerCase();
  const indicators = ['post', 'article', 'content', 'entry', 'story', 'item', 'card'];
  
  if (indicators.some(ind => classList.includes(ind) || id.includes(ind))) {
    score += 20;
  }
  
  // Penalty for containers that are too large (might hide too much)
  const rect = container.getBoundingClientRect();
  if (rect.height > window.innerHeight * 0.8) {
    score -= 20;
  }
  
  return score;
}

// Normalize text for matching (less aggressive than before)
function normalizeForMatching(text) {
  if (!text) return '';
  
  return String(text)
    .toLowerCase()
    .replace(/[\r\n\t]+/g, ' ')  // Replace newlines and tabs with space
    .replace(/\s+/g, ' ')         // Collapse multiple spaces
    .trim();
}

// Show all hidden content (undo functionality)
function showHiddenContent() {
  const hidden = document.querySelectorAll('[data-topaz-hidden="true"]');
  hidden.forEach(element => {
    element.style.display = '';
    element.style.opacity = '1';
    element.style.transform = 'scale(1)';
    element.removeAttribute('data-topaz-hidden');
    element.removeAttribute('data-topaz-reason');
  });
  console.log(`👁️ Restored ${hidden.length} hidden elements`);
}

// Start the content script
initializeTopaz(); 