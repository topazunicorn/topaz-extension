/**
 * Centralized type exports for the Topaz Chrome Extension
 * Re-exports all types from organized category files
 */

// Core types: Profile, ExtensionState, GlobalBlockStats
export type * from './core.js';

// Messaging types: MessageResponse, MessageHandler
export type * from './messaging.js';

// Content analysis types: GridData, GridStructure, GridChild
export type * from './content.js';

// API types: ApiRequest, ApiResponse
export type * from './api.js';



// Future type categories (to be added):
// export type * from './events.js';     // EventCallback, UnsubscribeFunction
// export type * from './chrome.js';     // TabInfo, ChromeStorageData
// export type * from './config.js';     // SiteConfig, ConfigData
// export type * from './ui.js';         // PopupState
// export type * from './utility.js';    // DeepPartial, RequiredFields