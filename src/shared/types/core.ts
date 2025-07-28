/**
 * Core data types for the Topaz extension
 * Contains fundamental data structures and state interfaces
 */

export interface Profile {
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

// Shared state managed by background and used across contexts
export interface SharedState {
  extensionEnabled: boolean;
  profiles: Profile[];
  showBlockCounter: boolean;
}

// Legacy interface for compatibility during migration
export interface ExtensionState extends SharedState {
  isPowerUserMode: boolean;
  customizationToggle: boolean;
}

// Popup-specific state managed locally by popup
export interface PopupLocalState {
  isPowerUserMode: boolean;
  customizationToggle: boolean;
  globalBlockStats: GlobalBlockStats;
}

// Complete popup state including UI states
export interface PopupState extends PopupLocalState {
  // Extension state (shared)
  isExtensionEnabled: boolean;
  profiles: Profile[];
  showBlockCounter: boolean;
  
  // UI state
  currentView: 'main' | 'edit' | 'settings';
  isEditMode: boolean;
  activeTab: 'whitelist' | 'blacklist';
  
  // Profile editing
  editingProfile: string | null;
  tempProfileData: TempProfileData;
  
  // Statistics
  blockedCount: number;
  totalBlocked: number;
  
  // UI helpers
  isLoading: boolean;
  error: string | null;
}

export interface TempProfileData {
  profileName: string;
  colour: string;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  isEnabled: boolean;
  originalData: Profile | null;
}

export interface GlobalBlockStats {
  totalBlocked: number;
  blockedToday: number;
  lastBlockedDate: string;
}

export interface InternalState extends SharedState {
  tabUrls: Map<number, string>;
  tabCooldownMap: Map<number, number>;
}