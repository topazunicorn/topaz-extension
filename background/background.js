// Statistics tracking
let extensionEnabled = true;
let siteStats = {}; // Track stats per site hostname
let globalStats = {
  totalBlocked: 0,
  lastActivity: null,
};

// Initialize stats from storage
async function initializeStats() {
  try {
    const result = await chrome.storage.local.get([
      "topazSiteStats",
      "topazGlobalStats",
      "extensionEnabled",
    ]);

    if (result.extensionEnabled !== undefined) {
      extensionEnabled = result.extensionEnabled;
    }

    if (result.topazSiteStats) {
      siteStats = result.topazSiteStats;
    }

    if (result.topazGlobalStats) {
      globalStats = { ...globalStats, ...result.topazGlobalStats };
    }

    console.log("📊 Site stats initialized:", siteStats);
    console.log("📊 Global stats initialized:", globalStats);
    console.log("🔧 Extension enabled:", extensionEnabled);
  } catch (error) {
    console.error("💥 Error initializing stats:", error);
  }
}

// Save stats to storage
async function saveStats() {
  try {
    await chrome.storage.local.set({
      topazSiteStats: siteStats,
      topazGlobalStats: globalStats,
    });
    console.log("💾 Stats saved");
  } catch (error) {
    console.error("💥 Error saving stats:", error);
  }
}

// Update stats when content is blocked
async function updateBlockedStats(blockedCount = 1, url = null) {
  // Extract hostname from URL
  let hostname = "unknown";
  if (url) {
    try {
      hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    } catch (error) {
      console.error("💥 Error parsing URL for stats:", url, error);
    }
  }

  // Initialize site stats if needed
  if (!siteStats[hostname]) {
    siteStats[hostname] = {
      blockedOnSite: 0,
      lastActivity: null,
    };
  }

  // Update site and global stats
  siteStats[hostname].blockedOnSite += blockedCount;
  siteStats[hostname].lastActivity = new Date().toISOString();
  globalStats.totalBlocked += blockedCount;
  globalStats.lastActivity = new Date().toISOString();

  await saveStats();

  // Notify popup of stats update
  try {
    await chrome.runtime.sendMessage({
      type: "CONTENT_BLOCKED",
      hostname: hostname,
      siteStats: siteStats[hostname],
      globalStats: globalStats,
    });
  } catch (error) {
    // Popup might not be open, that's okay
    console.log("📱 Popup not available for stats update");
  }

  console.log("📈 Stats updated for", hostname, ":", siteStats[hostname]);
}

// Initialize stats when background script starts
initializeStats();

// Site configuration
let siteConfigs = [];

// Load site configurations from config.json
async function loadSiteConfigs() {
  try {
    const response = await fetch(chrome.runtime.getURL('config.json'));
    siteConfigs = await response.json();
    console.log('📋 Site configurations loaded:', siteConfigs);
  } catch (error) {
    console.error('💥 Error loading site configurations:', error);
    // Fallback to default YouTube config
    siteConfigs = [{
      url: "youtube.com",
      tagsToWatch: ["ytd-rich-item-renderer"],
      tagsToCollapse: ["ytd-rich-section-renderer", "ytd-item-section-renderer"]
    }];
  }
}

// Find appropriate config for a given URL
function getConfigForUrl(url) {
  if (!url) return null;
  
  try {
    const hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    
    // Find config where the hostname matches or is a subdomain
    const config = siteConfigs.find(config => {
      return hostname === config.url || hostname.endsWith('.' + config.url);
    });
    
    console.log(`📋 Config for ${hostname}:`, config);
    return config;
  } catch (error) {
    console.error('💥 Error finding config for URL:', url, error);
    return null;
  }
}

// Send configuration to content script
function sendConfigToTab(tabId, config) {
  return new Promise((resolve) => {
    if (!config) {
      console.log(`📋 No config found for tab ${tabId}, using defaults`);
      resolve(true);
      return;
    }
    
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "SET_CONFIG",
        config: config
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.log(`💭 Could not send config to tab ${tabId}:`, chrome.runtime.lastError.message);
          resolve(false);
        } else {
          console.log(`✅ Config sent successfully to tab ${tabId}:`, response);
          resolve(true);
        }
      }
    );
  });
}

// Initialize configurations when background script starts
loadSiteConfigs();

const API = {
  baseUrl: "http://localhost:8000", // Change this to your API base URL
  async fetchDistractingChunks(text, currentUrl) {
    const url = `${this.baseUrl}/fetch_chunks`;
    
    // DEBUG: Log request data
    console.log('🔤 API REQUEST - fetchDistractingChunks:', {
      url: url,
      currentUrl: currentUrl,
      textLength: text.length,
      textPreview: text.substring(0, 200) + '...',
      fullText: text // Log full text for debugging
    });
    
    try {
      const requestBody = { 
        html_text: text, 
        currentUrl: currentUrl
      };
      console.log('📤 Request body:', JSON.stringify(requestBody, null, 2));
      
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();

      return { success: true, data };
    } catch (error) {
      console.error('💥 Chunk fetching failed:', error);
      console.error('💥 Error details:', {
        message: error.message,
        stack: error.stack
      });
      return { success: false, error: error.message };
    }
  },
};

// Track tab URLs to detect navigation
const tabUrls = new Map();

// Allowed websites for content filtering
const ALLOWED_WEBSITES = [
  "youtube.com",
  "twitter.com",
  "x.com", // Twitter's new domain
  "reddit.com",
  "linkedin.com",
  "tiktok.com",
  "instagram.com",
  "threads.net",
  "facebook.com",
];

// Check if URL is from an allowed website
function isAllowedWebsite(url) {
  if (!url) return false;

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    // Remove 'www.' prefix if present
    const cleanHostname = hostname.replace(/^www\./, "");

    return ALLOWED_WEBSITES.some((allowedSite) => {
      // Check if hostname matches exactly or is a subdomain
      return (
        cleanHostname === allowedSite ||
        cleanHostname.endsWith("." + allowedSite)
      );
    });
  } catch (error) {
    console.error("💥 Error parsing URL:", url, error);
    return false;
  }
}

// Function to trigger initial extraction with retry logic
function triggerInitialExtractionWithRetry(
  tabId,
  maxRetries = 9999,
  delay = 100,
) {
  let attempts = 0;

  function attemptExtraction() {
    attempts++;
    console.log(
      `🔄 Attempt ${attempts}/${maxRetries} to trigger initial extraction on tab ${tabId}`,
    );

    // First check if the tab still exists and is in a good state
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError) {
        console.log(`❌ Tab ${tabId} no longer exists or accessible`);
        return;
      }

      // Check if tab is fully loaded
      if (tab.status !== "complete") {
        console.log(`⏳ Tab ${tabId} status: ${tab.status}, waiting...`);
        if (attempts < maxRetries) {
          setTimeout(attemptExtraction, delay);
        } else {
          console.log(`⚠️ Max retries reached for tab ${tabId}, giving up`);
        }
        return;
      }

      // Check if website is allowed
      if (!isAllowedWebsite(tab.url)) {
        console.log(`🚫 Tab ${tabId} is not on an allowed website: ${tab.url}`);
        return;
      }

      // Tab is complete and on allowed website, first send config then trigger extraction
      const config = getConfigForUrl(tab.url);
      
      // Send configuration first
      sendConfigToTab(tabId, config).then((configSent) => {
        // Then send initial extraction message
        chrome.tabs.sendMessage(
          tabId,
          {
            type: "INITIAL_EXTRACTION",
          },
          (response) => {
            if (chrome.runtime.lastError) {
              console.log(
                `💭 Content script not ready on tab ${tabId}, attempt ${attempts}/${maxRetries}`,
              );

              // If content script isn't ready yet, retry
              if (attempts < maxRetries) {
                setTimeout(attemptExtraction, delay);
              } else {
                console.log(
                  `⚠️ Max retries reached for tab ${tabId}, content script never became ready`,
                );
              }
            } else {
              console.log(
                `✅ Initial extraction triggered successfully on tab ${tabId} after ${attempts} attempts`,
              );
            }
          },
        );
      });
    });
  }
  attemptExtraction();
}



// Function to reset state on tab
function resetTabState(tabId) {
  chrome.tabs.sendMessage(
    tabId,
    {
      type: "RESET_STATE",
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.log(
          `💭 Could not reset state on tab ${tabId} (tab may be closing)`,
        );
      } else {
        console.log(`✅ State reset successfully on tab ${tabId}`);
      }
    },
  );
}

// Listen for new tabs being created
chrome.tabs.onCreated.addListener((tab) => {
  console.log("🆕 New tab created:", tab.id);
  if (
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    if (isAllowedWebsite(tab.url)) {
      tabUrls.set(tab.id, tab.url);
      triggerInitialExtractionWithRetry(tab.id);
    } else {
      console.log(
        `🚫 New tab ${tab.id} is not on an allowed website: ${tab.url}`,
      );
    }
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    changeInfo.status === "complete" &&
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    console.log("🔄 Tab updated and loaded:", tabId, tab.url);

    if (!isAllowedWebsite(tab.url)) {
      console.log(
        `🚫 Tab ${tabId} updated but not on an allowed website: ${tab.url}`,
      );
      // Clean up tracking for non-allowed sites
      tabUrls.delete(tabId);
      return;
    }

    // Check if URL changed (navigation) or first time seeing this tab
    const previousUrl = tabUrls.get(tabId);
    if (!previousUrl) {
      // First time seeing this tab with an allowed URL
      console.log("🆕 First time seeing tab with allowed URL, triggering initial extraction");
      tabUrls.set(tabId, tab.url);
      triggerInitialExtractionWithRetry(tabId);
    } else if (previousUrl !== tab.url) {
      // URL changed to a different allowed site
      console.log(
        "🌐 URL changed from", previousUrl, "to", tab.url, "- resetting state and triggering initial extraction",
      );
      resetTabState(tabId);
      tabUrls.set(tabId, tab.url);
      setTimeout(() => {
        triggerInitialExtractionWithRetry(tabId);
      }, 1000);
    } else {
      // Same URL, just reloaded - still trigger extraction for fresh content
      console.log("🔄 Same URL reloaded, triggering initial extraction");
      resetTabState(tabId);
      setTimeout(() => {
        triggerInitialExtractionWithRetry(tabId);
      }, 1000);
    }
  }
});


// Function to process page text and handle content hiding
async function analyzePageText(text, url, tabId) {
  // Check if extension is enabled
  if (!extensionEnabled) {
    console.log("🚫 Extension disabled, skipping analysis");
    return;
  }
  console.log('🔍 ANALYZE PAGE TEXT - Starting analysis:', {
    tabId: tabId,
    url: url,
    textLength: text.length,
    textSample: text.substring(0, 500) + '...'
  });

  const result = await API.fetchDistractingChunks(text, url);
  
  console.log('📊 ANALYZE PAGE TEXT - API Result:', {
    success: result.success,
    hasData: !!result.data,
    hasChunks: !!(result.data && result.data.chunks),
    chunksCount: result.data && result.data.chunks ? result.data.chunks.length : 0,
    error: result.error
  });
  
  if (result.success && result.data && result.data) {
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "HIDE_CONTENT_BY_TEXT",
        videoAnalysis: result.data,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.log("💭 Could not send hide instructions to tab:", tabId);
        } else {
          console.log(
            "✅ Content mark instructions sent successfully:",
            response,
          );
          // Update stats when content is successfully marked
          const markedCount = response?.markedCount || 0;
          if (markedCount > 0) {
            updateBlockedStats(markedCount, url);
          }
          

        }
      },
    );

  } else if (result.success) {
    console.log("ℹ️ No distracting content to hide from this page");
  } else {
    console.error("❌ API processing failed:", result.error);
  }
}

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("📨 Message received:", message);
  console.log(
    "👤 From sender:",
    sender.tab ? `Tab ${sender.tab.id} (${sender.tab.url})` : "Extension",
  );

  switch (message.type) {
    case 'ANALYZE_PAGE_TEXT':
      console.log('🔍 Raw text received for analysis from tab:', sender.tab?.id);
      console.log('📊 Text length received:', message.pageText?.length, 'characters');
      console.log('🌐 Current URL:', sender.tab?.url);
      console.log('📝 First 500 chars of text:', message.pageText?.substring(0, 500) + '...');
      
      // Call the analysis function with page text
      analyzePageText(
        message.pageText, 
        sender.tab?.url, 
        sender.tab?.id
      );

      sendResponse({
        success: true,
        message: "Page text sent for AI analysis",
        textLength: message.pageText?.length,
      });
      break;



    case "EXTENSION_TOGGLED":
      console.log("🔄 Extension toggled:", message.enabled);
      extensionEnabled = message.enabled;
      // Save to storage
      chrome.storage.local.set({ extensionEnabled: extensionEnabled });
      sendResponse({
        success: true,
        message: `Extension ${extensionEnabled ? "enabled" : "disabled"}`,
        enabled: extensionEnabled,
      });
      break;

    case "GET_STATS":
      console.log("📊 Stats requested by popup");
      // Get current tab to determine site stats
      chrome.tabs
        .query({ active: true, currentWindow: true })
        .then((tabs) => {
          let currentSiteStats = { blockedOnSite: 0, lastActivity: null };
          let hostname = "unknown";

          if (tabs[0] && tabs[0].url) {
            try {
              hostname = new URL(tabs[0].url).hostname
                .toLowerCase()
                .replace(/^www\./, "");
              currentSiteStats = siteStats[hostname] || currentSiteStats;
            } catch (error) {
              console.error("💥 Error parsing current tab URL:", error);
            }
          }

          sendResponse({
            success: true,
            siteStats: currentSiteStats,
            globalStats: globalStats,
            enabled: extensionEnabled,
            hostname: hostname,
          });
        })
        .catch((error) => {
          console.error("💥 Error getting current tab for stats:", error);
          sendResponse({
            success: true,
            siteStats: { blockedOnSite: 0, lastActivity: null },
            globalStats: globalStats,
            enabled: extensionEnabled,
            hostname: "unknown",
          });
        });
      return true; // Keep message channel open for async response
      break;
    default:
      sendResponse({ error: "Unknown message type" });
  }

  return true;
});
