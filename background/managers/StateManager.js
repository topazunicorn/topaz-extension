import { BACKGROUND_EVENTS as EVENTS, STORAGE_KEYS, CONFIG, DEFAULT_TAGS } from '../../shared/constants.js';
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
      profiles: [],
      isPowerUserMode: false // Add power user mode to state
    };
    
    // Profile snapshot for change detection
    this.profileSnapshot = null;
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
        STORAGE_KEYS.PROFILES,
        'userSettings' // Load power user mode
        // COMMENTED OUT: Auth functionality disabled
        // STORAGE_KEYS.IS_AUTHENTICATED
      ]);
      
      let needsSave = false;
      
      // Handle extension enabled state
      if (result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined) {
        this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED];
      } else {
        this.state.extensionEnabled = true; // Default value
        needsSave = true;
        this.logger.info('Extension enabled not found in storage, using default: true');
      }
      
      // Handle power user mode
      if (result.userSettings?.isPowerUserMode !== undefined) {
        this.state.isPowerUserMode = result.userSettings.isPowerUserMode;
      } else {
        this.state.isPowerUserMode = false; // Default value
        needsSave = true;
        this.logger.info('Power user mode not found in storage, using default: false');
      }
      
      // Handle profiles
      if (result[STORAGE_KEYS.PROFILES] !== undefined && Array.isArray(result[STORAGE_KEYS.PROFILES]) && result[STORAGE_KEYS.PROFILES].length > 0) {
        this.state.profiles = result[STORAGE_KEYS.PROFILES];
      } else {
        // Set default profile
        this.state.profiles = [{
          profileName: "Default",
          whitelistTags: [],
          blacklistTags: [],
          allowedWebsites: CONFIG.ALLOWED_WEBSITES || [],
          isEnabled: true,
          colour: "#ff9823"
        }];
        needsSave = true;
        this.logger.info('Profiles not found in storage, created default profile');
      }
      
      // Save defaults to storage if any were missing
      if (needsSave) {
        await this.saveExtensionState();
        this.logger.info('Saved default values to storage');
      }
  
      // COMMENTED OUT: Auth functionality disabled
      // this.state.isAuthenticated = result[STORAGE_KEYS.IS_AUTHENTICATED] || false;
      this.logger.debug('Loaded state from storage', {
        extensionEnabled: this.state.extensionEnabled,
        profileCount: this.state.profiles.length,
        isPowerUserMode: this.state.isPowerUserMode,
        savedDefaults: needsSave
      });
    } catch (error) {
      this.logger.error('Failed to load state from storage, setting defaults and saving', error);
      this.state.extensionEnabled = true;
      this.state.isPowerUserMode = false;
      this.state.profiles = [{
        profileName: "Default",
        whitelistTags: [],
        blacklistTags: [],
        allowedWebsites: CONFIG.ALLOWED_WEBSITES || [],
        isEnabled: true,
        colour: "#ff9823"
      }];
      
      // Try to save defaults to storage
      try {
        await this.saveExtensionState();
        this.logger.info('Saved default values to storage after error');
      } catch (saveError) {
        this.logger.error('Failed to save default values to storage', saveError);
      }
      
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
        [STORAGE_KEYS.PROFILES]: this.state.profiles,
        userSettings: { isPowerUserMode: this.state.isPowerUserMode }
        // COMMENTED OUT: Auth functionality disabled
        // [STORAGE_KEYS.IS_AUTHENTICATED]: this.state.isAuthenticated
      };
      
      await chrome.storage.local.set(dataToSave);
      this.logger.debug('State saved to storage', dataToSave);
      
      // Emit state changed event
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        profiles: this.state.profiles,
        isPowerUserMode: this.state.isPowerUserMode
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
      isEnabled: Boolean(profileData.isEnabled),
      colour: profileData.colour || "#ff9823"
    };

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
    }
    if (updates.colour !== undefined) {
      profile.colour = updates.colour || "#ff9823";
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
    
    await this.saveExtensionState();
    
    this.logger.info(`Profile deleted: ${profileName}`);
    return deletedProfile;
  }

  /**
   * Enable a specific profile
   */
  async enableProfile(profileName) {
    const profile = this.state.profiles.find(p => p.profileName === profileName);
    
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Enable the specified profile
    profile.isEnabled = true;

    await this.saveExtensionState();
    
    this.logger.info(`Profile enabled: ${profileName}`);
    return profile;
  }

  /**
   * Disable a specific profile
   */
  async disableProfile(profileName) {
    const profile = this.state.profiles.find(p => p.profileName === profileName);
    
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Disable the specified profile
    profile.isEnabled = false;

    await this.saveExtensionState();
    
    this.logger.info(`Profile disabled: ${profileName}`);
    return profile;
  }

  /**
   * Get all enabled profiles
   */
  getEnabledProfiles() {
    return this.state.profiles.filter(profile => profile.isEnabled);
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
      profiles: this.state.profiles,
      isPowerUserMode: this.state.isPowerUserMode
    };
  }

  /**
   * Take a snapshot of current profile state for comparison
   */
  takeProfileSnapshot() {
    this.profileSnapshot = JSON.parse(JSON.stringify(this.state.profiles));
  }

  /**
   * Check if there have been relevant changes since the snapshot
   * Returns true if refresh is needed
   */
  hasRelevantProfileChanges() {
    if (!this.profileSnapshot) return false;

    const current = this.state.profiles;
    const snapshot = this.profileSnapshot;
    
    // Different number of profiles
    if (current.length !== snapshot.length) return true;

    // Check each profile
    for (let i = 0; i < current.length; i++) {
      const curr = current[i];
      const snap = snapshot.find(p => p.profileName === curr.profileName);
      
      // Profile deleted
      if (!snap) return true;
      
      // Check relevant fields only
      if (curr.isEnabled !== snap.isEnabled) return true;
      if (JSON.stringify(curr.whitelistTags?.sort()) !== JSON.stringify(snap.whitelistTags?.sort())) return true;
      if (JSON.stringify(curr.blacklistTags?.sort()) !== JSON.stringify(snap.blacklistTags?.sort())) return true;
      if (JSON.stringify(curr.allowedWebsites?.sort()) !== JSON.stringify(snap.allowedWebsites?.sort())) return true;
    }
    
    return false;
  }

  /**
   * Get all user settings in one call - this encapsulates all loading logic
   */
  async getUserSettings() {
    try {
      this.logger.debug('Getting all user settings');
      
      // Ensure we have the latest data from storage
      await this.loadExtensionState();
      
      const settings = {
        extensionEnabled: this.state.extensionEnabled,
        profiles: [...this.state.profiles], // Return a copy
        isPowerUserMode: this.state.isPowerUserMode
      };

      this.logger.info('User settings retrieved', {
        extensionEnabled: settings.extensionEnabled,
        profileCount: settings.profiles.length,
        enabledProfiles: settings.profiles.filter(p => p.isEnabled).map(p => p.profileName),
        isPowerUserMode: settings.isPowerUserMode
      });

      return settings;
    } catch (error) {
      this.logger.error('Failed to get user settings', error);
      throw error;
    }
  }

  /**
   * Update user settings - handles any settings updates
   */
  async updateUserSettings(newSettings) {
    try {
      this.logger.debug('Updating user settings', newSettings);
      
      let settingsChanged = false;

      // Handle power user mode update
      if (newSettings.hasOwnProperty('isPowerUserMode') && 
          newSettings.isPowerUserMode !== this.state.isPowerUserMode) {
        this.state.isPowerUserMode = newSettings.isPowerUserMode;
        settingsChanged = true;
        this.logger.info(`Power user mode updated to: ${newSettings.isPowerUserMode}`);
      }

      // Handle extension enabled state update
      if (newSettings.hasOwnProperty('extensionEnabled') && 
          newSettings.extensionEnabled !== this.state.extensionEnabled) {
        this.state.extensionEnabled = newSettings.extensionEnabled;
        settingsChanged = true;
        this.logger.info(`Extension enabled updated to: ${newSettings.extensionEnabled}`);
      }

      // Save to storage if any settings changed
      if (settingsChanged) {
        await this.saveExtensionState();
        this.logger.info('User settings updated and saved to storage');
      } else {
        this.logger.debug('No settings changes detected, skipping save');
      }

      return { success: true, settingsChanged };
    } catch (error) {
      this.logger.error('Failed to update user settings', error);
      throw error;
    }
  }

  /**
   * Set power user mode
   */
  async setPowerUserMode(enabled) {
    try {
      this.state.isPowerUserMode = enabled;
      
      // Save to Chrome storage
      const userSettings = { isPowerUserMode: enabled };
      await chrome.storage.local.set({ userSettings });
      
      this.logger.info(`Power user mode ${enabled ? 'enabled' : 'disabled'}`);
      
      // Emit event for any listeners
      this.eventBus.emit(EVENTS.STATE_CHANGED, {
        extensionEnabled: this.state.extensionEnabled,
        profiles: this.state.profiles,
        isPowerUserMode: this.state.isPowerUserMode
      });
      
      return true;
    } catch (error) {
      this.logger.error('Failed to set power user mode', error);
      throw error;
    }
  }

  /**
   * Get power user mode state
   */
  isPowerUserModeEnabled() {
    return this.state.isPowerUserMode;
  }
}

export default StateManager;