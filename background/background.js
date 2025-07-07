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
    try {
      const result = await chrome.storage.local.get(['extensionEnabled', 'isAuthenticated']);
      this.extensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
      this.isAuthenticated = result.isAuthenticated || false;
    } catch (error) {
      this.extensionEnabled = true;
      this.isAuthenticated = false;
    }
  }

  async saveExtensionState() {
    try {
      await chrome.storage.local.set({ 
        extensionEnabled: this.extensionEnabled,
        isAuthenticated: this.isAuthenticated
      });
    } catch (error) {
      // ... existing code ...
    }
  }

  // Load site configurations from config.json
  async loadSiteConfigs() {
    try {
      const response = await fetch(chrome.runtime.getURL("config.json"));
      const rawConfigs = await response.json();
      this.siteConfigs = Object.keys(rawConfigs).map((key) => ({
        ...rawConfigs[key],
        configKey: key,
      }));
    } catch (error) {
      // ... existing code ...
    }
  }

  // Find appropriate config for a given URL
  getConfigForUrl(url) {
    if (!url) return null;

    try {
      const urlObj = new URL(url);
      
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
    if (!currentUrl || blockedCount <= 0) {
      return;
    }

    try {
      const url = new URL(currentUrl);
      const hostname = url.hostname.replace(/^www\./, "");

      const siteStorageKey = `topaz_stats_${hostname}`;
      
      const siteResult = await chrome.storage.local.get([siteStorageKey]);
      
      const siteStats = siteResult[siteStorageKey] || {
        blockedToday: 0,
        hostname: hostname,
      };

      siteStats.blockedToday += blockedCount;
      siteStats.lastActivity = new Date().toISOString();

      const globalResult = await chrome.storage.local.get(["topazGlobalStats"]);
      
      const globalStats = globalResult.topazGlobalStats || {
        totalBlocked: 0,
        sitesFiltered: 0,
      };

      globalStats.totalBlocked += blockedCount;
      globalStats.lastActivity = new Date().toISOString();

      const dataToSave = {
        [siteStorageKey]: siteStats,
        topazGlobalStats: globalStats,
      };
      
      await chrome.storage.local.set(dataToSave);
      
    } catch (error) {
      // ... existing code ...
    }
  }

  // Debug storage state
  async debugStorageState() {
    try {
      const allData = await chrome.storage.local.get();
      const bytesInUse = await chrome.storage.local.getBytesInUse();
      
      const testKey = 'topaz_storage_test';
      const testValue = { test: true, timestamp: Date.now() };
      
      await chrome.storage.local.set({ [testKey]: testValue });
      const testResult = await chrome.storage.local.get([testKey]);
      
      if (JSON.stringify(testResult[testKey]) === JSON.stringify(testValue)) {
        await chrome.storage.local.remove([testKey]);
      }
    } catch (error) {
      // ... existing code ...
    }
  }

  // Initialize extension state
  async initialize() {
    await this.debugStorageState();
    await this.loadSiteConfigs();
    await this.loadExtensionState();
    Auth.init();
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
  const config = url ? extensionState.getConfigForUrl(url) : null;
  
  if (!extensionState.extensionEnabled) {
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
        if (isContentScriptNotReady && attempt < maxRetries) {
          setTimeout(() => {
            enableTab(
              tabId,
              url,
              maxRetries,
              delay,
              attempt + 1,
            );
          }, delay);
        }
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
  try {
    const result = await API.fetchDistractingChunks(gridStructure, url);
    
    if (result.success && result.data && Array.isArray(result.data)) {
      chrome.tabs.sendMessage(
        tabId,
        {
          type: "HIDE_GRID_CHILDREN",
          gridInstructions: result.data,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            // ... existing code ...
          }
        },
      );
    }
  } catch (error) {
    // ... existing code ...
  }
}

/**************************************
 * MESSAGE HANDLERS
 * Functions to process extension messages
 **************************************/

function handleAnalyzeGridStructure(message, sender, sendResponse) {
  if (!message.gridStructure) {
    sendResponse({
      success: false,
      message: "No grid structure provided",
    });
    return;
  }
  
  if (!sender.tab?.id || !sender.tab?.url) {
    sendResponse({
      success: false,
      message: "No tab information available",
    });
    return;
  }
  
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
  if (message.enabled !== undefined) {
    extensionState.extensionEnabled = message.enabled;
    
    extensionState.saveExtensionState();
    
    const messageType = message.enabled ? "ENABLE" : "DISABLE";
    sendMessageToAllTabs({ type: messageType });
    
    sendResponse({
      success: true,
      message: `Extension ${message.enabled ? "enabled" : "disabled"}`,
    });
  } else {
    sendResponse({
      success: false,
      message: "Missing enabled state",
    });
  }
}

async function handleGetAuthState(message, sender, sendResponse) {
  try {
    const authStatus = await Auth.checkAuthStatus();
    
    sendResponse({
      success: true,
      authState: {
        isAuthenticated: Auth.state.isAuthenticated,
        user: Auth.state.user,
      },
    });
  } catch (error) {
    sendResponse({
      success: false,
      error: error.message,
    });
  }
}

function handleLogin(message, sender, sendResponse) {
  Auth.login()
    .then((result) => {
      sendResponse({
        success: result.success,
        message: result.success ? "Login initiated" : "Login failed",
        error: result.error,
      });
    })
    .catch((error) => {
      sendResponse({
        success: false,
        error: error.message,
      });
    });
}

function handleLogout(message, sender, sendResponse) {
  Auth.logout()
    .then((result) => {
      sendResponse({
        success: result.success,
        message: result.success ? "Logout successful" : "Logout failed",
        error: result.error,
      });
    })
    .catch((error) => {
      sendResponse({
        success: false,
        error: error.message,
      });
    });
}

function handleAuthStateChange(message, sender, sendResponse) {
  if (message.isAuthenticated !== undefined) {
    extensionState.isAuthenticated = message.isAuthenticated;
    
    extensionState.saveExtensionState();
    
    sendResponse({
      success: true,
      message: "Auth state updated",
    });
  } else {
    sendResponse({
      success: false,
      message: "Missing auth state",
    });
  }
}

function handleMakeAuthenticatedRequest(message, sender, sendResponse) {
  if (!message.endpoint) {
    sendResponse({
      success: false,
      error: "Missing endpoint",
    });
    return;
  }

  Auth.makeAuthenticatedRequest(message.endpoint, message.options || {})
    .then((response) => {
      return response.json();
    })
    .then((data) => {
      sendResponse({
        success: true,
        data: data,
      });
    })
    .catch((error) => {
      sendResponse({
        success: false,
        error: error.message,
      });
    });
}

/**************************************
 * EVENT LISTENERS
 * Chrome API event registration
 **************************************/

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    const currentUrl = tab.url;
    const previousUrl = extensionState.tabUrls.get(tabId);
    
    if (previousUrl !== currentUrl) {
      extensionState.tabUrls.set(tabId, currentUrl);
      
      if (extensionState.isAllowedWebsite(currentUrl)) {
        if (extensionState.extensionEnabled) {
          enableTab(tabId, currentUrl);
        } else {
          chrome.tabs.sendMessage(tabId, { type: "DISABLE" });
        }
      }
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
      handleGetAuthState(message, sender, sendResponse);
      break;
    case "LOGIN":
      handleLogin(message, sender, sendResponse);
      break;
    case "LOGOUT":
      handleLogout(message, sender, sendResponse);
      break;
    case "AUTH_STATE_CHANGE":
      handleAuthStateChange(message, sender, sendResponse);
      break;
    case "MAKE_AUTHENTICATED_REQUEST":
      handleMakeAuthenticatedRequest(message, sender, sendResponse);
      break;
    default:
      sendResponse({
        success: false,
        message: `Unknown message type: ${message.type}`,
      });
  }
  return true;
});

// Initialize extension
extensionState.initialize();
