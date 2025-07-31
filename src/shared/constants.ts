// --- Message Types ---
export const MESSAGE_TYPES = {
  // Core extension control
  EXTENSION_TOGGLED: "EXTENSION_TOGGLED",
  DISABLE: "DISABLE",
  ENABLE: "ENABLE",
  
  // Grid analysis flow
  ANALYZE_GRID_STRUCTURE: "ANALYZE_GRID_STRUCTURE",
  CHECK_ANALYSIS_REQUIRED: "CHECK_ANALYSIS_REQUIRED",
  HIDE_GRID_CHILDREN: "HIDE_GRID_CHILDREN",
  
  // Content management
  CONTENT_BLOCKED: "CONTENT_BLOCKED",
  GRID_CHILDREN_BLOCKED: "GRID_CHILDREN_BLOCKED",
  STOP_OBSERVING: "STOP_OBSERVING",
  UNHIDE_ELEMENT: "UNHIDE_ELEMENT",
  RESTORE_ALL_ELEMENTS: "RESTORE_ALL_ELEMENTS",
  GET_HIDDEN_ELEMENTS: "GET_HIDDEN_ELEMENTS",
  
  // Settings management (Simple Mode UI)
  GET_SITE_SETTINGS: "GET_SITE_SETTINGS",
  UPDATE_CUSTOM_LISTS: "UPDATE_CUSTOM_LISTS",
  GET_CONFIG: "GET_CONFIG",
  GET_TOAST_ENABLED: "GET_TOAST_ENABLED",
  GET_USER_SETTINGS: "GET_USER_SETTINGS",
  UPDATE_USER_SETTINGS: "UPDATE_USER_SETTINGS",
  GET_EXTENSION_STATE: "GET_EXTENSION_STATE",
  GET_BLOCK_STATS: "GET_BLOCK_STATS",
  
  // Navigation
  URL_CHANGED: "URL_CHANGED",
  
  // Communication
  POPUP_OPENED: "POPUP_OPENED",
  
  // Error handling
  ERROR: "ERROR",
} as const;

// --- Internal Event Bus Events ---
export const EVENTS = {
  // Configuration events
  CONFIG_UPDATED: 'config:updated',
  CONFIG_RESET: 'config:reset',
  
  // Grid events
  GRIDS_DETECTED: 'grids:detected',
  GRIDS_UPDATED: 'grids:updated',
  GRID_CHILDREN_HIDDEN: 'grids:children-hidden',
  
  // DOM events
  DOM_MUTATED: 'dom:mutated',
  DOM_READY: 'dom:ready',
  
  // Navigation events
  NAVIGATION_START: 'navigation:start',
  NAVIGATION_COMPLETE: 'navigation:complete',
  
  // Extension state events
  EXTENSION_ENABLED: 'extension:enabled',
  EXTENSION_DISABLED: 'extension:disabled',
  
  // Analysis events
  ANALYSIS_REQUESTED: 'analysis:requested',
  ANALYSIS_COMPLETE: 'analysis:complete',
  
  // UI events
  NOTIFICATION_SHOW: 'notification:show',
  NOTIFICATION_UPDATE: 'notification:update',
  NOTIFICATION_HIDE: 'notification:hide',
  
  // Message events
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_SENT: 'message:sent',
  
  // Background-specific events
  STATE_CHANGED: 'state:changed',
} as const;

// --- UI Constants ---
export const HIDING_METHODS = {
  DISPLAY: "display",
  HEIGHT: "height",
  HIGHLIGHTING: "highlighting"
} as const;

export const CSS_CLASSES = {
  BLURRED: "topaz-element-blurred",
  COLLAPSED: "topaz-collapsed-element",
  HIDING_ANIMATION: "topaz-hiding-animation",
  INSTANT_HIDE: "topaz-instant-hide",
  NOTIFICATION: "topaz-notification",
  NOTIFICATION_VISIBLE: "topaz-notification-visible",
  NOTIFICATION_HIDING: "topaz-notification-hiding",
  NOTIFICATION_FADED: "topaz-notification-faded",
  NOTIFICATION_COUNTER_POP: "topaz-notification-counter-pop",
  NOTIFICATION_ERROR: "topaz-notification-error",
  NOTIFICATION_ERROR_TITLE: "topaz-notification-error-title",
  NOTIFICATION_ERROR_MESSAGE: "topaz-notification-error-message"
} as const;

export const DATA_ATTRIBUTES = {
  BLUR_ID: "data-topaz-blur-id",
  STATE: "data-topaz-state"
} as const;

export const ELEMENT_STATES = {
  HIDDEN: "hidden",
  FLAGGED: "flagged"
} as const;

// --- Timing Constants ---
export const TIMINGS = {
  MUTATION_DEBOUNCE: 500,
  ANALYSIS_TIMEOUT: 3000,
  NOTIFICATION_DISPLAY: 5000,
  NOTIFICATION_FADE: 2500,
  COUNTER_ANIMATION_SHORT: 400,
  COUNTER_ANIMATION_LONG: 800
} as const;

// --- Grid Detection Constants ---
export const GRID_VALIDATION = {
  MIN_CHILDREN: 2,
  MIN_TEXT_LENGTH: 10,
  MIN_SIMILAR_ITEMS: 3,
  MAX_CARD_DEPTH: 15,
  CLUSTER_SCORE_CAP: 10,
  VIEWPORT_WIDTH_THRESHOLD: 0.9
} as const;

// --- DOM Elements to Ignore ---
export const HARDCODED_TAGS_TO_IGNORE = new Set([
  "SCRIPT", "STYLE", "LINK", "NOSCRIPT", "META", "TITLE"
]);

export const SIMPLE_CONTENT_TAGS = new Set([
  "P", "SPAN", "A", "LI", "H1", "H2", "H3", "H4", "H5", "H6",
  "EM", "STRONG", "I", "B", "U", "SUB", "SUP", "CODE", "IMG"
]);

// --- Storage Keys ---
export const STORAGE_KEYS = {
  EXTENSION_ENABLED: "topaz_extensionEnabled",
  PROFILES: "topaz_profiles",
  VERSION: "topaz_version",
} as const;

// --- Default Profiles ---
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
  {
    profileName: "Twitter Default",
    isEnabled: true,
    isDefault: true,
    whitelistTags: [],
    blacklistTags: ["politics", "drama", "outrage"],
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ["twitter.com", "x.com"],
  },
  {
    profileName: "LinkedIn Default",
    isEnabled: true,
    isDefault: true,
    whitelistTags: [],
    blacklistTags: ["influencer", "thought leader", "humble brag", "self-promotion"],
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ["linkedin.com"],
  },
  {
    profileName: "Reddit Default",
    isEnabled: true,
    isDefault: true,
    whitelistTags: [],
    blacklistTags: ["drama", "rant", "unpopular opinion", "nsfw"],
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ["reddit.com"],
  },
];