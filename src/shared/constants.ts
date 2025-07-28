/**
 * Shared constants for Topaz extension
 * Used by both popup and background scripts
 */

// Re-export types from organized types folder
export type {
  Profile,
  ExtensionState,
  MessageResponse,
  GridChild,
  GridData,
  GridStructure,
  GlobalBlockStats,
  InternalState,
  MessageHandler,
  EventCallback,
  UnsubscribeFunction,
  ContentEventCallback,
  TabInfo,
  SiteConfig,
  ConfigData,
  ApiRequest,
  ApiResponse,
  PopupState
} from './types/index.js';

// Chrome runtime message types (used by popup and background scripts)
export const MESSAGE_TYPES = {
  // Grid analysis (background ↔ content communication)
  ANALYZE_GRID_STRUCTURE: 'ANALYZE_GRID_STRUCTURE',
  CHECK_ANALYSIS_REQUIRED: 'CHECK_ANALYSIS_REQUIRED',
  HIDE_GRID_CHILDREN: 'HIDE_GRID_CHILDREN',
  GRID_CHILDREN_BLOCKED: 'GRID_CHILDREN_BLOCKED',

  // Content blocking (popup ↔ background ↔ content)
  CONTENT_BLOCKED: 'CONTENT_BLOCKED',
  UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
  RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS',

  // Extension state (popup ↔ background ↔ content)
  EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
  GET_EXTENSION_STATE: 'GET_EXTENSION_STATE',
  ENABLE: 'ENABLE',
  DISABLE: 'DISABLE',
  URL_CHANGED: 'URL_CHANGED',
  
  // Error handling
  ERROR: 'ERROR',
  
  // Profile management (popup ↔ background)
  GET_PROFILE_DATA: 'GET_PROFILE_DATA',
  ACCUMULATE_PROFILE_DATA: 'ACCUMULATE_PROFILE_DATA',
  
  // User settings (popup ↔ background)
  GET_USER_SETTINGS: 'GET_USER_SETTINGS',
  UPDATE_USER_SETTINGS: 'UPDATE_USER_SETTINGS',
  GET_TOAST_ENABLED: 'GET_TOAST_ENABLED',
  
  // Heartbeat (popup ↔ background)
  HEARTBEAT_PING: 'HEARTBEAT_PING',
  HEARTBEAT_PONG: 'HEARTBEAT_PONG',
  
  // Block stats (popup ↔ background)
  GET_BLOCK_STATS: 'GET_BLOCK_STATS',
} as const;

export type MessageType = typeof MESSAGE_TYPES[keyof typeof MESSAGE_TYPES];
export type BackgroundEventType = typeof BACKGROUND_EVENTS[keyof typeof BACKGROUND_EVENTS];

// Background EventBus events
export const BACKGROUND_EVENTS = {
  // State events
  STATE_CHANGED: 'state:changed',
  EXTENSION_ENABLED: 'extension:enabled',
  EXTENSION_DISABLED: 'extension:disabled',

  // Tab events
  TAB_REMOVED: 'tab:removed',
  TAB_ACTIVATED: 'tab:activated',
  TAB_READY: 'tab:ready',

  // Storage events
  STORAGE_CHANGED: 'storage:changed',

  // Analysis events
  GRID_ANALYSIS_REQUEST: 'analysis:gridRequest',
  GRID_ANALYSIS_COMPLETE: 'analysis:gridComplete',

  // Heartbeat events
  POPUP_OPENED: 'popup:opened',
  POPUP_CLOSED: 'popup:closed',
  HEARTBEAT_MONITORING_STARTED: 'heartbeat:monitoringStarted',
  HEARTBEAT_MONITORING_STOPPED: 'heartbeat:monitoringStopped',

  // Message events
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_SEND: 'message:send'
};


// Storage keys
export const STORAGE_KEYS = {
  EXTENSION_ENABLED: 'extensionEnabled',
  PROFILES: 'profiles',
  POPUP_SETTINGS: 'popupSettings',
  CONTENT_SETTINGS: 'contentSettings'
};

export const CONFIG = {
  STAGING_WEBSITE: 'https://my.topazblock.com',
  ALLOWED_WEBSITES: ['youtube.com', 'twitter.com', 'x.com', "linkedin.com", "reddit.com"],
  TAB_ENABLE_MAX_RETRIES: 10,
  TAB_ENABLE_RETRY_DELAY: 500
};

export const DEFAULT_TAGS = {
  'youtube.com': {
    defaultWhitelist: [],
    defaultBlacklist: ['anything with very little long term value to a user', 'clickbait/exaggerated titles','TV/movie clips', 'brainrot', 'youtube shorts', 'youtube playables', 'shorts', 'playables']
  },
  'twitter.com': {
    defaultWhitelist: [],
    defaultBlacklist: ['drama', 'controversy', 'spam', 'nsfw', 'politics', 'hate speech', 'racism', 'low quality content']
  },
  'x.com': {
    defaultWhitelist: ['educational'],
    defaultBlacklist: ['spam', 'nsfw', 'politics', 'hate speech', 'racism', 'low quality content']
  },
  'linkedin.com': {
    defaultWhitelist: ['professional', 'career', 'networking', 'industry'],
    defaultBlacklist: ['personal', 'political', 'controversial', 'word soup', 'anything with little long term value to a user']
  },
  'reddit.com': {
    defaultWhitelist: ['educational', 'informative', 'discussion'],
    defaultBlacklist: ['memes', 'drama', 'toxic', 'nsfw', 'shitposts']
  }
};

// Default profiles for new installations
export const DEFAULT_PROFILES = [
  {
    profileName: "YouTube",
    whitelistTags: DEFAULT_TAGS['youtube.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['youtube.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['youtube.com'],
    isEnabled: true,
    colour: "#ff0000",
    isDefault: true
  },
  {
    profileName: "Twitter",
    whitelistTags: DEFAULT_TAGS['twitter.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['twitter.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['twitter.com', 'x.com'],
    isEnabled: true,
    colour: "#1da1f2",
    isDefault: true
  },
  {
    profileName: "LinkedIn",
    whitelistTags: DEFAULT_TAGS['linkedin.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['linkedin.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['linkedin.com'],
    isEnabled: true,
    colour: "#0077b5",
    isDefault: true
  },
  {
    profileName: "Reddit",
    whitelistTags: DEFAULT_TAGS['reddit.com'].defaultWhitelist,
    blacklistTags: DEFAULT_TAGS['reddit.com'].defaultBlacklist,
    customWhitelist: [],
    customBlacklist: [],
    allowedWebsites: ['reddit.com'],
    isEnabled: true,
    colour: "#ff4500",
    isDefault: true
  }
];

// API endpoints
export const API_ENDPOINTS = {
  BASE_URL: 'https://my.topazblock.com',
  FETCH_DISTRACTING_CHUNKS: '/fetch_distracting_chunks',
  FETCH_SEARCH_RESULTS: '/fetch_search_results'
};

export const API_CONFIG = {
  GRID_CHUNK_SIZE: 3000000000
}


 