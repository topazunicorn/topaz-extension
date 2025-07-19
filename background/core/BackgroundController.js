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
      [MESSAGE_TYPES.GET_TOAST_ENABLED]: this.handleGetToastEnabled.bind(this),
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

  async handleGetToastEnabled(message, sender) {
    this.logger.debug('Get toast enabled requested');

    try {
      const showBlockCounter = this.stateManager.isShowBlockCounterEnabled();

      this.logger.debug('Toast enabled state retrieved', {
        showBlockCounter
      });

      return {
        type: 'GET_TOAST_ENABLED_RESPONSE',
        success: true,
        showBlockCounter
      };

    } catch (error) {
      this.logger.error('Failed to get toast enabled state', error);
      return {
        type: 'GET_TOAST_ENABLED_RESPONSE',
        success: false,
        showBlockCounter: true, // Default to enabled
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
      const disablePromises = matchingTabs.map(async (tab) => {
        try {
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.DISABLE,
            revive: false // Don't revive content when refreshing due to profile changes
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

      console.log('🏷️ TAGS BEING SENT TO API:', {
        hostname: cleanHostname,
        mode: isPowerUserMode ? 'Power User' : 'Simple',
        customizationEnabled: isCustomizationEnabled,
        whitelistTags: whitelistToSend,
        blacklistTags: blacklistToSend
      });

      console.log('📋 DETAILED TAG BREAKDOWN:', {
        applicableProfiles: applicableProfiles.map(profile => ({
          name: profile.profileName,
          isDefault: profile.isDefault,
          isEnabled: profile.isEnabled,
          allowedWebsites: profile.allowedWebsites,
          whitelistTags: profile.whitelistTags || [],
          blacklistTags: profile.blacklistTags || [],
          customWhitelist: profile.customWhitelist || [],
          customBlacklist: profile.customBlacklist || []
        })),
        finalWhitelistTags: whitelistToSend,
        finalBlacklistTags: blacklistToSend
      });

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
