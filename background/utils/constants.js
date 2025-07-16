/**
 * Constants for background script modules
 */

// Chrome runtime message types
export const MESSAGE_TYPES = {
  // Grid analysis
  ANALYZE_GRID_STRUCTURE: 'ANALYZE_GRID_STRUCTURE',
  HIDE_GRID_CHILDREN: 'HIDE_GRID_CHILDREN',

  // Content blocking
  CONTENT_BLOCKED: 'CONTENT_BLOCKED',
  UNDO_BLOCK: 'UNDO_BLOCK',
  UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
  RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS',

  // Extension state
  EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
  ENABLE: 'ENABLE',
  DISABLE: 'DISABLE',
  URL_CHANGED: 'URL_CHANGED',

  // Website tags
  GET_TAGS_FOR_WEBSITE: 'GET_TAGS_FOR_WEBSITE',
  SAVE_WEBSITE_TAGS: 'SAVE_WEBSITE_TAGS',
  ACCUMULATE_WEBSITE_TAGS: 'ACCUMULATE_WEBSITE_TAGS',
  CUSTOMIZATION_TOGGLED: 'CUSTOMIZATION_TOGGLED',

  // Heartbeat
  HEARTBEAT_PING: 'HEARTBEAT_PING',
  HEARTBEAT_PONG: 'HEARTBEAT_PONG',

  // COMMENTED OUT: Auth functionality disabled
  // Authentication
  // GET_AUTH_STATE: 'GET_AUTH_STATE',
  // LOGIN: 'LOGIN',
  // LOGOUT: 'LOGOUT',
  // AUTH_STATE_CHANGE: 'AUTH_STATE_CHANGE',
  // MAKE_AUTHENTICATED_REQUEST: 'MAKE_AUTHENTICATED_REQUEST'
};

// Internal EventBus events
export const EVENTS = {
  // State events
  STATE_CHANGED: 'state:changed',
  EXTENSION_ENABLED: 'extension:enabled',
  EXTENSION_DISABLED: 'extension:disabled',
  CUSTOMIZATION_STATE_CHANGED: 'customization:stateChanged',

  // Tab events
  TAB_UPDATED: 'tab:updated',
  TAB_REMOVED: 'tab:removed',
  TAB_ACTIVATED: 'tab:activated',
  TAB_READY: 'tab:ready',
  TAB_URL_CHANGED: 'tab:urlChanged',

  // Config events
  CONFIG_LOADED: 'config:loaded',
  CONFIG_UPDATED: 'config:updated',

  // Storage events
  STORAGE_CHANGED: 'storage:changed',
  STATS_UPDATED: 'stats:updated',

  // COMMENTED OUT: Auth functionality disabled
  // Auth events
  // AUTH_STATE_CHANGED: 'auth:stateChanged',
  // AUTH_LOGIN_SUCCESS: 'auth:loginSuccess',
  // AUTH_LOGOUT_SUCCESS: 'auth:logoutSuccess',

  // Analysis events
  GRID_ANALYSIS_REQUEST: 'analysis:gridRequest',
  GRID_ANALYSIS_COMPLETE: 'analysis:gridComplete',

  // Heartbeat events
  POPUP_OPENED: 'popup:opened',
  POPUP_CLOSED: 'popup:closed',
  HEARTBEAT_MONITORING_STARTED: 'heartbeat:monitoringStarted',
  HEARTBEAT_MONITORING_STOPPED: 'heartbeat:monitoringStopped',
  CHANGES_ACCUMULATED: 'heartbeat:changesAccumulated',
  ACCUMULATED_CHANGES_APPLIED: 'heartbeat:accumulatedChangesApplied',

  // Message events
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_SEND: 'message:send'
};

// Storage keys
export const STORAGE_KEYS = {
  EXTENSION_ENABLED: 'extensionEnabled',
  CUSTOMIZATION_ENABLED: 'customizationEnabled',
  // COMMENTED OUT: Auth functionality disabled
  // IS_AUTHENTICATED: 'isAuthenticated',
  SITE_STATS_PREFIX: 'topaz_stats_',
  GLOBAL_STATS: 'topazGlobalStats',
  WEBSITE_TAGS: 'websiteTags',
  // COMMENTED OUT: Auth functionality disabled
  // AUTH_STATE: 'topaz_auth_state',
  // USER_DATA: 'topaz_user_data'
};

// Configuration
export const CONFIG = {
  STAGING_WEBSITE: 'https://topaz-backend-611481283314.us-west1.run.app',
  ALLOWED_WEBSITES: ['youtube.com', 'twitter.com', 'x.com', "linkedin.com", "reddit.com"],
  TAB_ENABLE_MAX_RETRIES: 10,
  TAB_ENABLE_RETRY_DELAY: 500
};

// Default tags for websites
export const DEFAULT_TAGS = {
  'youtube.com': {
    defaultWhitelist: ['educational', 'tutorial', 'documentary', 'how-to', 'science', 'technology', 'productivity'],
    defaultBlacklist: ['clickbait', 'gossip', 'drama', 'tv/movies clips', 'anything that provides little long term value to a user', 'shorts', 'playables', 'trending', 'essential navigation for youtube']
  },
  'x.com': {
    defaultWhitelist: ['science', 'education', 'professional', 'informative', 'tech'],
    defaultBlacklist: ['drama', 'hate speech', 'racism', 'controversy', 'politics', 'outrage', 'trending', 'viral', 'gossip', 'celebrity', 'essential navigation for twitter (e.g messages)']
  },
  'linkedin.com': {
    defaultWhitelist: ['career', 'professional','networking', 'skills', 'learning', 'business'],
    defaultBlacklist: ['personal', 'political', 'controversial', 'motivational quotes', 'self-promotion', 'humble brag', 'all suggested posts']
  },
  'reddit.com': {
    defaultWhitelist: ['educational', 'informative', 'discussion', 'science', 'technology', 'learning', 'advice'],
    defaultBlacklist: ['memes', 'all promoted posts', 'drama', 'toxic', 'nsfw', 'shitpost', 'cringe', 'controversial']
  }
};

// API endpoints
export const API_ENDPOINTS = {
  BASE_URL: 'https://topaz-backend-611481283314.us-west1.run.app',
  FETCH_DISTRACTING_CHUNKS: '/fetch_distracting_chunks',
  FETCH_SEARCH_RESULTS: '/fetch_search_results'
};
