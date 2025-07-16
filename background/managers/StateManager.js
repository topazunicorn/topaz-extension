import { EVENTS, STORAGE_KEYS, CONFIG } from '../utils/constants.js';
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
      isCustomizationEnabled: true, // Default to enabled
      // COMMENTED OUT: Auth functionality disabled
      // isAuthenticated: false,
      tabUrls: new Map(),
      tabCooldownMap: new Map(),
      websiteTags: {}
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
        STORAGE_KEYS.EXTENSION_ENABLED,
        STORAGE_KEYS.CUSTOMIZATION_ENABLED,
        STORAGE_KEYS.WEBSITE_TAGS
        // COMMENTED OUT: Auth functionality disabled
        // STORAGE_KEYS.IS_AUTHENTICATED
      ]);
      
      this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined 
        ? result[STORAGE_KEYS.EXTENSION_ENABLED] 
        : true;
      
      this.state.isCustomizationEnabled = result[STORAGE_KEYS.CUSTOMIZATION_ENABLED] !== undefined 
        ? result[STORAGE_KEYS.CUSTOMIZATION_ENABLED] 
        : true;
      
      // Check if website tags key exists in storage
      if (result[STORAGE_KEYS.WEBSITE_TAGS] !== undefined) {
        // Load existing website tags from storage
        this.state.websiteTags = result[STORAGE_KEYS.WEBSITE_TAGS];
      } else {
        this.state.websiteTags = {};
        Object.keys(DEFAULT_TAGS).forEach(website => {
          this.state.websiteTags[website] = {
            whitelist: [...DEFAULT_TAGS[website].defaultWhitelist],
            blacklist: [...DEFAULT_TAGS[website].defaultBlacklist]
          };
        });
        // Save the default tags to storage
        await this.saveExtensionState();
      }
  
      // COMMENTED OUT: Auth functionality disabled
      // this.state.isAuthenticated = result[STORAGE_KEYS.IS_AUTHENTICATED] || false;
      this.logger.debug('Loaded state from storage', result);
    } catch (error) {
      this.logger.error('Failed to load state from storage', error);
      this.state.extensionEnabled = true;
      this.state.isCustomizationEnabled = true;
      this.state.websiteTags = {};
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
        [STORAGE_KEYS.EXTENSION_ENABLED]: this.state.extensionEnabled,
        [STORAGE_KEYS.CUSTOMIZATION_ENABLED]: this.state.isCustomizationEnabled,
        [STORAGE_KEYS.WEBSITE_TAGS]: this.state.websiteTags
        // COMMENTED OUT: Auth functionality disabled
        // [STORAGE_KEYS.IS_AUTHENTICATED]: this.state.isAuthenticated
      };
      
      await chrome.storage.local.set(dataToSave);
      this.logger.debug('State saved to storage', dataToSave);
      
      // Emit state changed event
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        isCustomizationEnabled: this.state.isCustomizationEnabled,
        websiteTags: this.state.websiteTags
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

  /**
   * Set customization enabled state
   */
  async setCustomizationEnabled(enabled) {
    const previousState = this.state.isCustomizationEnabled;
    this.state.isCustomizationEnabled = enabled;
    
    await this.saveExtensionState();
    
    if (previousState !== enabled) {
      this.eventBus.emit(EVENTS.CUSTOMIZATION_STATE_CHANGED, {
        isCustomizationEnabled: enabled
      });
    }
    
    this.logger.info(`Customization ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Get customization enabled state
   */
  isCustomizationEnabled() {
    return this.state.isCustomizationEnabled;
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
   * Get website tags for a specific website
   */
  getWebsiteTags(website) {
    console.log('🔍 [STATE_MANAGER] getWebsiteTags called for website:', website);
    console.log('🔍 [STATE_MANAGER] Current state.websiteTags:', JSON.stringify(this.state.websiteTags, null, 2));
    
    // Get custom tags from storage only
    const customTags = this.state.websiteTags[website] || { 
      whitelist: [], 
      blacklist: []
    };
    
    console.log('🔍 [STATE_MANAGER] Custom tags for', website, ':', JSON.stringify(customTags, null, 2));

    // Return only custom tags - defaults will be added in BackgroundController
    const result = {
      whitelist: customTags.whitelist || [],
      blacklist: customTags.blacklist || []
    };
    
    console.log('🔍 [STATE_MANAGER] Final result (custom only):', JSON.stringify(result, null, 2));
    
    return result;
  }

  /**
   * Set website tags for a specific website
   */
  async setWebsiteTags(website, tags) {
    if (!website || typeof website !== 'string') {
      throw new Error('Website must be a valid string');
    }

    if (!tags || typeof tags !== 'object') {
      throw new Error('Tags must be an object');
    }

    // Validate tags structure - only store custom tags (whitelist/blacklist)
    // Default tags are stored in constants, not in storage
    const validatedTags = {
      whitelist: Array.isArray(tags.whitelist) ? tags.whitelist : [],
      blacklist: Array.isArray(tags.blacklist) ? tags.blacklist : []
    };

    this.state.websiteTags[website] = validatedTags;
    await this.saveExtensionState();
    
    this.logger.info(`Website tags updated for ${website}`, validatedTags);
  }

  /**
   * Add tags to a website (merge with existing)
   */
  async addWebsiteTags(website, newTags) {
    const currentTags = this.getWebsiteTags(website);
    
    // Only merge custom tags (whitelist/blacklist) - defaults come from constants
    const updatedTags = {
      whitelist: [...new Set([...currentTags.whitelist, ...(newTags.whitelist || [])])],
      blacklist: [...new Set([...currentTags.blacklist, ...(newTags.blacklist || [])])]
    };

    await this.setWebsiteTags(website, updatedTags);
  }
  
  /**
   * Remove tags from a website
   */
  async removeWebsiteTags(website, tagsToRemove) {
    const currentTags = this.getWebsiteTags(website);
    
    // Only remove from custom tags (whitelist/blacklist) - defaults are in constants
    const updatedTags = {
      whitelist: currentTags.whitelist.filter(tag => 
        !tagsToRemove.whitelist?.includes(tag)
      ),
      blacklist: currentTags.blacklist.filter(tag => 
        !tagsToRemove.blacklist?.includes(tag)
      )
    };

    await this.setWebsiteTags(website, updatedTags);
  }

  /**
   * Get all website tags
   */
  getAllWebsiteTags() {
    return { ...this.state.websiteTags };
  }

  /**
   * Clear all tags for a website
   */
  async clearWebsiteTags(website) {
    if (this.state.websiteTags[website]) {
      delete this.state.websiteTags[website];
      await this.saveExtensionState();
      this.logger.info(`Website tags cleared for ${website}`);
    }
  }

  /**
   * Get current state snapshot
   */
  getState() {
    return {
      extensionEnabled: this.state.extensionEnabled,
      isCustomizationEnabled: this.state.isCustomizationEnabled,
      // COMMENTED OUT: Auth functionality disabled
      // isAuthenticated: this.state.isAuthenticated,
      trackedTabs: this.state.tabUrls.size,
      websiteTags: this.state.websiteTags
    };
  }
}

export default StateManager;