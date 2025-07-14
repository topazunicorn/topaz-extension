import { EVENTS, STORAGE_KEYS, CONFIG, DEFAULT_TAGS } from '../utils/constants.js';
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
      profiles: []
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
        STORAGE_KEYS.PROFILES
        // COMMENTED OUT: Auth functionality disabled
        // STORAGE_KEYS.IS_AUTHENTICATED
      ]);
      
      this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined 
        ? result[STORAGE_KEYS.EXTENSION_ENABLED] 
        : true;
      
      // Check if profiles key exists in storage
      if (result[STORAGE_KEYS.PROFILES] !== undefined) {
        // Load existing profiles from storage
        this.state.profiles = result[STORAGE_KEYS.PROFILES];
      } else {
        // Initialize with default profile based on DEFAULT_TAGS
        this.state.profiles = [{
          profileName: "Default",
          whitelistTags: [],
          blacklistTags: [],
          allowedWebsites: CONFIG.ALLOWED_WEBSITES || [],
          isEnabled: true
        }];
        
        // Migrate from old websiteTags structure if it exists
        const oldWebsiteTags = await chrome.storage.local.get([STORAGE_KEYS.WEBSITE_TAGS]);
        if (oldWebsiteTags[STORAGE_KEYS.WEBSITE_TAGS]) {
          // Convert old structure to new profile structure
          const oldTags = oldWebsiteTags[STORAGE_KEYS.WEBSITE_TAGS];
          const allWhitelistTags = [];
          const allBlacklistTags = [];
          
          Object.values(oldTags).forEach(tags => {
            if (tags.whitelist) allWhitelistTags.push(...tags.whitelist);
            if (tags.blacklist) allBlacklistTags.push(...tags.blacklist);
          });
          
          this.state.profiles[0].whitelistTags = [...new Set(allWhitelistTags)];
          this.state.profiles[0].blacklistTags = [...new Set(allBlacklistTags)];
        }
        
        // Save the default profile to storage
        await this.saveExtensionState();
      }
  
      // COMMENTED OUT: Auth functionality disabled
      // this.state.isAuthenticated = result[STORAGE_KEYS.IS_AUTHENTICATED] || false;
      this.logger.debug('Loaded state from storage', result);
    } catch (error) {
      this.logger.error('Failed to load state from storage', error);
      this.state.extensionEnabled = true;
      this.state.profiles = [{
        profileName: "Default",
        whitelistTags: [],
        blacklistTags: [],
        allowedWebsites: CONFIG.ALLOWED_WEBSITES || [],
        isEnabled: true
      }];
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
        [STORAGE_KEYS.PROFILES]: this.state.profiles
        // COMMENTED OUT: Auth functionality disabled
        // [STORAGE_KEYS.IS_AUTHENTICATED]: this.state.isAuthenticated
      };
      
      await chrome.storage.local.set(dataToSave);
      this.logger.debug('State saved to storage', dataToSave);
      
      // Emit state changed event
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        profiles: this.state.profiles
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

  /**
   * Get the enabled profile
   */
  getEnabledProfile() {
    return this.state.profiles.find(profile => profile.isEnabled);
  }

  /**
   * Add a new profile
   */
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
      allowedWebsites: Array.isArray(profileData.allowedWebsites) ? profileData.allowedWebsites : [],
      isEnabled: Boolean(profileData.isEnabled)
    };

    // If this profile is being enabled, disable all others
    if (newProfile.isEnabled) {
      this.state.profiles.forEach(profile => {
        profile.isEnabled = false;
      });
    }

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
    if (updates.allowedWebsites !== undefined) {
      profile.allowedWebsites = Array.isArray(updates.allowedWebsites) ? updates.allowedWebsites : [];
    }
    if (updates.isEnabled !== undefined) {
      profile.isEnabled = Boolean(updates.isEnabled);
      
      // If this profile is being enabled, disable all others
      if (profile.isEnabled) {
        this.state.profiles.forEach((p, index) => {
          if (index !== profileIndex) {
            p.isEnabled = false;
          }
        });
      }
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
    
    // If we deleted the enabled profile and there are other profiles, enable the first one
    if (deletedProfile.isEnabled && this.state.profiles.length > 0) {
      this.state.profiles[0].isEnabled = true;
    }

    await this.saveExtensionState();
    
    this.logger.info(`Profile deleted: ${profileName}`);
    return deletedProfile;
  }

  /**
   * Enable a specific profile (and disable all others)
   */
  async enableProfile(profileName) {
    const profile = this.state.profiles.find(p => p.profileName === profileName);
    
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Disable all profiles first
    this.state.profiles.forEach(p => {
      p.isEnabled = false;
    });

    // Enable the specified profile
    profile.isEnabled = true;

    await this.saveExtensionState();
    
    this.logger.info(`Profile enabled: ${profileName}`);
    return profile;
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
      profiles: this.state.profiles
    };
  }
}

export default StateManager;