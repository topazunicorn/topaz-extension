import EventBus from './EventBus.js';
import { POPUP_EVENTS, MESSAGE_TYPES, TIMINGS, LIST_TYPES } from './constants.js';
import { PopupState } from '../states/PopupState.js';
import { UIManager } from '../managers/UIManager.js';
import { MessageManager } from '../managers/MessageManager.js';
import { HeartbeatResponder } from '../managers/HeartbeatResponder.js';
import { ProfileState } from '../states/ProfileState.js';

/**
 * PopupController - Central orchestrator for the popup using event-driven architecture
 * ALL high-level logic and event coordination happens here
 */
class PopupController {
  constructor() {
    this.eventBus = new EventBus();
    this.state = new PopupState(this.eventBus);
    
    // Initialize managers and states (they are encapsulated and only emit events)
    this.messageManager = new MessageManager(this.eventBus);
    this.uiManager = new UIManager(this.eventBus);
    this.heartbeatResponder = new HeartbeatResponder(this.eventBus);
    this.profileState = new ProfileState(this.eventBus);
    
    // Set up event listeners
    this.setupEventListeners();
  }

  setupEventListeners() {
    this.eventBus.on(POPUP_EVENTS.UI_STATIC_INITIALIZED, () => {
      this.initializeStateData();
    });
    
    // User Interaction Events - coordinate user actions
    this.eventBus.on(POPUP_EVENTS.USER_EXTENSION_TOGGLED, async (data) => {
      const result = await this.messageManager.toggleExtension(data.enabled);
      if (result.success) {
        this.state.setExtensionEnabled(result.enabled);
        this.eventBus.emit(POPUP_EVENTS.STATE_EXTENSION_TOGGLED, { 
          enabled: result.enabled 
        });
      } else {
        this.eventBus.emit(POPUP_EVENTS.STATE_ERROR, { 
          error: 'Failed to toggle extension',
          details: result.error 
        });
      }
    });
    
    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_TOGGLED, async (data) => {
      const toggleResult = await this.profileState.handleProfileToggle(data.profileName);
      const result = await this.messageManager.saveProfileToggleToBackground(toggleResult.activeProfiles, toggleResult.profileConfigs);
      if (result.success) {
        this.eventBus.emit(POPUP_EVENTS.DATA_PROFILES_UPDATED, {
          action: 'profileToggled',
          profileName: data.profileName,
          activeProfiles: toggleResult.activeProfiles
        });
      } else {
        this.eventBus.emit(POPUP_EVENTS.STATE_ERROR, { 
          error: 'Failed to save profile toggle',
          details: result.error 
        });
      }
    });
    
    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_SELECTED, (data) => {
      this.profileState.selectProfileToEdit(data.profileName);
    });
    
    // Popup Lifecycle Events - coordinate popup lifecycle
    this.eventBus.on(POPUP_EVENTS.POPUP_INITIALIZED, () => {
      this.heartbeatResponder.notifyPopupOpened();
    });
  }

  async initialize() {
    try {
      // Initialize static UI first
      this.eventBus.emit(POPUP_EVENTS.UI_INITIALIZE);
      
      // The rest of initialization will happen in initializeStateData() 
      // after UI_STATIC_INITIALIZED event is received
      
    } catch (error) {
      console.error('❌ [POPUP] Error initializing popup:', error);
      this.eventBus.emit(POPUP_EVENTS.UI_ERROR, { error });
      this.eventBus.emit(POPUP_EVENTS.UI_LOADING_END);
    }
  }
  
  async initializeStateData() {
    try {
      console.log('🚀 [PROFILES] Starting profile loading pipeline...');
      const profileData = await this.messageManager.loadProfilesFromBackground();
      console.log('📦 [PROFILES] Profile data received in PopupController:', profileData);
 
      if (profileData.success) {
        console.log('✅ [PROFILES] Profile data successful, setting in ProfileState...');
        this.profileState.setProfileConfigs(profileData.profiles);
      } else {
        console.error('❌ [PROFILES] Profile data failed:', profileData.error || 'Unknown error');
      }

      this.heartbeatResponder.initialize();
      
      console.log('🔄 [EXTENSION_STATE] Loading extension state...');
      const extensionStateData = await this.messageManager.loadExtensionState();
      console.log('📦 [EXTENSION_STATE] Extension state received:', extensionStateData);
      if (extensionStateData.success) {
        console.log('✅ [EXTENSION_STATE] Setting extension enabled state:', extensionStateData.enabled);
        this.state.setExtensionEnabled(extensionStateData.enabled);
      } else {
        console.error('❌ [EXTENSION_STATE] Failed to load extension state:', extensionStateData.error);
      }

      // Set initial active tab
      this.state.setActiveTab(LIST_TYPES.WHITELIST);
      
      // Load settings from storage
      console.log('🔄 [SETTINGS] Loading user settings...');
      await this.loadUserSettings();

      this.initializeStateAsync();
      
      this.eventBus.emit(POPUP_EVENTS.POPUP_INITIALIZED);
      this.eventBus.emit(POPUP_EVENTS.UI_LOADING_END, { target: 'popup' });
      
    } catch (error) {
      console.error('❌ [POPUP] Error initializing popup state:', error);
      this.eventBus.emit(POPUP_EVENTS.UI_ERROR, { error });
      this.eventBus.emit(POPUP_EVENTS.UI_LOADING_END, { target: 'popup' });
    }
  }
  
  async loadUserSettings() {
    try {
      // Load settings from chrome storage
      const result = await chrome.storage.local.get(['userSettings']);
      const settings = result.userSettings || { isPowerUserMode: false };
      
      console.log('📦 [SETTINGS] Loaded user settings:', settings);
      
      // Update PopupState with loaded settings
      if (settings.hasOwnProperty('isPowerUserMode')) {
        this.state.setPowerUserMode(settings.isPowerUserMode);
      }
    } catch (error) {
      console.error('❌ [SETTINGS] Failed to load user settings:', error);
      // Use defaults if loading fails
      this.state.setPowerUserMode(false);
    }
  }

  async initializeStateAsync() {
    try {
      this.eventBus.emit(POPUP_EVENTS.POPUP_READY);
    } catch (error) {
      console.error('Error loading popup state:', error);
      this.eventBus.emit(POPUP_EVENTS.STATE_ERROR, { error });
    }
  }
  
  /**
   * Cleanup when popup is closing
   */
  destroy() {
    this.eventBus.emit(POPUP_EVENTS.POPUP_CLOSING);
    
    // Cleanup managers
    if (this.heartbeatResponder.destroy) {
      this.heartbeatResponder.destroy();
    }
    
    // Clear all event listeners
    this.eventBus.clear();
  }
}

export default PopupController; 