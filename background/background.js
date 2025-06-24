
const API = {
  baseUrl: 'https://topaz-backend-611481283314.us-west1.run.app/', // Change this to your API base URL
  
  async fetchChunks(content) {
    const url = `${this.baseUrl}/fetch_chunks`;
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Chunks fetched successfully:', data);
      return { success: true, data };
      
    } catch (error) {
      console.error('💥 Chunk fetching failed:', error);
      return { success: false, error: error.message };
    }
  }
};

// Function to send read natural language message to a tab
function sendReadNaturalLanguageMessage(tabId) {
  chrome.tabs.sendMessage(tabId, {
    type: 'READ_NATURAL_LANGUAGE'
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.log("💭 Content script not ready on tab:", tabId);
    } else {
      console.log("✅ Natural language reading triggered on tab:", tabId);
    }
  });
}

// Listen for new tabs being created
chrome.tabs.onCreated.addListener((tab) => {
  console.log("🆕 New tab created:", tab.id);
  // Wait a moment for the page to start loading, then send message
  setTimeout(() => {
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      sendReadNaturalLanguageMessage(tab.id);
    }
  }, 1000);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
    console.log("🔄 Tab updated and loaded:", tabId, tab.url);
    sendReadNaturalLanguageMessage(tabId);
  }
});

// Listen for active tab changes (when user switches tabs)
chrome.tabs.onActivated.addListener((activeInfo) => {
  console.log("🎯 Tab activated:", activeInfo.tabId);
  
  // Get tab details and send message
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      sendReadNaturalLanguageMessage(activeInfo.tabId);
    }
  });
});

// Function to process natural language content and handle chunk removal
async function processNaturalLanguageContent(content, url, tabId) {
  console.log('🔍 Processing content from:', url);
  
  const result = await API.fetchChunks(content);
  console.log('API Result:', result);
  
  // If API returns chunks to remove
  if (result.success && result.data && result.data.chunks) {
    console.log('🗑️ Sending removal instructions for', result.data.chunks.length, 'chunks');
    
    // Send removal instructions to content script
    chrome.tabs.sendMessage(tabId, {
      type: 'REMOVE_CHUNKS',
      chunks: result.data.chunks
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('💭 Could not send removal instructions to tab:', tabId);
      } else {
        console.log('✅ Chunk removal instructions sent successfully:', response);
      }
    });
  } else if (result.success) {
    console.log('ℹ️ No chunks to remove from this page');
  } else {
    console.error('❌ API chunk fetching failed:', result.error);
  }
}

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('📨 Message received:', message);
  console.log('👤 From sender:', sender.tab ? `Tab ${sender.tab.id} (${sender.tab.url})` : 'Extension');
  
  switch (message.type) {
    case 'SCAN_CONTENT':
      console.log('🔍 Content received for chunk fetching from tab:', sender.tab?.id);
      console.log('📊 Content length:', message.text?.length, 'characters');
      
      // Call the dummy processing function
      processNaturalLanguageContent(
        message.text, 
        message.url || sender.tab?.url, 
        sender.tab?.id
      );
      
      sendResponse({ 
        success: true, 
        message: 'Content processed for chunk fetching',
        contentLength: message.text?.length 
      });
      break;
      
    default:
      sendResponse({ error: 'Unknown message type' });
  }
  
  return true;
});

