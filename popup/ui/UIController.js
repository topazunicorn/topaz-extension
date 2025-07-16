import { CentralizedState } from '../states/CentralizedState.js';
import { POPUP_EVENTS, MESSAGE_TYPES, LIST_TYPES } from '../../shared/constants.js';
import { MessageManager } from '../managers/MessageManager.js';
import { HeartbeatResponder } from '../managers/HeartbeatResponder.js';

// Import UI Components
import { MainView } from './components/MainView.js';
import { EditView } from './components/EditView.js';
import { SettingsView } from './components/SettingsView.js';
import { ProfileGrid } from './components/ProfileGrid.js';

import { Dialog } from './components/base/Dialog.js';
import { Notification } from './components/base/Notification.js';

/**
 * UIController - Unified controller for all popup functionality
 * Handles both business logic and UI orchestration
 */
export class UIController {
  constructor(eventBus, centralizedState) {
    this.eventBus = eventBus;
    this.centralizedState = centralizedState;
    this.components = new Map();
    this.initialized = false;
    this.messageManager = new MessageManager(this.eventBus);
    this.heartbeatResponder = new HeartbeatResponder(this.eventBus);
    this.setupComponents();
    this.setupEventListeners();
  }

  setupComponents() {
    this.components.set('dialog', new Dialog(this.eventBus));
    this.components.set('notification', new Notification(this.eventBus));
    
    this.components.set('mainView', new MainView(this.eventBus));
    this.components.set('editView', new EditView(this.eventBus));
    this.components.set('settingsView', new SettingsView(this.eventBus));
    
    this.components.set('profileGrid', new ProfileGrid(this.eventBus));
    // this.components.set('statsDisplay', new StatsDisplay(this.eventBus)); // DISABLED for now
  }
  
  /**
   * Set up event listeners for both business logic and UI orchestration
   */
  setupEventListeners() {
    // Business logic events
    this.eventBus.on(POPUP_EVENTS.USER_EXTENSION_TOGGLED, async (data) => {
      const result = await this.messageManager.toggleExtension(data.enabled);
      if (result.success) {
        this.centralizedState.setExtensionEnabled(result.enabled);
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

    // Popup lifecycle events
    this.eventBus.on(POPUP_EVENTS.POPUP_INITIALIZED, () => {
      this.heartbeatResponder.notifyPopupOpened();
    });
    
    // View transitions
    this.eventBus.on(POPUP_EVENTS.UI_NAVIGATE_TO, (data) => {
      console.log('[edit trace] UIController received UI_NAVIGATE_TO event with data:', data);
      console.log('[edit trace] About to call centralizedState.navigateToView with view:', data.view, 'params:', data.params);
      this.centralizedState.navigateToView(data.view, data.params);
      console.log('[edit trace] UIController navigateToView call completed');
    });
    
    // Component requests
    this.eventBus.on(POPUP_EVENTS.UI_SHOW_DIALOG, (data) => {
      this.showDialog(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_SHOW_NOTIFICATION, (data) => {
      this.showNotification(data);
    });
    
    // User actions that need UI handling
    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_EDIT_REQUESTED, (data) => {
      this.handleProfileEditRequest(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, (data) => {
      this.handleProfileSaveResult(data);
    });
  }
  
  /**
   * Initialize the entire popup - both business logic and UI
   */
  async initialize() {
    if (this.initialized) return;
    console.log('🚀 [UI_CONTROLLER] Initializing popup...');
    
    try {
      console.log('🔄 [SETTINGS] Loading user settings from background...');
      const userSettingsResult = await this.centralizedState.loadUserSettings();
      
      if (userSettingsResult.success) {
        console.log('✅ [SETTINGS] User settings loaded successfully');
      } else {
        console.warn('⚠️ [SETTINGS] User settings failed to load, using defaults');
      }

      // Then initialize UI components
      console.log('🔍 [UI_CONTROLLER] components map before iterating:', this.components);
      for (const [name, component] of this.components) {
        console.log(`🔍 [UI_CONTROLLER] initializing component: ${name}`, component);
        if (name === 'settingsView') {
          console.log('[settings pipeline] About to initialize SettingsView component');
        }
        if (component.initialize) {
          await component.initialize();
          if (name === 'settingsView') {
            console.log('[settings pipeline] SettingsView component initialization completed');
          }
        }
      }
      
      // Set initial view
      console.log('[main debugging] About to navigate to main view');
      this.centralizedState.navigateToView('main');
      console.log('[main debugging] Navigation to main view completed');
      
      this.eventBus.emit(POPUP_EVENTS.POPUP_INITIALIZED);
      
    } catch (error) {
      console.error('❌ [UI_CONTROLLER] Error initializing popup:', error);
    }
    
    this.initialized = true;
    console.log('✅ [UI_CONTROLLER] Popup initialized');
  }


  
  /**
   * Show a dialog
   */
  showDialog(config) {
    const dialogId = this.centralizedState.pushDialog(config);
    const dialog = this.components.get('dialog');

    if (dialog) {
      console.log('[settings pipeline] UIController calling dialog.show()');
      dialog.show({
        ...config,
        id: dialogId,
        onClose: () => {
          console.log('[settings pipeline] UIController dialog onClose callback triggered');
          this.centralizedState.popDialog(dialogId);
          if (config.onClose) config.onClose();
        }
      });
      console.log('[settings pipeline] UIController dialog.show() completed');
    } else {
      console.log('[settings pipeline] UIController ERROR: No dialog component found!');
    }
    
    return dialogId;
  }
  
  /**
   * Show a notification
   */
  showNotification(config) {
    const notification = this.components.get('notification');
    if (notification) {
      notification.show(config);
    }
  }
  

  
  /**
   * Handle profile edit request
   */
  handleProfileEditRequest(data) {
    const { profileName } = data;
    // Show loading
    this.centralizedState.setLoading('profileEdit', true);
  }
  
  /**
   * Handle profile save result
   */
  handleProfileSaveResult(data) {
    console.log('[save debug] ===== UI CONTROLLER RECEIVED SAVE RESULT =====');
    console.log('[save debug] handleProfileSaveResult() called with data:', data);
    
    const { success, error, requestId } = data;
    
    console.log('[save debug] Extracted result data:');
    console.log('[save debug] - success:', success);
    console.log('[save debug] - error:', error);
    console.log('[save debug] - requestId:', requestId);
    
    // Hide loading
    console.log('[save debug] Hiding loading state...');
    this.centralizedState.setLoading('save', false);
    
    if (success) {
      console.log('[save debug] Save was successful, showing success notification');
      this.showNotification({
        type: 'success',
        message: 'Profile saved successfully',
        duration: 3000
      });
      
      this.centralizedState.navigateToView('main');
    } else {
      console.log('[save debug] Save failed, showing error dialog');
      // Show error dialog
      this.showDialog({
        type: 'error',
        title: 'Save Failed',
        message: error || 'Failed to save profile',
        buttons: [{ text: 'OK', primary: true }]
      });
      console.log('[save debug] Error dialog shown');
    }
    
    console.log('[save debug] ===== UI CONTROLLER SAVE RESULT HANDLING COMPLETE =====');
  }
  
  /**
   * Clean up resources
   */
  destroy() {
    this.eventBus.emit(POPUP_EVENTS.POPUP_CLOSING);
    
    // Cleanup managers
    if (this.heartbeatResponder.destroy) {
      this.heartbeatResponder.destroy();
    }
    
    // Destroy all components
    for (const [name, component] of this.components) {
      if (component.destroy) {
        component.destroy();
      }
    }
    
    this.components.clear();
    this.centralizedState.reset();
    
    // Clear all event listeners
    this.eventBus.clear();
  }
  
  /**
   * Get a specific component
   */
  getComponent(name) {
    return this.components.get(name);
  }
  
  /**
   * Get current UI state
   */
  getState(path) {
    return this.centralizedState.getState(path);
  }
  
  /**
   * Update UI state
   */
  setState(updates, options) {
    this.centralizedState.setState(updates, options);
  }
  

} 