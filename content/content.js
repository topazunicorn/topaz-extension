console.log('🚀 Topaz content script loaded on:', window.location.href);

function extractAndSendDOM() {
  const rawHTML = document.body.outerHTML;
  console.log('🔍 Raw HTML extracted, length:', rawHTML.length);
  sendMessageToBackground({
    type: 'ANALYZE_DOM_ELEMENTS',
    rawHTML: rawHTML,
    url: window.location.href,
    timestamp: Date.now()
  });
}

function hideElementsBySelectors(selectors) {
  let hiddenCount = 0;
  const processedElements = new Set();
  
  console.log('🔍 Hiding elements with selectors:', selectors);
  
  selectors.forEach((selector, index) => {
    console.log(`🔍 Processing selector ${index + 1}:`, selector);
    
    try {
      // Find all elements matching this selector
      const elements = document.querySelectorAll(selector);
      
      elements.forEach(element => {
        if (!processedElements.has(element)) {
          processedElements.add(element);
          
          console.log('✅ Found element to hide:', element.tagName, element.className);
          
          element.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
          element.style.opacity = '0';
          element.style.transform = 'scale(0.98)';
          
          setTimeout(() => {
            element.style.display = 'none';
          }, 300);
          
          hiddenCount++;
        } else {
          console.log('⚠️ Element already processed');
        }
      });
      
      if (elements.length === 0) {
        console.log('❌ No elements found for selector:', selector);
      }
      
    } catch (error) {
      console.error('💥 Invalid selector:', selector, error);
    }
  });
  
  console.log(`✅ Hiding complete: ${hiddenCount} elements hidden using ${selectors.length} selectors`);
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
      
      case 'EXTRACT_DOM_ELEMENTS':
        console.log('🎹 DOM extraction triggered from background');
        extractAndSendDOM();
        sendResponse({ success: true, message: 'DOM extraction handled' });
        break;
        
      case 'HIDE_ELEMENTS_BY_SELECTORS':
        console.log('🗑️ Hiding elements with selectors:', message.selectors);
        const hiddenCount = hideElementsBySelectors(message.selectors);
        sendResponse({ 
          success: true, 
          message: 'Elements hidden using selectors',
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

