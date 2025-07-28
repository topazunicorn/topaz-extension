// @ts-nocheck - Chrome extension popup using global window objects
/**
 * Global State Management for Popup
 * Centralized state management with type safety
 */

// Profile interface - duplicated for popup compatibility
interface Profile {
  profileName: string;
  isEnabled: boolean;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  colour: string;
  isDefault?: boolean;
}

// Interface for popup application state
interface PopupAppState {
  // Extension state
  isExtensionEnabled: boolean;
  isPowerUserMode: boolean;
  
  // User settings
  isCustomizationEnabled: boolean;
  showBlockCounter: boolean;
  
  // UI state
  currentView: 'main' | 'edit' | 'settings';
  isEditMode: boolean;
  activeTab: 'whitelist' | 'blacklist';
  
  // Profile data
  profiles: Profile[];
  editingProfile: string | null;
  tempProfileData: TempProfileData;
  
  // Statistics
  blockedCount: number;
  totalBlocked: number;
  
  // UI helpers
  isLoading: boolean;
  error: string | null;
}

// Interface for temporary profile data during editing
interface TempProfileData {
  profileName: string;
  colour: string;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  isEnabled: boolean;
  originalData: Profile | null;
}

// Interface for profile validation result
interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Interface for app state operations
interface AppStateOperations {
  state: PopupAppState;
  updateState: (changes: Partial<PopupAppState>) => void;
  setNestedState: (path: string, value: any) => void;
  getNestedState: (path: string) => any;
  createProfile: (profileData: Partial<Profile>) => void;
  updateProfile: (profileName: string, profileData: Partial<Profile>) => void;
  deleteProfile: (profileName: string) => void;
  validateProfile: (profileData: Partial<Profile>, isNew?: boolean) => ValidationResult;
  getProfile: (profileName: string) => Profile | undefined;
  toggleProfileEnabled: (profileName: string) => void;
}

// Initial state
const state: PopupAppState = {
  // Extension state
  isExtensionEnabled: true,
  isPowerUserMode: false,
  
  // User settings
  isCustomizationEnabled: false, // Default to disabled (matches StateManager default)
  showBlockCounter: true, // Default to enabled
  
  // UI state
  currentView: 'main', // 'main' | 'edit' | 'settings'
  isEditMode: false,
  activeTab: 'blacklist', // 'whitelist' | 'blacklist'
  
  profiles: [], // Array of profile objects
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
  
  // Stats
  blockedCount: 0,
  totalBlocked: 0,
  
  // UI helpers
  isLoading: false,
  error: null
};

// Simple state update function
function updateState(changes: Partial<PopupAppState>): void {
  Object.assign(state, changes);
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

// Helper functions to get/set nested properties
function setNestedState(path: string, value: any): void {
  const keys = path.split('.');
  let current: any = state;
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]]) current[keys[i]] = {};
    current = current[keys[i]];
  }
  
  current[keys[keys.length - 1]] = value;
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function getNestedState(path: string): any {
  const keys = path.split('.');
  let current: any = state;
  
  for (const key of keys) {
    current = current[key];
    if (current === undefined) return undefined;
  }
  
  return current;
}

// Profile management helpers - updated to work with array structure
function validateProfile(profileData: Partial<Profile>, isNew: boolean = false): ValidationResult {
  const errors: string[] = [];
  
  if (!profileData.profileName?.trim()) {
    errors.push('Profile name is required');
  }
  
  if (profileData.profileName && profileData.profileName.length > 50) {
    errors.push('Profile name must be 50 characters or less');
  }
  
  if (isNew && state.profiles.find(p => p.profileName === profileData.profileName)) {
    errors.push('Profile name already exists');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

function createProfile(profileData: Partial<Profile>): void {
  const validation = validateProfile(profileData, true);
  if (!validation.isValid) {
    throw new Error(validation.errors.join(', '));
  }
  
  const newProfile: Profile = {
    profileName: profileData.profileName!.trim(),
    isEnabled: profileData.isEnabled ?? true,
    whitelistTags: profileData.whitelistTags || [],
    blacklistTags: profileData.blacklistTags || [],
    allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
    colour: profileData.colour || '#ff9823'
  };
  
  state.profiles.push(newProfile);
  
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function updateProfile(profileName: string, profileData: Partial<Profile>): void {
  const profileIndex = state.profiles.findIndex(p => p.profileName === profileName);
  if (profileIndex === -1) {
    throw new Error('Profile not found');
  }
  
  const validation = validateProfile(profileData);
  if (!validation.isValid) {
    throw new Error(validation.errors.join(', '));
  }
  
  // Update the profile in the array
  state.profiles[profileIndex] = {
    profileName: profileData.profileName!.trim(),
    isEnabled: profileData.isEnabled ?? true,
    whitelistTags: profileData.whitelistTags || [],
    blacklistTags: profileData.blacklistTags || [],
    allowedWebsites: profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
    colour: profileData.colour || '#ff9823'
  };
  
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function deleteProfile(profileName: string): void {
  const profileIndex = state.profiles.findIndex(p => p.profileName === profileName);
  if (profileIndex === -1) {
    throw new Error('Profile not found');
  }
  
  if (state.profiles.length <= 1) {
    throw new Error('Cannot delete the last profile');
  }
  
  state.profiles.splice(profileIndex, 1);
  
  // Render UI if available
  if (window.ui && window.ui.renderCurrentView) {
    window.ui.renderCurrentView();
  }
}

function getProfile(profileName: string): Profile | undefined {
  return state.profiles.find(p => p.profileName === profileName);
}

function toggleProfileEnabled(profileName: string): void {
  const profile = getProfile(profileName);
  if (profile) {
    profile.isEnabled = !profile.isEnabled;
    // Render UI if available
    if (window.ui && window.ui.renderCurrentView) {
      window.ui.renderCurrentView();
    }
  }
}

// Export for use in other files
const appState: AppStateOperations = {
  state,
  updateState,
  setNestedState,
  getNestedState,
  createProfile,
  updateProfile,
  deleteProfile,
  validateProfile,
  getProfile,
  toggleProfileEnabled
};

// Add to window for global access in popup

// @ts-ignore - Global window assignment for Chrome extension popup  
window.appState = appState;