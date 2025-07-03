
let extensionEnabled = true;

const API = {
  baseUrl: "http://localhost:8000",
  async fetchDistractingChunks(gridStructure, currentUrl) {
    const url = `${this.baseUrl}/fetch_chunks`;
    try {
      const requestBody = {
        gridStructure: gridStructure,
        currentUrl: currentUrl,
      };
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
      return { success: false, error: error.message };
    }
  },

  async fetchBetterSearchResults(gridStructure, currentUrl) {
    const url = `${this.baseUrl}/fetch_search_results`;

    // SEARCH PIPELINE: Log search request
    console.log("🔍 SEARCH API REQUEST:", {
      searchQuery: gridStructure.searchQuery,
      url: currentUrl,
      totalGrids: gridStructure.totalGrids,
    });

    try {
      const requestBody = {
        gridStructure: gridStructure,
        currentUrl: currentUrl,
      };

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

      // SEARCH PIPELINE: Log search response
      console.log("📊 SEARCH API RESPONSE:", {
        success: true,
        instructionsCount: data?.length || 0,
      });

      return { success: true, data };
    } catch (error) {
      console.log("❌ SEARCH API ERROR:", error.message);
      return { success: false, error: error.message };
    }
  },
};
// Site configuration
let siteConfigs = [];

// Load site configurations from config.json
async function loadSiteConfigs() {
  try {
    const response = await fetch(chrome.runtime.getURL("config.json"));
    const rawConfigs = await response.json();

    // Convert object to array format for easier searching
    siteConfigs = Object.keys(rawConfigs).map((key) => ({
      ...rawConfigs[key],
      configKey: key,
    }));

    console.log("🔧 CONFIGS LOADED:", {
      totalConfigs: siteConfigs.length,
      configKeys: Object.keys(rawConfigs),
      configs: siteConfigs,
    });
  } catch (error) {
    console.log("❌ CONFIG LOADING ERROR:", error.message);
  }
}

// Find appropriate config for a given URL
function getConfigForUrl(url) {
  if (!url) return null;

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = urlObj.pathname.toLowerCase();
    console.log("🔍 URL:", {
      hostname: hostname,
      pathname: pathname,
      url: url,
    });

    // Check if it's YouTube search results page
    if (
      (hostname === "youtube.com" || hostname.endsWith(".youtube.com")) &&
      pathname.startsWith("/results")
    ) {
      // DEBUG: Log available configs
      console.log("🔍 AVAILABLE CONFIGS:", {
        totalConfigs: siteConfigs.length,
        configUrls: siteConfigs.map((c) => c.url),
        siteConfigs: siteConfigs,
      });

      // Find the search results config
      const searchConfig = siteConfigs.find(
        (config) => config.url === "youtube.com/results",
      );

      console.log("🔍 SEARCH CONFIG LOOKUP:", {
        searchingFor: "youtube.com/results",
        foundConfig: searchConfig,
        configExists: !!searchConfig,
      });

      if (searchConfig) {
        // SEARCH PIPELINE: Log search config selection
        console.log("🔍 SEARCH CONFIG SELECTED:", {
          url: url,
          configCommand: searchConfig.command,
          configUrl: searchConfig.url,
        });
        return searchConfig;
      } else {
        console.log("❌ SEARCH CONFIG NOT FOUND for youtube.com/results");
      }
    }

    // For everything else, find config by hostname
    const config = siteConfigs.find((siteConfig) => {
      const configUrl = siteConfig.url.toLowerCase();
      // Only match configs that are just hostnames (no paths)
      if (!configUrl.includes("/")) {
        return hostname === configUrl || hostname.endsWith("." + configUrl);
      }
      return false;
    });

    return config;
  } catch (error) {
    return null;
  }
}

loadSiteConfigs();

chrome.storage.local.get(["extensionEnabled"], (result) => {
  extensionEnabled =
    result.extensionEnabled !== undefined ? result.extensionEnabled : true;
  listenersActive = extensionEnabled;
  console.log("🔧 EXTENSION STATE LOADED:", {
    enabled: extensionEnabled,
    listenersActive: listenersActive,
  });
});

async function updateStats(blockedCount, currentUrl) {
  if (!currentUrl || blockedCount <= 0) return;

  try {
    const url = new URL(currentUrl);
    const hostname = url.hostname.replace(/^www\./, "");

    // Update site-specific stats
    const siteStorageKey = `topaz_stats_${hostname}`;
    const siteResult = await chrome.storage.local.get([siteStorageKey]);
    const siteStats = siteResult[siteStorageKey] || {
      blockedToday: 0,
      hostname: hostname,
    };

    siteStats.blockedToday += blockedCount;
    siteStats.lastActivity = new Date().toISOString();

    // Update global stats
    const globalResult = await chrome.storage.local.get(["topazGlobalStats"]);
    const globalStats = globalResult.topazGlobalStats || {
      totalBlocked: 0,
      sitesFiltered: 0,
    };

    globalStats.totalBlocked += blockedCount;
    globalStats.lastActivity = new Date().toISOString();

    // Save both stats
    await chrome.storage.local.set({
      [siteStorageKey]: siteStats,
      topazGlobalStats: globalStats,
    });

    console.log("📊 STATS UPDATED:", {
      hostname: hostname,
      blockedThisTime: blockedCount,
      siteTotal: siteStats.blockedToday,
      globalTotal: globalStats.totalBlocked,
    });
  } catch (error) {
    console.log("❌ STATS UPDATE ERROR:", error.message);
  }
}

// Track listener state
let listenersActive = true;

// Allowed websites for content filtering
const ALLOWED_WEBSITES = [
  "youtube.com",
  "twitter.com",
  "x.com",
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
    return false;
  }
}

const tabUrls = new Map();

// Initialize a tab with retry logic for when content script isn't ready
function initializeTabWithRetry(tabId, config, url, maxRetries = 5, delay = 500, attempt = 1) {
  console.log(`🔄 INITIALIZE ATTEMPT ${attempt}/${maxRetries}:`, {
    tabId: tabId,
    url: url,
    config: config ? config.configKey : 'no config'
  });

  chrome.tabs.sendMessage(tabId, {
    type: "Initialize",
    config: config
  }, response => {
    if (chrome.runtime.lastError) {
      const isContentScriptNotReady = chrome.runtime.lastError.message.includes("Receiving end does not exist");
      
      console.log(`❌ INITIALIZE ATTEMPT ${attempt} FAILED:`, {
        tabId: tabId,
        url: url,
        error: chrome.runtime.lastError.message,
        isContentScriptNotReady: isContentScriptNotReady,
        willRetry: isContentScriptNotReady && attempt < maxRetries
      });

      // Retry if content script not ready and we haven't exceeded max retries
      if (isContentScriptNotReady && attempt < maxRetries) {
        console.log(`⏳ RETRYING IN ${delay}ms...`);
        setTimeout(() => {
          initializeTabWithRetry(tabId, config, url, maxRetries, delay, attempt + 1);
        }, delay);
      } else {
        console.log(`💀 GIVING UP ON TAB ${tabId} AFTER ${attempt} ATTEMPTS`);
      }
    } else {
      console.log(`✅ INITIALIZE SUCCESS ON ATTEMPT ${attempt}:`, {
        tabId: tabId,
        url: url,
        response: response
      });
    }
  });
}

// Send URL_CHANGED message with retry logic for when content script isn't ready
function sendUrlChangedWithRetry(tabId, config, url, maxRetries = 10, delay = 500, attempt = 1) {
  console.log(`🔄 URL_CHANGED ATTEMPT ${attempt}/${maxRetries}:`, {
    tabId: tabId,
    url: url,
    config: config ? config.configKey : 'no config'
  });

  chrome.tabs.sendMessage(tabId, {
    type: "URL_CHANGED",
    config: config
  }, response => {
    if (chrome.runtime.lastError) {
      const isContentScriptNotReady = chrome.runtime.lastError.message.includes("Receiving end does not exist");
      
      console.log(`❌ URL_CHANGED ATTEMPT ${attempt} FAILED:`, {
        tabId: tabId,
        url: url,
        error: chrome.runtime.lastError.message,
        isContentScriptNotReady: isContentScriptNotReady,
        willRetry: isContentScriptNotReady && attempt < maxRetries
      });

      // Retry if content script not ready and we haven't exceeded max retries
      if (isContentScriptNotReady && attempt < maxRetries) {
        console.log(`⏳ RETRYING URL_CHANGED IN ${delay}ms...`);
        setTimeout(() => {
          sendUrlChangedWithRetry(tabId, config, url, maxRetries, delay, attempt + 1);
        }, delay);
      } else {
        console.log(`💀 GIVING UP ON URL_CHANGED FOR TAB ${tabId} AFTER ${attempt} ATTEMPTS`);
      }
    } else {
      console.log(`✅ URL_CHANGED SUCCESS ON ATTEMPT ${attempt}:`, {
        tabId: tabId,
        url: url,
        response: response
      });
    }
  });
}

function sendMessageToAllTabs(message) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.url && isAllowedWebsite(tab.url)) {
        chrome.tabs.sendMessage(tab.id, message, (response) => {
          if (chrome.runtime.lastError) {
            // Ignore errors
          }
        });
      }
    });
  });
}

function initializeAllTabs() {
  console.log("🔄 INITIALIZING ALL TABS...");
  chrome.tabs.query({}, (tabs) => {
    const allowedTabs = tabs.filter(tab => tab.url && isAllowedWebsite(tab.url));
    console.log(`📊 FOUND ${allowedTabs.length} ALLOWED TABS:`, allowedTabs.map(t => t.url));
    
    allowedTabs.forEach((tab) => {
      const config = getConfigForUrl(tab.url);
      console.log(`📤 INITIALIZING TAB ${tab.id} WITH RETRY LOGIC`);
      
      // Use retry logic for Initialize messages
      initializeTabWithRetry(tab.id, config, tab.url);
    });
  });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Debug all tab updates first
  console.log("🔍 TAB UPDATE:", {
    tabId: tabId,
    url: tab.url,
    changeInfo: changeInfo,
    extensionEnabled: extensionEnabled,
    isAllowed: tab.url ? isAllowedWebsite(tab.url) : false
  });
  if (!extensionEnabled || !tab.url || !tab.url.startsWith("http")) {
    console.log("❌ EARLY EXIT: Extension disabled or invalid URL");
    return;
  }
  if (!isAllowedWebsite(tab.url)) {
    console.log("❌ EARLY EXIT: Not an allowed website");
    return;
  }

  const previousUrl = tabUrls.get(tabId);
  const urlHasChanged = previousUrl !== tab.url;
  
  // Only process during loading phase or when URL changes without loading
  if (changeInfo.status === "loading" || urlHasChanged) {
    // Determine navigation type
    let navigationType = "unknown";
    let isSameSite = false;
    if (!previousUrl) {
      navigationType = "new_tab";
    } else if (urlHasChanged) {
      try {
        const prevHostname = new URL(previousUrl).hostname;
        const currentHostname = new URL(tab.url).hostname;
        isSameSite = prevHostname === currentHostname;
        console.log("🔍 IS SAME SITE:", {
          previousUrl: previousUrl,
          currentUrl: tab.url,
          prevHostname: prevHostname,
          currentHostname: currentHostname,
          isSameSite: isSameSite
        });
        navigationType = isSameSite ? "same_site_navigation" : "cross_site_navigation";
      } catch (error) {
        navigationType = "cross_site_navigation"; 
      }
    } else {
      navigationType = "page_refresh";
    }
    console.log("🔍 NAVIGATION DETECTED:", {
      tabId: tabId,
      previousUrl: previousUrl,
      newUrl: tab.url,
      urlHasChanged: urlHasChanged,
      navigationType: navigationType,
      isSameSite: isSameSite,
      changeInfo: changeInfo
    });
    tabUrls.set(tabId, tab.url);
    const config = getConfigForUrl(tab.url);
    if (navigationType === "new_tab" || navigationType === "cross_site_navigation" || navigationType === "page_refresh") {
      console.log("📤 SENDING INITIALIZE MESSAGE:", {
        tabId: tabId,
        navigationType: navigationType,
        config: config ? config.configKey : 'no config'
      });
      
      // Use retry logic for Initialize messages
      initializeTabWithRetry(tabId, config, tab.url);
      
    } else if (navigationType === "same_site_navigation") {
      console.log("📤 SENDING URL_CHANGED MESSAGE:", {
        tabId: tabId,
        navigationType: navigationType,
        config: config ? config.configKey : 'no config'
      });
      
      sendUrlChangedWithRetry(tabId, config, tab.url);
    }
  }
});

async function analyzeSearchResults(gridStructure, url, tabId) {
  if (!extensionEnabled) {
    return;
  }
  const result = await API.fetchBetterSearchResults(gridStructure, url);
  if (result.success && result.data && Array.isArray(result.data)) {
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "HIDE_GRID_CHILDREN",
        gridInstructions: result.data,
      },
      (response) => {
        if (!chrome.runtime.lastError) {
          // SEARCH PIPELINE: Log successful filtering
          console.log("✅ SEARCH FILTERING COMPLETE:", {
            hiddenElements: response?.markedCount || 0,
          });
        }
      },
    );
  }
}

// Function to process grid structure and handle content hiding
async function analyzeGridStructure(gridStructure, url, tabId) {
  if (!extensionEnabled) {
    return;
  }
  const result = await API.fetchDistractingChunks(gridStructure, url);
  if (result.success && result.data && Array.isArray(result.data)) {
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "HIDE_GRID_CHILDREN",
        gridInstructions: result.data,
      },
      (response) => {
        // Silent success
      },
    );
  }
}

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case "GET_SEARCH_RESULTS":
      analyzeSearchResults(
        message.gridStructure,
        sender.tab?.url,
        sender.tab?.id,
      );
      sendResponse({
        success: true,
        message: "Search results analysis initiated",
      });
      break;
    case "ANALYZE_GRID_STRUCTURE":
      analyzeGridStructure(
        message.gridStructure,
        sender.tab?.url,
        sender.tab?.id,
      );
      sendResponse({
        success: true,
        message: "Grid structure sent for analysis",
      });
      break;
    case "CONTENT_BLOCKED":
      if (message.blockedCount && message.currentUrl) {
        updateStats(message.blockedCount, message.currentUrl);

        sendResponse({
          success: true,
          message: "Stats updated",
        });
      } else {
        sendResponse({
          success: false,
          message: "Missing required data for stats update",
        });
      }
      break;
    case "UNDO_BLOCK":
      console.log(`📨 BACKGROUND: Received UNDO_BLOCK message:`, message);
      if (message.elementId) {
        // Get current active tab since popup doesn't have sender.tab
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            console.log(
              `🎯 BACKGROUND: Sending UNHIDE_ELEMENT to tab ${tabs[0].id} for element ${message.elementId}`,
            );
            chrome.tabs.sendMessage(
              tabs[0].id,
              {
                type: "UNHIDE_ELEMENT",
                elementId: message.elementId,
              },
              (response) => {
                if (chrome.runtime.lastError) {
                  console.log(
                    `❌ BACKGROUND: Error sending unhide message:`,
                    chrome.runtime.lastError,
                  );
                  sendResponse({
                    success: false,
                    message: "Failed to unhide element",
                  });
                } else {
                  console.log(
                    `✅ BACKGROUND: Unhide response received:`,
                    response,
                  );
                  sendResponse({
                    success: true,
                    message: "Element unhidden successfully",
                  });
                }
              },
            );
          } else {
            console.log(`❌ BACKGROUND: No active tab found`);
            sendResponse({
              success: false,
              message: "No active tab found",
            });
          }
        });
      } else {
        console.log(`❌ BACKGROUND: Missing element ID:`, {
          elementId: message.elementId,
        });
        sendResponse({
          success: false,
          message: "Missing element ID",
        });
      }
      break;
    case "EXTENSION_TOGGLED":
      extensionEnabled = message.enabled;
      chrome.storage.local.set({ extensionEnabled: extensionEnabled });

      if (extensionEnabled) {
        // Extension enabled: activate listeners and initialize all tabs
        console.log("🟢 EXTENSION ENABLED - initializing all tabs");
        listenersActive = true;
        initializeAllTabs();
      } else {
        // Extension disabled: deactivate listeners and reset all tabs
        console.log("🔴 EXTENSION DISABLED - resetting all tabs");
        listenersActive = false;
        sendMessageToAllTabs({
          type: "DISABLE",
        });
      }

      sendResponse({
        success: true,
        message: `Extension ${extensionEnabled ? "enabled" : "disabled"}`,
        enabled: extensionEnabled,
      });
      break;
    default:
      sendResponse({ error: "Unknown message type" });
  }
  return true;
});
