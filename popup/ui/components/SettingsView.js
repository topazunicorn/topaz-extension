import { Component } from './base/Component.js';
import { POPUP_EVENTS, MESSAGE_TYPES } from '../../../shared/constants.js';

/**
 * SettingsView component manages the settings dialog
 */
export class SettingsView extends Component {
  constructor(eventBus) {
    console.log('[settings pipeline] SettingsView constructor called');
    super(eventBus);
    this.isOpen = false;
    console.log('[settings pipeline] SettingsView constructor completed');
  }
  
  createElement() {
    // We'll create the dialog dynamically when opened
    return null;
  }
  
  setupEventListeners() {
    console.log('[settings pipeline] SettingsView setupEventListeners called');
    // Listen for settings open event
    this.eventBus.on(POPUP_EVENTS.UI_SETTINGS_OPEN, () => {
      console.log('[settings pipeline] SettingsView received UI_SETTINGS_OPEN event');
      this.open();
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_SETTINGS_CLOSE, () => {
      console.log('[settings pipeline] SettingsView received UI_SETTINGS_CLOSE event');
      this.close();
    });
    
    // Listen for background message responses
    this.eventBus.on(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, (data) => {
      if (data.originalMessage?.type === MESSAGE_TYPES.UPDATE_USER_SETTINGS) {
        this.handleSettingsUpdateResponse(data);
      }
    });
    
    console.log('[settings pipeline] SettingsView event listeners set up');
  }
  
  async open() {
    console.log('[settings pipeline] SettingsView open() method called');
    if (this.isOpen) {
      console.log('[settings pipeline] Settings dialog already open, returning');
      return;
    }
    
    console.log('[settings pipeline] Opening settings dialog');
    
    // Get current settings from state
    console.log('[settings pipeline] Getting power user mode from state...');
    const isPowerUserMode = await this.getState('isPowerUserMode');
    console.log('[settings pipeline] Power user mode state:', isPowerUserMode);
    
    // Show settings dialog
    console.log('[settings pipeline] Emitting UI_SHOW_DIALOG event');
    this.emit(POPUP_EVENTS.UI_SHOW_DIALOG, {
      id: 'settings-dialog',
      type: 'custom',
      title: 'Settings',
      content: this.createSettingsContent(isPowerUserMode),
      className: 'settings-dialog',
      buttons: [
        {
          text: 'Cancel',
          onClick: () => {
            this.close();
            return true;
          }
        },
        {
          text: 'Save',
          primary: true,
          onClick: () => {
            this.saveSettings();
            return false; // Don't close yet
          }
        }
      ],
      onClose: () => {
        console.log('[settings pipeline] Settings dialog closing via onClose callback');
        this.isOpen = false;
      }
    });
    
    console.log('[settings pipeline] UI_SHOW_DIALOG event emitted, setting isOpen = true');
    this.isOpen = true;
    
    // Set up toggle handler after dialog is created
    setTimeout(() => {
      const toggle = document.getElementById('settingsPowerUserToggle');
      if (toggle) {
        this.addDOMListener(toggle, 'change', (e) => {
          this.tempPowerUserMode = e.target.checked;
        });
      }
    }, 100);
  }
  
  close() {
    if (!this.isOpen) return;
    
    console.log('🔧 [SETTINGS] Closing settings dialog');
    
    // Close the dialog
    this.emit('UI_SHOW_DIALOG', {
      id: 'settings-dialog',
      action: 'close'
    });
    
    this.isOpen = false;
  }
  
  createSettingsContent(isPowerUserMode) {
    return `
      <div class="form-group">
        <label>Interface</label>
        <div class="setting-item">
          <label class="setting-label">
            <span class="setting-title">Power User Mode</span>
            <div class="toggle-switch">
              <input type="checkbox" id="settingsPowerUserToggle" class="toggle-input" ${isPowerUserMode ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </div>
          </label>
        </div>
        <p class="setting-description">
          Power User Mode enables advanced features like content profiles and detailed filtering options.
        </p>
      </div>
    `;
  }
  
  async saveSettings() {
    console.log('💾 [SETTINGS] Saving settings');
    
    const toggle = document.getElementById('settingsPowerUserToggle');
    if (!toggle) return;
    
    const isPowerUserMode = toggle.checked;
    
    try {
        console.log('✅ [SETTINGS] Saving power user mode via background script:', isPowerUserMode);
        
        // Send update to background script via event system
        this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
          type: MESSAGE_TYPES.UPDATE_USER_SETTINGS,
          data: {
            settings: { isPowerUserMode }
          }
        });
        
        console.log('✅ [SETTINGS] Settings update sent to background script');
        
        // Update local UI state
        this.setState({ isPowerUserMode });

        // Emit event for other components
      this.emit(POPUP_EVENTS.USER_SETTINGS_UPDATED, {
        settings: { isPowerUserMode }
      });
      // Close dialog
      setTimeout(() => {
        this.close();
      }, 200);
      
    } catch (error) {
      console.error('❌ [SETTINGS] Failed to save settings:', error);
    }
  }
  
  /**
   * Handle response from background script for settings update
   */
  handleSettingsUpdateResponse(data) {
    console.log('📥 [SETTINGS] Received settings update response:', data);
    
    if (data.success && data.response?.success) {
      console.log('✅ [SETTINGS] Settings successfully saved to background script');
      
      // Use the actual settings returned from background (what was actually stored)
      const actualStoredSettings = data.response?.settings;
      if (actualStoredSettings) {
        console.log('✅ [SETTINGS] Actual stored settings from background:', actualStoredSettings);
        
        // Update local UI state to match what was actually stored
        if (actualStoredSettings.isPowerUserMode !== undefined) {
          this.setState({ isPowerUserMode: actualStoredSettings.isPowerUserMode });
          console.log('✅ [SETTINGS] Updated local UI state isPowerUserMode to:', actualStoredSettings.isPowerUserMode);
        }
        
        // Trigger CentralizedState to update its local state with actual stored values
        this.eventBus.emit(POPUP_EVENTS.USER_SETTINGS_UPDATED, {
          settings: actualStoredSettings
        });
        console.log('✅ [SETTINGS] Triggered CentralizedState settings update with actual stored settings:', actualStoredSettings);
        
        // Update any UI elements to reflect the actual stored state
        this.updateUIWithStoredSettings(actualStoredSettings);
      }
      
      // Emit success notification
      this.emit(POPUP_EVENTS.UI_SHOW_NOTIFICATION, {
        type: 'success',
        message: 'Settings saved successfully',
        duration: 2000
      });
    } else {
      console.error('❌ [SETTINGS] Failed to save settings to background:', data.error || data.response?.error);
      
      // Emit error notification
      this.emit(POPUP_EVENTS.UI_SHOW_NOTIFICATION, {
        type: 'error',
        message: 'Failed to save settings to background',
        duration: 3000
      });
    }
  }
  
  /**
   * Update UI elements to reflect the actual stored settings
   */
  updateUIWithStoredSettings(storedSettings) {
    console.log('🔄 [SETTINGS] Updating UI with stored settings:', storedSettings);
    
    // Find the power user toggle if the dialog is still open
    const powerUserToggle = document.querySelector('#powerUserToggle');
    if (powerUserToggle && storedSettings.isPowerUserMode !== undefined) {
      powerUserToggle.checked = storedSettings.isPowerUserMode;
      console.log('✅ [SETTINGS] Updated power user toggle to match stored value:', storedSettings.isPowerUserMode);
    }
  }
} 