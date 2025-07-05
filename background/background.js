import Auth from "./auth.js";
import API from "./api.js";

// Note: Search results now use the same analysis pipeline as regular content

/**************************************
 * INITIALIZATION & CONFIGURATION
 * Core setup, state and config loading
 **************************************/

// Extension state management
let extensionEnabled = true; // Default to enabled
const stagingWebsite = "34.38.31.126";

// Allowed websites for content filtering
const ALLOWED_WEBSITES = ["youtube.com"];

// Site configuration
let siteConfigs = [];
const tabUrls = new Map();
const tabCooldownMap = new Map(); // Track cooldown after same_site_navigation

// Load extension state from Chrome storage
async function loadExtensionState() {
  try {
    const result = await chrome.storage.local.get(['extensionEnabled']);
    extensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
  } catch (error) {
    extensionEnabled = true; // Default to enabled on error
  }
}

// Save extension state to Chrome storage
async function saveExtensionState() {
  try {
    await chrome.storage.local.set({ extensionEnabled });
  } catch (error) {
    // Silent fail
  }
}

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
  } catch (error) {
    // Silent fail
  }
}

// Find appropriate config for a given URL
function getConfigForUrl(url) {
  if (!url) return null;

  try {
    const urlObj = new URL(url);
    
    // Find matching config using regex patterns
    const config = siteConfigs.find((siteConfig) => {
      if (!siteConfig.urlPattern) {
        return false;
      }

      try {
        const regex = new RegExp(siteConfig.urlPattern);
        return regex.test(url);
      } catch (regexError) {
        return false;
      }
    });

    return config;
  } catch (error) {
    return null;
  }
}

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

// Initialize extension
loadSiteConfigs();
loadExtensionState();
Auth.init();


/**************************************
 * TAB MANAGEMENT & CONTENT EXTRACTION
 * Tab handling and content initialization
 **************************************/

// Enable a tab with retry logic - centralized function for all tab enabling
function enableTab(
  tabId,
  url = null,
  maxRetries = 10,
  delay = 500,
  attempt = 1,
) {
  // Get config for the tab's URL
  const config = url ? getConfigForUrl(url) : null;
  
  console.log(`🔄 ENABLE ATTEMPT ${attempt}/${maxRetries}:`, {
    tabId: tabId,
    url: url,
    config: config ? config.configKey : "no config",
  });

  chrome.tabs.sendMessage(
    tabId,
    {
      type: "ENABLE",
      config: config,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        const isContentScriptNotReady =
          chrome.runtime.lastError.message.includes(
            "Receiving end does not exist",
          );
        console.log(`❌ ENABLE ATTEMPT ${attempt} FAILED:`, {
          tabId: tabId,
          url: url,
          error: chrome.runtime.lastError.message,
          isContentScriptNotReady: isContentScriptNotReady,
          willRetry: isContentScriptNotReady && attempt < maxRetries,
        });
        if (isContentScriptNotReady && attempt < maxRetries) {
          console.log(`⏳ RETRYING IN ${delay}ms...`);
          setTimeout(() => {
            enableTab(
              tabId,
              url,
              maxRetries,
              delay,
              attempt + 1,
            );
          }, delay);
        } else {
          console.log(`💀 GIVING UP ON TAB ${tabId} AFTER ${attempt} ATTEMPTS`);
        }
      } else {
        console.log(`✅ ENABLE SUCCESS ON ATTEMPT ${attempt}:`, {
          tabId: tabId,
          url: url,
          response: response,
        });
      }
    },
  );
}

function sendMessageToAllTabs(message) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      chrome.tabs.sendMessage(tab.id, message);
    });
  });
}

function enableAllAllowedTabs() {
  chrome.tabs.query({}, (tabs) => {
    const allowedTabs = tabs.filter(
      (tab) => tab.url && isAllowedWebsite(tab.url),
    );

    allowedTabs.forEach((tab) => {
      enableTab(tab.id, tab.url);
    });
  });
}

/**************************************
 * CONTENT ANALYSIS & DATA PROCESSING
 * Core filtering and stats functionality
 **************************************/

// Function to process grid structure and handle content hiding
async function analyzeGridStructure(gridStructure, url, tabId) {
  console.log('[Topaz] API: analyzeGridStructure called:', {
    tabId: tabId,
    url: url,
    gridStructure: {
      totalGrids: gridStructure ? gridStructure.totalGrids : 0,
      hasGrids: gridStructure && gridStructure.grids && gridStructure.grids.length > 0,
      timestamp: gridStructure ? gridStructure.timestamp : null
    }
  });
  
  try {
    console.log('[Topaz] API: Calling API.fetchDistractingChunks...');
    const result = await API.fetchDistractingChunks(gridStructure, url);
    
    console.log('[Topaz] API: API response received:', {
      success: result.success,
      hasData: result.data && Array.isArray(result.data),
      dataLength: result.data ? result.data.length : 0,
      data: result.data,
      error: result.error
    });
    
    if (result.success && result.data && Array.isArray(result.data)) {
      console.log('[Topaz] API: Sending hide instructions to content script:', {
        tabId: tabId,
        instructionsCount: result.data.length,
        instructions: result.data
      });
      
      chrome.tabs.sendMessage(
        tabId,
        {
          type: "HIDE_GRID_CHILDREN",
          gridInstructions: result.data,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            console.log('[Topaz] API: Error sending hide instructions:', chrome.runtime.lastError.message);
          } else {
            console.log('[Topaz] API: Hide instructions sent successfully:', response);
          }
        },
      );
    } else {
      console.log('[Topaz] API: No valid data received from API - not sending hide instructions');
    }
  } catch (error) {
    console.log('[Topaz] API: Error in analyzeGridStructure:', error);
  }
}

/**************************************
 * MESSAGE HANDLERS
 * Functions to process extension messages
 **************************************/

function handleAnalyzeGridStructure(message, sender, sendResponse) {
  console.log('[Topaz] API: ANALYZE_GRID_STRUCTURE message received:', {
    tabId: sender.tab?.id,
    url: sender.tab?.url,
    hasGridStructure: !!message.gridStructure,
    gridStructure: {
      totalGrids: message.gridStructure ? message.gridStructure.totalGrids : 0,
      timestamp: message.gridStructure ? message.gridStructure.timestamp : null,
      hasGrids: message.gridStructure && message.gridStructure.grids && message.gridStructure.grids.length > 0
    }
  });
  
  if (!message.gridStructure) {
    console.log('[Topaz] API: No grid structure in message - cannot analyze');
    sendResponse({
      success: false,
      message: "No grid structure provided",
    });
    return;
  }
  
  if (!sender.tab?.id || !sender.tab?.url) {
    console.log('[Topaz] API: No tab info in sender - cannot analyze');
    sendResponse({
      success: false,
      message: "No tab information available",
    });
    return;
  }
  
  console.log('[Topaz] API: Calling analyzeGridStructure function...');
  analyzeGridStructure(message.gridStructure, sender.tab?.url, sender.tab?.id);
  
  sendResponse({
    success: true,
    message: "Grid structure sent for analysis",
  });
}

function handleContentBlocked(message, sender, sendResponse) {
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
}

function handleUndoBlock(message, sender, sendResponse) {
  if (message.elementId) {
    // Get current active tab since popup doesn't have sender.tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(
          tabs[0].id,
          {
            type: "UNHIDE_ELEMENT",
            elementId: message.elementId,
          },
          (response) => {
            if (chrome.runtime.lastError) {
              sendResponse({
                success: false,
                message: "Failed to unhide element",
              });
            } else {
              sendResponse({
                success: true,
                message: "Element unhidden successfully",
              });
            }
          },
        );
      } else {
        sendResponse({
          success: false,
          message: "No active tab found",
        });
      }
    });
  } else {
    sendResponse({
      success: false,
      message: "Missing element ID",
    });
  }
}

function handleExtensionToggled(message, sender, sendResponse) {
  const isEnabled = message.enabled;
  
  console.log("🟢 EXTENSION TOGGLE REQUEST RECEIVED", {
    enabled: isEnabled,
    action: isEnabled ? "enabling" : "disabling"
  });

  // Update the global state
  extensionEnabled = isEnabled;
  
  // Save the state to Chrome storage
  saveExtensionState();

  if (isEnabled) {
    // Enable all allowed tabs with their specific configs
    chrome.tabs.query({}, (tabs) => {
      const allowedTabs = tabs.filter(
        (tab) => tab.url && isAllowedWebsite(tab.url),
      );
      
      console.log(`🔄 ENABLING ${allowedTabs.length} ALLOWED TABS WITH CONFIGS`);
      
      allowedTabs.forEach((tab) => {
        enableTab(tab.id, tab.url);
      });
    });
    
    sendResponse({
      success: true,
      message: "Extension enabled - all allowed tabs enabled with configs",
      enabled: true,
    });
  } else {
    // Send DISABLE message to all tabs
    sendMessageToAllTabs({
      type: "DISABLE"
    });
    sendResponse({
      success: true,
      message: "Extension disabled - all tabs notified",
      enabled: false,
    });
  }
}

function handleGetAuthState(message, sender, sendResponse) {
  Auth.checkAuthStatus()
    .then((authState) => sendResponse({ success: true, authState }))
    .catch((error) => sendResponse({ success: false, error: error.message }));
  return true; // Keep channel open for async response
}

function handleLogin(message, sender, sendResponse) {
  Auth.login()
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse({ success: false, error: error.message }));
  return true; // Keep channel open for async response
}

function handleLogout(message, sender, sendResponse) {
  Auth.logout()
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse({ success: false, error: error.message }));
  return true; // Keep channel open for async response
}

function handleGetAuthStateSync(message, sender, sendResponse) {
  sendResponse({ success: true, authState: Auth.getAuthState() });
}

function handleMakeAuthenticatedRequest(message, sender, sendResponse) {
  Auth.makeAuthenticatedRequest(message.endpoint, message.options)
    .then((response) => response.json())
    .then((data) => sendResponse({ success: true, data }))
    .catch((error) => sendResponse({ success: false, error: error.message }));
  return true; // Keep channel open for async response
}

// Search results are now handled by the standard analyzeGridStructure function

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
  } catch (error) {
    // Silent fail
  }
}

/**************************************
 * EVENT LISTENERS
 * Chrome API event registration
 **************************************/

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const hasStatusChange = "status" in changeInfo;
  const hasUrlChange = "url" in changeInfo; 
  if (!hasStatusChange && !hasUrlChange) {
    return;
  }

  // Check if we're in cooldown period after same_site_navigation
  const now = Date.now();
  const cooldownEnd = tabCooldownMap.get(tabId) || 0;
  
  if (now < cooldownEnd) {
    return;
  }

  if (!tab.url || !tab.url.startsWith("http")) {
    return;
  }
  if (!isAllowedWebsite(tab.url)) {
    return;
  }
  
  // Don't enable tabs if extension is disabled
  if (!extensionEnabled) {
    console.log("[Topaz] ENABLE/DISABLE: Skipping tab enable - extension is disabled");
    return;
  }

  const previousUrl = tabUrls.get(tabId);
  const urlHasChanged = previousUrl !== tab.url;

  // Always send config update when URL changes, regardless of navigation type
  if (urlHasChanged) {
    const config = getConfigForUrl(tab.url);
    
    chrome.tabs.sendMessage(tabId, {
      type: "GET_CONFIG",
      config: config,
    }).catch(error => {
      // Ignore errors if content script isn't ready yet
    });
  }

  if (changeInfo.status === "loading" || urlHasChanged) {
    let navigationType = "unknown";
    let isHostnameChange = false;
    if (!previousUrl) {
      navigationType = "new_tab";
    } else if (urlHasChanged) {
      try {
        const prevHostname = new URL(previousUrl).hostname;
        const currentHostname = new URL(tab.url).hostname;
        isHostnameChange = prevHostname !== currentHostname;
        navigationType = isHostnameChange
          ? "hostname_change"
          : "same_site_navigation";
      } catch (error) {
        navigationType = "hostname_change";
      }
    } else {
      navigationType = "page_refresh";
    }
    tabUrls.set(tabId, tab.url);

    if (
      navigationType === "new_tab" ||
      navigationType === "hostname_change" ||
      navigationType === "page_refresh"
    ) {
      console.log("[Topaz] ENABLE/DISABLE: Tab enable triggered", {
        tabId,
        navigationType,
        url: tab.url,
        reason: navigationType,
      });
      enableTab(tabId, tab.url);
    } else {
      // Set 3-second cooldown after same_site_navigation
      tabCooldownMap.set(tabId, now + 3000);
    }
  }
});

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case "ANALYZE_GRID_STRUCTURE":
      handleAnalyzeGridStructure(message, sender, sendResponse);
      break;
    case "CONTENT_BLOCKED":
      handleContentBlocked(message, sender, sendResponse);
      break;
    case "UNDO_BLOCK":
      handleUndoBlock(message, sender, sendResponse);
      break;
    case "EXTENSION_TOGGLED":
      handleExtensionToggled(message, sender, sendResponse);
      break;
    case "GET_AUTH_STATE":
      return handleGetAuthState(message, sender, sendResponse);
    case "LOGIN":
      return handleLogin(message, sender, sendResponse);
    case "LOGOUT":
      return handleLogout(message, sender, sendResponse);
    case "GET_AUTH_STATE_SYNC":
      handleGetAuthStateSync(message, sender, sendResponse);
      break;
    case "MAKE_AUTHENTICATED_REQUEST":
      return handleMakeAuthenticatedRequest(message, sender, sendResponse);
    default:
      sendResponse({ error: "Unknown message type" });
  }
  return true;
});
