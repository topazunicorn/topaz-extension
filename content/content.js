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

function extractAndSendDOM() {
  // First assign UUIDs to all elements
  assignTopazUUIDs();
  
  const rawHTML = document.body.outerHTML;
  console.log(rawHTML);
  sendMessageToBackground({
    type: 'ANALYZE_DOM_ELEMENTS',
    rawHTML: rawHTML,
    url: window.location.href,
    timestamp: Date.now()
  });
}

function hideElementsBySelectors(uuidList) {
  let hiddenCount = 0;
  const processedElements = new Set();
  
  console.log('🔍 Hiding elements with UUIDs:', uuidList);
  
  uuidList.forEach((uuid, index) => {
    console.log(`🔍 Processing UUID ${index + 1}:`, uuid);
    
    try {
      // Find element by topaz-uuid attribute
      const element = document.querySelector(`[topaz-uuid="${uuid}"]`);
      
      if (element && !processedElements.has(element)) {
        processedElements.add(element);
        
        console.log('✅ Found element to hide:', element.tagName, element.className, `UUID: ${uuid}`);
        
        // Add topaz-hidden class for identification
        element.classList.add('topaz-hidden');
        
        element.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        element.style.opacity = '0';
        element.style.transform = 'scale(0.98)';
        
        setTimeout(() => {
          element.style.display = 'none';
        }, 300);
        
        hiddenCount++;
      } else if (!element) {
        console.log('❌ No element found for UUID:', uuid);
      } else {
        console.log('⚠️ Element already processed for UUID:', uuid);
      }
      
    } catch (error) {
      console.error('💥 Error processing UUID:', uuid, error);
    }
  });
  console.log(`✅ Hiding complete: ${hiddenCount} elements hidden using ${uuidList.length} UUIDs`);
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

