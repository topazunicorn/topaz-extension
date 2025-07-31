// The Profile remains the core data structure, ready for future expansion.
export interface Profile {
  profileName: string;
  isEnabled: boolean;
  isDefault: boolean;
  whitelistTags: string[];
  blacklistTags: string[];
  customWhitelist: string[];
  customBlacklist: string[];
  allowedWebsites: string[];
}

// The complete, persistent state managed by the background script.
export interface ExtensionState {
  extensionEnabled: boolean;
  profiles: Profile[];
}

// This is a "view model" type used for communication with the simple popup UI.
// It represents the combined rules from a single default profile.
// "Simple Mode" types - what the popup sees
export interface SiteSettings {
  defaultWhitelist: string[];
  defaultBlacklist: string[];
  customWhitelist: string[];
  customBlacklist: string[];
}

// UI-related types
export type HidingMethod = 'display' | 'height' | 'highlighting';
