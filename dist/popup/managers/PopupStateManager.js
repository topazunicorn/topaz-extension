// @ts-nocheck - Chrome extension popup using global window objects
/**
 * PopupStateManager - Manages popup-specific state with Chrome storage persistence
 * Handles states that are only used within the popup context
 */
import { STORAGE_KEYS } from '../../shared/constants.js';
class PopupStateManager {
    constructor() {
        this.changeCallbacks = [];
        this.state = this.getInitialState();
    }
    getInitialState() {
        return {
            // Popup-local state
            isPowerUserMode: false,
            customizationToggle: false,
            globalBlockStats: {
                totalBlocked: 0,
                blockedToday: 0,
                lastBlockedDate: new Date().toISOString().slice(0, 10)
            },
            // Shared state (will be loaded from background)
            isExtensionEnabled: true,
            profiles: [],
            showBlockCounter: true,
            // UI state
            currentView: 'main',
            isEditMode: false,
            activeTab: 'blacklist',
            // Profile editing
            editingProfile: null,
            tempProfileData: {
                profileName: '',
                colour: '#ff9823',
                whitelistTags: [],
                blacklistTags: [],
                allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
                isEnabled: true,
                originalData: null
            },
            // Statistics (loaded from popup-local state)
            blockedCount: 0,
            totalBlocked: 0,
            // UI helpers
            isLoading: false,
            error: null
        };
    }
    /**
     * Initialize the state manager by loading from Chrome storage
     */
    async initialize() {
        try {
            await this.loadPopupLocalState();
        }
        catch (error) {
            console.error('Failed to initialize PopupStateManager:', error);
            // Continue with default state
        }
    }
    /**
     * Load popup-specific state from Chrome storage
     */
    async loadPopupLocalState() {
        try {
            const result = await chrome.storage.local.get([
                STORAGE_KEYS.POPUP_SETTINGS,
                'userSettings', // Legacy key for migration
                'globalBlockStats' // Legacy key for migration
            ]);
            let needsSave = false;
            // Check for new popup settings
            if (result[STORAGE_KEYS.POPUP_SETTINGS]) {
                const popupSettings = result[STORAGE_KEYS.POPUP_SETTINGS];
                this.state.isPowerUserMode = popupSettings.isPowerUserMode ?? false;
                this.state.customizationToggle = popupSettings.customizationToggle ?? false;
                this.state.globalBlockStats = popupSettings.globalBlockStats ?? this.state.globalBlockStats;
            }
            else {
                // Migration from old userSettings
                if (result.userSettings) {
                    this.state.isPowerUserMode = result.userSettings.isPowerUserMode ?? false;
                    this.state.customizationToggle = result.userSettings.customizationToggle ?? false;
                    needsSave = true;
                }
                // Migration from old globalBlockStats
                if (result.globalBlockStats) {
                    this.state.globalBlockStats = result.globalBlockStats;
                    needsSave = true;
                }
                // Save migrated data to new location
                if (needsSave) {
                    await this.savePopupLocalState();
                }
            }
            // Update statistics display values
            this.state.blockedCount = this.state.globalBlockStats.blockedToday;
            this.state.totalBlocked = this.state.globalBlockStats.totalBlocked;
        }
        catch (error) {
            console.error('Failed to load popup local state:', error);
            // Continue with default values
        }
    }
    /**
     * Save popup-specific state to Chrome storage
     */
    async savePopupLocalState() {
        try {
            const popupSettings = {
                isPowerUserMode: this.state.isPowerUserMode,
                customizationToggle: this.state.customizationToggle,
                globalBlockStats: this.state.globalBlockStats
            };
            await chrome.storage.local.set({
                [STORAGE_KEYS.POPUP_SETTINGS]: popupSettings
            });
        }
        catch (error) {
            console.error('Failed to save popup local state:', error);
            throw error;
        }
    }
    /**
     * Update shared state from background (extension enabled, profiles, etc.)
     */
    updateSharedState(sharedState) {
        let changed = false;
        if (sharedState.isExtensionEnabled !== undefined &&
            sharedState.isExtensionEnabled !== this.state.isExtensionEnabled) {
            this.state.isExtensionEnabled = sharedState.isExtensionEnabled;
            changed = true;
        }
        if (sharedState.profiles !== undefined) {
            this.state.profiles = [...sharedState.profiles];
            changed = true;
        }
        if (sharedState.showBlockCounter !== undefined &&
            sharedState.showBlockCounter !== this.state.showBlockCounter) {
            this.state.showBlockCounter = sharedState.showBlockCounter;
            changed = true;
        }
        if (changed) {
            this.notifyStateChange();
        }
    }
    /**
     * Get current state
     */
    getState() {
        return { ...this.state };
    }
    /**
     * Update state with partial changes
     */
    updateState(changes) {
        let needsSave = false;
        let changed = false;
        // Check for popup-local state changes that need saving
        if (changes.isPowerUserMode !== undefined &&
            changes.isPowerUserMode !== this.state.isPowerUserMode) {
            this.state.isPowerUserMode = changes.isPowerUserMode;
            needsSave = true;
            changed = true;
        }
        if (changes.customizationToggle !== undefined &&
            changes.customizationToggle !== this.state.customizationToggle) {
            this.state.customizationToggle = changes.customizationToggle;
            needsSave = true;
            changed = true;
        }
        if (changes.globalBlockStats !== undefined) {
            this.state.globalBlockStats = { ...changes.globalBlockStats };
            this.state.blockedCount = this.state.globalBlockStats.blockedToday;
            this.state.totalBlocked = this.state.globalBlockStats.totalBlocked;
            needsSave = true;
            changed = true;
        }
        // Update other UI state changes (don't need saving)
        Object.assign(this.state, changes);
        if (Object.keys(changes).length > 0) {
            changed = true;
        }
        if (needsSave) {
            this.savePopupLocalState().catch(error => {
                console.error('Failed to save popup state changes:', error);
            });
        }
        if (changed) {
            this.notifyStateChange();
        }
    }
    /**
     * Set nested property in state
     */
    setNestedState(path, value) {
        const keys = path.split('.');
        let current = this.state;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]])
                current[keys[i]] = {};
            current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
        this.notifyStateChange();
    }
    /**
     * Get nested property from state
     */
    getNestedState(path) {
        const keys = path.split('.');
        let current = this.state;
        for (const key of keys) {
            current = current[key];
            if (current === undefined)
                return undefined;
        }
        return current;
    }
    /**
     * Increment global block stats
     */
    async incrementGlobalBlockStats(count = 1) {
        const today = new Date().toISOString().slice(0, 10);
        const stats = this.state.globalBlockStats;
        // Reset today's count if date changed
        if (stats.lastBlockedDate !== today) {
            stats.blockedToday = 0;
            stats.lastBlockedDate = today;
        }
        stats.totalBlocked += count;
        stats.blockedToday += count;
        // Update display values
        this.state.blockedCount = stats.blockedToday;
        this.state.totalBlocked = stats.totalBlocked;
        await this.savePopupLocalState();
        this.notifyStateChange();
    }
    /**
     * Profile management methods
     */
    validateProfile(profileData, isNew = false) {
        const errors = [];
        if (!profileData.profileName?.trim()) {
            errors.push('Profile name is required');
        }
        if (profileData.profileName && profileData.profileName.length > 50) {
            errors.push('Profile name must be 50 characters or less');
        }
        if (isNew && this.state.profiles.find(p => p.profileName === profileData.profileName)) {
            errors.push('Profile name already exists');
        }
        return {
            isValid: errors.length === 0,
            errors
        };
    }
    getProfile(profileName) {
        return this.state.profiles.find(p => p.profileName === profileName);
    }
    toggleProfileEnabled(profileName) {
        const profile = this.getProfile(profileName);
        if (profile) {
            profile.isEnabled = !profile.isEnabled;
            this.notifyStateChange();
        }
    }
    createProfile(profileData) {
        const validation = this.validateProfile(profileData, true);
        if (!validation.isValid) {
            throw new Error(validation.errors.join(', '));
        }
        const newProfile = {
            profileName: profileData.profileName.trim(),
            isEnabled: profileData.isEnabled ?? true,
            whitelistTags: profileData.whitelistTags || [],
            blacklistTags: profileData.blacklistTags || [],
            allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
            colour: profileData.colour || '#ff9823'
        };
        this.state.profiles.push(newProfile);
        this.notifyStateChange();
    }
    updateProfile(profileName, profileData) {
        const profileIndex = this.state.profiles.findIndex(p => p.profileName === profileName);
        if (profileIndex === -1) {
            throw new Error('Profile not found');
        }
        const validation = this.validateProfile(profileData);
        if (!validation.isValid) {
            throw new Error(validation.errors.join(', '));
        }
        // Update the profile in the array
        this.state.profiles[profileIndex] = {
            ...this.state.profiles[profileIndex],
            profileName: profileData.profileName.trim(),
            isEnabled: profileData.isEnabled ?? true,
            whitelistTags: profileData.whitelistTags || [],
            blacklistTags: profileData.blacklistTags || [],
            allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
            colour: profileData.colour || '#ff9823'
        };
        this.notifyStateChange();
    }
    deleteProfile(profileName) {
        const profileIndex = this.state.profiles.findIndex(p => p.profileName === profileName);
        if (profileIndex === -1) {
            throw new Error('Profile not found');
        }
        if (this.state.profiles.length <= 1) {
            throw new Error('Cannot delete the last profile');
        }
        this.state.profiles.splice(profileIndex, 1);
        this.notifyStateChange();
    }
    /**
     * Subscribe to state changes
     */
    onStateChange(callback) {
        this.changeCallbacks.push(callback);
        // Return unsubscribe function
        return () => {
            const index = this.changeCallbacks.indexOf(callback);
            if (index > -1) {
                this.changeCallbacks.splice(index, 1);
            }
        };
    }
    /**
     * Notify all subscribers of state changes
     */
    notifyStateChange() {
        const currentState = { ...this.state };
        this.changeCallbacks.forEach(callback => {
            try {
                callback(currentState);
            }
            catch (error) {
                console.error('Error in state change callback:', error);
            }
        });
    }
    /**
     * Clean up resources
     */
    destroy() {
        this.changeCallbacks = [];
    }
}
export default PopupStateManager;
