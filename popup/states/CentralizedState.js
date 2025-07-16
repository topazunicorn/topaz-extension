import { LIST_TYPES, POPUP_EVENTS, MESSAGE_TYPES } from '../../shared/constants.js';

/**
 * CentralizedState - Unified state management for the entire popup
 * Combines PopupState, ProfileState, and UIState into one centralized system
 */
export class CentralizedState {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.state = {
      isExtensionEnabled: true,
      currentView: 'main',
      isEditMode: false,
      activeTab: 'whitelist', // 'whitelist' | 'blacklist'
      isPowerUserMode: false,
      
      profileConfigs: {}, // { profileName: profileConfig }
      
      editingProfile: null,
      tempProfileChanges: {
        profileName: '',
        colour: '#ff9823',
        whitelistTags: [],
        blacklistTags: [],
        allowedWebsites: [],
        originalData: null
      },
      
      // Dialog state (from UIState)
      activeDialogs: [],
      
      // Loading states (from UIState)
      loadingStates: {
        popup: false,
        profiles: false,
        settings: false,
        save: false
      },
      
      // Error states (from UIState)
      errors: {},
      
      // Temporary UI state (from UIState)
      pendingConfirmations: new Map(),
      
      // Search/filter state (from UIState)
      searchQuery: '',
      filterMode: 'all' // 'all' | 'active' | 'inactive'
    };
    
    console.log('[profile variable debug] CentralizedState constructor - initial profileConfigs:', this.state.profileConfigs);
    console.log('[profile variable debug] CentralizedState constructor - entire initial state:', this.state);
    
    // Setup event listeners
    this.setupEventListeners();
  }
  
  /**
   * Setup event listeners for all state management
   */
  setupEventListeners() {
    // UI State request events
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET, (data) => {
      this.handleStateRequest(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_SET, (data) => {
      this.handleStateUpdate(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_MERGE, (data) => {
      this.handleStateMerge(data);
    });
    
    // Specific state requests (for backward compatibility)
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_CURRENT_VIEW, (data) => {
      this.respondToRequest(data.requestId, this.state.currentView);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_EDIT_MODE, (data) => {
      this.respondToRequest(data.requestId, this.state.isEditMode);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_ACTIVE_TAB, (data) => {
      this.respondToRequest(data.requestId, this.state.activeTab);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_EDITING_PROFILE, (data) => {
      this.respondToRequest(data.requestId, this.state.editingProfile);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_TEMP_PROFILE_CHANGES, (data) => {
      this.respondToRequest(data.requestId, this.deepClone(this.state.tempProfileChanges));
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_POWER_USER_MODE, (data) => {
      this.respondToRequest(data.requestId, this.state.isPowerUserMode);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_STATE_GET_LOADING_STATES, (data) => {
      this.respondToRequest(data.requestId, this.deepClone(this.state.loadingStates));
    });
    
    // Profile management events
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_REQUESTED, (data) => {
      this.handleProfileDataRequest(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_UPDATED, async (data) => {
      console.log('[save debug] ===== EVENT BUS RECEIVED USER_PROFILE_UPDATED =====');
      console.log('[save debug] USER_PROFILE_UPDATED event received with data:', data);
      await this.handleProfileUpdate(data);
      console.log('[save debug] handleProfileUpdate call completed');
    });
    
    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_TOGGLED, async (data) => {
      await this.handleProfileToggle(data);
    });
    
    // Settings events
    this.eventBus.on(POPUP_EVENTS.STATE_UPDATE_SETTINGS, (data) => {
      this.handleSettingsUpdate(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.USER_SETTINGS_UPDATED, (data) => {
      this.handleSettingsUpdate(data.settings);
    });
  }
  
  /**
   * Handle general state requests
   */
  handleStateRequest(data) {
    const { key, requestId } = data;
    console.log('[profile variable debug] CentralizedState.handleStateRequest called with key:', key, 'requestId:', requestId);
    console.log('[profile variable debug] Current state profileConfigs:', this.state.profileConfigs);
    
    if (key) {
      // Request specific key
      console.log('[profile variable debug] Getting nested value for key:', key);
      const value = this.getNestedValue(this.state, key);
      console.log('[profile variable debug] Retrieved value for key:', key, 'value:', value);
      console.log('[profile variable debug] Value type:', typeof value);
      this.respondToRequest(requestId, this.deepClone(value));
    } else {
      // Request entire state
      console.log('[profile variable debug] Returning entire state');
      this.respondToRequest(requestId, this.deepClone(this.state));
    }
  }
  
  /**
   * Handle state updates (shallow merge)
   */
  handleStateUpdate(data) {
    const { updates, requestId } = data;
    this.setState(updates);
    
    if (requestId) {
      this.respondToRequest(requestId, { success: true });
    }
  }
  
  handleStateMerge(data) {
    const { updates, requestId } = data;
    this.mergeState(updates);
    
    if (requestId) {
      this.respondToRequest(requestId, { success: true });
    }
  }
  
  /**
   * Handle profile data requests
   */
  handleProfileDataRequest(data) {
    const { profileName, requestId } = data;
    
    if (profileName && this.state.profileConfigs[profileName]) {
      const profileData = this.deepClone(this.state.profileConfigs[profileName]);
      
      // Emit response with profile data
      this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_RESPONSE, {
        requestId,
        profileName,
        profileData,
        success: true
      });
    } else {
      this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_RESPONSE, {
        requestId,
        profileName,
        success: false,
        error: 'Profile not found'
      });
    }
  }
  
  /**
   * Handle profile updates (save, create, delete)
   */
  async handleProfileUpdate(data) {
    console.log('[save debug] ===== CENTRALIZED STATE RECEIVED SAVE REQUEST =====');
    console.log('[save debug] handleProfileUpdate() called with data:', data);
    
    const { action, profileData, requestId } = data;
    
    console.log('[save debug] Extracted parameters:');
    console.log('[save debug] - action:', action);
    console.log('[save debug] - profileData:', profileData);
    console.log('[save debug] - requestId:', requestId);
    
    try {
      let result;
      
      console.log('[save debug] Processing action:', action);
      
      switch (action) {
        case 'saveProfile':
          console.log('[save debug] Calling saveProfileData...');
          result = await this.saveProfileData(profileData);
          console.log('[save debug] saveProfileData result:', result);
          break;
        case 'createProfile':
          console.log('[save debug] Calling createNewProfile...');
          result = await this.createNewProfile(profileData);
          console.log('[save debug] createNewProfile result:', result);
          break;
        case 'deleteProfile':
          console.log('[save debug] Calling deleteProfile...');
          result = await this.deleteProfile(profileData.profileName);
          console.log('[save debug] deleteProfile result:', result);
          break;
        default:
          console.log('[save debug] Unknown action, returning error');
          result = { success: false, error: `Unknown action: ${action}` };
      }
      
      const resultEvent = {
        requestId,
        action,
        success: result.success,
        error: result.error,
        profileName: profileData?.profileName,
        originalProfileName: profileData?.originalProfileName
      };
      
      console.log('[save debug] Emitting DATA_PROFILE_SAVE_RESULT with:', resultEvent);
      
      // Emit result
      this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, resultEvent);
      
      console.log('[save debug] DATA_PROFILE_SAVE_RESULT emitted successfully');
      
    } catch (error) {
      console.log('[save debug] Error in handleProfileUpdate:', error);
      
      const errorEvent = {
        requestId,
        action,
        success: false,
        error: error.message
      };
      
      console.log('[save debug] Emitting error DATA_PROFILE_SAVE_RESULT with:', errorEvent);
      
      this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, errorEvent);
      
      console.log('[save debug] Error DATA_PROFILE_SAVE_RESULT emitted');
    }
    
    console.log('[save debug] ===== CENTRALIZED STATE SAVE HANDLING COMPLETE =====');
  }
  /**
   * Handle profile toggle
   */
  async handleProfileToggle(data) {
    const { profileName, enabled } = data;
    
    if (this.state.profileConfigs[profileName]) {
      // Use setState to properly update the profile's enabled state
      const updatedProfile = { ...this.state.profileConfigs[profileName], isEnabled: enabled };
      
      this.setState({
        profileConfigs: {
          ...this.state.profileConfigs,
          [profileName]: updatedProfile
        }
      });
    }
  }
  
  /**
   * Handle settings updates
   */
  handleSettingsUpdate(data) {
    const oldState = this.deepClone(this.state);
    
    console.log('🔄 [CENTRALIZED_STATE] Handling settings update:', data);
    
    // Handle power user mode update
    if (data.hasOwnProperty('isPowerUserMode')) {
      this.state.isPowerUserMode = data.isPowerUserMode;
      console.log('✅ [CENTRALIZED_STATE] Updated isPowerUserMode to:', data.isPowerUserMode);
    }
    // Handle extension enabled state update
    if (data.hasOwnProperty('extensionEnabled')) {
      this.state.isExtensionEnabled = data.extensionEnabled;
      console.log('✅ [CENTRALIZED_STATE] Updated isExtensionEnabled to:', data.extensionEnabled);
    }
    
    // Handle profile updates if present
    if (data.hasOwnProperty('profiles') && Array.isArray(data.profiles)) {
      console.log('[profile variable debug] handleSettingsUpdate - clearing profileConfigs and updating with:', data.profiles);
      this.state.profileConfigs = {};
      
      data.profiles.forEach(profile => {
        console.log('[profile variable debug] handleSettingsUpdate - adding profile:', profile.profileName, profile);
        this.state.profileConfigs[profile.profileName] = profile;
      });
      console.log('[profile variable debug] handleSettingsUpdate - final profileConfigs:', this.state.profileConfigs);
      console.log('✅ [CENTRALIZED_STATE] Updated profiles from settings:', data.profiles.length);
    }
    
    this.emitStateChange(oldState);
    console.log('✅ [CENTRALIZED_STATE] Settings update completed, state change emitted');
  }
  
  /**
   * Save profile data
   */
  async saveProfileData(profileData) {
    console.log('[save debug] ===== SAVE PROFILE DATA METHOD =====');
    console.log('[save debug] saveProfileData() called with:', profileData);
    
    try {
      const { profileName, originalProfileName } = profileData;
      
      console.log('[save debug] Extracted names:');
      console.log('[save debug] - profileName:', profileName);
      console.log('[save debug] - originalProfileName:', originalProfileName);
      
      // Validate profile data
      console.log('[save debug] Validating profile data...');
      const validationResult = this.validateProfileData(profileData);
      console.log('[save debug] Validation result:', validationResult);
      
      if (!validationResult.success) {
        console.log('[save debug] Validation failed, returning early');
        return validationResult;
      } 
      
      // Create updated profile object
      console.log('[save debug] Creating updated profile object...');
      const updatedProfile = {
        profileName: profileName.trim(),
        isEnabled: profileData.isEnabled !== undefined ? Boolean(profileData.isEnabled) : true,
        whitelistTags: Array.isArray(profileData.whitelist) ? profileData.whitelist : [],
        blacklistTags: Array.isArray(profileData.blacklist) ? profileData.blacklist : [],
        allowedWebsites: Array.isArray(profileData.allowedWebsites) ? profileData.allowedWebsites : ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
        colour: profileData.colour || "#ff9823"
      };
      
      console.log('[save debug] Updated profile object:', updatedProfile);
      
      // Handle profile name changes
      if (originalProfileName && originalProfileName !== profileName) {
        console.log('[save debug] Profile name changed, removing old profile:', originalProfileName);
        delete this.state.profileConfigs[originalProfileName];
      }
      
      console.log('[save debug] Current profileConfigs before update:', this.state.profileConfigs);
      
      // Update the profile in configs
      this.state.profileConfigs[profileName] = updatedProfile;
      
      console.log('[save debug] Updated profileConfigs:', this.state.profileConfigs);
      
      // Emit state changes
      console.log('[save debug] Emitting state change...');
      console.log('[ui update debug] SAVE PROCESS: About to emit state change from saveProfileData');

      // Send to background
      console.log('[save debug] Sending profile data to background...');
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        data: {
          profileConfigs: this.state.profileConfigs
        }
      });
      
      console.log('[save debug] Background message sent successfully');
      console.log('[save debug] saveProfileData returning success');
      
      return { success: true };
      
    } catch (error) {
      console.error('[save debug] ❌ Error in saveProfileData:', error);
      console.error('❌ [CENTRALIZED_STATE] Error saving profile:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Create new profile
   */
  async createNewProfile(profileData) {
    console.log('[save debug] ===== CREATE NEW PROFILE METHOD =====');
    console.log('[save debug] createNewProfile() called with:', profileData);
    
    try {
      console.log('[save debug] Validating profile data...');
      const validationResult = this.validateProfileData(profileData, true);
      console.log('[save debug] Validation result:', validationResult);
      
      if (!validationResult.success) {
        console.log('[save debug] Validation failed, returning early');
        return validationResult;
      }
      
      const { profileName } = profileData;
      
      console.log('[save debug] Creating new profile with name:', profileName);
      
      const newProfile = {
        profileName: profileName.trim(),
        isEnabled: Boolean(profileData.isEnabled),
        whitelistTags: Array.isArray(profileData.whitelist) ? profileData.whitelist : [],
        blacklistTags: Array.isArray(profileData.blacklist) ? profileData.blacklist : [],
        allowedWebsites: Array.isArray(profileData.allowedWebsites) ? profileData.allowedWebsites : ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
        colour: profileData.colour || "#ff9823"
      };
      
      console.log('[save debug] New profile object:', newProfile);
      console.log('[save debug] Current profileConfigs before add:', this.state.profileConfigs);
      
      // Add to state
      this.state.profileConfigs[profileName] = newProfile;
      
      console.log('[save debug] Updated profileConfigs:', this.state.profileConfigs);
      
      // Emit state changes
      console.log('[save debug] Emitting state changes...');
      this.emitStateChange();
      this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, {
        profiles: this.state.profileConfigs
      });
      
      // Send to background
      console.log('[save debug] Sending new profile to background...');
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        data: {
          profileConfigs: this.state.profileConfigs
        }
      });
      
      console.log('[save debug] Background message sent successfully');
      console.log('[save debug] createNewProfile returning success');
      
      return { success: true };
      
    } catch (error) {
      console.error('[save debug] ❌ Error in createNewProfile:', error);
      console.error('❌ [CENTRALIZED_STATE] Error creating profile:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Delete profile
   */
  async deleteProfile(profileName) {
    try {
      if (!profileName || !this.state.profileConfigs[profileName]) {
        return { success: false, error: 'Profile not found' };
      }
      
      // Prevent deletion of last profile
      console.log('🔍 [CENTRALIZED_STATE] profileConfigs before Object.keys length:', this.state.profileConfigs);
      const profileCount = Object.keys(this.state.profileConfigs).length;
      if (profileCount <= 1) {
        return { success: false, error: 'Cannot delete the last profile' };
      }
      
      // Remove profile
      delete this.state.profileConfigs[profileName];
      
      // Emit state changes
      this.emitStateChange();
      this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, {
        profiles: this.state.profileConfigs
      });
      
      // Send to background
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        data: {
          profileConfigs: this.state.profileConfigs
        }
      });
      
      return { success: true };
      
    } catch (error) {
      console.error('❌ [CENTRALIZED_STATE] Error deleting profile:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Validate profile data
   */
  validateProfileData(profileData, isNew = false) {
    const errors = [];
    
    if (!profileData.profileName || !profileData.profileName.trim()) {
      errors.push('Profile name is required');
    }
    
    if (isNew && this.state.profileConfigs[profileData.profileName]) {
      errors.push('Profile name already exists');
    }
    
          console.log('🔍 [CENTRALIZED_STATE] profileName before length check:', profileData.profileName);
      if (profileData.profileName && profileData.profileName.length > 50) {
      errors.push('Profile name must be 50 characters or less');
    }
    
          console.log('🔍 [CENTRALIZED_STATE] errors array before length check:', errors);
      return {
        success: errors.length === 0,
        errors
    };
  }
  
  /**
   * Set profile configurations from background
   */
  setProfileConfigs(profiles) {
    console.log('[profile variable debug] setProfileConfigs called with:', profiles);
    console.log('🔄 [CENTRALIZED_STATE] Setting profile configs:', profiles);
    
    this.state.profileConfigs = {};
    
    if (Array.isArray(profiles)) {
      profiles.forEach(profile => {
        console.log('[profile variable debug] setProfileConfigs - adding profile:', profile.profileName, profile);
        this.state.profileConfigs[profile.profileName] = profile;
      });
    }
    
    console.log('[profile variable debug] setProfileConfigs - final profileConfigs:', this.state.profileConfigs);
    
    this.emitStateChange();
    this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, {
      profiles: this.state.profileConfigs
    });
  }

  /**
   * Load and set user settings from background (replaces individual loading methods)
   */
  async loadUserSettings() {
    try {
      console.log('🔄 [CENTRALIZED_STATE] Loading user settings from background...');
      
      // Request user settings via MessageManager
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
        type: MESSAGE_TYPES.GET_USER_SETTINGS,
        requestId: `userSettings_${Date.now()}`
      });
      
      // Listen for the response
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timeout loading user settings'));
        }, 10000); // 10 second timeout
        
        const responseHandler = (data) => {
          if (data.originalMessage?.type === MESSAGE_TYPES.GET_USER_SETTINGS) {
            clearTimeout(timeout);
            this.eventBus.off(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
            
            if (data.success && data.response?.success) {
              const settings = data.response.settings;
              console.log('✅ [CENTRALIZED_STATE] User settings loaded:', settings);
              
              // Apply settings to centralized state
              const oldState = this.deepClone(this.state);
              
              if (settings.extensionEnabled !== undefined) {
                this.state.isExtensionEnabled = settings.extensionEnabled;
              }
              
              if (settings.isPowerUserMode !== undefined) {
                this.state.isPowerUserMode = settings.isPowerUserMode;
              }
              
              if (settings.profiles && Array.isArray(settings.profiles)) {
                console.log('[profile variable debug] loadUserSettings - clearing profileConfigs and updating with:', settings.profiles);
                this.state.profileConfigs = {};
                
                settings.profiles.forEach(profile => {
                  console.log('[profile variable debug] loadUserSettings - adding profile:', profile.profileName, profile);
                  this.state.profileConfigs[profile.profileName] = profile;
                });
                console.log('[profile variable debug] loadUserSettings - final profileConfigs:', this.state.profileConfigs);
              }
              
              // Emit state changes
              this.emitStateChange(oldState);
              
              resolve({ success: true, settings });
            } else {
              console.warn('❌ [CENTRALIZED_STATE] Failed to load user settings');
              reject(new Error(data.error || 'Failed to load user settings'));
            }
          }
        };
        
        this.eventBus.on(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
      });
      
    } catch (error) {
      console.error('❌ [CENTRALIZED_STATE] Error loading user settings:', error);
      throw error;
    }
  }
  
  /**
   * Extension state management
   */
  setExtensionEnabled(enabled) {
    const oldState = this.deepClone(this.state);
    this.state.isExtensionEnabled = enabled;
    this.emitStateChange(oldState);
    this.eventBus.emit(POPUP_EVENTS.STATE_EXTENSION_ENABLED_CHANGED, { enabled });
  }
  
  /**
   * Active tab management
   */
  setActiveTab(tab) {
    const oldState = this.deepClone(this.state);
    this.state.activeTab = tab;
    this.emitStateChange(oldState);
  }
  
  /**
   * Direct state access methods (from UIState)
   */
  getState(path = null) {
    if (!path) return this.deepClone(this.state);
    
    const keys = path.split('.');
    let value = this.state;
    
    for (const key of keys) {
      value = value[key];
      if (value === undefined) return undefined;
    }
    
    return this.deepClone(value);
  }
  
  /**
   * Update state directly
   */
  setState(updates, options = {}) {
    const { silent = false } = options;
    
    console.log('[edit trace] CentralizedState.setState called with updates:', updates);
    console.log('[edit trace] Current state before update:', { 
      currentView: this.state.currentView, 
      isEditMode: this.state.isEditMode 
    });
    
    const oldState = this.deepClone(this.state);
    this.state = this.deepMerge(this.state, updates);
    
    console.log('[edit trace] State updated, new state:', { 
      currentView: this.state.currentView, 
      isEditMode: this.state.isEditMode 
    });
    
    if (!silent) {
      console.log('[edit trace] About to emit state change');
      this.emitStateChange(oldState);
      console.log('[edit trace] State change emitted');
    }
  }
  

  mergeState(updates, options = {}) {
    this.setState(updates, options);
  }
  
  /**
   * Update nested state property
   */
  setNestedState(path, value, options = {}) {
    const keys = path.split('.');
    const updates = {};
    
    let current = updates;
          console.log('🔍 [CENTRALIZED_STATE] keys before length access in setNestedState:', keys);
      for (let i = 0; i < keys.length - 1; i++) {
      current[keys[i]] = {};
      current = current[keys[i]];
    }
          console.log('🔍 [CENTRALIZED_STATE] keys before final length access in setNestedState:', keys);
      current[keys[keys.length - 1]] = value;
    
    this.setState(updates, options);
  }
  
  /**
   * Navigate to a different view
   */
  navigateToView(viewName, params = {}) {
    console.log(`🧭 [CENTRALIZED_STATE] Navigating to view: ${viewName}`, params);
    console.log('[edit trace] CentralizedState.navigateToView called with viewName:', viewName, 'params:', params);
    
    switch (viewName) {
      case 'main':
        console.log('[main debugging] Handling main view navigation');
        console.log('[main debugging] Current edit mode state:', this.getState('isEditMode'));
        // Exit edit mode if currently in edit mode
        if (this.getState('isEditMode')) {
          console.log('[main debugging] Exiting edit mode before showing main');
          this.exitEditMode();
        } else {
          // Just set the view if not in edit mode
          console.log('[main debugging] Setting currentView to main directly');
          this.setState({ currentView: 'main' });
        }
        console.log('[main debugging] Main view navigation completed, current state:', this.state.currentView);
        break;
      case 'edit':
        console.log('[edit trace] Handling edit view navigation case');
        if (params.profileName !== undefined) {
          console.log('[edit trace] profileName provided, calling enterEditMode with:', params.profileName, params.profileData);
          this.enterEditMode(params.profileName, params.profileData);
        } else {
          console.log('[edit trace] No profileName provided, calling enterEditMode with no params');
          this.enterEditMode();
        }
        console.log('[edit trace] enterEditMode call completed');
        break;
      default:
        console.warn(`🧭 [CENTRALIZED_STATE] Unknown view: ${viewName}`);
        // Set the view anyway in case it's a valid view we don't handle specially
        this.setState({ currentView: viewName });
        break;
    }
    console.log('[edit trace] CentralizedState.navigateToView completed');
  }

  /**
   * State transition helpers
   */
  enterEditMode(profileName = null, profileData = null) {
    console.log('[edit trace] CentralizedState.enterEditMode called with profileName:', profileName, 'profileData:', profileData);
    console.log('[edit debug] enterEditMode - profileData details:');
    console.log('[edit debug] - profileData?.profileName:', profileData?.profileName);
    console.log('[edit debug] - profileData?.colour:', profileData?.colour);
    console.log('[edit debug] - profileData?.whitelistTags:', profileData?.whitelistTags);
    console.log('[edit debug] - profileData?.blacklistTags:', profileData?.blacklistTags);
    console.log('[edit debug] - profileData?.allowedWebsites:', profileData?.allowedWebsites);
    const colorToUse = profileData?.colour || '#ff9823';
    const tempProfileChanges = {
      profileName: profileData?.profileName || profileName || '',
      colour: colorToUse,
      whitelist: [...(profileData?.whitelistTags || [])],
      blacklist: [...(profileData?.blacklistTags || [])],
      allowedWebsites: [...(profileData?.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'])],
      originalData: profileData ? this.deepClone(profileData) : null
    };
    
    console.log('[edit debug] tempProfileChanges being set:', tempProfileChanges);
    console.log('[edit trace] About to call setState with edit view data');
    
    this.setState({
      currentView: 'edit',
      isEditMode: true,
      editingProfile: profileName,
      tempProfileChanges: tempProfileChanges
    });
    
    console.log('[edit trace] setState completed, current state.currentView:', this.state.currentView);
    console.log('[edit trace] setState completed, current state.isEditMode:', this.state.isEditMode);
    console.log('[edit debug] setState completed, current state.tempProfileChanges:', this.state.tempProfileChanges);
  }
  
  exitEditMode() {
    this.setState({
      currentView: 'main',
      isEditMode: false,
      editingProfile: null,
      tempProfileChanges: {
        profileName: '',
        colour: '#ff9823',
        whitelist: [],
        blacklist: [],
        allowedWebsites: [],
        originalData: null
      }
    });
  }
  
  /**
   * Dialog management
   */
  pushDialog(dialogConfig) {
    const dialogId = `dialog_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const dialog = { id: dialogId, ...dialogConfig };
    
    this.setState({
      activeDialogs: [...this.state.activeDialogs, dialog]
    });
    
    return dialogId;
  }
  
  popDialog(dialogId) {
    this.setState({
      activeDialogs: this.state.activeDialogs.filter(d => d.id !== dialogId)
    });
  }
  
  /**
   * Loading state management
   */
  setLoading(key, isLoading) {
    this.setNestedState(`loadingStates.${key}`, isLoading);
  }
  
  /**
   * Error state management
   */
  setError(key, error) {
    const errors = { ...this.state.errors };
    if (error) {
      errors[key] = error;
    } else {
      delete errors[key];
    }
    this.setState({ errors });
  }
  
  /**
   * Respond to state requests
   */
  respondToRequest(requestId, data) {
    console.log('[profile variable debug] CentralizedState.respondToRequest called with requestId:', requestId, 'data:', data);
    if (!requestId) {
      console.log('[profile variable debug] No requestId provided, returning early');
      return;
    }
    
    console.log('[profile variable debug] Emitting UI_STATE_RESPONSE event');
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_RESPONSE, {
      requestId,
      data
    });
  }

  emitStateChange(oldState = null) {
    console.log('[ui update debug] ===== STATE CHANGE EMISSION =====');
    console.log('[ui update debug] emitStateChange called #' + (this.emitCount || 0));
    this.emitCount = (this.emitCount || 0) + 1;
    
    const safeOldState = oldState || {};
    const safeNewState = this.state;
    
    console.log('[ui update debug] State emission details:');
    console.log('[ui update debug] - oldState:', safeOldState);
    console.log('[ui update debug] - newState:', safeNewState);
    console.log('[ui update debug] - currentView changed:', safeOldState?.currentView !== safeNewState.currentView);
    console.log('[ui update debug] - tempProfileChanges changed:', safeOldState?.tempProfileChanges !== safeNewState.tempProfileChanges);
    
    // Get stack trace to see what triggered this emission
    console.log('[ui update debug] Stack trace for state emission:');
    console.trace('[ui update debug] State change triggered from:');

    console.log('[edit trace] emitStateChange called with oldState view:', safeOldState.currentView, 'newState view:', safeNewState.currentView);
    console.log('[edit trace] About to emit UI_STATE_CHANGED event');
    try {
      this.eventBus.emit(POPUP_EVENTS.UI_STATE_CHANGED, {
        oldState: this.deepClone(safeOldState),
        newState: this.deepClone(safeNewState),
        timestamp: Date.now()
      });
      console.log('[main debugging] UI_STATE_CHANGED event emitted successfully');
      console.log('[edit trace] UI_STATE_CHANGED event emitted successfully');
    } catch (error) {
      console.error('[CENTRALIZED_STATE] Error emitting state change:', error);
      console.error('[edit trace] Error emitting UI_STATE_CHANGED:', error);
    }
  }
  
  deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj);
    if (obj instanceof Array) return obj.map(item => this.deepClone(item));
    if (obj instanceof Map) return new Map(Array.from(obj, ([key, val]) => [key, this.deepClone(val)]));
    if (obj instanceof Set) return new Set(Array.from(obj, item => this.deepClone(item)));
    if (typeof obj === 'object') {
      const cloned = {};
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          cloned[key] = this.deepClone(obj[key]);
        }
      }
      return cloned;
    }
    return obj;
  }
  
  deepMerge(target, source) {
    const result = this.deepClone(target);
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }
  
  getNestedValue(obj, path) {
    console.log('[profile variable debug] getNestedValue called with path:', path);
    console.log('[profile variable debug] Starting object:', obj);
    const keys = path.split('.');
    console.log('[profile variable debug] Path keys:', keys);
    let value = obj;
    
    for (const key of keys) {
      console.log('[profile variable debug] Accessing key:', key, 'current value:', value);
      value = value[key];
      console.log('[profile variable debug] After accessing key:', key, 'new value:', value);
      if (value === undefined) {
        console.log('[profile variable debug] Value is undefined, returning undefined');
        return undefined;
      }
    }
    
    console.log('[profile variable debug] Final value for path:', path, 'value:', value);
    return value;
  }
  

  
  /**
   * Reset state
   */
  reset() {
    const oldState = this.deepClone(this.state);
    
    // Reset to initial state
    this.state = {
      isExtensionEnabled: true,
      currentView: 'main',
      isEditMode: false,
      activeTab: 'whitelist',
      isPowerUserMode: false,
      profileConfigs: {},
      editingProfile: null,
      tempProfileChanges: {
        profileName: '',
        colour: '#ff9823',
        whitelistTags: [],
        blacklistTags: [],
        allowedWebsites: [],
        originalData: null
      },
      activeDialogs: [],
      loadingStates: {
        popup: false,
        profiles: false,
        settings: false,
        save: false
      },
      errors: {},
      pendingConfirmations: new Map(),
      searchQuery: '',
      filterMode: 'all'
    };
    
    this.emitStateChange(oldState);
  }
} 