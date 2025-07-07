import Auth from "./auth.js";
import API from "./api.js";

/**************************************
 * EXTENSION STATE MANAGEMENT
 * Centralized state management class
 **************************************/

class ExtensionState {
  constructor() {
    // Extension state
    this.extensionEnabled = true; // Default to enabled
    this.isAuthenticated = false;
    
    // Site configuration
    this.siteConfigs = [];
    this.tabUrls = new Map();
    this.tabCooldownMap = new Map(); // Track cooldown after same_site_navigation
    // Constants
    this.stagingWebsite = "preview.topazblock.com";
    this.ALLOWED_WEBSITES = ["youtube.com", "twitter.com", "x.com"]; // Extension works on YouTube and Twitter/X
  }

  // Load extension state from Chrome storage
  async loadExtensionState() {
    console.log('🔍 [Storage Debug] Loading extension state from Chrome storage...');
    try {
      const result = await chrome.storage.local.get(['extensionEnabled', 'isAuthenticated']);
      console.log('🔍 [Storage Debug] Raw storage result:', result);
      
      this.extensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
      this.isAuthenticated = result.isAuthenticated || false;
      
      console.log('🔍 [Storage Debug] Loaded state:', {
        extensionEnabled: this.extensionEnabled,
        isAuthenticated: this.isAuthenticated,
        hadStoredEnabled: result.extensionEnabled !== undefined,
        hadStoredAuth: result.isAuthenticated !== undefined
      });
    } catch (error) {
      console.error('❌ [Storage Debug] Error loading extension state:', error);
      this.extensionEnabled = true; // Default to enabled on error
      this.isAuthenticated = false;
      console.log('🔍 [Storage Debug] Using defaults due to error:', {
        extensionEnabled: this.extensionEnabled,
        isAuthenticated: this.isAuthenticated
      });
    }
  }

  async saveExtensionState() {
    console.log('💾 [Storage Debug] Saving extension state to Chrome storage...', {
      extensionEnabled: this.extensionEnabled,
      isAuthenticated: this.isAuthenticated
    });
    try {
      await chrome.storage.local.set({ 
        extensionEnabled: this.extensionEnabled,
        isAuthenticated: this.isAuthenticated
      });
      console.log('✅ [Storage Debug] Extension state saved successfully');
      
      // Verify the save worked by reading it back
      const verification = await chrome.storage.local.get(['extensionEnabled', 'isAuthenticated']);
      console.log('🔍 [Storage Debug] Verification read after save:', verification);
      
      if (verification.extensionEnabled !== this.extensionEnabled || 
          verification.isAuthenticated !== this.isAuthenticated) {
        console.error('❌ [Storage Debug] Save verification failed! Values don\'t match:', {
          expected: { extensionEnabled: this.extensionEnabled, isAuthenticated: this.isAuthenticated },
          actual: verification
        });
      } else {
        console.log('✅ [Storage Debug] Save verification passed');
      }
    } catch (error) {
      console.error('❌ [Storage Debug] Error saving extension state:', error);
    }
  }

  // Load site configurations from config.json
  async loadSiteConfigs() {
    try {
      const response = await fetch(chrome.runtime.getURL("config.json"));
      const rawConfigs = await response.json();
      // Convert object to array format for easier searching
      this.siteConfigs = Object.keys(rawConfigs).map((key) => ({
        ...rawConfigs[key],
        configKey: key,
      }));
    } catch (error) {
      // Silent fail
    }
  }

  // Find appropriate config for a given URL
  getConfigForUrl(url) {
    if (!url) return null;

    try {
      const urlObj = new URL(url);
      
      // Find matching config using regex patterns
      const config = this.siteConfigs.find((siteConfig) => {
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
  isAllowedWebsite(url) {
    if (!url) return false;

    try {
      const hostname = new URL(url).hostname.toLowerCase();
      // Remove 'www.' prefix if present
      const cleanHostname = hostname.replace(/^www\./, "");
      return this.ALLOWED_WEBSITES.some((allowedSite) => {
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

  // Update blocked content stats
  async updateStats(blockedCount, currentUrl) {
    console.log('📊 [Storage Debug] Updating stats...', {
      blockedCount: blockedCount,
      currentUrl: currentUrl
    });
    
    if (!currentUrl || blockedCount <= 0) {
      console.log('📊 [Storage Debug] Skipping stats update - invalid input');
      return;
    }

    try {
      const url = new URL(currentUrl);
      const hostname = url.hostname.replace(/^www\./, "");
      console.log('📊 [Storage Debug] Processing stats for hostname:', hostname);

      // Update site-specific stats
      const siteStorageKey = `topaz_stats_${hostname}`;
      console.log('📊 [Storage Debug] Loading site stats with key:', siteStorageKey);
      
      const siteResult = await chrome.storage.local.get([siteStorageKey]);
      console.log('📊 [Storage Debug] Existing site stats:', siteResult);
      
      const siteStats = siteResult[siteStorageKey] || {
        blockedToday: 0,
        hostname: hostname,
      };

      siteStats.blockedToday += blockedCount;
      siteStats.lastActivity = new Date().toISOString();
      console.log('📊 [Storage Debug] Updated site stats:', siteStats);

      // Update global stats
      console.log('📊 [Storage Debug] Loading global stats...');
      const globalResult = await chrome.storage.local.get(["topazGlobalStats"]);
      console.log('📊 [Storage Debug] Existing global stats:', globalResult);
      
      const globalStats = globalResult.topazGlobalStats || {
        totalBlocked: 0,
        sitesFiltered: 0,
      };

      globalStats.totalBlocked += blockedCount;
      globalStats.lastActivity = new Date().toISOString();
      console.log('📊 [Storage Debug] Updated global stats:', globalStats);

      // Save both stats
      const dataToSave = {
        [siteStorageKey]: siteStats,
        topazGlobalStats: globalStats,
      };
      console.log('📊 [Storage Debug] Saving stats data:', dataToSave);
      
      await chrome.storage.local.set(dataToSave);
      console.log('✅ [Storage Debug] Stats saved successfully');
      
      // Verify the save worked
      const verification = await chrome.storage.local.get([siteStorageKey, "topazGlobalStats"]);
      console.log('🔍 [Storage Debug] Stats verification read:', verification);
      
    } catch (error) {
      console.error('❌ [Storage Debug] Error updating stats:', error);
    }
  }

  // Debug storage state
  async debugStorageState() {
    console.log('🔍 [Storage Debug] === FULL STORAGE STATE DEBUG ===');
    try {
      // Get all storage data
      const allData = await chrome.storage.local.get();
      console.log('🔍 [Storage Debug] All storage data:', allData);
      console.log('🔍 [Storage Debug] Storage keys found:', Object.keys(allData));
      console.log('🔍 [Storage Debug] Storage data size:', JSON.stringify(allData).length, 'characters');
      
      // Check storage quota
      const bytesInUse = await chrome.storage.local.getBytesInUse();
      console.log('🔍 [Storage Debug] Storage bytes in use:', bytesInUse);
      
      // Test a simple write/read
      const testKey = 'topaz_storage_test';
      const testValue = { test: true, timestamp: Date.now() };
      console.log('🔍 [Storage Debug] Testing storage write/read...');
      
      await chrome.storage.local.set({ [testKey]: testValue });
      const testResult = await chrome.storage.local.get([testKey]);
      
      if (JSON.stringify(testResult[testKey]) === JSON.stringify(testValue)) {
        console.log('✅ [Storage Debug] Storage test PASSED');
        // Clean up test data
        await chrome.storage.local.remove([testKey]);
      } else {
        console.error('❌ [Storage Debug] Storage test FAILED:', {
          expected: testValue,
          actual: testResult[testKey]
        });
      }
    } catch (error) {
      console.error('❌ [Storage Debug] Error during storage debug:', error);
    }
    console.log('🔍 [Storage Debug] === END STORAGE STATE DEBUG ===');
  }

  // Initialize extension state
  async initialize() {
    console.log('🚀 [Storage Debug] Initializing extension...');
    await this.debugStorageState();
    await this.loadSiteConfigs();
    await this.loadExtensionState();
    Auth.init();
    console.log('✅ [Storage Debug] Extension initialization complete');
  }
}

// Create global state instance
const extensionState = new ExtensionState();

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
  const config = url ? extensionState.getConfigForUrl(url) : null;
  
  console.log(`🔄 ENABLE ATTEMPT ${attempt}/${maxRetries}:`, {
    tabId: tabId,
    url: url,
    config: config ? config.configKey : "no config",
    extensionEnabled: extensionState.extensionEnabled,
  });

  // Double-check that extension is still enabled before sending enable message
  if (!extensionState.extensionEnabled) {
    console.log(`❌ ENABLE CANCELLED - Extension is disabled:`, {
      tabId: tabId,
      url: url,
      attempt: attempt
    });
    return;
  }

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
    extensionState.updateStats(message.blockedCount, message.currentUrl);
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
  extensionState.extensionEnabled = isEnabled;
  // Save the state to Chrome storage
  extensionState.saveExtensionState();

  if (isEnabled) {
    // Enable all allowed tabs with their specific configs
    chrome.tabs.query({}, (tabs) => {
      const allowedTabs = tabs.filter(
        (tab) => tab.url && extensionState.isAllowedWebsite(tab.url),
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

async function handleGetAuthState(message, sender, sendResponse) {
  console.log("🔍 AUTH: GET_AUTH_STATE request received");
  
  try {
    const authState = await Auth.checkAuthStatus();

    console.log("🔍 AUTH: Current auth state:", {
      isAuthenticated: authState.isAuthenticated,
      hasUser: !!authState.user,
    });
    
    sendResponse({ 
      success: true, 
      authState: authState 
    });
  } catch (error) {
    console.error("❌ AUTH: Error getting auth state:", error);
    sendResponse({ 
      success: false, 
      error: error.message,
      authState: { isAuthenticated: false, user: null }
    });
  }
}

function handleLogin(message, sender, sendResponse) {
  console.log("🔐 AUTH: LOGIN request received");
  
  Auth.login()
    .then((result) => {
      console.log("🔐 AUTH: Login completed:", {
        success: result.success,
        isAuthenticated: result.success,
        hasError: !!result.error
      });
      sendResponse(result);
    })
    .catch((error) => {
      console.error("❌ AUTH: Login failed:", error);
      sendResponse({ success: false, error: error.message });
    });
  return true; // Keep channel open for async response
}

function handleLogout(message, sender, sendResponse) {
  console.log("🔓 AUTH: LOGOUT request received");
  
  Auth.logout()
    .then((result) => {
      console.log("🔓 AUTH: Logout completed:", {
        success: result.success,
        wasAuthenticated: !result.success ? 'unknown' : 'was authenticated',
        hasError: !!result.error
      });
      sendResponse(result);
    })
    .catch((error) => {
      console.error("❌ AUTH: Logout failed:", error);
      sendResponse({ success: false, error: error.message });
    });
  return true; // Keep channel open for async response
}

function handleAuthStateChange(message, sender, sendResponse) {
  console.log("🔄 AUTH: AUTH_STATE_CHANGE message received:", {
    isAuthenticated: message.isAuthenticated,
    hasUser: !!message.user
  });
  
  // Update extension state
  const previousAuthState = extensionState.isAuthenticated;
  extensionState.isAuthenticated = message.isAuthenticated;
  
  console.log("🔄 AUTH: Extension state updated:", {
    previouslyAuthenticated: previousAuthState,
    nowAuthenticated: extensionState.isAuthenticated,
    stateChanged: previousAuthState !== extensionState.isAuthenticated
  });
  
  // Save to storage
  extensionState.saveExtensionState();
  console.log("🔄 AUTH: Auth state saved to storage");
  
  // Create auth state from message data
  const authState = {
    isAuthenticated: message.isAuthenticated,
    user: message.user || null
  };
  
  sendResponse({ success: true, authState: authState });
}

function handleMakeAuthenticatedRequest(message, sender, sendResponse) {
  console.log("🌐 AUTH: MAKE_AUTHENTICATED_REQUEST received:", {
    endpoint: message.endpoint,
    hasOptions: !!message.options,
    method: message.options?.method || 'GET'
  });
  
  Auth.makeAuthenticatedRequest(message.endpoint, message.options)
    .then((response) => {
      console.log("🌐 AUTH: Request response received:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        endpoint: message.endpoint
      });
      return response.json();
    })
    .then((data) => {
      console.log("🌐 AUTH: Request data parsed:", {
        hasData: !!data,
        dataKeys: data ? Object.keys(data) : [],
        endpoint: message.endpoint
      });
      sendResponse({ success: true, data });
    })
    .catch((error) => {
      console.error("❌ AUTH: Authenticated request failed:", {
        error: error.message,
        endpoint: message.endpoint,
        stack: error.stack
      });
      sendResponse({ success: false, error: error.message });
    });
  return true; // Keep channel open for async response
}



/**************************************
 * EVENT LISTENERS
 * Chrome API event registration
 **************************************/

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  console.log("[Topaz] TAB DEBUG: onUpdated triggered", {
    tabId,
    changeInfo,
    url: tab.url,
    status: changeInfo.status,
    hasStatusChange: "status" in changeInfo,
    hasUrlChange: "url" in changeInfo
  });

  const hasStatusChange = "status" in changeInfo;
  const hasUrlChange = "url" in changeInfo; 
  if (!hasStatusChange && !hasUrlChange) {
    console.log("[Topaz] TAB DEBUG: No relevant changes, skipping");
    return;
  }

  // Check if we're in cooldown period after same_site_navigation
  const now = Date.now();
  const cooldownEnd = extensionState.tabCooldownMap.get(tabId) || 0;
  
  if (now < cooldownEnd) {
    console.log("[Topaz] TAB DEBUG: In cooldown period, skipping", {
      now,
      cooldownEnd,
      remainingCooldown: cooldownEnd - now
    });
    return;
  }

  if (!tab.url || !tab.url.startsWith("http")) {
    console.log("[Topaz] TAB DEBUG: Invalid URL, skipping", { url: tab.url });
    return;
  }
  
  const isAllowed = extensionState.isAllowedWebsite(tab.url);
  if (!isAllowed) {
    console.log("[Topaz] TAB DEBUG: Not an allowed website, skipping", { 
      url: tab.url,
      allowedWebsites: extensionState.ALLOWED_WEBSITES
    });
    return;
  }
  
  // Don't enable tabs if extension is disabled
  if (!extensionState.extensionEnabled) {
    console.log("[Topaz] ENABLE/DISABLE: Skipping tab enable - extension is disabled");
    return;
  }

  const previousUrl = extensionState.tabUrls.get(tabId);
  const urlHasChanged = previousUrl !== tab.url;

  console.log("[Topaz] TAB DEBUG: URL analysis", {
    previousUrl,
    currentUrl: tab.url,
    urlHasChanged,
    status: changeInfo.status
  });

  // Always send config update when URL changes, regardless of navigation type
  if (urlHasChanged) {
    const config = extensionState.getConfigForUrl(tab.url);
    console.log("[Topaz] TAB DEBUG: Sending config update", { config });
    
    chrome.tabs.sendMessage(tabId, {
      type: "GET_CONFIG",
      config: config,
    }).catch(error => {
      console.log("[Topaz] TAB DEBUG: Config message failed (content script not ready):", error.message);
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
    extensionState.tabUrls.set(tabId, tab.url);

    console.log("[Topaz] TAB DEBUG: Navigation type determined", {
      navigationType,
      isHostnameChange,
      willTriggerEnable: navigationType === "new_tab" || navigationType === "hostname_change" || navigationType === "page_refresh"
    });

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
      console.log("[Topaz] TAB DEBUG: Setting cooldown for same_site_navigation", {
        tabId,
        cooldownUntil: now + 3000
      });
      extensionState.tabCooldownMap.set(tabId, now + 3000);
    }
  } else {
    console.log("[Topaz] TAB DEBUG: No action taken - status not loading and URL not changed");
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
      handleGetAuthState(message, sender, sendResponse);
      return true; // Keep channel open for async response
    case "LOGIN":
      return handleLogin(message, sender, sendResponse);
    case "LOGOUT":
      return handleLogout(message, sender, sendResponse);
    case "AUTH_STATE_CHANGE":
      handleAuthStateChange(message, sender, sendResponse);
      break;
    case "MAKE_AUTHENTICATED_REQUEST":
      return handleMakeAuthenticatedRequest(message, sender, sendResponse);
    default:
      sendResponse({ error: "Unknown message type" });
  }
  return true;
});

// Initialize extension
extensionState.initialize();
