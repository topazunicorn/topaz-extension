// ===== ./background/api.js =====
import { API_ENDPOINTS, CONFIG } from '../shared/constants.js';

class API {
  constructor() {

    // COMMENTED OUT: Auth functionality disabled
    // Storage keys
    // this.STORAGE_KEYS = {
    //   AUTH_STATE: "topaz_auth_state",
    //   USER_DATA: "topaz_user_data",
    // };

    // Current auth state
    // this.authState = {
    //   isAuthenticated: false,
    //   user: null,
    // };
  }

  // COMMENTED OUT: Auth functionality disabled
  // Initialize API and auth system
  // async init() {
  //   await this.loadAuthFromStorage();
  // }

  // COMMENTED OUT: Auth functionality disabled
  // Load auth state from Chrome storage
  // async loadAuthFromStorage() {
  //   try {
  //     const keys = Object.values(this.STORAGE_KEYS);
  //     const result = await chrome.storage.local.get(keys);

  //     this.authState = {
  //       isAuthenticated: result[this.STORAGE_KEYS.AUTH_STATE] || false,
  //       user: result[this.STORAGE_KEYS.USER_DATA] || null,
  //     };
  //   } catch (error) {
  //     console.error("❌ API: Failed to load auth from storage:", error);
  //   }
  // }

  // Save auth state to Chrome storage
  // async saveAuthToStorage() {
  //   try {
  //     const dataToSave = {
  //       [this.STORAGE_KEYS.AUTH_STATE]: this.authState.isAuthenticated,
  //       [this.STORAGE_KEYS.USER_DATA]: this.authState.user,
  //     };

  //     await chrome.storage.local.set(dataToSave);
  //   } catch (error) {
  //     console.error("❌ API: Failed to save auth to storage:", error);
  //   }
  // }

  // COMMENTED OUT: Auth functionality disabled
  // async notifyAuthStateChange() {
  //   try {
  //     chrome.runtime.sendMessage({
  //       type: "AUTH_STATE_CHANGE",
  //       isAuthenticated: this.authState.isAuthenticated,
  //       user: this.authState.user,
  //     });
  //   } catch (error) {
  //     console.error("❌ API: Failed to send auth state change notification:", error);
  //   }
  // }

  // Clear all auth data
  // async clearAuthState() {
  //   try {
  //     const keys = Object.values(this.STORAGE_KEYS);
  //     await chrome.storage.local.remove(keys);

  //     this.authState = {
  //       isAuthenticated: false,
  //       user: null
  //     };

  //     await this.notifyAuthStateChange();
  //   } catch (error) {
  //     console.error("❌ API: Failed to clear auth state:", error);
  //   }
  // }

  // Set auth data after successful login
  // async setAuthData(authData) {
  //   try {
  //     const previousState = { ...this.authState };

  //     this.authState = {
  //       isAuthenticated: true,
  //       user: authData.user || this.authState.user
  //     };

  //     await this.saveAuthToStorage();
  //     await this.notifyAuthStateChange();
  //   } catch (error) {
  //     console.error("❌ API: Failed to set auth data:", error);
  //   }
  // }

  getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json",
    };

    return headers;
  }

  // COMMENTED OUT: Auth functionality disabled
  // Check authentication status and fetch profile data from server
  // async checkAuthStatus() {
  //   try {
  //     const response = await fetch(`${API_ENDPOINTS.BASE_URL}/api/auth-status`, {
  //       method: "GET",
  //       headers: this.getAuthHeaders(),
  //       credentials: "include",
  //     });
  //     if (!response.ok) {
  //       throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  //     }
  //     const data = await response.json();
  //     if (data.isAuthenticated) {
  //       if (!this.authState.isAuthenticated) {
  //         await this.setAuthData({
  //           user: data.user,
  //         });
  //       } else {
  //         if (data.user) {
  //           if (JSON.stringify(data.user) !== JSON.stringify(this.authState.user)) {
  //             await this.setAuthData({
  //               user: data.user,
  //             });
  //           }
  //         }
  //       }
  //     } else {
  //       if (this.authState.isAuthenticated) {
  //         await this.clearAuthState();
  //       }
  //     }

  //     return data;
  //   } catch (error) {
  //     return {
  //       isAuthenticated: this.authState.isAuthenticated,
  //       error: error.message,
  //     };
  //   }
  // }

  // Open login page in new tab
  // async login() {
  //   try {
  //     const loginUrl = `${CONFIG.STAGING_WEBSITE}/login`;

  //     chrome.tabs.create({ url: loginUrl });

  //     return { success: true };
  //   } catch (error) {
  //     return { success: false, error: error.message };
  //   }
  // }

  // Make authenticated API request
  async makeAuthenticatedRequest(endpoint, options = {}, website=CONFIG.STAGING_WEBSITE) {
    // COMMENTED OUT: Login functionality disabled
    // if (!this.authState.isAuthenticated) {
    //   await this.clearAuthState();
    //   throw new Error("User not authenticated");
    // }

    const url = `${website}${endpoint}`;
    const defaultOptions = {
      headers: this.getAuthHeaders(),
      credentials: "include",
    };

    const finalOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, finalOptions);

      if (response.status === 401) {
        await this.clearAuthState();
        throw new Error("Authentication failed - please log in again");
      }

      return response;
    } catch (error) {
      throw error;
    }
  }

  // COMMENTED OUT: Auth functionality disabled
  // async logout() {
  //   try {
  //     const logoutUrl = `${CONFIG.STAGING_WEBSITE}/logout`;
  //     chrome.tabs.create({ url: logoutUrl });
  //   } catch (error) {
  //     console.log("⚠️ API: Failed to open logout tab:", error.message);
  //   }

  //   await this.clearAuthState();

  //   return { success: true };
  // }

  // =============================================================================
  // API METHODS
  // =============================================================================

  async fetchDistractingChunks(gridStructure, currentUrl, whitelist = [], blacklist = []) {
    console.log(`🌐 API: Making authenticated request to fetch_distracting_chunks`);
    console.log(`🌐 API: Current URL: ${currentUrl}`);
    console.log(`🌐 API: Whitelist (${whitelist.length} items):`, whitelist);
    console.log(`🌐 API: Blacklist (${blacklist.length} items):`, blacklist);

    try {
      const requestBody = {
        gridStructure: gridStructure,
        currentUrl: currentUrl,
        whitelist: whitelist,
        blacklist: blacklist
      };

      console.log(`🌐 API: Request body:`, JSON.stringify(requestBody, null, 2));

      // Use the authenticated request method instead of direct fetch
      const response = await this.makeAuthenticatedRequest('/fetch_distracting_chunks', {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }, API_ENDPOINTS.BASE_URL);

      if (!response.ok) {
        console.error(`🌐 API: Request failed - HTTP ${response.status}: ${response.statusText}`);
        
        // Try to get the actual error message from the response body
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData && errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch (parseError) {
          console.warn('🌐 API: Could not parse error response, using default message');
        }
        
        throw new Error(errorMessage);
      }

      console.log(`🌐 API: Request successful - Status: ${response.status}`);
      const data = await response.json();
      console.log(`🌐 API: Response data received`);

      return { success: true, data };
    } catch (error) {
      console.error(`🌐 API: Request error: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  // COMMENTED OUT: Auth functionality disabled
  // Get current auth state
  // getAuthState() {
  //   return {
  //     isAuthenticated: this.authState.isAuthenticated,
  //     user: this.authState.user,
  //   };
  // }
}

export default API;

// ===== ./background/background.js =====
import BackgroundController from './core/BackgroundController.js';

// Create and initialize the background controller
const controller = new BackgroundController();

// Initialize the extension
controller.initialize().then(() => {
  // All console.log statements removed
}).catch(error => {
  // All console.log statements removed
});


// ===== ./background/core/BackgroundController.js =====
import EventBus from './EventBus.js';
import StateManager from '../managers/StateManager.js';
import TabManager from '../managers/TabManager.js';
import MessageRouter from '../managers/MessageRouter.js';
import HeartbeatManager from '../managers/HeartbeatManager.js';
import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES, CONFIG, DEFAULT_TAGS, API_CONFIG } from '../../shared/constants.js';
import { createLogger } from '../utils/logger.js';
import API from '../api.js';

class BackgroundController {
  constructor() {
    this.logger = createLogger('BackgroundController');
    this.eventBus = new EventBus();
    this.api = new API();
    this.stateManager = new StateManager(this.eventBus);
    this.tabManager = new TabManager(
      this.eventBus,
      this.stateManager
    );
    this.messageRouter = new MessageRouter(this.eventBus);
    this.heartbeatManager = new HeartbeatManager(
      this.eventBus,
      this.stateManager,
      this.tabManager
    );
    this.setupEventListeners();
    this.registerMessageHandlers();
  }

  /**
   * Initialize the background script
   */
  async initialize() {
    try {
      this.logger.info('Initializing background script...');

      // Initialize state manager
      await this.stateManager.initialize();

      // Initialize tab manager
      await this.tabManager.initialize();

      this.logger.info('Background script initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize background script', error);
      throw error;
    }
  }

  /**
   * Setup internal event listeners
   */
  setupEventListeners() {
    this.eventBus.on(EVENTS.EXTENSION_ENABLED, async () => {
      const tabs = await this.tabManager.getAllTabs();
      for (const tab of tabs) {
        if (tab.url && this.stateManager.isAllowedWebsite(tab.url)) {
          await this.tabManager.enableTab(tab.id, tab.url);
        }
      }
    });

    this.eventBus.on(EVENTS.EXTENSION_DISABLED, async () => {
      await this.tabManager.sendMessageToAllTabs({ type: 'DISABLE' });
    });

    // COMMENTED OUT: Auth functionality disabled
    // this.eventBus.on(EVENTS.AUTH_STATE_CHANGED, (data) => {
    //   this.logger.info('Auth state changed', data);
    // });

    this.eventBus.on(EVENTS.TAB_READY, (data) => {
      this.logger.debug('Tab ready', data);
    });

    this.eventBus.on(EVENTS.GRID_ANALYSIS_COMPLETE, (data) => {
      if (data.success) {
        this.logger.info('Grid analysis completed successfully', {
          tabId: data.tabId,
          instructionCount: data.instructionCount
        });
      } else {
        this.logger.warn('Grid analysis failed', {
          tabId: data.tabId,
          error: data.error
        });
      }
    });

    this.eventBus.on(EVENTS.HEARTBEAT_MONITORING_STOPPED, (data) => {
      this.handleHeartbeatMonitoringStopped(data);
    });
  }

  /**
   * Register all message handlers
   */
  registerMessageHandlers() {
    const handlers = {
      [MESSAGE_TYPES.EXTENSION_TOGGLED]: this.handleExtensionToggled.bind(this),
      [MESSAGE_TYPES.GET_EXTENSION_STATE]: this.handleGetExtensionState.bind(this),
      [MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE]: this.handleAnalyzeGridStructure.bind(this),
      [MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED]: this.handleCheckAnalysisRequired.bind(this),
      [MESSAGE_TYPES.GET_PROFILE_DATA]: this.handleGetProfileData.bind(this),
      [MESSAGE_TYPES.GET_USER_SETTINGS]: this.handleGetUserSettings.bind(this),
      [MESSAGE_TYPES.UPDATE_USER_SETTINGS]: this.handleUpdateUserSettings.bind(this),
      [MESSAGE_TYPES.HEARTBEAT_PING]: this.handleHeartbeatPing.bind(this),
      ['POPUP_OPENED']: this.handlePopupOpened.bind(this),
      [MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA]: this.handleAccumulateProfileData.bind(this),
      // COMMENTED OUT: Auth functionality disabled
      // [MESSAGE_TYPES.GET_AUTH_STATE]: this.handleGetAuthState.bind(this),
      // [MESSAGE_TYPES.LOGIN]: this.handleLogin.bind(this),
      // [MESSAGE_TYPES.LOGOUT]: this.handleLogout.bind(this),
      // [MESSAGE_TYPES.AUTH_STATE_CHANGE]: this.handleAuthStateChange.bind(this),
      // [MESSAGE_TYPES.MAKE_AUTHENTICATED_REQUEST]: this.handleMakeAuthenticatedRequest.bind(this)#
    };
    this.messageRouter.registerDefaultHandlers(handlers);
    this.logger.info('Message handlers registered', {
      count: Object.keys(handlers).length,
      types: Object.keys(handlers)
    });
  }

  async handleGetProfileData(message, sender) {
    this.logger.debug('Get profile data requested', {
      requestType: message.requestType || 'all'
    });

    try {
      // Get all profiles from state manager
      const profiles = this.stateManager.getProfiles();

      this.logger.info('Profile data retrieved', {
        profileCount: profiles.length,
        enabledProfiles: profiles.filter(p => p.isEnabled).map(p => p.profileName)
      });

      return {
        type: 'GET_PROFILE_DATA_RESPONSE',
        success: true,
        data: {
          profiles: profiles
        }
      };

    } catch (error) {
      this.logger.error('Failed to get profile data', error);
      return {
        type: 'GET_PROFILE_DATA_RESPONSE',
        success: false,
        error: error.message
      };
    }
  }

  async handleGetUserSettings(message, sender) {
    this.logger.debug('Get user settings requested');

    try {
      // Delegate to StateManager for all settings loading
      const settings = await this.stateManager.getUserSettings();

      return {
        type: 'GET_USER_SETTINGS_RESPONSE',
        success: true,
        settings
      };

    } catch (error) {
      this.logger.error('Failed to get user settings', error);
      return {
        type: 'GET_USER_SETTINGS_RESPONSE',
        success: false,
        error: error.message
      };
    }
  }

  async handleUpdateUserSettings(message, sender) {
    this.logger.debug('Update user settings requested', {
      settings: message.settings
    });

    try {
      if (!message.settings || typeof message.settings !== 'object') {
        throw new Error('Invalid settings data provided');
      }

      // Update the state manager with new settings
      const updateResult = await this.stateManager.updateUserSettings(message.settings);

      // Get the current settings after update to return actual stored values
      const currentSettings = await this.stateManager.getUserSettings();

      this.logger.info('User settings updated successfully', {
        inputSettings: message.settings,
        actualSettings: currentSettings,
        settingsChanged: updateResult.settingsChanged
      });

      return {
        type: 'UPDATE_USER_SETTINGS_RESPONSE',
        success: true,
        message: 'User settings updated successfully',
        settings: currentSettings, // Return actual stored settings
        settingsChanged: updateResult.settingsChanged
      };

    } catch (error) {
      this.logger.error('Failed to update user settings', error);
      return {
        type: 'UPDATE_USER_SETTINGS_RESPONSE',
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Validate profile data structure
   */
  validateProfile(profile) {
    const errors = [];

    if (!profile.profileName || typeof profile.profileName !== 'string') {
      errors.push(`Invalid profile name: ${profile.profileName}`);
    }

    if (!Array.isArray(profile.whitelistTags)) {
      errors.push(`Invalid whitelistTags for profile: ${profile.profileName}`);
    } else {
      // Validate each tag is a string
      profile.whitelistTags.forEach((tag, index) => {
        if (typeof tag !== 'string') {
          errors.push(`Invalid whitelist tag at index ${index} for profile: ${profile.profileName}`);
        }
      });
    }

    if (!Array.isArray(profile.blacklistTags)) {
      errors.push(`Invalid blacklistTags for profile: ${profile.profileName}`);
    } else {
      // Validate each tag is a string
      profile.blacklistTags.forEach((tag, index) => {
        if (typeof tag !== 'string') {
          errors.push(`Invalid blacklist tag at index ${index} for profile: ${profile.profileName}`);
        }
      });
    }

    if (!Array.isArray(profile.allowedWebsites)) {
      errors.push(`Invalid allowedWebsites for profile: ${profile.profileName}`);
    } else {
      // Validate each website is a string
      profile.allowedWebsites.forEach((website, index) => {
        if (typeof website !== 'string') {
          errors.push(`Invalid allowed website at index ${index} for profile: ${profile.profileName}`);
        }
      });
    }

    if (typeof profile.isEnabled !== 'boolean') {
      errors.push(`Invalid isEnabled for profile: ${profile.profileName}`);
    }

    // Validate colour field if present
    if (profile.colour !== undefined && typeof profile.colour !== 'string') {
      errors.push(`Invalid colour for profile: ${profile.profileName}`);
    }

    return errors;
  }

  async handleAccumulateProfileData(message, sender) {
    this.logger.debug('Accumulate profile data requested', {
      profileCount: message.profiles?.length || 0
    });

    try {
      if (!message.profiles || !Array.isArray(message.profiles)) {
        throw new Error('Profiles array is required');
      }

      const { profiles } = message;
      const allErrors = [];
      for (const profile of profiles) {
        const errors = this.validateProfile(profile);
        if (errors.length > 0) {
          allErrors.push(...errors);
        }
      }

      if (allErrors.length > 0) {
        throw new Error(`Profile validation failed: ${allErrors.join(', ')}`);
      }

      this.stateManager.state.profiles = profiles;
      await this.stateManager.saveExtensionState();
      this.logger.info('All profile data replaced successfully', {
        profileCount: profiles.length,
        enabledProfiles: profiles.filter(p => p.isEnabled).map(p => p.profileName),
        totalWhitelistTags: profiles.reduce((sum, p) => sum + p.whitelistTags.length, 0),
        totalBlacklistTags: profiles.reduce((sum, p) => sum + p.blacklistTags.length, 0)
      });

      return {
        type: 'ACCUMULATE_PROFILE_DATA_RESPONSE',
        success: true,
        message: 'All profile data updated successfully',
        profileCount: profiles.length
      };

    } catch (error) {
      this.logger.error('Failed to accumulate profile data', error);
      return {
        type: 'ACCUMULATE_PROFILE_DATA_RESPONSE',
        success: false,
        error: error.message
      };
    }
  }

    async handleHeartbeatPing(message, sender) {
    // Record the heartbeat in the heartbeat manager
    this.heartbeatManager.recordHeartbeat();
   
    return {
      type: MESSAGE_TYPES.HEARTBEAT_PONG,
      timestamp: Date.now()
    };
  }

  async handlePopupOpened(message, sender) {
    this.logger.debug('Popup opened notification received', {
      tabId: message.tabId,
      url: message.url
    });
    
    this.stateManager.takeProfileSnapshot();
    this.heartbeatManager.startHeartbeatMonitoring(message.tabId);

    return {
      type: 'POPUP_OPENED_RESPONSE',
      success: true,
      message: 'Heartbeat monitoring started'
    };
  }

  async handleHeartbeatMonitoringStopped(data) {
    console.log('[stop heartbeat debug] Heartbeat monitoring stopped event received', {
      tabId: data.tabId,
      reason: 'Popup closed or became unresponsive'
    });
    
    this.logger.info('Heartbeat monitoring stopped', {
      tabId: data.tabId,
      reason: 'Popup closed or became unresponsive'
    });
    
    try {
      console.log('[stop heartbeat debug] Checking for relevant profile changes...');
      // Check if there were relevant changes during the popup session
      const hasRelevantChanges = this.stateManager.hasRelevantProfileChanges();
      
      console.log('[stop heartbeat debug] Profile change analysis result:', {
        hasRelevantChanges,
        profileSnapshotExists: !!this.stateManager.profileSnapshot,
        currentProfileCount: this.stateManager.state.profiles.length,
        snapshotProfileCount: this.stateManager.profileSnapshot?.length || 0
      });

      if (!hasRelevantChanges) {
        console.log('[stop heartbeat debug] DECISION: Skipping refresh - no relevant profile changes detected');
        console.log('[stop heartbeat debug] Detailed analysis: No changes in enabled state, tags, or websites');
        this.logger.info('No relevant profile changes detected, skipping refresh');
        return;
      }

      console.log('[stop heartbeat debug] DECISION: Proceeding with refresh - relevant profile changes detected');
      this.logger.info('Relevant profile changes detected, proceeding with refresh');

      // Get the tab that had the popup open to determine which hostname to refresh
      let targetTab = null;
      let hostname = null;
      
      console.log('[stop heartbeat debug] Starting tab resolution for hostname detection', {
        popupTabId: data.tabId,
        hasPopupTabId: !!data.tabId
      });
      
      if (data.tabId) {
        try {
          console.log('[stop heartbeat debug] Attempting to get popup tab:', data.tabId);
          targetTab = await chrome.tabs.get(data.tabId);
          console.log('[stop heartbeat debug] Successfully retrieved popup tab:', {
            id: targetTab.id,
            url: targetTab.url,
            title: targetTab.title
          });
        } catch (error) {
          console.log('[stop heartbeat debug] Failed to get popup tab, will use fallback:', error.message);
        }
      } else {
        console.log('[stop heartbeat debug] No popup tab ID provided, using fallback');
      }
      
      // Fallback to active tab if popup tab not found
      if (!targetTab || !targetTab.url) {
        console.log('[stop heartbeat debug] Using active tab fallback', {
          targetTabFound: !!targetTab,
          targetTabHasUrl: !!(targetTab?.url)
        });
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        targetTab = activeTab;
        console.log('[stop heartbeat debug] Active tab fallback result:', {
          found: !!targetTab,
          id: targetTab?.id,
          url: targetTab?.url,
          title: targetTab?.title
        });
      }

      if (!targetTab || !targetTab.url) {
        console.log('[stop heartbeat debug] DECISION: Aborting refresh - no target tab found or tab has no URL');
        this.logger.warn('No target tab found or tab has no URL');
        return;
      }

      hostname = new URL(targetTab.url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');

      console.log('[stop heartbeat debug] Hostname processing complete:', {
        originalUrl: targetTab.url,
        rawHostname: hostname,
        cleanHostname: cleanHostname,
        targetTabId: targetTab.id,
        popupTabId: data.tabId
      });

      this.logger.info('Refreshing tabs for hostname after popup closed', {
        hostname: cleanHostname,
        targetTabId: targetTab.id,
        popupTabId: data.tabId,
        url: targetTab.url
      });
      
      console.log('[stop heartbeat debug] DECISION: Executing tab refresh for hostname:', cleanHostname);
      
      // Refresh tabs for this hostname
      await this.refreshTabsForHostname(cleanHostname);
      
      console.log('[stop heartbeat debug] Tab refresh completed for hostname:', cleanHostname);

    } catch (error) {
      console.log('[stop heartbeat debug] ERROR in heartbeat stop pipeline:', {
        error: error.message,
        stack: error.stack,
        tabId: data.tabId
      });
      this.logger.error('Failed to refresh tabs after heartbeat monitoring stopped', error);
    }

    console.log('[stop heartbeat debug] Heartbeat stop pipeline completed');
    this.logger.debug('Popup session ended, performing cleanup if needed');
  }



  /**
   * Refresh all tabs with the specified hostname by disabling and re-enabling them
   */
  async refreshTabsForHostname(hostname) {
    try {
      // Get all tabs
      const allTabs = await this.tabManager.getAllTabs();

      const matchingTabs = allTabs.filter(tab => {
        if (!tab.url) return false;

        try {
          const tabHostname = new URL(tab.url).hostname.toLowerCase();
          const cleanTabHostname = tabHostname.replace(/^www\./, '');
          const matches = cleanTabHostname === hostname;

          return matches;
        } catch (error) {
          return false;
        }
      });

      if (matchingTabs.length === 0) {
        return;
      }

      // Step 1: Send DISABLE message to all matching tabs

      const disablePromises = matchingTabs.map(async (tab) => {
        try {
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.DISABLE
          });
        } catch (error) {
          // Failed to send disable message to tab
        }
      });

      await Promise.all(disablePromises);

      // Small delay to ensure disable messages are processed
      await new Promise(resolve => setTimeout(resolve, 100));

      // Step 2: Send ENABLE message to all matching tabs
      const enablePromises = matchingTabs.map(async (tab) => {
        try {
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.ENABLE
          });
        } catch (error) {
          // Failed to send enable message to tab
        }
      });

      await Promise.all(enablePromises);

      this.logger.info('Tabs refreshed for hostname', {
        hostname,
        tabCount: matchingTabs.length,
        tabIds: matchingTabs.map(tab => tab.id)
      });

    } catch (error) {
      this.logger.error('Failed to refresh tabs for hostname', {
        hostname,
        error: error.message
      });
    }
  }
  /**
   * Handle extension toggled message
   */
  async handleExtensionToggled(message, sender) {
    this.logger.debug('Extension toggled', {
      enabled: message.enabled
    });

    if (message.enabled === undefined) {
      throw new Error('Missing enabled state');
    }

    // Update state
    await this.stateManager.setExtensionEnabled(message.enabled);

    // Send enable/disable message to all tabs
    const messageType = message.enabled ? MESSAGE_TYPES.ENABLE : MESSAGE_TYPES.DISABLE;
    await this.tabManager.sendMessageToAllTabs({ type: messageType });

    this.logger.info(`Extension ${message.enabled ? 'enabled' : 'disabled'} across all tabs`);

    return {
      success: true,
      message: `Extension ${message.enabled ? 'enabled' : 'disabled'}`,
      enabled: message.enabled
    };
  }

  /**
   * Handle get extension state message
   */
  async handleGetExtensionState(message, sender) {
    this.logger.debug('Get extension state requested');

    try {
      const extensionEnabled = this.stateManager.isExtensionEnabled();

      this.logger.info('Extension state retrieved', {
        enabled: extensionEnabled
      });

      return {
        success: true,
        enabled: extensionEnabled
      };
    } catch (error) {
      this.logger.error('Failed to get extension state', error);
      return {
        success: false,
        enabled: true, // Default to enabled
        error: error.message
      };
    }
  }


  async handleCheckAnalysisRequired(message, sender) {
    this.logger.debug('Analysis requirement check requested', {
      tabId: sender.tab?.id,
      url: sender.tab?.url
    });

    const allProfiles = this.stateManager.getProfiles();
    const enabledProfiles = allProfiles.filter(profile => profile.isEnabled);
    if (enabledProfiles.length === 0) {
      this.logger.debug('No enabled profiles found');
      return {
        analysisRequired: false
      };
    }
    const url = sender.tab?.url;
    if (!url) {
      this.logger.warn('No URL available for analysis requirement check');
      return {
        analysisRequired: false
      };
    }

    const hostname = new URL(url).hostname.toLowerCase();
    const cleanHostname = hostname.replace(/^www\./, '');
    
    const applicableProfiles = enabledProfiles.filter(profile => {
      return profile.allowedWebsites.some(allowedSite => {
        return cleanHostname === allowedSite || 
               cleanHostname.endsWith('.' + allowedSite);
      });
    });

    const hasApplicableProfiles = applicableProfiles.length > 0;

    this.logger.debug('Analysis requirement check result', {
      tabId: sender.tab?.id,
      hostname: cleanHostname,
      totalProfiles: allProfiles.length,
      enabledProfiles: enabledProfiles.length,
      enabledProfileNames: enabledProfiles.map(p => p.profileName),
      applicableProfiles: applicableProfiles.length,
      applicableProfileNames: applicableProfiles.map(p => p.profileName),
      hasApplicableProfiles
    });

    return {
      analysisRequired: hasApplicableProfiles
    };
  }

  /**
   * Handle analyze grid structure message
   */
  async handleAnalyzeGridStructure(message, sender) {
    this.logger.debug('Grid analysis requested', {
      tabId: sender.tab?.id,
      url: sender.tab?.url
    });

    // Validate message
    if (!message.gridStructure) {
      throw new Error('No grid structure provided');
    }

    if (!sender.tab?.id || !sender.tab?.url) {
      throw new Error('No tab information available');
    }

    this.eventBus.emit(EVENTS.GRID_ANALYSIS_REQUEST, {
      tabId: sender.tab.id,
      url: sender.tab.url,
      gridStructure: message.gridStructure
    });

    this.analyzeGridStructure(
      message.gridStructure,
      sender.tab.url,
      sender.tab.id
    );

    return {
      message: 'Grid structure sent for analysis'
    };
  }

  /**
   * Analyze grid structure and send results back to tab
   */
  async analyzeGridStructure(gridStructure, url, tabId) {
    try {
      this.logger.info('Analyzing grid structure', {
        tabId,
        url,
        gridCount: Array.isArray(gridStructure) ? gridStructure.length : 1
      });

      // COMMENTED OUT: Login functionality disabled
      // Check authentication before making API call
      // const authState = this.api.getAuthState();
      // if (!authState.isAuthenticated) {
      //   this.logger.warn('User not authenticated, skipping grid analysis', { tabId });
      //
      //   // Emit analysis complete event with auth error
      //   this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
      //     tabId,
      //     url,
      //     success: false,
      //     error: 'User not authenticated'
      //   });
      //   return;
      // }

      // Get state settings for conditional tag bundling
      const isPowerUserMode = this.stateManager.isPowerUserModeEnabled();
      const isCustomizationEnabled = this.stateManager.isCustomizationToggleEnabled();
      
      // Get tags from enabled profiles that are allowed on the current site
      const allProfiles = this.stateManager.getProfiles();
      const enabledProfiles = allProfiles.filter(profile => profile.isEnabled);

      // Extract hostname from URL
      const hostname = new URL(url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');

      // Filter enabled profiles by those that are allowed on the current site
      const applicableProfiles = enabledProfiles.filter(profile => {
        return profile.allowedWebsites.some(allowedSite => {
          return cleanHostname === allowedSite ||
                 cleanHostname.endsWith('.' + allowedSite);
        });
      });

      // Combine tags based on mode and settings
      const allWhitelistTags = [];
      const allBlacklistTags = [];

      if (isPowerUserMode) {
        // Power Mode: combine all whitelist/blacklist tags from all enabled profiles (ignore custom tags)
        applicableProfiles.forEach(profile => {
          allWhitelistTags.push(...(profile.whitelistTags || []));
          allBlacklistTags.push(...(profile.blacklistTags || []));
        });
      } else {
        // Simple Mode: different logic based on customization toggle
        if (isCustomizationEnabled) {
          // Customization enabled: bundle default tags + custom tags from enabled default profiles
          applicableProfiles.forEach(profile => {
            if (profile.isDefault) {
              allWhitelistTags.push(...(profile.whitelistTags || []));
              allBlacklistTags.push(...(profile.blacklistTags || []));
              allWhitelistTags.push(...(profile.customWhitelist || []));
              allBlacklistTags.push(...(profile.customBlacklist || []));
            }
          });
        } else {
          // Customization disabled: only bundle default tags from enabled default profiles
          applicableProfiles.forEach(profile => {
            if (profile.isDefault) {
              allWhitelistTags.push(...(profile.whitelistTags || []));
              allBlacklistTags.push(...(profile.blacklistTags || []));
            }
          });
        }
      }

      // Remove duplicates
      const whitelistToSend = [...new Set(allWhitelistTags)];
      const blacklistToSend = [...new Set(allBlacklistTags)];

      // Calculate total children count across all grids
      const totalChildrenCount = gridStructure?.grids && Array.isArray(gridStructure.grids)
        ? gridStructure.grids.reduce((total, grid) => {
            return total + (grid.children ? grid.children.length : 0);
          }, 0)
        : 0;

      this.logger.info('Sending tags to API', {
        tabId,
        hostname: cleanHostname,
        isPowerUserMode,
        isCustomizationEnabled,
        totalProfileCount: allProfiles.length,
        enabledProfileCount: enabledProfiles.length,
        enabledProfileNames: enabledProfiles.map(p => p.profileName),
        applicableProfileCount: applicableProfiles.length,
        applicableProfileNames: applicableProfiles.map(p => p.profileName),
        applicableDefaultProfiles: applicableProfiles.filter(p => p.isDefault).map(p => p.profileName),
        whitelistCount: whitelistToSend.length,
        blacklistCount: blacklistToSend.length,
        totalChildrenCount: totalChildrenCount
      });

      // Split grid structure into chunks for multiple API requests
      const chunks = this.splitGridIntoChunks(gridStructure, API_CONFIG.GRID_CHUNK_SIZE);
      console.log("CHUNKS CHUNKS CHUNKS", chunks)
      
      this.logger.info('Grid structure split into chunks', {
        tabId,
        totalGrids: gridStructure?.totalGrids || 0,
        totalItems: totalChildrenCount,
        chunkCount: chunks.length,
        chunkSize: API_CONFIG.GRID_CHUNK_SIZE
      });

      // Send all chunk requests in parallel
      const chunkPromises = chunks.map(chunk => 
        this.api.fetchDistractingChunks(chunk, url, whitelistToSend, blacklistToSend)
      );

      const chunkResults = await Promise.all(chunkPromises);

      // Combine results from all chunks
      const combinedResult = this.combineChunkResults(chunkResults);

      if (combinedResult.success && combinedResult.data && Array.isArray(combinedResult.data)) {
        this.logger.info('Grid analysis complete', {
          tabId,
          instructionCount: combinedResult.data.length,
          chunksProcessed: chunks.length
        });

        // Send results back to the tab
        await this.tabManager.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
          gridInstructions: combinedResult.data
        });

        // Emit analysis complete event
        this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
          tabId,
          url,
          instructionCount: combinedResult.data.length,
          success: true
        });
      } else {
        this.logger.warn('Grid analysis returned no results', {
          tabId,
          success: combinedResult.success,
          error: combinedResult.error
        });

        // Send error message to the tab if API failed
        if (combinedResult.error) {
          await this.tabManager.sendMessageToTab(tabId, {
            type: MESSAGE_TYPES.ERROR,
            errorMessage: combinedResult.error,
            errorType: 'api_error'
          });
        }

        this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
          tabId,
          url,
          success: false,
          error: combinedResult.error || 'No results'
        });
      }
    } catch (error) {
      this.logger.error('Grid analysis failed', {
        tabId,
        error: error.message
      });

      // Send error message to the tab
      await this.tabManager.sendMessageToTab(tabId, {
        type: MESSAGE_TYPES.ERROR,
        errorMessage: error.message,
        errorType: 'analysis_error'
      });

      this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
        tabId,
        url,
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Split grid structure into chunks for batched API requests
   * Splits by total children count across all grids
   */
  splitGridIntoChunks(gridStructure, chunkSize) {
    // Handle invalid input
    if (!gridStructure?.grids || !Array.isArray(gridStructure.grids)) {
      return [gridStructure];
    }

    // Collect all children with their parent grid info
    const allChildrenWithGridInfo = [];
    gridStructure.grids.forEach(grid => {
      if (grid.children && Array.isArray(grid.children)) {
        grid.children.forEach(child => {
          allChildrenWithGridInfo.push({
            child: child,
            gridId: grid.id,
            gridText: grid.gridText
          });
        });
      }
    });

    // If total children <= chunk size, return original structure
    if (allChildrenWithGridInfo.length <= chunkSize) {
      return [gridStructure];
    }

    // Split children into chunks
    const chunks = [];
    for (let i = 0; i < allChildrenWithGridInfo.length; i += chunkSize) {
      const childrenChunk = allChildrenWithGridInfo.slice(i, i + chunkSize);
      
      // Group children by their parent grid
      const gridMap = new Map();
      childrenChunk.forEach(item => {
        if (!gridMap.has(item.gridId)) {
          gridMap.set(item.gridId, {
            id: item.gridId,
            gridText: item.gridText,
            children: []
          });
        }
        gridMap.get(item.gridId).children.push(item.child);
      });

      // Convert map to array and create chunk with proper structure
      const chunkGrids = Array.from(gridMap.values());
      const chunk = {
        timestamp: gridStructure.timestamp,
        totalGrids: chunkGrids.length,
        grids: chunkGrids
      };
      chunks.push(chunk);
    }
    
    return chunks;
  }

  /**
   * Combine results from multiple chunk API requests
   */
  combineChunkResults(chunkResults) {
    // Check if any chunk failed
    const failedChunk = chunkResults.find(result => !result.success);
    if (failedChunk) {
      return {
        success: false,
        error: failedChunk.error || 'One or more chunks failed'
      };
    }

    // Combine all successful results
    const combinedData = [];
    chunkResults.forEach(result => {
      if (result.data && Array.isArray(result.data)) {
        combinedData.push(...result.data);
      }
    });

    return {
      success: true,
      data: combinedData
    };
  }
  // COMMENTED OUT: Auth Handler Methods (functionality disabled)
  // async handleGetAuthState(message, sender) {
  //   this.logger.debug('Get auth state requested');
  //
  //   try {
  //     const authStatus = await this.api.checkAuthStatus();
  //
  //     this.logger.info('Auth state retrieved', {
  //       isAuthenticated: this.api.authState.isAuthenticated
  //     });
  //
  //     if (!this.api.authState.isAuthenticated) {
  //       this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
  //     }
  //
  //     return {
  //       authState: {
  //         isAuthenticated: this.api.authState.isAuthenticated,
  //         user: this.api.authState.user
  //       }
  //     };
  //   } catch (error) {
  //     this.logger.error('Failed to get auth state', error);
  //     throw error;
  //   }
  // }

  // /**
  //  * Handle login message
  //  */
  // async handleLogin(message, sender) {
  //   this.logger.debug('Login requested');
  //
  //   try {
  //     const result = await this.api.login();
  //
  //     if (result.success) {
  //       this.eventBus.emit(EVENTS.AUTH_LOGIN_SUCCESS, {
  //         user: this.api.authState.user
  //       });
  //       this.logger.info('Login initiated successfully');
  //     } else {
  //       this.logger.error('Login failed', result.error);
  //     }
  //
  //     return {
  //       message: result.success ? 'Login initiated' : 'Login failed',
  //       error: result.error
  //     };
  //   } catch (error) {
  //     this.logger.error('Login error', error);
  //     throw error;
  //   }
  // }

  // /**
  //  * Handle logout message
  //  */
  // async handleLogout(message, sender) {
  //   this.logger.debug('Logout requested');
  //
  //   try {
  //     const result = await this.api.logout();
  //
  //     if (result.success) {
  //       // Update state manager
  //       await this.stateManager.setAuthenticated(false);
  //
  //       this.eventBus.emit(EVENTS.AUTH_LOGOUT_SUCCESS, {});
  //       this.logger.info('Logout successful');
  //     } else {
  //       this.logger.error('Logout failed', result.error);
  //     }
  //
  //     return {
  //       message: result.success ? 'Logout successful' : 'Logout failed',
  //       error: result.error
  //     };
  //   } catch (error) {
  //     this.logger.error('Logout error', error);
  //     throw error;
  //   }
  // }

  // /**
  //  * Handle auth state change message
  //  */
  // async handleAuthStateChange(message, sender) {
  //   this.logger.debug('Auth state change', {
  //     isAuthenticated: message.isAuthenticated
  //   });
  //
  //   if (message.isAuthenticated === undefined) {
  //     throw new Error('Missing auth state');
  //   }
  //
  //   try {
  //     // Update state manager
  //     await this.stateManager.setAuthenticated(
  //       message.isAuthenticated,
  //       message.user || null
  //     );
  //
  //     this.logger.info('Auth state updated', {
  //       isAuthenticated: message.isAuthenticated
  //     });
  //
  //     return {
  //       message: 'Auth state updated'
  //     };
  //   } catch (error) {
  //     this.logger.error('Failed to update auth state', error);
  //     throw error;
  //   }
  // }

  // /**
  //  * Handle make authenticated request message
  //  */
  // async handleMakeAuthenticatedRequest(message, sender) {
  //   this.logger.debug('Authenticated request', {
  //     endpoint: message.endpoint
  //   });
  //
  //   if (!message.endpoint) {
  //     throw new Error('Missing endpoint');
  //   }
  //
  //   try {
  //     const response = await this.api.makeAuthenticatedRequest(
  //       message.endpoint,
  //       message.options || {},
  //       CONFIG.STAGING_WEBSITE
  //     );
  //
  //     const data = await response.json();
  //
  //     this.logger.info('Authenticated request successful', {
  //       endpoint: message.endpoint,
  //       status: response.status
  //     });
  //
  //     return { data };
  //   } catch (error) {
  //     this.logger.error('Authenticated request failed', error);
  //     throw error;
  //   }
  // }

  /**
   * Debug storage state
   */
  async debugStorageState() {
    try {
      const allData = await chrome.storage.local.get();
      const bytesInUse = await chrome.storage.local.getBytesInUse();
      this.logger.debug('Storage state', {
        bytesInUse,
        keys: Object.keys(allData).length,
        extensionEnabled: allData.extensionEnabled,
        isAuthenticated: allData.isAuthenticated
      });

      const testKey = 'topaz_storage_test';
      const testValue = { test: true, timestamp: Date.now() };

      await chrome.storage.local.set({ [testKey]: testValue });
      const testResult = await chrome.storage.local.get([testKey]);

      if (JSON.stringify(testResult[testKey]) === JSON.stringify(testValue)) {
        await chrome.storage.local.remove([testKey]);
        this.logger.debug('Storage test passed');
      } else {
        this.logger.warn('Storage test failed');
      }
    } catch (error) {
      this.logger.error('Failed to debug storage state', error);
    }
  }

  /**
   * Get current system state
   */
  getSystemState() {
    return {
      state: this.stateManager.getState(),
      registeredHandlers: this.messageRouter.getRegisteredTypes(),
      events: this.eventBus.getEvents()
    };
  }

  /**
   * Enable debug mode
   */
  enableDebugMode() {
    this.eventBus.setDebug(true);
    this.logger.setLogLevel('debug');
    this.logger.info('Debug mode enabled');
  }

  /**
   * Disable debug mode
   */
  disableDebugMode() {
    this.eventBus.setDebug(false);
    this.logger.setLogLevel('info');
    this.logger.info('Debug mode disabled');
  }
}

export default BackgroundController;

// ===== ./background/core/EventBus.js =====
class EventBus {
  constructor() {
    this.events = new Map();
    this.debug = false;
  }
  /**
   * Subscribe to an event
   * @param {string} eventName - Name of the event
   * @param {Function} callback - Function to call when event is emitted
   * @returns {Function} Unsubscribe function
   */
  on(eventName, callback) {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }
    
    this.events.get(eventName).add(callback);
    
    if (this.debug) {
      console.log(`[EventBus] Subscribed to: ${eventName}`);
    }
    
    // Return unsubscribe function
    return () => {
      const callbacks = this.events.get(eventName);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.events.delete(eventName);
        }
      }
    };
  }

  /**
   * Emit an event
   * @param {string} eventName - Name of the event
   * @param {*} data - Data to pass to subscribers
   */
  emit(eventName, data) {
    if (this.debug) {
      console.log(`[EventBus] Emitting: ${eventName}`, data);
    }
    
    const callbacks = this.events.get(eventName);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`[EventBus] Error in callback for ${eventName}:`, error);
        }
      });
    }
  }

  /**
   * Subscribe to an event only once
   * @param {string} eventName - Name of the event
   * @param {Function} callback - Function to call when event is emitted
   */
  once(eventName, callback) {
    const unsubscribe = this.on(eventName, (data) => {
      unsubscribe();
      callback(data);
    });
  }

  /**
   * Remove all listeners for an event
   * @param {string} eventName - Name of the event
   */
  off(eventName) {
    this.events.delete(eventName);
  }

  /**
   * Remove all listeners
   */
  clear() {
    this.events.clear();
  }

  /**
   * Get all registered events
   * @returns {string[]} Array of event names
   */
  getEvents() {
    return Array.from(this.events.keys());
  }

  /**
   * Enable/disable debug logging
   * @param {boolean} enabled
   */
  setDebug(enabled) {
    this.debug = enabled;
  }
}

// Export as ES module
export default EventBus; 
// ===== ./background/managers/HeartbeatManager.js =====
import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES } from '../../shared/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * HeartbeatManager - Manages popup lifecycle detection
 */
class HeartbeatManager {
  constructor(eventBus, stateManager, tabManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.tabManager = tabManager;
    this.logger = createLogger('HeartbeatManager');
    
    // Heartbeat state
    this.isMonitoring = false;
    this.heartbeatInterval = null;
    this.heartbeatTimeout = null;
    this.popupTabId = null;
    
    // Configuration
    this.HEARTBEAT_INTERVAL = 100; // 100ms
    this.HEARTBEAT_TIMEOUT = 300; // 300ms timeout for response
    this.MAX_MISSED_BEATS = 3; // Allow 3 missed beats before considering popup closed
    this.missedBeats = 0;
    this.setupEventListeners();
  }

  setupEventListeners() {
    this.eventBus.on(EVENTS.POPUP_OPENED, (data) => {
      this.startHeartbeatMonitoring(data.tabId);
    });

    this.eventBus.on(EVENTS.POPUP_CLOSED, () => {
      this.stopHeartbeatMonitoring();
    });
  }

  /**
   * Start heartbeat monitoring for the popup
   */
  startHeartbeatMonitoring(tabId = null) {
    if (this.isMonitoring) {
      this.logger.warn('Heartbeat monitoring already active, stopping previous session');
      this.stopHeartbeatMonitoring();
    }

    this.isMonitoring = true;
    this.popupTabId = tabId;
    this.missedBeats = 0;

    this.logger.info('Starting heartbeat monitoring for popup');

    // Start monitoring for heartbeats (popup will send them)
    this.heartbeatTimeout = setTimeout(() => {
      this.handleMissedHeartbeat();
    }, this.HEARTBEAT_TIMEOUT);

    // Emit event
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STARTED, {
      tabId: this.popupTabId
    });
  }

  /**
   * Stop heartbeat monitoring
   */
  async stopHeartbeatMonitoring() {
    if (!this.isMonitoring) {
      return;
    }

    this.logger.info('Stopping heartbeat monitoring');

    // Clear intervals and timeouts
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }

    this.isMonitoring = false;
    const tabId = this.popupTabId;
    this.popupTabId = null;
    this.missedBeats = 0;

    // Emit event
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STOPPED, {
      tabId
    });
  }

  /**
   * Record heartbeat received from popup
   */
  recordHeartbeat() {
    if (!this.isMonitoring) {
      return;
    }

    // Reset missed beats counter
    this.missedBeats = 0;
    
    // Clear any existing timeout
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }

    // Set timeout for next expected heartbeat
    this.heartbeatTimeout = setTimeout(() => {
      this.handleMissedHeartbeat();
    }, this.HEARTBEAT_TIMEOUT);
  }

  /**
   * Handle missed heartbeat
   */
  handleMissedHeartbeat() {
    this.missedBeats++;
    
    this.logger.debug(`Missed heartbeat ${this.missedBeats}/${this.MAX_MISSED_BEATS}`);

    if (this.missedBeats >= this.MAX_MISSED_BEATS) {
      this.logger.info('Popup appears to be closed (missed heartbeats)');
      this.stopHeartbeatMonitoring();
    } else {
      // Set timeout for next expected heartbeat
      this.heartbeatTimeout = setTimeout(() => {
        this.handleMissedHeartbeat();
      }, this.HEARTBEAT_TIMEOUT);
    }
  }

  /**
   * Get current monitoring status
   */
  getStatus() {
    return {
      isMonitoring: this.isMonitoring,
      popupTabId: this.popupTabId,
      missedBeats: this.missedBeats
    };
  }
}

export default HeartbeatManager;
// ===== ./background/managers/MessageRouter.js =====
import { MESSAGE_TYPES, BACKGROUND_EVENTS as EVENTS } from '../../shared/constants.js';
import { createLogger } from '../utils/logger.js';

class MessageRouter {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.logger = createLogger('MessageRouter');
    this.handlers = new Map();
    
    this.setupMessageListener();
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep the message channel open for async responses
    });
    
    this.logger.info('Message listener setup');
  }
  
  registerHandler(messageType, handler) {
    if (this.handlers.has(messageType)) {
      this.logger.warn(`Handler already registered for ${messageType}, overwriting`);
    }
    
    this.handlers.set(messageType, handler);
    this.logger.debug(`Handler registered for ${messageType}`);
  }

  /**
   * Unregister a message handler
   */
  unregisterHandler(messageType) {
    if (this.handlers.delete(messageType)) {
      this.logger.debug(`Handler unregistered for ${messageType}`);
    }
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(message, sender, sendResponse) {
    console.log('🔍 [MESSAGE_ROUTER] handleMessage called');
    console.log('🔍 [MESSAGE_ROUTER] Raw message:', JSON.stringify(message, null, 2));
    console.log('🔍 [MESSAGE_ROUTER] Sender:', {
      tab: sender.tab ? {
        id: sender.tab.id,
        url: sender.tab.url,
        title: sender.tab.title
      } : 'No tab info',
      frameId: sender.frameId,
      origin: sender.origin
    });
    const messageType = message.type;
    if (!messageType) {
      console.error('❌ [MESSAGE_ROUTER] Message without type received');
      this.logger.warn('Received message without type', message);
      sendResponse({
        success: false,
        error: 'Message type is required'
      });
      return;
    }

    this.logger.debug(`Received message: ${messageType}`, {
      from: sender.tab?.id || 'extension',
      url: sender.tab?.url
    });

    // Emit message received event
    this.eventBus.emit(EVENTS.MESSAGE_RECEIVED, {
      message,
      sender,
      messageType
    });

    // Find and execute handler
    const handler = this.handlers.get(messageType);
    
    if (!handler) {
      console.error('❌ [MESSAGE_ROUTER] No handler found for:', messageType);
      this.logger.warn(`No handler registered for message type: ${messageType}`);
      sendResponse({
        success: false,
        error: `Unknown message type: ${messageType}`
      });
      return;
    }

    console.log('✅ [MESSAGE_ROUTER] Handler found for:', messageType);

    try {
      console.log('🔍 [MESSAGE_ROUTER] Executing handler for:', messageType);
      
      // Execute handler
      const result = await handler(message, sender);
      
      console.log('✅ [MESSAGE_ROUTER] Handler result:', JSON.stringify(result, null, 2));
      
      // Send response
      const response = {
        success: true,
        ...result
      };
      
      console.log('✅ [MESSAGE_ROUTER] Sending response:', JSON.stringify(response, null, 2));
      sendResponse(response);
    } catch (error) {
      console.error('❌ [MESSAGE_ROUTER] Error handling message:', messageType, error);
      console.error('❌ [MESSAGE_ROUTER] Error stack:', error.stack);
      
      this.logger.error(`Error handling message ${messageType}`, error);
      
      const errorResponse = {
        success: false,
        error: error.message || 'Internal error'
      };
      
      console.log('❌ [MESSAGE_ROUTER] Sending error response:', JSON.stringify(errorResponse, null, 2));
      sendResponse(errorResponse);
    }
  }

  /**
   * Send a message to a specific tab
   */
  async sendToTab(tabId, message) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Send a message to all tabs
   */
  async sendToAllTabs(message) {
    const tabs = await this.getAllTabs();
    const promises = tabs.map(tab => 
      this.sendToTab(tab.id, message).catch(error => {
        this.logger.debug(`Failed to send message to tab ${tab.id}`, error);
        return null;
      })
    );
    
    return Promise.allSettled(promises);
  }

  /**
   * Send a message to the active tab
   */
  async sendToActiveTab(message) {
    const tabs = await this.getActiveTabs();
    if (tabs.length === 0) {
      throw new Error('No active tab found');
    }
    
    return this.sendToTab(tabs[0].id, message);
  }

  /**
   * Get all tabs
   */
  async getAllTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Get active tabs
   */
  async getActiveTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Register all default handlers
   */
  registerDefaultHandlers(handlers) {
    Object.entries(handlers).forEach(([messageType, handler]) => {
      this.registerHandler(messageType, handler);
    });
    
    this.logger.info(`Registered ${Object.keys(handlers).length} default handlers`);
  }

  /**
   * Get registered handler types
   */
  getRegisteredTypes() {
    return Array.from(this.handlers.keys());
  }
}

export default MessageRouter; 
// ===== ./background/managers/StateManager.js =====
import { BACKGROUND_EVENTS as EVENTS, STORAGE_KEYS, CONFIG, DEFAULT_TAGS, DEFAULT_PROFILES } from '../../shared/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * StateManager - Manages the global extension state
 */
class StateManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.logger = createLogger('StateManager');
    this.state = {
      extensionEnabled: true,
      // COMMENTED OUT: Auth functionality disabled
      // isAuthenticated: false,
      tabUrls: new Map(),
      tabCooldownMap: new Map(),
      profiles: [],
      isPowerUserMode: false,
      customizationToggle: false
    };
    // State snapshots for change detection
    this.profileSnapshot = null;
    this.stateSnapshot = null;
    this.logger.info('StateManager initialized');
  }

  async initialize() {
    try {
      await this.loadExtensionState();
      this.logger.info('State loaded from storage', this.state);
    } catch (error) {
      this.logger.error('Failed to initialize state', error);
    }
  }

  /**
   * Load extension state from Chrome storage
   */
  async loadExtensionState() {
    try {
      const result = await chrome.storage.local.get([
        STORAGE_KEYS.EXTENSION_ENABLED,
        STORAGE_KEYS.PROFILES,
        'userSettings' // Load power user mode and customization 
        // COMMENTED OUT: Auth functionality disabled
        // STORAGE_KEYS.IS_AUTHENTICATED
      ]);
      let needsSave = false;
      
      // Handle extension enabled state
      if (result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined) {
        this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED];
      } else {
        this.state.extensionEnabled = true; // Default value
        needsSave = true;
        this.logger.info('Extension enabled not found in storage, using default: true');
      }
      
      // Handle power user mode
      if (result.userSettings?.isPowerUserMode !== undefined) {
        this.state.isPowerUserMode = result.userSettings.isPowerUserMode;
      } else {
        this.state.isPowerUserMode = false; // Default value
        needsSave = true;
        this.logger.info('Power user mode not found in storage, using default: false');
      }

      // Handle customization toggle
      if (result.userSettings?.customizationToggle !== undefined) {
        this.state.customizationToggle = result.userSettings.customizationToggle;
      } else {
        this.state.customizationToggle = false; // Default value
        needsSave = true;
        this.logger.info('Customization toggle not found in storage, using default: false');
      }
      
      // Handle profiles
      if (result[STORAGE_KEYS.PROFILES] !== undefined && Array.isArray(result[STORAGE_KEYS.PROFILES]) && result[STORAGE_KEYS.PROFILES].length > 0) {
        this.state.profiles = result[STORAGE_KEYS.PROFILES];
        
        // Check for missing default profiles and add them
        const existingProfileNames = this.state.profiles.map(p => p.profileName);
        const missingDefaultProfiles = DEFAULT_PROFILES.filter(defaultProfile => 
          !existingProfileNames.includes(defaultProfile.profileName)
        );
        
        if (missingDefaultProfiles.length > 0) {
          // Add missing default profiles
          missingDefaultProfiles.forEach(missingProfile => {
            this.state.profiles.push(JSON.parse(JSON.stringify(missingProfile)));
          });
          needsSave = true;
          this.logger.info('Added missing default profiles:', missingDefaultProfiles.map(p => p.profileName));
        }
      } else {
        // No profiles exist - create all default profiles
        this.state.profiles = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
        needsSave = true;
        this.logger.info('Profiles not found in storage, created all default profiles');
      }
      
      // Save defaults to storage if any were missing
      if (needsSave) {
        await this.saveExtensionState();
        this.logger.info('Saved default values to storage');
      }
  
      // COMMENTED OUT: Auth functionality disabled
      // this.state.isAuthenticated = result[STORAGE_KEYS.IS_AUTHENTICATED] || false;
      this.logger.debug('Loaded state from storage', {
        extensionEnabled: this.state.extensionEnabled,
        profileCount: this.state.profiles.length,
        defaultProfileCount: this.state.profiles.filter(p => p.isDefault).length,
        userProfileCount: this.state.profiles.filter(p => !p.isDefault).length,
        isPowerUserMode: this.state.isPowerUserMode,
        customizationToggle: this.state.customizationToggle,
        savedDefaults: needsSave
      });
    } catch (error) {
      this.logger.error('Failed to load state from storage, setting defaults and saving', error);
      this.state.extensionEnabled = true;
      this.state.isPowerUserMode = false;
      this.state.customizationToggle = false;
      this.state.profiles = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
      try {
        await this.saveExtensionState();
        this.logger.info('Saved default values to storage after error');
      } catch (saveError) {
        this.logger.error('Failed to save default values to storage', saveError);
      }
    }
  }

  /**
   * Save extension state to Chrome storage
   */
  async saveExtensionState() {
    try {
      const dataToSave = {
        [STORAGE_KEYS.EXTENSION_ENABLED]: this.state.extensionEnabled,
        [STORAGE_KEYS.PROFILES]: this.state.profiles,
        userSettings: {
          isPowerUserMode: this.state.isPowerUserMode,
          customizationToggle: this.state.customizationToggle
        }
        // COMMENTED OUT: Auth functionality disabled
        // [STORAGE_KEYS.IS_AUTHENTICATED]: this.state.isAuthenticated
      };
        
      await chrome.storage.local.set(dataToSave);
      this.logger.debug('State saved to storage', dataToSave);
      
      // Emit state changed event
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        profiles: this.state.profiles,
        isPowerUserMode: this.state.isPowerUserMode,
        customizationToggle: this.state.customizationToggle
        // COMMENTED OUT: Auth functionality disabled
        // isAuthenticated: this.state.isAuthenticated
      });
    } catch (error) {
      this.logger.error('Failed to save state to storage', error);
    }
  }

  /**
   * Set extension enabled state
   */
  async setExtensionEnabled(enabled) {
    const previousState = this.state.extensionEnabled;
    this.state.extensionEnabled = enabled;
    
    await this.saveExtensionState();
    
    if (previousState !== enabled) {
      this.eventBus.emit(
        enabled ? EVENTS.EXTENSION_ENABLED : EVENTS.EXTENSION_DISABLED,
        { enabled }
      );
    }
    
    this.logger.info(`Extension ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Get extension enabled state
   */
  isExtensionEnabled() {
    return this.state.extensionEnabled;
  }

  // COMMENTED OUT: Auth functionality disabled
  /**
   * Set authentication state
   */
  // async setAuthenticated(isAuthenticated, user = null) {
  //   const previousState = this.state.isAuthenticated;
  //   this.state.isAuthenticated = isAuthenticated;
  //   
  //   await this.saveExtensionState();
  //   
  //   if (previousState !== isAuthenticated) {
  //     this.eventBus.emit(EVENTS.AUTH_STATE_CHANGED, {
  //       isAuthenticated,
  //       user
  //     });
  //   }
  //   
  //   this.logger.info(`Authentication state changed to ${isAuthenticated}`);
  // }

  /**
   * Get authentication state
   */
  // isAuthenticated() {
  //   return this.state.isAuthenticated;
  // }

  /**
   * Track tab URL
   */
  setTabUrl(tabId, url) {
    this.state.tabUrls.set(tabId, url);
    this.logger.debug(`Tab ${tabId} URL set to`, url);
  }

  /**
   * Get tab URL
   */
  getTabUrl(tabId) {
    return this.state.tabUrls.get(tabId);
  }

  /**
   * Remove tab tracking
   */
  removeTab(tabId) {
    this.state.tabUrls.delete(tabId);
    this.state.tabCooldownMap.delete(tabId);
    this.logger.debug(`Tab ${tabId} removed from tracking`);
  }

  /**
   * Check if URL is from an allowed website
   */
  isAllowedWebsite(url) {
    if (!url) return false;

    try {
      const hostname = new URL(url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');
      
      return CONFIG.ALLOWED_WEBSITES.some(allowedSite => {
        return cleanHostname === allowedSite || 
               cleanHostname.endsWith('.' + allowedSite);
      });
    } catch (error) {
      this.logger.error('Failed to check allowed website', error);
      return false;
    }
  }

  /**
   * Get all profiles
   */
  getProfiles() {
    return [...this.state.profiles];
  }

  /**
   * Get a specific profile by name
   */
  getProfile(profileName) {
    return this.state.profiles.find(profile => profile.profileName === profileName);
  }


  async addProfile(profileData) {
    if (!profileData.profileName || typeof profileData.profileName !== 'string') {
      throw new Error('Profile name must be a valid string');
    }
    // Check if profile already exists
    if (this.state.profiles.some(profile => profile.profileName === profileData.profileName)) {
      throw new Error('Profile with this name already exists');
    }

    const newProfile = {
      profileName: profileData.profileName,
      whitelistTags: Array.isArray(profileData.whitelistTags) ? profileData.whitelistTags : [],
      blacklistTags: Array.isArray(profileData.blacklistTags) ? profileData.blacklistTags : [],
      customWhitelist: Array.isArray(profileData.customWhitelist) ? profileData.customWhitelist : [],
      customBlacklist: Array.isArray(profileData.customBlacklist) ? profileData.customBlacklist : [],
      allowedWebsites: Array.isArray(profileData.allowedWebsites) ? profileData.allowedWebsites : [],
      isEnabled: Boolean(profileData.isEnabled),
      colour: profileData.colour || "#ff9823",
      isDefault: Boolean(profileData.isDefault) || false // User-created profiles are not default unless explicitly specified
    };

    this.state.profiles.push(newProfile);
    await this.saveExtensionState();
    this.logger.info(`Profile added: ${profileData.profileName}`, newProfile);
    return newProfile;
  }

  /**
   * Update an existing profile
   */
  async updateProfile(profileName, updates) {
    const profileIndex = this.state.profiles.findIndex(profile => profile.profileName === profileName);
    
    if (profileIndex === -1) {
      throw new Error('Profile not found');
    }

    const profile = this.state.profiles[profileIndex];
    
    // Update profile properties
    if (updates.whitelistTags !== undefined) {
      profile.whitelistTags = Array.isArray(updates.whitelistTags) ? updates.whitelistTags : [];
    }
    if (updates.blacklistTags !== undefined) {
      profile.blacklistTags = Array.isArray(updates.blacklistTags) ? updates.blacklistTags : [];
    }
    if (updates.customWhitelist !== undefined) {
      profile.customWhitelist = Array.isArray(updates.customWhitelist) ? updates.customWhitelist : [];
    }
    if (updates.customBlacklist !== undefined) {
      profile.customBlacklist = Array.isArray(updates.customBlacklist) ? updates.customBlacklist : [];
    }
    if (updates.allowedWebsites !== undefined) {
      profile.allowedWebsites = Array.isArray(updates.allowedWebsites) ? updates.allowedWebsites : [];
    }
    if (updates.isEnabled !== undefined) {
      profile.isEnabled = Boolean(updates.isEnabled);
    }
    if (updates.colour !== undefined) {
      profile.colour = updates.colour || "#ff9823";
    }
    if (updates.isDefault !== undefined) {
      profile.isDefault = Boolean(updates.isDefault);
    }

    await this.saveExtensionState();
    
    this.logger.info(`Profile updated: ${profileName}`, profile);
    return profile;
  }

  /**
   * Delete a profile
   */
  async deleteProfile(profileName) {
    const profileIndex = this.state.profiles.findIndex(profile => profile.profileName === profileName);
    
    if (profileIndex === -1) {
      throw new Error('Profile not found');
    }

    const deletedProfile = this.state.profiles.splice(profileIndex, 1)[0];
    
    await this.saveExtensionState();
    
    this.logger.info(`Profile deleted: ${profileName}`);
    return deletedProfile;
  }

  /**
   * Enable a specific profile
   */
  async enableProfile(profileName) {
    const profile = this.state.profiles.find(p => p.profileName === profileName);
    
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Enable the specified profile
    profile.isEnabled = true;

    await this.saveExtensionState();
    
    this.logger.info(`Profile enabled: ${profileName}`);
    return profile;
  }

  /**
   * Disable a specific profile
   */
  async disableProfile(profileName) {
    const profile = this.state.profiles.find(p => p.profileName === profileName);
    
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Disable the specified profile
    profile.isEnabled = false;

    await this.saveExtensionState();
    
    this.logger.info(`Profile disabled: ${profileName}`);
    return profile;
  }

  /**
   * Get all enabled profiles
   */
  getEnabledProfiles() {
    return this.state.profiles.filter(profile => profile.isEnabled);
  }

  /**
   * Get current state snapshot
   */
  getState() {
    return {
      extensionEnabled: this.state.extensionEnabled,
      // COMMENTED OUT: Auth functionality disabled
      // isAuthenticated: this.state.isAuthenticated,
      trackedTabs: this.state.tabUrls.size,
      profiles: this.state.profiles,
      isPowerUserMode: this.state.isPowerUserMode,
      customizationToggle: this.state.customizationToggle
    };
  }

  /**
   * Take a snapshot of current state for comparison
   */
  takeProfileSnapshot() {
    console.log('[stop heartbeat debug] Taking state snapshot for change detection', {
      profileCount: this.state.profiles.length,
      enabledProfiles: this.state.profiles.filter(p => p.isEnabled).map(p => p.profileName),
      isPowerUserMode: this.state.isPowerUserMode,
      customizationToggle: this.state.customizationToggle,
      profiles: this.state.profiles.map(p => ({
        name: p.profileName,
        enabled: p.isEnabled,
        whitelistCount: p.whitelistTags?.length || 0,
        blacklistCount: p.blacklistTags?.length || 0,
        customWhitelistCount: p.customWhitelist?.length || 0,
        customBlacklistCount: p.customBlacklist?.length || 0,
        websiteCount: p.allowedWebsites?.length || 0
      }))
    });
    this.stateSnapshot = {
      profiles: JSON.parse(JSON.stringify(this.state.profiles)),
      isPowerUserMode: this.state.isPowerUserMode,
      customizationToggle: this.state.customizationToggle
    };
    // Keep backward compatibility
    this.profileSnapshot = this.stateSnapshot.profiles;
  }

  /**
   * Check if there have been relevant changes since the snapshot
   * Returns true if refresh is needed
   */
  hasRelevantProfileChanges() {
    console.log('[stop heartbeat debug] Starting detailed state change analysis...');
    
    if (!this.profileSnapshot || !this.stateSnapshot) {
      console.log('[stop heartbeat debug] State change analysis: NO SNAPSHOT EXISTS - returning false');
      return false;
    }
    
    // Check power user mode changes
    if (this.state.isPowerUserMode !== this.stateSnapshot.isPowerUserMode) {
      console.log('[stop heartbeat debug] State change detected: POWER USER MODE CHANGED', {
        was: this.stateSnapshot.isPowerUserMode,
        now: this.state.isPowerUserMode
      });
      return true;
    }
    
    // Check customization toggle changes
    if (this.state.customizationToggle !== this.stateSnapshot.customizationToggle) {
      console.log('[stop heartbeat debug] State change detected: CUSTOMIZATION TOGGLE CHANGED', {
        was: this.stateSnapshot.customizationToggle,
        now: this.state.customizationToggle
      });
      return true;
    }
    
    const current = this.state.profiles;
    const snapshot = this.profileSnapshot;
    
    console.log('[stop heartbeat debug] Profile counts:', {
      current: current.length,
      snapshot: snapshot.length
    });
    
    if (current.length !== snapshot.length) {
      console.log('[stop heartbeat debug] Profile change detected: COUNT MISMATCH - refresh needed');
      return true;
    }
    
    for (let i = 0; i < current.length; i++) {
      const curr = current[i];
      const snap = snapshot.find(p => p.profileName === curr.profileName);
      
      console.log('[stop heartbeat debug] Analyzing profile:', curr.profileName);
      
      if (!snap) {
        console.log('[stop heartbeat debug] Profile change detected: NEW PROFILE FOUND - refresh needed');
        return true;
      }
      
      if (curr.isEnabled !== snap.isEnabled) {
        console.log('[stop heartbeat debug] Profile change detected: ENABLED STATE CHANGED', {
          profile: curr.profileName,
          was: snap.isEnabled,
          now: curr.isEnabled
        });
        return true;
      }
      
      if (JSON.stringify(curr.whitelistTags?.sort()) !== JSON.stringify(snap.whitelistTags?.sort())) {
        console.log('[stop heartbeat debug] Profile change detected: WHITELIST TAGS CHANGED', {
          profile: curr.profileName,
          was: snap.whitelistTags,
          now: curr.whitelistTags
        });
        return true;
      }
      
      if (JSON.stringify(curr.blacklistTags?.sort()) !== JSON.stringify(snap.blacklistTags?.sort())) {
        console.log('[stop heartbeat debug] Profile change detected: BLACKLIST TAGS CHANGED', {
          profile: curr.profileName,
          was: snap.blacklistTags,
          now: curr.blacklistTags
        });
        return true;
      }
      
      if (JSON.stringify(curr.allowedWebsites?.sort()) !== JSON.stringify(snap.allowedWebsites?.sort())) {
        console.log('[stop heartbeat debug] Profile change detected: ALLOWED WEBSITES CHANGED', {
          profile: curr.profileName,
          was: snap.allowedWebsites,
          now: curr.allowedWebsites
        });
        return true;
      }
      
      if (JSON.stringify(curr.customWhitelist?.sort()) !== JSON.stringify(snap.customWhitelist?.sort())) {
        console.log('[stop heartbeat debug] Profile change detected: CUSTOM WHITELIST CHANGED', {
          profile: curr.profileName,
          was: snap.customWhitelist,
          now: curr.customWhitelist
        });
        return true;
      }
      
      if (JSON.stringify(curr.customBlacklist?.sort()) !== JSON.stringify(snap.customBlacklist?.sort())) {
        console.log('[stop heartbeat debug] Profile change detected: CUSTOM BLACKLIST CHANGED', {
          profile: curr.profileName,
          was: snap.customBlacklist,
          now: curr.customBlacklist
        });
        return true;
      }
      
      console.log('[stop heartbeat debug] Profile unchanged:', curr.profileName);
    }
    
    console.log('[stop heartbeat debug] State change analysis: NO CHANGES DETECTED - refresh not needed');
    return false;
  }

  /**
   * Get all user settings in one call - this encapsulates all loading logic
   */
  async getUserSettings() {
    try {
      this.logger.debug('Getting all user settings');
      
      // Ensure we have the latest data from storage
      await this.loadExtensionState();
      
      const settings = {
        extensionEnabled: this.state.extensionEnabled,
        profiles: [...this.state.profiles], // Return a copy
        isPowerUserMode: this.state.isPowerUserMode,
        customizationToggle: this.state.customizationToggle,
      };

      this.logger.info('User settings retrieved', {
        extensionEnabled: settings.extensionEnabled,
        profileCount: settings.profiles.length,
        enabledProfiles: settings.profiles.filter(p => p.isEnabled).map(p => p.profileName),
        isPowerUserMode: settings.isPowerUserMode,
        customizationToggle: settings.customizationToggle,
      });

      return settings;
    } catch (error) {
      this.logger.error('Failed to get user settings', error);
      throw error;
    }
  }

  /**
   * Update user settings - handles any settings updates
   */
  async updateUserSettings(newSettings) {
    try {
      this.logger.debug('Updating user settings', newSettings);
      
      let settingsChanged = false;

      // Handle power user mode update
      if (newSettings.hasOwnProperty('isPowerUserMode') && 
          newSettings.isPowerUserMode !== this.state.isPowerUserMode) {
        this.state.isPowerUserMode = newSettings.isPowerUserMode;
        settingsChanged = true;
        this.logger.info(`Power user mode updated to: ${newSettings.isPowerUserMode}`);
      }

      // Handle extension enabled state update
      if (newSettings.hasOwnProperty('extensionEnabled') && 
          newSettings.extensionEnabled !== this.state.extensionEnabled) {
        this.state.extensionEnabled = newSettings.extensionEnabled;
        settingsChanged = true;
        this.logger.info(`Extension enabled updated to: ${newSettings.extensionEnabled}`);
      }

      // Handle customization toggle update
      if (newSettings.hasOwnProperty('customizationToggle') && 
          newSettings.customizationToggle !== this.state.customizationToggle) {
        this.state.customizationToggle = newSettings.customizationToggle;
        settingsChanged = true;
        this.logger.info(`Customization toggle updated to: ${newSettings.customizationToggle}`);
      }

      // Save to storage if any settings changed
      if (settingsChanged) {
        await this.saveExtensionState();
        this.logger.info('User settings updated and saved to storage');
      } else {
        this.logger.debug('No settings changes detected, skipping save');
      }

      return { success: true, settingsChanged };
    } catch (error) {
      this.logger.error('Failed to update user settings', error);
      throw error;
    }
  }

  /**
   * Set power user mode
   */
  async setPowerUserMode(enabled) {
    try {
      this.state.isPowerUserMode = enabled;
      
      // Save to Chrome storage
      const userSettings = { 
        isPowerUserMode: enabled,
        customizationToggle: this.state.customizationToggle
      };
      await chrome.storage.local.set({ userSettings });
      
      this.logger.info(`Power user mode ${enabled ? 'enabled' : 'disabled'}`);
      
      // Emit event for any listeners
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        profiles: this.state.profiles,
        isPowerUserMode: this.state.isPowerUserMode,
        customizationToggle: this.state.customizationToggle
      });
      
      return true;
    } catch (error) {
      this.logger.error('Failed to set power user mode', error);
      throw error;
    }
  }

  /**
   * Get power user mode state
   */
  isPowerUserModeEnabled() {
    return this.state.isPowerUserMode;
  }

  /**
   * Set customization toggle state
   */
  async setCustomizationToggle(enabled) {
    try {
      this.state.customizationToggle = enabled;
      
      // Save to Chrome storage
      const userSettings = { 
        isPowerUserMode: this.state.isPowerUserMode,
        customizationToggle: enabled
      };
      await chrome.storage.local.set({ userSettings });
      
      this.logger.info(`Customization toggle ${enabled ? 'enabled' : 'disabled'}`);
      
      // Emit event for any listeners
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        profiles: this.state.profiles,
        isPowerUserMode: this.state.isPowerUserMode,
        customizationToggle: this.state.customizationToggle
      });
      
      return true;
    } catch (error) {
      this.logger.error('Failed to set customization toggle', error);
      throw error;
    }
  }

  /**
   * Get customization toggle state
   */
  isCustomizationToggleEnabled() {
    return this.state.customizationToggle;
  }


}

export default StateManager;
// ===== ./background/managers/TabManager.js =====
import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES, CONFIG } from '../../shared/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * TabManager - Manages tab operations and content script communication
 */
class TabManager {
  constructor(eventBus, stateManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.logger = createLogger('TabManager');
    this.setupEventListeners();
  }

  /**
   * Setup Chrome tab event listeners
   */
  setupEventListeners() {
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdated(tabId, changeInfo, tab);
    });

    this.logger.info('Tab event listeners setup');
  }

  /**
   * Handle tab update events
   */
  async handleTabUpdated(tabId, changeInfo, tab) {
    if (changeInfo.url) {
      try {
        await this.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.URL_CHANGED,
          url: changeInfo.url
        });
        this.logger.info(`URL changed message sent to tab ${tabId}: ${changeInfo.url}`);
      } catch (error) {
        this.logger.debug(`Failed to send URL change message to tab ${tabId}`, error);
      }
    }
  }

  /**
   * Handle tab removal
   */
  handleTabRemoved(tabId) {
    this.stateManager.removeTab(tabId);
    this.eventBus.emit(EVENTS.TAB_REMOVED, { tabId });
    this.logger.debug(`Tab ${tabId} removed`);
  }

  handleTabActivated(activeInfo) {
    this.eventBus.emit(EVENTS.TAB_ACTIVATED, activeInfo);
    this.logger.debug(`Tab ${activeInfo.tabId} activated`);
  }

  async enableTab(
    tabId,
    url = null,
    maxRetries = CONFIG.TAB_ENABLE_MAX_RETRIES,
    delay = CONFIG.TAB_ENABLE_RETRY_DELAY,
    attempt = 1
  ) {
    if (!this.stateManager.isExtensionEnabled()) {
      this.logger.debug(`Extension disabled, skipping tab ${tabId}`);
      return;
    }

    try {
      await this.sendMessageToTab(tabId, {
        type: MESSAGE_TYPES.ENABLE,
        url: url // Send URL so content script can load its own config
      });
      
      this.eventBus.emit(EVENTS.TAB_READY, { tabId, url });
      this.logger.info(`Tab ${tabId} enabled successfully`);
    } catch (error) {
      const isContentScriptNotReady = error.message?.includes('Receiving end does not exist');
      
      if (isContentScriptNotReady && attempt < maxRetries) {
        this.logger.debug(`Retry ${attempt}/${maxRetries} for tab ${tabId}`);
        
        setTimeout(() => {
          this.enableTab(tabId, url, maxRetries, delay, attempt + 1);
        }, delay);
      } else {
        this.logger.error(`Failed to enable tab ${tabId} after ${attempt} attempts`, error);
      }
    }
  }

  /**
   * Send message to a specific tab
   */
  async sendMessageToTab(tabId, message) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Send message to all tabs
   */
  async sendMessageToAllTabs(message) {
    const tabs = await this.getAllTabs();
    const promises = tabs.map(tab => 
      this.sendMessageToTab(tab.id, message).catch(error => {
        this.logger.debug(`Failed to send message to tab ${tab.id}`, error);
        return null;
      })
    );
    
    const results = await Promise.allSettled(promises);
    const successCount = results.filter(r => r.status === 'fulfilled').length;
    
    this.logger.info(`Message sent to ${successCount}/${tabs.length} tabs`);
    return results;
  }

  /**
   * Get all tabs
   */
  async getAllTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Get active tab in current window
   */
  async getActiveTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0] || null);
      });
    });
  }

  /**
   * Create a new tab
   */
  async createTab(url, options = {}) {
    return new Promise((resolve) => {
      chrome.tabs.create({ url, ...options }, (tab) => {
        resolve(tab);
      });
    });
  }

  /**
   * Update a tab
   */
  async updateTab(tabId, updateProperties) {
    return new Promise((resolve, reject) => {
      chrome.tabs.update(tabId, updateProperties, (tab) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(tab);
        }
      });
    });
  }

  /**
   * Get tab by ID
   */
  async getTab(tabId) {
    return new Promise((resolve, reject) => {
      chrome.tabs.get(tabId, (tab) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(tab);
        }
      });
    });
  }

  /**
   * Query tabs
   */
  async queryTabs(queryInfo) {
    return new Promise((resolve) => {
      chrome.tabs.query(queryInfo, (tabs) => {
        resolve(tabs);
      });
    });
  }
}

export default TabManager; 
// ===== ./background/utils/logger.js =====
/**
 * Logger utility for background scripts
 */
class Logger {
  constructor(module) {
    this.module = module;
    this.enabled = true;
    this.logLevel = 'info'; // 'debug', 'info', 'warn', 'error'
  }

  _shouldLog(level) {
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return this.enabled && messageLevelIndex >= currentLevelIndex;
  }

  _format(level, message, ...args) {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const prefix = `[${timestamp}] [${this.module}] ${level.toUpperCase()}:`;
    return [prefix, message, ...args];
  }

  debug(message, ...args) {
    if (this._shouldLog('debug')) {
      // console.log(...this._format('debug', message, ...args));
    }
  }

  info(message, ...args) {
    if (this._shouldLog('info')) {
      // console.log(...this._format('info', message, ...args));
    }
  }

  warn(message, ...args) {
    if (this._shouldLog('warn')) {
      // console.warn(...this._format('warn', message, ...args));
    }
  }

  error(message, ...args) {
    if (this._shouldLog('error')) {
      // console.error(...this._format('error', message, ...args));
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  setLogLevel(level) {
    this.logLevel = level;
  }
}

// Factory function to create loggers
export function createLogger(module) {
  return new Logger(module);
}

// Global logger configuration
export const LoggerConfig = {
  setGlobalLogLevel(level) {
    // This would be used to set log level for all loggers
    // In a real implementation, we'd track all created loggers
    // console.log(`[Logger] Global log level set to: ${level}`);
  },
  
  setGlobalEnabled(enabled) {
    // console.log(`[Logger] Global logging ${enabled ? 'enabled' : 'disabled'}`);
  }
};

export default Logger; 
// ===== ./content/core/ConfigManager.js =====
class ConfigManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.config = this.getDefaultConfig();
  }

  /**
   * Get default configuration
   * @returns {Object} Default config
   */
  getDefaultConfig() {
    return {
      tagsToIgnore: [],
      skipExtraction: true,
      hidingMethod: HIDING_METHODS.DISPLAY
    };
  }

  async setConfigFromUrl(url) {
    try {
      console.log('🔧 CONFIG: Loading config for URL:', url);
      await this.loadConfig();
      let matchedConfig = null;
      let matchedSiteName = null;
      
      console.log('🔧 CONFIG: Available site configs:', Object.keys(this.siteConfigs));
      
      for (const [siteName, siteConfig] of Object.entries(this.siteConfigs)) {
        if (siteConfig.urlPattern) {
          try {
            const pattern = new RegExp(siteConfig.urlPattern);
            console.log(`🔧 CONFIG: Testing ${siteName} pattern "${siteConfig.urlPattern}" against URL`);
            if (pattern.test(url)) {
              matchedConfig = siteConfig;
              matchedSiteName = siteName;
              console.log(`✅ CONFIG: Matched config "${siteName}" with skipExtraction: ${siteConfig.skipExtraction}`);
              break;
            } else {
              console.log(`❌ CONFIG: No match for ${siteName}`);
            }
          } catch (regexError) {
            console.error('Invalid regex pattern for', siteName, ':', siteConfig.urlPattern, regexError);
          }
        }
      }
      
      if (matchedConfig) {
        console.log('🔧 CONFIG: Applying matched config:', matchedSiteName, matchedConfig);
        this.applyConfig(matchedConfig);
        return;
      }
      
      // No specific config found, use defaults
      console.log('🔧 CONFIG: No config matched, using defaults');
      this.resetToDefaults();
    } catch (error) {
      console.error('Error loading config for URL:', url, error);
      this.resetToDefaults();
      throw error;
    }
  }

  /**
   * Apply configuration
   * @param {Object} config - Configuration object
   * @returns {boolean} Success status
   */
  applyConfig(config) {
    if (!config || typeof config !== 'object') {
      return;
    }
    
    this.config = { ...this.config, ...config };
    this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
  }

  resetConfig() {
    const oldConfig = { ...this.config };
    this.config = this.getDefaultConfig();
    
    if (JSON.stringify(oldConfig) !== JSON.stringify(this.config)) {
      this.eventBus.emit(EVENTS.CONFIG_RESET, this.config);
    }
  }

  getConfig() {
    return { ...this.config };
  }

  /**
   * Get tags to ignore
   * @returns {Array<string>} Tags to ignore
   */
  getTagsToIgnore() {
    return [...this.config.tagsToIgnore];
  }


  /**
   * Check if extraction should be skipped
   * @returns {boolean} Skip extraction flag
   */
  shouldSkipExtraction() {
    return this.config.skipExtraction;
  }

  /**
   * Get hiding method
   * @returns {string} Hiding method
   */
  getHidingMethod() {
    return this.config.hidingMethod;
  }

  /**
   * Update specific config property
   * @param {string} key - Config key
   * @param {any} value - Config value
   */
  updateConfigProperty(key, value) {
    if (key in this.config) {
      const oldValue = this.config[key];
      this.config[key] = value;
      
      if (oldValue !== value) {
        this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
      }
    }
  }

  destroy() {
    this.resetConfig();
  }

  async loadConfig() {
    try {
      const response = await fetch(chrome.runtime.getURL('content/config.json'));
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const config = await response.json();
      this.siteConfigs = config; // The config.json has site configs at root level
      
      return config;
    } catch (error) {
      this.siteConfigs = {};
      throw error;
    }
  }

  resetToDefaults() {
    this.resetConfig();
  }
} 
// ===== ./content/core/EventBus.js =====
/**
 * EventBus provides a decoupled communication mechanism between modules
 * using the publish-subscribe pattern
 */
class EventBus {
  constructor() {
    this.events = new Map();
    this.oneTimeEvents = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event).add(callback);
    
    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Subscribe to an event only once
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  once(event, callback) {
    const wrappedCallback = (...args) => {
      callback(...args);
      this.off(event, wrappedCallback);
    };
    
    this.on(event, wrappedCallback);
  }

  /**
   * Unsubscribe from an event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  off(event, callback) {
    if (!this.events.has(event)) {
      return;
    }
    
    this.events.get(event).delete(callback);
    
    if (this.events.get(event).size === 0) {
      this.events.delete(event);
    }
  }

  /**
   * Emit an event
   * @param {string} event - Event name
   * @param {...any} args - Arguments to pass to callbacks
   */
  emit(event, ...args) {
    
    if (!this.events.has(event)) {
      return;
    }
    
    const callbacks = this.events.get(event);
    callbacks.forEach(callback => {
      try {
        callback(...args);
      } catch (error) {
        // Error handling removed
      }
    });
  }

  /**
   * Remove all listeners for an event
   * @param {string} event - Event name
   */
  removeAllListeners(event) {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }

  /**
   * Get listener count for an event
   * @param {string} event - Event name
   * @returns {number} Number of listeners
   */
  listenerCount(event) {
    return this.events.has(event) ? this.events.get(event).size : 0;
  }

  /**
   * Destroy the event bus
   */
  destroy() {
    this.events.clear();
    this.oneTimeEvents.clear();
  }
}

// Event names used across the extension
const EVENTS = {
  // Configuration events
  CONFIG_UPDATED: 'config:updated',
  CONFIG_RESET: 'config:reset',
  
  // Grid events
  GRIDS_DETECTED: 'grids:detected',
  GRIDS_UPDATED: 'grids:updated',
  GRID_CHILDREN_HIDDEN: 'grids:children-hidden',
  
  // DOM events
  DOM_MUTATED: 'dom:mutated',
  DOM_READY: 'dom:ready',
  
  // Navigation events
  NAVIGATION_START: 'navigation:start',
  NAVIGATION_COMPLETE: 'navigation:complete',
  
  // Extension state events
  EXTENSION_ENABLED: 'extension:enabled',
  EXTENSION_DISABLED: 'extension:disabled',
  
  // Analysis events
  ANALYSIS_REQUESTED: 'analysis:requested',
  ANALYSIS_COMPLETE: 'analysis:complete',
  
  // UI events
  NOTIFICATION_SHOW: 'notification:show',
  NOTIFICATION_UPDATE: 'notification:update',
  NOTIFICATION_HIDE: 'notification:hide',
  
  // Message events
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_SENT: 'message:sent'
}; 
// ===== ./content/core/ExtensionController.js =====

class ExtensionController {
  constructor() {
    this.isDisabled = false;
    this.analysisTimeout = null;
    this.eventBus = new EventBus();
    this.configManager = new ConfigManager(this.eventBus);
    this.gridManager = new GridManager();
    this.domObserver = new DOMObserver(this.eventBus);
    this.messageHandler = new MessageHandler(this.eventBus);
    this.notificationManager = new NotificationManager();
    this.elementEffects = new ElementEffects();
    this.contentFingerprint = new ContentFingerprint();
    this.setupEventListeners();
    this.messageHandler.setupMessageListener();
  }

  setupEventListeners() {
    this.eventBus.on(EVENTS.DOM_MUTATED, async (data) => {
      await this.handleDOMMutation(data);
    });

    this.eventBus.on("message:disable", ({ sendResponse }) => {
      this.handleDisable(sendResponse);
    });

    this.eventBus.on("message:enable", ({ config, sendResponse }) => {
      this.handleEnable(config, sendResponse);
    });
    this.eventBus.on(
      "message:hide-grid-children",
      ({ gridInstructions, sendResponse }) => {
        this.handleHideGridChildren(gridInstructions, sendResponse);
      },
    );
    this.eventBus.on("message:stop-observing", ({ sendResponse }) => {
      this.handleStopObserving(sendResponse);
    });
    this.eventBus.on(
      "message:unhide-element",
      ({ elementId, sendResponse }) => {
        this.handleUnhideElement(elementId, sendResponse);
      },
    );

    this.eventBus.on(
      "message:restore-all-elements",
      ({ sendResponse }) => {
        this.handleRestoreAllElements(sendResponse);
      },
    );

    this.eventBus.on("message:get-hidden-elements", ({ sendResponse }) => {
      this.handleGetHiddenElements(sendResponse);
    });

    this.eventBus.on("message:url-changed", ({ url }) => {
      this.handleUrlChanged(url);
    });

    this.eventBus.on("message:error", ({ errorMessage, errorType, sendResponse }) => {
      this.handleError(errorMessage, errorType, sendResponse);
    });

    this.eventBus.on(EVENTS.CONFIG_UPDATED, (config) => {
      this.handleConfigUpdate(config);
    });
  }

  handleConfigUpdate(config) {
    if (!config) {
      return;
    }
    if (config.tagsToIgnore) {
      this.gridManager.setTagsToIgnore(config.tagsToIgnore);
      this.domObserver.setTagsToIgnore(config.tagsToIgnore);
    }
  }
  async enable() {
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;

      if (!isExtensionEnabled) {
        this.isDisabled = true;
        return;
      }
    } catch (error) {
      console.warn("🧠 TOPAZ INITIAL: Could not check extension enabled state, proceeding with initialization", error);
    }
    // COMMENTED OUT: Login functionality disabled
    // try {
    //   const response = await this.messageHandler.sendMessageToBackground({ type: MESSAGE_TYPES.GET_AUTH_STATE });

    //   if (!response?.authState?.isAuthenticated) {
    //     console.log("🧠 TOPAZ INITIAL: User not authenticated, skipping initial extraction");
    //     this.isDisabled = true;
    //     this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
    //     console.timeEnd("🧠 TOPAZ INITIAL: Config Loading");
    //     return;
    //   }
    // } catch (error) {
    //   console.warn("🧠 TOPAZ INITIAL: Could not check authentication status, proceeding with initialization", error);
    // }

    this.isDisabled = false;
    await this.configManager.setConfigFromUrl(window.location.href);
    console.timeEnd("🧠 TOPAZ INITIAL: Config Loading");

    const shouldSkip = this.configManager.shouldSkipExtraction();
    console.log('🔧 CONFIG: shouldSkipExtraction:', shouldSkip);
    console.log('🔧 CONFIG: Current config:', this.configManager.getConfig());
    
    if (!shouldSkip) {
      console.time("🧠 TOPAZ INITIAL: Grid Detection");
      await this.performInitialExtraction();
      console.timeEnd("🧠 TOPAZ INITIAL: Grid Detection");
    } else {
      console.log('🚫 TOPAZ INITIAL: Skipping extraction due to config');
    }
    this.eventBus.emit(EVENTS.EXTENSION_ENABLED);
  }

  async disable() {
    console.log("🧠 TOPAZ DISABLE: Disabling extension");
    this.isDisabled = true;
    this.domObserver.stopObserving();
    this.clearAnalysisTimeout();
    await this.elementEffects.restoreAllElements();
    this.gridManager.reset();
    this.contentFingerprint.clear();
    this.notificationManager.hide();
    this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
  }

  async performInitialExtraction() {
    if (this.isDisabled || this.configManager.shouldSkipExtraction()) {
      return;
    }
    console.log("🧠 TOPAZ INITIAL: Performing initial extraction");
    
    // Check if analysis is required before doing any work
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      console.log("🚫 TOPAZ INITIAL: No active profiles, skipping extraction");
      return;
    }
    
    this.gridManager.findAllGridContainers();

    const elementsToBlur = this.gridManager.getElementsToBlur();
    this.elementEffects.blurElements(elementsToBlur);

    const allGrids = this.gridManager.getAllGrids();
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: 0,
      grids: []
    };

    console.group(`🚀 INITIAL EXTRACTION: Processing ${allGrids.length} detected grids`);
    for (const grid of allGrids) {
      console.group(`🔍 INITIAL GRID ANALYSIS: Grid ${grid.id} with ${grid.children.length} children`);
      console.log('Grid element:', grid.element);
      console.log('Grid text preview:', grid.element.innerText.substring(0, 100) + '...');

      const childrenToAnalyze = [];

      for (const child of grid.children) {
        console.group(`🔍 Child ${child.id} initial analysis check`);
        console.log('Child element:', child.element);
        console.log('Child text:', child.text);

        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          console.log(`🗑️ AUTO-DELETE: Child ${child.id} matches previously deleted content (${autoDeleteResult.reason})`);

          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            console.log(`✅ AUTO-HIDDEN: Child ${child.id}`);
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
          console.log(`✅ QUEUED FOR INITIAL ANALYSIS: Child ${child.id}`);
        } else {
          console.log(`❌ SKIPPED (DUPLICATE): Child ${child.id}`);
        }
        console.groupEnd();
      }

      console.log(`📋 INITIAL ANALYSIS SUMMARY: ${childrenToAnalyze.length}/${grid.children.length} children queued for analysis`);

      if (childrenToAnalyze.length > 0) {
        gridStructure.grids.push({
          id: grid.id,
          totalChildren: childrenToAnalyze.length,
          gridText: grid.element.innerText,
          children: childrenToAnalyze.map(child => ({
            id: child.id,
            text: child.text
          }))
        });
        console.log(`📤 ADDED TO INITIAL ANALYSIS QUEUE: Grid ${grid.id} with ${childrenToAnalyze.length} children`);
      } else {
        console.log(`🚫 GRID SKIPPED: No new content for initial analysis`);
      }
      console.groupEnd();
    }
    console.groupEnd();

    gridStructure.totalGrids = gridStructure.grids.length;

    if (gridStructure.totalGrids > 0) {
      console.group(`📤 SENDING FOR INITIAL ANALYSIS: ${gridStructure.totalGrids} grids with content`);

      let totalChildrenForAnalysis = 0;
      gridStructure.grids.forEach(grid => {
        totalChildrenForAnalysis += grid.children.length;
        console.log(`Grid ${grid.id}: ${grid.children.length} children`);
      });

      console.log(`📊 FINAL INITIAL ANALYSIS SUMMARY: ${totalChildrenForAnalysis} total children being sent for analysis`);

      this.sendGridStructureForAnalysis(gridStructure);

      console.time("🧠 TOPAZ INITIAL: Storing fingerprints");
      for (const gridData of gridStructure.grids) {
        const grid = this.gridManager.getGridById(gridData.id);
        if (grid) {
          const elementsToStore = [];
          for (const childData of gridData.children) {
            const child = grid.children.find(c => c.id === childData.id);
            if (child && child.element) {
              elementsToStore.push(child.element);
            }
          }

          if (elementsToStore.length > 0) {
            const results = this.contentFingerprint.storeFingerprints(elementsToStore);
            console.log(`📝 TOPAZ INITIAL: Stored ${results.stored} fingerprints for grid ${grid.id}`);
          }
        }
      }
      console.timeEnd("🧠 TOPAZ INITIAL: Storing fingerprints");
      console.groupEnd();
    } else {
      console.log(`🚫 NO INITIAL ANALYSIS NEEDED: All content was duplicate or no grids detected`);
    }

    const stats = this.contentFingerprint.getStats();
    console.log(`📊 TOPAZ Initial Fingerprint Stats: ${stats.totalFingerprints} unique fingerprints stored, ${stats.deletedFingerprints} deleted fingerprints tracked (threshold: ${stats.hammingThreshold}, min length: ${stats.minTextLength})`);

    this.domObserver.startObserving();
  }

  async handleUrlChanged(url) {
    this.clearAnalysisTimeout();
    this.gridManager.reset();
    this.contentFingerprint.clear();
    await this.configManager.setConfigFromUrl(url);
  }

  async handleDOMMutation(data) {
    // Log detailed mutation information with actual DOM objects
    console.group(`🔄 DOM MUTATION DETECTED - ${data.mutations?.length || 0} mutations`);
    console.log('Full mutation data:', data);
    console.log('Timestamp:', data.timestamp);

    /*if (data.mutations && data.mutations.length > 0) {
      data.mutations.forEach((mutation, index) => {
        console.group(`Mutation ${index + 1}/${data.mutations.length} - Type: ${mutation.type}`);
        console.log('Target element:', mutation.target);
        console.log('Target tagName:', mutation.target?.tagName);
        console.log('Target className:', mutation.target?.className);
        console.log('Target id:', mutation.target?.id);

        if (mutation.addedNodes && mutation.addedNodes.length > 0) {
          console.log(`Added nodes (${mutation.addedNodes.length}):`, mutation.addedNodes);
          mutation.addedNodes.forEach((node, nodeIndex) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              console.log(`  Added element ${nodeIndex + 1}: ${node.tagName} (class: ${node.className}, id: ${node.id})`);
            }
          });
        }

        if (mutation.removedNodes && mutation.removedNodes.length > 0) {
          console.log(`Removed nodes (${mutation.removedNodes.length}):`, mutation.removedNodes);
          mutation.removedNodes.forEach((node, nodeIndex) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              console.log(`  Removed element ${nodeIndex + 1}: ${node.tagName} (class: ${node.className}, id: ${node.id})`);
            }
          });
        }

        if (mutation.attributeName) {
          console.log('Attribute changed:', mutation.attributeName);
          console.log('Old value:', mutation.oldValue);
          console.log('New value:', mutation.target?.getAttribute(mutation.attributeName));
        }

        console.groupEnd();
      });
      }*/
    console.groupEnd();

    console.log(`[Topaz mutation] DOM mutation triggered - Extension disabled: ${this.isDisabled}, Skip extraction: ${this.configManager.shouldSkipExtraction()}`);

    if (this.isDisabled) {
      console.log(`[Topaz mutation] 🚫 MUTATION SKIPPED: Extension is disabled`);
      return;
    }

    if (this.configManager.shouldSkipExtraction()) {
      console.log(`[Topaz mutation] 🚫 MUTATION SKIPPED: Extraction should be skipped (likely due to URL filtering or configuration)`);
      return;
    }
    
    // Check if analysis is required before doing any work
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      console.log(`[Topaz mutation] 🚫 MUTATION SKIPPED: No active profiles`);
      return;
    }
    
    console.log(`[Topaz mutation] ✅ Processing DOM mutation - URL: ${window.location.href}`);
    const previousGrids = this.gridManager.getAllGrids().map((grid) => ({
      id: grid.id,
      element: grid.element,
      childrenData: new Map(
        grid.children.map((child) => [child.id, child.text]),
      ),
    }));
    const newGrids = this.gridManager.findAllGridContainers();
    const currentGrids = this.gridManager.getAllGrids();
    const gridStructure = [];
    for (const grid of newGrids) {
      const childrenToAnalyze = [];

      for (const child of grid.children) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }

      if (childrenToAnalyze.length > 0) {
        this.elementEffects.blurElements(childrenToAnalyze);

        gridStructure.push({
          id: grid.id,
          gridText: grid.element.innerText,
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
          })),
        });
      }
    }

    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) continue;

      this.gridManager.updateGridChildren(currentGrid);

      const newChildren = currentGrid.children.filter(
        (child) => !previousGrid.childrenData.has(child.id),
      );

      const changedChildren = currentGrid.children.filter(
        (child) =>
          previousGrid.childrenData.has(child.id) &&
          previousGrid.childrenData.get(child.id) !== child.text,
      );

      const childrenToAnalyze = [];

      for (const child of newChildren) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }
      for (const child of changedChildren) {
        const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);

        if (autoDeleteResult.shouldDelete) {
          const hidingMethod = this.configManager.getHidingMethod();
          const hiddenCount = this.elementEffects.hideElements([{
            id: child.id,
            element: child.element
          }], hidingMethod);

          if (hiddenCount > 0) {
            this.notificationManager.incrementBlockedCount(hiddenCount);
            this.messageHandler.sendMessageToBackground({
              type: MESSAGE_TYPES.CONTENT_BLOCKED,
              blockedCount: hiddenCount,
              currentUrl: window.location.href,
            });
          }
        } else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
          childrenToAnalyze.push(child);
        }
      }
      if (childrenToAnalyze.length > 0) {
        this.elementEffects.blurElements(childrenToAnalyze);
        gridStructure.push({
          id: currentGrid.id,
          gridText: currentGrid.element.innerText,
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
          })),
        });
      }
    }

    if (gridStructure.length > 0) {
      let totalChildrenForAnalysis = 0;
      gridStructure.forEach(grid => {
        totalChildrenForAnalysis += grid.children.length;
      });
      const analysisData = {
        timestamp: new Date().toISOString(),
        totalGrids: gridStructure.length,
        grids: gridStructure,
      };
      this.sendGridStructureForAnalysis(analysisData);
      for (const grid of gridStructure) {
        const gridObj = this.gridManager.getGridById(grid.id);
        if (gridObj) {
          const elementsToStore = [];
          for (const childData of grid.children) {
            const child = gridObj.children.find(c => c.id === childData.id);
            if (child && child.element) {
              elementsToStore.push(child.element);
            }
          }

          if (elementsToStore.length > 0) {
            this.contentFingerprint.storeFingerprints(elementsToStore);
          }
        }
      }
    }
  }
  async checkAnalysisRequired() {
    try {
      const response = await this.messageHandler
        .sendMessageToBackground({
          type: MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
          gridStructure: null, // Not needed for the check
        });

      return response.analysisRequired;
    } catch (error) {
      // If check fails, assume analysis is required and continue
      console.warn('Failed to check if analysis is required, assuming analysis is needed:', error);
      return true;
    }
  }

  async sendGridStructureForAnalysis(gridStructure) {
    if (this.isDisabled || !gridStructure || gridStructure.totalGrids === 0) {
      return;
    }
    this.clearAnalysisTimeout();
    this.analysisTimeout = setTimeout(() => {
      if (!this.isDisabled) {
        this.elementEffects.clearAllBlurs();
      }
      this.analysisTimeout = null;
    }, TIMINGS.ANALYSIS_TIMEOUT);

    // Check if analysis is required
    const analysisRequired = await this.checkAnalysisRequired();
    if (!analysisRequired) {
      return;
    }

    console.groupCollapsed(
      "%c📡 API REQUEST SENT - Grid Analysis",
      "color: white; background: #2563eb; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
    );

    if (gridStructure && gridStructure.grids) {
      gridStructure.grids.forEach((grid, index) => {
        const gridObj = this.gridManager.getGridById(grid.id);
        console.log(
          `Grid ${index + 1} DOM element:`,
          gridObj ? gridObj.element : `Grid not found for ID: ${grid.id}`,
        );
        if (grid.children && grid.children.length > 0) {
          console.groupCollapsed("Children DOM elements:");
          grid.children.forEach((child) => {
            const result = this.gridManager.findChildById(child.id);
            console.log(
              `  ${child.id}:`,
              result
                ? result.child.element
                : `Element not found for ID: ${child.id}`,
            );
          });
          console.groupEnd();
        }
      });
    }
    console.groupEnd();
    this.messageHandler
      .sendMessageToBackground({
        type: MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
        gridStructure: gridStructure,
      })
      .catch(() => {});

    this.eventBus.emit(EVENTS.ANALYSIS_REQUESTED, gridStructure);
  }

  clearAnalysisTimeout() {
    if (this.analysisTimeout) {
      clearTimeout(this.analysisTimeout);
      this.analysisTimeout = null;
    }
  }

  handleDisable(sendResponse) {
    this.disable();
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension disabled and all functionality stopped",
      ),
    );
  }

  handleEnable(config, sendResponse) {
    this.enable(config);
    sendResponse(
      this.messageHandler.createResponse(
        true,
        "Extension enabled and functionality restored",
      ),
    );
  }

  handleHideGridChildren(gridInstructions, sendResponse) {
    if (this.isDisabled) {
      sendResponse(
        this.messageHandler.createResponse(false, "Extension is disabled", {
          markedCount: 0,
        }),
      );
      return;
    }
    this.clearAnalysisTimeout();

    if (!gridInstructions || !Array.isArray(gridInstructions)) {
      sendResponse(
        this.messageHandler.createResponse(
          true,
          "No grid instructions provided",
          { markedCount: 0 },
        ),
      );
      return;
    }
    const clearedCount = this.elementEffects.clearAllBlurs();
    const elementsToHide = this.gridManager.getElementsToHide(gridInstructions);
    if (elementsToHide.length > 0) {
      const deletionResults = this.contentFingerprint.markFingerprintsAsDeleted(
        elementsToHide.map(el => el.element)
      );
    }
    const hidingMethod = this.configManager.getHidingMethod();
    const markedCount = this.elementEffects.hideElements(
      elementsToHide,
      hidingMethod,
    );

    if (markedCount > 0) {
      this.notificationManager.incrementBlockedCount(markedCount);
      this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CONTENT_BLOCKED,
        blockedCount: markedCount,
        currentUrl: window.location.href,
      });
    }
    sendResponse(
      this.messageHandler.createResponse(true, "Grid children hidden", {
        markedCount,
      }),
    );
    this.eventBus.emit(EVENTS.GRID_CHILDREN_HIDDEN, { markedCount });
  }

  handleStopObserving(sendResponse) {
    this.domObserver.stopObserving();
    sendResponse(this.messageHandler.createResponse(true, "Observer stopped"));
  }

  handleUnhideElement(elementId, sendResponse) {
    if (this.isDisabled) {
      sendResponse(
        this.messageHandler.createResponse(false, "Extension is disabled"),
      );
      return;
    }

    if (!elementId) {
      sendResponse(
        this.messageHandler.createResponse(false, "Missing element ID"),
      );
      return;
    }
    const result = this.gridManager.findChildById(elementId);
    let success = false;

    if (result) {
      const unhiddenCount = this.elementEffects.unhideElements([
        {
          id: elementId,
          element: result.child.element,
        },
      ]);
      success = unhiddenCount > 0;
      if (success) {
        result.child.isHidden = false;
      }
    } else {
      const unhiddenCount = this.elementEffects.unhideElements([
        {
          id: elementId,
        },
      ]);
      success = unhiddenCount > 0;
    }
    const message = success ? "Element unhidden" : "Element not found";
    sendResponse(
      this.messageHandler.createResponse(success, message, { elementId }),
    );
  }

  handleGetHiddenElements(sendResponse) {
    const hiddenElements = this.gridManager.getHiddenElements();

    if (!Array.isArray(hiddenElements)) {
      sendResponse(
        this.messageHandler.createResponse(
          false,
          "Invalid hidden elements data",
        ),
      );
      return;
    }

    sendResponse(
      this.messageHandler.createResponse(true, "Hidden elements retrieved", {
        hiddenElements: hiddenElements,
        count: hiddenElements.length,
      }),
    );
  }

  async handleRestoreAllElements(sendResponse) {
    try {
      const restoredCount = await this.elementEffects.restoreAllElements();

      sendResponse(
        this.messageHandler.createResponse(true, "All elements restored", {
          restoredCount: restoredCount,
        }),
      );
    } catch (error) {
      sendResponse(
        this.messageHandler.createResponse(false, `Error restoring elements: ${error.message}`),
      );
    }
  }

  handleError(errorMessage, errorType, sendResponse) {
    console.log(`🚨 TOPAZ ERROR: ${errorType}:`, errorMessage);
    
    // Show error notification using the notification manager
    this.notificationManager.showError(errorMessage, errorType);
    
    if (sendResponse) {
      sendResponse(this.messageHandler.createResponse(true, "Error notification displayed"));
    }
  }

  destroy() {
    this.disable();
    this.configManager.destroy();
    this.gridManager.destroy();
    this.domObserver.destroy();
    this.messageHandler.destroy();
    this.notificationManager.destroy();
    this.elementEffects.destroy();
    this.contentFingerprint.clear();
    this.eventBus.destroy();
  }
}

// ===== ./content/grid/ContentFingerprint.js =====
class ContentFingerprint {
    constructor(options = {}) {
        // Configuration
        this.hammingThreshold = options.hammingThreshold || 15; // Max bit differences for similarity
        this.shingleSize = options.shingleSize || 2; // Words per shingle
        this.minTextLength = options.minTextLength || 10; // Minimum text length to process
        this.fingerprints = new Set(); // Stores 64-bit fingerprints as string
        this.deletedFingerprints = new Set(); // Stores fingerprints of content marked for deletion
    }

    /**
     * Store fingerprints for multiple elements
     * @param {Array<HTMLElement>} elements - DOM elements to process
     * @returns {Object} Statistics about the operation
     */
    storeFingerprints(elements) {
        console.group(`📝 STORING FINGERPRINTS: Processing ${elements.length} elements`);
        
        const results = {
            processed: 0,
            stored: 0,
            duplicates: 0,
            skipped: 0
        };

        for (const element of elements) {
            const text = this.extractText(element);
            
            console.group(`📝 Element ${results.processed + 1}/${elements.length}`);
            console.log('Raw text:', text);
            console.log('Text length:', text.length);
            
            // Skip if text is too short
            if (text.length < this.minTextLength) {
                console.log(`❌ SKIPPED: Text too short (${text.length} < ${this.minTextLength})`);
                results.skipped++;
                console.groupEnd();
                continue;
            }

            const fingerprint = this.generateSimhash(text);
            console.log('Generated fingerprint:', fingerprint);
            
            // Check if similar fingerprint exists
            const exists = this.findSimilarFingerprint(fingerprint);
            
            if (!exists) {
                this.fingerprints.add(fingerprint);
                console.log(`✅ STORED: New unique fingerprint (total stored: ${this.fingerprints.size})`);
                results.stored++;
            } else {
                const distance = this.hammingDistance(fingerprint, exists);
                console.log(`🔄 DUPLICATE: Similar to existing fingerprint ${exists} (distance: ${distance})`);
                results.duplicates++;
            }
            
            results.processed++;
            console.groupEnd();
        }
        
        console.log(`📊 STORAGE RESULTS:`, results);
        console.groupEnd();
        return results;
    }

    /**
     * Check if an element's fingerprint (or similar) already exists
     * @param {HTMLElement} element - DOM element to check
     * @returns {boolean} True if similar content exists
     */
    checkFingerprintExists(element) {
        const text = this.extractText(element);
        
        console.group(`🔍 FINGERPRINT CHECK: Element analysis`);
        console.log('Raw text:', text);
        console.log('Text length:', text.length);
        
        // Skip if text is too short
        if (text.length < this.minTextLength) {
            console.log(`❌ SKIPPED: Text too short (${text.length} < ${this.minTextLength})`);
            console.groupEnd();
            return false;
        }

        const normalizedText = this.normalizeText(text);
        console.log('Normalized text:', normalizedText);
        
        const fingerprint = this.generateSimhash(text);
        console.log('Generated fingerprint:', fingerprint);
        
        const similarFingerprint = this.findSimilarFingerprint(fingerprint);
        
        if (similarFingerprint) {
            const distance = this.hammingDistance(fingerprint, similarFingerprint);
            console.log(`✅ DUPLICATE FOUND: Similar fingerprint ${similarFingerprint} (distance: ${distance})`);
            console.groupEnd();
            return true;
        } else {
            console.log(`🆕 NEW CONTENT: No similar fingerprint found (checked against ${this.fingerprints.size} stored)`);
            console.groupEnd();
            return false;
        }
    }

    /**
     * Generate Simhash fingerprint from text
     * @param {string} text - Text to hash
     * @returns {string} 64-bit fingerprint as string
     */
    generateSimhash(text) {
        const normalizedText = this.normalizeText(text);
        const shingles = this.createShingles(normalizedText, this.shingleSize);
        
        // Initialize bit counters for 64 positions
        const bitCounts = new Array(64).fill(0);
        
        // Process each shingle
        for (const shingle of shingles) {
            // Get 64-bit hash for this shingle
            const hash = this.hash64(shingle);
            
            // Vote on each bit position
            for (let i = 0; i < 64; i++) {
                const bit = (hash >> BigInt(i)) & 1n;
                bitCounts[i] += bit === 1n ? 1 : -1;
            }
        }
        
        // Build final fingerprint based on votes
        let fingerprint = 0n;
        for (let i = 0; i < 64; i++) {
            if (bitCounts[i] > 0) {
                fingerprint |= (1n << BigInt(i));
            }
        }
        
        // Return as hex string for storage
        return fingerprint.toString(16).padStart(16, '0');
    }

    /**
     * Normalize text for consistent processing
     * @param {string} text - Raw text to normalize
     * @returns {string} Normalized text
     */
    normalizeText(text) {
        return text
            .toLowerCase()                    // Convert to lowercase
            .replace(/\s+/g, ' ')            // Collapse all whitespace to single spaces
            .replace(/[^\w\s]/g, '')         // Remove punctuation, keep alphanumeric + spaces
            .trim()                          // Remove leading/trailing spaces
            .replace(/\d+/g, 'NUM');         // Replace numbers with token
    }

    /**
     * Create shingles (n-grams) from text
     * @param {string} text - Normalized text
     * @param {number} size - Shingle size (words)
     * @returns {Array<string>} Array of shingles
     */
    createShingles(text, size) {
        const words = text.split(' ').filter(word => word.length > 0);
        
        if (words.length < size) {
            return [text]; // Return whole text if too short
        }
        
        const shingles = [];
        for (let i = 0; i <= words.length - size; i++) {
            shingles.push(words.slice(i, i + size).join(' '));
        }
        
        return shingles;
    }

    /**
     * Calculate Hamming distance between two fingerprints
     * @param {string} fp1 - First fingerprint (hex string)
     * @param {string} fp2 - Second fingerprint (hex string)
     * @returns {number} Number of differing bits
     */
    hammingDistance(fp1, fp2) {
        // Convert hex strings to BigInt
        const n1 = BigInt('0x' + fp1);
        const n2 = BigInt('0x' + fp2);
        
        // XOR to find differing bits
        let xor = n1 ^ n2;
        
        // Count set bits (Brian Kernighan's algorithm)
        let count = 0;
        while (xor !== 0n) {
            xor &= xor - 1n;
            count++;
        }
        
        return count;
    }

    /**
     * Find if a similar fingerprint exists in storage
     * @param {string} fingerprint - Fingerprint to check
     * @returns {string|null} Similar fingerprint if found, null otherwise
     */
    findSimilarFingerprint(fingerprint) {
        console.log(`🔍 SIMILARITY SEARCH: Checking against ${this.fingerprints.size} stored fingerprints (threshold: ${this.hammingThreshold})`);
        
        let minDistance = Infinity;
        let closestFingerprint = null;
        
        for (const stored of this.fingerprints) {
            const distance = this.hammingDistance(fingerprint, stored);
            
            if (distance < minDistance) {
                minDistance = distance;
                closestFingerprint = stored;
            }
            
            if (distance <= this.hammingThreshold) {
                console.log(`🎯 MATCH FOUND: Distance ${distance} ≤ threshold ${this.hammingThreshold} with fingerprint ${stored.substring(0, 8)}...`);
                return stored;
            }
        }
        
        if (this.fingerprints.size > 0) {
            console.log(`🔍 CLOSEST MATCH: Distance ${minDistance} with fingerprint ${closestFingerprint ? closestFingerprint.substring(0, 8) + '...' : 'none'} (exceeds threshold)`);
        }
        
        return null;
    }

    /**
     * Generate 64-bit hash from string
     * @param {string} str - String to hash
     * @returns {BigInt} 64-bit hash
     */
    hash64(str) {
        // Use two different 32-bit hashes to create 64-bit hash
        const h1 = this.hash32(str, 0x9747b28c);
        const h2 = this.hash32(str, 0x7ed558cc);
        
        // Combine into 64-bit value
        return (BigInt(h1) << 32n) | BigInt(h2);
    }

    /**
     * Simple 32-bit hash function (murmur-inspired)
     * @param {string} str - String to hash
     * @param {number} seed - Hash seed
     * @returns {number} 32-bit hash
     */
    hash32(str, seed = 0) {
        let hash = seed;
        
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        
        // Final mixing
        hash ^= hash >>> 16;
        hash = Math.imul(hash, 0x85ebca6b);
        hash ^= hash >>> 13;
        hash = Math.imul(hash, 0xc2b2ae35);
        hash ^= hash >>> 16;
        
        return hash >>> 0; // Ensure unsigned 32-bit
    }

    /**
     * Extract text from element
     * @param {HTMLElement} element - DOM element
     * @returns {string} Extracted text
     */
    extractText(element) {
        return (element.innerText || element.textContent || '').trim();
    }

    /**
     * Clear all stored fingerprints
     */
    clear() {
        this.fingerprints.clear();
        this.deletedFingerprints.clear();
    }
    
    /**
     * Get statistics about stored fingerprints
     * @returns {Object} Statistics
     */
    getStats() {
        return {
            totalFingerprints: this.fingerprints.size,
            deletedFingerprints: this.deletedFingerprints.size,
            hammingThreshold: this.hammingThreshold,
            shingleSize: this.shingleSize,
            minTextLength: this.minTextLength
        };
    }
    
    /**
     * Set Hamming distance threshold
     * @param {number} threshold - New threshold value
     */
    setHammingThreshold(threshold) {
        this.hammingThreshold = threshold;
    }

    /**
     * Check if content should be automatically deleted based on previous AI decisions
     * @param {HTMLElement} element - DOM element to check
     * @returns {Object} Result object with shouldDelete flag and match info
     */
    checkForAutoDelete(element) {
        const text = this.extractText(element);
        
        console.group(`🗑️ AUTO-DELETE CHECK: Element analysis`);
        console.log('Raw text:', text);
        console.log('Text length:', text.length);
        
        // Skip if text is too short
        if (text.length < this.minTextLength) {
            console.log(`❌ SKIPPED: Text too short (${text.length} < ${this.minTextLength})`);
            console.groupEnd();
            return { shouldDelete: false, reason: 'text_too_short' };
        }
        
        const fingerprint = this.generateSimhash(text);
        console.log('Generated fingerprint:', fingerprint);
        
        // Check if similar deleted fingerprint exists
        const deletedMatch = this.findSimilarDeletedFingerprint(fingerprint);
        
        if (deletedMatch) {
            const distance = this.hammingDistance(fingerprint, deletedMatch);
            console.log(`🎯 AUTO-DELETE MATCH: Similar to deleted fingerprint ${deletedMatch} (distance: ${distance})`);
            console.groupEnd();
            return { 
                shouldDelete: true, 
                reason: 'similar_to_deleted',
                matchedFingerprint: deletedMatch,
                distance: distance
            };
        } else {
            console.log(`✅ SAFE CONTENT: No similar deleted fingerprint found (checked against ${this.deletedFingerprints.size} deleted)`);
            console.groupEnd();
            return { shouldDelete: false, reason: 'no_deleted_match' };
        }
    }

    /**
     * Mark fingerprints as deleted based on elements that were hidden by AI
     * @param {Array<HTMLElement>} elements - DOM elements that were marked for deletion
     * @returns {Object} Statistics about the marking operation
     */
    markFingerprintsAsDeleted(elements) {
        console.group(`🗑️ MARKING AS DELETED: Processing ${elements.length} elements`);
        
        const results = {
            processed: 0,
            marked: 0,
            alreadyDeleted: 0,
            skipped: 0
        };

        for (const element of elements) {
            const text = this.extractText(element);
            
            console.group(`🗑️ Element ${results.processed + 1}/${elements.length}`);
            console.log('Raw text:', text);
            console.log('Text length:', text.length);
            
            // Skip if text is too short
            if (text.length < this.minTextLength) {
                console.log(`❌ SKIPPED: Text too short (${text.length} < ${this.minTextLength})`);
                results.skipped++;
                console.groupEnd();
                continue;
            }

            const fingerprint = this.generateSimhash(text);
            console.log('Generated fingerprint:', fingerprint);
            
            // Check if already marked as deleted
            const alreadyDeleted = this.findSimilarDeletedFingerprint(fingerprint);
            
            if (!alreadyDeleted) {
                this.deletedFingerprints.add(fingerprint);
                console.log(`✅ MARKED AS DELETED: New deleted fingerprint (total deleted: ${this.deletedFingerprints.size})`);
                results.marked++;
            } else {
                const distance = this.hammingDistance(fingerprint, alreadyDeleted);
                console.log(`🔄 ALREADY DELETED: Similar to existing deleted fingerprint ${alreadyDeleted} (distance: ${distance})`);
                results.alreadyDeleted++;
            }
            
            results.processed++;
            console.groupEnd();
        }
        
        console.log(`📊 DELETION MARKING RESULTS:`, results);
        console.groupEnd();
        return results;
    }

    /**
     * Find if a similar deleted fingerprint exists
     * @param {string} fingerprint - Fingerprint to check
     * @returns {string|null} Similar deleted fingerprint or null
     */ 
    findSimilarDeletedFingerprint(fingerprint) {
        for (const deletedFingerprint of this.deletedFingerprints) {
            const distance = this.hammingDistance(fingerprint, deletedFingerprint);
            if (distance <= this.hammingThreshold) {
                return deletedFingerprint;
            }
        }
        return null;
    }
}

// ===== ./content/grid/GridDetector.js =====
/**
 * Pure grid detection logic - no state management
 * NOW with dynamic programming (memoization) :)
 */
class GridDetector {
  constructor() {
    this.tagsToIgnore = [];
    // Memoization caches to store results of expensive computations
    this.signatureCache = new Map();
    this.ancestorCache = new Map();
  }

  setTagsToIgnore(tags) {
    this.tagsToIgnore = tags || [];
  }

  findAllGridContainers() {
    // Clear caches at the start of each run to ensure data is not stale
    this.signatureCache.clear();
    this.ancestorCache.clear();

    const foundGrids = new Set();
    const allElements = Array.from(document.querySelectorAll("body *"));

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];

    for (const element of allElements) {
      // Skip invisible or already processed elements
      if (element.offsetWidth === 0 || element.offsetHeight === 0) continue;

      // Check if element matches any CSS selector to ignore
      if (this.matchesAnySelector(element, allSelectorsToIgnore)) {
        continue;
      }

      let isProcessed = false;
      for (const grid of foundGrids) {
        if (grid.contains(element)) {
          isProcessed = true;
          break;
        }
      }
      if (isProcessed) continue;

      // Find, validate, and add the grid
      const gridContainer = this.findGridContainer(element);
      if (
        gridContainer &&
        !foundGrids.has(gridContainer) &&
        this.isGridValid(gridContainer)
      ) {
        // Check if grid container matches any CSS selector to ignore
        if (this.matchesAnySelector(gridContainer, allSelectorsToIgnore)) {
          continue;
        }

        foundGrids.add(gridContainer);
      }
    }

    const gridsArray = Array.from(foundGrids);
    return gridsArray;
  }

  findGridContainer(startElement) {
    const cardElement = this.findCardAncestor(startElement);
    return cardElement && cardElement.parentElement
      ? cardElement.parentElement
      : null;
  }

  findCardAncestor(anchorElement) {
    if (this.ancestorCache.has(anchorElement)) {
      return this.ancestorCache.get(anchorElement);
    }

    let currentNode = anchorElement;
    let bestCandidate = null;
    let highestScore = 0;

    const maxDepth = 15;
    const viewportWidth = document.documentElement.clientWidth;
    const MIN_SIMILAR_ITEMS = 3;

    for (
      let i = 0;
      i < maxDepth && currentNode && currentNode.parentElement;
      i++
    ) {
      currentNode = currentNode.parentElement;
      if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML") break;

      // Ignore elements that are nearly the width of the viewport
      const elementWidth = currentNode.getBoundingClientRect().width;
      if (elementWidth / viewportWidth > 0.9) continue;

      const parent = currentNode.parentElement;
      if (!parent) continue;

      // --- Scoring Logic ---

      // 1. Cluster Score: How many siblings have the same structure?
      const siblings = Array.from(parent.children);
      const ourSignature = this.generateDeepSignature(currentNode);
      const matchCount = siblings.filter(
        (s) => this.generateDeepSignature(s) === ourSignature,
      ).length;

      if (matchCount < MIN_SIMILAR_ITEMS) continue;
      const CLUSTER_SCORE_CAP = 10;
      const clusterStrengthScore =
        Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;

      // 2. Containment Score: Does this element look like a container?
      const children = Array.from(currentNode.children);
      let containmentScore = 0.5; // Default score
      if (children.length > 0) {
        const simpleChildrenCount = children.filter((c) =>
          SIMPLE_CONTENT_TAGS.has(c.tagName),
        ).length;
        const simplicityRatio = simpleChildrenCount / children.length;
        containmentScore = 1 - simplicityRatio;
      }

      // Combine scores (cluster strength is more important)
      const finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;

      if (finalScore > highestScore) {
        highestScore = finalScore;
        bestCandidate = currentNode;
      }
    }

    this.ancestorCache.set(anchorElement, bestCandidate);
    return bestCandidate;
  }

  generateDeepSignature(el) {
    if (!el) return "";
    if (this.signatureCache.has(el)) {
      return this.signatureCache.get(el);
    }

    const signatureParts = [el.tagName];
    const maxDepth = 3;

    function traverse(node, depth, counts) {
      if (depth > maxDepth) return;
      for (const child of node.children) {
        const key = `d${depth}_${child.tagName}`;
        counts[key] = (counts[key] || 0) + 1;
        traverse(child, depth + 1, counts);
      }
    }

    const counts = {};
    traverse(el, 1, counts);
    const sortedKeys = Object.keys(counts).sort();
    const structure = sortedKeys.map((key) => `${key}:${counts[key]}`).join(",");

    signatureParts.push(structure);
    const result = signatureParts.join("|");

    this.signatureCache.set(el, result);
    return result;
  }

  isGridValid(gridElement) {
    if (!gridElement || gridElement.children.length < 2) return false;

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];

    // Check if grid element matches any CSS selector to ignore
    if (this.matchesAnySelector(gridElement, allSelectorsToIgnore)) {
      return false;
    }

    const childrenWithText = Array.from(gridElement.children).filter(
      (child) => child.innerText && child.innerText.trim().length > 10,
    );
    const MIN_VALID_CHILDREN = 2;
    return childrenWithText.length >= MIN_VALID_CHILDREN;
  }

  getValidGridChildren(gridElement) {
    if (!gridElement || !document.contains(gridElement)) {
      return [];
    }
    const children = Array.from(gridElement.children);

    // Merge hardcoded tags with user-defined selectors
    const allSelectorsToIgnore = [
      ...HARDCODED_TAGS_TO_IGNORE,
      ...this.tagsToIgnore
    ];

    const validChildren = [];

    for (let i = 0; i < children.length; i++) {
      const child = children[i];

      // Check if child matches any CSS selector to ignore
      if (this.matchesAnySelector(child, allSelectorsToIgnore)) {
        continue;
      }

      if (child.offsetParent === null) {
        continue;
      }

      validChildren.push(child);
    }

    return validChildren;
  }

  /**
   * Check if an element matches any of the provided CSS selectors
   * @param {Element} element - The element to check
   * @param {Array} selectors - Array of CSS selectors to test against
   * @returns {boolean} - True if element matches any selector
   */
  matchesAnySelector(element, selectors) {
    if (!element || !selectors || selectors.length === 0) {
      return false;
    }

    for (const selector of selectors) {
      try {
        if (element.matches(selector)) {
          return true;
        }
      } catch (e) {
        // Invalid selector, skip it
        console.warn(`Invalid CSS selector: ${selector}`, e);
      }
    }

    return false;
  }
}
// ===== ./content/grid/GridManager.js =====
class GridManager {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
    this.gridDetector = new GridDetector();
  }

  setTagsToIgnore(tags) {
    this.gridDetector.setTagsToIgnore(tags);
  }


  findAllGridContainers() {
    const gridElements = this.gridDetector.findAllGridContainers();
    const newGrids = [];
    for (const gridElement of gridElements) {
      let existingGrid = this.getGridByElement(gridElement);
      if (existingGrid) {
        this.updateGridChildren(existingGrid);
      } else {
        const newGrid = this.addGrid(gridElement);
        if (newGrid) {
          newGrids.push(newGrid);
        }
      }
    }
    return newGrids;
  }
  
  addGrid(gridElement) {
    if (!gridElement || !gridElement.nodeType) {
      return null;
    }

    const existingGrid = this.grids.find(g => g.element === gridElement);
    if (existingGrid) {
      return existingGrid;
    }

    const gridId = `g${++this.gridIndex}`;
    const gridObject = {
      id: gridId,
      element: gridElement,
      children: []
    };

    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);

    return gridObject;
  }

  updateGridChildren(gridObject) {
    if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
      return false;
    }

    const validChildren = this.gridDetector.getValidGridChildren(gridObject.element);

    if (!gridObject.children) {
      gridObject.children = [];
    }

    let maxIndex = -1;
    gridObject.children.forEach(child => {
      const indexMatch = child.id.match(/c(\d+)$/);
      if (indexMatch) {
        const index = parseInt(indexMatch[1]);
        if (index > maxIndex) maxIndex = index;
      }
    });
    let nextIndex = maxIndex + 1;
  
    validChildren.forEach(child => {
      const isAlreadyTracked = gridObject.children.some(c => c.element === child);
      if (!isAlreadyTracked) {
        const childId = `${gridObject.id}c${nextIndex++}`;
        const childObject = {
          id: childId,
          element: child,
          text: child.innerText
        };
        gridObject.children.push(childObject);
      }
    });

    return true;
  }

  getGridByElement(element) {
    return this.grids.find(g => g.element === element);
  }

  getGridById(id) {
    return this.grids.find(g => g.id === id);
  }

  getAllGrids() {
    return this.grids;
  }

  getGridJSON() {
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: this.grids.length,
      grids: []
    };

    for (const grid of this.grids) {
      const gridData = {
        id: grid.id,
        totalChildren: grid.children.length,
        gridText: grid.element.innerText,
        children: grid.children.map(child => ({
          id: child.id,
          text: child.text
        }))
      };
      gridStructure.grids.push(gridData);
    }

    return gridStructure;
  }

  getElementsToBlur() {
    const elements = [];
    
    for (const grid of this.grids) {
      for (const child of grid.children) {
        if (!child.isHidden && child.element && document.contains(child.element)) {
          elements.push({
            id: child.id,
            element: child.element
          });
        }
      }
    }
    
    return elements;
  }

  getElementsToHide(gridInstructions) {
    const elements = [];
    
    for (const instructionObj of gridInstructions) {
      for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
        const grid = this.getGridById(gridId);
        if (!grid) continue;

        for (const childId of childIdsToHide) {
          const child = grid.children.find(c => c.id === childId);
          if (child && child.element && document.contains(child.element)) {
            elements.push({
              id: child.id,
              element: child.element
            });
            child.isHidden = true;
          }
        }
      }
    }
    
    return elements;
  }

  getHiddenElements() {
    const hiddenElements = [];

    for (const grid of this.grids) {
      const hiddenChildren = grid.children.filter(child => child.isHidden);
      hiddenElements.push(...hiddenChildren.map(child => ({
        id: child.id,
        text: child.text
      })));
    }

    return hiddenElements;
  }

  findChildById(elementId) {
    for (const grid of this.grids) {
      const child = grid.children.find(c => c.id === elementId);
      if (child) {
        return { grid, child };
      }
    }
    return null;
  }

  reset() {
    this.grids = [];
    this.gridIndex = 0;
  }

  destroy() {
    this.reset();
  }
} 
// ===== ./content/index.js =====
function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function initialize() {
  console.time("🧠 TOPAZ INITIAL: Total Load Time");
  console.log(
    "🧠 TOPAZ INITIAL: Script started, readyState:",
    document.readyState,
  );

  const allowedWebsites = [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    "x.com",
    "twitter.com",
    "linkedin.com",
    "reddit.com"
  ];

  function isAllowedWebsite() {
    const currentHostname = window.location.hostname.toLowerCase();
    return allowedWebsites.some(allowedSite => 
      currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite)
    );
  }
  
  if (!isAllowedWebsite()) {
    console.log(
      "🧠 TOPAZ INITIAL: Not on allowed website, extension disabled",
      { 
        currentUrl: window.location.href,
        allowedWebsites: allowedWebsites 
      }
    );
    console.timeEnd("🧠 TOPAZ INITIAL: Total Load Time");
    return;
  }

  console.log(
    "🧠 TOPAZ INITIAL: On allowed website, proceeding with initialization",
    { currentUrl: window.location.href }
  );

  loadCSS();

  const controller = new ExtensionController();

  window.__topazController = controller;

  async function handleInitialExtraction() {
    if (document.readyState !== "complete") {
      console.log("🧠 TOPAZ INITIAL: Waiting for page complete load...");
      window.addEventListener(
        "load",
        () => {
          console.log("🧠 TOPAZ INITIAL: Page fully loaded");
          handleInitialExtraction();
        },
        { once: true },
      );
      return;
    } 
    console.time("🧠 TOPAZ INITIAL: Controller Enable Time");
    console.log("🧠 TOPAZ INITIAL: Starting controller.enable()");

    // Enable the extension
    await controller.enable();

    console.timeEnd("🧠 TOPAZ INITIAL: Controller Enable Time");
    console.timeEnd("🧠 TOPAZ INITIAL: Total Load Time");
  }

  // Start when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      console.log("🧠 TOPAZ INITIAL: DOM ready, starting extraction");
      handleInitialExtraction();
    });
  } else {
    console.log("🧠 TOPAZ INITIAL: DOM already ready, starting extraction");
    handleInitialExtraction();
  }
}

// Initialize the extension
initialize();

// ===== ./content/messaging/MessageHandler.js =====
/**
 * Handles Chrome extension messaging
 */
class MessageHandler {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.messageListenerSetup = false;
    
    // Bind methods
    this.handleMessage = this.handleMessage.bind(this);
  }

  setupMessageListener() {
    if (this.messageListenerSetup) {
      return;
    }

    chrome.runtime.onMessage.addListener(this.handleMessage);
    this.messageListenerSetup = true;
  }

  handleMessage(message, sender, sendResponse) {
    switch (message.type) {
      case MESSAGE_TYPES.DISABLE:
        this.handleDisable(message, sendResponse);
        break;
      case MESSAGE_TYPES.ENABLE:
        this.handleEnable(message, sendResponse);
        break;
      case MESSAGE_TYPES.ERROR:
        this.handleError(message, sendResponse);
        break;
      case MESSAGE_TYPES.HIDE_GRID_CHILDREN:
        this.handleHideGridChildren(message, sendResponse);
        break;
      case MESSAGE_TYPES.STOP_OBSERVING:
        this.handleStopObserving(message, sendResponse);
        break;
      case MESSAGE_TYPES.UNHIDE_ELEMENT:
        this.handleUnhideElement(message, sendResponse);
        break;
      case MESSAGE_TYPES.RESTORE_ALL_ELEMENTS:
        this.handleRestoreAllElements(message, sendResponse);
        break;
        
      case MESSAGE_TYPES.GET_HIDDEN_ELEMENTS:
        this.handleGetHiddenElements(message, sendResponse);
        break;
        
      case MESSAGE_TYPES.URL_CHANGED:
        this.handleUrlChanged(message, sendResponse);
        break;
        
      default:
        sendResponse(this.createResponse(false, `Unknown message type: ${message.type}`));
    }

    // Keep channel open for async responses
    return true;
  }

  /**
   * Handle DISABLE message
   */
  handleDisable(message, sendResponse) {
    this.eventBus.emit('message:disable', { sendResponse });
  }

  /**
   * Handle ENABLE message
   */
  handleEnable(message, sendResponse) {
    this.eventBus.emit('message:enable', { 
      config: message.config, 
      sendResponse 
    });
  }

  /**
   * Handle ERROR message
   */
  handleError(message, sendResponse) {
    this.eventBus.emit('message:error', { 
      errorMessage: message.errorMessage,
      errorType: message.errorType || 'general',
      sendResponse 
    });
    sendResponse(this.createResponse(true, 'Error message received'));
  }

  /**
   * Handle HIDE_GRID_CHILDREN message
   */
  handleHideGridChildren(message, sendResponse) {
    this.eventBus.emit('message:hide-grid-children', { 
      gridInstructions: message.gridInstructions, 
      sendResponse 
    });
  }

  handleStopObserving(message, sendResponse) {
    this.eventBus.emit('message:stop-observing', { sendResponse });
  }

  handleUnhideElement(message, sendResponse) {
    this.eventBus.emit('message:unhide-element', { 
      elementId: message.elementId, 
      sendResponse 
    });
  }

  /**
   * Handle RESTORE_ALL_ELEMENTS message
   */
  handleRestoreAllElements(message, sendResponse) {
    this.eventBus.emit('message:restore-all-elements', { sendResponse });
  }

  /**
   * Handle GET_HIDDEN_ELEMENTS message
   */
  handleGetHiddenElements(message, sendResponse) {
    this.eventBus.emit('message:get-hidden-elements', { sendResponse });
  }

  handleUrlChanged(message, sendResponse) {
    this.eventBus.emit('message:url-changed', { 
      url: message.url, 
      sendResponse 
    });
  }

  sendMessageToBackground(message) {
    return new Promise((resolve, reject) => {
      if (!chrome.runtime || !chrome.runtime.sendMessage) {
        reject(new Error('Chrome runtime not available'));
        return;
      }

      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(response);
        }
      });

      // Emit message sent event
      this.eventBus.emit(EVENTS.MESSAGE_SENT, { message });
    });
  }

  createResponse(success, message = '', extraData = {}) {
    return {
      success: success,
      message: message,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      ...extraData
    };
  }

  /**
   * Remove message listener
   */
  removeMessageListener() {
    if (this.messageListenerSetup) {
      chrome.runtime.onMessage.removeListener(this.handleMessage);
      this.messageListenerSetup = false;
    }
  }

  /**
   * Destroy message handler
   */
  destroy() {
    this.removeMessageListener();
    this.eventBus = null;
  }
} 
// ===== ./content/observers/ContentFingerprint.js =====


// ===== ./content/observers/DOMObserver.js =====
/**
 * A DOM mutation observer that uses requestIdleCallback for efficient,
 * non-blocking processing of DOM changes.
 */
class DOMObserver {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.observer = null;
    this.isObserving = false;
    this.idleCallbackId = null;
    this.mutationsBuffer = [];
    this.handleMutations = this.handleMutations.bind(this);
    this.processMutations = this.processMutations.bind(this);
  }
  

  startObserving() {
    if (this.isObserving) return true;
    try {
      this.observer = new MutationObserver(this.handleMutations);
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: false
      });
      this.isObserving = true;
      return true;
    } catch (error) {
      console.error("DOMObserver failed to start:", error);
      return false;
    }
  }

  stopObserving() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    // Important: Cancel any pending idle callback to prevent it from running.
    if (this.idleCallbackId) {
      cancelIdleCallback(this.idleCallbackId);
      this.idleCallbackId = null;
    }
    
    this.mutationsBuffer = []; // Clear the buffer on stop.
    this.isObserving = false;
  }

  /**
   * Buffers mutations and schedules processing for when the browser is idle.
   */
  handleMutations(mutations) {
    this.mutationsBuffer.push(...mutations);
    
    // Schedule processing only if it's not already scheduled.
    if (!this.idleCallbackId) {
      this.idleCallbackId = requestIdleCallback(this.processMutations);
    }
  }

  cloneMutationData(mutations) {
    return mutations.map(mutation => ({
      type: mutation.type,
      target: mutation.target,
      addedNodes: Array.from(mutation.addedNodes),
      removedNodes: Array.from(mutation.removedNodes),
      previousSibling: mutation.previousSibling,
      nextSibling: mutation.nextSibling,
      attributeName: mutation.attributeName,
      attributeNamespace: mutation.attributeNamespace,
      oldValue: mutation.oldValue
    }));
  }
  processMutations() {
    if (!this.isObserving || this.mutationsBuffer.length === 0) {
      this.idleCallbackId = null;
      return;
    }
    const clonedMutations = this.cloneMutationData(this.mutationsBuffer);
    this.mutationsBuffer = [];

    this.eventBus.emit(EVENTS.DOM_MUTATED, {
      mutations: clonedMutations,
      timestamp: Date.now()
    });
    
    this.idleCallbackId = null;
  }

  isCurrentlyObserving() {
    return this.isObserving;
  }

  pause() {
    if (this.observer && this.isObserving) {
      this.observer.disconnect();
    }
  }

  resume() {
    if (this.observer && this.isObserving && document.body) {
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: false
      });
    }
  }

  destroy() {
    this.stopObserving();
    this.eventBus = null;
  }
}
// ===== ./content/ui/ElementEffects.js =====
/**
 * Handles all visual effects and DOM manipulations for elements
 */
class ElementEffects {
  constructor() {
    // Use WeakMap to track element states without polluting DOM
    this.elementStates = new WeakMap();
  }

  /**
   * Blur elements
   * @param {Array<{id: string, element: HTMLElement}>} elements - Elements to blur
   * @returns {number} Number of successfully blurred elements
   */
  blurElements(elements) {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element }) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Skip if element already has blur class
      if (element.classList.contains(CSS_CLASSES.BLURRED)) {
        return;
      }

      element.classList.add(CSS_CLASSES.BLURRED);
      element.setAttribute(DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""), id);

      // Update state in WeakMap
      const state = this.getElementState(element);
      state.blurred = true;
      state.blurId = id;
      this.setElementState(element, state);

      successCount++;
    });

    return successCount;
  }

  /**
   * Remove blur from element by ID
   * @param {string} id - Element ID
   * @returns {boolean} Success status
   */
  removeBlurById(id) {
    const element = document.querySelector(
      `[${DATA_ATTRIBUTES.BLUR_ID}="${id}"]`,
    );
    if (!element) {
      return false;
    }

    element.classList.remove(CSS_CLASSES.BLURRED);
    element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""));

    // Update state
    const state = this.getElementState(element);
    delete state.blurred;
    delete state.blurId;
    this.setElementState(element, state);

    return true;
  }

  /**
   * Clear all blur effects
   * @returns {number} Number of elements cleared
   */
  clearAllBlurs() {
    // Try attribute selector first
    let blurredElements = document.querySelectorAll(
      `[${DATA_ATTRIBUTES.BLUR_ID}]`,
    );

    // If no elements found with attribute, try class selector as fallback
    if (blurredElements.length === 0) {
      blurredElements = document.querySelectorAll(`.${CSS_CLASSES.BLURRED}`);
    }

    const count = blurredElements.length;

    blurredElements.forEach((element) => {
      element.classList.remove(CSS_CLASSES.BLURRED);
      element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);
    });

    return count;
  }

  /**
   * Hide elements using specified method
   * @param {Array<{id: string, element: HTMLElement}>} elements - Elements to hide
   * @param {string} method - Hiding method (display, height, highlighting)
   * @returns {number} Number of successfully hidden elements
   */
  hideElements(elements, method = HIDING_METHODS.DISPLAY) {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element }) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Remove any blur effect first
      this.removeBlurById(id);

      const state = this.getElementState(element);

      switch (method) {
        case HIDING_METHODS.HEIGHT:
          element.classList.add(CSS_CLASSES.COLLAPSED);
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = HIDING_METHODS.HEIGHT;
          break;

        case HIDING_METHODS.DISPLAY:
          element.style.display = "none";
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = HIDING_METHODS.DISPLAY;
          break;

        case HIDING_METHODS.HIGHLIGHTING:
          element.style.border = "3px solid #ff6b6b";
          element.style.borderRadius = "8px";
          element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.FLAGGED,
          );
          state.flagged = true;
          state.hidingMethod = HIDING_METHODS.HIGHLIGHTING;
          break;

        default:
          return;
      }

      state.elementId = id;
      this.setElementState(element, state);
      successCount++;
    });

    return successCount;
  }

  /**
   * Hide elements matching the given CSS selectors using specified method
   * @param {string[]} selectors - Array of CSS selectors
   * @param {string} method - Hiding method (display, height, highlighting)
   * @returns {number} Number of successfully hidden elements
   */
  hideElementsBySelectors(selectors, method = HIDING_METHODS.DISPLAY) {
    if (!Array.isArray(selectors)) {
      return 0;
    }
    let elementsToHide = [];
    selectors.forEach(selector => {
      const matchedElements = document.querySelectorAll(selector);
      matchedElements.forEach(element => {
        // Generate a unique ID if not already present
        let id = element.getAttribute('data-topaz-id');
        if (!id) {
          id = 'topaz-' + Math.random().toString(36).substr(2, 9);
          element.setAttribute('data-topaz-id', id);
        }
        elementsToHide.push({ id, element });
      });
    });

    return this.hideElements(elementsToHide, method);
  }

  /**
   * Unhide elements by ID
   * @param {Array<{id: string, element?: HTMLElement}>} elements - Elements to unhide (element is optional)
   * @returns {number} Number of successfully unhidden elements
   */
  unhideElements(elements) {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element = null }) => {
      // Find element if not provided
      if (!element) {
        // Search by state attribute
        const hiddenElements = document.querySelectorAll(
          `[${DATA_ATTRIBUTES.STATE}]`,
        );
        element = Array.from(hiddenElements).find((el) => {
          const state = this.getElementState(el);
          return state.elementId === id;
        });
      }

      if (!element || !document.contains(element)) {
        return;
      }

      // Restore element based on hiding method
      const state = this.getElementState(element);

      if (
        state.hidingMethod === HIDING_METHODS.HEIGHT ||
        element.classList.contains(CSS_CLASSES.COLLAPSED)
      ) {
        element.classList.remove(CSS_CLASSES.COLLAPSED);
      }

      if (
        state.hidingMethod === HIDING_METHODS.DISPLAY ||
        element.style.display === "none"
      ) {
        element.style.removeProperty("display");
      }

      if (state.hidingMethod === HIDING_METHODS.HIGHLIGHTING || state.flagged) {
        // Remove highlighting from individual element
        element.style.removeProperty("border");
        element.style.removeProperty("border-radius");
        element.style.removeProperty("box-shadow");
      }

      // Clear attributes
      element.removeAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""));

      // Clear state
      delete state.hidden;
      delete state.flagged;
      delete state.hidingMethod;
      this.setElementState(element, state);

      successCount++;
    });

    return successCount;
  }

  /**
   * Get all hidden elements
   * @returns {Array<{id: string, element: HTMLElement, text: string}>} Hidden elements
   */
  getHiddenElements() {
    const hiddenElements = [];
    const elements = document.querySelectorAll(
      `[${DATA_ATTRIBUTES.STATE.replace("data-", "")}="${ELEMENT_STATES.HIDDEN}"]`,
    );

    elements.forEach((element) => {
      const state = this.getElementState(element);
      if (state.hidden && state.elementId) {
        hiddenElements.push({
          id: state.elementId,
          element: element,
          text: element.innerText || "",
        });
      }
    });
    return hiddenElements;
  }

  /**
   * Restore elements that were hidden by hideElements method
   * @param {Array<HTMLElement>} elements - Elements to restore (optional - if not provided, restores all hidden elements)
   * @returns {number} Number of restored elements
   */
  async restoreElements(elements = null) {
    let elementsToRestore = [];

    if (elements && Array.isArray(elements)) {
      elementsToRestore = elements;
    } else {
      const hiddenElements = document.querySelectorAll(
        `[${DATA_ATTRIBUTES.STATE.replace("data-", "")}="${ELEMENT_STATES.HIDDEN}"]`,
      );
      const flaggedElements = document.querySelectorAll(
        `[${DATA_ATTRIBUTES.STATE.replace("data-", "")}="${ELEMENT_STATES.FLAGGED}"]`,
      );
      
      elementsToRestore = [...hiddenElements, ...flaggedElements];
      
      console.log(
        "%c🔧 TOPAZ RESTORE: Found elements to restore",
        "color: white; background: #059669; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
        {
          hiddenElements: hiddenElements.length,
          flaggedElements: flaggedElements.length,
          totalToRestore: elementsToRestore.length
        }
      );
    }

    let restoredCount = 0;

    elementsToRestore.forEach((element) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Get the element's state to determine how it was hidden
      const state = this.getElementState(element);
      let wasRestored = false;

      // Restore based on hiding method used
      if (state.hidingMethod === HIDING_METHODS.HEIGHT || element.classList.contains(CSS_CLASSES.COLLAPSED)) {
        element.classList.remove(CSS_CLASSES.COLLAPSED);
        wasRestored = true;
      }

      if (state.hidingMethod === HIDING_METHODS.DISPLAY || element.style.display === "none") {
        element.style.removeProperty("display");
        wasRestored = true;
      }

      if (state.hidingMethod === HIDING_METHODS.HIGHLIGHTING || state.flagged) {
        // Remove highlighting from individual element
        element.style.removeProperty("border");
        element.style.removeProperty("border-radius");
        element.style.removeProperty("box-shadow");
        wasRestored = true;
      }

      // Clear state attributes
      if (element.hasAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""))) {
        element.removeAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""));
        wasRestored = true;
      }

      // Clear state from WeakMap
      if (state.hidden || state.flagged) {
        delete state.hidden;
        delete state.flagged;
        delete state.hidingMethod;
        delete state.elementId;
        this.setElementState(element, state);
        wasRestored = true;
      }

      if (wasRestored) {
        restoredCount++;
      }
    });

    return restoredCount;
  }

  /**
   * Restore all elements that were hidden by hideElements method (convenience method)
   * @returns {number} Number of restored elements
   */
  async restoreAllElements() {
    console.log(
      "%c🔧 TOPAZ RESTORE: Starting restoreAllElements",
      "color: white; background: #10b981; padding: 4px 8px; border-radius: 4px; font-weight: bold;"
    );
    const restoredCount = await this.restoreElements();
    console.log(
      "%c🔧 TOPAZ RESTORE: Completed restoreAllElements",
      "color: white; background: #10b981; padding: 4px 8px; border-radius: 4px; font-weight: bold;",
      { restoredCount }
    );
    
    return restoredCount;
  }

  /**
   * Get element state from WeakMap
   * @param {HTMLElement} element - Element to get state for
   * @returns {Object} Element state
   */
  getElementState(element) {
    return this.elementStates.get(element) || {};
  }

  /**
   * Set element state in WeakMap
   * @param {HTMLElement} element - Element to set state for
   * @param {Object} state - State object
   */
  setElementState(element, state) {
    this.elementStates.set(element, state);
  }

  /**
   * Destroy effects manager
   */
  destroy() {
    this.restoreAllElements();
    this.elementStates = new WeakMap();
  }
}

// ===== ./content/ui/NotificationManager.js =====
/**
 * Manages toast notifications for blocked content
 */
class NotificationManager {
  constructor() {
    this.notificationElement = null;
    this.notificationTimeout = null;
    this.fadeTimeout = null;
    this.blockedCount = 0;
    this.counterAnimationFrame = null;
  }

  /**
   * Show notification with blocked count
   * @param {number} count - Number of items blocked
   * @param {number} startValue - Starting value for animation
   */
  show(count, startValue = null) {
    if (this.notificationElement && document.contains(this.notificationElement)) {
      this.update(count);
      return;
    }

    this.notificationElement = this.createNotificationElement();
    document.body.appendChild(this.notificationElement);

    // Trigger animation after DOM insertion
    setTimeout(() => {
      this.notificationElement.classList.add(CSS_CLASSES.NOTIFICATION_VISIBLE);

      const counterElement = this.notificationElement.querySelector('.topaz-notification-counter');
      if (counterElement) {
        this.animateCounter(
          counterElement,
          startValue !== null ? startValue : 0,
          this.blockedCount
        );
      }
    }, 10);

    this.resetNotificationTimeout();
  }

  /**
   * Update notification with additional blocked count
   * @param {number} additionalCount - Additional items blocked
   */
  update(additionalCount) {
    if (!this.notificationElement) return;

    const counterElement = this.notificationElement.querySelector('.topaz-notification-counter');
    if (counterElement) {
      const currentDisplayValue = parseInt(counterElement.textContent) || 0;
      this.animateCounter(counterElement, currentDisplayValue, this.blockedCount);
    }

    this.notificationElement.classList.add(CSS_CLASSES.NOTIFICATION_VISIBLE);
    this.resetNotificationTimeout();
    this.resetFadeTimeout();
  }

  /**
   * Hide the notification
   */
  hide() {
    if (!this.notificationElement) return;

    this.notificationElement.classList.add(CSS_CLASSES.NOTIFICATION_HIDING);
    this.notificationElement.classList.remove(CSS_CLASSES.NOTIFICATION_VISIBLE);

    setTimeout(() => {
      if (this.notificationElement && this.notificationElement.parentNode) {
        this.notificationElement.parentNode.removeChild(this.notificationElement);
      }
      this.notificationElement = null;
      this.blockedCount = 0;

      if (this.counterAnimationFrame) {
        cancelAnimationFrame(this.counterAnimationFrame);
        this.counterAnimationFrame = null;
      }
    }, 500);

    this.clearTimeouts();
  }

  /**
   * Update blocked count and show notification
   * @param {number} delta - Number to add to blocked count
   */
  incrementBlockedCount(delta) {
    const oldCount = this.blockedCount;
    this.blockedCount += delta;
    this.show(delta, oldCount);
  }

  /**
   * Create notification DOM element
   * @returns {HTMLElement} Notification element
   */
  createNotificationElement() {
    const notification = document.createElement('div');
    notification.className = CSS_CLASSES.NOTIFICATION;

    notification.addEventListener('click', () => this.hide());

    const logo = document.createElement('img');
    logo.className = 'topaz-notification-logo';
    logo.src = chrome.runtime.getURL('topaz.svg');
    logo.alt = 'Topaz';

    const content = document.createElement('div');
    content.className = 'topaz-notification-content';

    const title = document.createElement('div');
    title.className = 'topaz-notification-title';
    title.innerHTML = 'Topaz Block <span class="topaz-notification-counter">0</span>';

    content.appendChild(title);
    notification.appendChild(logo);
    notification.appendChild(content);

    return notification;
  }

  /**
   * Animate counter from start to end value
   * @param {HTMLElement} element - Counter element
   * @param {number} startValue - Starting value
   * @param {number} endValue - Ending value
   */
  animateCounter(element, startValue, endValue) {
    if (this.counterAnimationFrame) {
      cancelAnimationFrame(this.counterAnimationFrame);
      this.counterAnimationFrame = null;
    }

    if (startValue === endValue) {
      element.textContent = endValue;
      return;
    }

    const incrementSize = Math.abs(endValue - startValue);
    const duration = incrementSize <= 3 ? TIMINGS.COUNTER_ANIMATION_SHORT : TIMINGS.COUNTER_ANIMATION_LONG;
    const startTime = performance.now();

    const updateCounter = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const easedProgress = incrementSize <= 3
        ? 1 - Math.pow(1 - progress, 2)
        : 1 - Math.pow(1 - progress, 3);

      const prevValue = parseInt(element.textContent) || 0;
      const currentValue = Math.round(startValue + (endValue - startValue) * easedProgress);

      if (currentValue !== prevValue && currentValue !== startValue) {
        element.classList.remove(CSS_CLASSES.NOTIFICATION_COUNTER_POP);
        element.style.transform = 'scale(1.4)';
        element.style.color = '#ffb74d';

        void element.offsetWidth;
        element.classList.add(CSS_CLASSES.NOTIFICATION_COUNTER_POP);

        setTimeout(() => {
          if (element && document.contains(element)) {
            element.style.transform = '';
            element.style.color = '';
          }
        }, 600);
      }

      element.textContent = currentValue;

      if (progress < 1) {
        this.counterAnimationFrame = requestAnimationFrame(updateCounter);
      } else {
        element.textContent = endValue;
        this.counterAnimationFrame = null;
      }
    };

    this.counterAnimationFrame = requestAnimationFrame(updateCounter);
  }

  /**
   * Reset notification display timeout
   */
  resetNotificationTimeout() {
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
      this.notificationTimeout = null;
    }

    this.notificationTimeout = setTimeout(() => {
      this.hide();
    }, TIMINGS.NOTIFICATION_DISPLAY);

    this.resetFadeTimeout();

    if (this.notificationElement && 
        this.notificationElement.classList.contains(CSS_CLASSES.NOTIFICATION_FADED)) {
      this.notificationElement.classList.remove(CSS_CLASSES.NOTIFICATION_FADED);
    }
  }

  /**
   * Reset fade timeout
   */
  resetFadeTimeout() {
    if (this.fadeTimeout) {
      clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    if (this.notificationElement && 
        this.notificationElement.classList.contains(CSS_CLASSES.NOTIFICATION_FADED)) {
      this.notificationElement.classList.remove(CSS_CLASSES.NOTIFICATION_FADED);
    }

    this.fadeTimeout = setTimeout(() => {
      if (this.notificationElement) {
        this.notificationElement.classList.add(CSS_CLASSES.NOTIFICATION_FADED);
      }
    }, TIMINGS.NOTIFICATION_FADE);
  }

  /**
   * Show error notification with message
   * @param {string} errorMessage - Error message to display
   * @param {string} errorType - Type of error for styling
   */
  showError(errorMessage, errorType = 'general') {
    // Hide any existing notification first
    this.hide();

    // Create error notification element
    this.notificationElement = this.createErrorNotificationElement(errorMessage, errorType);
    document.body.appendChild(this.notificationElement);

    // Trigger animation after DOM insertion
    setTimeout(() => {
      this.notificationElement.classList.add(CSS_CLASSES.NOTIFICATION_VISIBLE);
    }, 10);

    // Set longer timeout for error messages
    this.notificationTimeout = setTimeout(() => {
      this.hide();
    }, TIMINGS.NOTIFICATION_DISPLAY * 2); // Double the normal display time for errors

    this.resetFadeTimeout();
  }

  /**
   * Create error notification DOM element
   * @param {string} errorMessage - Error message to display
   * @param {string} errorType - Type of error
   * @returns {HTMLElement} Error notification element
   */
  createErrorNotificationElement(errorMessage, errorType) {
    const notification = document.createElement('div');
    notification.className = `${CSS_CLASSES.NOTIFICATION} ${CSS_CLASSES.NOTIFICATION_ERROR}`;

    notification.addEventListener('click', () => this.hide());

    const logo = document.createElement('img');
    logo.className = 'topaz-notification-logo';
    logo.src = chrome.runtime.getURL('topaz.svg');
    logo.alt = 'Topaz';

    const content = document.createElement('div');
    content.className = 'topaz-notification-content';

    const title = document.createElement('div');
    title.className = `topaz-notification-title ${CSS_CLASSES.NOTIFICATION_ERROR_TITLE}`;
    title.textContent = 'Topaz Error';

    const message = document.createElement('div');
    message.className = CSS_CLASSES.NOTIFICATION_ERROR_MESSAGE;
    message.textContent = errorMessage;
    
    content.appendChild(title);
    content.appendChild(message);
    notification.appendChild(logo);
    notification.appendChild(content);

    return notification;
  }

  /**
   * Clear all timeouts
   */
  clearTimeouts() {
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
      this.notificationTimeout = null;
    }

    if (this.fadeTimeout) {
      clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }
  }

  /**
   * Destroy notification manager
   */
  destroy() {
    this.hide();
    this.clearTimeouts();
  }
} 
// ===== ./content/utils/constants.js =====
// Message types for Chrome extension communication
const MESSAGE_TYPES = {
  ANALYZE_GRID_STRUCTURE: "ANALYZE_GRID_STRUCTURE",
  CHECK_ANALYSIS_REQUIRED: "CHECK_ANALYSIS_REQUIRED",
  CONTENT_BLOCKED: "CONTENT_BLOCKED",
  DISABLE: "DISABLE",
  ENABLE: "ENABLE",
  ERROR: "ERROR",
  GET_CONFIG: "GET_CONFIG",
  HIDE_GRID_CHILDREN: "HIDE_GRID_CHILDREN",
  STOP_OBSERVING: "STOP_OBSERVING",
  UNHIDE_ELEMENT: "UNHIDE_ELEMENT",
  RESTORE_ALL_ELEMENTS: "RESTORE_ALL_ELEMENTS",
  GET_HIDDEN_ELEMENTS: "GET_HIDDEN_ELEMENTS",
  URL_CHANGED: "URL_CHANGED"
  // COMMENTED OUT: Auth functionality disabled
  // GET_AUTH_STATE: "GET_AUTH_STATE"
};

const HIDING_METHODS = {
  DISPLAY: "display",
  HEIGHT: "height",
  HIGHLIGHTING: "highlighting"
};

const CSS_CLASSES = {
  BLURRED: "topaz-element-blurred",
  COLLAPSED: "topaz-collapsed-element",
  HIDING_ANIMATION: "topaz-hiding-animation",
  INSTANT_HIDE: "topaz-instant-hide",
  NOTIFICATION: "topaz-notification",
  NOTIFICATION_VISIBLE: "topaz-notification-visible",
  NOTIFICATION_HIDING: "topaz-notification-hiding",
  NOTIFICATION_FADED: "topaz-notification-faded",
  NOTIFICATION_COUNTER_POP: "topaz-notification-counter-pop",
  NOTIFICATION_ERROR: "topaz-notification-error",
  NOTIFICATION_ERROR_TITLE: "topaz-notification-error-title",
  NOTIFICATION_ERROR_MESSAGE: "topaz-notification-error-message"
};

const DATA_ATTRIBUTES = {
  BLUR_ID: "data-topaz-blur-id",
  STATE: "data-topaz-state"
};

const ELEMENT_STATES = {
  HIDDEN: "hidden",
  FLAGGED: "flagged"
};

const HARDCODED_TAGS_TO_IGNORE = new Set([
  "SCRIPT",
  "STYLE",
  "LINK",
  "NOSCRIPT"
]);

const SIMPLE_CONTENT_TAGS = new Set([
  "P", "SPAN", "A", "LI",
  "H1", "H2", "H3", "H4", "H5", "H6",
  "EM", "STRONG", "I", "B", "U",
  "SUB", "SUP", "CODE", "IMG"
]);

const TIMINGS = {
  MUTATION_DEBOUNCE: 500,
  ANALYSIS_TIMEOUT: 3000,
  NOTIFICATION_DISPLAY: 5000,
  NOTIFICATION_FADE: 2500,
  COUNTER_ANIMATION_SHORT: 400,
  COUNTER_ANIMATION_LONG: 800
};

const GRID_VALIDATION = {
  MIN_CHILDREN: 2,
  MIN_TEXT_LENGTH: 10,
  MIN_SIMILAR_ITEMS: 3,
  MAX_CARD_DEPTH: 15,
  CLUSTER_SCORE_CAP: 10,
  VIEWPORT_WIDTH_THRESHOLD: 0.9
}; 
// ===== ./content/utils/logger.js =====
/**
 * Logger utility for consistent logging across the extension
 */
class Logger {
  constructor(prefix = '🧠 TOPAZ') {
    this.prefix = prefix;
  }

  info(...args) {
    // No-op - debugging disabled
  }

  warn(...args) {
    // No-op - debugging disabled
  }

  error(...args) {
    // No-op - debugging disabled
  }

  debug(...args) {
    // No-op - debugging disabled
  }

  group(label) {
    // No-op - debugging disabled
  }

  groupEnd() {
    // No-op - debugging disabled
  }

  time(label) {
    // No-op - debugging disabled
  }

  timeEnd(label) {
    // No-op - debugging disabled
  }
}

// Create singleton instance
const logger = new Logger(); 
// ===== ./popup/background-api.js =====
// Simple Background Communication
// Replaces the complex MessageManager + EventBus architecture

// Message types (simplified from shared constants)
const MESSAGE_TYPES = {
  GET_USER_SETTINGS: 'GET_USER_SETTINGS',
  UPDATE_USER_SETTINGS: 'UPDATE_USER_SETTINGS',
  EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
  GET_EXTENSION_STATE: 'GET_EXTENSION_STATE',
  ACCUMULATE_PROFILE_DATA: 'ACCUMULATE_PROFILE_DATA',
  HEARTBEAT_PING: 'HEARTBEAT_PING',
  HEARTBEAT_PONG: 'HEARTBEAT_PONG',
  UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
  RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS'
};

// Simple message sending with timeout and retry
async function sendMessage(messageData, timeout = 5000, maxRetries = 3) {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error('Message timeout'));
        }, timeout);
        
        chrome.runtime.sendMessage(messageData, (response) => {
          clearTimeout(timer);
          
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      });
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        // Wait before retry with exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 500));
      }
    }
  }
  
  throw lastError;
}

// API functions for specific operations
const backgroundAPI = {
  
  // Load user settings from background
  async loadUserSettings() {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.GET_USER_SETTINGS
      });
      
      if (response?.success && response.settings) {
        return {
          success: true,
          settings: response.settings
        };
      }
      
      return { success: false, error: 'Failed to load settings' };
    } catch (error) {
      console.error('Failed to load user settings:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Save user settings to background
  async saveUserSettings(settings) {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.UPDATE_USER_SETTINGS,
        settings
      });
      
      return {
        success: response?.success || false,
        error: response?.error
      };
    } catch (error) {
      console.error('Failed to save user settings:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Toggle extension enabled/disabled
  async toggleExtension(enabled) {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.EXTENSION_TOGGLED,
        enabled
      });
      
      return {
        success: response?.success || false,
        enabled: response?.enabled || false,
        error: response?.error
      };
    } catch (error) {
      console.error('Failed to toggle extension:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Get current extension state
  async getExtensionState() {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.GET_EXTENSION_STATE
      });
      
      return {
        success: response?.success || false,
        enabled: response?.enabled || false,
        error: response?.error
      };
    } catch (error) {
      console.error('Failed to get extension state:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Save profile data to background
  async saveProfiles(profiles) {
    console.log('💾 Saving profiles to background:', profiles);
    
    try {
      const message = {
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        profiles: profiles // Send profiles directly, not in data.profileConfigs
      };
      
      console.log('📤 Sending message to background:', message);
      const response = await sendMessage(message);
      console.log('📥 Background response:', response);
      
      return {
        success: response?.success || false,
        error: response?.error
      };
    } catch (error) {
      console.error('❌ Failed to save profiles:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Send heartbeat ping to background
  async sendHeartbeat() {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.HEARTBEAT_PING
      });
      
      return { 
        success: response?.type === MESSAGE_TYPES.HEARTBEAT_PONG,
        timestamp: response?.timestamp
      };
    } catch (error) {
      console.error('Failed to send heartbeat:', error);
      return { success: false, error: error.message };
    }
  },

  // Notify background that popup is opened
  async notifyPopupOpened() {
    try {
      console.log('📞 Sending popup opened notification through API...');
      
      // Get current tab info
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      const response = await sendMessage({
        type: 'POPUP_OPENED',
        tabId: tab?.id,
        url: tab?.url
      });
      
      console.log('✅ Popup opened notification sent:', response);
      return {
        success: response?.success || false,
        message: response?.message
      };
    } catch (error) {
      console.error('❌ Failed to notify popup opened:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Unhide specific element
  async unhideElement(elementData) {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.UNHIDE_ELEMENT,
        ...elementData
      });
      
      return {
        success: response?.success || false,
        error: response?.error
      };
    } catch (error) {
      console.error('Failed to unhide element:', error);
      return { success: false, error: error.message };
    }
  },
  
  // Restore all hidden elements
  async restoreAllElements() {
    try {
      const response = await sendMessage({
        type: MESSAGE_TYPES.RESTORE_ALL_ELEMENTS
      });
      
      return {
        success: response?.success || false,
        error: response?.error
      };
    } catch (error) {
      console.error('Failed to restore all elements:', error);
      return { success: false, error: error.message };
    }
  }
};

// Export for use in other files
window.backgroundAPI = backgroundAPI; 
// ===== ./popup/popup.js =====
async function initializePopup() {
  console.log('🚀 Initializing Topaz popup...');
  
  try {
    // Check if all required modules are available
    console.log('🔍 Checking module availability...');
    console.log('- window.ui:', !!window.ui);
    console.log('- window.appState:', !!window.appState);
    console.log('- window.backgroundAPI:', !!window.backgroundAPI);
    
    if (!window.ui) {
      throw new Error('UI module not loaded');
    }
    if (!window.appState) {
      throw new Error('AppState module not loaded');
    }
    if (!window.backgroundAPI) {
      throw new Error('BackgroundAPI module not loaded');
    }
    
    console.log('✅ All modules are available');
    
    console.log('📦 Caching DOM elements...');
    window.ui.cacheElements();
    
    console.log('🔖 Setting version number from manifest...');
    setVersionNumber();
    
    console.log('🔧 Setting up event listeners...');
    setupEventListeners();
    
    console.log('📡 Setting up message listeners...');
    setupMessageListeners();
    
    console.log('📊 Loading initial data...');
    await loadInitialData();
    
    console.log('📞 Notifying background popup opened...');
    await notifyPopupOpened();
    
    console.log('💓 Starting heartbeat system...');
    startHeartbeatSystem();
    
    console.log('🎨 Rendering initial view...');
    window.ui.renderCurrentView();
    
    console.log('✅ Popup initialized successfully');
    
  } catch (error) {
    console.error('❌ Failed to initialize popup:', error);
    console.error('Stack trace:', error.stack);
    showError('Failed to initialize popup: ' + error.message);
  }
}

async function loadInitialData() {
  try {
    const result = await window.backgroundAPI.loadUserSettings();
    
    if (result.success && result.settings) {
      const settings = result.settings;
      
      // If not in power mode, auto-enable the appropriate default profile
      if (!settings.isPowerUserMode && settings.profiles) {
        await autoEnableProfileForCurrentSite(settings.profiles);
      }
      
      window.appState.updateState({
        isExtensionEnabled: settings.extensionEnabled ?? true,
        isPowerUserMode: settings.isPowerUserMode ?? false,
        isCustomizationEnabled: settings.customizationToggle ?? false,
        profiles: settings.profiles || [],
        blockedCount: settings.blockedCount ?? 0,
        totalBlocked: settings.totalBlocked ?? 0
      });
    } else {
    }
  } catch (error) {
    showError('Failed to load settings: ' + error.message);
  }
}

// Set up all event listeners
function setupEventListeners() {
  console.log('🔧 Setting up event listeners...');
  
  const enableToggle = document.getElementById('enableToggle');
  console.log('🔘 Enable toggle element:', enableToggle);
  if (enableToggle) {
    enableToggle.addEventListener('click', handleExtensionToggle);
    console.log('✅ Extension toggle event listener added');
  } else {
    console.warn('⚠️ Enable toggle element not found');
  }
  
  const settingsButton = document.getElementById('settingsButton');
  console.log('⚙️ Settings button element:', settingsButton);
  if (settingsButton) {
    console.log('🎯 Adding click event listener to settings button');
    settingsButton.addEventListener('click', (e) => {
      console.log('🖱️ Settings button click event triggered!', e);
      console.log('🎯 Event target:', e.target);
      console.log('🎯 Current target:', e.currentTarget);
      handleSettingsOpen();
    });
    console.log('✅ Settings button event listener added');
  } else {
    console.warn('⚠️ Settings button element not found');
  }
  const editProfilesButton = document.getElementById('editProfilesButton');
  if (editProfilesButton) {
    editProfilesButton.addEventListener('click', handleEditProfilesClick);
  }
  const editBackButton = document.getElementById('editBackButton');
  if (editBackButton) {
    editBackButton.addEventListener('click', handleEditBack);
  }  
  const editSaveButton = document.getElementById('editSaveButton');
  if (editSaveButton) {
    editSaveButton.addEventListener('click', handleEditSave);
  }

  const editDeleteButton = document.getElementById('editDeleteButton');
  if (editDeleteButton) {
    editDeleteButton.addEventListener('click', handleEditDelete);
  }
  
  // Edit form inputs
  const editPageTitle = document.getElementById('editPageTitle');
  if (editPageTitle) {
    editPageTitle.addEventListener('input', handleProfileNameChange);
  }
  
  const editProfileColorInput = document.getElementById('editProfileColorInput');
  if (editProfileColorInput) {
    editProfileColorInput.addEventListener('change', handleColorChange);
  }
  
  // Tab buttons
  const editWhitelistTab = document.getElementById('editWhitelistTab');
  const editBlacklistTab = document.getElementById('editBlacklistTab');
  if (editWhitelistTab) {
    editWhitelistTab.addEventListener('click', () => switchTab('whitelist'));
  }
  if (editBlacklistTab) {
    editBlacklistTab.addEventListener('click', () => switchTab('blacklist'));
  }
  
  // Add item input
  const editAddItemInput = document.getElementById('editAddItemInput');
  if (editAddItemInput) {
    editAddItemInput.addEventListener('keypress', handleAddItemKeypress);
  }
  
  // Send button for edit mode
  const editSendButton = document.getElementById('editSendButton');
  if (editSendButton) {
    editSendButton.addEventListener('click', handleEditSendButtonClick);
  }
  
  // Reset button
  const editResetButton = document.getElementById('editResetButton');
  if (editResetButton) {
    editResetButton.addEventListener('click', handleResetProfile);
  }
  
  // Simple mode send button
  const simpleSendButton = document.getElementById('simpleSendButton');
  if (simpleSendButton) {
    simpleSendButton.addEventListener('click', handleSimpleSendButtonClick);
  }
  
  // Website pills
  const websitePills = document.querySelectorAll('.website-pill');
  websitePills.forEach(pill => {
    pill.addEventListener('click', () => toggleWebsite(pill.dataset.website));
  });
}

// Event handlers

// Handle extension toggle
async function handleExtensionToggle() {
  const { state } = window.appState;
  const newEnabled = !state.isExtensionEnabled;
  
  try {
    const result = await window.backgroundAPI.toggleExtension(newEnabled);
    
    if (result.success) {
      window.appState.updateState({ isExtensionEnabled: result.enabled });
      window.ui.showNotification({
        type: 'success',
        message: `Extension ${result.enabled ? 'enabled' : 'disabled'}`,
        duration: 2000
      });
    } else {
      throw new Error(result.error || 'Failed to toggle extension');
    }
  } catch (error) {
    console.error('Failed to toggle extension:', error);
    showError('Failed to toggle extension: ' + error.message);
  }
}

function handleSettingsOpen() {
  console.log('🔧 Settings button clicked - handleSettingsOpen called');
  try {
    const { state } = window.appState;
    console.log('📊 Current state:', state);
    
    if (!window.ui) {
      console.error('❌ window.ui is not available');
      return;
    }
    
    if (!window.ui.showDialog) {
      console.error('❌ window.ui.showDialog is not available');
      return;
    }
    
    console.log('✅ UI components available, creating settings dialog...');
    
    const settingsContent = `
      <div class="settings-form">
        <div class="settings-option">
          <div class="settings-label">
            <span class="settings-text">Power User Mode</span>
            <label class="toggle-switch">
              <input type="checkbox" id="powerUserModeToggle" class="toggle-input" ${state.isPowerUserMode ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="settings-description">
            Enable profile management and advanced features
          </div>
        </div>
      </div>
    `;
    
    console.log('📝 Settings content created:', settingsContent);
    
    const dialogConfig = {
      title: 'Settings',
      content: settingsContent,
      buttons: [
        {
          text: 'Cancel',
          onClick: () => {
            console.log('❌ Settings dialog cancelled');
            return true; // Close dialog
          }
        },
        {
          text: 'Save',
          primary: true,
          onClick: () => {
            console.log('💾 Settings save button clicked');
            handleSettingsSave();
            return true; // Close dialog
          }
        }
      ]
    };
    
    console.log('⚙️ Dialog config:', dialogConfig);
    console.log('🚀 Calling window.ui.showDialog...');
    
    const result = window.ui.showDialog(dialogConfig);
    console.log('✅ Dialog creation result:', result);
    
  } catch (error) {
    console.error('❌ Error in handleSettingsOpen:', error);
    console.error('Stack trace:', error.stack);
  }
}

// Handle settings save
async function handleSettingsSave() {
  const powerUserToggle = document.getElementById('powerUserModeToggle');
  const newPowerUserMode = powerUserToggle?.checked || false;
  
  try {
    const newSettings = {
      isPowerUserMode: newPowerUserMode,
      extensionEnabled: window.appState.state.isExtensionEnabled,
      profiles: window.appState.state.profiles // Already an array
    };
    
    const result = await window.backgroundAPI.saveUserSettings(newSettings);
    
    if (result.success) {
      window.appState.updateState({ isPowerUserMode: newPowerUserMode });
      window.ui.showNotification({
        type: 'success',
        message: 'Settings saved successfully',
        duration: 2000
      });
    } else {
      throw new Error(result.error || 'Failed to save settings');
    }
  } catch (error) {
    console.error('Failed to save settings:', error);
    showError('Failed to save settings: ' + error.message);
  }
}

// Handle edit profiles button click
function handleEditProfilesClick() {
  const { state } = window.appState;
  
  if (state.isEditMode) {
    // Exit edit mode
    window.appState.updateState({ 
      isEditMode: false,
      currentView: 'main' 
    });
  } else {
    // Enter edit mode
    window.appState.updateState({ 
      isEditMode: true,
      currentView: 'main' 
    });
  }
}

// Start edit mode (new profile)
function startEditMode(profileName = null) {
  const { state } = window.appState;
  
  let profileData = null;
  if (profileName) {
    profileData = window.appState.getProfile(profileName);
  }
  
  // Set up temp data for editing
  const tempData = {
    profileName: profileData?.profileName || '',
    colour: profileData?.colour || '#ff9823',
    whitelistTags: [...(profileData?.whitelistTags || [])],
    blacklistTags: [...(profileData?.blacklistTags || [])],
    allowedWebsites: [...(profileData?.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'])],
    isEnabled: profileData?.isEnabled ?? true,
    originalData: profileData ? JSON.parse(JSON.stringify(profileData)) : null
  };
  
  window.appState.updateState({
    currentView: 'edit',
    isEditMode: true,
    editingProfile: profileName,
    tempProfileData: tempData,
    activeTab: 'whitelist'
  });
}

// Handle edit back button
function handleEditBack() {
  window.appState.updateState({
    currentView: 'main',
    isEditMode: false,
    editingProfile: null,
    tempProfileData: {
      profileName: '',
      colour: '#ff9823',
      whitelistTags: [],
      blacklistTags: [],
      allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
      isEnabled: true,
      originalData: null
    }
  });
}

// Handle edit save button
async function handleEditSave() {
  const { state } = window.appState;
  const tempData = state.tempProfileData;
  
  try {
    // Validate profile data
    const validation = window.appState.validateProfile(tempData, !state.editingProfile);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }
    
    // Save profile
    if (state.editingProfile) {
      window.appState.updateProfile(state.editingProfile, tempData);
    } else {
      window.appState.createProfile(tempData);
    }
    
    // Save to background - profiles are already an array
    const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
    
    if (result.success) {
      window.ui.showNotification({
        type: 'success',
        message: 'Profile saved successfully',
        duration: 2000
      });
      
      // Return to main view
      window.appState.updateState({
        currentView: 'main',
        isEditMode: false,
        editingProfile: null,
        tempProfileData: {
          profileName: '',
          colour: '#ff9823',
          whitelistTags: [],
          blacklistTags: [],
          allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
          isEnabled: true,
          originalData: null
        }
      });
    } else {
      throw new Error(result.error || 'Failed to save profile');
    }
    
  } catch (error) {
    console.error('Failed to save profile:', error);
    showError('Failed to save profile: ' + error.message);
  }
}

// Handle edit delete button
function handleEditDelete() {
  const { state } = window.appState;
  
  if (!state.editingProfile) return;
  
  window.ui.showDialog({
    title: 'Delete Profile',
    message: `Are you sure you want to delete the profile "${state.editingProfile}"?`,
    buttons: [
      {
        text: 'Cancel',
        onClick: () => true
      },
      {
        text: 'Delete',
        primary: true,
        onClick: async () => {
          try {
            window.appState.deleteProfile(state.editingProfile);
            
            // Save to background - profiles are already an array
            const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
            
            if (result.success) {
              window.ui.showNotification({
                type: 'success',
                message: 'Profile deleted successfully',
                duration: 2000
              });
              
              // Return to main view
              window.appState.updateState({
                currentView: 'main',
                isEditMode: false,
                editingProfile: null,
                tempProfileData: {
                  profileName: '',
                  colour: '#ff9823',
                  whitelistTags: [],
                  blacklistTags: [],
                  allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
                  isEnabled: true,
                  originalData: null
                }
              });
            } else {
              throw new Error(result.error || 'Failed to delete profile');
            }
          } catch (error) {
            console.error('Failed to delete profile:', error);
            showError('Failed to delete profile: ' + error.message);
          }
          return true; // Close dialog
        }
      }
    ]
  });
}

// Handle profile name change
function handleProfileNameChange(e) {
  window.appState.setNestedState('tempProfileData.profileName', e.target.value);
}

// Handle color change
function handleColorChange(e) {
  window.appState.setNestedState('tempProfileData.colour', e.target.value);
}

// Switch tabs in edit mode
function switchTab(tabName) {
  window.appState.updateState({ activeTab: tabName });
  if (window.ui && window.ui.setActiveTab) {
    window.ui.setActiveTab(tabName);
  }
}

// Handle add item keypress
function handleAddItemKeypress(e) {
  if (e.key === 'Enter') {
    const value = e.target.value.trim();
    if (value) {
      addTag(value);
      e.target.value = '';
    }
  }
}

// Handle edit mode send button click
function handleEditSendButtonClick() {
  const editAddItemInput = document.getElementById('editAddItemInput');
  if (editAddItemInput) {
    const value = editAddItemInput.value.trim();
    if (value) {
      addTag(value);
      editAddItemInput.value = '';
    }
  }
}

// Handle simple mode send button click
function handleSimpleSendButtonClick() {
  const simpleAddItemInput = document.getElementById('simpleAddItemInput');
  if (simpleAddItemInput && !simpleAddItemInput.disabled) {
    const value = simpleAddItemInput.value.trim();
    if (value) {
      addItemToSimpleMode();
    }
  }
}

// Add tag to current list
function addTag(tag) {
  const { state } = window.appState;
  const listType = state.activeTab === 'whitelist' ? 'whitelistTags' : 'blacklistTags';
  const currentList = state.tempProfileData?.[listType] || [];
  
  if (!currentList.includes(tag)) {
    currentList.push(tag);
    window.appState.setNestedState(`tempProfileData.${listType}`, currentList);
    if (window.ui && window.ui.renderTagChips) {
      window.ui.renderTagChips();
    }
  }
}

// Remove tag from list
function removeTag(tag, listType) {
  const { state } = window.appState;
  const currentList = state.tempProfileData?.[listType] || [];
  const newList = currentList.filter(t => t !== tag);
  
  window.appState.setNestedState(`tempProfileData.${listType}`, newList);
  if (window.ui && window.ui.renderTagChips) {
    window.ui.renderTagChips();
  }
}

// Handle reset profile
function handleResetProfile() {
  const { state } = window.appState;
  
  if (state.tempProfileData?.originalData) {
    // Reset to original data
    const original = state.tempProfileData.originalData;
    window.appState.updateState({
      tempProfileData: {
        profileName: original.profileName,
        colour: original.colour,
        whitelistTags: [...original.whitelistTags],
        blacklistTags: [...original.blacklistTags],
        allowedWebsites: [...original.allowedWebsites],
        isEnabled: original.isEnabled,
        originalData: original
      }
    });
  } else {
    // Reset to defaults for new profile
    window.appState.updateState({
      tempProfileData: {
        profileName: '',
        colour: '#ff9823',
        whitelistTags: [],
        blacklistTags: [],
        allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
        isEnabled: true,
        originalData: null
      }
    });
  }
}

// Toggle website in allowed list
function toggleWebsite(website) {
  const { state } = window.appState;
  const currentList = state.tempProfileData?.allowedWebsites || [];
  
  let newList;
  if (currentList.includes(website)) {
    newList = currentList.filter(w => w !== website);
  } else {
    newList = [...currentList, website];
  }
  
  window.appState.setNestedState('tempProfileData.allowedWebsites', newList);
  if (window.ui && window.ui.renderWebsitePills) {
    window.ui.renderWebsitePills();
  }
}

async function toggleProfile(profileName) {
  try {
    window.appState.toggleProfileEnabled(profileName);
    const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
    
    if (!result.success) {
      // Revert on failure
      window.appState.toggleProfileEnabled(profileName);
      throw new Error(result.error || 'Failed to toggle profile');
    }
    
  } catch (error) {
    console.error('Failed to toggle profile:', error);
    showError('Failed to toggle profile: ' + error.message);
  }
}

// Toggle default profile with special behavior
async function toggleDefaultProfile(profileName) {
  try {
    console.log('Toggling default profile');
    const { state } = window.appState;
    
    // Check if any default profile is currently enabled
    const anyDefaultEnabled = state.profiles.some(p => p.isDefault && p.isEnabled);
    const isEnabling = !anyDefaultEnabled;
    
    if (isEnabling) {
      // Try to get current tab URL to determine which site we're on
      let hostname = null;
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && tab.url) {
          const url = new URL(tab.url);
          hostname = url.hostname.toLowerCase().replace(/^www\./, '');
        }
      } catch (error) {
        console.log('Could not get current tab info, using fallback');
      }
      
      let profileToEnable = null;
      
      if (hostname) {
        // Find the matching default profile for the current site
        profileToEnable = state.profiles.find(profile => {
          return profile.isDefault && 
                 profile.allowedWebsites && 
                 profile.allowedWebsites.some(website => {
                   const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
                   return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
                 });
        });
      }
      
      // If no matching profile found, use the first default profile as fallback
      if (!profileToEnable) {
        profileToEnable = state.profiles.find(p => p.isDefault);
      }
      
      if (profileToEnable) {
        // Disable all default profiles first
        state.profiles.forEach(p => {
          if (p.isDefault) {
            p.isEnabled = false;
          }
        });
        
        // Enable the selected profile
        profileToEnable.isEnabled = true;
        
        // Update state and save
        window.appState.updateState({ profiles: state.profiles });
        const result = await window.backgroundAPI.saveProfiles(state.profiles);
        
        if (!result.success) {
          throw new Error(result.error || 'Failed to update profiles');
        }
        
        // Show notification about what happened
        const message = hostname && profileToEnable.allowedWebsites?.some(website => {
          const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
          return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
        }) 
          ? `Enabled default profile for ${profileToEnable.profileName}`
          : `Enabled default profile (${profileToEnable.profileName})`;
          
        window.ui.showNotification({
          type: 'success',
          message,
          duration: 3000
        });
      } else {
        // No default profiles exist at all
        window.ui.showNotification({
          type: 'warning',
          message: 'No default profiles available',
          duration: 3000
        });
      }
    } else {
      // When disabling, disable all default profiles
      state.profiles.forEach(p => {
        if (p.isDefault) {
          p.isEnabled = false;
        }
      });
      
      // Update state and save
      window.appState.updateState({ profiles: state.profiles });
      const result = await window.backgroundAPI.saveProfiles(state.profiles);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to update profiles');
      }
      
      window.ui.showNotification({
        type: 'info',
        message: 'Default profile disabled',
        duration: 3000
      });
    }
    
  } catch (error) {
    console.error('Failed to toggle default profile:', error);
    showError('Failed to toggle default profile: ' + error.message);
  }
}

// Show profile context menu (edit/delete)
function showProfileContextMenu(event, profileName) {
  // Simple context menu implementation
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.style.position = 'fixed';
  menu.style.left = event.clientX + 'px';
  menu.style.top = event.clientY + 'px';
  menu.innerHTML = `
    <div class="context-menu-item" data-action="edit">Edit Profile</div>
    <div class="context-menu-item" data-action="delete">Delete Profile</div>
  `;
  
  document.body.appendChild(menu);
  
  // Handle clicks
  menu.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    if (action === 'edit') {
      startEditMode(profileName);
    } else if (action === 'delete') {
      // Call delete handler
      window.appState.updateState({ editingProfile: profileName });
      handleEditDelete();
    }
    document.body.removeChild(menu);
  });
  
  // Remove on outside click
  setTimeout(() => {
    document.addEventListener('click', () => {
      if (menu.parentNode) {
        document.body.removeChild(menu);
      }
    }, { once: true });
  }, 0);
}

// Auto-enable appropriate default profile for current site
async function autoEnableProfileForCurrentSite(profiles) {
  try {
    // Get current tab URL
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      console.log('No active tab or URL found');
      return;
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    
    console.log('Current site hostname:', hostname);
    
    // Find matching default profile for this site
    const matchingProfile = profiles.find(profile => {
      return profile.isDefault && 
             profile.allowedWebsites && 
             profile.allowedWebsites.some(website => {
               const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
               return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
             });
    });
    
    if (matchingProfile) {
      console.log('Found matching default profile for site:', matchingProfile.profileName);
      
      // Disable only other default profiles, leave non-default profiles alone
      profiles.forEach(profile => {
        if (profile.isDefault && profile !== matchingProfile) {
          profile.isEnabled = false;
        }
      });
      
      // Enable the matching profile
      matchingProfile.isEnabled = true;
      
      // Save changes to background
      const saveResult = await window.backgroundAPI.saveProfiles(profiles);
      if (saveResult.success) {
        console.log('Auto-enabled profile for current site:', matchingProfile.profileName);
      } else {
        console.error('Failed to save auto-enabled profile:', saveResult.error);
      }
    } else {
      console.log('No matching default profile found for site:', hostname);
    }
    
  } catch (error) {
    console.error('Failed to auto-enable profile for current site:', error);
  }
}

// Utility functions

// Set version number from manifest
function setVersionNumber() {
  try {
    const manifestData = chrome.runtime.getManifest();
    const versionElement = document.getElementById('versionNumber');
    if (versionElement && manifestData.version) {
      versionElement.textContent = `v${manifestData.version}`;
      console.log('✅ Version number set to:', manifestData.version);
    }
  } catch (error) {
    console.error('❌ Failed to get version from manifest:', error);
  }
}

// Show error message
function showError(message) {
  window.ui.showDialog({
    title: 'Error',
    message: message,
    buttons: [{ text: 'OK', primary: true }]
  });
}

// Set up message listeners for background communication
function setupMessageListeners() {
  console.log('📡 Setting up message listeners...');
  
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('📥 Received message from background:', message);
    
    switch (message.type) {
      case 'HEARTBEAT_PING':
        console.log('💓 Responding to heartbeat ping');
        sendResponse({
          type: 'HEARTBEAT_PONG',
          timestamp: Date.now()
        });
        break;
        
      default:
        console.log('❓ Unknown message type:', message.type);
        break;
    }
  });
  
  console.log('✅ Message listeners set up');
}

// Notify background that popup is opened (using API)
async function notifyPopupOpened() {
  try {
    const result = await window.backgroundAPI.notifyPopupOpened();
    if (!result.success) {
      console.warn('⚠️ Failed to notify popup opened:', result.error);
    }
  } catch (error) {
    console.error('❌ Failed to notify popup opened:', error);
  }
}

// Start periodic heartbeat system
function startHeartbeatSystem() {
  console.log('💓 Starting heartbeat system...');
  
  const heartbeatInterval = setInterval(async () => {
    try {
      const result = await window.backgroundAPI.sendHeartbeat();
      if (!result.success) {
        console.warn('⚠️ Heartbeat failed:', result.error);
      }
    } catch (error) {
      console.error('❌ Heartbeat error:', error);
    }
  }, 100);
  
  // Clean up interval when popup closes
  window.addEventListener('beforeunload', () => {
    console.log('🔄 Cleaning up heartbeat system...');
    clearInterval(heartbeatInterval);
  });
  
  console.log('✅ Heartbeat system started');
}

// Make functions available globally for UI callbacks
window.toggleProfile = toggleProfile;
window.toggleDefaultProfile = toggleDefaultProfile;
window.startEditMode = startEditMode;
window.showProfileContextMenu = showProfileContextMenu;
window.removeTag = removeTag;

// Debug: Check if DOM is ready
console.log('📄 DOM Content State:', document.readyState);
console.log('🌐 Document loaded:', document.readyState === 'complete');

// Initialize popup immediately since scripts are loaded at end of body
console.log('🎬 Starting popup initialization...');
initializePopup();


// ===== ./popup/state.js =====
// Simple Global State Management
// Replaces the complex CentralizedState + EventBus architecture

const state = {
  // Extension state
  isExtensionEnabled: true,
  isPowerUserMode: false,
  
  // User settings
  isCustomizationEnabled: false, // Default to disabled (matches StateManager default)
  
  // UI state
  currentView: 'main', // 'main' | 'edit'
  isEditMode: false,
  activeTab: 'whitelist', // 'whitelist' | 'blacklist'
  
  profiles: [], // Array of profile objects
  editingProfile: null,
  tempProfileData: {
    profileName: '',
    colour: '#ff9823',
    whitelistTags: [],
    blacklistTags: [],
    allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
    isEnabled: true,
    originalData: null
  },
  
  // Stats
  blockedCount: 0,
  totalBlocked: 0,
  
  // UI helpers
  isLoading: false,
  error: null
};

// Simple state update function
function updateState(changes) {
  Object.assign(state, changes);
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

// Helper functions to get/set nested properties
function setNestedState(path, value) {
  const keys = path.split('.');
  let current = state;
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]]) current[keys[i]] = {};
    current = current[keys[i]];
  }
  
  current[keys[keys.length - 1]] = value;
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function getNestedState(path) {
  const keys = path.split('.');
  let current = state;
  
  for (const key of keys) {
    current = current[key];
    if (current === undefined) return undefined;
  }
  
  return current;
}

// Profile management helpers - updated to work with array structure
function validateProfile(profileData, isNew = false) {
  const errors = [];
  
  if (!profileData.profileName?.trim()) {
    errors.push('Profile name is required');
  }
  
  if (profileData.profileName?.length > 50) {
    errors.push('Profile name must be 50 characters or less');
  }
  
  if (isNew && state.profiles.find(p => p.profileName === profileData.profileName)) {
    errors.push('Profile name already exists');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

function createProfile(profileData) {
  const validation = validateProfile(profileData, true);
  if (!validation.isValid) {
    throw new Error(validation.errors.join(', '));
  }
  
  const newProfile = {
    profileName: profileData.profileName.trim(),
    isEnabled: profileData.isEnabled ?? true,
    whitelistTags: profileData.whitelistTags || [],
    blacklistTags: profileData.blacklistTags || [],
    allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
    colour: profileData.colour || '#ff9823'
  };
  
  state.profiles.push(newProfile);
  
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function updateProfile(profileName, profileData) {
  const profileIndex = state.profiles.findIndex(p => p.profileName === profileName);
  if (profileIndex === -1) {
    throw new Error('Profile not found');
  }
  
  const validation = validateProfile(profileData);
  if (!validation.isValid) {
    throw new Error(validation.errors.join(', '));
  }
  
  // Update the profile in the array
  state.profiles[profileIndex] = {
    profileName: profileData.profileName.trim(),
    isEnabled: profileData.isEnabled ?? true,
    whitelistTags: profileData.whitelistTags || [],
    blacklistTags: profileData.blacklistTags || [],
    allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
    colour: profileData.colour || '#ff9823'
  };
  
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function deleteProfile(profileName) {
  const profileIndex = state.profiles.findIndex(p => p.profileName === profileName);
  if (profileIndex === -1) {
    throw new Error('Profile not found');
  }
  
  if (state.profiles.length <= 1) {
    throw new Error('Cannot delete the last profile');
  }
  
  state.profiles.splice(profileIndex, 1);
  
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function getProfile(profileName) {
  return state.profiles.find(p => p.profileName === profileName);
}

function toggleProfileEnabled(profileName) {
  const profile = getProfile(profileName);
  if (profile) {
    profile.isEnabled = !profile.isEnabled;
    // Render UI if available
    if (window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
  }
}



// Export for use in other files
window.appState = {
  state,
  updateState,
  setNestedState,
  getNestedState,
  createProfile,
  updateProfile,
  deleteProfile,
  validateProfile,
  getProfile,
  toggleProfileEnabled
}; 
// ===== ./popup/ui.js =====
// Simple UI Rendering Functions
// Replaces the complex Component hierarchy and UIController

// UI Element references (cached for performance)
const elements = {
  // Main view elements
  mainPage: null,
  editPage: null,
  enableToggle: null,
  toggleStatus: null,
  settingsButton: null,
  editProfilesButton: null,
  profilesSection: null,
  profilesGrid: null,
  simpleModeSection: null,
  simpleCustomizationToggle: null,
  simpleWhitelistTab: null,
  simpleBlacklistTab: null,
  simpleWhitelistContent: null,
  simpleBlacklistContent: null,
  simpleWhitelistChips: null,
  simpleBlacklistChips: null,
  simpleAddItemInput: null,
  simpleSendButton: null,
  simpleResetButton: null,
  blockedCount: null,
  totalBlocked: null,
  
  // Edit view elements
  editPageTitle: null,
  editProfileColorInput: null,
  editDeleteButton: null,
  editSaveButton: null,
  editBackButton: null,
  editWhitelistTab: null,
  editBlacklistTab: null,
  editWhitelistContent: null,
  editBlacklistContent: null,
  editWhitelistChips: null,
  editBlacklistChips: null,
  editAddItemInput: null,
  editSendButton: null,
  editResetButton: null,
  websitePills: null
};

// Cache DOM elements on initialization
function cacheElements() {
  elements.mainPage = document.getElementById('mainPage');
  elements.editPage = document.getElementById('editPage');
  elements.enableToggle = document.getElementById('enableToggle');
  elements.toggleStatus = document.getElementById('toggleStatus');
  elements.settingsButton = document.getElementById('settingsButton');
  elements.editProfilesButton = document.getElementById('editProfilesButton');
  elements.profilesSection = document.getElementById('profilesSection');
  elements.profilesGrid = elements.profilesSection?.querySelector('.profiles-grid');
  elements.simpleModeSection = document.getElementById('simpleModeSection');
  elements.simpleCustomizationToggle = document.getElementById('simpleCustomizationToggle');
  elements.simpleWhitelistTab = document.getElementById('simpleWhitelistTab');
  elements.simpleBlacklistTab = document.getElementById('simpleBlacklistTab');
  elements.simpleWhitelistContent = document.getElementById('simpleWhitelistContent');
  elements.simpleBlacklistContent = document.getElementById('simpleBlacklistContent');
  elements.simpleWhitelistChips = document.getElementById('simpleWhitelistChips');
  elements.simpleBlacklistChips = document.getElementById('simpleBlacklistChips');
  elements.simpleAddItemInput = document.getElementById('simpleAddItemInput');
  elements.simpleSendButton = document.getElementById('simpleSendButton');
  elements.simpleResetButton = document.getElementById('simpleResetButton');
  elements.blockedCount = document.getElementById('blockedCount');
  elements.totalBlocked = document.getElementById('totalBlocked');
  
  // Edit page elements
  elements.editPageTitle = document.getElementById('editPageTitle');
  elements.editProfileColorInput = document.getElementById('editProfileColorInput');
  elements.editDeleteButton = document.getElementById('editDeleteButton');
  elements.editSaveButton = document.getElementById('editSaveButton');
  elements.editBackButton = document.getElementById('editBackButton');
  elements.editWhitelistTab = document.getElementById('editWhitelistTab');
  elements.editBlacklistTab = document.getElementById('editBlacklistTab');
  elements.editWhitelistContent = document.getElementById('editWhitelistContent');
  elements.editBlacklistContent = document.getElementById('editBlacklistContent');
  elements.editWhitelistChips = document.getElementById('editWhitelistChips');
  elements.editBlacklistChips = document.getElementById('editBlacklistChips');
  elements.editAddItemInput = document.getElementById('editAddItemInput');
  elements.editSendButton = document.getElementById('editSendButton');
  elements.editResetButton = document.getElementById('editResetButton');
  elements.websitePills = document.querySelectorAll('.website-pill');
}

// Main render function - called after state changes
function renderCurrentView() {
  const { state } = window.appState;
  
  // Update extension toggle
  renderExtensionToggle();
  
  // Update stats
  renderStats();

  if (state.currentView === 'main') {
    showMainView();
    } else if (state.currentView === 'edit') {
      showEditView();
    }
  } 

// Render extension toggle button
function renderExtensionToggle() {
  const { state } = window.appState;
  
  if (!elements.enableToggle || !elements.toggleStatus) return;
  
  if (state.isExtensionEnabled) {
    elements.enableToggle.classList.add('enabled');
    elements.enableToggle.classList.remove('disabled');
    elements.toggleStatus.textContent = 'enabled';
  } else {
    elements.enableToggle.classList.remove('enabled');
    elements.enableToggle.classList.add('disabled');
    elements.toggleStatus.textContent = 'disabled';
  }
}

// Render statistics
function renderStats() {
  const { state } = window.appState;
  
  if (elements.blockedCount) {
    elements.blockedCount.textContent = state.blockedCount.toString();
  }
  
  if (elements.totalBlocked) {
    elements.totalBlocked.textContent = state.totalBlocked.toString();
  }
}

// Show main view
function showMainView() {
  const { state } = window.appState;
  
  if (elements.mainPage) {
    elements.mainPage.style.display = '';
    elements.mainPage.classList.remove('hidden');
  }
  if (elements.editPage) {
    elements.editPage.style.display = 'none';
    elements.editPage.classList.add('hidden');
  }
  
  if (state.isPowerUserMode) {
    showProfilesSection();
    hideSimpleModeSection();
  } else {
    hideProfilesSection();
    showSimpleModeSection();
  }
  
  updateEditButtonState();
}

// Show edit view
function showEditView() {
  const { state } = window.appState;
  
  if (elements.mainPage) {
    elements.mainPage.style.display = 'none';
    elements.mainPage.classList.add('hidden');
  }
  
  if (elements.editPage) {
    elements.editPage.style.display = '';
    elements.editPage.classList.remove('hidden');
  }
  
  renderEditForm();
}

// Render profiles grid
function renderProfilesGrid() {
  const { state } = window.appState;
  
  if (!elements.profilesGrid) return;
  
  // Show profiles section
  if (elements.profilesSection) {
    elements.profilesSection.style.display = '';
    elements.profilesSection.classList.remove('hidden');
  }
  
  // Clear existing profiles
  elements.profilesGrid.innerHTML = '';
  
  // In power user mode, consolidate default profiles into one
  if (state.isPowerUserMode) {
    // Create a single default profile button
    const defaultProfile = {
      profileName: "Default",
      isEnabled: state.profiles.some(p => p.isDefault && p.isEnabled),
      isDefault: true,
      colour: "#ff9823" // Use the orange theme color
    };
    const defaultChip = createProfileChip(defaultProfile);
    elements.profilesGrid.appendChild(defaultChip);
    
    // Add non-default profiles
    state.profiles.filter(profile => !profile.isDefault).forEach(profile => {
      const chip = createProfileChip(profile);
      elements.profilesGrid.appendChild(chip);
    });
  } else {
    // In non-power user mode, show all profiles as before
    state.profiles.forEach(profile => {
      const chip = createProfileChip(profile);
      elements.profilesGrid.appendChild(chip);
    });
  }
  
  // Add "New Profile" button only in edit mode
  if (state.isEditMode) {
    const newProfileButton = createNewProfileButton();
    elements.profilesGrid.appendChild(newProfileButton);
  }
  
  // Update edit button appearance
  updateEditButtonState();
}

// Hide profiles grid
function hideProfilesGrid() {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = 'none';
    elements.profilesSection.classList.add('hidden');
  }
}

// Show profiles section
function showProfilesSection() {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = '';
    elements.profilesSection.classList.remove('hidden');
  }
  renderProfilesGrid();
}

// Hide profiles section
function hideProfilesSection() {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = 'none';
    elements.profilesSection.classList.add('hidden');
  }
}

// Show simple mode section
function showSimpleModeSection() {
  if (elements.simpleModeSection) {
    elements.simpleModeSection.style.display = '';
    elements.simpleModeSection.classList.remove('hidden');
  }
  renderSimpleModeContent();
}

// Hide simple mode section
function hideSimpleModeSection() {
  if (elements.simpleModeSection) {
    elements.simpleModeSection.style.display = 'none';
    elements.simpleModeSection.classList.add('hidden');
  }
}

// Render simple mode content
async function renderSimpleModeContent() {  
  const { state } = window.appState;
  
  if (!elements.simpleCustomizationToggle._isSetup) {
    await setupCustomizationToggle();
    elements.simpleCustomizationToggle._isSetup = true;
  } else {
    // Update toggle state to match current app state and site restrictions
    if (elements.simpleCustomizationToggle) {
      const isOnAllowedSite = await isCurrentSiteAllowed();
      
      if (!isOnAllowedSite) {
        // On non-allowed sites, force toggle to OFF and disable it (don't update state)
        elements.simpleCustomizationToggle.checked = false;
        elements.simpleCustomizationToggle.disabled = true;
        updateCustomizationState(false);
      } else {
        // On allowed sites, use the actual state value
        elements.simpleCustomizationToggle.checked = state.isCustomizationEnabled;
        elements.simpleCustomizationToggle.disabled = false;
        updateCustomizationState(state.isCustomizationEnabled);
      }
    }
  }
  if (!elements.simpleWhitelistTab._isSetup) {
    setupSimpleModeTabs();
    if (elements.simpleWhitelistTab) elements.simpleWhitelistTab._isSetup = true;
    if (elements.simpleBlacklistTab) elements.simpleBlacklistTab._isSetup = true;
  }
  // Check if we're on an allowed website first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  
  if (!isOnAllowedSite) {
    // On non-allowed sites, show no chips at all
    renderSimpleChips([], elements.simpleWhitelistChips);
    renderSimpleChips([], elements.simpleBlacklistChips);
  } else {
    // On allowed sites, proceed with normal logic
    // Find the current website's default profile
    const currentProfile = await getCurrentWebsiteProfile(state.profiles);
    
    // Check if we should show custom tags based on customization toggle
    const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
    
    if (currentProfile && shouldShowCustomTags) {
      renderSimpleChips(currentProfile.customWhitelist || [], elements.simpleWhitelistChips);
      renderSimpleChips(currentProfile.customBlacklist || [], elements.simpleBlacklistChips);
    } else {
      // Show empty lists when customization is off
      renderSimpleChips([], elements.simpleWhitelistChips);
      renderSimpleChips([], elements.simpleBlacklistChips);
    }
  }
  if (!elements.simpleAddItemInput._isSetup) {
    setupSimpleModeAddItem();
    if (elements.simpleAddItemInput) elements.simpleAddItemInput._isSetup = true;
  }
}

// Render chips in simple mode
function renderSimpleChips(tags, container) {
  if (!container) return;
  
  container.innerHTML = '';
  
  tags.forEach(tag => {
    const chip = createSimpleChip(tag);
    container.appendChild(chip);
  });
  
  // Apply disabled state if customization is turned off
  const { state } = window.appState;
  const isCustomizationEnabled = state.isCustomizationEnabled;
  
  if (!isCustomizationEnabled) {
    const allChips = container.querySelectorAll('.chip');
    allChips.forEach(chip => {
      chip.style.opacity = '0.4';
      chip.style.pointerEvents = 'none';
      chip.style.cursor = 'default';
    });
  }
}

// Create simple mode chip
function createSimpleChip(tag) {
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.innerHTML = `
    <span class="chip-text">${escapeHtml(tag)}</span>
  `;
  
  // Add remove handler
  chip.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Call remove tag function (to be implemented)
    console.log('Remove tag:', tag);
    if (window.removeTagFromSimpleMode) {
      window.removeTagFromSimpleMode(tag);
    }
  });
  
  return chip;
}

// Set up simple mode tabs
async function setupSimpleModeTabs() {
  if (!elements.simpleWhitelistTab || !elements.simpleBlacklistTab) return;
  
  elements.simpleWhitelistTab.addEventListener('click', async () => {
    await setSimpleModeActiveTab('whitelist');
  });
  
  elements.simpleBlacklistTab.addEventListener('click', async () => {
    await setSimpleModeActiveTab('blacklist');
  });
  
  // Set initial placeholder text (whitelist is active by default)
  if (elements.simpleAddItemInput) {
    const domain = await getCurrentDomain();
    const domainText = domain ? ` for ${domain}` : '';
    elements.simpleAddItemInput.placeholder = `content to unblock${domainText}...`;
  }
}

// Set up customization toggle
async function setupCustomizationToggle() {
  console.log('Setting up customization toggle...');
  
  if (!elements.simpleCustomizationToggle) {
    console.warn('simpleCustomizationToggle element not found');
    return;
  }
  
  console.log('Toggle element found:', elements.simpleCustomizationToggle);
  
  // Check if we're on an allowed website
  const isOnAllowedSite = await isCurrentSiteAllowed();
  
  // Set initial state based on loaded app state and current site
  const { state } = window.appState;
  const isCustomizationEnabled = state.isCustomizationEnabled;
  
  if (!isOnAllowedSite) {
    // On non-allowed sites, force toggle to OFF and disable it (don't update state)
    elements.simpleCustomizationToggle.checked = false;
    elements.simpleCustomizationToggle.disabled = true;
    updateCustomizationState(false);
  } else {
    // On allowed sites, use the actual state value
    elements.simpleCustomizationToggle.checked = isCustomizationEnabled;
    elements.simpleCustomizationToggle.disabled = false;
    updateCustomizationState(isCustomizationEnabled);
  }
  const handleToggleChange = async (e) => {
    console.log('Toggle event triggered:', e.type, 'checked:', e.target.checked);
    const isEnabled = e.target.checked;
    console.log('Customization toggle changed:', isEnabled);
    
    // Check if we're on an allowed site before allowing toggle changes
    const isOnAllowedSite = await isCurrentSiteAllowed();
    if (!isOnAllowedSite) {
      console.log('Toggle change blocked: not on allowed site');
      // Revert toggle to OFF and keep it disabled
      e.target.checked = false;
      e.target.disabled = true;
      updateCustomizationState(false);
      return;
    }
    
    // Update local app state
    if (window.appState && window.appState.state) {
      window.appState.updateState({ isCustomizationEnabled: isEnabled });
    }
    updateCustomizationState(isEnabled);
    if (window.backgroundAPI && window.backgroundAPI.saveUserSettings) {
      console.log('Saving customization toggle to background...');
      window.backgroundAPI.saveUserSettings({ customizationToggle: isEnabled })
        .then((result) => {
          console.log('Customization toggle saved to background successfully:', result);
        })
        .catch(error => {
          console.error('Failed to save customization toggle to background:', error);
          // Revert the toggle state on error
          elements.simpleCustomizationToggle.checked = !isEnabled;
          window.appState.updateState({ isCustomizationEnabled: !isEnabled });
          updateCustomizationState(!isEnabled);
        });
    } else {
      console.warn('Background API not available, toggle change not persisted');
    }
    
    // Call external handler if available
    if (window.onCustomizationToggleChange) {
      window.onCustomizationToggleChange(isEnabled);
    }
  };
  
  // Add event listeners
  elements.simpleCustomizationToggle.addEventListener('change', handleToggleChange);
  
  // Also handle clicks on the entire toggle switch container
  const toggleContainer = elements.simpleCustomizationToggle.closest('.toggle-switch');
  if (toggleContainer) {
    console.log('Toggle container found, adding click handler');
    toggleContainer.addEventListener('click', (e) => {
      console.log('Toggle container clicked');
      // Don't prevent default here, let the checkbox handle it naturally
      if (e.target !== elements.simpleCustomizationToggle) {
        elements.simpleCustomizationToggle.checked = !elements.simpleCustomizationToggle.checked;
        handleToggleChange({ target: elements.simpleCustomizationToggle });
      }
    });
  } else {
    console.warn('Toggle container not found');
  }
  
  console.log('Toggle setup complete');
}

// Update UI based on customization state
function updateCustomizationState(isEnabled) {
  const chipSystem = elements.simpleModeSection?.querySelector('.simple-chip-system');
  if (!chipSystem) return;
  
  // Get references to the UI elements
  const tabButtons = chipSystem.querySelector('.tab-buttons');
  const tabContent = chipSystem.querySelector('.tab-content');
  const addItemContainer = chipSystem.querySelector('.add-item-container');
  const addItemInput = chipSystem.querySelector('.add-item-input');
  const resetButton = chipSystem.querySelector('.reset-button');
  
  if (isEnabled) {
    // Enable customization UI
    if (tabButtons) {
      tabButtons.style.display = '';
      tabButtons.style.opacity = '1';
      tabButtons.style.pointerEvents = 'auto';
    }
    if (tabContent) {
      tabContent.style.display = '';
      tabContent.style.opacity = '1';
      tabContent.style.pointerEvents = 'auto';
    }
    if (addItemContainer) {
      addItemContainer.style.display = '';
      addItemContainer.style.opacity = '1';
      addItemContainer.style.pointerEvents = 'auto';
    }
    if (addItemInput) {
      addItemInput.disabled = false;
      addItemInput.style.opacity = '1';
    }
    if (resetButton) {
      resetButton.disabled = false;
      resetButton.style.opacity = '1';
      resetButton.style.pointerEvents = 'auto';
    }
    
    // Enable send button
    const sendButton = chipSystem.querySelector('.send-button');
    if (sendButton) {
      sendButton.disabled = false;
      sendButton.style.opacity = '1';
      sendButton.style.pointerEvents = 'auto';
    }
    
    // Enable tab buttons
    const whitelistTab = chipSystem.querySelector('#simpleWhitelistTab');
    const blacklistTab = chipSystem.querySelector('#simpleBlacklistTab');
    if (whitelistTab) {
      whitelistTab.disabled = false;
      whitelistTab.style.opacity = '1';
      whitelistTab.style.pointerEvents = 'auto';
    }
    if (blacklistTab) {
      blacklistTab.disabled = false;
      blacklistTab.style.opacity = '1';
      blacklistTab.style.pointerEvents = 'auto';
    }
    
    // Enable chips (make them clickable)
    const allChips = chipSystem.querySelectorAll('.chip');
    allChips.forEach(chip => {
      chip.style.opacity = '1';
      chip.style.pointerEvents = 'auto';
      chip.style.cursor = 'pointer';
    });
    
  } else {
    // Disable customization UI but keep it visible and greyed out
    if (tabButtons) {
      tabButtons.style.display = '';
      tabButtons.style.opacity = '0.4';
      tabButtons.style.pointerEvents = 'none';
    }
    if (tabContent) {
      tabContent.style.display = '';
      tabContent.style.opacity = '0.4';
      tabContent.style.pointerEvents = 'none';
    }
    if (addItemContainer) {
      addItemContainer.style.display = '';
      addItemContainer.style.opacity = '0.4';
      addItemContainer.style.pointerEvents = 'none';
    }
    if (addItemInput) {
      addItemInput.disabled = true;
      addItemInput.style.opacity = '0.4';
    }
    if (resetButton) {
      resetButton.disabled = true;
      resetButton.style.opacity = '0.4';
      resetButton.style.pointerEvents = 'none';
    }
    
    // Disable send button
    const sendButton = chipSystem.querySelector('.send-button');
    if (sendButton) {
      sendButton.disabled = true;
      sendButton.style.opacity = '0.4';
      sendButton.style.pointerEvents = 'none';
    }
    // Disable tab buttons
    const whitelistTab = chipSystem.querySelector('#simpleWhitelistTab');
    const blacklistTab = chipSystem.querySelector('#simpleBlacklistTab');
    if (whitelistTab) {
      whitelistTab.disabled = true;
      whitelistTab.style.opacity = '0.4';
      whitelistTab.style.pointerEvents = 'none';
    }
    if (blacklistTab) {
      blacklistTab.disabled = true;
      blacklistTab.style.opacity = '0.4';
      blacklistTab.style.pointerEvents = 'none';
    }
    
    // Disable chips (make them non-clickable and greyed out)
    const allChips = chipSystem.querySelectorAll('.chip');
    allChips.forEach(chip => {
      chip.style.opacity = '0.4';
      chip.style.pointerEvents = 'none';
      chip.style.cursor = 'default';
    });
  }
}

// Set active tab in simple mode
async function setSimpleModeActiveTab(tabName) {
  // Update tab buttons
  if (elements.simpleWhitelistTab && elements.simpleBlacklistTab) {
    elements.simpleWhitelistTab.classList.toggle('active', tabName === 'whitelist');
    elements.simpleBlacklistTab.classList.toggle('active', tabName === 'blacklist');
  }
  
  // Show/hide tab content
  if (elements.simpleWhitelistContent && elements.simpleBlacklistContent) {
    if (tabName === 'whitelist') {
      elements.simpleWhitelistContent.classList.add('active');
      elements.simpleBlacklistContent.classList.remove('active');
    } else {
      elements.simpleWhitelistContent.classList.remove('active');
      elements.simpleBlacklistContent.classList.add('active');
    }
  }
  
  // Update placeholder text based on active tab
  if (elements.simpleAddItemInput) {
    const domain = await getCurrentDomain();
    const domainText = domain ? ` for ${domain}` : '';
    if (tabName === 'whitelist') {
      elements.simpleAddItemInput.placeholder = `content to unblock${domainText}...`;
    } else {
      elements.simpleAddItemInput.placeholder = `content to block${domainText}...`;
    }
  }
}

// Set up simple mode add item functionality
function setupSimpleModeAddItem() {
  if (!elements.simpleAddItemInput) return;
  
  // Handle Enter key
  elements.simpleAddItemInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addItemToSimpleMode();
    }
  });
  
  // Handle send button
  if (elements.simpleSendButton) {
    elements.simpleSendButton.addEventListener('click', () => {
      addItemToSimpleMode();
    });
  }
  
  // Handle reset button
  if (elements.simpleResetButton) {
    elements.simpleResetButton.addEventListener('click', () => {
      console.log('Reset simple mode');
      if (window.resetSimpleMode) {
        window.resetSimpleMode();
      }
    });
  }
}

// Add item to simple mode
function addItemToSimpleMode() {
  if (!elements.simpleAddItemInput) return;
  
  const value = elements.simpleAddItemInput.value.trim();
  if (!value) return;
  
  // Determine which tab is active
  const isWhitelistActive = elements.simpleWhitelistTab?.classList.contains('active');
  const listType = isWhitelistActive ? 'whitelist' : 'blacklist';
  
  console.log('Add item to simple mode:', value, 'to', listType);
  
  // Call add tag function (to be implemented)
  if (window.addTagToSimpleMode) {
    window.addTagToSimpleMode(value, listType);
  }
  
  // Clear input
  elements.simpleAddItemInput.value = '';
}

// Create profile chip element
function createProfileChip(profile) {
  const { state } = window.appState;
  const chip = document.createElement('button');
  
  let className = `profile-chip ${profile.isEnabled ? 'enabled' : 'disabled'}`;
  if (state.isEditMode) {
    className += ' edit-mode';
  }
  if (profile.isDefault) {
    className += ' default-profile';
  }
  
  chip.className = className;
  
  // Add tooltip for default profiles in edit mode
  if (profile.isDefault && state.isEditMode) {
    chip.title = 'Default cannot be changed';
  }
  
  chip.innerHTML = `
    <span class="profile-name">${escapeHtml(profile.profileName)}</span>
  `;
  
  // Add click handler based on mode
  if (state.isEditMode) {
    // In edit mode, clicking opens the edit view
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Edit mode chip clicked:', profile.profileName);
      
      // Check if trying to edit a default profile
      if (profile.isDefault) {
        window.ui.showDialog({
          title: 'Not Allowed',
          message: 'Default cannot be changed',
          buttons: [{ text: 'OK', primary: true }]
        });
        return;
      }
      
      window.startEditMode(profile.profileName);
    });
  } else {
    // In normal mode, clicking toggles the profile
    chip.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Toggle profile clicked:', profile.profileName);
      
      // Special handling for default profiles in power user mode
      if (profile.isDefault && state.isPowerUserMode) {
        await window.toggleDefaultProfile(profile.profileName);
      } else {
        window.toggleProfile(profile.profileName);
      }
    });
  }
  
  // Add context menu for edit/delete (only in edit mode and not for default profiles)
  if (state.isEditMode && !profile.isDefault) {
    chip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      window.showProfileContextMenu(e, profile.profileName);
    });
  }
  
  return chip;
}

// Create new profile button
function createNewProfileButton() {
  const button = document.createElement('button');
  button.className = 'profile-chip new-profile';
  button.innerHTML = `
    <span class="profile-name">+ New Profile</span>
  `;
  
  button.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('New profile button clicked');
    window.startEditMode();
  });
  
  return button;
}

// Update edit button appearance based on edit mode
function updateEditButtonState() {
  const { state } = window.appState;
  
  if (elements.editProfilesButton) {
    if (state.isEditMode) {
      elements.editProfilesButton.classList.add('edit-active');
      elements.editProfilesButton.querySelector('span').textContent = 'done';
    } else {
      elements.editProfilesButton.classList.remove('edit-active');
      elements.editProfilesButton.querySelector('span').textContent = 'edit';
    }
  }
}

// Render edit form
async function renderEditForm() {
  const { state } = window.appState;
  const tempData = state.tempProfileData;
  
  // Set form values
  if (elements.editPageTitle) {
    elements.editPageTitle.value = tempData?.profileName || '';
  }
  
  if (elements.editProfileColorInput) {
    elements.editProfileColorInput.value = tempData?.colour || '#ff9823';
  }
  
  // Set active tab
  await setActiveTab(state.activeTab || 'whitelist');
  
  // Set initial placeholder text based on active tab
  if (elements.editAddItemInput) {
    const activeTab = state.activeTab || 'whitelist';
    if (activeTab === 'whitelist') {
      elements.editAddItemInput.placeholder = 'content to unblock...';
    } else {
      elements.editAddItemInput.placeholder = 'content to block...';
    }
  }
  
  // Render tags
  renderTagChips();
  
  // Update website pills
  renderWebsitePills();
  
  // Show/hide delete button (hide for new profiles)
  if (elements.editDeleteButton) {
    elements.editDeleteButton.style.display = state.editingProfile ? '' : 'none';
  }
}

// Render tag chips in edit mode
function renderTagChips() {
  const { state } = window.appState;
  const tempData = state.tempProfileData;
  
  // Render whitelist chips
  if (elements.editWhitelistChips && tempData?.whitelistTags) {
    elements.editWhitelistChips.innerHTML = '';
    tempData.whitelistTags.forEach(tag => {
      const chip = createTagChip(tag, 'whitelistTags');
      elements.editWhitelistChips.appendChild(chip);
    });
  }
  
  // Render blacklist chips
  if (elements.editBlacklistChips && tempData?.blacklistTags) {
    elements.editBlacklistChips.innerHTML = '';
    tempData.blacklistTags.forEach(tag => {
      const chip = createTagChip(tag, 'blacklistTags');
      elements.editBlacklistChips.appendChild(chip);
    });
  }
}

// Create tag chip element
function createTagChip(tag, listType) {
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.innerHTML = `
    <span class="chip-text">${escapeHtml(tag)}</span>
  `;
  
  // Add remove handler to the entire chip
  chip.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.removeTag(tag, listType);
  });
  
  return chip;
}

// Render website pills
function renderWebsitePills() {
  const { state } = window.appState;
  const allowedWebsites = state.tempProfileData?.allowedWebsites || [];
  
  elements.websitePills?.forEach(pill => {
    const website = pill.dataset.website;
    if (allowedWebsites.includes(website)) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });
}

// Set active tab in edit mode
async function setActiveTab(tabName) {
  // Update tab buttons
  if (elements.editWhitelistTab && elements.editBlacklistTab) {
    elements.editWhitelistTab.classList.toggle('active', tabName === 'whitelist');
    elements.editBlacklistTab.classList.toggle('active', tabName === 'blacklist');
  }
  
  // Show/hide tab content
  if (elements.editWhitelistContent && elements.editBlacklistContent) {
    if (tabName === 'whitelist') {
      elements.editWhitelistContent.classList.add('active');
      elements.editBlacklistContent.classList.remove('active');
    } else {
      elements.editWhitelistContent.classList.remove('active');
      elements.editBlacklistContent.classList.add('active');
    }
  }
  
  // Update placeholder text based on active tab
  if (elements.editAddItemInput) {
    if (tabName === 'whitelist') {
      elements.editAddItemInput.placeholder = 'content to unblock...';
    } else {
      elements.editAddItemInput.placeholder = 'content to block...';
    }
  }
}

// Check if current site is in the allowed list
async function isCurrentSiteAllowed() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      console.log('No active tab or URL found');
      return false;
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    
    // List of allowed extension sites
    const allowedSites = ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'];
    
    const isOnAllowedSite = allowedSites.some(site => {
      return hostname === site || hostname.endsWith('.' + site);
    });
    
    console.log('Checking current site:', hostname, 'allowed:', isOnAllowedSite);
    return isOnAllowedSite;
    
  } catch (error) {
    console.error('Failed to check current site:', error);
    return false;
  }
}

// Check if we should show custom tags based on customization toggle and current site
async function shouldShowCustomTagsForCurrentSite(isCustomizationEnabled) {
  // If customization is enabled, always show custom tags
  if (isCustomizationEnabled) {
    return true;
  }
  
  // If customization is disabled, only show custom tags if we're on an allowed site
  return await isCurrentSiteAllowed();
}

// Get the current website's matching default profile
async function getCurrentWebsiteProfile(profiles) {
  try {
    // Get current tab URL
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      console.log('No active tab or URL found, using first enabled profile');
      return profiles.find(p => p.isEnabled) || profiles[0];
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    
    // Find matching default profile for this site that is also enabled
    const matchingProfile = profiles.find(profile => {
      return profile.isDefault && 
             profile.isEnabled &&
             profile.allowedWebsites && 
             profile.allowedWebsites.some(website => {
               const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
               return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
             });
    });
    if (matchingProfile) {
      console.log('Found matching default profile for current site:', matchingProfile.profileName);
      return matchingProfile;
    } else {
      console.log('No matching default profile found for site:', hostname);
      // Fallback to first enabled profile or first profile
      return profiles.find(p => p.isEnabled) || profiles[0];
    }
    
  } catch (error) {
    console.error('Failed to get current website profile:', error);
    // Fallback to first enabled profile or first profile
    return profiles.find(p => p.isEnabled) || profiles[0];
  }
}

// Helper functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Get current domain for placeholder text
async function getCurrentDomain() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) return '';
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    return hostname;
  } catch (error) {
    return '';
  }
}

// Dialog/notification functions
function showDialog(config) {
  console.log('🪟 showDialog called with config:', config);
  
  try {
    console.log('📦 Creating dialog overlay...');
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    
    console.log('🔧 Building dialog HTML...');
    const dialogHTML = `
      <div class="dialog">
        <div class="dialog-header">
          <h3>${escapeHtml(config.title || 'Dialog')}</h3>
        </div>
        <div class="dialog-content">
          ${config.content || escapeHtml(config.message || '')}
        </div>
        <div class="dialog-buttons">
          ${(config.buttons || [{ text: 'OK', primary: true }]).map(btn => 
            `<button class="dialog-button ${btn.primary ? 'primary' : ''}" data-action="${btn.text}">${escapeHtml(btn.text)}</button>`
          ).join('')}
        </div>
      </div>
    `;
    
    console.log('📝 Dialog HTML generated:', dialogHTML);
    overlay.innerHTML = dialogHTML;
    
    console.log('🌐 Document body:', document.body);
    console.log('➕ Appending overlay to document body...');
    document.body.appendChild(overlay);
    console.log('✅ Dialog overlay appended to DOM');
    
    // Add visible class to trigger CSS animation
    setTimeout(() => {
      overlay.classList.add('visible');
    }, 10);
    
    console.log('🔍 Checking if overlay is in DOM:', document.body.contains(overlay));
    console.log('🎨 Overlay element:', overlay);
    console.log('📏 Overlay dimensions:', overlay.getBoundingClientRect());
    
    // Handle button clicks
    console.log('🖱️ Setting up dialog button click handlers...');
    overlay.addEventListener('click', (e) => {
      console.log('🖱️ Dialog click event:', e.target);
      if (e.target.classList.contains('dialog-button')) {
        console.log('🔘 Dialog button clicked:', e.target.dataset.action);
        const action = e.target.dataset.action;
        const button = config.buttons?.find(b => b.text === action);
        
        if (button?.onClick) {
          console.log('🔄 Executing button onClick handler...');
          const shouldClose = button.onClick();
          if (shouldClose !== false) {
            console.log('🗙 Closing dialog...');
            closeDialog(overlay);
          }
        } else {
          console.log('🗙 No onClick handler, closing dialog...');
          closeDialog(overlay);
        }
      } else if (e.target === overlay) {
        console.log('🗙 Clicked outside dialog, closing...');
        closeDialog(overlay);
      }
    });
    
    console.log('✅ Dialog event handlers set up');
    return overlay;
    
  } catch (error) {
    console.error('❌ Error in showDialog:', error);
    console.error('Stack trace:', error.stack);
    return null;
  }
}

function closeDialog(dialogElement) {
  if (dialogElement && dialogElement.parentNode) {
    dialogElement.classList.remove('visible');
    setTimeout(() => {
      if (dialogElement.parentNode) {
        dialogElement.parentNode.removeChild(dialogElement);
      }
    }, 200);
  }
}

function showNotification(config) {
  const notification = document.createElement('div');
  notification.className = `notification ${config.type || 'info'}`;
  notification.innerHTML = `
    <div class="notification-content">
      ${escapeHtml(config.message)}
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Auto remove after duration
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, config.duration || 3000);
}

// Export for use in other files
window.ui = {
  cacheElements,
  renderCurrentView,
  renderExtensionToggle,
  renderStats,
  showMainView,
  showEditView,
  renderProfilesGrid,
  hideProfilesGrid,
  showProfilesSection,
  hideProfilesSection,
  showSimpleModeSection,
  hideSimpleModeSection,
  renderSimpleModeContent,
  renderSimpleChips,
  setSimpleModeActiveTab,
  setupSimpleModeTabs,
  setupCustomizationToggle,
  updateCustomizationState,
  setupSimpleModeAddItem,
  isCurrentSiteAllowed,
  shouldShowCustomTagsForCurrentSite,
  addItemToSimpleMode,
  renderEditForm,
  renderTagChips,
  renderWebsitePills,
  setActiveTab,
  updateEditButtonState,
  showDialog,
  showNotification
};

// Debug function to test toggle manually
window.testToggle = function() {
  console.log('Testing toggle...');
  const toggle = document.getElementById('simpleCustomizationToggle');
  if (toggle) {
    console.log('Toggle element:', toggle);
    console.log('Toggle checked:', toggle.checked);
    console.log('Toggle parent:', toggle.parentNode);
    console.log('Toggle container:', toggle.closest('.toggle-switch'));
    
    // Try to manually trigger the toggle
    toggle.checked = !toggle.checked;
    toggle.dispatchEvent(new Event('change'));
    console.log('Toggle manually triggered, new state:', toggle.checked);
  } else {
    console.error('Toggle element not found!');
  }
};

// Debug function to check if elements are cached properly
window.debugElements = function() {
  console.log('Cached elements:', elements);
  console.log('simpleCustomizationToggle:', elements.simpleCustomizationToggle);
  console.log('DOM element:', document.getElementById('simpleCustomizationToggle'));
};

// Debug function to test site checking
window.debugSite = async function() {
  console.log('Testing site checking...');
  const isAllowed = await isCurrentSiteAllowed();
  console.log('Is current site allowed:', isAllowed);
  
  const shouldShow = await shouldShowCustomTagsForCurrentSite(true);
  console.log('Should show custom tags (customization ON):', shouldShow);
  
  const shouldShowOff = await shouldShowCustomTagsForCurrentSite(false);
  console.log('Should show custom tags (customization OFF):', shouldShowOff);
};

// Simple Mode Tag Management Functions
// These functions handle adding, removing, and resetting tags in simple mode

// Remove a tag from simple mode
window.removeTagFromSimpleMode = async function(tag) {
  console.log('Removing tag from simple mode:', tag);
  
  const { state } = window.appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Check if we're on an allowed site first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  if (!isOnAllowedSite) {
    console.warn('Custom tag modification not allowed: not on allowed site');
    return;
  }
  
  // Check if we should allow custom tag modification
  const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
  if (!shouldShowCustomTags) {
    console.warn('Custom tag modification not allowed: customization disabled');
    return;
  }
  
  // Get current website's default profile
  const currentProfile = await getCurrentWebsiteProfile(state.profiles);
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  // Remove from both custom whitelist and blacklist
  if (currentProfile.customWhitelist) {
    currentProfile.customWhitelist = currentProfile.customWhitelist.filter(t => t !== tag);
  }
  if (currentProfile.customBlacklist) {
    currentProfile.customBlacklist = currentProfile.customBlacklist.filter(t => t !== tag);
  }
  
  // Update the state
  window.appState.updateState({ profiles: state.profiles });
  
  // Save to background
  if (window.backgroundAPI && window.backgroundAPI.saveProfiles) {
    try {
      const result = await window.backgroundAPI.saveProfiles(state.profiles);
      if (result.success) {
        console.log('Profiles saved to background after tag removal:', result);
      } else {
        console.error('Failed to save profiles to background after tag removal:', result.error);
        // Show error notification to user
        window.ui.showNotification({
          type: 'error',
          message: 'Failed to save changes: ' + result.error,
          duration: 4000
        });
      }
    } catch (error) {
      console.error('Failed to save profiles to background after tag removal:', error);
      // Show error notification to user
      window.ui.showNotification({
        type: 'error',
        message: 'Failed to save changes: ' + error.message,
        duration: 4000
      });
    }
  }
  
  // Re-render the chips
  renderSimpleChips(currentProfile.customWhitelist || [], elements.simpleWhitelistChips);
  renderSimpleChips(currentProfile.customBlacklist || [], elements.simpleBlacklistChips);
  
  console.log('Tag removed successfully');
};

// Add a tag to simple mode
window.addTagToSimpleMode = async function(value, listType) {
  console.log('Adding tag to simple mode:', value, 'to', listType);
  
  if (!value || !value.trim()) {
    console.warn('Empty tag value provided');
    return;
  }
  
  const { state } = window.appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Check if we're on an allowed site first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  if (!isOnAllowedSite) {
    console.warn('Custom tag modification not allowed: not on allowed site');
    return;
  }
  
  // Check if we should allow custom tag modification
  const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
  if (!shouldShowCustomTags) {
    console.warn('Custom tag modification not allowed: customization disabled');
    return;
  }
  
  // Get current website's default profile
  const currentProfile = await getCurrentWebsiteProfile(state.profiles);
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  const trimmedValue = value.trim();
  
  // Initialize arrays if they don't exist
  if (!currentProfile.customWhitelist) {
    currentProfile.customWhitelist = [];
  }
  if (!currentProfile.customBlacklist) {
    currentProfile.customBlacklist = [];
  }
  
  // Add to the appropriate list
  if (listType === 'whitelist') {
    // Check if already exists in custom whitelist
    if (!currentProfile.customWhitelist.includes(trimmedValue)) {
      currentProfile.customWhitelist.push(trimmedValue);
      // Remove from custom blacklist if it exists there
      currentProfile.customBlacklist = currentProfile.customBlacklist.filter(t => t !== trimmedValue);
    } else {
      console.log('Tag already exists in custom whitelist');
      return;
    }
  } else if (listType === 'blacklist') {
    // Check if already exists in custom blacklist
    if (!currentProfile.customBlacklist.includes(trimmedValue)) {
      currentProfile.customBlacklist.push(trimmedValue);
      // Remove from custom whitelist if it exists there
      currentProfile.customWhitelist = currentProfile.customWhitelist.filter(t => t !== trimmedValue);
    } else {
      console.log('Tag already exists in custom blacklist');
      return;
    }
  } else {
    console.warn('Invalid list type:', listType);
    return;
  }
  
  // Update the state
  window.appState.updateState({ profiles: state.profiles });
  
  // Save to background
  if (window.backgroundAPI && window.backgroundAPI.saveProfiles) {
    try {
      const result = await window.backgroundAPI.saveProfiles(state.profiles);
      if (result.success) {
        console.log('Profiles saved to background after tag addition:', result);
      } else {
        console.error('Failed to save profiles to background after tag addition:', result.error);
        // Show error notification to user
        window.ui.showNotification({
          type: 'error',
          message: 'Failed to save changes: ' + result.error,
          duration: 4000
        });
      }
    } catch (error) {
      console.error('Failed to save profiles to background after tag addition:', error);
      // Show error notification to user
      window.ui.showNotification({
        type: 'error',
        message: 'Failed to save changes: ' + error.message,
        duration: 4000
      });
    }
  }
  
  // Re-render the chips
  renderSimpleChips(currentProfile.customWhitelist || [], elements.simpleWhitelistChips);
  renderSimpleChips(currentProfile.customBlacklist || [], elements.simpleBlacklistChips);
  
  console.log('Tag added successfully');
};

// Reset simple mode to defaults
window.resetSimpleMode = async function() {
  console.log('Resetting simple mode to defaults');
  
  const { state } = window.appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Check if we're on an allowed site first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  if (!isOnAllowedSite) {
    console.warn('Custom tag modification not allowed: not on allowed site');
    return;
  }
  
  // Check if we should allow custom tag modification
  const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
  if (!shouldShowCustomTags) {
    console.warn('Custom tag modification not allowed: customization disabled');
    return;
  }
  
  // Get current website's default profile
  const currentProfile = await getCurrentWebsiteProfile(state.profiles);
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  // Show confirmation dialog
  window.ui.showDialog({
    title: 'Reset Simple Mode',
    message: 'Are you sure you want to reset all whitelist and blacklist items? This action cannot be undone.',
    buttons: [
      {
        text: 'Cancel',
        onClick: () => {
          console.log('Reset cancelled');
          return true; // Close dialog
        }
      },
      {
        text: 'Reset',
        primary: true,
        onClick: async () => {
          // Reset the custom lists
          currentProfile.customWhitelist = [];
          currentProfile.customBlacklist = [];
          
          // Update the state
          window.appState.updateState({ profiles: state.profiles });
          
          // Save to background
          if (window.backgroundAPI && window.backgroundAPI.saveProfiles) {
            try {
              const result = await window.backgroundAPI.saveProfiles(state.profiles);
              if (result.success) {
                console.log('Profiles saved to background after reset:', result);
              } else {
                console.error('Failed to save profiles to background after reset:', result.error);
                // Show error notification to user
                window.ui.showNotification({
                  type: 'error',
                  message: 'Failed to save reset changes: ' + result.error,
                  duration: 4000
                });
                return true; // Close dialog anyway
              }
            } catch (error) {
              console.error('Failed to save profiles to background after reset:', error);
              // Show error notification to user
              window.ui.showNotification({
                type: 'error',
                message: 'Failed to save reset changes: ' + error.message,
                duration: 4000
              });
              return true; // Close dialog anyway
            }
          }
          
          // Re-render the chips
          renderSimpleChips([], elements.simpleWhitelistChips);
          renderSimpleChips([], elements.simpleBlacklistChips);
          
          // Show success notification
          window.ui.showNotification({
            type: 'success',
            message: 'Simple mode has been reset to defaults',
            duration: 2000
          });
          
          console.log('Simple mode reset successfully');
          return true; // Close dialog
        }
      }
    ]
  });
};
// ===== ./shared/constants.js =====
/**
 * Shared constants for Topaz extension
 * Used by both popup and background scripts
 */

// Chrome runtime message types (shared between popup and background)
export const MESSAGE_TYPES = {
  // Grid analysis
  ANALYZE_GRID_STRUCTURE: 'ANALYZE_GRID_STRUCTURE',
  CHECK_ANALYSIS_REQUIRED: 'CHECK_ANALYSIS_REQUIRED',
  HIDE_GRID_CHILDREN: 'HIDE_GRID_CHILDREN',

  // Content blocking
  UNDO_BLOCK: 'UNDO_BLOCK',
  UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
  RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS',

  // Extension state
  EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
  GET_EXTENSION_STATE: 'GET_EXTENSION_STATE',
  ENABLE: 'ENABLE',
  DISABLE: 'DISABLE',
  URL_CHANGED: 'URL_CHANGED',
  // Error handling
  ERROR: 'ERROR',
  // Profile management
  GET_PROFILE_DATA: 'GET_PROFILE_DATA',
  ACCUMULATE_PROFILE_DATA: 'ACCUMULATE_PROFILE_DATA',
  // User settings
  GET_USER_SETTINGS: 'GET_USER_SETTINGS',
  UPDATE_USER_SETTINGS: 'UPDATE_USER_SETTINGS',
  // Heartbeat
  HEARTBEAT_PING: 'HEARTBEAT_PING',
  HEARTBEAT_PONG: 'HEARTBEAT_PONG'
};

// Background EventBus events
export const BACKGROUND_EVENTS = {
  // State events
  STATE_CHANGED: 'state:changed',
  EXTENSION_ENABLED: 'extension:enabled',
  EXTENSION_DISABLED: 'extension:disabled',

  // Tab events
  TAB_UPDATED: 'tab:updated',
  TAB_REMOVED: 'tab:removed',
  TAB_ACTIVATED: 'tab:activated',
  TAB_READY: 'tab:ready',
  TAB_URL_CHANGED: 'tab:urlChanged',

  // Config events
  CONFIG_LOADED: 'config:loaded',
  CONFIG_UPDATED: 'config:updated',

  // Storage events
  STORAGE_CHANGED: 'storage:changed',

  // Analysis events
  GRID_ANALYSIS_REQUEST: 'analysis:gridRequest',
  GRID_ANALYSIS_COMPLETE: 'analysis:gridComplete',

  // Heartbeat events
  POPUP_OPENED: 'popup:opened',
  POPUP_CLOSED: 'popup:closed',
  HEARTBEAT_MONITORING_STARTED: 'heartbeat:monitoringStarted',
  HEARTBEAT_MONITORING_STOPPED: 'heartbeat:monitoringStopped',
  CHANGES_ACCUMULATED: 'heartbeat:changesAccumulated',
  ACCUMULATED_CHANGES_APPLIED: 'heartbeat:accumulatedChangesApplied',

  // Message events
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_SEND: 'message:send'
};

// Popup EventBus events
export const POPUP_EVENTS = {
  // UI events
  UI_INITIALIZE: 'ui:initialize',
  UI_STATIC_INITIALIZED: 'ui:staticInitialized',
  UI_RENDERED: 'ui:rendered',
  UI_REFRESHED: 'ui:refreshed',
  UI_ERROR: 'ui:error',
  UI_SHOW_ERROR_DIALOG: 'ui:showErrorDialog',
  UI_EXIT_EDIT_MODE: 'ui:exitEditMode',
  UI_LOADING_START: 'ui:loadingStart',
  UI_LOADING_END: 'ui:loadingEnd',
  UI_SETTINGS_OPEN: 'ui:settingsOpen',
  UI_SETTINGS_CLOSE: 'ui:settingsClose',
  
  // ProfileGrid events
  PROFILE_GRID_RENDER_REQUEST: 'profileGrid:renderRequest',
  PROFILE_GRID_HIDE_REQUEST: 'profileGrid:hideRequest',
  
  // UI Navigation events  
  UI_NAVIGATE_TO: 'ui:navigateTo',
  UI_SHOW_DIALOG: 'ui:showDialog',
  UI_SHOW_NOTIFICATION: 'ui:showNotification',
  
  // UI State events
  UI_STATE_GET: 'ui:state:get',
  UI_STATE_SET: 'ui:state:set',
  UI_STATE_MERGE: 'ui:state:merge',
  UI_STATE_RESPONSE: 'ui:state:response',
  UI_STATE_CHANGED: 'ui:state:changed',
  UI_STATE_GET_CURRENT_VIEW: 'ui:state:getCurrentView',
  UI_STATE_GET_EDIT_MODE: 'ui:state:getEditMode',
  UI_STATE_GET_ACTIVE_TAB: 'ui:state:getActiveTab',
  UI_STATE_GET_EDITING_PROFILE: 'ui:state:getEditingProfile',
  UI_STATE_GET_TEMP_PROFILE_CHANGES: 'ui:state:getTempProfileChanges',
  UI_STATE_GET_POWER_USER_MODE: 'ui:state:getPowerUserMode',
  UI_STATE_GET_LOADING_STATES: 'ui:state:getLoadingStates',
  
  // State change events (trigger UI updates)
  STATE_EXTENSION_ENABLED_CHANGED: 'state:extensionEnabledChanged',
  STATE_PROFILES_CHANGED: 'state:profilesChanged',

  STATE_SETTINGS_CHANGED: 'state:settingsChanged',
  STATE_UPDATE_SETTINGS: 'state:updateSettings',
  
  // Data events
  DATA_PROFILES_LOADED: 'data:profilesLoaded',
  DATA_PROFILES_UPDATED: 'data:profilesUpdated',
  DATA_PROFILE_REQUESTED: 'data:profileRequested',
  DATA_PROFILE_RECEIVED: 'data:profileReceived',
  DATA_PROFILE_SAVE_RESULT: 'data:profileSaveResult',
  
  // User interaction events
  USER_PROFILE_TOGGLED: 'user:profileToggled',
  USER_PROFILE_SELECTED: 'user:profileSelected',
  USER_PROFILE_DELETED: 'user:profileDeleted',
  USER_PROFILE_CREATED: 'user:profileCreated',
  USER_PROFILE_UPDATED: 'user:profileUpdated',
  USER_EXTENSION_TOGGLED: 'user:extensionToggled',
  USER_ITEM_UNHIDDEN: 'user:itemUnhidden',
  USER_ALL_ITEMS_RESTORED: 'user:allItemsRestored',
  USER_EXPORT_REQUESTED: 'user:exportRequested',
  USER_IMPORT_REQUESTED: 'user:importRequested',
  USER_SETTINGS_UPDATED: 'user:settingsUpdated',
  USER_PROFILE_EDIT_REQUESTED: 'user:profileEditRequested',
  
  // Background communication events
  BACKGROUND_CONNECTED: 'background:connected',
  BACKGROUND_DISCONNECTED: 'background:disconnected',
  BACKGROUND_MESSAGE_RECEIVED: 'background:messageReceived',
  BACKGROUND_MESSAGE_SENT: 'background:messageSent',
  BACKGROUND_MESSAGE_ERROR: 'background:messageError',
  BACKGROUND_MESSAGE_SEND: 'background:messageSend',
  BACKGROUND_MESSAGE_RESPONSE: 'background:messageResponse',
  
  // State events
  STATE_CHANGED: 'state:changed',
  STATE_SYNCED: 'state:synced',
  STATE_ERROR: 'state:error',
  STATE_EXTENSION_TOGGLED: 'state:extensionToggled',

  STATE_STATS_CHANGED: 'state:statsChanged',
  // Popup lifecycle events
  POPUP_INITIALIZED: 'popup:initialized',
  POPUP_READY: 'popup:ready',
  POPUP_CLOSING: 'popup:closing',
  POPUP_ACTIVE: 'popup:active',
  
  // Heartbeat events
  HEARTBEAT_SENT: 'heartbeat:sent',
  HEARTBEAT_RECEIVED: 'heartbeat:received',
  HEARTBEAT_TIMEOUT: 'heartbeat:timeout'
};

// Storage keys
export const STORAGE_KEYS = {
  EXTENSION_ENABLED: 'extensionEnabled',
  PROFILES: 'profiles'
};

export const CONFIG = {
  STAGING_WEBSITE: 'https://topaz-backend-devlo-611481283314.us-west1.run.app',
  ALLOWED_WEBSITES: ['youtube.com', 'twitter.com', 'x.com', "linkedin.com", "reddit.com"],
  TAB_ENABLE_MAX_RETRIES: 10,
  TAB_ENABLE_RETRY_DELAY: 500
};

export const DEFAULT_TAGS = {
  'youtube.com': {
    defaultWhitelist: ['educational', 'tutorial', 'documentary'],
    defaultBlacklist: ['anything with little long term value to a user', 'clickbait', 'gossip', 'drama', 'TV/movie clips', 'brainrot', 'music', 'reaction', 'youtube shorts', 'youtube playables']
  },
  'twitter.com': {
    defaultWhitelist: ['educational'],
    defaultBlacklist: ['drama', 'controversy', 'spam', 'nsfw', 'politics', 'hate speech', 'racism']
  },
  'x.com': {
    defaultWhitelist: ['educational'],
    defaultBlacklist: ['spam', 'nsfw', 'politics', 'hate speech', 'racism', 'low quality content']
  },
  'linkedin.com': {
    defaultWhitelist: ['professional', 'career', 'networking', 'industry'],
    defaultBlacklist: ['personal', 'political', 'controversial', 'word soup', 'anything with little long term value to a user']
  },
  'reddit.com': {
    defaultWhitelist: ['educational', 'informative', 'discussion'],
    defaultBlacklist: ['memes', 'drama', 'toxic', 'nsfw', 'shitposts']
  }
};

// Default profiles for new installations
export const DEFAULT_PROFILES = [
  {
    profileName: "YouTube",
    whitelistTags: DEFAULT_TAGS['youtube.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['youtube.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['youtube.com'],
    isEnabled: true,
    colour: "#ff0000",
    isDefault: true
  },
  {
    profileName: "Twitter",
    whitelistTags: DEFAULT_TAGS['twitter.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['twitter.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['twitter.com', 'x.com'],
    isEnabled: false,
    colour: "#1da1f2",
    isDefault: true
  },
  {
    profileName: "LinkedIn",
    whitelistTags: DEFAULT_TAGS['linkedin.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['linkedin.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['linkedin.com'],
    isEnabled: false,
    colour: "#0077b5",
    isDefault: true
  },
  {
    profileName: "Reddit",
    whitelistTags: DEFAULT_TAGS['reddit.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['reddit.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['reddit.com'],
    isEnabled: false,
    colour: "#ff4500",
    isDefault: true
  }
];

// API endpoints
export const API_ENDPOINTS = {
  BASE_URL: 'https://topaz-backend-devlo-611481283314.us-west1.run.app',
  FETCH_DISTRACTING_CHUNKS: '/fetch_distracting_chunks',
  FETCH_SEARCH_RESULTS: '/fetch_search_results'
};

export const API_CONFIG = {
  GRID_CHUNK_SIZE: 3000000000
}

// UI element IDs (popup-specific)
export const UI_ELEMENTS = {
  // Toggle elements
  TOGGLE_BUTTON: 'toggleButton',
  TOGGLE_TEXT: 'toggleText',
  
  // Profile elements
  PROFILES_CONTAINER: 'profilesContainer',
  PROFILE_LIST: 'profileList'
};

// Timing constants
export const TIMINGS = {
  CONTENT_SCRIPT_TIMEOUT: 300,
  HEARTBEAT_INTERVAL: 50,
  HEARTBEAT_TIMEOUT: 100,
  UI_ANIMATION_DURATION: 300
};

// Retry configuration
export const RETRY_CONFIG = {
  maxRetries: 3,
  retryDelay: 500,
  contentScriptTimeout: 200
};

// List types
export const LIST_TYPES = {
  WHITELIST: 'whitelist',
  BLACKLIST: 'blacklist'
};

// Timeout constants (for background communication)
export const TIMEOUTS = {
  MESSAGE_TIMEOUT: 2000,
  TABS_QUERY_TIMEOUT: 2000,
  BACKGROUND_RESPONSE_TIMEOUT: 3000
}; 
