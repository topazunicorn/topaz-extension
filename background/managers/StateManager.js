import { EVENTS, STORAGE_KEYS, CONFIG } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * StateManager - Manages the global extension state
 */
class StateManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.logger = createLogger('StateManager');
    
    // Extension state
    this.state = {
      extensionEnabled: true,
      // COMMENTED OUT: Auth functionality disabled
      // isAuthenticated: false,
      tabUrls: new Map(),
      tabCooldownMap: new Map()
    };
    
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
        STORAGE_KEYS.EXTENSION_ENABLED
        // COMMENTED OUT: Auth functionality disabled
        // STORAGE_KEYS.IS_AUTHENTICATED
      ]);
      
      this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined 
        ? result[STORAGE_KEYS.EXTENSION_ENABLED] 
        : true;
      // COMMENTED OUT: Auth functionality disabled
      // this.state.isAuthenticated = result[STORAGE_KEYS.IS_AUTHENTICATED] || false;
      
      this.logger.debug('Loaded state from storage', result);
    } catch (error) {
      this.logger.error('Failed to load state from storage', error);
      this.state.extensionEnabled = true;
      // COMMENTED OUT: Auth functionality disabled
      // this.state.isAuthenticated = false;
    }
  }

  /**
   * Save extension state to Chrome storage
   */
  async saveExtensionState() {
    try {
      const dataToSave = {
        [STORAGE_KEYS.EXTENSION_ENABLED]: this.state.extensionEnabled
        // COMMENTED OUT: Auth functionality disabled
        // [STORAGE_KEYS.IS_AUTHENTICATED]: this.state.isAuthenticated
      };
      
      await chrome.storage.local.set(dataToSave);
      this.logger.debug('State saved to storage', dataToSave);
      
      // Emit state changed event
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled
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
   * Get current state snapshot
   */
  getState() {
    return {
      extensionEnabled: this.state.extensionEnabled,
      // COMMENTED OUT: Auth functionality disabled
      // isAuthenticated: this.state.isAuthenticated,
      trackedTabs: this.state.tabUrls.size
    };
  }
}

export default StateManager;