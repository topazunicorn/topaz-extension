import { POPUP_EVENTS } from '../core/constants.js';

export class SettingsManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.settingsDialog = null;
    this.isOpen = false;
    this.currentSettings = {
      isPowerUserMode: false
    };
    
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for settings open/close events
    this.eventBus.on(POPUP_EVENTS.UI_SETTINGS_OPEN, async () => {
      await this.openSettings();
    });

    this.eventBus.on(POPUP_EVENTS.UI_SETTINGS_CLOSE, () => {
      this.closeSettings();
    });

    // Listen for settings data updates
    this.eventBus.on(POPUP_EVENTS.STATE_SETTINGS_CHANGED, (data) => {
      this.updateSettingsData(data);
    });
  }

  async openSettings() {
    if (this.isOpen) return;
    
    console.log('🔧 [SETTINGS] Opening settings dialog');
    
    // Load current settings from storage
    await this.loadSettingsFromStorage();
    
    this.createSettingsDialog();
    this.populateSettings();
    this.isOpen = true;
  }

  closeSettings() {
    if (!this.isOpen || !this.elements?.overlay) return;
    console.log('🔧 [SETTINGS] Closing settings dialog');
    this.hideDialog();
  }

  createSettingsDialog() {
    const template = document.getElementById('settingsDialogTemplate');
    if (!template) {
      console.error('❌ [SETTINGS] Settings dialog template not found');
      return;
    }

    this.settingsDialog = template.content.cloneNode(true);
    document.body.appendChild(this.settingsDialog);

    // Cache elements for this dialog instance - get the last added overlay
    this.elements = {
      overlay: document.body.querySelector('.dialog-overlay:last-of-type'),
      dialog: document.body.querySelector('.settings-dialog:last-of-type'),
      closeButton: document.body.querySelector('.settings-close:last-of-type'),
      powerUserToggle: document.body.querySelector('#settingsPowerUserToggle'),
      saveButton: document.body.querySelector('.settings-save:last-of-type'),
      cancelButton: document.body.querySelector('.settings-cancel:last-of-type')
    };

    this.setupDialogEventListeners();
    this.showDialog();
  }
  
  setupDialogEventListeners() {
    if (!this.elements) return;

    // Close button and overlay click
    this.elements.closeButton?.addEventListener('click', () => {
      this.closeSettings();
    });

    this.elements.overlay?.addEventListener('click', (e) => {
      if (e.target === this.elements.overlay) {
        this.closeSettings();
      }
    });

    // Settings controls
    this.elements.powerUserToggle?.addEventListener('change', (e) => {
      this.currentSettings.isPowerUserMode = e.target.checked;
    });

    // Action buttons
    this.elements.saveButton?.addEventListener('click', () => {
      this.saveSettings();
    });

    this.elements.cancelButton?.addEventListener('click', () => {
      this.closeSettings();
    });

    // ESC key to close
    this.keydownHandler = this.handleKeydown.bind(this);
    document.addEventListener('keydown', this.keydownHandler);
  }

  handleKeydown(e) {
    if (e.key === 'Escape' && this.isOpen) {
      e.preventDefault();
      this.closeSettings();
    }
  }

  populateSettings() {
    if (!this.elements) return;

    // Set current values
    if (this.elements.powerUserToggle) {
      this.elements.powerUserToggle.checked = this.currentSettings.isPowerUserMode;
    }
  }

  async loadSettingsFromStorage() {
    try {
      const result = await chrome.storage.local.get(['userSettings']);
      const storedSettings = result.userSettings || {};
      
      // Merge with defaults
      this.currentSettings = {
        ...this.currentSettings,
        ...storedSettings
      };
      
      console.log('📦 [SETTINGS] Loaded settings from storage:', this.currentSettings);
    } catch (error) {
      console.error('❌ [SETTINGS] Failed to load settings from storage:', error);
    }
  }

  updateSettingsData(settingsData) {
    console.log('🔧 [SETTINGS] Updating settings data:', settingsData);
    this.currentSettings = { ...this.currentSettings, ...settingsData };
    
    // Update UI if dialog is open
    if (this.isOpen) {
      this.populateSettings();
    }
  }

  async saveSettings() {
    console.log('💾 [SETTINGS] Saving settings:', this.currentSettings);
    
    // Disable save button temporarily
    if (this.elements?.saveButton) {
      this.elements.saveButton.disabled = true;
      this.elements.saveButton.textContent = 'Saving...';
    }
    
    try {
      // Save to chrome storage
      await chrome.storage.local.set({ userSettings: this.currentSettings });
      console.log('✅ [SETTINGS] Settings saved to storage');
      
      // Emit event with new settings
      this.eventBus.emit(POPUP_EVENTS.USER_SETTINGS_UPDATED, {
        settings: this.currentSettings
      });

      // Re-enable button and close dialog
      setTimeout(() => {
        if (this.elements?.saveButton) {
          this.elements.saveButton.disabled = false;
          this.elements.saveButton.textContent = 'Save';
        }
        this.closeSettings();
      }, 200);
      
    } catch (error) {
      console.error('❌ [SETTINGS] Failed to save settings:', error);
      
      // Re-enable button on error
      if (this.elements?.saveButton) {
        this.elements.saveButton.disabled = false;
        this.elements.saveButton.textContent = 'Save';
      }
    }
  }

  // Clean up event listeners when dialog is destroyed
  showDialog() {
    if (!this.elements?.overlay) return;
    
    // Show the dialog with animation
    setTimeout(() => {
      if (this.elements?.overlay) {
        this.elements.overlay.classList.add('visible');
      }
    }, 10);
  }

  hideDialog() {
    if (!this.elements?.overlay) return;
    
    // Hide with animation
    this.elements.overlay.classList.remove('visible');
    
    // Remove from DOM after animation
    setTimeout(() => {
      if (this.elements?.overlay) {
        this.elements.overlay.remove();
      }
      // Clean up event listener
      if (this.keydownHandler) {
        document.removeEventListener('keydown', this.keydownHandler);
        this.keydownHandler = null;
      }
      this.settingsDialog = null;
      this.elements = null;
      this.isOpen = false;
    }, 300);
  }

  destroy() {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    this.closeSettings();
  }
} 