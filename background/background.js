import Auth from "./auth.js";
import API from "./api.js";

// Note: Search results now use the same analysis pipeline as regular content

/**************************************
 * INITIALIZATION & CONFIGURATION
 * Core setup, state and config loading
 **************************************/

// Extension is always enabled now
const extensionEnabled = true;
const stagingWebsite = "34.38.31.126";

// Listener is always active
const listenersActive = true;

// Allowed websites for content filtering
const ALLOWED_WEBSITES = ["youtube.com"];

// Site configuration
let siteConfigs = [];
const tabUrls = new Map();
const tabCooldownMap = new Map(); // Track cooldown after same_site_navigation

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

    // Log available configs for debugging
    console.log("🔍 AVAILABLE CONFIGS:", {
      totalConfigs: siteConfigs.length,
      configPatterns: siteConfigs.map((c) => c.urlPattern),
      siteConfigs: siteConfigs,
    });

    // Find matching config using regex patterns
    const config = siteConfigs.find((siteConfig) => {
      if (!siteConfig.urlPattern) {
        return false;
      }

      try {
        const regex = new RegExp(siteConfig.urlPattern);
        const matches = regex.test(url);

        // Debug logging for pattern matching
        console.log(`🔍 Testing pattern: ${siteConfig.urlPattern}`, {
          url: url,
          matches: matches,
          configKey: siteConfig.configKey,
        });

        return matches;
      } catch (regexError) {
        console.error(
          `❌ Invalid regex pattern in config: ${siteConfig.urlPattern}`,
          regexError,
        );
        return false;
      }
    });

    if (config) {
      console.log("🔍 CONFIG SELECTED:", {
        url: url,
        configCommand: config.command,
        configKey: config.configKey,
        pattern: config.urlPattern,
      });
    }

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
Auth.init();

// Extension is always enabled, no need to load state
console.log("🔧 EXTENSION STATE:", {
  enabled: extensionEnabled,
  listenersActive: listenersActive,
});

/**************************************
 * TAB MANAGEMENT & CONTENT EXTRACTION
 * Tab handling and content initialization
 **************************************/

// Initialize a tab with retry logic for when content script isn't ready
function initializeTabWithRetry(
  tabId,
  config,
  url,
  maxRetries = 10,
  delay = 500,
  attempt = 1,
) {
  console.log(`🔄 INITIALIZE ATTEMPT ${attempt}/${maxRetries}:`, {
    tabId: tabId,
    url: url,
    config: config ? config.configKey : "no config",
  });

  chrome.tabs.sendMessage(
    tabId,
    {
      type: "Initialize",
      config: config,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        const isContentScriptNotReady =
          chrome.runtime.lastError.message.includes(
            "Receiving end does not exist",
          );
        console.log(`❌ INITIALIZE ATTEMPT ${attempt} FAILED:`, {
          tabId: tabId,
          url: url,
          error: chrome.runtime.lastError.message,
          isContentScriptNotReady: isContentScriptNotReady,
          willRetry: isContentScriptNotReady && attempt < maxRetries,
        });
        if (isContentScriptNotReady && attempt < maxRetries) {
          console.log(`⏳ RETRYING IN ${delay}ms...`);
          setTimeout(() => {
            initializeTabWithRetry(
              tabId,
              config,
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
        console.log(`✅ INITIALIZE SUCCESS ON ATTEMPT ${attempt}:`, {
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
    const allowedTabs = tabs.filter(
      (tab) => tab.url && isAllowedWebsite(tab.url),
    );
    console.log(
      `📊 FOUND ${allowedTabs.length} ALLOWED TABS:`,
      allowedTabs.map((t) => t.url),
    );

    allowedTabs.forEach((tab) => {
      const config = getConfigForUrl(tab.url);
      console.log(`📤 INITIALIZING TAB ${tab.id} WITH RETRY LOGIC`);

      // Use retry logic for Initialize messages
      initializeTabWithRetry(tab.id, config, tab.url);
    });
  });
}

/**************************************
 * CONTENT ANALYSIS & DATA PROCESSING
 * Core filtering and stats functionality
 **************************************/

// Function to process grid structure and handle content hiding
async function analyzeGridStructure(gridStructure, url, tabId) {
  // Extension is always enabled now, no need to check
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

/**************************************
 * MESSAGE HANDLERS
 * Functions to process extension messages
 **************************************/

function handleAnalyzeGridStructure(message, sender, sendResponse) {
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
              console.log(`✅ BACKGROUND: Unhide response received:`, response);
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
}

function handleExtensionToggled(message, sender, sendResponse) {
  // This function is now a no-op since we always keep the extension enabled
  // But we still respond to maintain API compatibility
  console.log("🟢 EXTENSION TOGGLE REQUEST RECEIVED - no action taken");

  sendResponse({
    success: true,
    message: "Extension is always enabled",
    enabled: true,
  });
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

/**************************************
 * EVENT LISTENERS
 * Chrome API event registration
 **************************************/

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Only log and process events we care about: status changes or URL changes
  const hasStatusChange = "status" in changeInfo;
  const hasUrlChange = "url" in changeInfo;

  if (!hasStatusChange && !hasUrlChange) {
    return;
  }

  // Check if we're in cooldown period after same_site_navigation
  const now = Date.now();
  const cooldownEnd = tabCooldownMap.get(tabId) || 0;
  
  if (now < cooldownEnd) {
    const remainingCooldown = cooldownEnd - now;
    console.log("[Topaz] Extraction pipeline: IN COOLDOWN", {
      tabId,
      remainingCooldownMs: remainingCooldown,
    });
    return;
  }

  console.log("[Topaz] Extraction pipeline: onUpdated event", {
    tabId,
    url: tab.url,
    previousUrl: tabUrls.get(tabId),
    changeInfo,
    extensionEnabled,
    isAllowed: tab.url ? isAllowedWebsite(tab.url) : false,
    hasStatusChange,
    hasUrlChange,
  });

  if (!tab.url || !tab.url.startsWith("http")) {
    return;
  }
  if (!isAllowedWebsite(tab.url)) {
    return;
  }

  const previousUrl = tabUrls.get(tabId);
  const urlHasChanged = previousUrl !== tab.url;

  // Always send config update when URL changes, regardless of navigation type
  if (urlHasChanged) {
    const config = getConfigForUrl(tab.url);
    console.log("[Topaz] Sending config update for URL change:", {
      tabId,
      url: tab.url,
      configKey: config ? config.configKey : null,
    });
    
    chrome.tabs.sendMessage(tabId, {
      type: "GET_CONFIG",
      config: config,
    }).catch(error => {
      // Ignore errors if content script isn't ready yet
      console.log("[Topaz] Could not send config update (content script may not be ready):", error.message);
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
    const config = getConfigForUrl(tab.url);

    console.log("[Topaz] Extraction pipeline: extraction decision", {
      tabId,
      previousUrl,
      newUrl: tab.url,
      urlHasChanged,
      navigationType,
      isHostnameChange,
      configKey: config ? config.configKey : null,
      allowed: isAllowedWebsite(tab.url),
      changeInfo,
    });

    if (
      navigationType === "new_tab" ||
      navigationType === "hostname_change" ||
      navigationType === "page_refresh"
    ) {
      console.log("[Topaz] Extraction pipeline: TRIGGERED", {
        tabId,
        navigationType,
        url: tab.url,
        configKey: config ? config.configKey : null,
        reason: navigationType,
      });
      initializeTabWithRetry(tabId, config, tab.url);
    } else {
      // Set 3-second cooldown after same_site_navigation
      tabCooldownMap.set(tabId, now + 3000);
      console.log(
        "[Topaz] Extraction pipeline: SKIPPED (same-site navigation)",
        {
          tabId,
          navigationType,
          previousUrl,
          newUrl: tab.url,
          cooldownSetUntil: now + 3000,
        },
      );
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
