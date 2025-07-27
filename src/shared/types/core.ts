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

export interface ExtensionState {
  extensionEnabled: boolean;
  profiles: Profile[];
  isPowerUserMode: boolean;
  customizationToggle: boolean;
  showBlockCounter: boolean;
}

export interface GlobalBlockStats {
  totalBlocked: number;
  blockedToday: number;
  lastBlockedDate: string;
}

export interface InternalState extends ExtensionState {
  tabUrls: Map<number, string>;
  tabCooldownMap: Map<number, number>;
  globalBlockStats: GlobalBlockStats;
}