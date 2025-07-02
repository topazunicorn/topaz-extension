let extensionEnabled = true;

const API = {
  baseUrl: "http://localhost:8000", // Change this to your API base URL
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

// Initialize configurations and extension state when background script starts
loadSiteConfigs();

// Load extension state from storage
chrome.storage.local.get(["extensionEnabled"], (result) => {
  extensionEnabled =
    result.extensionEnabled !== undefined ? result.extensionEnabled : true;
  listenersActive = extensionEnabled;

  console.log("🔧 EXTENSION STATE LOADED:", {
    enabled: extensionEnabled,
    listenersActive: listenersActive,
  });
});

// Stats tracking functions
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

// Track tab URLs to detect navigation
const tabUrls = new Map();

// Track listener state
let listenersActive = true;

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
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError) {
        return;
      }
      if (tab.status !== "complete") {
        if (attempts < maxRetries) {
          setTimeout(attemptExtraction, delay);
        }
        return;
      }

      if (!isAllowedWebsite(tab.url)) {
        return;
      }

      const config = getConfigForUrl(tab.url);

      chrome.tabs.sendMessage(
        tabId,
        {
          type: "Initialize",
          config: config,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            if (attempts < maxRetries) {
              setTimeout(attemptExtraction, delay);
            }
          }
        },
      );
    });
  }
  attemptExtraction();
}

// Send message to all content scripts
function sendMessageToAllTabs(message) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.url && isAllowedWebsite(tab.url)) {
        chrome.tabs.sendMessage(tab.id, message, (response) => {
          // Silent fail if content script not ready
          if (chrome.runtime.lastError) {
            // Ignore errors
          }
        });
      }
    });
  });
}

// Initialize all tabs with current configuration
function initializeAllTabs() {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.url && isAllowedWebsite(tab.url)) {
        const config = getConfigForUrl(tab.url);
        chrome.tabs.sendMessage(
          tab.id,
          {
            type: "Initialize",
            config: config,
          },
          (response) => {
            if (chrome.runtime.lastError) {
              // Ignore errors
            }
          },
        );
      }
    });
  });
}

// Listen for new tabs being created
chrome.tabs.onCreated.addListener((tab) => {
  if (!listenersActive || !extensionEnabled) return;

  if (
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    if (isAllowedWebsite(tab.url)) {
      tabUrls.set(tab.id, tab.url);
      triggerInitialExtractionWithRetry(tab.id);
    }
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!listenersActive || !extensionEnabled) return;

  if (
    changeInfo.status === "complete" &&
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    if (!isAllowedWebsite(tab.url)) {
      tabUrls.delete(tabId);
      return;
    }

    const previousUrl = tabUrls.get(tabId);
    if (!previousUrl) {
      tabUrls.set(tabId, tab.url);
      triggerInitialExtractionWithRetry(tabId);
    } else if (previousUrl !== tab.url) {
      tabUrls.set(tabId, tab.url);
      setTimeout(() => {
        triggerInitialExtractionWithRetry(tabId);
      }, 1000);
    } else {
      setTimeout(() => {
        triggerInitialExtractionWithRetry(tabId);
      }, 1000);
    }
  }
});

async function analyzeSearchResults(gridStructure, url, tabId) {
  if (!extensionEnabled) {
    return;
  }

  // SEARCH PIPELINE: Log search analysis start
  console.log("🔍 SEARCH ANALYSIS START:", {
    tabId: tabId,
    searchQuery: gridStructure.searchQuery,
    totalGrids: gridStructure.totalGrids,
  });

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
