/**
 * Constants for popup modules
 */

// Chrome runtime message types (shared with background)
export const MESSAGE_TYPES = {
  // Profile management
  GET_PROFILE_DATA: 'GET_PROFILE_DATA',
  ACCUMULATE_PROFILE_DATA: 'ACCUMULATE_PROFILE_DATA',
  
  // Extension state
  EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
  GET_EXTENSION_STATE: 'GET_EXTENSION_STATE',
  
  // Heartbeat
  HEARTBEAT_PING: 'HEARTBEAT_PING',
  HEARTBEAT_PONG: 'HEARTBEAT_PONG',
  
  // Content script communication
  UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
  RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS',
  
  // Grid analysis
  CHECK_ANALYSIS_REQUIRED: 'CHECK_ANALYSIS_REQUIRED'
};

// Internal EventBus events for popup
export const POPUP_EVENTS = {
  // UI events
  UI_INITIALIZE: 'ui:initialize',
  UI_STATIC_INITIALIZED: 'ui:staticInitialized',
  UI_RENDERED: 'ui:rendered',
  UI_REFRESHED: 'ui:refreshed',
  UI_ERROR: 'ui:error',
  UI_SHOW_ERROR_DIALOG: 'ui:showErrorDialog',
  UI_EXIT_EDIT_MODE: 'ui:exitEditMode',
  UI_LOADING_START: 'ui:loadingStart',
  UI_LOADING_END: 'ui:loadingEnd',
  UI_SETTINGS_OPEN: 'ui:settingsOpen',
  UI_SETTINGS_CLOSE: 'ui:settingsClose',
  
  // State change events (trigger UI updates)
  STATE_EXTENSION_ENABLED_CHANGED: 'state:extensionEnabledChanged',
  STATE_PROFILES_CHANGED: 'state:profilesChanged',
  STATE_ACTIVE_TAB_CHANGED: 'state:activeTabChanged',
  STATE_SETTINGS_CHANGED: 'state:settingsChanged',
  STATE_UPDATE_SETTINGS: 'state:updateSettings',
  
  // Data events
  DATA_PROFILES_LOADED: 'data:profilesLoaded',
  DATA_PROFILES_UPDATED: 'data:profilesUpdated',
  DATA_PROFILE_REQUESTED: 'data:profileRequested',
  DATA_PROFILE_RECEIVED: 'data:profileReceived',
  DATA_PROFILE_SAVE_RESULT: 'data:profileSaveResult',
  
  // User interaction events
  USER_PROFILE_TOGGLED: 'user:profileToggled',
  USER_PROFILE_SELECTED: 'user:profileSelected',
  USER_PROFILE_DELETED: 'user:profileDeleted',
  USER_PROFILE_CREATED: 'user:profileCreated',
  USER_PROFILE_UPDATED: 'user:profileUpdated',
  USER_EXTENSION_TOGGLED: 'user:extensionToggled',
  USER_ITEM_UNHIDDEN: 'user:itemUnhidden',
  USER_ALL_ITEMS_RESTORED: 'user:allItemsRestored',
  USER_EXPORT_REQUESTED: 'user:exportRequested',
  USER_IMPORT_REQUESTED: 'user:importRequested',
  USER_SETTINGS_UPDATED: 'user:settingsUpdated',
  
  // Background communication events
  BACKGROUND_CONNECTED: 'background:connected',
  BACKGROUND_DISCONNECTED: 'background:disconnected',
  BACKGROUND_MESSAGE_RECEIVED: 'background:messageReceived',
  BACKGROUND_MESSAGE_SENT: 'background:messageSent',
  BACKGROUND_MESSAGE_ERROR: 'background:messageError',
  BACKGROUND_MESSAGE_SEND: 'background:messageSend',
  BACKGROUND_MESSAGE_RESPONSE: 'background:messageResponse',
  
  // State events
  STATE_CHANGED: 'state:changed',
  STATE_SYNCED: 'state:synced',
  STATE_ERROR: 'state:error',
  STATE_EXTENSION_TOGGLED: 'state:extensionToggled',
  
  // Popup lifecycle events
  POPUP_INITIALIZED: 'popup:initialized',
  POPUP_READY: 'popup:ready',
  POPUP_CLOSING: 'popup:closing',
  POPUP_ACTIVE: 'popup:active',
  
  // Heartbeat events
  HEARTBEAT_SENT: 'heartbeat:sent',
  HEARTBEAT_RECEIVED: 'heartbeat:received',
  HEARTBEAT_TIMEOUT: 'heartbeat:timeout'
};

// UI element IDs
export const UI_ELEMENTS = {
  // Toggle elements
  TOGGLE_BUTTON: 'toggleButton',
  TOGGLE_TEXT: 'toggleText',
  
  // Profile elements
  PROFILES_CONTAINER: 'profilesContainer',
  PROFILE_LIST: 'profileList'
};

// Timing constants
export const TIMINGS = {
  CONTENT_SCRIPT_TIMEOUT: 300,
  HEARTBEAT_INTERVAL: 100,
  HEARTBEAT_TIMEOUT: 300,
  UI_ANIMATION_DURATION: 300
};

// Retry configuration
export const RETRY_CONFIG = {
  maxRetries: 3,
  retryDelay: 500,
  contentScriptTimeout: 200
};

// Chip states for profile editing
export const CHIP_STATES = {
  ORIGINAL: 'original',
  NEW: 'new',
  DELETED: 'deleted',
  DEFAULT: 'default',
  SELECTED: 'selected'
};

// List types
export const LIST_TYPES = {
  WHITELIST: 'whitelist',
  BLACKLIST: 'blacklist'
};

// Timeout constants (for background communication)
export const TIMEOUTS = {
  MESSAGE_TIMEOUT: 2000,
  TABS_QUERY_TIMEOUT: 2000,
  BACKGROUND_RESPONSE_TIMEOUT: 3000
}; 