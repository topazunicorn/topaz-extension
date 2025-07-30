// --- Message Types ---
export const MESSAGE_TYPES = {
  EXTENSION_TOGGLED: "EXTENSION_TOGGLED",
  ANALYZE_GRID_STRUCTURE: "ANALYZE_GRID_STRUCTURE",
  HIDE_GRID_CHILDREN: "HIDE_GRID_CHILDREN",

  // These message types reflect the "Simple Mode" abstraction
  GET_SITE_SETTINGS: "GET_SITE_SETTINGS",
  UPDATE_CUSTOM_LISTS: "UPDATE_CUSTOM_LISTS",

  DISABLE: "DISABLE",
  ENABLE: "ENABLE",
} as const;

export const CONTENT_EVENTS = {
  DOM_MUTATED: 'content:dom-mutated',
} as const;


// --- Storage Keys ---
export const STORAGE_KEYS = {
  EXTENSION_ENABLED: "topaz_extensionEnabled",
  PROFILES: "topaz_profiles", // We keep storing profiles
} as const;

// --- Default Profiles ---
// This constant becomes the blueprint for the initial state.
export const DEFAULT_PROFILES = [
  {
    profileName: "YouTube Default",
    isEnabled: true,
    isDefault: true,
    whitelistTags: [],
    blacklistTags: ["clickbait", "shorts", "youtube shorts", "drama", "pranks"],
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ["youtube.com"],
  },
  // ... other default profiles for twitter, linkedin, etc.
];

export const HARDCODED_TAGS_TO_IGNORE = new Set([
  "SCRIPT", "STYLE", "LINK", "NOSCRIPT", "META", "TITLE"
]);

export const SIMPLE_CONTENT_TAGS = new Set([
  "P", "SPAN", "A", "LI", "H1", "H2", "H3", "H4", "H5", "H6",
  "EM", "STRONG", "I", "B", "U", "SUB", "SUP", "CODE", "IMG"
]);