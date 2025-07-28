// @ts-nocheck - Chrome extension popup using global window objects
/**
 * Global State Management for Popup
 * Combined PopupStateManager and state interface for Chrome extension compatibility
 */

// Storage keys (copied from constants to avoid import issues)
const STORAGE_KEYS = {
  EXTENSION_ENABLED: 'extensionEnabled',
  PROFILES: 'profiles',
  POPUP_SETTINGS: 'popupSettings',
  CONTENT_SETTINGS: 'contentSettings'
};

// Interface definitions - State.ts is the single source of truth for all state

interface Profile {
  profileName: string;
  whitelistTags: string[];
  blacklistTags: string[];
  customWhitelist?: string[];
  customBlacklist?: string[];
  allowedWebsites: string[];
  isEnabled: boolean;
  colour: string;
  isDefault?: boolean;
}

interface GlobalBlockStats {
  totalBlocked: number;
  blockedToday: number;
  lastBlockedDate: string;
}

interface TempProfileData {
  profileName: string;
  colour: string;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  isEnabled: boolean;
  originalData: Profile | null;
}

interface PopupLocalState {
  isPowerUserMode: boolean;
  customizationToggle: boolean;
  globalBlockStats: GlobalBlockStats;
}

interface PopupState extends PopupLocalState {
  // Extension state (shared)
  isExtensionEnabled: boolean;
  profiles: Profile[];
  showBlockCounter: boolean;
  
  // UI state (popup-local)
  currentView: 'main' | 'edit' | 'settings';
  isEditMode: boolean;
  activeTab: 'whitelist' | 'blacklist';
  
  // Profile editing (temporary state)
  editingProfile: string | null;
  tempProfileData: TempProfileData;
  
  // Statistics (derived from popup-local state)
  blockedCount: number;
  totalBlocked: number;
  
  // UI helpers (popup-local)
  isLoading: boolean;
  error: string | null;
}

interface PopupStateChangeCallback {
  (state: PopupState): void;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

interface AppStateOperations {
  state: PopupState;
  updateState: (changes: Partial<PopupState>) => void;
  setNestedState: (path: string, value: any) => void;
  getNestedState: (path: string) => any;
  createProfile: (profileData: Partial<Profile>) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (profileName: string, profileData: Partial<Profile>) => Promise<{ success: boolean; error?: string }>;
  deleteProfile: (profileName: string) => Promise<{ success: boolean; error?: string }>;
  validateProfile: (profileData: Partial<Profile>, isNew?: boolean) => ValidationResult;
  getProfile: (profileName: string) => Profile | undefined;
  toggleProfileEnabled: (profileName: string) => Promise<{ success: boolean; error?: string }>;
  initialize: () => Promise<void>;
  updateSharedState: (sharedState: any) => void;
  getSignificantChanges: () => boolean;
}

/**
 * PopupStateManager - Manages popup-specific state with Chrome storage persistence
 */
class PopupStateManager {
  constructor() {
    this.state = this.getInitialState();
    this.changeCallbacks = [];
    this.initialSnapshot = null; // Snapshot taken when popup opens
    this.hasSignificantChanges = false; // Flag for tab refresh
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
      // Take initial snapshot after loading state for change detection
      this.takeInitialSnapshot();
    } catch (error) {
      console.error('Failed to initialize PopupStateManager:', error);
      // Continue with default state
      this.takeInitialSnapshot();
    }
  }
  
  /**
   * Take a snapshot of significant state for change detection
   */
  takeInitialSnapshot() {
    this.initialSnapshot = {
      // Significant changes that require tab refresh
      profiles: JSON.parse(JSON.stringify(this.state.profiles)),
      isExtensionEnabled: this.state.isExtensionEnabled,
      customizationToggle: this.state.customizationToggle,
      isPowerUserMode: this.state.isPowerUserMode
    };
    this.hasSignificantChanges = false;
    console.log('[POPUP-STATE] Initial snapshot taken:', this.initialSnapshot);
  }
  
  /**
   * Check if there have been significant changes since popup opened
   */
  checkForSignificantChanges() {
    if (!this.initialSnapshot) {
      return false;
    }
    
    const currentState = {
      profiles: this.state.profiles,
      isExtensionEnabled: this.state.isExtensionEnabled,
      customizationToggle: this.state.customizationToggle,
      isPowerUserMode: this.state.isPowerUserMode
    };
    
    // Check for significant changes
    const changes = {
      extensionToggled: currentState.isExtensionEnabled !== this.initialSnapshot.isExtensionEnabled,
      customizationChanged: currentState.customizationToggle !== this.initialSnapshot.customizationToggle,
      powerUserModeChanged: currentState.isPowerUserMode !== this.initialSnapshot.isPowerUserMode,
      profilesChanged: JSON.stringify(currentState.profiles) !== JSON.stringify(this.initialSnapshot.profiles)
    };
    
    const hasChanges = changes.extensionToggled || changes.customizationChanged || 
                      changes.powerUserModeChanged || changes.profilesChanged;
    
    if (hasChanges !== this.hasSignificantChanges) {
      console.log('[POPUP-STATE] Significant changes detected:', changes);
      this.hasSignificantChanges = hasChanges;
    }
    
    return hasChanges;
  }
  
  /**
   * Get the current significant changes status
   */
  getSignificantChanges() {
    return this.checkForSignificantChanges();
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
      } else {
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

    } catch (error) {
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

    } catch (error) {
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
      // Check for significant changes after state update
      this.checkForSignificantChanges();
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
      if (!current[keys[i]]) current[keys[i]] = {};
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
      if (current === undefined) return undefined;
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
   * Profile management methods - State.ts is the single source of truth
   * These methods modify local state and delegate background persistence to background-api.ts
   */
  validateProfile(profileData: Partial<Profile>, isNew: boolean = false): ValidationResult {
    const errors: string[] = [];
    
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

  getProfile(profileName: string): Profile | undefined {
    return this.state.profiles.find(p => p.profileName === profileName);
  }

  async createProfile(profileData: Partial<Profile>): Promise<{ success: boolean; error?: string }> {
    try {
      const validation = this.validateProfile(profileData, true);
      if (!validation.isValid) {
        return { success: false, error: validation.errors.join(', ') };
      }
      
      const newProfile: Profile = {
        profileName: profileData.profileName!.trim(),
        isEnabled: profileData.isEnabled ?? true,
        whitelistTags: profileData.whitelistTags || [],
        blacklistTags: profileData.blacklistTags || [],
        customWhitelist: profileData.customWhitelist,
        customBlacklist: profileData.customBlacklist,
        allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
        colour: profileData.colour || '#ff9823',
        isDefault: profileData.isDefault
      };
      
      // Update local state first
      this.state.profiles.push(newProfile);
      this.checkForSignificantChanges();
      this.notifyStateChange();
      
      // Persist to background
      if (window.backgroundAPI) {
        const result = await window.backgroundAPI.saveProfiles(this.state.profiles);
        if (!result.success) {
          // Rollback local state on failure
          this.state.profiles.pop();
          this.notifyStateChange();
          return { success: false, error: result.error || 'Failed to save to background' };
        }
      }
      
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async updateProfile(profileName: string, profileData: Partial<Profile>): Promise<{ success: boolean; error?: string }> {
    try {
      const profileIndex = this.state.profiles.findIndex(p => p.profileName === profileName);
      if (profileIndex === -1) {
        return { success: false, error: 'Profile not found' };
      }
      
      const validation = this.validateProfile(profileData, false);
      if (!validation.isValid) {
        return { success: false, error: validation.errors.join(', ') };
      }
      
      // Store original for rollback
      const originalProfile = { ...this.state.profiles[profileIndex] };
      
      // Update local state first
      this.state.profiles[profileIndex] = {
        ...this.state.profiles[profileIndex],
        profileName: profileData.profileName!.trim(),
        isEnabled: profileData.isEnabled ?? this.state.profiles[profileIndex].isEnabled,
        whitelistTags: profileData.whitelistTags || this.state.profiles[profileIndex].whitelistTags,
        blacklistTags: profileData.blacklistTags || this.state.profiles[profileIndex].blacklistTags,
        customWhitelist: profileData.customWhitelist,
        customBlacklist: profileData.customBlacklist,
        allowedWebsites: profileData.allowedWebsites || this.state.profiles[profileIndex].allowedWebsites,
        colour: profileData.colour || this.state.profiles[profileIndex].colour,
        isDefault: profileData.isDefault ?? this.state.profiles[profileIndex].isDefault
      };
      this.checkForSignificantChanges();
      this.notifyStateChange();
      
      // Persist to background
      if (window.backgroundAPI) {
        const result = await window.backgroundAPI.saveProfiles(this.state.profiles);
        if (!result.success) {
          // Rollback local state on failure
          this.state.profiles[profileIndex] = originalProfile;
          this.notifyStateChange();
          return { success: false, error: result.error || 'Failed to save to background' };
        }
      }
      
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async deleteProfile(profileName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const profileIndex = this.state.profiles.findIndex(p => p.profileName === profileName);
      if (profileIndex === -1) {
        return { success: false, error: 'Profile not found' };
      }
      
      if (this.state.profiles.length <= 1) {
        return { success: false, error: 'Cannot delete the last profile' };
      }
      
      // Store original for rollback
      const deletedProfile = { ...this.state.profiles[profileIndex] };
      
      // Update local state first
      this.state.profiles.splice(profileIndex, 1);
      this.checkForSignificantChanges();
      this.notifyStateChange();
      
      // Persist to background
      if (window.backgroundAPI) {
        const result = await window.backgroundAPI.saveProfiles(this.state.profiles);
        if (!result.success) {
          // Rollback local state on failure
          this.state.profiles.splice(profileIndex, 0, deletedProfile);
          this.notifyStateChange();
          return { success: false, error: result.error || 'Failed to save to background' };
        }
      }
      
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async toggleProfileEnabled(profileName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.getProfile(profileName);
      if (!profile) {
        return { success: false, error: 'Profile not found' };
      }
      
      // Store original for rollback
      const originalEnabled = profile.isEnabled;
      
      // Update local state first
      profile.isEnabled = !profile.isEnabled;
      this.checkForSignificantChanges();
      this.notifyStateChange();
      
      // Persist to background
      if (window.backgroundAPI) {
        const result = await window.backgroundAPI.saveProfiles(this.state.profiles);
        if (!result.success) {
          // Rollback local state on failure
          profile.isEnabled = originalEnabled;
          this.notifyStateChange();
          return { success: false, error: result.error || 'Failed to save to background' };
        }
      }
      
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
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
      } catch (error) {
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

// Create the state manager instance
const stateManager = new PopupStateManager();

// Create the app state operations object for backwards compatibility
const appState = {
  get state() {
    return stateManager.getState();
  },

  updateState(changes) {
    stateManager.updateState(changes);
    // Render UI if available
    if (window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
  },

  setNestedState(path, value) {
    stateManager.setNestedState(path, value);
    // Render UI if available
    if (window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
  },

  getNestedState(path) {
    return stateManager.getNestedState(path);
  },

  async createProfile(profileData: Partial<Profile>) {
    const result = await stateManager.createProfile(profileData);
    if (result.success && window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
    return result;
  },

  async updateProfile(profileName: string, profileData: Partial<Profile>) {
    const result = await stateManager.updateProfile(profileName, profileData);
    if (result.success && window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
    return result;
  },

  async deleteProfile(profileName: string) {
    const result = await stateManager.deleteProfile(profileName);
    if (result.success && window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
    return result;
  },

  validateProfile(profileData: Partial<Profile>, isNew?: boolean) {
    return stateManager.validateProfile(profileData, isNew);
  },

  getProfile(profileName: string) {
    return stateManager.getProfile(profileName);
  },

  async toggleProfileEnabled(profileName: string) {
    const result = await stateManager.toggleProfileEnabled(profileName);
    if (result.success && window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
    return result;
  },

  async initialize() {
    await stateManager.initialize();
  },

  updateSharedState(sharedState) {
    stateManager.updateSharedState(sharedState);
  },
  
  getSignificantChanges() {
    return stateManager.getSignificantChanges();
  }
};

// Subscribe to state changes to trigger UI updates
stateManager.onStateChange(() => {
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
});

// Add to window for global access in popup
// @ts-ignore - Global window assignment for Chrome extension popup  
window.appState = appState;