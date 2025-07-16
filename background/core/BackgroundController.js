import EventBus from './EventBus.js';
import StateManager from '../managers/StateManager.js';
import TabManager from '../managers/TabManager.js';
import StatsManager from '../managers/StatsManager.js';
import MessageRouter from '../managers/MessageRouter.js';
import HeartbeatManager from '../managers/HeartbeatManager.js';
import { EVENTS, MESSAGE_TYPES, CONFIG, DEFAULT_TAGS } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';
import API from '../api.js';

class BackgroundController {
  constructor() {
    this.logger = createLogger('BackgroundController');
    this.eventBus = new EventBus();
    this.api = new API();
    this.stateManager = new StateManager(this.eventBus);
    this.statsManager = new StatsManager(this.eventBus);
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


  async initialize() {
    try {
      this.logger.info('Initializing BackgroundController');
      
      await this.stateManager.initialize();
      
      // COMMENTED OUT: Auth functionality disabled
      // await this.api.init();
      
      await this.debugStorageState();
      
      this.logger.info('BackgroundController initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize BackgroundController', error);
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

    this.eventBus.on(EVENTS.STATS_UPDATED, (data) => {
      this.logger.debug('Stats updated', data);
    });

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
  }

  /**
   * Register all message handlers
   */
  registerMessageHandlers() {
    const handlers = {
      // Content handlers
      [MESSAGE_TYPES.CONTENT_BLOCKED]: this.handleContentBlocked.bind(this),
      [MESSAGE_TYPES.EXTENSION_TOGGLED]: this.handleExtensionToggled.bind(this),
      // Analysis handlers
      [MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE]: this.handleAnalyzeGridStructure.bind(this),
      [MESSAGE_TYPES.GET_TAGS_FOR_WEBSITE]: this.handleGetTagsForWebsite.bind(this),
      [MESSAGE_TYPES.SAVE_WEBSITE_TAGS]: this.handleSaveWebsiteTags.bind(this),
      [MESSAGE_TYPES.ACCUMULATE_WEBSITE_TAGS]: this.handleAccumulateWebsiteTags.bind(this),
      [MESSAGE_TYPES.CUSTOMIZATION_TOGGLED]: this.handleCustomizationToggled.bind(this),
      [MESSAGE_TYPES.HEARTBEAT_PING]: this.handleHeartbeatPing.bind(this),
      ['POPUP_OPENED']: this.handlePopupOpened.bind(this),

      
      // COMMENTED OUT: Auth functionality disabled
      // [MESSAGE_TYPES.GET_AUTH_STATE]: this.handleGetAuthState.bind(this),
      // [MESSAGE_TYPES.LOGIN]: this.handleLogin.bind(this),
      // [MESSAGE_TYPES.LOGOUT]: this.handleLogout.bind(this),
      // [MESSAGE_TYPES.AUTH_STATE_CHANGE]: this.handleAuthStateChange.bind(this),
      // [MESSAGE_TYPES.MAKE_AUTHENTICATED_REQUEST]: this.handleMakeAuthenticatedRequest.bind(this)
    };
    this.messageRouter.registerDefaultHandlers(handlers);
    this.logger.info('Message handlers registered', {
      count: Object.keys(handlers).length,
      types: Object.keys(handlers)
    });
  }

  async handleSaveWebsiteTags(message, sender) {
    this.logger.debug('Save website tags requested (deprecated - use ACCUMULATE_WEBSITE_TAGS)', {
      whitelist: message.whitelist,
      blacklist: message.blacklist
    });

    // For backwards compatibility, fall back to direct save
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.url) {
        throw new Error('No active tab found');
      }

      const hostname = new URL(tab.url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');
      
      const currentTags = this.stateManager.getWebsiteTags(cleanHostname);
      
      const updatedTags = {
        whitelist: message.whitelist !== undefined ? message.whitelist : currentTags.whitelist,
        blacklist: message.blacklist !== undefined ? message.blacklist : currentTags.blacklist
      };
      
      await this.stateManager.setWebsiteTags(cleanHostname, updatedTags);
      
      this.logger.info('Website tags saved directly (deprecated path)', {
        website: cleanHostname,
        whitelist: updatedTags.whitelist.length,
        blacklist: updatedTags.blacklist.length
      });

      if (this.stateManager.isExtensionEnabled()) {
        await this.refreshTabsForHostname(cleanHostname);
      }

      return {
        type: 'SAVE_WEBSITE_TAGS_RESPONSE',
        success: true,
        message: 'Website tags saved successfully',
        website: cleanHostname
      };

      } catch (error) {
        this.logger.error('Failed to save website tags', error);
        return {
          type: 'SAVE_WEBSITE_TAGS_RESPONSE',
          success: false,
          error: error.message
        };
      }
  }

  async handleAccumulateWebsiteTags(message, sender) {
    this.logger.debug('Accumulate website tags requested', {
      whitelist: message.whitelist,
      blacklist: message.blacklist
    });

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.url) {
        throw new Error('No active tab found');
      }

      const hostname = new URL(tab.url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');
      
      const updatedTags = {
        whitelist: Array.isArray(message.whitelist) ? message.whitelist : [],
        blacklist: Array.isArray(message.blacklist) ? message.blacklist : []
      };
      
      // Accumulate changes instead of applying immediately
      this.heartbeatManager.accumulateWebsiteTagChanges(cleanHostname, updatedTags);
      
      this.logger.info('Website tags accumulated for later application', {
        website: cleanHostname,
        whitelist: updatedTags.whitelist.length,
        blacklist: updatedTags.blacklist.length
      });

      return {
        type: 'ACCUMULATE_WEBSITE_TAGS_RESPONSE',
        success: true,
        message: 'Website tags accumulated successfully',
        website: cleanHostname
      };

    } catch (error) {
      this.logger.error('Failed to accumulate website tags', error);
      return {
        type: 'ACCUMULATE_WEBSITE_TAGS_RESPONSE',
        success: false,
        error: error.message
      };
    }
  }

  async handleHeartbeatPing(message, sender) {
    // Simple heartbeat response - popup is alive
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

    // Start heartbeat monitoring for this popup session
    this.heartbeatManager.startHeartbeatMonitoring(message.tabId);

    return {
      type: 'POPUP_OPENED_RESPONSE',
      success: true,
      message: 'Heartbeat monitoring started'
    };
  }

  async handleCustomizationToggled(message, sender) {
    this.logger.debug('Customization toggle notification received', {
      enabled: message.enabled,
      timestamp: message.timestamp,
      tabId: sender.tab?.id,
      url: sender.tab?.url
    });

    console.log('🎛️ [BACKGROUND] Customization toggled:', {
      enabled: message.enabled,
      timestamp: new Date(message.timestamp).toISOString(),
      tab: sender.tab?.id
    });

    try {
      // Store the customization state in StateManager
      await this.stateManager.setCustomizationEnabled(message.enabled);
      
      console.log('✅ [BACKGROUND] Customization state saved successfully:', message.enabled);

      return {
        type: 'CUSTOMIZATION_TOGGLED_RESPONSE',
        success: true,
        message: 'Customization toggle acknowledged and saved',
        enabled: message.enabled
      };
    } catch (error) {
      this.logger.error('Failed to save customization state', error);
      
      return {
        type: 'CUSTOMIZATION_TOGGLED_RESPONSE',
        success: false,
        message: 'Failed to save customization state',
        error: error.message,
        enabled: message.enabled
      };
    }
  }

  async handleGetTagsForWebsite(message, sender) {
    console.log('🔍 [BACKGROUND] handleGetTagsForWebsite called');
    console.log('🔍 [BACKGROUND] Message received:', JSON.stringify(message, null, 2));
    console.log('🔍 [BACKGROUND] Sender info:', {
      tab: sender.tab ? {
        id: sender.tab.id,
        url: sender.tab.url,
        title: sender.tab.title
      } : 'No tab info',
      frameId: sender.frameId,
      origin: sender.origin
    });

    this.logger.debug('Get tags for website requested', {
      url: message.url
    });

    if (!message.url) {
      console.error('❌ [BACKGROUND] URL is required but not provided');
      throw new Error('URL is required');
    }

    try {
      console.log('🔍 [BACKGROUND] Processing URL:', message.url);
      
      // Extract hostname from URL
      const hostname = new URL(message.url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');
      
      console.log('🔍 [BACKGROUND] Extracted hostname:', hostname);
      console.log('🔍 [BACKGROUND] Clean hostname:', cleanHostname);
      
      // Get tags for this website
      console.log('🔍 [BACKGROUND] Calling stateManager.getWebsiteTags for:', cleanHostname);
      const websiteTags = this.stateManager.getWebsiteTags(cleanHostname);
      
      console.log('🔍 [BACKGROUND] Raw websiteTags from stateManager:', JSON.stringify(websiteTags, null, 2));
      
      this.logger.info('Website tags retrieved', {
        website: cleanHostname,
        whitelist: websiteTags.whitelist.length,
        blacklist: websiteTags.blacklist.length
      });

      const response = {
        type: 'GET_TAGS_FOR_WEBSITE',
        whitelist: websiteTags.whitelist,
        blacklist: websiteTags.blacklist,
      };

      console.log('✅ [BACKGROUND] Returning response:', JSON.stringify(response, null, 2));
      
      // Return data that will be sent back to popup.js in the specified format
      return response;
    } catch (error) {
      console.error('❌ [BACKGROUND] Error in handleGetTagsForWebsite:', error);
      console.error('❌ [BACKGROUND] Error stack:', error.stack);
      
      this.logger.error('Failed to get tags for website', error);
      
      const errorResponse = {
        type: 'GET_TAGS_FOR_WEBSITE',
        error: error.message,
        whitelist: [],
        blacklist: []
      };

      console.log('❌ [BACKGROUND] Returning error response:', JSON.stringify(errorResponse, null, 2));
      
      return errorResponse;
    }
    }

  /**
   * Refresh all tabs with the specified hostname by disabling and re-enabling them
   */
  async refreshTabsForHostname(hostname) {
    console.log('🔍 [BACKGROUND] refreshTabsForHostname called for:', hostname);
    
    try {
      // Get all tabs
      const allTabs = await this.tabManager.getAllTabs();
      console.log('🔍 [BACKGROUND] Total tabs found:', allTabs.length);
      
      // Filter tabs that match the hostname
      const matchingTabs = allTabs.filter(tab => {
        if (!tab.url) return false;
        
        try {
          const tabHostname = new URL(tab.url).hostname.toLowerCase();
          const cleanTabHostname = tabHostname.replace(/^www\./, '');
          const matches = cleanTabHostname === hostname;
          
          if (matches) {
            console.log('🔍 [BACKGROUND] Found matching tab:', {
              id: tab.id,
              url: tab.url,
              hostname: cleanTabHostname
            });
          }
          
          return matches;
        } catch (error) {
          console.warn('🔍 [BACKGROUND] Failed to parse tab URL:', tab.url, error);
          return false;
        }
      });
      
      console.log('🔍 [BACKGROUND] Matching tabs for hostname', hostname, ':', matchingTabs.length);
      
      if (matchingTabs.length === 0) {
        console.log('🔍 [BACKGROUND] No matching tabs found for hostname:', hostname);
        return;
      }
      
      // Step 1: Send DISABLE message to all matching tabs
      console.log('🔍 [BACKGROUND] Step 1: Sending DISABLE message to', matchingTabs.length, 'tabs');
      
      const disablePromises = matchingTabs.map(async (tab) => {
        try {
          console.log('🔍 [BACKGROUND] Sending DISABLE to tab:', tab.id);
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.DISABLE
          });
          console.log('✅ [BACKGROUND] DISABLE sent to tab:', tab.id);
        } catch (error) {
          console.warn('❌ [BACKGROUND] Failed to send DISABLE to tab:', tab.id, error);
        }
      });
      
      await Promise.all(disablePromises);
      console.log('✅ [BACKGROUND] All DISABLE messages sent');
      
      // Small delay to ensure disable messages are processed
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Step 2: Send ENABLE message to all matching tabs
      console.log('🔍 [BACKGROUND] Step 2: Sending ENABLE message to', matchingTabs.length, 'tabs');
      
      const enablePromises = matchingTabs.map(async (tab) => {
        try {
          console.log('🔍 [BACKGROUND] Sending ENABLE to tab:', tab.id);
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.ENABLE
          });
          console.log('✅ [BACKGROUND] ENABLE sent to tab:', tab.id);
        } catch (error) {
          console.warn('❌ [BACKGROUND] Failed to send ENABLE to tab:', tab.id, error);
        }
      });
      
      await Promise.all(enablePromises);
      console.log('✅ [BACKGROUND] All ENABLE messages sent');
      
      this.logger.info('Tabs refreshed for hostname', {
        hostname,
        tabCount: matchingTabs.length,
        tabIds: matchingTabs.map(tab => tab.id)
      });
      
    } catch (error) {
      console.error('❌ [BACKGROUND] Error in refreshTabsForHostname:', error);
      this.logger.error('Failed to refresh tabs for hostname', {
        hostname,
        error: error.message
      });
    }
  }

  
  // Content Handler Methods
  async handleContentBlocked(message, sender) {
    this.logger.debug('Content blocked', {
      count: message.blockedCount,
      url: message.currentUrl
    });

    if (!message.blockedCount || !message.currentUrl) {
      throw new Error('Missing required data for stats update');
    }

    // Update statistics
    await this.statsManager.updateStats(message.blockedCount, message.currentUrl);

    return {
      message: 'Stats updated successfully'
    };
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
      message: `Extension ${message.enabled ? 'enabled' : 'disabled'}`,
      enabled: message.enabled
    };
  }

  // Analysis Handler Methods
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

      // Get website tags for this URL
      const hostname = new URL(url).hostname.toLowerCase();
      const cleanHostname = hostname.replace(/^www\./, '');
      
      // Check if customization is enabled
      const isCustomizationEnabled = this.stateManager.isCustomizationEnabled();
      console.log('🎛️ [BACKGROUND] Customization enabled:', isCustomizationEnabled);
      
      // Get default tags for this website
      const defaultTags = DEFAULT_TAGS[cleanHostname] || {
        defaultWhitelist: [],
        defaultBlacklist: []
      };

      let whitelistToSend = [];
      let blacklistToSend = [];

      // Use custom tags if customization is enabled, otherwise use default tags
      if (isCustomizationEnabled) {
        const websiteTags = this.stateManager.getWebsiteTags(cleanHostname);
        console.log('🏷️ [BACKGROUND] Customization enabled - using only custom tags for', cleanHostname, ':', JSON.stringify(websiteTags, null, 2));
        
        // Use only custom tags when customization is enabled
        whitelistToSend = [...(websiteTags.whitelist || [])];
        blacklistToSend = [...(websiteTags.blacklist || [])];
      } else {
        console.log('🚫 [BACKGROUND] Customization disabled - using only default tags');
        // Use only default tags when customization is disabled
        whitelistToSend = [...(defaultTags.defaultWhitelist || [])];
        blacklistToSend = [...(defaultTags.defaultBlacklist || [])];
      }
      console.log('🏷️ [BACKGROUND] Default tags for', cleanHostname, ':', JSON.stringify(defaultTags, null, 2));
      console.log('🚀 [BACKGROUND] Final tags to send to API:', {
        whitelist: whitelistToSend,
        blacklist: blacklistToSend,
        whitelistCount: whitelistToSend.length,
        blacklistCount: blacklistToSend.length,
        customizationEnabled: isCustomizationEnabled,
        defaultWhitelistCount: (defaultTags.defaultWhitelist || []).length,
        defaultBlacklistCount: (defaultTags.defaultBlacklist || []).length
      });

      this.logger.info('Sending tags to API', {
        tabId,
        hostname: cleanHostname,
        whitelistCount: whitelistToSend.length,
        blacklistCount: blacklistToSend.length
      });

      // Call API to analyze grid structure with tags
      const result = await this.api.fetchDistractingChunks(gridStructure, url, whitelistToSend, blacklistToSend);
      
      if (result.success && result.data && Array.isArray(result.data)) {
        this.logger.info('Grid analysis complete', {
          tabId,
          instructionCount: result.data.length
        });
        // Send results back to the tab
        await this.tabManager.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
          gridInstructions: result.data
        });

        // Emit analysis complete event
        this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
          tabId,
          url,
          instructionCount: result.data.length,
          success: true
        });
      } else {
        this.logger.warn('Grid analysis returned no results', {
          tabId,
          success: result.success,
          error: result.error
        });

        // Emit analysis complete event with failure
        this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
          tabId,
          url,
          success: false,
          error: result.error || 'No results'
        });
      }
    } catch (error) {
      this.logger.error('Grid analysis failed', {
        tabId,
        error: error.message
      });

      // Emit analysis complete event with error
      this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
        tabId,
        url,
        success: false,
        error: error.message
      });
    }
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