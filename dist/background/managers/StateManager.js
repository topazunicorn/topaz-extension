import { BACKGROUND_EVENTS as EVENTS, STORAGE_KEYS, CONFIG, DEFAULT_PROFILES } from '../../shared/constants.js';
/**
 * StateManager - Manages the global extension state
 */
class StateManager {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.state = {
            extensionEnabled: true,
            tabUrls: new Map(),
            tabCooldownMap: new Map(),
            profiles: [],
            showBlockCounter: true
        };
        // State snapshots for change detection
        this.profileSnapshot = null;
        this.stateSnapshot = null;
    }
    async initialize() {
        try {
            await this.loadExtensionState();
        }
        catch (error) {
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
                'userSettings' // For migration - only showBlockCounter needed
            ]);
            let needsSave = false;
            // Handle extension enabled state
            if (result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined) {
                this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED];
            }
            else {
                this.state.extensionEnabled = true; // Default value
                needsSave = true;
            }
            // Handle showBlockCounter (migrating from old userSettings)
            if (result.userSettings?.showBlockCounter !== undefined) {
                this.state.showBlockCounter = result.userSettings.showBlockCounter;
                needsSave = true; // Need to save in new format
            }
            else {
                this.state.showBlockCounter = true; // Default value
            }
            // Handle profiles
            if (result[STORAGE_KEYS.PROFILES] !== undefined && Array.isArray(result[STORAGE_KEYS.PROFILES]) && result[STORAGE_KEYS.PROFILES].length > 0) {
                this.state.profiles = result[STORAGE_KEYS.PROFILES];
                // Update default profiles with latest tags from constants while preserving custom tags
                this.state.profiles.forEach(profile => {
                    if (profile.isDefault) {
                        const matchingDefaultProfile = DEFAULT_PROFILES.find(dp => dp.profileName === profile.profileName);
                        if (matchingDefaultProfile) {
                            // Preserve custom tags but update default tags from constants
                            const customWhitelist = profile.customWhitelist || [];
                            const customBlacklist = profile.customBlacklist || [];
                            profile.whitelistTags = [...matchingDefaultProfile.whitelistTags];
                            profile.blacklistTags = [...matchingDefaultProfile.blacklistTags];
                            profile.customWhitelist = customWhitelist;
                            profile.customBlacklist = customBlacklist;
                            needsSave = true;
                        }
                    }
                });
                // Check for missing default profiles and add them
                const existingProfileNames = this.state.profiles.map(p => p.profileName);
                const missingDefaultProfiles = DEFAULT_PROFILES.filter(defaultProfile => !existingProfileNames.includes(defaultProfile.profileName));
                if (missingDefaultProfiles.length > 0) {
                    // Add missing default profiles
                    missingDefaultProfiles.forEach(missingProfile => {
                        this.state.profiles.push(JSON.parse(JSON.stringify(missingProfile)));
                    });
                    needsSave = true;
                }
            }
            else {
                // No profiles exist - create all default profiles
                this.state.profiles = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
                needsSave = true;
            }
            // Save defaults to storage if any were missing
            if (needsSave) {
                await this.saveExtensionState();
            }
        }
        catch (error) {
            this.state.extensionEnabled = true;
            this.state.showBlockCounter = true;
            this.state.profiles = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
            try {
                await this.saveExtensionState();
            }
            catch (saveError) {
            }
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
                showBlockCounter: this.state.showBlockCounter
            };
            await chrome.storage.local.set(dataToSave);
            // Emit state changed event with shared states only
            const eventData = {
                extensionEnabled: this.state.extensionEnabled,
                profiles: this.state.profiles,
                showBlockCounter: this.state.showBlockCounter
            };
            this.eventBus.emit(EVENTS.STATE_CHANGED, eventData);
        }
        catch (error) {
            throw error; // Re-throw the error so calling code can handle it
        }
    }
    /**
     * Set extension enabled state
     */
    async setExtensionEnabled(enabled) {
        console.log('[extension toggle debug] StateManager: setExtensionEnabled called, enabled:', enabled);
        console.log('[extension toggle debug] StateManager: Previous state:', this.state.extensionEnabled);
        const previousState = this.state.extensionEnabled;
        this.state.extensionEnabled = enabled;
        console.log('[extension toggle debug] StateManager: State updated, calling saveExtensionState');
        await this.saveExtensionState();
        console.log('[extension toggle debug] StateManager: saveExtensionState completed');
        if (previousState !== enabled) {
            const eventType = enabled ? EVENTS.EXTENSION_ENABLED : EVENTS.EXTENSION_DISABLED;
            console.log('[extension toggle debug] StateManager: State changed, emitting event:', eventType);
            this.eventBus.emit(eventType, { enabled });
            console.log('[extension toggle debug] StateManager: Event emitted successfully');
        }
        else {
            console.log('[extension toggle debug] StateManager: State unchanged, no event emitted');
        }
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
    }
    /**
     * Check if URL is from an allowed website
     */
    isAllowedWebsite(url) {
        if (!url)
            return false;
        try {
            const hostname = new URL(url).hostname.toLowerCase();
            const cleanHostname = hostname.replace(/^www\./, '');
            return CONFIG.ALLOWED_WEBSITES.some(allowedSite => {
                return cleanHostname === allowedSite ||
                    cleanHostname.endsWith('.' + allowedSite);
            });
        }
        catch (error) {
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
            customWhitelist: Array.isArray(profileData.customWhitelist) ? profileData.customWhitelist : [],
            customBlacklist: Array.isArray(profileData.customBlacklist) ? profileData.customBlacklist : [],
            allowedWebsites: Array.isArray(profileData.allowedWebsites) ? profileData.allowedWebsites : [],
            isEnabled: Boolean(profileData.isEnabled),
            colour: profileData.colour || "#ff9823",
            isDefault: Boolean(profileData.isDefault) || false // User-created profiles are not default unless explicitly specified
        };
        this.state.profiles.push(newProfile);
        await this.saveExtensionState();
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
        if (updates.customWhitelist !== undefined) {
            profile.customWhitelist = Array.isArray(updates.customWhitelist) ? updates.customWhitelist : [];
        }
        if (updates.customBlacklist !== undefined) {
            profile.customBlacklist = Array.isArray(updates.customBlacklist) ? updates.customBlacklist : [];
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
        if (updates.isDefault !== undefined) {
            profile.isDefault = Boolean(updates.isDefault);
        }
        await this.saveExtensionState();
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
        return profile;
    }
    /**
     * Get all enabled profiles
     */
    getEnabledProfiles() {
        return this.state.profiles.filter(profile => profile.isEnabled);
    }
    /**
     * Get current shared state snapshot
     */
    getSharedState() {
        return {
            extensionEnabled: this.state.extensionEnabled,
            profiles: this.state.profiles,
            showBlockCounter: this.state.showBlockCounter
        };
    }
    /**
     * Get current state snapshot (legacy method for compatibility)
     */
    getState() {
        return {
            extensionEnabled: this.state.extensionEnabled,
            trackedTabs: this.state.tabUrls.size,
            profiles: this.state.profiles,
            showBlockCounter: this.state.showBlockCounter
        };
    }
    /**
     * Take a snapshot of current state for comparison
     */
    takeProfileSnapshot() {
        // @ts-ignore
        this.stateSnapshot = {
            profiles: JSON.parse(JSON.stringify(this.state.profiles)),
            showBlockCounter: this.state.showBlockCounter
        };
        // Keep backward compatibility
        this.profileSnapshot = this.stateSnapshot?.profiles || null;
    }
    hasRelevantProfileChanges() {
        if (!this.profileSnapshot || !this.stateSnapshot) {
            return false;
        }
        // Check showBlockCounter changes
        if (this.state.showBlockCounter !== this.stateSnapshot.showBlockCounter) {
            return true;
        }
        const current = this.state.profiles;
        const snapshot = this.profileSnapshot;
        if (current.length !== snapshot.length) {
            return true;
        }
        for (let i = 0; i < current.length; i++) {
            const curr = current[i];
            const snap = snapshot.find(p => p.profileName === curr.profileName);
            if (!snap) {
                return true;
            }
            if (curr.isEnabled !== snap.isEnabled) {
                return true;
            }
            if (JSON.stringify(curr.whitelistTags?.sort()) !== JSON.stringify(snap.whitelistTags?.sort())) {
                return true;
            }
            if (JSON.stringify(curr.blacklistTags?.sort()) !== JSON.stringify(snap.blacklistTags?.sort())) {
                return true;
            }
            if (JSON.stringify(curr.allowedWebsites?.sort()) !== JSON.stringify(snap.allowedWebsites?.sort())) {
                return true;
            }
            if (JSON.stringify(curr.customWhitelist?.sort()) !== JSON.stringify(snap.customWhitelist?.sort())) {
                return true;
            }
            if (JSON.stringify(curr.customBlacklist?.sort()) !== JSON.stringify(snap.customBlacklist?.sort())) {
                return true;
            }
        }
        return false;
    }
    /**
     * Get shared settings - only returns states managed by background
     */
    async getSharedSettings() {
        try {
            // Ensure we have the latest data from storage
            await this.loadExtensionState();
            return {
                extensionEnabled: this.state.extensionEnabled,
                profiles: [...this.state.profiles], // Return a copy
                showBlockCounter: this.state.showBlockCounter
            };
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * Legacy method for compatibility - returns shared settings
     */
    async getUserSettings() {
        return this.getSharedSettings();
    }
    /**
     * Update shared settings - only handles states managed by background
     */
    async updateSharedSettings(newSettings) {
        try {
            let settingsChanged = false;
            // Handle extension enabled state update
            if (newSettings.hasOwnProperty('extensionEnabled') &&
                newSettings.extensionEnabled !== this.state.extensionEnabled) {
                this.state.extensionEnabled = newSettings.extensionEnabled;
                settingsChanged = true;
            }
            // Handle showBlockCounter update
            if (newSettings.hasOwnProperty('showBlockCounter') &&
                newSettings.showBlockCounter !== this.state.showBlockCounter) {
                this.state.showBlockCounter = newSettings.showBlockCounter;
                settingsChanged = true;
            }
            // Handle profiles update
            if (newSettings.hasOwnProperty('profiles') && newSettings.profiles) {
                this.state.profiles = [...newSettings.profiles];
                settingsChanged = true;
            }
            // Save to storage if any settings changed
            if (settingsChanged) {
                await this.saveExtensionState();
            }
            return { success: true, settingsChanged };
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * Legacy method for compatibility
     */
    async updateUserSettings(newSettings) {
        // Filter out popup-only settings and only update shared ones
        const sharedSettings = {};
        if (newSettings.hasOwnProperty('extensionEnabled')) {
            sharedSettings.extensionEnabled = newSettings.extensionEnabled;
        }
        if (newSettings.hasOwnProperty('showBlockCounter')) {
            sharedSettings.showBlockCounter = newSettings.showBlockCounter;
        }
        if (newSettings.hasOwnProperty('profiles')) {
            sharedSettings.profiles = newSettings.profiles;
        }
        return this.updateSharedSettings(sharedSettings);
    }
    /**
     * Set show block counter state (shared setting)
     */
    async setShowBlockCounter(enabled) {
        try {
            this.state.showBlockCounter = enabled;
            await this.saveExtensionState();
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * Get show block counter state
     */
    isShowBlockCounterEnabled() {
        return this.state.showBlockCounter;
    }
}
export default StateManager;
