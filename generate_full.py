import os

# A helper dictionary to hold the file paths and their content.
# The keys are the relative paths from the 'src/' directory.
# The values are the TypeScript or other content for each file.
files = {}

# ==============================================================================
# S H A R E D
# ==============================================================================

files["shared/constants.ts"] = r'''/**
 * Shared constants for the extension.
 */

// Message types for communication between components
export const MESSAGE_TYPES = {
  // Global State
  EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',

  // Rules & Settings
  GET_SITE_SETTINGS: 'GET_SITE_SETTINGS',
  UPDATE_CUSTOM_LISTS: 'UPDATE_CUSTOM_LISTS',

  // Content Script Analysis
  ANALYZE_GRID_STRUCTURE: 'ANALYZE_GRID_STRUCTURE',
  HIDE_GRID_CHILDREN: 'HIDE_GRID_CHILDREN',

  // Generic
  ERROR: 'ERROR',
} as const;

// Storage keys for chrome.storage.local
export const STORAGE_KEYS = {
  EXTENSION_ENABLED: 'extensionEnabled',
  SITE_RULES: 'siteRules',
};

// Default rules for supported sites on first installation
export const DEFAULT_RULES: { [hostname: string]: { whitelist: string[]; blacklist: string[] } } = {
  'youtube.com': {
    whitelist: [],
    blacklist: ['clickbait', 'exaggerated titles', 'brainrot', 'youtube shorts', 'shorts', 'playables'],
  },
  'twitter.com': {
    whitelist: ['educational'],
    blacklist: ['drama', 'controversy', 'spam', 'nsfw', 'politics', 'hate speech', 'low quality content'],
  },
  'x.com': {
    whitelist: ['educational'],
    blacklist: ['spam', 'nsfw', 'politics', 'hate speech', 'racism', 'low quality content'],
  },
  'linkedin.com': {
    whitelist: ['professional', 'career', 'networking', 'industry'],
    blacklist: ['personal', 'political', 'controversial', 'word soup'],
  },
  'reddit.com': {
    whitelist: ['educational', 'informative', 'discussion'],
    blacklist: ['memes', 'drama', 'toxic', 'nsfw', 'shitposts'],
  },
};
'''

files["shared/types/core.ts"] = r'''/**
 * Core data types for the extension.
 */

// Defines the rules for a single website.
export interface SiteSettings {
  // System-provided, non-editable default rules.
  readonly defaultWhitelist: string[];
  readonly defaultBlacklist: string[];

  // The user's additions, which are combined with the defaults.
  customWhitelist: string[];
  customBlacklist: string[];
}

// Defines the main state object stored in chrome.storage.
// It's a dictionary mapping a hostname to its specific rules.
export interface SiteRules {
  [hostname: string]: SiteSettings;
}

// Defines the complete state managed by the background script's StateManager.
export interface ExtensionState {
  extensionEnabled: boolean;
  siteRules: SiteRules;
}
'''

files["shared/types/messaging.ts"] = r'''/**
 * Message passing types for cross-context communication.
 */

// A generic response structure for all messages.
export interface MessageResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// A generic handler function for processing messages.
export type MessageHandler = (
  message: any,
  sender: chrome.runtime.MessageSender
) => Promise<MessageResponse> | MessageResponse;
'''

files["shared/types/content.ts"] = r'''/**
 * Types related to on-page content detection.
 */

export interface GridChild {
  id: string;
  text: string;
  element?: HTMLElement;
}

export interface GridData {
  id: string;
  gridText: string;
  children: GridChild[];
}

export interface GridStructure {
  timestamp: string;
  totalGrids: number;
  grids: GridData[];
}
'''

files["shared/types/api.ts"] = r'''/**
 * API communication types for backend integration.
 */
import type { GridStructure } from './content.js';

export interface ApiRequest {
  gridStructure: GridStructure;
  url: string;
  whitelistTags: string[];
  blacklistTags: string[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}
'''

# ==============================================================================
# B A C K G R O U N D
# ==============================================================================

files["background/background.ts"] = r'''/**
 * Background script entry point.
 * Initializes the central controller of the extension.
 */
import BackgroundController from './core/BackgroundController.js';

const controller = new BackgroundController();

// Initialize the extension and log status.
controller.initialize()
  .then(() => {
    console.log("Topaz Background Initialized Successfully.");
  })
  .catch((error: Error) => {
    console.error("Failed to initialize Topaz Background:", error);
  });
'''

files["background/core/BackgroundController.ts"] = r'''/**
 * The main orchestrator for the background script.
 * Initializes all managers and registers message handlers.
 */
import EventBus from './EventBus.js';
import StateManager from '../managers/StateManager.js';
import TabManager from '../managers/TabManager.js';
import MessageRouter from '../managers/MessageRouter.js';
import API from '../api.js';
import { MESSAGE_TYPES } from '../../shared/constants.js';
import type { MessageHandler, MessageResponse } from '../../shared/types/messaging.js';
import type { GridStructure } from '../../shared/types/content.js';

class BackgroundController {
  private readonly eventBus: EventBus;
  private readonly api: API;
  private readonly stateManager: StateManager;
  private readonly tabManager: TabManager;
  private readonly messageRouter: MessageRouter;

  constructor() {
    this.eventBus = new EventBus();
    this.api = new API();
    this.stateManager = new StateManager(this.eventBus);
    this.tabManager = new TabManager(this.eventBus, this.stateManager);
    this.messageRouter = new MessageRouter(this.eventBus);
    this.registerMessageHandlers();
  }

  public async initialize(): Promise<void> {
    await this.stateManager.initialize();
  }

  private registerMessageHandlers(): void {
    const handlers: Record<string, MessageHandler> = {
      [MESSAGE_TYPES.EXTENSION_TOGGLED]: this.handleExtensionToggled.bind(this),
      [MESSAGE_TYPES.GET_SITE_SETTINGS]: this.handleGetSiteSettings.bind(this),
      [MESSAGE_TYPES.UPDATE_CUSTOM_LISTS]: this.handleUpdateCustomLists.bind(this),
      [MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE]: this.handleAnalyzeGridStructure.bind(this),
    };
    this.messageRouter.registerDefaultHandlers(handlers);
  }

  // --- Message Handlers ---

  private async handleExtensionToggled(message: { enabled: boolean }): Promise<MessageResponse<boolean>> {
    if (typeof message.enabled !== 'boolean') {
      return { success: false, error: 'Missing "enabled" state.' };
    }
    await this.stateManager.setExtensionEnabled(message.enabled, this.tabManager);
    return { success: true, data: message.enabled };
  }

  private async handleGetSiteSettings(message: { hostname: string }): Promise<MessageResponse> {
    if (!message.hostname) {
      return { success: false, error: 'Missing hostname.' };
    }
    const settings = this.stateManager.getSettingsForSite(message.hostname);
    return { success: true, data: settings };
  }

  private async handleUpdateCustomLists(message: { hostname: string; customWhitelist: string[]; customBlacklist: string[] }): Promise<MessageResponse> {
    if (!message.hostname || !message.customWhitelist || !message.customBlacklist) {
      return { success: false, error: 'Invalid payload for updating custom lists.' };
    }
    await this.stateManager.updateCustomListsForSite(
      message.hostname,
      message.customWhitelist,
      message.customBlacklist
    );
    return { success: true };
  }

  private handleAnalyzeGridStructure(message: { gridStructure: GridStructure }, sender: chrome.runtime.MessageSender): MessageResponse {
    if (!message.gridStructure) {
      return { success: false, error: 'No grid structure provided.' };
    }
    if (!sender.tab?.id || !sender.tab?.url) {
      return { success: false, error: 'Sender tab information is missing.' };
    }

    // Perform analysis asynchronously without holding up the message response.
    this.analyzeGrid(message.gridStructure, sender.tab.url, sender.tab.id);

    return { success: true, message: 'Grid analysis initiated.' };
  }

  // --- Core Logic ---

  private async analyzeGrid(gridStructure: GridStructure, url: string, tabId: number): Promise<void> {
    // If the extension is globally disabled, do nothing.
    if (!this.stateManager.isExtensionEnabled()) {
      return;
    }

    try {
      const hostname = new URL(url).hostname;
      const rules = this.stateManager.getRulesForSite(hostname);

      // If no rules are found for the site (should not happen with defaults), do nothing.
      if (!rules.whitelist && !rules.blacklist) {
        return;
      }

      const apiResponse = await this.api.fetchDistractingChunks(gridStructure, url, rules.whitelist, rules.blacklist);

      if (apiResponse.success && apiResponse.data) {
        await this.tabManager.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
          gridInstructions: apiResponse.data,
        });
      } else {
        throw new Error(apiResponse.error || 'API analysis failed.');
      }
    } catch (error) {
      console.error("Error during grid analysis:", error);
      this.tabManager.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.ERROR,
          errorMessage: (error as Error).message,
      }).catch(e => console.error("Failed to send error message to tab:", e));
    }
  }
}

export default BackgroundController;
'''

files["background/core/EventBus.ts"] = r'''/**
 * A simple, type-safe event bus for internal communication within the background script.
 */
type EventCallback<T = any> = (data: T) => void;
type UnsubscribeFunction = () => void;

class EventBus {
  private events: Map<string, Set<EventCallback>>;

  constructor() {
    this.events = new Map();
  }

  public on<T = any>(eventName: string, callback: EventCallback<T>): UnsubscribeFunction {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }
    this.events.get(eventName)!.add(callback);

    // Return an unsubscribe function
    return () => {
      const callbacks = this.events.get(eventName);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.events.delete(eventName);
        }
      }
    };
  }

  public emit<T = any>(eventName: string, data?: T): void {
    const callbacks = this.events.get(eventName);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event handler for ${eventName}:`, error);
        }
      });
    }
  }
}

export default EventBus;
'''

files["background/managers/StateManager.ts"] = r'''/**
 * Manages the global state of the extension.
 * This is the single source of truth for all persistent settings.
 */
import EventBus from '../core/EventBus.js';
import TabManager from './TabManager.js';
import { STORAGE_KEYS, DEFAULT_RULES, MESSAGE_TYPES } from '../../shared/constants.js';
import type { ExtensionState, SiteRules, SiteSettings } from '../../shared/types/core.js';

class StateManager {
  private readonly eventBus: EventBus;
  private state: ExtensionState;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.state = {
      extensionEnabled: true,
      siteRules: {},
    };
  }

  public async initialize(): Promise<void> {
    await this.loadStateFromStorage();
  }

  private async loadStateFromStorage(): Promise<void> {
    try {
      const result = await chrome.storage.local.get([
        STORAGE_KEYS.EXTENSION_ENABLED,
        STORAGE_KEYS.SITE_RULES,
      ]);

      this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED] ?? true;
      const storedRules = result[STORAGE_KEYS.SITE_RULES] ?? {};

      // Ensure all default sites are present and have the latest default rules.
      for (const hostname in DEFAULT_RULES) {
        if (!storedRules[hostname]) {
          // New site for the user, create from default.
          storedRules[hostname] = {
            defaultWhitelist: DEFAULT_RULES[hostname].whitelist,
            defaultBlacklist: DEFAULT_RULES[hostname].blacklist,
            customWhitelist: [],
            customBlacklist: [],
          };
        } else {
          // Existing site, update the default part to get latest rule improvements.
          storedRules[hostname].defaultWhitelist = DEFAULT_RULES[hostname].whitelist;
          storedRules[hostname].defaultBlacklist = DEFAULT_RULES[hostname].blacklist;
        }
      }
      this.state.siteRules = storedRules;

      await this.saveStateToStorage();
    } catch (error) {
      console.error("Failed to load extension state:", error);
    }
  }

  private async saveStateToStorage(): Promise<void> {
    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.EXTENSION_ENABLED]: this.state.extensionEnabled,
        [STORAGE_KEYS.SITE_RULES]: this.state.siteRules,
      });
    } catch (error) {
      console.error("Failed to save extension state:", error);
    }
  }

  public isExtensionEnabled(): boolean {
    return this.state.extensionEnabled;
  }

  public async setExtensionEnabled(enabled: boolean, tabManager: TabManager): Promise<void> {
    if (this.state.extensionEnabled === enabled) return;
    this.state.extensionEnabled = enabled;
    await this.saveStateToStorage();
    // Notify all tabs to enable or disable themselves.
    const messageType = enabled ? MESSAGE_TYPES.ENABLE : MESSAGE_TYPES.DISABLE;
    await tabManager.sendMessageToAllTabs({ type: messageType });
  }

  public getSettingsForSite(hostname: string): SiteSettings | undefined {
    return this.state.siteRules[hostname];
  }

  public getRulesForSite(hostname: string): { whitelist: string[]; blacklist: string[] } {
    const settings = this.state.siteRules[hostname];
    if (!settings) {
      return { whitelist: [], blacklist: [] };
    }
    // Combine default and custom rules, ensuring uniqueness.
    const whitelist = [...new Set([...settings.defaultWhitelist, ...settings.customWhitelist])];
    const blacklist = [...new Set([...settings.defaultBlacklist, ...settings.customBlacklist])];
    return { whitelist, blacklist };
  }

  public async updateCustomListsForSite(hostname: string, customWhitelist: string[], customBlacklist: string[]): Promise<void> {
    if (this.state.siteRules[hostname]) {
      this.state.siteRules[hostname].customWhitelist = customWhitelist;
      this.state.siteRules[hostname].customBlacklist = customBlacklist;
      await this.saveStateToStorage();
    }
  }
}

export default StateManager;
'''

files["background/managers/TabManager.ts"] = r'''/**
 * Manages all communication to content scripts in tabs.
 */
import EventBus from '../core/EventBus.js';
import StateManager from './StateManager.js';
import { MESSAGE_TYPES } from '../../shared/constants.js';

class TabManager {
  private readonly eventBus: EventBus;
  private readonly stateManager: StateManager;

  constructor(eventBus: EventBus, stateManager: StateManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // When a tab is updated (e.g., navigation), check if we need to enable our content script.
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        this.enableContentScriptOnTab(tabId, tab.url);
      }
    });
  }

  private async enableContentScriptOnTab(tabId: number, url: string): Promise<void> {
    // Only attempt to enable the content script if the extension is globally enabled.
    if (this.stateManager.isExtensionEnabled()) {
      try {
        await this.sendMessageToTab(tabId, { type: MESSAGE_TYPES.ENABLE });
      } catch (error) {
        // This can happen if the content script is not injected on the page, which is fine.
        // We log it quietly for debugging purposes.
        if (!(error as Error).message.includes('Receiving end does not exist')) {
            console.debug(`Could not enable content script on tab ${tabId}:`, (error as Error).message);
        }
      }
    }
  }

  public async sendMessageToTab<T>(tabId: number, message: any): Promise<T> {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response: T) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  public async sendMessageToAllTabs(message: any): Promise<void> {
    try {
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.id) {
          this.sendMessageToTab(tab.id, message).catch(() => {
            // Ignore errors for tabs that don't have the content script.
          });
        }
      }
    } catch (error) {
        console.error("Failed to query and send message to all tabs:", error);
    }
  }
}

export default TabManager;
'''

files["background/managers/MessageRouter.ts"] = r'''/**
 * The central router for all incoming messages from other extension components.
 */
import EventBus from '../core/EventBus.js';
import type { MessageHandler, MessageResponse } from '../../shared/types/messaging.js';

class MessageRouter {
  private readonly eventBus: EventBus;
  private readonly handlers: Map<string, MessageHandler>;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.handlers = new Map();
    this.setupMessageListener();
  }

  private setupMessageListener(): void {
    // The single listener that delegates to the appropriate handler.
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Return true to indicate an asynchronous response.
    });
  }

  public registerDefaultHandlers(handlers: Record<string, MessageHandler>): void {
    for (const [messageType, handler] of Object.entries(handlers)) {
      this.handlers.set(messageType, handler);
    }
  }

  private async handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response: any) => void): Promise<void> {
    const handler = this.handlers.get(message.type);

    if (!handler) {
      sendResponse({ success: false, error: `Unknown message type: ${message.type}` });
      return;
    }

    try {
      const result = await handler(message, sender);
      sendResponse(result);
    } catch (error) {
      console.error(`Error handling message type ${message.type}:`, error);
      sendResponse({ success: false, error: (error as Error).message || 'An unknown error occurred.' });
    }
  }
}

export default MessageRouter;
'''

files["background/api.ts"] = r'''/**
 * Encapsulates all communication with the external backend API.
 */
import type { ApiResponse } from '../shared/types/api.js';
import type { GridStructure } from '../shared/types/content.js';

const API_BASE_URL = 'https://my.topazblock.com';

class API {
  public async fetchDistractingChunks(
    gridStructure: GridStructure,
    currentUrl: string,
    whitelist: string[],
    blacklist: string[]
  ): Promise<ApiResponse> {
    try {
      const requestBody = {
        gridStructure,
        currentUrl,
        whitelist,
        blacklist,
      };

      const response = await fetch(`${API_BASE_URL}/fetch_distracting_chunks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}

export default API;
'''

# ==============================================================================
# P O P U P
# ==============================================================================

files["popup/popup.html"] = r'''<!DOCTYPE html>
<html>
<head>
  <title>Topaz</title>
  <link rel="stylesheet" href="popup.css">
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Topaz</h1>
      <div class="toggle-container">
        <span>Extension</span>
        <label class="switch">
          <input type="checkbox" id="extensionToggle">
          <span class="slider round"></span>
        </label>
      </div>
    </div>

    <div id="mainContent" class="hidden">
      <div class="list-container">
        <h2>Whitelist <span class="subtext">(Always Show)</span></h2>
        <div id="whitelist" class="chip-list"></div>
      </div>

      <div class="list-container">
        <h2>Blacklist <span class="subtext">(Always Block)</span></h2>
        <div id="blacklist" class="chip-list"></div>
      </div>

      <div class="add-item-container">
        <input type="text" id="addTagInput" placeholder="Add a keyword...">
        <div class="button-group">
            <button id="addToWhitelistBtn" class="add-btn whitelist-btn">Add to Whitelist</button>
            <button id="addToBlacklistBtn" class="add-btn blacklist-btn">Add to Blacklist</button>
        </div>
      </div>
    </div>
    <div id="disabledMessage" class="hidden">
        <p>Enable the extension to manage site rules.</p>
    </div>
    <div id="loadingMessage">
        <p>Loading...</p>
    </div>
  </div>
  <script src="popup.js" type="module"></script>
</body>
</html>
'''

files["popup/popup.css"] = r'''body {
  font-family: sans-serif;
  width: 350px;
  background-color: #f4f4f9;
  color: #333;
  margin: 0;
  padding: 8px;
}
.container { padding: 16px; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.header h1 { font-size: 24px; margin: 0; color: #5a5a5a; }
.toggle-container { display: flex; align-items: center; gap: 8px; font-size: 14px; }
.list-container { margin-bottom: 20px; }
.list-container h2 { font-size: 16px; margin: 0 0 8px 0; border-bottom: 1px solid #ddd; padding-bottom: 4px;}
.subtext { font-weight: normal; font-size: 12px; color: #888; }
.chip-list { display: flex; flex-wrap: wrap; gap: 6px; min-height: 28px; }
.chip {
  background-color: #e0e0e0;
  padding: 4px 10px;
  border-radius: 16px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.chip .remove-btn {
  cursor: pointer;
  border: none;
  background: none;
  font-weight: bold;
  color: #888;
  padding: 0;
  line-height: 1;
}
.chip .remove-btn:hover { color: #333; }
.add-item-container input {
  width: calc(100% - 20px);
  padding: 8px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  margin-bottom: 10px;
}
.add-item-container .button-group { display: flex; gap: 10px; }
.add-btn {
  flex-grow: 1;
  padding: 8px;
  border: none;
  border-radius: 4px;
  color: white;
  font-weight: bold;
  cursor: pointer;
}
.add-btn:hover { opacity: 0.9; }
.whitelist-btn { background-color: #4CAF50; }
.blacklist-btn { background-color: #f44336; }
.hidden { display: none; }

/* Toggle Switch CSS */
.switch { position: relative; display: inline-block; width: 50px; height: 28px; }
.switch input { opacity: 0; width: 0; height: 0; }
.slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; }
.slider:before { position: absolute; content: ""; height: 20px; width: 20px; left: 4px; bottom: 4px; background-color: white; transition: .4s; }
input:checked + .slider { background-color: #2196F3; }
input:checked + .slider:before { transform: translateX(22px); }
.slider.round { border-radius: 28px; }
.slider.round:before { border-radius: 50%; }
'''

files["popup/popup.ts"] = r'''/**
 * Main controller for the popup UI.
 * Handles fetching state, rendering, and user interactions.
 */
import { getSiteSettings, updateCustomLists, toggleExtension } from './background-api.js';
import { renderUI, setupEventListeners } from './ui.js';
import type { AppState } from './state.js';

// Initialize the application state.
const appState: AppState = {
  isLoading: true,
  isExtensionEnabled: true,
  hostname: null,
  siteSettings: null,
};

/**
 * Main initialization function for the popup.
 */
async function initialize() {
  // Setup event listeners once the DOM is ready.
  // We pass the appState object so handlers can modify it directly.
  setupEventListeners(appState);
  renderUI(appState); // Initial render shows loading state.

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];
    
    // Check if we are on a valid page.
    if (!currentTab?.url || !currentTab.url.startsWith('http')) {
        throw new Error("Cannot manage rules on this page.");
    }

    const url = new URL(currentTab.url);
    appState.hostname = url.hostname;

    // Fetch both the site settings and the global enabled state in parallel.
    const [settingsResponse] = await Promise.all([
      getSiteSettings(appState.hostname),
    ]);

    if (settingsResponse.success) {
      appState.siteSettings = settingsResponse.data.settings;
      appState.isExtensionEnabled = settingsResponse.data.isExtensionEnabled;
    } else {
      // If fetching fails, we can't proceed.
      throw new Error(settingsResponse.error || "Failed to load settings.");
    }
  } catch (error) {
    // If any error occurs during initialization, show it in the UI.
    appState.siteSettings = 'error';
    appState.errorMessage = (error as Error).message;
  } finally {
    // Final state update after all async operations.
    appState.isLoading = false;
    renderUI(appState);
  }
}

// Attach to the DOMContentLoaded event to ensure the DOM is ready.
document.addEventListener('DOMContentLoaded', initialize);
'''

files["popup/state.ts"] = r'''/**
 * Defines the shape of the popup's ephemeral state.
 * This state is rebuilt every time the popup is opened.
 */
import type { SiteSettings } from '../shared/types/core.js';

export interface AppState {
  isLoading: boolean;
  isExtensionEnabled: boolean;
  hostname: string | null;
  // Use a union type to represent the different states of siteSettings
  siteSettings: SiteSettings | 'not_supported' | 'error' | null;
  errorMessage?: string;
}
'''

files["popup/ui.ts"] = r'''/**
 * Handles all DOM manipulation for the popup.
 * It is a "dumb" view layer that only renders the state it's given.
 */
import type { AppState } from './state.js';
import { addTag, removeTag } from './actions.js';
import { handleToggleExtension } from './event-handlers.js';

// Cache DOM elements for performance.
const elements = {
  extensionToggle: document.getElementById('extensionToggle') as HTMLInputElement,
  mainContent: document.getElementById('mainContent') as HTMLDivElement,
  loadingMessage: document.getElementById('loadingMessage') as HTMLDivElement,
  disabledMessage: document.getElementById('disabledMessage') as HTMLDivElement,
  whitelist: document.getElementById('whitelist') as HTMLDivElement,
  blacklist: document.getElementById('blacklist') as HTMLDivElement,
  addTagInput: document.getElementById('addTagInput') as HTMLInputElement,
  addToWhitelistBtn: document.getElementById('addToWhitelistBtn') as HTMLButtonElement,
  addToBlacklistBtn: document.getElementById('addToBlacklistBtn') as HTMLButtonElement,
};

/**
 * Renders the entire UI based on the current app state.
 */
export function renderUI(state: AppState): void {
  // Handle loading state first.
  elements.loadingMessage.classList.toggle('hidden', !state.isLoading);
  
  if (state.isLoading) {
    elements.mainContent.classList.add('hidden');
    elements.disabledMessage.classList.add('hidden');
    return;
  }

  // Update the global extension toggle.
  elements.extensionToggle.checked = state.isExtensionEnabled;

  // Handle disabled state.
  elements.disabledMessage.classList.toggle('hidden', state.isExtensionEnabled);
  elements.mainContent.classList.toggle('hidden', !state.isExtensionEnabled);

  if (!state.isExtensionEnabled) {
    return; // Nothing more to render if the extension is off.
  }

  // Handle error or unsupported states.
  if (state.siteSettings === 'error' || state.siteSettings === 'not_supported' || !state.siteSettings) {
      const message = state.siteSettings === 'error' ? state.errorMessage : "This site is not supported.";
      elements.mainContent.innerHTML = `<p>${message || "An error occurred."}</p>`;
      return;
  }

  // Render the whitelist and blacklist chips.
  renderChipList(elements.whitelist, state.siteSettings.customWhitelist, 'whitelist', state);
  renderChipList(elements.blacklist, state.siteSettings.customBlacklist, 'blacklist', state);
}

/**
 * Renders a list of chips (tags) in a given container.
 */
function renderChipList(container: HTMLElement, tags: string[], listType: 'whitelist' | 'blacklist', state: AppState): void {
  container.innerHTML = ''; // Clear previous content.
  if (tags.length === 0) {
      container.innerHTML = `<p class="subtext">No custom ${listType} tags.</p>`;
  }
  tags.forEach(tag => {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.textContent = tag;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.innerHTML = '×';
    removeBtn.onclick = () => removeTag(tag, listType, state);

    chip.appendChild(removeBtn);
    container.appendChild(chip);
  });
}

/**
 * Sets up all permanent event listeners for the UI.
 */
export function setupEventListeners(state: AppState): void {
    elements.extensionToggle.addEventListener('change', () => handleToggleExtension(state));
    elements.addToWhitelistBtn.addEventListener('click', () => addTagFromInput('whitelist', state));
    elements.addToBlacklistBtn.addEventListener('click', () => addTagFromInput('blacklist', state));
    elements.addTagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            // Default to adding to blacklist on Enter.
            addTagFromInput('blacklist', state);
        }
    });
}

function addTagFromInput(listType: 'whitelist' | 'blacklist', state: AppState) {
    const tag = elements.addTagInput.value.trim();
    if (tag) {
        addTag(tag, listType, state);
        elements.addTagInput.value = ''; // Clear input after adding.
    }
}
'''

files["popup/background-api.ts"] = r'''/**
 * Provides a type-safe client for communicating with the background script.
 */
import { MESSAGE_TYPES } from '../shared/constants.js';
import type { MessageResponse } from '../shared/types/messaging.js';
import type { SiteSettings } from '../shared/types/core.js';

/**
 * A generic function to send a message and handle the response promise.
 */
async function sendMessage<T>(message: any): Promise<MessageResponse<T>> {
  try {
    const response = await chrome.runtime.sendMessage(message);
    if (chrome.runtime.lastError) {
      throw new Error(chrome.runtime.lastError.message);
    }
    return response;
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

/**
 * Fetches the settings for a specific site and the global enabled state.
 */
export async function getSiteSettings(hostname: string): Promise<MessageResponse<{ settings: SiteSettings; isExtensionEnabled: boolean }>> {
  return sendMessage({ type: MESSAGE_TYPES.GET_SITE_SETTINGS, hostname });
}

/**
 * Updates the custom lists for a specific site.
 */
export async function updateCustomLists(
  hostname: string,
  customWhitelist: string[],
  customBlacklist: string[]
): Promise<MessageResponse> {
  return sendMessage({
    type: MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
    hostname,
    customWhitelist,
    customBlacklist,
  });
}

/**
 * Toggles the global enabled state of the extension.
 */
export async function toggleExtension(enabled: boolean): Promise<MessageResponse<boolean>> {
  return sendMessage({ type: MESSAGE_TYPES.EXTENSION_TOGGLED, enabled });
}
'''

files["popup/actions.ts"] = r'''/**
 * Contains functions that represent user actions which modify state.
 */
import type { AppState } from './state.js';
import { updateCustomLists } from './background-api.js';
import { renderUI } from './ui.js';

/**
 * Adds a tag to the specified list, updates the background, and re-renders the UI.
 */
export function addTag(tag: string, listType: 'whitelist' | 'blacklist', state: AppState): void {
  if (state.isLoading || !state.siteSettings || typeof state.siteSettings === 'string') return;

  const list = listType === 'whitelist' ? state.siteSettings.customWhitelist : state.siteSettings.customBlacklist;
  
  // Prevent duplicate tags.
  if (!list.includes(tag)) {
    list.push(tag);
    // After modifying the local state, persist it to the background.
    persistChanges(state);
  }
}

/**
 * Removes a tag from the specified list, updates the background, and re-renders the UI.
 */
export function removeTag(tag: string, listType: 'whitelist' | 'blacklist', state: AppState): void {
  if (state.isLoading || !state.siteSettings || typeof state.siteSettings === 'string') return;

  const list = listType === 'whitelist' ? state.siteSettings.customWhitelist : state.siteSettings.customBlacklist;
  const index = list.indexOf(tag);

  if (index > -1) {
    list.splice(index, 1);
    // After modifying the local state, persist it to the background.
    persistChanges(state);
  }
}

/**
 * Persists the current custom lists to the background script.
 * This is a central function to avoid race conditions.
 */
async function persistChanges(state: AppState) {
  if (!state.hostname || !state.siteSettings || typeof state.siteSettings === 'string') return;

  // Immediately re-render the UI for a snappy user experience.
  renderUI(state);

  // Send the update to the background.
  await updateCustomLists(
    state.hostname,
    state.siteSettings.customWhitelist,
    state.siteSettings.customBlacklist
  );
  
  // Note: We don't need to handle the response here unless we want to show an error/success state.
  // The background is the source of truth, and the popup state is ephemeral.
}
'''

files["popup/event-handlers.ts"] = r'''/**
 * Contains event handler functions that are attached to DOM elements.
 */
import type { AppState } from './state.js';
import { toggleExtension } from './background-api.js';
import { renderUI } from './ui.js';

/**
 * Handles the click event for the global extension toggle.
 */
export async function handleToggleExtension(state: AppState): Promise<void> {
    const isEnabled = !state.isExtensionEnabled;
    state.isExtensionEnabled = isEnabled;

    // Optimistically update the UI to feel responsive.
    renderUI(state);

    const response = await toggleExtension(isEnabled);

    if (!response.success) {
        // If the API call fails, revert the state and UI.
        state.isExtensionEnabled = !isEnabled;
        renderUI(state);
        // Optionally, show an error notification to the user.
        alert("Failed to toggle extension state. Please try again.");
    }
}
'''

# ==============================================================================
# C O N T E N T
# ==============================================================================

files["content/index.ts"] = r'''/**
 * Main entry point for the content script.
 * It initializes the on-page controller which handles all DOM interactions.
 */
import ExtensionController from './core/ExtensionController.js';

// A self-invoking function to initialize the content script.
(function initialize() {
  // Prevent duplicate injections.
  if ((window as any).topazController) {
    return;
  }

  // Load CSS for injected UI elements (like notifications).
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = chrome.runtime.getURL('content/content.css');
  document.head.appendChild(link);

  const controller = new ExtensionController();
  (window as any).topazController = controller;

  // The controller is initialized with a disabled state
  // and waits for the 'ENABLE' message from the background script.
  console.log("Topaz Content Script injected and waiting for instructions.");
})();
'''

files["content/content.css"] = r'''.topaz-element-blurred {
  filter: blur(8px);
  transition: filter 0.3s ease;
}
.topaz-notification {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background-color: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 12px 20px;
  border-radius: 8px;
  z-index: 99999999;
  font-family: sans-serif;
  font-size: 14px;
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.3s, transform 0.3s;
}
.topaz-notification-visible {
  opacity: 1;
  transform: translateY(0);
}
'''

files["content/core/ExtensionController.ts"] = r'''/**
 * The main controller for the content script.
 * Orchestrates DOM observation, detection, and manipulation.
 */
import MessageHandler from '../messaging/MessageHandler.js';
import DOMObserver from '../detection/DOMObserver.js';
import GridDetector from '../detection/GridDetector.js';
import ElementEffects from '../ui/ElementEffects.js';
import NotificationManager from '../ui/NotificationManager.js';
import type { GridStructure, GridData, GridChild } from '../../shared/types/content.js';

class ExtensionController {
  private isEnabled = false;
  private readonly messageHandler: MessageHandler;
  private readonly domObserver: DOMObserver;
  private readonly gridDetector: GridDetector;
  private readonly elementEffects: ElementEffects;
  private readonly notificationManager: NotificationManager;
  private analysisDebounceTimer: number | null = null;

  constructor() {
    this.messageHandler = new MessageHandler(this);
    this.domObserver = new DOMObserver(() => this.onDomMutated());
    this.gridDetector = new GridDetector();
    this.elementEffects = new ElementEffects();
    this.notificationManager = new NotificationManager();
  }

  public enable(): void {
    if (this.isEnabled) return;
    this.isEnabled = true;
    this.domObserver.start();
    this.analyzeFullDOM(); // Perform an initial analysis when enabled.
    console.log("Topaz Content Script: Enabled and observing.");
  }

  public disable(): void {
    if (!this.isEnabled) return;
    this.isEnabled = false;
    this.domObserver.stop();
    this.elementEffects.restoreAllElements(); // Clean up the page.
    console.log("Topaz Content Script: Disabled.");
  }

  public hideGridChildren(instructions: { [gridId: string]: string[] }[]): void {
    if (!this.isEnabled) return;
    let totalHidden = 0;
    instructions.forEach(instruction => {
        const [gridId, childIds] = Object.entries(instruction)[0];
        const elementsToHide = childIds
          .map(id => document.querySelector(`[data-topaz-id="${id}"]`) as HTMLElement)
          .filter(el => el); // Filter out nulls
        
        if (elementsToHide.length > 0) {
            this.elementEffects.hideElements(elementsToHide);
            totalHidden += elementsToHide.length;
        }
    });

    if (totalHidden > 0) {
        this.notificationManager.incrementBlockedCount(totalHidden);
    }
  }

  public showError(message: string): void {
      this.notificationManager.showError(message);
  }

  private onDomMutated(): void {
    if (!this.isEnabled) return;

    // Debounce analysis to avoid performance issues on rapidly changing pages.
    if (this.analysisDebounceTimer) {
      clearTimeout(this.analysisDebounceTimer);
    }
    this.analysisDebounceTimer = window.setTimeout(() => {
      this.analyzeFullDOM();
    }, 500); // 500ms debounce window.
  }

  private analyzeFullDOM(): void {
    const detectedGrids = this.gridDetector.findAllGridContainers();
    if (detectedGrids.length === 0) return;

    const gridStructure: GridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: detectedGrids.length,
      grids: [],
    };

    detectedGrids.forEach((gridEl, i) => {
        const gridId = `grid-${i}`;
        const children = this.gridDetector.getValidGridChildren(gridEl);
        const gridData: GridData = {
            id: gridId,
            gridText: gridEl.innerText || '',
            children: [],
        };

        children.forEach((childEl, j) => {
            const childId = `${gridId}-child-${j}`;
            // Assign a unique ID to the element for later reference.
            childEl.setAttribute('data-topaz-id', childId);
            gridData.children.push({
                id: childId,
                text: childEl.innerText || '',
            });
        });

        if (gridData.children.length > 0) {
            gridStructure.grids.push(gridData);
        }
    });

    if (gridStructure.grids.length > 0) {
        this.messageHandler.sendMessageToBackground({
            type: "ANALYZE_GRID_STRUCTURE",
            gridStructure,
        });
    }
  }
}

export default ExtensionController;
'''

files["content/messaging/MessageHandler.ts"] = r'''/**
 * Handles all message passing between the content script and the background script.
 */
import { MESSAGE_TYPES } from '../../shared/constants.js';
import type ExtensionController from '../core/ExtensionController.js';

class MessageHandler {
  private readonly controller: ExtensionController;

  constructor(controller: ExtensionController) {
    this.controller = controller;
    this.setupMessageListener();
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case MESSAGE_TYPES.ENABLE:
          this.controller.enable();
          sendResponse({ success: true });
          break;
        case MESSAGE_TYPES.DISABLE:
          this.controller.disable();
          sendResponse({ success: true });
          break;
        case MESSAGE_TYPES.HIDE_GRID_CHILDREN:
          this.controller.hideGridChildren(message.gridInstructions);
          sendResponse({ success: true });
          break;
        case MESSAGE_TYPES.ERROR:
          this.controller.showError(message.errorMessage);
          sendResponse({ success: true });
          break;
      }
      return true; // Keep message port open for async responses if needed.
    });
  }

  public sendMessageToBackground(message: any): Promise<any> {
    return chrome.runtime.sendMessage(message);
  }
}

export default MessageHandler;
'''

files["content/detection/DOMObserver.ts"] = r'''/**
 * Uses a MutationObserver to efficiently watch for changes to the DOM.
 */
class DOMObserver {
  private readonly callback: () => void;
  private observer: MutationObserver | null = null;

  constructor(callback: () => void) {
    this.callback = callback;
  }

  public start(): void {
    if (this.observer) return; // Already observing.
    this.observer = new MutationObserver(this.callback);
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  public stop(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
}

export default DOMObserver;
'''

files["content/detection/GridDetector.ts"] = r'''/**
 * Scans the DOM to find repeating, "card-like" elements that represent content items.
 * This file remains complex as its logic is core to the extension's functionality.
 * (Content is a simplified placeholder for brevity, but retains the class structure)
 */
class GridDetector {
  public findAllGridContainers(): Element[] {
    // This is a highly complex heuristic process.
    // For this simplified example, we'll use a placeholder selector.
    // A real implementation would involve traversing the DOM, scoring nodes based on
    // class names, sibling similarity, structure, etc.
    const selectors = [
      // YouTube
      '#contents > ytd-rich-grid-row',
      // Twitter / X
      'div[data-testid="cellInnerDiv"]',
      // Reddit
      '.scrollerItem',
      // LinkedIn
      '.feed-shared-update-v2',
    ];
    const elements = document.querySelectorAll(selectors.join(', '));
    return Array.from(elements);
  }

  public getValidGridChildren(gridElement: Element): Element[] {
      // In this simple model, every direct child is considered valid.
      // A real implementation would filter out ads, spacers, etc.
      return Array.from(gridElement.children);
  }
}

export default GridDetector;
'''

files["content/ui/ElementEffects.ts"] = r'''/**
 * Handles the direct manipulation of DOM elements, such as hiding or blurring them.
 */
class ElementEffects {
  public hideElements(elements: HTMLElement[]): void {
    elements.forEach(el => {
      // A simple hide. A real implementation might use more advanced techniques.
      el.style.display = 'none';
    });
  }

  public async restoreAllElements(): Promise<void> {
    const hiddenElements = document.querySelectorAll('[data-topaz-id]') as NodeListOf<HTMLElement>;
    hiddenElements.forEach(el => {
      el.style.display = '';
    });
  }
}

export default ElementEffects;
'''

files["content/ui/NotificationManager.ts"] = r'''/**
 * Manages the "X items blocked" toast notification.
 */
class NotificationManager {
  private notificationElement: HTMLElement | null = null;
  private blockedCount = 0;
  private hideTimeout: number | null = null;

  public incrementBlockedCount(count: number): void {
    this.blockedCount += count;
    this.show();
  }

  private show(): void {
    // If a hide timer is scheduled, cancel it.
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
    }

    if (!this.notificationElement) {
      this.notificationElement = document.createElement('div');
      this.notificationElement.className = 'topaz-notification';
      document.body.appendChild(this.notificationElement);
      // Trigger fade-in animation.
      setTimeout(() => this.notificationElement?.classList.add('topaz-notification-visible'), 10);
    }
    
    this.notificationElement.textContent = `${this.blockedCount} ${this.blockedCount > 1 ? 'items' : 'item'} blocked`;

    // Schedule the notification to hide after a few seconds.
    this.hideTimeout = window.setTimeout(() => this.hide(), 4000);
  }

  private hide(): void {
    if (this.notificationElement) {
      this.notificationElement.classList.remove('topaz-notification-visible');
      // Remove the element from the DOM after the transition ends.
      setTimeout(() => {
        this.notificationElement?.remove();
        this.notificationElement = null;
        this.blockedCount = 0; // Reset count for the next batch.
      }, 300);
    }
  }

  public showError(message: string): void {
    this.blockedCount = 0; // Don't mix counts with errors
    this.show();
    if(this.notificationElement) {
      this.notificationElement.textContent = `Error: ${message}`;
      this.notificationElement.style.backgroundColor = '#d32f2f';
    }
  }
}

export default NotificationManager;
'''

# ==============================================================================
# S C R I P T   E X E C U T I O N
# ==============================================================================

def create_project_files():
    """
    Main function to generate the file structure and content.
    """
    base_dir = "src"
    print(f"Generating simplified extension architecture in '{base_dir}/'...")

    for file_path, content in files.items():
        full_path = os.path.join(base_dir, file_path)
        
        # Ensure the directory exists
        dir_name = os.path.dirname(full_path)
        if not os.path.exists(dir_name):
            os.makedirs(dir_name)
            
        # Write the file content
        try:
            with open(full_path, "w", encoding="utf-8") as f:
                f.write(content)
            print(f"  ✓ Created {full_path}")
        except IOError as e:
            print(f"  ✗ FAILED to create {full_path}: {e}")

    print("\nGeneration complete!")
    print("You can now build the project using your TypeScript compiler (e.g., `tsc`).")

if __name__ == "__main__":
    create_project_files()