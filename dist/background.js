/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/background/api.ts":
/*!*******************************!*\
  !*** ./src/background/api.ts ***!
  \*******************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   API: () => (/* binding */ API)
/* harmony export */ });
/* harmony import */ var _shared_config__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../shared/config */ "./src/shared/config.ts");
 // IMPORT THIS
class API {
    constructor() {
        this.VISITOR_ID_KEY = 'topaz_visitor_id';
    }
    /**
     * Generate a unique visitor ID
     */
    generateVisitorId() {
        return ('visitor_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36));
    }
    /**
     * Get or create visitor ID from storage
     */
    async getVisitorId() {
        try {
            const result = await chrome.storage.local.get([this.VISITOR_ID_KEY]);
            if (result[this.VISITOR_ID_KEY]) {
                return result[this.VISITOR_ID_KEY];
            }
            // Generate new visitor ID if none exists
            const newVisitorId = this.generateVisitorId();
            await chrome.storage.local.set({ [this.VISITOR_ID_KEY]: newVisitorId });
            return newVisitorId;
        }
        catch (error) {
            // Return a temporary ID if storage fails
            return this.generateVisitorId();
        }
    }
    async fetchDistractingChunks(gridStructure, currentUrl, whitelist, blacklist) {
        try {
            const visitorId = await this.getVisitorId();
            const requestBody = {
                gridStructure,
                currentUrl,
                whitelist,
                blacklist,
                visitorId,
            };
            const response = await fetch(`${_shared_config__WEBPACK_IMPORTED_MODULE_0__.Config.API_BASE_URL}/fetch_distracting_chunks`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestBody),
            });
            if (!response.ok) {
                // Try to get the actual error message from the response body
                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    if (errorData?.detail) {
                        errorMessage = errorData.detail;
                    }
                }
                catch (parseError) {
                    // Keep the default error message if JSON parsing fails
                }
                throw new Error(errorMessage);
            }
            const data = await response.json();
            return { success: true, data };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown API error';
            return { success: false, error: errorMessage };
        }
    }
}


/***/ }),

/***/ "./src/background/core/BackgroundController.ts":
/*!*****************************************************!*\
  !*** ./src/background/core/BackgroundController.ts ***!
  \*****************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   BackgroundController: () => (/* binding */ BackgroundController)
/* harmony export */ });
/* harmony import */ var _EventBus__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./EventBus */ "./src/background/core/EventBus.ts");
/* harmony import */ var _managers_StateManager__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! ../managers/StateManager */ "./src/background/managers/StateManager.ts");
/* harmony import */ var _managers_TabManager__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! ../managers/TabManager */ "./src/background/managers/TabManager.ts");
/* harmony import */ var _managers_MessageRouter__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ../managers/MessageRouter */ "./src/background/managers/MessageRouter.ts");
/* harmony import */ var _api__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__(/*! ../api */ "./src/background/api.ts");
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_5__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");






class BackgroundController {
    constructor() {
        this.eventBus = new _EventBus__WEBPACK_IMPORTED_MODULE_0__.EventBus();
        this.api = new _api__WEBPACK_IMPORTED_MODULE_4__.API();
        this.stateManager = new _managers_StateManager__WEBPACK_IMPORTED_MODULE_1__.StateManager(this.eventBus);
        this.tabManager = new _managers_TabManager__WEBPACK_IMPORTED_MODULE_2__.TabManager();
        this.messageRouter = new _managers_MessageRouter__WEBPACK_IMPORTED_MODULE_3__.MessageRouter(this.eventBus);
        this.registerMessageHandlers();
        this.setupEventListeners();
    }
    async initialize() {
        await this.stateManager.initialize();
    }
    setupEventListeners() {
        this.eventBus.on('EXTENSION_TOGGLED', this.handleExtensionStateChange.bind(this));
    }
    registerMessageHandlers() {
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE, this.handleAnalyzeGridStructure.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED, this.handleCheckAnalysisRequired.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.EXTENSION_TOGGLED, this.handleExtensionToggled.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GET_SITE_SETTINGS, this.handleGetSiteSettings.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.UPDATE_CUSTOM_LISTS, this.handleUpdateCustomLists.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GET_TOAST_ENABLED, this.handleGetToastEnabled.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.CONTENT_BLOCKED, this.handleContentBlocked.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GRID_CHILDREN_BLOCKED, this.handleGridChildrenBlocked.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GET_USER_SETTINGS, this.handleGetUserSettings.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.UPDATE_USER_SETTINGS, this.handleUpdateUserSettings.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GET_EXTENSION_STATE, this.handleGetExtensionState.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GET_BLOCK_STATS, this.handleGetBlockStats.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.POPUP_OPENED, this.handlePopupOpened.bind(this));
    }
    // --- Message Handlers ---
    async handleExtensionToggled(message) {
        try {
            const { enabled } = message;
            if (typeof enabled !== 'boolean') {
                return { success: false, error: "Invalid enabled value" };
            }
            await this.stateManager.setExtensionEnabled(enabled);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to toggle extension" };
        }
    }
    async handleGetUserSettings(message) {
        try {
            const state = this.stateManager.getState();
            // Get showBlockCounter from storage
            const result = await chrome.storage.local.get(['showBlockCounter']);
            const showBlockCounter = result.showBlockCounter !== undefined ? result.showBlockCounter : true;
            return {
                success: true,
                data: {
                    extensionEnabled: state.extensionEnabled,
                    customizationToggle: false, // Default to false as per the new simplified design
                    showBlockCounter: showBlockCounter,
                    profiles: state.profiles
                }
            };
        }
        catch (error) {
            return { success: false, error: "Failed to get user settings" };
        }
    }
    async handleUpdateUserSettings(message) {
        try {
            const { settings } = message;
            if (!settings) {
                return { success: false, error: "No settings provided" };
            }
            // Store the showBlockCounter setting in chrome.storage.local
            if (settings.showBlockCounter !== undefined) {
                await chrome.storage.local.set({ showBlockCounter: settings.showBlockCounter });
            }
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to update user settings" };
        }
    }
    async handleGetExtensionState(message) {
        try {
            const state = this.stateManager.getState();
            return {
                success: true,
                data: {
                    enabled: state.extensionEnabled
                }
            };
        }
        catch (error) {
            return { success: false, error: "Failed to get extension state" };
        }
    }
    async handleGetBlockStats(message) {
        try {
            const stats = await this.getBlockStats();
            const today = new Date().toISOString().split('T')[0];
            const blockedToday = stats.dailyStats[today] || 0;
            return {
                success: true,
                data: {
                    globalBlockStats: {
                        blockedToday: blockedToday,
                        totalBlocked: stats.totalBlocked
                    }
                }
            };
        }
        catch (error) {
            return { success: false, error: "Failed to get block stats" };
        }
    }
    async handlePopupOpened(message) {
        try {
            // Handle popup opened event if needed
            // For now, this is a no-op
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to handle popup opened" };
        }
    }
    async handleAnalyzeGridStructure(message, sender) {
        const { gridStructure } = message;
        const tabId = sender.tab?.id;
        const url = sender.tab?.url;
        if (!gridStructure || !tabId || !url) {
            return { success: false, error: "Request from content script is missing required data." };
        }
        try {
            await this.analyzeGridStructure(gridStructure, url, tabId);
            return { success: true, data: "Analysis complete and hide command sent." };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown analysis error occurred.";
            console.error('Grid analysis failed:', errorMessage);
            return { success: false, error: errorMessage };
        }
    }
    async handleCheckAnalysisRequired(message, sender) {
        try {
            const url = sender.tab?.url;
            if (!url) {
                return { success: true, data: { analysisRequired: false } };
            }
            const hostname = new URL(url).hostname.replace('www.', '');
            const profile = this.getActiveProfileForSite(hostname);
            // Analysis is required if extension is enabled and there's an active profile for the site
            const analysisRequired = !!profile;
            return { success: true, data: { analysisRequired } };
        }
        catch (error) {
            return { success: false, error: "Failed to check analysis requirement" };
        }
    }
    async handleGetSiteSettings(message) {
        try {
            const { hostname } = message;
            if (!hostname) {
                return { success: false, error: "Missing hostname" };
            }
            const profile = this.getActiveProfileForSite(hostname);
            if (!profile) {
                return {
                    success: true,
                    data: {
                        defaultWhitelist: [], defaultBlacklist: [],
                        customWhitelist: [], customBlacklist: []
                    }
                };
            }
            return {
                success: true,
                data: {
                    defaultWhitelist: profile.whitelistTags, defaultBlacklist: profile.blacklistTags,
                    customWhitelist: profile.customWhitelist, customBlacklist: profile.customBlacklist
                }
            };
        }
        catch (error) {
            return { success: false, error: "Failed to get site settings" };
        }
    }
    async handleUpdateCustomLists(message) {
        try {
            const { hostname, customWhitelist, customBlacklist } = message;
            if (!hostname || !Array.isArray(customWhitelist) || !Array.isArray(customBlacklist)) {
                return { success: false, error: "Invalid parameters" };
            }
            const state = this.stateManager.getState();
            const profile = state.profiles.find(p => p.allowedWebsites.some(site => hostname.includes(site)));
            if (!profile) {
                return { success: false, error: "No profile found for site" };
            }
            profile.customWhitelist = customWhitelist;
            profile.customBlacklist = customBlacklist;
            await this.stateManager.saveState();
            // Trigger re-analysis on all tabs for this site
            const tabs = await chrome.tabs.query({});
            const matchingTabs = tabs.filter(tab => {
                if (!tab.url || !tab.id)
                    return false;
                try {
                    const tabHostname = new URL(tab.url).hostname.replace('www.', '');
                    return profile.allowedWebsites.some(site => tabHostname.includes(site));
                }
                catch {
                    return false;
                }
            });
            // Send re-analyze message to matching tabs
            for (const tab of matchingTabs) {
                if (tab.id) {
                    // First send disable to clear current state
                    await this.tabManager.sendMessageToTab(tab.id, {
                        type: _shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.DISABLE,
                        revive: false
                    });
                    // Then send enable to re-analyze with new settings
                    await this.tabManager.sendMessageToTab(tab.id, {
                        type: _shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.ENABLE
                    });
                }
            }
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to update custom lists" };
        }
    }
    async handleGetToastEnabled(message, sender) {
        try {
            // Get the showBlockCounter setting from storage
            const result = await chrome.storage.local.get(['showBlockCounter']);
            const showBlockCounter = result.showBlockCounter !== undefined ? result.showBlockCounter : true;
            return { success: true, data: { showBlockCounter } };
        }
        catch (error) {
            return { success: false, error: "Failed to get toast enabled setting" };
        }
    }
    async handleContentBlocked(message, sender) {
        try {
            const { blockedCount, currentUrl } = message;
            // Update block stats
            await this.updateBlockStats(blockedCount);
            console.log(`Content blocked: ${blockedCount} items on ${currentUrl}`);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to process content blocked event" };
        }
    }
    async handleGridChildrenBlocked(message, sender) {
        try {
            const { count, url } = message;
            // Update block stats
            await this.updateBlockStats(count);
            console.log(`Grid children blocked: ${count} items on ${url}`);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to process grid children blocked event" };
        }
    }
    async analyzeGridStructure(gridStructure, url, tabId) {
        const hostname = new URL(url).hostname.replace('www.', '');
        const profile = this.getActiveProfileForSite(hostname);
        if (!profile)
            return;
        const whitelist = [...profile.whitelistTags, ...profile.customWhitelist];
        const blacklist = [...profile.blacklistTags, ...profile.customBlacklist];
        const response = await this.api.fetchDistractingChunks(gridStructure, url, whitelist, blacklist);
        if (response.success && response.data) {
            // Calculate total flagged count for the notification
            const totalFlaggedCount = response.data.reduce((total, gridInstruction) => {
                const childIds = Object.values(gridInstruction)[0] || [];
                return total + childIds.length;
            }, 0);
            // Send the grid instructions in the format expected by the content script
            await this.tabManager.sendMessageToTab(tabId, {
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.HIDE_GRID_CHILDREN,
                gridInstructions: response.data,
                totalFlaggedCount: totalFlaggedCount
            });
        }
        else if (!response.success) {
            throw new Error(response.error || "API analysis failed");
        }
    }
    getActiveProfileForSite(hostname) {
        const state = this.stateManager.getState();
        if (!state.extensionEnabled)
            return null;
        return state.profiles.find(profile => profile.isEnabled &&
            profile.allowedWebsites.some(site => hostname.includes(site))) || null;
    }
    handleExtensionStateChange(data) {
        const messageType = data.enabled ? _shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.ENABLE : _shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.DISABLE;
        if (data.enabled) {
            // When enabling, send enable message to trigger re-analysis
            this.tabManager.sendMessageToAllTabs({ type: messageType });
        }
        else {
            // When disabling, include revive flag to restore hidden elements
            this.tabManager.sendMessageToAllTabs({ type: messageType, revive: true });
        }
    }
    async getBlockStats() {
        try {
            const result = await chrome.storage.local.get(['blockStats']);
            if (result.blockStats) {
                return result.blockStats;
            }
            // Return default stats if none exist
            return {
                dailyStats: {},
                totalBlocked: 0
            };
        }
        catch (error) {
            console.error('Failed to get block stats:', error);
            return {
                dailyStats: {},
                totalBlocked: 0
            };
        }
    }
    async updateBlockStats(count) {
        if (count <= 0)
            return;
        try {
            const stats = await this.getBlockStats();
            const today = new Date().toISOString().split('T')[0];
            // Update daily stats
            if (!stats.dailyStats[today]) {
                stats.dailyStats[today] = 0;
            }
            stats.dailyStats[today] += count;
            // Update total
            stats.totalBlocked += count;
            // Clean up old daily stats (keep only last 30 days)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const cutoffDate = thirtyDaysAgo.toISOString().split('T')[0];
            Object.keys(stats.dailyStats).forEach(date => {
                if (date < cutoffDate) {
                    delete stats.dailyStats[date];
                }
            });
            // Save updated stats
            await chrome.storage.local.set({ blockStats: stats });
        }
        catch (error) {
            console.error('Failed to update block stats:', error);
        }
    }
}


/***/ }),

/***/ "./src/background/core/EventBus.ts":
/*!*****************************************!*\
  !*** ./src/background/core/EventBus.ts ***!
  \*****************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   EventBus: () => (/* binding */ EventBus)
/* harmony export */ });
class EventBus {
    constructor() {
        this.events = new Map();
    }
    on(eventName, callback) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, new Set());
        }
        const callbacks = this.events.get(eventName);
        callbacks.add(callback);
        return () => {
            callbacks.delete(callback);
            if (callbacks.size === 0) {
                this.events.delete(eventName);
            }
        };
    }
    emit(eventName, data) {
        const callbacks = this.events.get(eventName);
        if (callbacks) {
            callbacks.forEach(callback => callback(data));
        }
    }
}


/***/ }),

/***/ "./src/background/managers/MessageRouter.ts":
/*!**************************************************!*\
  !*** ./src/background/managers/MessageRouter.ts ***!
  \**************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   MessageRouter: () => (/* binding */ MessageRouter)
/* harmony export */ });
class MessageRouter {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.handlers = new Map();
        this.setupMessageListener();
    }
    registerHandler(messageType, handler) {
        this.handlers.set(messageType, handler);
    }
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // Keep channel open for async response
        });
    }
    async handleMessage(message, sender, sendResponse) {
        try {
            const handler = this.handlers.get(message.type);
            if (handler) {
                const response = await handler(message, sender);
                sendResponse(response);
            }
            else {
                sendResponse({ success: false, error: "Unknown message type" });
            }
        }
        catch (error) {
            sendResponse({ success: false, error: "Message handling failed" });
        }
    }
}


/***/ }),

/***/ "./src/background/managers/StateManager.ts":
/*!*************************************************!*\
  !*** ./src/background/managers/StateManager.ts ***!
  \*************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   StateManager: () => (/* binding */ StateManager)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

class StateManager {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.state = {
            extensionEnabled: true,
            profiles: [],
        };
    }
    async initialize() {
        await this.loadState();
        await this.initializeBlockStats();
    }
    async loadState() {
        try {
            const result = await chrome.storage.local.get([
                _shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.EXTENSION_ENABLED,
                _shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.PROFILES
            ]);
            // Load extension enabled state
            this.state.extensionEnabled = result[_shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.EXTENSION_ENABLED] !== undefined
                ? result[_shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.EXTENSION_ENABLED]
                : true;
            // Load profiles or use defaults
            this.state.profiles = result[_shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.PROFILES]
                ? result[_shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.PROFILES]
                : [..._shared_constants__WEBPACK_IMPORTED_MODULE_0__.DEFAULT_PROFILES];
        }
        catch (error) {
            console.error('Failed to load state from storage:', error);
            // Fall back to defaults on error
            this.state.extensionEnabled = true;
            this.state.profiles = [..._shared_constants__WEBPACK_IMPORTED_MODULE_0__.DEFAULT_PROFILES];
        }
    }
    async saveState() {
        try {
            await chrome.storage.local.set({
                [_shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.EXTENSION_ENABLED]: this.state.extensionEnabled,
                [_shared_constants__WEBPACK_IMPORTED_MODULE_0__.STORAGE_KEYS.PROFILES]: this.state.profiles
            });
        }
        catch (error) {
            console.error('Failed to save state to storage:', error);
            throw error;
        }
    }
    getState() {
        return this.state;
    }
    async setExtensionEnabled(enabled) {
        this.state.extensionEnabled = enabled;
        await this.saveState();
        this.eventBus.emit('EXTENSION_TOGGLED', { enabled });
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS.STATE_CHANGED, this.state);
    }
    async getRulesForSite(hostname) {
        return { whitelist: [], blacklist: [] };
    }
    async updateCustomListsForSite(hostname, customWhitelist, customBlacklist) { }
    async initializeBlockStats() {
        try {
            const result = await chrome.storage.local.get(['blockStats']);
            if (!result.blockStats) {
                // Initialize stats for new or existing users who don't have stats yet
                const initialStats = {
                    dailyStats: {},
                    totalBlocked: 0
                };
                await chrome.storage.local.set({ blockStats: initialStats });
            }
        }
        catch (error) {
            console.error('Failed to initialize block stats:', error);
        }
    }
}


/***/ }),

/***/ "./src/background/managers/TabManager.ts":
/*!***********************************************!*\
  !*** ./src/background/managers/TabManager.ts ***!
  \***********************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   TabManager: () => (/* binding */ TabManager)
/* harmony export */ });
class TabManager {
    constructor() {
        this.setupTabListeners();
    }
    setupTabListeners() {
        chrome.tabs.onCreated.addListener(this.handleTabCreated.bind(this));
        chrome.tabs.onUpdated.addListener(this.handleTabUpdated.bind(this));
        chrome.tabs.onRemoved.addListener(this.handleTabRemoved.bind(this));
    }
    handleTabCreated(tab) {
        // Tab creation handled by manifest content script injection
    }
    handleTabUpdated(tabId, changeInfo, tab) {
        if (changeInfo.url) {
            // URL changed - notify content script to reset
            this.sendMessageToTab(tabId, { type: 'URL_CHANGED', url: changeInfo.url });
        }
    }
    handleTabRemoved(tabId) {
        // Cleanup any tab-specific data if needed
    }
    async sendMessageToTab(tabId, message) {
        try {
            return await chrome.tabs.sendMessage(tabId, message);
        }
        catch (error) {
            // Tab might not have content script - ignore gracefully
            return null;
        }
    }
    async sendMessageToAllTabs(message) {
        try {
            const tabs = await chrome.tabs.query({});
            const promises = tabs.map(tab => {
                if (tab.id) {
                    return this.sendMessageToTab(tab.id, message);
                }
                return Promise.resolve(null);
            });
            await Promise.allSettled(promises);
        }
        catch (error) {
            console.error('Failed to broadcast message to tabs:', error);
        }
    }
}


/***/ }),

/***/ "./src/shared/config.ts":
/*!******************************!*\
  !*** ./src/shared/config.ts ***!
  \******************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   Config: () => (/* binding */ Config)
/* harmony export */ });
// src/shared/config.ts
// --- Configuration ---
// Set this boolean to `false` for development builds to use development settings.
const isProduction = "development" === 'production';
const prodConfig = {
    API_BASE_URL: 'https://my.topazblock.com',
};
const devConfig = {
    API_BASE_URL: 'http://localhost:8000',
};
const Config = isProduction ? prodConfig : devConfig;


/***/ }),

/***/ "./src/shared/constants.ts":
/*!*********************************!*\
  !*** ./src/shared/constants.ts ***!
  \*********************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   CSS_CLASSES: () => (/* binding */ CSS_CLASSES),
/* harmony export */   DATA_ATTRIBUTES: () => (/* binding */ DATA_ATTRIBUTES),
/* harmony export */   DEFAULT_PROFILES: () => (/* binding */ DEFAULT_PROFILES),
/* harmony export */   ELEMENT_STATES: () => (/* binding */ ELEMENT_STATES),
/* harmony export */   EVENTS: () => (/* binding */ EVENTS),
/* harmony export */   GRID_VALIDATION: () => (/* binding */ GRID_VALIDATION),
/* harmony export */   HARDCODED_TAGS_TO_IGNORE: () => (/* binding */ HARDCODED_TAGS_TO_IGNORE),
/* harmony export */   HIDING_METHODS: () => (/* binding */ HIDING_METHODS),
/* harmony export */   MESSAGE_TYPES: () => (/* binding */ MESSAGE_TYPES),
/* harmony export */   SIMPLE_CONTENT_TAGS: () => (/* binding */ SIMPLE_CONTENT_TAGS),
/* harmony export */   STORAGE_KEYS: () => (/* binding */ STORAGE_KEYS),
/* harmony export */   TIMINGS: () => (/* binding */ TIMINGS)
/* harmony export */ });
// --- Message Types ---
const MESSAGE_TYPES = {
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
};
// --- Internal Event Bus Events ---
const EVENTS = {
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
};
// --- UI Constants ---
const HIDING_METHODS = {
    DISPLAY: "display",
    HEIGHT: "height",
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
// --- Timing Constants ---
const TIMINGS = {
    MUTATION_DEBOUNCE: 500,
    ANALYSIS_TIMEOUT: 3000,
    NOTIFICATION_DISPLAY: 5000,
    NOTIFICATION_FADE: 2500,
    COUNTER_ANIMATION_SHORT: 400,
    COUNTER_ANIMATION_LONG: 800
};
// --- Grid Detection Constants ---
const GRID_VALIDATION = {
    MIN_CHILDREN: 2,
    MIN_TEXT_LENGTH: 10,
    MIN_SIMILAR_ITEMS: 3,
    MAX_CARD_DEPTH: 15,
    CLUSTER_SCORE_CAP: 10,
    VIEWPORT_WIDTH_THRESHOLD: 0.9
};
// --- DOM Elements to Ignore ---
const HARDCODED_TAGS_TO_IGNORE = new Set([
    "SCRIPT", "STYLE", "LINK", "NOSCRIPT", "META", "TITLE"
]);
const SIMPLE_CONTENT_TAGS = new Set([
    "P", "SPAN", "A", "LI", "H1", "H2", "H3", "H4", "H5", "H6",
    "EM", "STRONG", "I", "B", "U", "SUB", "SUP", "CODE", "IMG"
]);
// --- Storage Keys ---
const STORAGE_KEYS = {
    EXTENSION_ENABLED: "topaz_extensionEnabled",
    PROFILES: "topaz_profiles",
};
// --- Default Profiles ---
const DEFAULT_PROFILES = [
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


/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
/*!**************************************!*\
  !*** ./src/background/background.ts ***!
  \**************************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var _core_BackgroundController__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./core/BackgroundController */ "./src/background/core/BackgroundController.ts");

const controller = new _core_BackgroundController__WEBPACK_IMPORTED_MODULE_0__.BackgroundController();
controller.initialize();

})();

/******/ })()
;
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFja2dyb3VuZC5qcyIsIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBMEMsQ0FBQztBQUNwQztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSw2Q0FBNkMscUNBQXFDO0FBQ2xGO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSw0Q0FBNEMsa0RBQU0sY0FBYztBQUNoRTtBQUNBO0FBQ0E7QUFDQSxpQkFBaUI7QUFDakI7QUFDQSxhQUFhO0FBQ2I7QUFDQTtBQUNBLDJDQUEyQyxnQkFBZ0IsSUFBSSxvQkFBb0I7QUFDbkY7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQ3JFc0M7QUFDa0I7QUFDSjtBQUNNO0FBQzdCO0FBQzBCO0FBQ2hEO0FBQ1A7QUFDQSw0QkFBNEIsK0NBQVE7QUFDcEMsdUJBQXVCLHFDQUFHO0FBQzFCLGdDQUFnQyxnRUFBWTtBQUM1Qyw4QkFBOEIsNERBQVU7QUFDeEMsaUNBQWlDLGtFQUFhO0FBQzlDO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsMkNBQTJDLDREQUFhO0FBQ3hELDJDQUEyQyw0REFBYTtBQUN4RCwyQ0FBMkMsNERBQWE7QUFDeEQsMkNBQTJDLDREQUFhO0FBQ3hELDJDQUEyQyw0REFBYTtBQUN4RCwyQ0FBMkMsNERBQWE7QUFDeEQsMkNBQTJDLDREQUFhO0FBQ3hELDJDQUEyQyw0REFBYTtBQUN4RCwyQ0FBMkMsNERBQWE7QUFDeEQsMkNBQTJDLDREQUFhO0FBQ3hELDJDQUEyQyw0REFBYTtBQUN4RCwyQ0FBMkMsNERBQWE7QUFDeEQsMkNBQTJDLDREQUFhO0FBQ3hEO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esb0JBQW9CLFVBQVU7QUFDOUI7QUFDQSx5QkFBeUI7QUFDekI7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esb0JBQW9CLFdBQVc7QUFDL0I7QUFDQSx5QkFBeUI7QUFDekI7QUFDQTtBQUNBO0FBQ0EsaURBQWlELDZDQUE2QztBQUM5RjtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckI7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQSxnQkFBZ0IsZ0JBQWdCO0FBQ2hDO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckI7QUFDQTtBQUNBO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EseUJBQXlCLHVCQUF1QjtBQUNoRDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCLHVCQUF1QjtBQUM1QztBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esb0JBQW9CLFdBQVc7QUFDL0I7QUFDQSx5QkFBeUI7QUFDekI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQTtBQUNBLG9CQUFvQiw2Q0FBNkM7QUFDakU7QUFDQSx5QkFBeUI7QUFDekI7QUFDQTtBQUNBO0FBQ0E7QUFDQSx5QkFBeUI7QUFDekI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLG1EQUFtRDtBQUNuRDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGFBQWE7QUFDYjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsOEJBQThCLDREQUFhO0FBQzNDO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQSw4QkFBOEIsNERBQWE7QUFDM0MscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckI7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQix1QkFBdUI7QUFDNUM7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQTtBQUNBLG9CQUFvQiwyQkFBMkI7QUFDL0M7QUFDQTtBQUNBLDRDQUE0QyxjQUFjLFdBQVcsV0FBVztBQUNoRixxQkFBcUI7QUFDckI7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQjtBQUNBO0FBQ0E7QUFDQTtBQUNBLG9CQUFvQixhQUFhO0FBQ2pDO0FBQ0E7QUFDQSxrREFBa0QsT0FBTyxXQUFXLElBQUk7QUFDeEUscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsYUFBYTtBQUNiO0FBQ0E7QUFDQSxzQkFBc0IsNERBQWE7QUFDbkM7QUFDQTtBQUNBLGFBQWE7QUFDYjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLDJDQUEyQyw0REFBYSxVQUFVLDREQUFhO0FBQy9FO0FBQ0E7QUFDQSxtREFBbUQsbUJBQW1CO0FBQ3RFO0FBQ0E7QUFDQTtBQUNBLG1EQUFtRCxpQ0FBaUM7QUFDcEY7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSw4QkFBOEI7QUFDOUI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsOEJBQThCO0FBQzlCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsYUFBYTtBQUNiO0FBQ0EsNkNBQTZDLG1CQUFtQjtBQUNoRTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7OztBQzdXTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7OztBQ3ZCTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSx5QkFBeUI7QUFDekIsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLCtCQUErQiwrQ0FBK0M7QUFDOUU7QUFDQTtBQUNBO0FBQ0EsMkJBQTJCLGtEQUFrRDtBQUM3RTtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7Ozs7QUM5QmdGO0FBQ3pFO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGdCQUFnQiwyREFBWTtBQUM1QixnQkFBZ0IsMkRBQVk7QUFDNUI7QUFDQTtBQUNBLGlEQUFpRCwyREFBWTtBQUM3RCx5QkFBeUIsMkRBQVk7QUFDckM7QUFDQTtBQUNBLHlDQUF5QywyREFBWTtBQUNyRCx5QkFBeUIsMkRBQVk7QUFDckMsc0JBQXNCLCtEQUFnQjtBQUN0QztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esc0NBQXNDLCtEQUFnQjtBQUN0RDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsaUJBQWlCLDJEQUFZO0FBQzdCLGlCQUFpQiwyREFBWTtBQUM3QixhQUFhO0FBQ2I7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esa0RBQWtELFNBQVM7QUFDM0QsMkJBQTJCLHFEQUFNO0FBQ2pDO0FBQ0E7QUFDQSxpQkFBaUI7QUFDakI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGtDQUFrQztBQUNsQztBQUNBO0FBQ0EsaURBQWlELDBCQUEwQjtBQUMzRTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTs7Ozs7Ozs7Ozs7Ozs7O0FDNUVPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLDJDQUEyQywwQ0FBMEM7QUFDckY7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxtREFBbUQ7QUFDbkQ7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGFBQWE7QUFDYjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTs7Ozs7Ozs7Ozs7Ozs7O0FDN0NBO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQixhQUFvQjtBQUN6QztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUNWUDtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMOzs7Ozs7O1VDcktBO1VBQ0E7O1VBRUE7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7O1VBRUE7VUFDQTs7VUFFQTtVQUNBO1VBQ0E7Ozs7O1dDdEJBO1dBQ0E7V0FDQTtXQUNBO1dBQ0EseUNBQXlDLHdDQUF3QztXQUNqRjtXQUNBO1dBQ0EsRTs7Ozs7V0NQQSx3Rjs7Ozs7V0NBQTtXQUNBO1dBQ0E7V0FDQSx1REFBdUQsaUJBQWlCO1dBQ3hFO1dBQ0EsZ0RBQWdELGFBQWE7V0FDN0QsRTs7Ozs7Ozs7Ozs7O0FDTm1FO0FBQ25FLHVCQUF1Qiw0RUFBb0I7QUFDM0MiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9hcGkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvY29yZS9CYWNrZ3JvdW5kQ29udHJvbGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9jb3JlL0V2ZW50QnVzLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL21hbmFnZXJzL01lc3NhZ2VSb3V0ZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvbWFuYWdlcnMvU3RhdGVNYW5hZ2VyLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL21hbmFnZXJzL1RhYk1hbmFnZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25maWcudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvYmFja2dyb3VuZC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBDb25maWcgfSBmcm9tIFwiLi4vc2hhcmVkL2NvbmZpZ1wiOyAvLyBJTVBPUlQgVEhJU1xuZXhwb3J0IGNsYXNzIEFQSSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuVklTSVRPUl9JRF9LRVkgPSAndG9wYXpfdmlzaXRvcl9pZCc7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdlbmVyYXRlIGEgdW5pcXVlIHZpc2l0b3IgSURcbiAgICAgKi9cbiAgICBnZW5lcmF0ZVZpc2l0b3JJZCgpIHtcbiAgICAgICAgcmV0dXJuICgndmlzaXRvcl8nICsgTWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc3Vic3RyKDIsIDkpICsgJ18nICsgRGF0ZS5ub3coKS50b1N0cmluZygzNikpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgb3IgY3JlYXRlIHZpc2l0b3IgSUQgZnJvbSBzdG9yYWdlXG4gICAgICovXG4gICAgYXN5bmMgZ2V0VmlzaXRvcklkKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFt0aGlzLlZJU0lUT1JfSURfS0VZXSk7XG4gICAgICAgICAgICBpZiAocmVzdWx0W3RoaXMuVklTSVRPUl9JRF9LRVldKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlc3VsdFt0aGlzLlZJU0lUT1JfSURfS0VZXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIEdlbmVyYXRlIG5ldyB2aXNpdG9yIElEIGlmIG5vbmUgZXhpc3RzXG4gICAgICAgICAgICBjb25zdCBuZXdWaXNpdG9ySWQgPSB0aGlzLmdlbmVyYXRlVmlzaXRvcklkKCk7XG4gICAgICAgICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoeyBbdGhpcy5WSVNJVE9SX0lEX0tFWV06IG5ld1Zpc2l0b3JJZCB9KTtcbiAgICAgICAgICAgIHJldHVybiBuZXdWaXNpdG9ySWQ7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBSZXR1cm4gYSB0ZW1wb3JhcnkgSUQgaWYgc3RvcmFnZSBmYWlsc1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZ2VuZXJhdGVWaXNpdG9ySWQoKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBmZXRjaERpc3RyYWN0aW5nQ2h1bmtzKGdyaWRTdHJ1Y3R1cmUsIGN1cnJlbnRVcmwsIHdoaXRlbGlzdCwgYmxhY2tsaXN0KSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB2aXNpdG9ySWQgPSBhd2FpdCB0aGlzLmdldFZpc2l0b3JJZCgpO1xuICAgICAgICAgICAgY29uc3QgcmVxdWVzdEJvZHkgPSB7XG4gICAgICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZSxcbiAgICAgICAgICAgICAgICBjdXJyZW50VXJsLFxuICAgICAgICAgICAgICAgIHdoaXRlbGlzdCxcbiAgICAgICAgICAgICAgICBibGFja2xpc3QsXG4gICAgICAgICAgICAgICAgdmlzaXRvcklkLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goYCR7Q29uZmlnLkFQSV9CQVNFX1VSTH0vZmV0Y2hfZGlzdHJhY3RpbmdfY2h1bmtzYCwge1xuICAgICAgICAgICAgICAgIG1ldGhvZDogXCJQT1NUXCIsXG4gICAgICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAgICAgICBcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIixcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHJlcXVlc3RCb2R5KSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKCFyZXNwb25zZS5vaykge1xuICAgICAgICAgICAgICAgIC8vIFRyeSB0byBnZXQgdGhlIGFjdHVhbCBlcnJvciBtZXNzYWdlIGZyb20gdGhlIHJlc3BvbnNlIGJvZHlcbiAgICAgICAgICAgICAgICBsZXQgZXJyb3JNZXNzYWdlID0gYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9OiAke3Jlc3BvbnNlLnN0YXR1c1RleHR9YDtcbiAgICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBlcnJvckRhdGEgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChlcnJvckRhdGE/LmRldGFpbCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZXJyb3JNZXNzYWdlID0gZXJyb3JEYXRhLmRldGFpbDtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjYXRjaCAocGFyc2VFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICAvLyBLZWVwIHRoZSBkZWZhdWx0IGVycm9yIG1lc3NhZ2UgaWYgSlNPTiBwYXJzaW5nIGZhaWxzXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihlcnJvck1lc3NhZ2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGEgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogJ1Vua25vd24gQVBJIGVycm9yJztcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogZXJyb3JNZXNzYWdlIH07XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJpbXBvcnQgeyBFdmVudEJ1cyB9IGZyb20gXCIuL0V2ZW50QnVzXCI7XG5pbXBvcnQgeyBTdGF0ZU1hbmFnZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvU3RhdGVNYW5hZ2VyXCI7XG5pbXBvcnQgeyBUYWJNYW5hZ2VyIH0gZnJvbSBcIi4uL21hbmFnZXJzL1RhYk1hbmFnZXJcIjtcbmltcG9ydCB7IE1lc3NhZ2VSb3V0ZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvTWVzc2FnZVJvdXRlclwiO1xuaW1wb3J0IHsgQVBJIH0gZnJvbSBcIi4uL2FwaVwiO1xuaW1wb3J0IHsgTUVTU0FHRV9UWVBFUyB9IGZyb20gXCIuLi8uLi9zaGFyZWQvY29uc3RhbnRzXCI7XG5leHBvcnQgY2xhc3MgQmFja2dyb3VuZENvbnRyb2xsZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gbmV3IEV2ZW50QnVzKCk7XG4gICAgICAgIHRoaXMuYXBpID0gbmV3IEFQSSgpO1xuICAgICAgICB0aGlzLnN0YXRlTWFuYWdlciA9IG5ldyBTdGF0ZU1hbmFnZXIodGhpcy5ldmVudEJ1cyk7XG4gICAgICAgIHRoaXMudGFiTWFuYWdlciA9IG5ldyBUYWJNYW5hZ2VyKCk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlciA9IG5ldyBNZXNzYWdlUm91dGVyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLnJlZ2lzdGVyTWVzc2FnZUhhbmRsZXJzKCk7XG4gICAgICAgIHRoaXMuc2V0dXBFdmVudExpc3RlbmVycygpO1xuICAgIH1cbiAgICBhc3luYyBpbml0aWFsaXplKCkge1xuICAgICAgICBhd2FpdCB0aGlzLnN0YXRlTWFuYWdlci5pbml0aWFsaXplKCk7XG4gICAgfVxuICAgIHNldHVwRXZlbnRMaXN0ZW5lcnMoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oJ0VYVEVOU0lPTl9UT0dHTEVEJywgdGhpcy5oYW5kbGVFeHRlbnNpb25TdGF0ZUNoYW5nZS5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgcmVnaXN0ZXJNZXNzYWdlSGFuZGxlcnMoKSB7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5BTkFMWVpFX0dSSURfU1RSVUNUVVJFLCB0aGlzLmhhbmRsZUFuYWx5emVHcmlkU3RydWN0dXJlLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRUQsIHRoaXMuaGFuZGxlQ2hlY2tBbmFseXNpc1JlcXVpcmVkLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuRVhURU5TSU9OX1RPR0dMRUQsIHRoaXMuaGFuZGxlRXh0ZW5zaW9uVG9nZ2xlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9TSVRFX1NFVFRJTkdTLCB0aGlzLmhhbmRsZUdldFNpdGVTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlVQREFURV9DVVNUT01fTElTVFMsIHRoaXMuaGFuZGxlVXBkYXRlQ3VzdG9tTGlzdHMuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfVE9BU1RfRU5BQkxFRCwgdGhpcy5oYW5kbGVHZXRUb2FzdEVuYWJsZWQuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5DT05URU5UX0JMT0NLRUQsIHRoaXMuaGFuZGxlQ29udGVudEJsb2NrZWQuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HUklEX0NISUxEUkVOX0JMT0NLRUQsIHRoaXMuaGFuZGxlR3JpZENoaWxkcmVuQmxvY2tlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9VU0VSX1NFVFRJTkdTLCB0aGlzLmhhbmRsZUdldFVzZXJTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlVQREFURV9VU0VSX1NFVFRJTkdTLCB0aGlzLmhhbmRsZVVwZGF0ZVVzZXJTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9FWFRFTlNJT05fU1RBVEUsIHRoaXMuaGFuZGxlR2V0RXh0ZW5zaW9uU3RhdGUuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfQkxPQ0tfU1RBVFMsIHRoaXMuaGFuZGxlR2V0QmxvY2tTdGF0cy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlBPUFVQX09QRU5FRCwgdGhpcy5oYW5kbGVQb3B1cE9wZW5lZC5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgLy8gLS0tIE1lc3NhZ2UgSGFuZGxlcnMgLS0tXG4gICAgYXN5bmMgaGFuZGxlRXh0ZW5zaW9uVG9nZ2xlZChtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGVuYWJsZWQgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGVuYWJsZWQgIT09ICdib29sZWFuJykge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJJbnZhbGlkIGVuYWJsZWQgdmFsdWVcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXdhaXQgdGhpcy5zdGF0ZU1hbmFnZXIuc2V0RXh0ZW5zaW9uRW5hYmxlZChlbmFibGVkKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvblwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0VXNlclNldHRpbmdzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgIC8vIEdldCBzaG93QmxvY2tDb3VudGVyIGZyb20gc3RvcmFnZVxuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFsnc2hvd0Jsb2NrQ291bnRlciddKTtcbiAgICAgICAgICAgIGNvbnN0IHNob3dCbG9ja0NvdW50ZXIgPSByZXN1bHQuc2hvd0Jsb2NrQ291bnRlciAhPT0gdW5kZWZpbmVkID8gcmVzdWx0LnNob3dCbG9ja0NvdW50ZXIgOiB0cnVlO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgICAgICAgIGRhdGE6IHtcbiAgICAgICAgICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogc3RhdGUuZXh0ZW5zaW9uRW5hYmxlZCxcbiAgICAgICAgICAgICAgICAgICAgY3VzdG9taXphdGlvblRvZ2dsZTogZmFsc2UsIC8vIERlZmF1bHQgdG8gZmFsc2UgYXMgcGVyIHRoZSBuZXcgc2ltcGxpZmllZCBkZXNpZ25cbiAgICAgICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogc2hvd0Jsb2NrQ291bnRlcixcbiAgICAgICAgICAgICAgICAgICAgcHJvZmlsZXM6IHN0YXRlLnByb2ZpbGVzXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gZ2V0IHVzZXIgc2V0dGluZ3NcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVVwZGF0ZVVzZXJTZXR0aW5ncyhtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IHNldHRpbmdzIH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgaWYgKCFzZXR0aW5ncykge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJObyBzZXR0aW5ncyBwcm92aWRlZFwiIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBTdG9yZSB0aGUgc2hvd0Jsb2NrQ291bnRlciBzZXR0aW5nIGluIGNocm9tZS5zdG9yYWdlLmxvY2FsXG4gICAgICAgICAgICBpZiAoc2V0dGluZ3Muc2hvd0Jsb2NrQ291bnRlciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHsgc2hvd0Jsb2NrQ291bnRlcjogc2V0dGluZ3Muc2hvd0Jsb2NrQ291bnRlciB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gdXBkYXRlIHVzZXIgc2V0dGluZ3NcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUdldEV4dGVuc2lvblN0YXRlKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICBkYXRhOiB7XG4gICAgICAgICAgICAgICAgICAgIGVuYWJsZWQ6IHN0YXRlLmV4dGVuc2lvbkVuYWJsZWRcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBnZXQgZXh0ZW5zaW9uIHN0YXRlXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVHZXRCbG9ja1N0YXRzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRzID0gYXdhaXQgdGhpcy5nZXRCbG9ja1N0YXRzKCk7XG4gICAgICAgICAgICBjb25zdCB0b2RheSA9IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdO1xuICAgICAgICAgICAgY29uc3QgYmxvY2tlZFRvZGF5ID0gc3RhdHMuZGFpbHlTdGF0c1t0b2RheV0gfHwgMDtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICBkYXRhOiB7XG4gICAgICAgICAgICAgICAgICAgIGdsb2JhbEJsb2NrU3RhdHM6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGJsb2NrZWRUb2RheTogYmxvY2tlZFRvZGF5LFxuICAgICAgICAgICAgICAgICAgICAgICAgdG90YWxCbG9ja2VkOiBzdGF0cy50b3RhbEJsb2NrZWRcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGdldCBibG9jayBzdGF0c1wiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlUG9wdXBPcGVuZWQobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gSGFuZGxlIHBvcHVwIG9wZW5lZCBldmVudCBpZiBuZWVkZWRcbiAgICAgICAgICAgIC8vIEZvciBub3csIHRoaXMgaXMgYSBuby1vcFxuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBoYW5kbGUgcG9wdXAgb3BlbmVkXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVBbmFseXplR3JpZFN0cnVjdHVyZShtZXNzYWdlLCBzZW5kZXIpIHtcbiAgICAgICAgY29uc3QgeyBncmlkU3RydWN0dXJlIH0gPSBtZXNzYWdlO1xuICAgICAgICBjb25zdCB0YWJJZCA9IHNlbmRlci50YWI/LmlkO1xuICAgICAgICBjb25zdCB1cmwgPSBzZW5kZXIudGFiPy51cmw7XG4gICAgICAgIGlmICghZ3JpZFN0cnVjdHVyZSB8fCAhdGFiSWQgfHwgIXVybCkge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIlJlcXVlc3QgZnJvbSBjb250ZW50IHNjcmlwdCBpcyBtaXNzaW5nIHJlcXVpcmVkIGRhdGEuXCIgfTtcbiAgICAgICAgfVxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5hbmFseXplR3JpZFN0cnVjdHVyZShncmlkU3RydWN0dXJlLCB1cmwsIHRhYklkKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGE6IFwiQW5hbHlzaXMgY29tcGxldGUgYW5kIGhpZGUgY29tbWFuZCBzZW50LlwiIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zdCBlcnJvck1lc3NhZ2UgPSBlcnJvciBpbnN0YW5jZW9mIEVycm9yID8gZXJyb3IubWVzc2FnZSA6IFwiQW4gdW5rbm93biBhbmFseXNpcyBlcnJvciBvY2N1cnJlZC5cIjtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0dyaWQgYW5hbHlzaXMgZmFpbGVkOicsIGVycm9yTWVzc2FnZSk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IGVycm9yTWVzc2FnZSB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUNoZWNrQW5hbHlzaXNSZXF1aXJlZChtZXNzYWdlLCBzZW5kZXIpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHVybCA9IHNlbmRlci50YWI/LnVybDtcbiAgICAgICAgICAgIGlmICghdXJsKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSwgZGF0YTogeyBhbmFseXNpc1JlcXVpcmVkOiBmYWxzZSB9IH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBob3N0bmFtZSA9IG5ldyBVUkwodXJsKS5ob3N0bmFtZS5yZXBsYWNlKCd3d3cuJywgJycpO1xuICAgICAgICAgICAgY29uc3QgcHJvZmlsZSA9IHRoaXMuZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpO1xuICAgICAgICAgICAgLy8gQW5hbHlzaXMgaXMgcmVxdWlyZWQgaWYgZXh0ZW5zaW9uIGlzIGVuYWJsZWQgYW5kIHRoZXJlJ3MgYW4gYWN0aXZlIHByb2ZpbGUgZm9yIHRoZSBzaXRlXG4gICAgICAgICAgICBjb25zdCBhbmFseXNpc1JlcXVpcmVkID0gISFwcm9maWxlO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSwgZGF0YTogeyBhbmFseXNpc1JlcXVpcmVkIH0gfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gY2hlY2sgYW5hbHlzaXMgcmVxdWlyZW1lbnRcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUdldFNpdGVTZXR0aW5ncyhtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGhvc3RuYW1lIH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgaWYgKCFob3N0bmFtZSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJNaXNzaW5nIGhvc3RuYW1lXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHByb2ZpbGUgPSB0aGlzLmdldEFjdGl2ZVByb2ZpbGVGb3JTaXRlKGhvc3RuYW1lKTtcbiAgICAgICAgICAgIGlmICghcHJvZmlsZSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgIGRhdGE6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGRlZmF1bHRXaGl0ZWxpc3Q6IFtdLCBkZWZhdWx0QmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICAgICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sIGN1c3RvbUJsYWNrbGlzdDogW11cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBwcm9maWxlLndoaXRlbGlzdFRhZ3MsIGRlZmF1bHRCbGFja2xpc3Q6IHByb2ZpbGUuYmxhY2tsaXN0VGFncyxcbiAgICAgICAgICAgICAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBwcm9maWxlLmN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0OiBwcm9maWxlLmN1c3RvbUJsYWNrbGlzdFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGdldCBzaXRlIHNldHRpbmdzXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVVcGRhdGVDdXN0b21MaXN0cyhtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGhvc3RuYW1lLCBjdXN0b21XaGl0ZWxpc3QsIGN1c3RvbUJsYWNrbGlzdCB9ID0gbWVzc2FnZTtcbiAgICAgICAgICAgIGlmICghaG9zdG5hbWUgfHwgIUFycmF5LmlzQXJyYXkoY3VzdG9tV2hpdGVsaXN0KSB8fCAhQXJyYXkuaXNBcnJheShjdXN0b21CbGFja2xpc3QpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkludmFsaWQgcGFyYW1ldGVyc1wiIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgICAgICBjb25zdCBwcm9maWxlID0gc3RhdGUucHJvZmlsZXMuZmluZChwID0+IHAuYWxsb3dlZFdlYnNpdGVzLnNvbWUoc2l0ZSA9PiBob3N0bmFtZS5pbmNsdWRlcyhzaXRlKSkpO1xuICAgICAgICAgICAgaWYgKCFwcm9maWxlKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIk5vIHByb2ZpbGUgZm91bmQgZm9yIHNpdGVcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcHJvZmlsZS5jdXN0b21XaGl0ZWxpc3QgPSBjdXN0b21XaGl0ZWxpc3Q7XG4gICAgICAgICAgICBwcm9maWxlLmN1c3RvbUJsYWNrbGlzdCA9IGN1c3RvbUJsYWNrbGlzdDtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuc3RhdGVNYW5hZ2VyLnNhdmVTdGF0ZSgpO1xuICAgICAgICAgICAgLy8gVHJpZ2dlciByZS1hbmFseXNpcyBvbiBhbGwgdGFicyBmb3IgdGhpcyBzaXRlXG4gICAgICAgICAgICBjb25zdCB0YWJzID0gYXdhaXQgY2hyb21lLnRhYnMucXVlcnkoe30pO1xuICAgICAgICAgICAgY29uc3QgbWF0Y2hpbmdUYWJzID0gdGFicy5maWx0ZXIodGFiID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoIXRhYi51cmwgfHwgIXRhYi5pZClcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHRhYkhvc3RuYW1lID0gbmV3IFVSTCh0YWIudXJsKS5ob3N0bmFtZS5yZXBsYWNlKCd3d3cuJywgJycpO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gcHJvZmlsZS5hbGxvd2VkV2Vic2l0ZXMuc29tZShzaXRlID0+IHRhYkhvc3RuYW1lLmluY2x1ZGVzKHNpdGUpKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY2F0Y2gge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBTZW5kIHJlLWFuYWx5emUgbWVzc2FnZSB0byBtYXRjaGluZyB0YWJzXG4gICAgICAgICAgICBmb3IgKGNvbnN0IHRhYiBvZiBtYXRjaGluZ1RhYnMpIHtcbiAgICAgICAgICAgICAgICBpZiAodGFiLmlkKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIEZpcnN0IHNlbmQgZGlzYWJsZSB0byBjbGVhciBjdXJyZW50IHN0YXRlXG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvVGFiKHRhYi5pZCwge1xuICAgICAgICAgICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5ESVNBQkxFLFxuICAgICAgICAgICAgICAgICAgICAgICAgcmV2aXZlOiBmYWxzZVxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgLy8gVGhlbiBzZW5kIGVuYWJsZSB0byByZS1hbmFseXplIHdpdGggbmV3IHNldHRpbmdzXG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvVGFiKHRhYi5pZCwge1xuICAgICAgICAgICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5FTkFCTEVcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byB1cGRhdGUgY3VzdG9tIGxpc3RzXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVHZXRUb2FzdEVuYWJsZWQobWVzc2FnZSwgc2VuZGVyKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICAvLyBHZXQgdGhlIHNob3dCbG9ja0NvdW50ZXIgc2V0dGluZyBmcm9tIHN0b3JhZ2VcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ3Nob3dCbG9ja0NvdW50ZXInXSk7XG4gICAgICAgICAgICBjb25zdCBzaG93QmxvY2tDb3VudGVyID0gcmVzdWx0LnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCA/IHJlc3VsdC5zaG93QmxvY2tDb3VudGVyIDogdHJ1ZTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGE6IHsgc2hvd0Jsb2NrQ291bnRlciB9IH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGdldCB0b2FzdCBlbmFibGVkIHNldHRpbmdcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUNvbnRlbnRCbG9ja2VkKG1lc3NhZ2UsIHNlbmRlcikge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBibG9ja2VkQ291bnQsIGN1cnJlbnRVcmwgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICAvLyBVcGRhdGUgYmxvY2sgc3RhdHNcbiAgICAgICAgICAgIGF3YWl0IHRoaXMudXBkYXRlQmxvY2tTdGF0cyhibG9ja2VkQ291bnQpO1xuICAgICAgICAgICAgY29uc29sZS5sb2coYENvbnRlbnQgYmxvY2tlZDogJHtibG9ja2VkQ291bnR9IGl0ZW1zIG9uICR7Y3VycmVudFVybH1gKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gcHJvY2VzcyBjb250ZW50IGJsb2NrZWQgZXZlbnRcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUdyaWRDaGlsZHJlbkJsb2NrZWQobWVzc2FnZSwgc2VuZGVyKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGNvdW50LCB1cmwgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICAvLyBVcGRhdGUgYmxvY2sgc3RhdHNcbiAgICAgICAgICAgIGF3YWl0IHRoaXMudXBkYXRlQmxvY2tTdGF0cyhjb3VudCk7XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgR3JpZCBjaGlsZHJlbiBibG9ja2VkOiAke2NvdW50fSBpdGVtcyBvbiAke3VybH1gKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gcHJvY2VzcyBncmlkIGNoaWxkcmVuIGJsb2NrZWQgZXZlbnRcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGFuYWx5emVHcmlkU3RydWN0dXJlKGdyaWRTdHJ1Y3R1cmUsIHVybCwgdGFiSWQpIHtcbiAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBuZXcgVVJMKHVybCkuaG9zdG5hbWUucmVwbGFjZSgnd3d3LicsICcnKTtcbiAgICAgICAgY29uc3QgcHJvZmlsZSA9IHRoaXMuZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpO1xuICAgICAgICBpZiAoIXByb2ZpbGUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IHdoaXRlbGlzdCA9IFsuLi5wcm9maWxlLndoaXRlbGlzdFRhZ3MsIC4uLnByb2ZpbGUuY3VzdG9tV2hpdGVsaXN0XTtcbiAgICAgICAgY29uc3QgYmxhY2tsaXN0ID0gWy4uLnByb2ZpbGUuYmxhY2tsaXN0VGFncywgLi4ucHJvZmlsZS5jdXN0b21CbGFja2xpc3RdO1xuICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuYXBpLmZldGNoRGlzdHJhY3RpbmdDaHVua3MoZ3JpZFN0cnVjdHVyZSwgdXJsLCB3aGl0ZWxpc3QsIGJsYWNrbGlzdCk7XG4gICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgIC8vIENhbGN1bGF0ZSB0b3RhbCBmbGFnZ2VkIGNvdW50IGZvciB0aGUgbm90aWZpY2F0aW9uXG4gICAgICAgICAgICBjb25zdCB0b3RhbEZsYWdnZWRDb3VudCA9IHJlc3BvbnNlLmRhdGEucmVkdWNlKCh0b3RhbCwgZ3JpZEluc3RydWN0aW9uKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGRJZHMgPSBPYmplY3QudmFsdWVzKGdyaWRJbnN0cnVjdGlvbilbMF0gfHwgW107XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRvdGFsICsgY2hpbGRJZHMubGVuZ3RoO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgICAvLyBTZW5kIHRoZSBncmlkIGluc3RydWN0aW9ucyBpbiB0aGUgZm9ybWF0IGV4cGVjdGVkIGJ5IHRoZSBjb250ZW50IHNjcmlwdFxuICAgICAgICAgICAgYXdhaXQgdGhpcy50YWJNYW5hZ2VyLnNlbmRNZXNzYWdlVG9UYWIodGFiSWQsIHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkhJREVfR1JJRF9DSElMRFJFTixcbiAgICAgICAgICAgICAgICBncmlkSW5zdHJ1Y3Rpb25zOiByZXNwb25zZS5kYXRhLFxuICAgICAgICAgICAgICAgIHRvdGFsRmxhZ2dlZENvdW50OiB0b3RhbEZsYWdnZWRDb3VudFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoIXJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihyZXNwb25zZS5lcnJvciB8fCBcIkFQSSBhbmFseXNpcyBmYWlsZWRcIik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLnN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAoIXN0YXRlLmV4dGVuc2lvbkVuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgcmV0dXJuIHN0YXRlLnByb2ZpbGVzLmZpbmQocHJvZmlsZSA9PiBwcm9maWxlLmlzRW5hYmxlZCAmJlxuICAgICAgICAgICAgcHJvZmlsZS5hbGxvd2VkV2Vic2l0ZXMuc29tZShzaXRlID0+IGhvc3RuYW1lLmluY2x1ZGVzKHNpdGUpKSkgfHwgbnVsbDtcbiAgICB9XG4gICAgaGFuZGxlRXh0ZW5zaW9uU3RhdGVDaGFuZ2UoZGF0YSkge1xuICAgICAgICBjb25zdCBtZXNzYWdlVHlwZSA9IGRhdGEuZW5hYmxlZCA/IE1FU1NBR0VfVFlQRVMuRU5BQkxFIDogTUVTU0FHRV9UWVBFUy5ESVNBQkxFO1xuICAgICAgICBpZiAoZGF0YS5lbmFibGVkKSB7XG4gICAgICAgICAgICAvLyBXaGVuIGVuYWJsaW5nLCBzZW5kIGVuYWJsZSBtZXNzYWdlIHRvIHRyaWdnZXIgcmUtYW5hbHlzaXNcbiAgICAgICAgICAgIHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvQWxsVGFicyh7IHR5cGU6IG1lc3NhZ2VUeXBlIH0pO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgLy8gV2hlbiBkaXNhYmxpbmcsIGluY2x1ZGUgcmV2aXZlIGZsYWcgdG8gcmVzdG9yZSBoaWRkZW4gZWxlbWVudHNcbiAgICAgICAgICAgIHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvQWxsVGFicyh7IHR5cGU6IG1lc3NhZ2VUeXBlLCByZXZpdmU6IHRydWUgfSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgZ2V0QmxvY2tTdGF0cygpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ2Jsb2NrU3RhdHMnXSk7XG4gICAgICAgICAgICBpZiAocmVzdWx0LmJsb2NrU3RhdHMpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzdWx0LmJsb2NrU3RhdHM7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBSZXR1cm4gZGVmYXVsdCBzdGF0cyBpZiBub25lIGV4aXN0XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGRhaWx5U3RhdHM6IHt9LFxuICAgICAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogMFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBnZXQgYmxvY2sgc3RhdHM6JywgZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYWlseVN0YXRzOiB7fSxcbiAgICAgICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDBcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgdXBkYXRlQmxvY2tTdGF0cyhjb3VudCkge1xuICAgICAgICBpZiAoY291bnQgPD0gMClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRzID0gYXdhaXQgdGhpcy5nZXRCbG9ja1N0YXRzKCk7XG4gICAgICAgICAgICBjb25zdCB0b2RheSA9IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdO1xuICAgICAgICAgICAgLy8gVXBkYXRlIGRhaWx5IHN0YXRzXG4gICAgICAgICAgICBpZiAoIXN0YXRzLmRhaWx5U3RhdHNbdG9kYXldKSB7XG4gICAgICAgICAgICAgICAgc3RhdHMuZGFpbHlTdGF0c1t0b2RheV0gPSAwO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc3RhdHMuZGFpbHlTdGF0c1t0b2RheV0gKz0gY291bnQ7XG4gICAgICAgICAgICAvLyBVcGRhdGUgdG90YWxcbiAgICAgICAgICAgIHN0YXRzLnRvdGFsQmxvY2tlZCArPSBjb3VudDtcbiAgICAgICAgICAgIC8vIENsZWFuIHVwIG9sZCBkYWlseSBzdGF0cyAoa2VlcCBvbmx5IGxhc3QgMzAgZGF5cylcbiAgICAgICAgICAgIGNvbnN0IHRoaXJ0eURheXNBZ28gPSBuZXcgRGF0ZSgpO1xuICAgICAgICAgICAgdGhpcnR5RGF5c0Fnby5zZXREYXRlKHRoaXJ0eURheXNBZ28uZ2V0RGF0ZSgpIC0gMzApO1xuICAgICAgICAgICAgY29uc3QgY3V0b2ZmRGF0ZSA9IHRoaXJ0eURheXNBZ28udG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdO1xuICAgICAgICAgICAgT2JqZWN0LmtleXMoc3RhdHMuZGFpbHlTdGF0cykuZm9yRWFjaChkYXRlID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoZGF0ZSA8IGN1dG9mZkRhdGUpIHtcbiAgICAgICAgICAgICAgICAgICAgZGVsZXRlIHN0YXRzLmRhaWx5U3RhdHNbZGF0ZV07XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBTYXZlIHVwZGF0ZWQgc3RhdHNcbiAgICAgICAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IGJsb2NrU3RhdHM6IHN0YXRzIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHVwZGF0ZSBibG9jayBzdGF0czonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJleHBvcnQgY2xhc3MgRXZlbnRCdXMge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV2ZW50cyA9IG5ldyBNYXAoKTtcbiAgICB9XG4gICAgb24oZXZlbnROYW1lLCBjYWxsYmFjaykge1xuICAgICAgICBpZiAoIXRoaXMuZXZlbnRzLmhhcyhldmVudE5hbWUpKSB7XG4gICAgICAgICAgICB0aGlzLmV2ZW50cy5zZXQoZXZlbnROYW1lLCBuZXcgU2V0KCkpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudE5hbWUpO1xuICAgICAgICBjYWxsYmFja3MuYWRkKGNhbGxiYWNrKTtcbiAgICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgICAgIGNhbGxiYWNrcy5kZWxldGUoY2FsbGJhY2spO1xuICAgICAgICAgICAgaWYgKGNhbGxiYWNrcy5zaXplID09PSAwKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5ldmVudHMuZGVsZXRlKGV2ZW50TmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgfVxuICAgIGVtaXQoZXZlbnROYW1lLCBkYXRhKSB7XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudE5hbWUpO1xuICAgICAgICBpZiAoY2FsbGJhY2tzKSB7XG4gICAgICAgICAgICBjYWxsYmFja3MuZm9yRWFjaChjYWxsYmFjayA9PiBjYWxsYmFjayhkYXRhKSk7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJleHBvcnQgY2xhc3MgTWVzc2FnZVJvdXRlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLmhhbmRsZXJzID0gbmV3IE1hcCgpO1xuICAgICAgICB0aGlzLnNldHVwTWVzc2FnZUxpc3RlbmVyKCk7XG4gICAgfVxuICAgIHJlZ2lzdGVySGFuZGxlcihtZXNzYWdlVHlwZSwgaGFuZGxlcikge1xuICAgICAgICB0aGlzLmhhbmRsZXJzLnNldChtZXNzYWdlVHlwZSwgaGFuZGxlcik7XG4gICAgfVxuICAgIHNldHVwTWVzc2FnZUxpc3RlbmVyKCkge1xuICAgICAgICBjaHJvbWUucnVudGltZS5vbk1lc3NhZ2UuYWRkTGlzdGVuZXIoKG1lc3NhZ2UsIHNlbmRlciwgc2VuZFJlc3BvbnNlKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZU1lc3NhZ2UobWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7IC8vIEtlZXAgY2hhbm5lbCBvcGVuIGZvciBhc3luYyByZXNwb25zZVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlTWVzc2FnZShtZXNzYWdlLCBzZW5kZXIsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgaGFuZGxlciA9IHRoaXMuaGFuZGxlcnMuZ2V0KG1lc3NhZ2UudHlwZSk7XG4gICAgICAgICAgICBpZiAoaGFuZGxlcikge1xuICAgICAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgaGFuZGxlcihtZXNzYWdlLCBzZW5kZXIpO1xuICAgICAgICAgICAgICAgIHNlbmRSZXNwb25zZShyZXNwb25zZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICBzZW5kUmVzcG9uc2UoeyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiVW5rbm93biBtZXNzYWdlIHR5cGVcIiB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZSh7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJNZXNzYWdlIGhhbmRsaW5nIGZhaWxlZFwiIH0pO1xuICAgICAgICB9XG4gICAgfVxufVxuIiwiaW1wb3J0IHsgREVGQVVMVF9QUk9GSUxFUywgU1RPUkFHRV9LRVlTLCBFVkVOVFMgfSBmcm9tIFwiLi4vLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuZXhwb3J0IGNsYXNzIFN0YXRlTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgIHByb2ZpbGVzOiBbXSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkU3RhdGUoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0aWFsaXplQmxvY2tTdGF0cygpO1xuICAgIH1cbiAgICBhc3luYyBsb2FkU3RhdGUoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoW1xuICAgICAgICAgICAgICAgIFNUT1JBR0VfS0VZUy5FWFRFTlNJT05fRU5BQkxFRCxcbiAgICAgICAgICAgICAgICBTVE9SQUdFX0tFWVMuUFJPRklMRVNcbiAgICAgICAgICAgIF0pO1xuICAgICAgICAgICAgLy8gTG9hZCBleHRlbnNpb24gZW5hYmxlZCBzdGF0ZVxuICAgICAgICAgICAgdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkID0gcmVzdWx0W1NUT1JBR0VfS0VZUy5FWFRFTlNJT05fRU5BQkxFRF0gIT09IHVuZGVmaW5lZFxuICAgICAgICAgICAgICAgID8gcmVzdWx0W1NUT1JBR0VfS0VZUy5FWFRFTlNJT05fRU5BQkxFRF1cbiAgICAgICAgICAgICAgICA6IHRydWU7XG4gICAgICAgICAgICAvLyBMb2FkIHByb2ZpbGVzIG9yIHVzZSBkZWZhdWx0c1xuICAgICAgICAgICAgdGhpcy5zdGF0ZS5wcm9maWxlcyA9IHJlc3VsdFtTVE9SQUdFX0tFWVMuUFJPRklMRVNdXG4gICAgICAgICAgICAgICAgPyByZXN1bHRbU1RPUkFHRV9LRVlTLlBST0ZJTEVTXVxuICAgICAgICAgICAgICAgIDogWy4uLkRFRkFVTFRfUFJPRklMRVNdO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgc3RhdGUgZnJvbSBzdG9yYWdlOicsIGVycm9yKTtcbiAgICAgICAgICAgIC8vIEZhbGwgYmFjayB0byBkZWZhdWx0cyBvbiBlcnJvclxuICAgICAgICAgICAgdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuc3RhdGUucHJvZmlsZXMgPSBbLi4uREVGQVVMVF9QUk9GSUxFU107XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgc2F2ZVN0YXRlKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHtcbiAgICAgICAgICAgICAgICBbU1RPUkFHRV9LRVlTLkVYVEVOU0lPTl9FTkFCTEVEXTogdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkLFxuICAgICAgICAgICAgICAgIFtTVE9SQUdFX0tFWVMuUFJPRklMRVNdOiB0aGlzLnN0YXRlLnByb2ZpbGVzXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBzYXZlIHN0YXRlIHRvIHN0b3JhZ2U6JywgZXJyb3IpO1xuICAgICAgICAgICAgdGhyb3cgZXJyb3I7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZ2V0U3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnN0YXRlO1xuICAgIH1cbiAgICBhc3luYyBzZXRFeHRlbnNpb25FbmFibGVkKGVuYWJsZWQpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkID0gZW5hYmxlZDtcbiAgICAgICAgYXdhaXQgdGhpcy5zYXZlU3RhdGUoKTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdFWFRFTlNJT05fVE9HR0xFRCcsIHsgZW5hYmxlZCB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5TVEFURV9DSEFOR0VELCB0aGlzLnN0YXRlKTtcbiAgICB9XG4gICAgYXN5bmMgZ2V0UnVsZXNGb3JTaXRlKGhvc3RuYW1lKSB7XG4gICAgICAgIHJldHVybiB7IHdoaXRlbGlzdDogW10sIGJsYWNrbGlzdDogW10gfTtcbiAgICB9XG4gICAgYXN5bmMgdXBkYXRlQ3VzdG9tTGlzdHNGb3JTaXRlKGhvc3RuYW1lLCBjdXN0b21XaGl0ZWxpc3QsIGN1c3RvbUJsYWNrbGlzdCkgeyB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZUJsb2NrU3RhdHMoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoWydibG9ja1N0YXRzJ10pO1xuICAgICAgICAgICAgaWYgKCFyZXN1bHQuYmxvY2tTdGF0cykge1xuICAgICAgICAgICAgICAgIC8vIEluaXRpYWxpemUgc3RhdHMgZm9yIG5ldyBvciBleGlzdGluZyB1c2VycyB3aG8gZG9uJ3QgaGF2ZSBzdGF0cyB5ZXRcbiAgICAgICAgICAgICAgICBjb25zdCBpbml0aWFsU3RhdHMgPSB7XG4gICAgICAgICAgICAgICAgICAgIGRhaWx5U3RhdHM6IHt9LFxuICAgICAgICAgICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDBcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IGJsb2NrU3RhdHM6IGluaXRpYWxTdGF0cyB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBpbml0aWFsaXplIGJsb2NrIHN0YXRzOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBUYWJNYW5hZ2VyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5zZXR1cFRhYkxpc3RlbmVycygpO1xuICAgIH1cbiAgICBzZXR1cFRhYkxpc3RlbmVycygpIHtcbiAgICAgICAgY2hyb21lLnRhYnMub25DcmVhdGVkLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlVGFiQ3JlYXRlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgY2hyb21lLnRhYnMub25VcGRhdGVkLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlVGFiVXBkYXRlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgY2hyb21lLnRhYnMub25SZW1vdmVkLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlVGFiUmVtb3ZlZC5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgaGFuZGxlVGFiQ3JlYXRlZCh0YWIpIHtcbiAgICAgICAgLy8gVGFiIGNyZWF0aW9uIGhhbmRsZWQgYnkgbWFuaWZlc3QgY29udGVudCBzY3JpcHQgaW5qZWN0aW9uXG4gICAgfVxuICAgIGhhbmRsZVRhYlVwZGF0ZWQodGFiSWQsIGNoYW5nZUluZm8sIHRhYikge1xuICAgICAgICBpZiAoY2hhbmdlSW5mby51cmwpIHtcbiAgICAgICAgICAgIC8vIFVSTCBjaGFuZ2VkIC0gbm90aWZ5IGNvbnRlbnQgc2NyaXB0IHRvIHJlc2V0XG4gICAgICAgICAgICB0aGlzLnNlbmRNZXNzYWdlVG9UYWIodGFiSWQsIHsgdHlwZTogJ1VSTF9DSEFOR0VEJywgdXJsOiBjaGFuZ2VJbmZvLnVybCB9KTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBoYW5kbGVUYWJSZW1vdmVkKHRhYklkKSB7XG4gICAgICAgIC8vIENsZWFudXAgYW55IHRhYi1zcGVjaWZpYyBkYXRhIGlmIG5lZWRlZFxuICAgIH1cbiAgICBhc3luYyBzZW5kTWVzc2FnZVRvVGFiKHRhYklkLCBtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXR1cm4gYXdhaXQgY2hyb21lLnRhYnMuc2VuZE1lc3NhZ2UodGFiSWQsIG1lc3NhZ2UpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgLy8gVGFiIG1pZ2h0IG5vdCBoYXZlIGNvbnRlbnQgc2NyaXB0IC0gaWdub3JlIGdyYWNlZnVsbHlcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIHNlbmRNZXNzYWdlVG9BbGxUYWJzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHRhYnMgPSBhd2FpdCBjaHJvbWUudGFicy5xdWVyeSh7fSk7XG4gICAgICAgICAgICBjb25zdCBwcm9taXNlcyA9IHRhYnMubWFwKHRhYiA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKHRhYi5pZCkge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5zZW5kTWVzc2FnZVRvVGFiKHRhYi5pZCwgbWVzc2FnZSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUobnVsbCk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGF3YWl0IFByb21pc2UuYWxsU2V0dGxlZChwcm9taXNlcyk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gYnJvYWRjYXN0IG1lc3NhZ2UgdG8gdGFiczonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCIvLyBzcmMvc2hhcmVkL2NvbmZpZy50c1xuLy8gLS0tIENvbmZpZ3VyYXRpb24gLS0tXG4vLyBTZXQgdGhpcyBib29sZWFuIHRvIGBmYWxzZWAgZm9yIGRldmVsb3BtZW50IGJ1aWxkcyB0byB1c2UgZGV2ZWxvcG1lbnQgc2V0dGluZ3MuXG5jb25zdCBpc1Byb2R1Y3Rpb24gPSBwcm9jZXNzLmVudi5OT0RFX0VOViA9PT0gJ3Byb2R1Y3Rpb24nO1xuY29uc3QgcHJvZENvbmZpZyA9IHtcbiAgICBBUElfQkFTRV9VUkw6ICdodHRwczovL215LnRvcGF6YmxvY2suY29tJyxcbn07XG5jb25zdCBkZXZDb25maWcgPSB7XG4gICAgQVBJX0JBU0VfVVJMOiAnaHR0cDovL2xvY2FsaG9zdDo4MDAwJyxcbn07XG5leHBvcnQgY29uc3QgQ29uZmlnID0gaXNQcm9kdWN0aW9uID8gcHJvZENvbmZpZyA6IGRldkNvbmZpZztcbiIsIi8vIC0tLSBNZXNzYWdlIFR5cGVzIC0tLVxuZXhwb3J0IGNvbnN0IE1FU1NBR0VfVFlQRVMgPSB7XG4gICAgLy8gQ29yZSBleHRlbnNpb24gY29udHJvbFxuICAgIEVYVEVOU0lPTl9UT0dHTEVEOiBcIkVYVEVOU0lPTl9UT0dHTEVEXCIsXG4gICAgRElTQUJMRTogXCJESVNBQkxFXCIsXG4gICAgRU5BQkxFOiBcIkVOQUJMRVwiLFxuICAgIC8vIEdyaWQgYW5hbHlzaXMgZmxvd1xuICAgIEFOQUxZWkVfR1JJRF9TVFJVQ1RVUkU6IFwiQU5BTFlaRV9HUklEX1NUUlVDVFVSRVwiLFxuICAgIENIRUNLX0FOQUxZU0lTX1JFUVVJUkVEOiBcIkNIRUNLX0FOQUxZU0lTX1JFUVVJUkVEXCIsXG4gICAgSElERV9HUklEX0NISUxEUkVOOiBcIkhJREVfR1JJRF9DSElMRFJFTlwiLFxuICAgIC8vIENvbnRlbnQgbWFuYWdlbWVudFxuICAgIENPTlRFTlRfQkxPQ0tFRDogXCJDT05URU5UX0JMT0NLRURcIixcbiAgICBHUklEX0NISUxEUkVOX0JMT0NLRUQ6IFwiR1JJRF9DSElMRFJFTl9CTE9DS0VEXCIsXG4gICAgU1RPUF9PQlNFUlZJTkc6IFwiU1RPUF9PQlNFUlZJTkdcIixcbiAgICBVTkhJREVfRUxFTUVOVDogXCJVTkhJREVfRUxFTUVOVFwiLFxuICAgIFJFU1RPUkVfQUxMX0VMRU1FTlRTOiBcIlJFU1RPUkVfQUxMX0VMRU1FTlRTXCIsXG4gICAgR0VUX0hJRERFTl9FTEVNRU5UUzogXCJHRVRfSElEREVOX0VMRU1FTlRTXCIsXG4gICAgLy8gU2V0dGluZ3MgbWFuYWdlbWVudCAoU2ltcGxlIE1vZGUgVUkpXG4gICAgR0VUX1NJVEVfU0VUVElOR1M6IFwiR0VUX1NJVEVfU0VUVElOR1NcIixcbiAgICBVUERBVEVfQ1VTVE9NX0xJU1RTOiBcIlVQREFURV9DVVNUT01fTElTVFNcIixcbiAgICBHRVRfQ09ORklHOiBcIkdFVF9DT05GSUdcIixcbiAgICBHRVRfVE9BU1RfRU5BQkxFRDogXCJHRVRfVE9BU1RfRU5BQkxFRFwiLFxuICAgIEdFVF9VU0VSX1NFVFRJTkdTOiBcIkdFVF9VU0VSX1NFVFRJTkdTXCIsXG4gICAgVVBEQVRFX1VTRVJfU0VUVElOR1M6IFwiVVBEQVRFX1VTRVJfU0VUVElOR1NcIixcbiAgICBHRVRfRVhURU5TSU9OX1NUQVRFOiBcIkdFVF9FWFRFTlNJT05fU1RBVEVcIixcbiAgICBHRVRfQkxPQ0tfU1RBVFM6IFwiR0VUX0JMT0NLX1NUQVRTXCIsXG4gICAgLy8gTmF2aWdhdGlvblxuICAgIFVSTF9DSEFOR0VEOiBcIlVSTF9DSEFOR0VEXCIsXG4gICAgLy8gQ29tbXVuaWNhdGlvblxuICAgIFBPUFVQX09QRU5FRDogXCJQT1BVUF9PUEVORURcIixcbiAgICAvLyBFcnJvciBoYW5kbGluZ1xuICAgIEVSUk9SOiBcIkVSUk9SXCIsXG59O1xuLy8gLS0tIEludGVybmFsIEV2ZW50IEJ1cyBFdmVudHMgLS0tXG5leHBvcnQgY29uc3QgRVZFTlRTID0ge1xuICAgIC8vIENvbmZpZ3VyYXRpb24gZXZlbnRzXG4gICAgQ09ORklHX1VQREFURUQ6ICdjb25maWc6dXBkYXRlZCcsXG4gICAgQ09ORklHX1JFU0VUOiAnY29uZmlnOnJlc2V0JyxcbiAgICAvLyBHcmlkIGV2ZW50c1xuICAgIEdSSURTX0RFVEVDVEVEOiAnZ3JpZHM6ZGV0ZWN0ZWQnLFxuICAgIEdSSURTX1VQREFURUQ6ICdncmlkczp1cGRhdGVkJyxcbiAgICBHUklEX0NISUxEUkVOX0hJRERFTjogJ2dyaWRzOmNoaWxkcmVuLWhpZGRlbicsXG4gICAgLy8gRE9NIGV2ZW50c1xuICAgIERPTV9NVVRBVEVEOiAnZG9tOm11dGF0ZWQnLFxuICAgIERPTV9SRUFEWTogJ2RvbTpyZWFkeScsXG4gICAgLy8gTmF2aWdhdGlvbiBldmVudHNcbiAgICBOQVZJR0FUSU9OX1NUQVJUOiAnbmF2aWdhdGlvbjpzdGFydCcsXG4gICAgTkFWSUdBVElPTl9DT01QTEVURTogJ25hdmlnYXRpb246Y29tcGxldGUnLFxuICAgIC8vIEV4dGVuc2lvbiBzdGF0ZSBldmVudHNcbiAgICBFWFRFTlNJT05fRU5BQkxFRDogJ2V4dGVuc2lvbjplbmFibGVkJyxcbiAgICBFWFRFTlNJT05fRElTQUJMRUQ6ICdleHRlbnNpb246ZGlzYWJsZWQnLFxuICAgIC8vIEFuYWx5c2lzIGV2ZW50c1xuICAgIEFOQUxZU0lTX1JFUVVFU1RFRDogJ2FuYWx5c2lzOnJlcXVlc3RlZCcsXG4gICAgQU5BTFlTSVNfQ09NUExFVEU6ICdhbmFseXNpczpjb21wbGV0ZScsXG4gICAgLy8gVUkgZXZlbnRzXG4gICAgTk9USUZJQ0FUSU9OX1NIT1c6ICdub3RpZmljYXRpb246c2hvdycsXG4gICAgTk9USUZJQ0FUSU9OX1VQREFURTogJ25vdGlmaWNhdGlvbjp1cGRhdGUnLFxuICAgIE5PVElGSUNBVElPTl9ISURFOiAnbm90aWZpY2F0aW9uOmhpZGUnLFxuICAgIC8vIE1lc3NhZ2UgZXZlbnRzXG4gICAgTUVTU0FHRV9SRUNFSVZFRDogJ21lc3NhZ2U6cmVjZWl2ZWQnLFxuICAgIE1FU1NBR0VfU0VOVDogJ21lc3NhZ2U6c2VudCcsXG4gICAgLy8gQmFja2dyb3VuZC1zcGVjaWZpYyBldmVudHNcbiAgICBTVEFURV9DSEFOR0VEOiAnc3RhdGU6Y2hhbmdlZCcsXG59O1xuLy8gLS0tIFVJIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBISURJTkdfTUVUSE9EUyA9IHtcbiAgICBESVNQTEFZOiBcImRpc3BsYXlcIixcbiAgICBIRUlHSFQ6IFwiaGVpZ2h0XCIsXG4gICAgSElHSExJR0hUSU5HOiBcImhpZ2hsaWdodGluZ1wiXG59O1xuZXhwb3J0IGNvbnN0IENTU19DTEFTU0VTID0ge1xuICAgIEJMVVJSRUQ6IFwidG9wYXotZWxlbWVudC1ibHVycmVkXCIsXG4gICAgQ09MTEFQU0VEOiBcInRvcGF6LWNvbGxhcHNlZC1lbGVtZW50XCIsXG4gICAgSElESU5HX0FOSU1BVElPTjogXCJ0b3Bhei1oaWRpbmctYW5pbWF0aW9uXCIsXG4gICAgSU5TVEFOVF9ISURFOiBcInRvcGF6LWluc3RhbnQtaGlkZVwiLFxuICAgIE5PVElGSUNBVElPTjogXCJ0b3Bhei1ub3RpZmljYXRpb25cIixcbiAgICBOT1RJRklDQVRJT05fVklTSUJMRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tdmlzaWJsZVwiLFxuICAgIE5PVElGSUNBVElPTl9ISURJTkc6IFwidG9wYXotbm90aWZpY2F0aW9uLWhpZGluZ1wiLFxuICAgIE5PVElGSUNBVElPTl9GQURFRDogXCJ0b3Bhei1ub3RpZmljYXRpb24tZmFkZWRcIixcbiAgICBOT1RJRklDQVRJT05fQ09VTlRFUl9QT1A6IFwidG9wYXotbm90aWZpY2F0aW9uLWNvdW50ZXItcG9wXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvclwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9USVRMRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3ItdGl0bGVcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1JfTUVTU0FHRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3ItbWVzc2FnZVwiXG59O1xuZXhwb3J0IGNvbnN0IERBVEFfQVRUUklCVVRFUyA9IHtcbiAgICBCTFVSX0lEOiBcImRhdGEtdG9wYXotYmx1ci1pZFwiLFxuICAgIFNUQVRFOiBcImRhdGEtdG9wYXotc3RhdGVcIlxufTtcbmV4cG9ydCBjb25zdCBFTEVNRU5UX1NUQVRFUyA9IHtcbiAgICBISURERU46IFwiaGlkZGVuXCIsXG4gICAgRkxBR0dFRDogXCJmbGFnZ2VkXCJcbn07XG4vLyAtLS0gVGltaW5nIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBUSU1JTkdTID0ge1xuICAgIE1VVEFUSU9OX0RFQk9VTkNFOiA1MDAsXG4gICAgQU5BTFlTSVNfVElNRU9VVDogMzAwMCxcbiAgICBOT1RJRklDQVRJT05fRElTUExBWTogNTAwMCxcbiAgICBOT1RJRklDQVRJT05fRkFERTogMjUwMCxcbiAgICBDT1VOVEVSX0FOSU1BVElPTl9TSE9SVDogNDAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX0xPTkc6IDgwMFxufTtcbi8vIC0tLSBHcmlkIERldGVjdGlvbiBDb25zdGFudHMgLS0tXG5leHBvcnQgY29uc3QgR1JJRF9WQUxJREFUSU9OID0ge1xuICAgIE1JTl9DSElMRFJFTjogMixcbiAgICBNSU5fVEVYVF9MRU5HVEg6IDEwLFxuICAgIE1JTl9TSU1JTEFSX0lURU1TOiAzLFxuICAgIE1BWF9DQVJEX0RFUFRIOiAxNSxcbiAgICBDTFVTVEVSX1NDT1JFX0NBUDogMTAsXG4gICAgVklFV1BPUlRfV0lEVEhfVEhSRVNIT0xEOiAwLjlcbn07XG4vLyAtLS0gRE9NIEVsZW1lbnRzIHRvIElnbm9yZSAtLS1cbmV4cG9ydCBjb25zdCBIQVJEQ09ERURfVEFHU19UT19JR05PUkUgPSBuZXcgU2V0KFtcbiAgICBcIlNDUklQVFwiLCBcIlNUWUxFXCIsIFwiTElOS1wiLCBcIk5PU0NSSVBUXCIsIFwiTUVUQVwiLCBcIlRJVExFXCJcbl0pO1xuZXhwb3J0IGNvbnN0IFNJTVBMRV9DT05URU5UX1RBR1MgPSBuZXcgU2V0KFtcbiAgICBcIlBcIiwgXCJTUEFOXCIsIFwiQVwiLCBcIkxJXCIsIFwiSDFcIiwgXCJIMlwiLCBcIkgzXCIsIFwiSDRcIiwgXCJINVwiLCBcIkg2XCIsXG4gICAgXCJFTVwiLCBcIlNUUk9OR1wiLCBcIklcIiwgXCJCXCIsIFwiVVwiLCBcIlNVQlwiLCBcIlNVUFwiLCBcIkNPREVcIiwgXCJJTUdcIlxuXSk7XG4vLyAtLS0gU3RvcmFnZSBLZXlzIC0tLVxuZXhwb3J0IGNvbnN0IFNUT1JBR0VfS0VZUyA9IHtcbiAgICBFWFRFTlNJT05fRU5BQkxFRDogXCJ0b3Bhel9leHRlbnNpb25FbmFibGVkXCIsXG4gICAgUFJPRklMRVM6IFwidG9wYXpfcHJvZmlsZXNcIixcbn07XG4vLyAtLS0gRGVmYXVsdCBQcm9maWxlcyAtLS1cbmV4cG9ydCBjb25zdCBERUZBVUxUX1BST0ZJTEVTID0gW1xuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiWW91VHViZSBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiY2xpY2tiYWl0XCIsIFwic2hvcnRzXCIsIFwieW91dHViZSBzaG9ydHNcIiwgXCJkcmFtYVwiLCBcInByYW5rc1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ5b3V0dWJlLmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiVHdpdHRlciBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wicG9saXRpY3NcIiwgXCJkcmFtYVwiLCBcIm91dHJhZ2VcIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1widHdpdHRlci5jb21cIiwgXCJ4LmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiTGlua2VkSW4gRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImluZmx1ZW5jZXJcIiwgXCJ0aG91Z2h0IGxlYWRlclwiLCBcImh1bWJsZSBicmFnXCIsIFwic2VsZi1wcm9tb3Rpb25cIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1wibGlua2VkaW4uY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJSZWRkaXQgRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImRyYW1hXCIsIFwicmFudFwiLCBcInVucG9wdWxhciBvcGluaW9uXCIsIFwibnNmd1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJyZWRkaXQuY29tXCJdLFxuICAgIH0sXG5dO1xuIiwiLy8gVGhlIG1vZHVsZSBjYWNoZVxudmFyIF9fd2VicGFja19tb2R1bGVfY2FjaGVfXyA9IHt9O1xuXG4vLyBUaGUgcmVxdWlyZSBmdW5jdGlvblxuZnVuY3Rpb24gX193ZWJwYWNrX3JlcXVpcmVfXyhtb2R1bGVJZCkge1xuXHQvLyBDaGVjayBpZiBtb2R1bGUgaXMgaW4gY2FjaGVcblx0dmFyIGNhY2hlZE1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF07XG5cdGlmIChjYWNoZWRNb2R1bGUgIT09IHVuZGVmaW5lZCkge1xuXHRcdHJldHVybiBjYWNoZWRNb2R1bGUuZXhwb3J0cztcblx0fVxuXHQvLyBDcmVhdGUgYSBuZXcgbW9kdWxlIChhbmQgcHV0IGl0IGludG8gdGhlIGNhY2hlKVxuXHR2YXIgbW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXSA9IHtcblx0XHQvLyBubyBtb2R1bGUuaWQgbmVlZGVkXG5cdFx0Ly8gbm8gbW9kdWxlLmxvYWRlZCBuZWVkZWRcblx0XHRleHBvcnRzOiB7fVxuXHR9O1xuXG5cdC8vIEV4ZWN1dGUgdGhlIG1vZHVsZSBmdW5jdGlvblxuXHRfX3dlYnBhY2tfbW9kdWxlc19fW21vZHVsZUlkXShtb2R1bGUsIG1vZHVsZS5leHBvcnRzLCBfX3dlYnBhY2tfcmVxdWlyZV9fKTtcblxuXHQvLyBSZXR1cm4gdGhlIGV4cG9ydHMgb2YgdGhlIG1vZHVsZVxuXHRyZXR1cm4gbW9kdWxlLmV4cG9ydHM7XG59XG5cbiIsIi8vIGRlZmluZSBnZXR0ZXIgZnVuY3Rpb25zIGZvciBoYXJtb255IGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uZCA9IChleHBvcnRzLCBkZWZpbml0aW9uKSA9PiB7XG5cdGZvcih2YXIga2V5IGluIGRlZmluaXRpb24pIHtcblx0XHRpZihfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZGVmaW5pdGlvbiwga2V5KSAmJiAhX193ZWJwYWNrX3JlcXVpcmVfXy5vKGV4cG9ydHMsIGtleSkpIHtcblx0XHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBrZXksIHsgZW51bWVyYWJsZTogdHJ1ZSwgZ2V0OiBkZWZpbml0aW9uW2tleV0gfSk7XG5cdFx0fVxuXHR9XG59OyIsIl9fd2VicGFja19yZXF1aXJlX18ubyA9IChvYmosIHByb3ApID0+IChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwob2JqLCBwcm9wKSkiLCIvLyBkZWZpbmUgX19lc01vZHVsZSBvbiBleHBvcnRzXG5fX3dlYnBhY2tfcmVxdWlyZV9fLnIgPSAoZXhwb3J0cykgPT4ge1xuXHRpZih0eXBlb2YgU3ltYm9sICE9PSAndW5kZWZpbmVkJyAmJiBTeW1ib2wudG9TdHJpbmdUYWcpIHtcblx0XHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywgU3ltYm9sLnRvU3RyaW5nVGFnLCB7IHZhbHVlOiAnTW9kdWxlJyB9KTtcblx0fVxuXHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywgJ19fZXNNb2R1bGUnLCB7IHZhbHVlOiB0cnVlIH0pO1xufTsiLCJpbXBvcnQgeyBCYWNrZ3JvdW5kQ29udHJvbGxlciB9IGZyb20gXCIuL2NvcmUvQmFja2dyb3VuZENvbnRyb2xsZXJcIjtcbmNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgQmFja2dyb3VuZENvbnRyb2xsZXIoKTtcbmNvbnRyb2xsZXIuaW5pdGlhbGl6ZSgpO1xuIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9