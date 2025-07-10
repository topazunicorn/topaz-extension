// Message types for Chrome extension communication
const MESSAGE_TYPES = {
  ANALYZE_GRID_STRUCTURE: "ANALYZE_GRID_STRUCTURE",
  CONTENT_BLOCKED: "CONTENT_BLOCKED",
  DISABLE: "DISABLE",
  ENABLE: "ENABLE",
  GET_CONFIG: "GET_CONFIG",
  HIDE_GRID_CHILDREN: "HIDE_GRID_CHILDREN",
  STOP_OBSERVING: "STOP_OBSERVING",
  UNHIDE_ELEMENT: "UNHIDE_ELEMENT",
  RESTORE_ALL_ELEMENTS: "RESTORE_ALL_ELEMENTS",
  GET_HIDDEN_ELEMENTS: "GET_HIDDEN_ELEMENTS",
  URL_CHANGED: "URL_CHANGED",
  GET_AUTH_STATE: "GET_AUTH_STATE"
};

// Hiding methods for content blocking
const HIDING_METHODS = {
  DISPLAY: "display",
  HEIGHT: "height",
  HIGHLIGHTING: "highlighting"
};

// CSS classes used by the extension
const CSS_CLASSES = {
  BLURRED: "topaz-element-blurred",
  COLLAPSED: "topaz-collapsed-element",
  HIDING_ANIMATION: "topaz-hiding-animation",
  INSTANT_HIDE: "topaz-instant-hide",
  NOTIFICATION: "topaz-notification",
  NOTIFICATION_VISIBLE: "topaz-notification-visible",
  NOTIFICATION_HIDING: "topaz-notification-hiding",
  NOTIFICATION_FADED: "topaz-notification-faded",
  NOTIFICATION_COUNTER_POP: "topaz-notification-counter-pop"
};

// Data attributes used by the extension
const DATA_ATTRIBUTES = {
  BLUR_ID: "data-topaz-blur-id",
  STATE: "data-topaz-state"
};

// Element states
const ELEMENT_STATES = {
  HIDDEN: "hidden",
  FLAGGED: "flagged"
};

// Tags to always ignore
const HARDCODED_TAGS_TO_IGNORE = new Set([
  "SCRIPT",
  "STYLE",
  "LINK",
  "NOSCRIPT"
]);

// Simple content tags for grid detection
const SIMPLE_CONTENT_TAGS = new Set([
  "P", "SPAN", "A", "LI",
  "H1", "H2", "H3", "H4", "H5", "H6",
  "EM", "STRONG", "I", "B", "U",
  "SUB", "SUP", "CODE", "IMG"
]);

// Timing constants
const TIMINGS = {
  MUTATION_DEBOUNCE: 500,
  ANALYSIS_TIMEOUT: 3000,
  NOTIFICATION_DISPLAY: 5000,
  NOTIFICATION_FADE: 2500,
  COUNTER_ANIMATION_SHORT: 400,
  COUNTER_ANIMATION_LONG: 800
};

// Grid validation constants
const GRID_VALIDATION = {
  MIN_CHILDREN: 2,
  MIN_TEXT_LENGTH: 10,
  MIN_SIMILAR_ITEMS: 3,
  MAX_CARD_DEPTH: 15,
  CLUSTER_SCORE_CAP: 10,
  VIEWPORT_WIDTH_THRESHOLD: 0.9
}; 