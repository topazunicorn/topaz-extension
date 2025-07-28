"use strict";
// @ts-nocheck - Chrome extension content script using global objects
/**
 * Content script constants loader
 * Defines constants directly for content scripts (cannot use ES6 imports)
 * This must be kept in sync with src/shared/constants.ts
 */
// Chrome runtime message types (shared between popup and background)
const MESSAGE_TYPES = {
    // Grid analysis
    ANALYZE_GRID_STRUCTURE: 'ANALYZE_GRID_STRUCTURE',
    CHECK_ANALYSIS_REQUIRED: 'CHECK_ANALYSIS_REQUIRED',
    HIDE_GRID_CHILDREN: 'HIDE_GRID_CHILDREN',
    GRID_CHILDREN_BLOCKED: 'GRID_CHILDREN_BLOCKED',
    // Content blocking
    CONTENT_BLOCKED: 'CONTENT_BLOCKED',
    UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
    RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS',
    // Extension state
    EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
    GET_EXTENSION_STATE: 'GET_EXTENSION_STATE',
    ENABLE: 'ENABLE',
    DISABLE: 'DISABLE',
    URL_CHANGED: 'URL_CHANGED',
    // Content script specific
    STOP_OBSERVING: 'STOP_OBSERVING',
    GET_HIDDEN_ELEMENTS: 'GET_HIDDEN_ELEMENTS',
    // Error handling
    ERROR: 'ERROR',
    // Profile management
    GET_PROFILE_DATA: 'GET_PROFILE_DATA',
    ACCUMULATE_PROFILE_DATA: 'ACCUMULATE_PROFILE_DATA',
    // User settings
    GET_USER_SETTINGS: 'GET_USER_SETTINGS',
    UPDATE_USER_SETTINGS: 'UPDATE_USER_SETTINGS',
    GET_TOAST_ENABLED: 'GET_TOAST_ENABLED',
    // Heartbeat
    HEARTBEAT_PING: 'HEARTBEAT_PING',
    HEARTBEAT_PONG: 'HEARTBEAT_PONG',
    // Block stats
    GET_BLOCK_STATS: 'GET_BLOCK_STATS',
};
// Content script specific constants
const HIDING_METHODS = {
    DISPLAY: "display",
    HEIGHT: "height",
    VISIBILITY: "visibility",
    HIGHLIGHTING: "highlighting"
};
const CSS_CLASSES = {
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
};
const DATA_ATTRIBUTES = {
    BLUR_ID: "data-topaz-blur-id",
    STATE: "data-topaz-state"
};
const ELEMENT_STATES = {
    HIDDEN: "hidden",
    FLAGGED: "flagged"
};
const HARDCODED_TAGS_TO_IGNORE = new Set([
    "SCRIPT",
    "STYLE",
    "LINK",
    "NOSCRIPT"
]);
const SIMPLE_CONTENT_TAGS = new Set([
    "P", "SPAN", "A", "LI",
    "H1", "H2", "H3", "H4", "H5", "H6",
    "EM", "STRONG", "I", "B", "U",
    "SUB", "SUP", "CODE", "IMG"
]);
// Content script specific timings
const CONTENT_TIMINGS = {
    MUTATION_DEBOUNCE: 500,
    ANALYSIS_TIMEOUT: 3000,
    NOTIFICATION_DISPLAY: 5000,
    NOTIFICATION_FADE: 2500,
    COUNTER_ANIMATION_SHORT: 400,
    COUNTER_ANIMATION_LONG: 800
};
// Content script events
const CONTENT_EVENTS = {
    // DOM Events
    DOM_MUTATED: "DOM_MUTATED",
    // Extension State Events
    EXTENSION_ENABLED: "EXTENSION_ENABLED",
    EXTENSION_DISABLED: "EXTENSION_DISABLED",
    // Config Events
    CONFIG_UPDATED: "CONFIG_UPDATED",
    CONFIG_RESET: "CONFIG_RESET",
    // Analysis Events
    ANALYSIS_REQUESTED: "ANALYSIS_REQUESTED",
    GRID_CHILDREN_HIDDEN: "GRID_CHILDREN_HIDDEN",
    // Message Events
    MESSAGE_SENT: "MESSAGE_SENT"
};
// Make constants available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.MESSAGE_TYPES = MESSAGE_TYPES;
window.TopazContent.HIDING_METHODS = HIDING_METHODS;
window.TopazContent.CSS_CLASSES = CSS_CLASSES;
window.TopazContent.DATA_ATTRIBUTES = DATA_ATTRIBUTES;
window.TopazContent.ELEMENT_STATES = ELEMENT_STATES;
window.TopazContent.HARDCODED_TAGS_TO_IGNORE = HARDCODED_TAGS_TO_IGNORE;
window.TopazContent.SIMPLE_CONTENT_TAGS = SIMPLE_CONTENT_TAGS;
window.TopazContent.TIMINGS = CONTENT_TIMINGS;
window.TopazContent.EVENTS = CONTENT_EVENTS;
