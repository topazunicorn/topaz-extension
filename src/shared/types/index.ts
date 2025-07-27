/**
 * Centralized type exports for the Topaz Chrome Extension
 * Re-exports all types from organized category files
 */

// Core data types and state management
export type {
  Profile,
  ExtensionState,
  GlobalBlockStats,
  InternalState
} from './core.js';

// Cross-context messaging
export type {
  MessageResponse,
  MessageHandler
} from './messaging.js';

// Content analysis and grid detection
export type {
  GridChild,
  GridData,
  GridStructure
} from './content.js';

// Event system types
export type {
  EventCallback,
  ContentEventCallback,
  UnsubscribeFunction
} from './events.js';

// Chrome extension APIs
export type {
  TabInfo,
  ChromeStorageData
} from './chrome.js';

// Site configuration
export type {
  SiteConfig,
  ConfigData
} from './config.js';

// Backend API communication
export type {
  ApiRequest,
  ApiResponse
} from './api.js';

// User interface and popup
export type {
  PopupState
} from './ui.js';

// Utility types
export type {
  DeepPartial,
  RequiredFields
} from './utility.js';