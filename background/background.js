
const API = {
  baseUrl: 'https://topaz-backend-611481283314.us-west1.run.app/', // Change this to your API base URL
  async fetchTags(content) {
    const url = `${this.baseUrl}/fetch_tags`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ html_text: content })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      console.log('✅ Tags fetched successfully:', data);
      return { success: true, data };
      
    } catch (error) {
      console.error('💥 Tag fetching failed:', error);
      return { success: false, error: error.message };
    }
  }
};

// Function to trigger DOM extraction on a tab
function triggerDOMExtraction(tabId) {
  chrome.tabs.sendMessage(tabId, {
    type: 'EXTRACT_DOM_ELEMENTS'
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.log("💭 Content script not ready on tab:", tabId);
    } else {
      console.log("✅ DOM extraction triggered on tab:", tabId);
    }
  });
}

// Listen for new tabs being created
chrome.tabs.onCreated.addListener((tab) => {
  console.log("🆕 New tab created:", tab.id);
  // Wait a moment for the page to start loading, then send message
  setTimeout(() => {
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      triggerDOMExtraction(tab.id);
    }
  }, 1000);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
    console.log("🔄 Tab updated and loaded:", tabId, tab.url);
    triggerDOMExtraction(tabId);
  }
});

// Listen for active tab changes (when user switches tabs)
chrome.tabs.onActivated.addListener((activeInfo) => {
  console.log("🎯 Tab activated:", activeInfo.tabId);
  
  // Get tab details and send message
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      triggerDOMExtraction(activeInfo.tabId);
    }
  });
});



// Function to process raw HTML and handle element hiding
async function analyzeDOMElements(rawHTML, url, tabId) {
  const result = await API.fetchTags(rawHTML);
  if (result.success && result.data && result.data.selectors) {
    chrome.tabs.sendMessage(tabId, {
      type: 'HIDE_ELEMENTS_BY_SELECTORS',
      selectors: result.data.selectors
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('💭 Could not send hide instructions to tab:', tabId);
      } else {
        console.log('✅ Element hide instructions sent successfully:', response);
      }
    });
  } else if (result.success) {
    console.log('ℹ️ No elements to hide from this page');
  } else {
    console.error('❌ API processing failed:', result.error);
  }
}

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('📨 Message received:', message);
  console.log('👤 From sender:', sender.tab ? `Tab ${sender.tab.id} (${sender.tab.url})` : 'Extension');
  
  switch (message.type) {
    case 'ANALYZE_DOM_ELEMENTS':
      console.log('🔍 Raw HTML received for analysis from tab:', sender.tab?.id);
      console.log('📊 HTML length received:', message.rawHTML?.length, 'characters');
      
      // Call the analysis function with raw HTML
      analyzeDOMElements(
        message.rawHTML, 
        message.url || sender.tab?.url, 
        sender.tab?.id
      );
      
      sendResponse({ 
        success: true, 
        message: 'Raw HTML sent for AI analysis',
        htmlLength: message.rawHTML?.length 
      });
      break;
      
    default:
      sendResponse({ error: 'Unknown message type' });
  }
  
  return true;
});

