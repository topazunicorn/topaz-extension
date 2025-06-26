
const API = {
  baseUrl: 'http://localhost:8000', // Change this to your API base URL
  async fetchDistractingChunks(text, currentUrl) {
    const url = `${this.baseUrl}/fetch_chunks`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ html_text: text, currentUrl: currentUrl})
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      console.log('✅ Distracting chunks fetched successfully:', data);
      return { success: true, data };
      
    } catch (error) {
      console.error('💥 Chunk fetching failed:', error);
      return { success: false, error: error.message };
    }
  }
};  

// Function to trigger text extraction on a tab (only when fully loaded)
function triggerTextExtraction(tabId) {
  // Add a delay to ensure page is fully loaded and rendered
  setTimeout(() => {
    chrome.tabs.sendMessage(tabId, {
      type: 'EXTRACT_TEXT'
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.log("💭 Content script not ready on tab:", tabId);
      } else {
        console.log("✅ Text extraction triggered on tab:", tabId);
      }
    });
  }, 2000); // Wait 2 seconds after page complete status
}

// Listen for new tabs being created
chrome.tabs.onCreated.addListener((tab) => {
  console.log("🆕 New tab created:", tab.id);
  // Wait a moment for the page to start loading, then send message
  setTimeout(() => {
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      triggerTextExtraction(tab.id);
    }
  }, 1000);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
    console.log("🔄 Tab updated and loaded:", tabId, tab.url);
    triggerTextExtraction(tabId);
  }
});

// Listen for active tab changes (when user switches tabs)
chrome.tabs.onActivated.addListener((activeInfo) => {
  console.log("🎯 Tab activated:", activeInfo.tabId);
  
  // Get tab details and check if fully loaded before extracting
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://')) && tab.status === 'complete') {
      triggerTextExtraction(activeInfo.tabId);
    }
  });
});



// Function to process page text and handle content hiding
async function analyzePageText(text, url, tabId) {
  const result = await API.fetchDistractingChunks(text, url);
  if (result.success && result.data && result.data.chunks) {
    chrome.tabs.sendMessage(tabId, {
      type: 'HIDE_CONTENT_BY_TEXT',
      textChunks: result.data.chunks
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('💭 Could not send hide instructions to tab:', tabId);
      } else {
        console.log('✅ Content hide instructions sent successfully:', response);
      }
    });
  } else if (result.success) {
    console.log('ℹ️ No distracting content to hide from this page');
  } else {
    console.error('❌ API processing failed:', result.error);
  }
}

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('📨 Message received:', message);
  console.log('👤 From sender:', sender.tab ? `Tab ${sender.tab.id} (${sender.tab.url})` : 'Extension');
  
  switch (message.type) {
    case 'ANALYZE_TEXT':
      console.log('🔍 Raw text received for analysis from tab:', sender.tab?.id);
      console.log('📊 Text length received:', message.text?.length, 'characters');
      
      // Call the analysis function with page text
      analyzePageText(
        message.text, 
        message.currentUrl, 
        sender.tab?.id
      );
      
      sendResponse({ 
        success: true, 
        message: 'Page text sent for AI analysis',
        textLength: message.text?.length 
      });
      break;
      
    default:
      sendResponse({ error: 'Unknown message type' });
  }
  
  return true;
});

