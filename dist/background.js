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
        await this.checkVersionAndRedirect();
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
    async checkVersionAndRedirect() {
        try {
            console.log('Checking extension version...');
            // Get current version from manifest
            const manifest = chrome.runtime.getManifest();
            const currentVersion = manifest.version;
            console.log('Current manifest version:', currentVersion);
            // Get stored version from chrome.storage.local
            const result = await chrome.storage.local.get([_shared_constants__WEBPACK_IMPORTED_MODULE_5__.STORAGE_KEYS.VERSION]);
            const storedVersion = result[_shared_constants__WEBPACK_IMPORTED_MODULE_5__.STORAGE_KEYS.VERSION];
            console.log('Stored version:', storedVersion || 'None');
            // Check if version needs update
            if (!storedVersion || storedVersion !== currentVersion) {
                console.log('Version update detected. Redirecting to update page...');
                // Update stored version
                await chrome.storage.local.set({ [_shared_constants__WEBPACK_IMPORTED_MODULE_5__.STORAGE_KEYS.VERSION]: currentVersion });
                // Open update page in new tab
                const updateUrl = `https://topazblock.com/update/v${currentVersion}`;
                await chrome.tabs.create({ url: updateUrl });
                console.log('Update redirect completed:', updateUrl);
            }
            else {
                console.log('Version is up to date. No redirect needed.');
            }
        }
        catch (error) {
            console.error('Failed to check version and redirect:', error);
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
    VERSION: "topaz_version",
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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Q3JGO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsbURBQW1EO0FBQ25EO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxhQUFhO0FBQ2I7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7OztBQzdDQTtBQUNBO0FBQ0E7QUFDQSxxQkFBcUIsYUFBb0I7QUFDekM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FDVlA7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMOzs7Ozs7O1VDdEtBO1VBQ0E7O1VBRUE7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7O1VBRUE7VUFDQTs7VUFFQTtVQUNBO1VBQ0E7Ozs7O1dDdEJBO1dBQ0E7V0FDQTtXQUNBO1dBQ0EseUNBQXlDLHdDQUF3QztXQUNqRjtXQUNBO1dBQ0EsRTs7Ozs7V0NQQSx3Rjs7Ozs7V0NBQTtXQUNBO1dBQ0E7V0FDQSx1REFBdUQsaUJBQWlCO1dBQ3hFO1dBQ0EsZ0RBQWdELGFBQWE7V0FDN0QsRTs7Ozs7Ozs7Ozs7O0FDTm1FO0FBQ25FLHVCQUF1Qiw0RUFBb0I7QUFDM0MiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9hcGkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvY29yZS9CYWNrZ3JvdW5kQ29udHJvbGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9jb3JlL0V2ZW50QnVzLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL21hbmFnZXJzL01lc3NhZ2VSb3V0ZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvbWFuYWdlcnMvU3RhdGVNYW5hZ2VyLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL21hbmFnZXJzL1RhYk1hbmFnZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25maWcudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvYmFja2dyb3VuZC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBDb25maWcgfSBmcm9tIFwiLi4vc2hhcmVkL2NvbmZpZ1wiOyAvLyBJTVBPUlQgVEhJU1xuZXhwb3J0IGNsYXNzIEFQSSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuVklTSVRPUl9JRF9LRVkgPSAndG9wYXpfdmlzaXRvcl9pZCc7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdlbmVyYXRlIGEgdW5pcXVlIHZpc2l0b3IgSURcbiAgICAgKi9cbiAgICBnZW5lcmF0ZVZpc2l0b3JJZCgpIHtcbiAgICAgICAgcmV0dXJuICgndmlzaXRvcl8nICsgTWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc3Vic3RyKDIsIDkpICsgJ18nICsgRGF0ZS5ub3coKS50b1N0cmluZygzNikpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgb3IgY3JlYXRlIHZpc2l0b3IgSUQgZnJvbSBzdG9yYWdlXG4gICAgICovXG4gICAgYXN5bmMgZ2V0VmlzaXRvcklkKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFt0aGlzLlZJU0lUT1JfSURfS0VZXSk7XG4gICAgICAgICAgICBpZiAocmVzdWx0W3RoaXMuVklTSVRPUl9JRF9LRVldKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlc3VsdFt0aGlzLlZJU0lUT1JfSURfS0VZXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIEdlbmVyYXRlIG5ldyB2aXNpdG9yIElEIGlmIG5vbmUgZXhpc3RzXG4gICAgICAgICAgICBjb25zdCBuZXdWaXNpdG9ySWQgPSB0aGlzLmdlbmVyYXRlVmlzaXRvcklkKCk7XG4gICAgICAgICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoeyBbdGhpcy5WSVNJVE9SX0lEX0tFWV06IG5ld1Zpc2l0b3JJZCB9KTtcbiAgICAgICAgICAgIHJldHVybiBuZXdWaXNpdG9ySWQ7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBSZXR1cm4gYSB0ZW1wb3JhcnkgSUQgaWYgc3RvcmFnZSBmYWlsc1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZ2VuZXJhdGVWaXNpdG9ySWQoKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBmZXRjaERpc3RyYWN0aW5nQ2h1bmtzKGdyaWRTdHJ1Y3R1cmUsIGN1cnJlbnRVcmwsIHdoaXRlbGlzdCwgYmxhY2tsaXN0KSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB2aXNpdG9ySWQgPSBhd2FpdCB0aGlzLmdldFZpc2l0b3JJZCgpO1xuICAgICAgICAgICAgY29uc3QgcmVxdWVzdEJvZHkgPSB7XG4gICAgICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZSxcbiAgICAgICAgICAgICAgICBjdXJyZW50VXJsLFxuICAgICAgICAgICAgICAgIHdoaXRlbGlzdCxcbiAgICAgICAgICAgICAgICBibGFja2xpc3QsXG4gICAgICAgICAgICAgICAgdmlzaXRvcklkLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goYCR7Q29uZmlnLkFQSV9CQVNFX1VSTH0vZmV0Y2hfZGlzdHJhY3RpbmdfY2h1bmtzYCwge1xuICAgICAgICAgICAgICAgIG1ldGhvZDogXCJQT1NUXCIsXG4gICAgICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAgICAgICBcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIixcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHJlcXVlc3RCb2R5KSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKCFyZXNwb25zZS5vaykge1xuICAgICAgICAgICAgICAgIC8vIFRyeSB0byBnZXQgdGhlIGFjdHVhbCBlcnJvciBtZXNzYWdlIGZyb20gdGhlIHJlc3BvbnNlIGJvZHlcbiAgICAgICAgICAgICAgICBsZXQgZXJyb3JNZXNzYWdlID0gYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9OiAke3Jlc3BvbnNlLnN0YXR1c1RleHR9YDtcbiAgICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBlcnJvckRhdGEgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChlcnJvckRhdGE/LmRldGFpbCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZXJyb3JNZXNzYWdlID0gZXJyb3JEYXRhLmRldGFpbDtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjYXRjaCAocGFyc2VFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICAvLyBLZWVwIHRoZSBkZWZhdWx0IGVycm9yIG1lc3NhZ2UgaWYgSlNPTiBwYXJzaW5nIGZhaWxzXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihlcnJvck1lc3NhZ2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGEgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogJ1Vua25vd24gQVBJIGVycm9yJztcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogZXJyb3JNZXNzYWdlIH07XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJpbXBvcnQgeyBFdmVudEJ1cyB9IGZyb20gXCIuL0V2ZW50QnVzXCI7XG5pbXBvcnQgeyBTdGF0ZU1hbmFnZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvU3RhdGVNYW5hZ2VyXCI7XG5pbXBvcnQgeyBUYWJNYW5hZ2VyIH0gZnJvbSBcIi4uL21hbmFnZXJzL1RhYk1hbmFnZXJcIjtcbmltcG9ydCB7IE1lc3NhZ2VSb3V0ZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvTWVzc2FnZVJvdXRlclwiO1xuaW1wb3J0IHsgQVBJIH0gZnJvbSBcIi4uL2FwaVwiO1xuaW1wb3J0IHsgTUVTU0FHRV9UWVBFUywgU1RPUkFHRV9LRVlTIH0gZnJvbSBcIi4uLy4uL3NoYXJlZC9jb25zdGFudHNcIjtcbmV4cG9ydCBjbGFzcyBCYWNrZ3JvdW5kQ29udHJvbGxlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMgPSBuZXcgRXZlbnRCdXMoKTtcbiAgICAgICAgdGhpcy5hcGkgPSBuZXcgQVBJKCk7XG4gICAgICAgIHRoaXMuc3RhdGVNYW5hZ2VyID0gbmV3IFN0YXRlTWFuYWdlcih0aGlzLmV2ZW50QnVzKTtcbiAgICAgICAgdGhpcy50YWJNYW5hZ2VyID0gbmV3IFRhYk1hbmFnZXIoKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyID0gbmV3IE1lc3NhZ2VSb3V0ZXIodGhpcy5ldmVudEJ1cyk7XG4gICAgICAgIHRoaXMucmVnaXN0ZXJNZXNzYWdlSGFuZGxlcnMoKTtcbiAgICAgICAgdGhpcy5zZXR1cEV2ZW50TGlzdGVuZXJzKCk7XG4gICAgfVxuICAgIGFzeW5jIGluaXRpYWxpemUoKSB7XG4gICAgICAgIGF3YWl0IHRoaXMuc3RhdGVNYW5hZ2VyLmluaXRpYWxpemUoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5jaGVja1ZlcnNpb25BbmRSZWRpcmVjdCgpO1xuICAgIH1cbiAgICBzZXR1cEV2ZW50TGlzdGVuZXJzKCkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLm9uKCdFWFRFTlNJT05fVE9HR0xFRCcsIHRoaXMuaGFuZGxlRXh0ZW5zaW9uU3RhdGVDaGFuZ2UuYmluZCh0aGlzKSk7XG4gICAgfVxuICAgIHJlZ2lzdGVyTWVzc2FnZUhhbmRsZXJzKCkge1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuQU5BTFlaRV9HUklEX1NUUlVDVFVSRSwgdGhpcy5oYW5kbGVBbmFseXplR3JpZFN0cnVjdHVyZS5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkNIRUNLX0FOQUxZU0lTX1JFUVVJUkVELCB0aGlzLmhhbmRsZUNoZWNrQW5hbHlzaXNSZXF1aXJlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkVYVEVOU0lPTl9UT0dHTEVELCB0aGlzLmhhbmRsZUV4dGVuc2lvblRvZ2dsZWQuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfU0lURV9TRVRUSU5HUywgdGhpcy5oYW5kbGVHZXRTaXRlU2V0dGluZ3MuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5VUERBVEVfQ1VTVE9NX0xJU1RTLCB0aGlzLmhhbmRsZVVwZGF0ZUN1c3RvbUxpc3RzLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuR0VUX1RPQVNUX0VOQUJMRUQsIHRoaXMuaGFuZGxlR2V0VG9hc3RFbmFibGVkLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuQ09OVEVOVF9CTE9DS0VELCB0aGlzLmhhbmRsZUNvbnRlbnRCbG9ja2VkLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuR1JJRF9DSElMRFJFTl9CTE9DS0VELCB0aGlzLmhhbmRsZUdyaWRDaGlsZHJlbkJsb2NrZWQuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfVVNFUl9TRVRUSU5HUywgdGhpcy5oYW5kbGVHZXRVc2VyU2V0dGluZ3MuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5VUERBVEVfVVNFUl9TRVRUSU5HUywgdGhpcy5oYW5kbGVVcGRhdGVVc2VyU2V0dGluZ3MuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfRVhURU5TSU9OX1NUQVRFLCB0aGlzLmhhbmRsZUdldEV4dGVuc2lvblN0YXRlLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuR0VUX0JMT0NLX1NUQVRTLCB0aGlzLmhhbmRsZUdldEJsb2NrU3RhdHMuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5QT1BVUF9PUEVORUQsIHRoaXMuaGFuZGxlUG9wdXBPcGVuZWQuYmluZCh0aGlzKSk7XG4gICAgfVxuICAgIC8vIC0tLSBNZXNzYWdlIEhhbmRsZXJzIC0tLVxuICAgIGFzeW5jIGhhbmRsZUV4dGVuc2lvblRvZ2dsZWQobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBlbmFibGVkIH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgaWYgKHR5cGVvZiBlbmFibGVkICE9PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiSW52YWxpZCBlbmFibGVkIHZhbHVlXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGF3YWl0IHRoaXMuc3RhdGVNYW5hZ2VyLnNldEV4dGVuc2lvbkVuYWJsZWQoZW5hYmxlZCk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHRvZ2dsZSBleHRlbnNpb25cIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUdldFVzZXJTZXR0aW5ncyhtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgICAgICAvLyBHZXQgc2hvd0Jsb2NrQ291bnRlciBmcm9tIHN0b3JhZ2VcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ3Nob3dCbG9ja0NvdW50ZXInXSk7XG4gICAgICAgICAgICBjb25zdCBzaG93QmxvY2tDb3VudGVyID0gcmVzdWx0LnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCA/IHJlc3VsdC5zaG93QmxvY2tDb3VudGVyIDogdHJ1ZTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICBkYXRhOiB7XG4gICAgICAgICAgICAgICAgICAgIGV4dGVuc2lvbkVuYWJsZWQ6IHN0YXRlLmV4dGVuc2lvbkVuYWJsZWQsXG4gICAgICAgICAgICAgICAgICAgIGN1c3RvbWl6YXRpb25Ub2dnbGU6IGZhbHNlLCAvLyBEZWZhdWx0IHRvIGZhbHNlIGFzIHBlciB0aGUgbmV3IHNpbXBsaWZpZWQgZGVzaWduXG4gICAgICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHNob3dCbG9ja0NvdW50ZXIsXG4gICAgICAgICAgICAgICAgICAgIHByb2ZpbGVzOiBzdGF0ZS5wcm9maWxlc1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGdldCB1c2VyIHNldHRpbmdzXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVVcGRhdGVVc2VyU2V0dGluZ3MobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBzZXR0aW5ncyB9ID0gbWVzc2FnZTtcbiAgICAgICAgICAgIGlmICghc2V0dGluZ3MpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiTm8gc2V0dGluZ3MgcHJvdmlkZWRcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gU3RvcmUgdGhlIHNob3dCbG9ja0NvdW50ZXIgc2V0dGluZyBpbiBjaHJvbWUuc3RvcmFnZS5sb2NhbFxuICAgICAgICAgICAgaWYgKHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IHNob3dCbG9ja0NvdW50ZXI6IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHVwZGF0ZSB1c2VyIHNldHRpbmdzXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVHZXRFeHRlbnNpb25TdGF0ZShtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgICAgICBlbmFibGVkOiBzdGF0ZS5leHRlbnNpb25FbmFibGVkXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gZ2V0IGV4dGVuc2lvbiBzdGF0ZVwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0QmxvY2tTdGF0cyhtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0cyA9IGF3YWl0IHRoaXMuZ2V0QmxvY2tTdGF0cygpO1xuICAgICAgICAgICAgY29uc3QgdG9kYXkgPSBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXTtcbiAgICAgICAgICAgIGNvbnN0IGJsb2NrZWRUb2RheSA9IHN0YXRzLmRhaWx5U3RhdHNbdG9kYXldIHx8IDA7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgICAgICBnbG9iYWxCbG9ja1N0YXRzOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBibG9ja2VkVG9kYXk6IGJsb2NrZWRUb2RheSxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogc3RhdHMudG90YWxCbG9ja2VkXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBnZXQgYmxvY2sgc3RhdHNcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVBvcHVwT3BlbmVkKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIEhhbmRsZSBwb3B1cCBvcGVuZWQgZXZlbnQgaWYgbmVlZGVkXG4gICAgICAgICAgICAvLyBGb3Igbm93LCB0aGlzIGlzIGEgbm8tb3BcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gaGFuZGxlIHBvcHVwIG9wZW5lZFwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlQW5hbHl6ZUdyaWRTdHJ1Y3R1cmUobWVzc2FnZSwgc2VuZGVyKSB7XG4gICAgICAgIGNvbnN0IHsgZ3JpZFN0cnVjdHVyZSB9ID0gbWVzc2FnZTtcbiAgICAgICAgY29uc3QgdGFiSWQgPSBzZW5kZXIudGFiPy5pZDtcbiAgICAgICAgY29uc3QgdXJsID0gc2VuZGVyLnRhYj8udXJsO1xuICAgICAgICBpZiAoIWdyaWRTdHJ1Y3R1cmUgfHwgIXRhYklkIHx8ICF1cmwpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJSZXF1ZXN0IGZyb20gY29udGVudCBzY3JpcHQgaXMgbWlzc2luZyByZXF1aXJlZCBkYXRhLlwiIH07XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuYW5hbHl6ZUdyaWRTdHJ1Y3R1cmUoZ3JpZFN0cnVjdHVyZSwgdXJsLCB0YWJJZCk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlLCBkYXRhOiBcIkFuYWx5c2lzIGNvbXBsZXRlIGFuZCBoaWRlIGNvbW1hbmQgc2VudC5cIiB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc3QgZXJyb3JNZXNzYWdlID0gZXJyb3IgaW5zdGFuY2VvZiBFcnJvciA/IGVycm9yLm1lc3NhZ2UgOiBcIkFuIHVua25vd24gYW5hbHlzaXMgZXJyb3Igb2NjdXJyZWQuXCI7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdHcmlkIGFuYWx5c2lzIGZhaWxlZDonLCBlcnJvck1lc3NhZ2UpO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBlcnJvck1lc3NhZ2UgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVDaGVja0FuYWx5c2lzUmVxdWlyZWQobWVzc2FnZSwgc2VuZGVyKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB1cmwgPSBzZW5kZXIudGFiPy51cmw7XG4gICAgICAgICAgICBpZiAoIXVybCkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGE6IHsgYW5hbHlzaXNSZXF1aXJlZDogZmFsc2UgfSB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBuZXcgVVJMKHVybCkuaG9zdG5hbWUucmVwbGFjZSgnd3d3LicsICcnKTtcbiAgICAgICAgICAgIGNvbnN0IHByb2ZpbGUgPSB0aGlzLmdldEFjdGl2ZVByb2ZpbGVGb3JTaXRlKGhvc3RuYW1lKTtcbiAgICAgICAgICAgIC8vIEFuYWx5c2lzIGlzIHJlcXVpcmVkIGlmIGV4dGVuc2lvbiBpcyBlbmFibGVkIGFuZCB0aGVyZSdzIGFuIGFjdGl2ZSBwcm9maWxlIGZvciB0aGUgc2l0ZVxuICAgICAgICAgICAgY29uc3QgYW5hbHlzaXNSZXF1aXJlZCA9ICEhcHJvZmlsZTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGE6IHsgYW5hbHlzaXNSZXF1aXJlZCB9IH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGNoZWNrIGFuYWx5c2lzIHJlcXVpcmVtZW50XCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVHZXRTaXRlU2V0dGluZ3MobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBob3N0bmFtZSB9ID0gbWVzc2FnZTtcbiAgICAgICAgICAgIGlmICghaG9zdG5hbWUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiTWlzc2luZyBob3N0bmFtZVwiIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBwcm9maWxlID0gdGhpcy5nZXRBY3RpdmVQcm9maWxlRm9yU2l0ZShob3N0bmFtZSk7XG4gICAgICAgICAgICBpZiAoIXByb2ZpbGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICBkYXRhOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBbXSwgZGVmYXVsdEJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLCBjdXN0b21CbGFja2xpc3Q6IFtdXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgICAgICAgIGRhdGE6IHtcbiAgICAgICAgICAgICAgICAgICAgZGVmYXVsdFdoaXRlbGlzdDogcHJvZmlsZS53aGl0ZWxpc3RUYWdzLCBkZWZhdWx0QmxhY2tsaXN0OiBwcm9maWxlLmJsYWNrbGlzdFRhZ3MsXG4gICAgICAgICAgICAgICAgICAgIGN1c3RvbVdoaXRlbGlzdDogcHJvZmlsZS5jdXN0b21XaGl0ZWxpc3QsIGN1c3RvbUJsYWNrbGlzdDogcHJvZmlsZS5jdXN0b21CbGFja2xpc3RcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBnZXQgc2l0ZSBzZXR0aW5nc1wiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlVXBkYXRlQ3VzdG9tTGlzdHMobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBob3N0bmFtZSwgY3VzdG9tV2hpdGVsaXN0LCBjdXN0b21CbGFja2xpc3QgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICBpZiAoIWhvc3RuYW1lIHx8ICFBcnJheS5pc0FycmF5KGN1c3RvbVdoaXRlbGlzdCkgfHwgIUFycmF5LmlzQXJyYXkoY3VzdG9tQmxhY2tsaXN0KSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJJbnZhbGlkIHBhcmFtZXRlcnNcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLnN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICAgICAgY29uc3QgcHJvZmlsZSA9IHN0YXRlLnByb2ZpbGVzLmZpbmQocCA9PiBwLmFsbG93ZWRXZWJzaXRlcy5zb21lKHNpdGUgPT4gaG9zdG5hbWUuaW5jbHVkZXMoc2l0ZSkpKTtcbiAgICAgICAgICAgIGlmICghcHJvZmlsZSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJObyBwcm9maWxlIGZvdW5kIGZvciBzaXRlXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHByb2ZpbGUuY3VzdG9tV2hpdGVsaXN0ID0gY3VzdG9tV2hpdGVsaXN0O1xuICAgICAgICAgICAgcHJvZmlsZS5jdXN0b21CbGFja2xpc3QgPSBjdXN0b21CbGFja2xpc3Q7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLnN0YXRlTWFuYWdlci5zYXZlU3RhdGUoKTtcbiAgICAgICAgICAgIC8vIFRyaWdnZXIgcmUtYW5hbHlzaXMgb24gYWxsIHRhYnMgZm9yIHRoaXMgc2l0ZVxuICAgICAgICAgICAgY29uc3QgdGFicyA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHt9KTtcbiAgICAgICAgICAgIGNvbnN0IG1hdGNoaW5nVGFicyA9IHRhYnMuZmlsdGVyKHRhYiA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKCF0YWIudXJsIHx8ICF0YWIuaWQpXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCB0YWJIb3N0bmFtZSA9IG5ldyBVUkwodGFiLnVybCkuaG9zdG5hbWUucmVwbGFjZSgnd3d3LicsICcnKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHByb2ZpbGUuYWxsb3dlZFdlYnNpdGVzLnNvbWUoc2l0ZSA9PiB0YWJIb3N0bmFtZS5pbmNsdWRlcyhzaXRlKSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNhdGNoIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgLy8gU2VuZCByZS1hbmFseXplIG1lc3NhZ2UgdG8gbWF0Y2hpbmcgdGFic1xuICAgICAgICAgICAgZm9yIChjb25zdCB0YWIgb2YgbWF0Y2hpbmdUYWJzKSB7XG4gICAgICAgICAgICAgICAgaWYgKHRhYi5pZCkge1xuICAgICAgICAgICAgICAgICAgICAvLyBGaXJzdCBzZW5kIGRpc2FibGUgdG8gY2xlYXIgY3VycmVudCBzdGF0ZVxuICAgICAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLnRhYk1hbmFnZXIuc2VuZE1lc3NhZ2VUb1RhYih0YWIuaWQsIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuRElTQUJMRSxcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldml2ZTogZmFsc2VcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgICAgIC8vIFRoZW4gc2VuZCBlbmFibGUgdG8gcmUtYW5hbHl6ZSB3aXRoIG5ldyBzZXR0aW5nc1xuICAgICAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLnRhYk1hbmFnZXIuc2VuZE1lc3NhZ2VUb1RhYih0YWIuaWQsIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuRU5BQkxFXG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gdXBkYXRlIGN1c3RvbSBsaXN0c1wiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0VG9hc3RFbmFibGVkKG1lc3NhZ2UsIHNlbmRlcikge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gR2V0IHRoZSBzaG93QmxvY2tDb3VudGVyIHNldHRpbmcgZnJvbSBzdG9yYWdlXG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoWydzaG93QmxvY2tDb3VudGVyJ10pO1xuICAgICAgICAgICAgY29uc3Qgc2hvd0Jsb2NrQ291bnRlciA9IHJlc3VsdC5zaG93QmxvY2tDb3VudGVyICE9PSB1bmRlZmluZWQgPyByZXN1bHQuc2hvd0Jsb2NrQ291bnRlciA6IHRydWU7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlLCBkYXRhOiB7IHNob3dCbG9ja0NvdW50ZXIgfSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBnZXQgdG9hc3QgZW5hYmxlZCBzZXR0aW5nXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVDb250ZW50QmxvY2tlZChtZXNzYWdlLCBzZW5kZXIpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgYmxvY2tlZENvdW50LCBjdXJyZW50VXJsIH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgLy8gVXBkYXRlIGJsb2NrIHN0YXRzXG4gICAgICAgICAgICBhd2FpdCB0aGlzLnVwZGF0ZUJsb2NrU3RhdHMoYmxvY2tlZENvdW50KTtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGBDb250ZW50IGJsb2NrZWQ6ICR7YmxvY2tlZENvdW50fSBpdGVtcyBvbiAke2N1cnJlbnRVcmx9YCk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHByb2Nlc3MgY29udGVudCBibG9ja2VkIGV2ZW50XCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVHcmlkQ2hpbGRyZW5CbG9ja2VkKG1lc3NhZ2UsIHNlbmRlcikge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBjb3VudCwgdXJsIH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgLy8gVXBkYXRlIGJsb2NrIHN0YXRzXG4gICAgICAgICAgICBhd2FpdCB0aGlzLnVwZGF0ZUJsb2NrU3RhdHMoY291bnQpO1xuICAgICAgICAgICAgY29uc29sZS5sb2coYEdyaWQgY2hpbGRyZW4gYmxvY2tlZDogJHtjb3VudH0gaXRlbXMgb24gJHt1cmx9YCk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHByb2Nlc3MgZ3JpZCBjaGlsZHJlbiBibG9ja2VkIGV2ZW50XCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBhbmFseXplR3JpZFN0cnVjdHVyZShncmlkU3RydWN0dXJlLCB1cmwsIHRhYklkKSB7XG4gICAgICAgIGNvbnN0IGhvc3RuYW1lID0gbmV3IFVSTCh1cmwpLmhvc3RuYW1lLnJlcGxhY2UoJ3d3dy4nLCAnJyk7XG4gICAgICAgIGNvbnN0IHByb2ZpbGUgPSB0aGlzLmdldEFjdGl2ZVByb2ZpbGVGb3JTaXRlKGhvc3RuYW1lKTtcbiAgICAgICAgaWYgKCFwcm9maWxlKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBjb25zdCB3aGl0ZWxpc3QgPSBbLi4ucHJvZmlsZS53aGl0ZWxpc3RUYWdzLCAuLi5wcm9maWxlLmN1c3RvbVdoaXRlbGlzdF07XG4gICAgICAgIGNvbnN0IGJsYWNrbGlzdCA9IFsuLi5wcm9maWxlLmJsYWNrbGlzdFRhZ3MsIC4uLnByb2ZpbGUuY3VzdG9tQmxhY2tsaXN0XTtcbiAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLmFwaS5mZXRjaERpc3RyYWN0aW5nQ2h1bmtzKGdyaWRTdHJ1Y3R1cmUsIHVybCwgd2hpdGVsaXN0LCBibGFja2xpc3QpO1xuICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhKSB7XG4gICAgICAgICAgICAvLyBDYWxjdWxhdGUgdG90YWwgZmxhZ2dlZCBjb3VudCBmb3IgdGhlIG5vdGlmaWNhdGlvblxuICAgICAgICAgICAgY29uc3QgdG90YWxGbGFnZ2VkQ291bnQgPSByZXNwb25zZS5kYXRhLnJlZHVjZSgodG90YWwsIGdyaWRJbnN0cnVjdGlvbikgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkSWRzID0gT2JqZWN0LnZhbHVlcyhncmlkSW5zdHJ1Y3Rpb24pWzBdIHx8IFtdO1xuICAgICAgICAgICAgICAgIHJldHVybiB0b3RhbCArIGNoaWxkSWRzLmxlbmd0aDtcbiAgICAgICAgICAgIH0sIDApO1xuICAgICAgICAgICAgLy8gU2VuZCB0aGUgZ3JpZCBpbnN0cnVjdGlvbnMgaW4gdGhlIGZvcm1hdCBleHBlY3RlZCBieSB0aGUgY29udGVudCBzY3JpcHRcbiAgICAgICAgICAgIGF3YWl0IHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvVGFiKHRhYklkLCB7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5ISURFX0dSSURfQ0hJTERSRU4sXG4gICAgICAgICAgICAgICAgZ3JpZEluc3RydWN0aW9uczogcmVzcG9uc2UuZGF0YSxcbiAgICAgICAgICAgICAgICB0b3RhbEZsYWdnZWRDb3VudDogdG90YWxGbGFnZ2VkQ291bnRcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKCFyZXNwb25zZS5zdWNjZXNzKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IocmVzcG9uc2UuZXJyb3IgfHwgXCJBUEkgYW5hbHlzaXMgZmFpbGVkXCIpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGdldEFjdGl2ZVByb2ZpbGVGb3JTaXRlKGhvc3RuYW1lKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgaWYgKCFzdGF0ZS5leHRlbnNpb25FbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIHJldHVybiBzdGF0ZS5wcm9maWxlcy5maW5kKHByb2ZpbGUgPT4gcHJvZmlsZS5pc0VuYWJsZWQgJiZcbiAgICAgICAgICAgIHByb2ZpbGUuYWxsb3dlZFdlYnNpdGVzLnNvbWUoc2l0ZSA9PiBob3N0bmFtZS5pbmNsdWRlcyhzaXRlKSkpIHx8IG51bGw7XG4gICAgfVxuICAgIGhhbmRsZUV4dGVuc2lvblN0YXRlQ2hhbmdlKGRhdGEpIHtcbiAgICAgICAgY29uc3QgbWVzc2FnZVR5cGUgPSBkYXRhLmVuYWJsZWQgPyBNRVNTQUdFX1RZUEVTLkVOQUJMRSA6IE1FU1NBR0VfVFlQRVMuRElTQUJMRTtcbiAgICAgICAgaWYgKGRhdGEuZW5hYmxlZCkge1xuICAgICAgICAgICAgLy8gV2hlbiBlbmFibGluZywgc2VuZCBlbmFibGUgbWVzc2FnZSB0byB0cmlnZ2VyIHJlLWFuYWx5c2lzXG4gICAgICAgICAgICB0aGlzLnRhYk1hbmFnZXIuc2VuZE1lc3NhZ2VUb0FsbFRhYnMoeyB0eXBlOiBtZXNzYWdlVHlwZSB9KTtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIC8vIFdoZW4gZGlzYWJsaW5nLCBpbmNsdWRlIHJldml2ZSBmbGFnIHRvIHJlc3RvcmUgaGlkZGVuIGVsZW1lbnRzXG4gICAgICAgICAgICB0aGlzLnRhYk1hbmFnZXIuc2VuZE1lc3NhZ2VUb0FsbFRhYnMoeyB0eXBlOiBtZXNzYWdlVHlwZSwgcmV2aXZlOiB0cnVlIH0pO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGdldEJsb2NrU3RhdHMoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoWydibG9ja1N0YXRzJ10pO1xuICAgICAgICAgICAgaWYgKHJlc3VsdC5ibG9ja1N0YXRzKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlc3VsdC5ibG9ja1N0YXRzO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gUmV0dXJuIGRlZmF1bHQgc3RhdHMgaWYgbm9uZSBleGlzdFxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYWlseVN0YXRzOiB7fSxcbiAgICAgICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDBcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gZ2V0IGJsb2NrIHN0YXRzOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGFpbHlTdGF0czoge30sXG4gICAgICAgICAgICAgICAgdG90YWxCbG9ja2VkOiAwXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIHVwZGF0ZUJsb2NrU3RhdHMoY291bnQpIHtcbiAgICAgICAgaWYgKGNvdW50IDw9IDApXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0cyA9IGF3YWl0IHRoaXMuZ2V0QmxvY2tTdGF0cygpO1xuICAgICAgICAgICAgY29uc3QgdG9kYXkgPSBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXTtcbiAgICAgICAgICAgIC8vIFVwZGF0ZSBkYWlseSBzdGF0c1xuICAgICAgICAgICAgaWYgKCFzdGF0cy5kYWlseVN0YXRzW3RvZGF5XSkge1xuICAgICAgICAgICAgICAgIHN0YXRzLmRhaWx5U3RhdHNbdG9kYXldID0gMDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHN0YXRzLmRhaWx5U3RhdHNbdG9kYXldICs9IGNvdW50O1xuICAgICAgICAgICAgLy8gVXBkYXRlIHRvdGFsXG4gICAgICAgICAgICBzdGF0cy50b3RhbEJsb2NrZWQgKz0gY291bnQ7XG4gICAgICAgICAgICAvLyBDbGVhbiB1cCBvbGQgZGFpbHkgc3RhdHMgKGtlZXAgb25seSBsYXN0IDMwIGRheXMpXG4gICAgICAgICAgICBjb25zdCB0aGlydHlEYXlzQWdvID0gbmV3IERhdGUoKTtcbiAgICAgICAgICAgIHRoaXJ0eURheXNBZ28uc2V0RGF0ZSh0aGlydHlEYXlzQWdvLmdldERhdGUoKSAtIDMwKTtcbiAgICAgICAgICAgIGNvbnN0IGN1dG9mZkRhdGUgPSB0aGlydHlEYXlzQWdvLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXTtcbiAgICAgICAgICAgIE9iamVjdC5rZXlzKHN0YXRzLmRhaWx5U3RhdHMpLmZvckVhY2goZGF0ZSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKGRhdGUgPCBjdXRvZmZEYXRlKSB7XG4gICAgICAgICAgICAgICAgICAgIGRlbGV0ZSBzdGF0cy5kYWlseVN0YXRzW2RhdGVdO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgLy8gU2F2ZSB1cGRhdGVkIHN0YXRzXG4gICAgICAgICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoeyBibG9ja1N0YXRzOiBzdGF0cyB9KTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byB1cGRhdGUgYmxvY2sgc3RhdHM6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGNoZWNrVmVyc2lvbkFuZFJlZGlyZWN0KCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc29sZS5sb2coJ0NoZWNraW5nIGV4dGVuc2lvbiB2ZXJzaW9uLi4uJyk7XG4gICAgICAgICAgICAvLyBHZXQgY3VycmVudCB2ZXJzaW9uIGZyb20gbWFuaWZlc3RcbiAgICAgICAgICAgIGNvbnN0IG1hbmlmZXN0ID0gY2hyb21lLnJ1bnRpbWUuZ2V0TWFuaWZlc3QoKTtcbiAgICAgICAgICAgIGNvbnN0IGN1cnJlbnRWZXJzaW9uID0gbWFuaWZlc3QudmVyc2lvbjtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKCdDdXJyZW50IG1hbmlmZXN0IHZlcnNpb246JywgY3VycmVudFZlcnNpb24pO1xuICAgICAgICAgICAgLy8gR2V0IHN0b3JlZCB2ZXJzaW9uIGZyb20gY2hyb21lLnN0b3JhZ2UubG9jYWxcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbU1RPUkFHRV9LRVlTLlZFUlNJT05dKTtcbiAgICAgICAgICAgIGNvbnN0IHN0b3JlZFZlcnNpb24gPSByZXN1bHRbU1RPUkFHRV9LRVlTLlZFUlNJT05dO1xuICAgICAgICAgICAgY29uc29sZS5sb2coJ1N0b3JlZCB2ZXJzaW9uOicsIHN0b3JlZFZlcnNpb24gfHwgJ05vbmUnKTtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHZlcnNpb24gbmVlZHMgdXBkYXRlXG4gICAgICAgICAgICBpZiAoIXN0b3JlZFZlcnNpb24gfHwgc3RvcmVkVmVyc2lvbiAhPT0gY3VycmVudFZlcnNpb24pIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnVmVyc2lvbiB1cGRhdGUgZGV0ZWN0ZWQuIFJlZGlyZWN0aW5nIHRvIHVwZGF0ZSBwYWdlLi4uJyk7XG4gICAgICAgICAgICAgICAgLy8gVXBkYXRlIHN0b3JlZCB2ZXJzaW9uXG4gICAgICAgICAgICAgICAgYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHsgW1NUT1JBR0VfS0VZUy5WRVJTSU9OXTogY3VycmVudFZlcnNpb24gfSk7XG4gICAgICAgICAgICAgICAgLy8gT3BlbiB1cGRhdGUgcGFnZSBpbiBuZXcgdGFiXG4gICAgICAgICAgICAgICAgY29uc3QgdXBkYXRlVXJsID0gYGh0dHBzOi8vdG9wYXpibG9jay5jb20vdXBkYXRlL3Yke2N1cnJlbnRWZXJzaW9ufWA7XG4gICAgICAgICAgICAgICAgYXdhaXQgY2hyb21lLnRhYnMuY3JlYXRlKHsgdXJsOiB1cGRhdGVVcmwgfSk7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ1VwZGF0ZSByZWRpcmVjdCBjb21wbGV0ZWQ6JywgdXBkYXRlVXJsKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKCdWZXJzaW9uIGlzIHVwIHRvIGRhdGUuIE5vIHJlZGlyZWN0IG5lZWRlZC4nKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBjaGVjayB2ZXJzaW9uIGFuZCByZWRpcmVjdDonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJleHBvcnQgY2xhc3MgRXZlbnRCdXMge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV2ZW50cyA9IG5ldyBNYXAoKTtcbiAgICB9XG4gICAgb24oZXZlbnROYW1lLCBjYWxsYmFjaykge1xuICAgICAgICBpZiAoIXRoaXMuZXZlbnRzLmhhcyhldmVudE5hbWUpKSB7XG4gICAgICAgICAgICB0aGlzLmV2ZW50cy5zZXQoZXZlbnROYW1lLCBuZXcgU2V0KCkpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudE5hbWUpO1xuICAgICAgICBjYWxsYmFja3MuYWRkKGNhbGxiYWNrKTtcbiAgICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgICAgIGNhbGxiYWNrcy5kZWxldGUoY2FsbGJhY2spO1xuICAgICAgICAgICAgaWYgKGNhbGxiYWNrcy5zaXplID09PSAwKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5ldmVudHMuZGVsZXRlKGV2ZW50TmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgfVxuICAgIGVtaXQoZXZlbnROYW1lLCBkYXRhKSB7XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudE5hbWUpO1xuICAgICAgICBpZiAoY2FsbGJhY2tzKSB7XG4gICAgICAgICAgICBjYWxsYmFja3MuZm9yRWFjaChjYWxsYmFjayA9PiBjYWxsYmFjayhkYXRhKSk7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJleHBvcnQgY2xhc3MgTWVzc2FnZVJvdXRlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLmhhbmRsZXJzID0gbmV3IE1hcCgpO1xuICAgICAgICB0aGlzLnNldHVwTWVzc2FnZUxpc3RlbmVyKCk7XG4gICAgfVxuICAgIHJlZ2lzdGVySGFuZGxlcihtZXNzYWdlVHlwZSwgaGFuZGxlcikge1xuICAgICAgICB0aGlzLmhhbmRsZXJzLnNldChtZXNzYWdlVHlwZSwgaGFuZGxlcik7XG4gICAgfVxuICAgIHNldHVwTWVzc2FnZUxpc3RlbmVyKCkge1xuICAgICAgICBjaHJvbWUucnVudGltZS5vbk1lc3NhZ2UuYWRkTGlzdGVuZXIoKG1lc3NhZ2UsIHNlbmRlciwgc2VuZFJlc3BvbnNlKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZU1lc3NhZ2UobWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7IC8vIEtlZXAgY2hhbm5lbCBvcGVuIGZvciBhc3luYyByZXNwb25zZVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlTWVzc2FnZShtZXNzYWdlLCBzZW5kZXIsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgaGFuZGxlciA9IHRoaXMuaGFuZGxlcnMuZ2V0KG1lc3NhZ2UudHlwZSk7XG4gICAgICAgICAgICBpZiAoaGFuZGxlcikge1xuICAgICAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgaGFuZGxlcihtZXNzYWdlLCBzZW5kZXIpO1xuICAgICAgICAgICAgICAgIHNlbmRSZXNwb25zZShyZXNwb25zZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICBzZW5kUmVzcG9uc2UoeyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiVW5rbm93biBtZXNzYWdlIHR5cGVcIiB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZSh7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJNZXNzYWdlIGhhbmRsaW5nIGZhaWxlZFwiIH0pO1xuICAgICAgICB9XG4gICAgfVxufVxuIiwiaW1wb3J0IHsgREVGQVVMVF9QUk9GSUxFUywgU1RPUkFHRV9LRVlTLCBFVkVOVFMgfSBmcm9tIFwiLi4vLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuZXhwb3J0IGNsYXNzIFN0YXRlTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgIHByb2ZpbGVzOiBbXSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkU3RhdGUoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5pbml0aWFsaXplQmxvY2tTdGF0cygpO1xuICAgIH1cbiAgICBhc3luYyBsb2FkU3RhdGUoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoW1xuICAgICAgICAgICAgICAgIFNUT1JBR0VfS0VZUy5FWFRFTlNJT05fRU5BQkxFRCxcbiAgICAgICAgICAgICAgICBTVE9SQUdFX0tFWVMuUFJPRklMRVNcbiAgICAgICAgICAgIF0pO1xuICAgICAgICAgICAgLy8gTG9hZCBleHRlbnNpb24gZW5hYmxlZCBzdGF0ZVxuICAgICAgICAgICAgdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkID0gcmVzdWx0W1NUT1JBR0VfS0VZUy5FWFRFTlNJT05fRU5BQkxFRF0gIT09IHVuZGVmaW5lZFxuICAgICAgICAgICAgICAgID8gcmVzdWx0W1NUT1JBR0VfS0VZUy5FWFRFTlNJT05fRU5BQkxFRF1cbiAgICAgICAgICAgICAgICA6IHRydWU7XG4gICAgICAgICAgICAvLyBMb2FkIHByb2ZpbGVzIG9yIHVzZSBkZWZhdWx0c1xuICAgICAgICAgICAgdGhpcy5zdGF0ZS5wcm9maWxlcyA9IHJlc3VsdFtTVE9SQUdFX0tFWVMuUFJPRklMRVNdXG4gICAgICAgICAgICAgICAgPyByZXN1bHRbU1RPUkFHRV9LRVlTLlBST0ZJTEVTXVxuICAgICAgICAgICAgICAgIDogWy4uLkRFRkFVTFRfUFJPRklMRVNdO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgc3RhdGUgZnJvbSBzdG9yYWdlOicsIGVycm9yKTtcbiAgICAgICAgICAgIC8vIEZhbGwgYmFjayB0byBkZWZhdWx0cyBvbiBlcnJvclxuICAgICAgICAgICAgdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuc3RhdGUucHJvZmlsZXMgPSBbLi4uREVGQVVMVF9QUk9GSUxFU107XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgc2F2ZVN0YXRlKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHtcbiAgICAgICAgICAgICAgICBbU1RPUkFHRV9LRVlTLkVYVEVOU0lPTl9FTkFCTEVEXTogdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkLFxuICAgICAgICAgICAgICAgIFtTVE9SQUdFX0tFWVMuUFJPRklMRVNdOiB0aGlzLnN0YXRlLnByb2ZpbGVzXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBzYXZlIHN0YXRlIHRvIHN0b3JhZ2U6JywgZXJyb3IpO1xuICAgICAgICAgICAgdGhyb3cgZXJyb3I7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZ2V0U3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnN0YXRlO1xuICAgIH1cbiAgICBhc3luYyBzZXRFeHRlbnNpb25FbmFibGVkKGVuYWJsZWQpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5leHRlbnNpb25FbmFibGVkID0gZW5hYmxlZDtcbiAgICAgICAgYXdhaXQgdGhpcy5zYXZlU3RhdGUoKTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdFWFRFTlNJT05fVE9HR0xFRCcsIHsgZW5hYmxlZCB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5TVEFURV9DSEFOR0VELCB0aGlzLnN0YXRlKTtcbiAgICB9XG4gICAgYXN5bmMgZ2V0UnVsZXNGb3JTaXRlKGhvc3RuYW1lKSB7XG4gICAgICAgIHJldHVybiB7IHdoaXRlbGlzdDogW10sIGJsYWNrbGlzdDogW10gfTtcbiAgICB9XG4gICAgYXN5bmMgdXBkYXRlQ3VzdG9tTGlzdHNGb3JTaXRlKGhvc3RuYW1lLCBjdXN0b21XaGl0ZWxpc3QsIGN1c3RvbUJsYWNrbGlzdCkgeyB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZUJsb2NrU3RhdHMoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoWydibG9ja1N0YXRzJ10pO1xuICAgICAgICAgICAgaWYgKCFyZXN1bHQuYmxvY2tTdGF0cykge1xuICAgICAgICAgICAgICAgIC8vIEluaXRpYWxpemUgc3RhdHMgZm9yIG5ldyBvciBleGlzdGluZyB1c2VycyB3aG8gZG9uJ3QgaGF2ZSBzdGF0cyB5ZXRcbiAgICAgICAgICAgICAgICBjb25zdCBpbml0aWFsU3RhdHMgPSB7XG4gICAgICAgICAgICAgICAgICAgIGRhaWx5U3RhdHM6IHt9LFxuICAgICAgICAgICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDBcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IGJsb2NrU3RhdHM6IGluaXRpYWxTdGF0cyB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBpbml0aWFsaXplIGJsb2NrIHN0YXRzOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBUYWJNYW5hZ2VyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5zZXR1cFRhYkxpc3RlbmVycygpO1xuICAgIH1cbiAgICBzZXR1cFRhYkxpc3RlbmVycygpIHtcbiAgICAgICAgY2hyb21lLnRhYnMub25DcmVhdGVkLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlVGFiQ3JlYXRlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgY2hyb21lLnRhYnMub25VcGRhdGVkLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlVGFiVXBkYXRlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgY2hyb21lLnRhYnMub25SZW1vdmVkLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlVGFiUmVtb3ZlZC5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgaGFuZGxlVGFiQ3JlYXRlZCh0YWIpIHtcbiAgICAgICAgLy8gVGFiIGNyZWF0aW9uIGhhbmRsZWQgYnkgbWFuaWZlc3QgY29udGVudCBzY3JpcHQgaW5qZWN0aW9uXG4gICAgfVxuICAgIGhhbmRsZVRhYlVwZGF0ZWQodGFiSWQsIGNoYW5nZUluZm8sIHRhYikge1xuICAgICAgICBpZiAoY2hhbmdlSW5mby51cmwpIHtcbiAgICAgICAgICAgIC8vIFVSTCBjaGFuZ2VkIC0gbm90aWZ5IGNvbnRlbnQgc2NyaXB0IHRvIHJlc2V0XG4gICAgICAgICAgICB0aGlzLnNlbmRNZXNzYWdlVG9UYWIodGFiSWQsIHsgdHlwZTogJ1VSTF9DSEFOR0VEJywgdXJsOiBjaGFuZ2VJbmZvLnVybCB9KTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBoYW5kbGVUYWJSZW1vdmVkKHRhYklkKSB7XG4gICAgICAgIC8vIENsZWFudXAgYW55IHRhYi1zcGVjaWZpYyBkYXRhIGlmIG5lZWRlZFxuICAgIH1cbiAgICBhc3luYyBzZW5kTWVzc2FnZVRvVGFiKHRhYklkLCBtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXR1cm4gYXdhaXQgY2hyb21lLnRhYnMuc2VuZE1lc3NhZ2UodGFiSWQsIG1lc3NhZ2UpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgLy8gVGFiIG1pZ2h0IG5vdCBoYXZlIGNvbnRlbnQgc2NyaXB0IC0gaWdub3JlIGdyYWNlZnVsbHlcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIHNlbmRNZXNzYWdlVG9BbGxUYWJzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHRhYnMgPSBhd2FpdCBjaHJvbWUudGFicy5xdWVyeSh7fSk7XG4gICAgICAgICAgICBjb25zdCBwcm9taXNlcyA9IHRhYnMubWFwKHRhYiA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKHRhYi5pZCkge1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5zZW5kTWVzc2FnZVRvVGFiKHRhYi5pZCwgbWVzc2FnZSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUobnVsbCk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGF3YWl0IFByb21pc2UuYWxsU2V0dGxlZChwcm9taXNlcyk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gYnJvYWRjYXN0IG1lc3NhZ2UgdG8gdGFiczonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCIvLyBzcmMvc2hhcmVkL2NvbmZpZy50c1xuLy8gLS0tIENvbmZpZ3VyYXRpb24gLS0tXG4vLyBTZXQgdGhpcyBib29sZWFuIHRvIGBmYWxzZWAgZm9yIGRldmVsb3BtZW50IGJ1aWxkcyB0byB1c2UgZGV2ZWxvcG1lbnQgc2V0dGluZ3MuXG5jb25zdCBpc1Byb2R1Y3Rpb24gPSBwcm9jZXNzLmVudi5OT0RFX0VOViA9PT0gJ3Byb2R1Y3Rpb24nO1xuY29uc3QgcHJvZENvbmZpZyA9IHtcbiAgICBBUElfQkFTRV9VUkw6ICdodHRwczovL215LnRvcGF6YmxvY2suY29tJyxcbn07XG5jb25zdCBkZXZDb25maWcgPSB7XG4gICAgQVBJX0JBU0VfVVJMOiAnaHR0cDovL2xvY2FsaG9zdDo4MDAwJyxcbn07XG5leHBvcnQgY29uc3QgQ29uZmlnID0gaXNQcm9kdWN0aW9uID8gcHJvZENvbmZpZyA6IGRldkNvbmZpZztcbiIsIi8vIC0tLSBNZXNzYWdlIFR5cGVzIC0tLVxuZXhwb3J0IGNvbnN0IE1FU1NBR0VfVFlQRVMgPSB7XG4gICAgLy8gQ29yZSBleHRlbnNpb24gY29udHJvbFxuICAgIEVYVEVOU0lPTl9UT0dHTEVEOiBcIkVYVEVOU0lPTl9UT0dHTEVEXCIsXG4gICAgRElTQUJMRTogXCJESVNBQkxFXCIsXG4gICAgRU5BQkxFOiBcIkVOQUJMRVwiLFxuICAgIC8vIEdyaWQgYW5hbHlzaXMgZmxvd1xuICAgIEFOQUxZWkVfR1JJRF9TVFJVQ1RVUkU6IFwiQU5BTFlaRV9HUklEX1NUUlVDVFVSRVwiLFxuICAgIENIRUNLX0FOQUxZU0lTX1JFUVVJUkVEOiBcIkNIRUNLX0FOQUxZU0lTX1JFUVVJUkVEXCIsXG4gICAgSElERV9HUklEX0NISUxEUkVOOiBcIkhJREVfR1JJRF9DSElMRFJFTlwiLFxuICAgIC8vIENvbnRlbnQgbWFuYWdlbWVudFxuICAgIENPTlRFTlRfQkxPQ0tFRDogXCJDT05URU5UX0JMT0NLRURcIixcbiAgICBHUklEX0NISUxEUkVOX0JMT0NLRUQ6IFwiR1JJRF9DSElMRFJFTl9CTE9DS0VEXCIsXG4gICAgU1RPUF9PQlNFUlZJTkc6IFwiU1RPUF9PQlNFUlZJTkdcIixcbiAgICBVTkhJREVfRUxFTUVOVDogXCJVTkhJREVfRUxFTUVOVFwiLFxuICAgIFJFU1RPUkVfQUxMX0VMRU1FTlRTOiBcIlJFU1RPUkVfQUxMX0VMRU1FTlRTXCIsXG4gICAgR0VUX0hJRERFTl9FTEVNRU5UUzogXCJHRVRfSElEREVOX0VMRU1FTlRTXCIsXG4gICAgLy8gU2V0dGluZ3MgbWFuYWdlbWVudCAoU2ltcGxlIE1vZGUgVUkpXG4gICAgR0VUX1NJVEVfU0VUVElOR1M6IFwiR0VUX1NJVEVfU0VUVElOR1NcIixcbiAgICBVUERBVEVfQ1VTVE9NX0xJU1RTOiBcIlVQREFURV9DVVNUT01fTElTVFNcIixcbiAgICBHRVRfQ09ORklHOiBcIkdFVF9DT05GSUdcIixcbiAgICBHRVRfVE9BU1RfRU5BQkxFRDogXCJHRVRfVE9BU1RfRU5BQkxFRFwiLFxuICAgIEdFVF9VU0VSX1NFVFRJTkdTOiBcIkdFVF9VU0VSX1NFVFRJTkdTXCIsXG4gICAgVVBEQVRFX1VTRVJfU0VUVElOR1M6IFwiVVBEQVRFX1VTRVJfU0VUVElOR1NcIixcbiAgICBHRVRfRVhURU5TSU9OX1NUQVRFOiBcIkdFVF9FWFRFTlNJT05fU1RBVEVcIixcbiAgICBHRVRfQkxPQ0tfU1RBVFM6IFwiR0VUX0JMT0NLX1NUQVRTXCIsXG4gICAgLy8gTmF2aWdhdGlvblxuICAgIFVSTF9DSEFOR0VEOiBcIlVSTF9DSEFOR0VEXCIsXG4gICAgLy8gQ29tbXVuaWNhdGlvblxuICAgIFBPUFVQX09QRU5FRDogXCJQT1BVUF9PUEVORURcIixcbiAgICAvLyBFcnJvciBoYW5kbGluZ1xuICAgIEVSUk9SOiBcIkVSUk9SXCIsXG59O1xuLy8gLS0tIEludGVybmFsIEV2ZW50IEJ1cyBFdmVudHMgLS0tXG5leHBvcnQgY29uc3QgRVZFTlRTID0ge1xuICAgIC8vIENvbmZpZ3VyYXRpb24gZXZlbnRzXG4gICAgQ09ORklHX1VQREFURUQ6ICdjb25maWc6dXBkYXRlZCcsXG4gICAgQ09ORklHX1JFU0VUOiAnY29uZmlnOnJlc2V0JyxcbiAgICAvLyBHcmlkIGV2ZW50c1xuICAgIEdSSURTX0RFVEVDVEVEOiAnZ3JpZHM6ZGV0ZWN0ZWQnLFxuICAgIEdSSURTX1VQREFURUQ6ICdncmlkczp1cGRhdGVkJyxcbiAgICBHUklEX0NISUxEUkVOX0hJRERFTjogJ2dyaWRzOmNoaWxkcmVuLWhpZGRlbicsXG4gICAgLy8gRE9NIGV2ZW50c1xuICAgIERPTV9NVVRBVEVEOiAnZG9tOm11dGF0ZWQnLFxuICAgIERPTV9SRUFEWTogJ2RvbTpyZWFkeScsXG4gICAgLy8gTmF2aWdhdGlvbiBldmVudHNcbiAgICBOQVZJR0FUSU9OX1NUQVJUOiAnbmF2aWdhdGlvbjpzdGFydCcsXG4gICAgTkFWSUdBVElPTl9DT01QTEVURTogJ25hdmlnYXRpb246Y29tcGxldGUnLFxuICAgIC8vIEV4dGVuc2lvbiBzdGF0ZSBldmVudHNcbiAgICBFWFRFTlNJT05fRU5BQkxFRDogJ2V4dGVuc2lvbjplbmFibGVkJyxcbiAgICBFWFRFTlNJT05fRElTQUJMRUQ6ICdleHRlbnNpb246ZGlzYWJsZWQnLFxuICAgIC8vIEFuYWx5c2lzIGV2ZW50c1xuICAgIEFOQUxZU0lTX1JFUVVFU1RFRDogJ2FuYWx5c2lzOnJlcXVlc3RlZCcsXG4gICAgQU5BTFlTSVNfQ09NUExFVEU6ICdhbmFseXNpczpjb21wbGV0ZScsXG4gICAgLy8gVUkgZXZlbnRzXG4gICAgTk9USUZJQ0FUSU9OX1NIT1c6ICdub3RpZmljYXRpb246c2hvdycsXG4gICAgTk9USUZJQ0FUSU9OX1VQREFURTogJ25vdGlmaWNhdGlvbjp1cGRhdGUnLFxuICAgIE5PVElGSUNBVElPTl9ISURFOiAnbm90aWZpY2F0aW9uOmhpZGUnLFxuICAgIC8vIE1lc3NhZ2UgZXZlbnRzXG4gICAgTUVTU0FHRV9SRUNFSVZFRDogJ21lc3NhZ2U6cmVjZWl2ZWQnLFxuICAgIE1FU1NBR0VfU0VOVDogJ21lc3NhZ2U6c2VudCcsXG4gICAgLy8gQmFja2dyb3VuZC1zcGVjaWZpYyBldmVudHNcbiAgICBTVEFURV9DSEFOR0VEOiAnc3RhdGU6Y2hhbmdlZCcsXG59O1xuLy8gLS0tIFVJIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBISURJTkdfTUVUSE9EUyA9IHtcbiAgICBESVNQTEFZOiBcImRpc3BsYXlcIixcbiAgICBIRUlHSFQ6IFwiaGVpZ2h0XCIsXG4gICAgSElHSExJR0hUSU5HOiBcImhpZ2hsaWdodGluZ1wiXG59O1xuZXhwb3J0IGNvbnN0IENTU19DTEFTU0VTID0ge1xuICAgIEJMVVJSRUQ6IFwidG9wYXotZWxlbWVudC1ibHVycmVkXCIsXG4gICAgQ09MTEFQU0VEOiBcInRvcGF6LWNvbGxhcHNlZC1lbGVtZW50XCIsXG4gICAgSElESU5HX0FOSU1BVElPTjogXCJ0b3Bhei1oaWRpbmctYW5pbWF0aW9uXCIsXG4gICAgSU5TVEFOVF9ISURFOiBcInRvcGF6LWluc3RhbnQtaGlkZVwiLFxuICAgIE5PVElGSUNBVElPTjogXCJ0b3Bhei1ub3RpZmljYXRpb25cIixcbiAgICBOT1RJRklDQVRJT05fVklTSUJMRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tdmlzaWJsZVwiLFxuICAgIE5PVElGSUNBVElPTl9ISURJTkc6IFwidG9wYXotbm90aWZpY2F0aW9uLWhpZGluZ1wiLFxuICAgIE5PVElGSUNBVElPTl9GQURFRDogXCJ0b3Bhei1ub3RpZmljYXRpb24tZmFkZWRcIixcbiAgICBOT1RJRklDQVRJT05fQ09VTlRFUl9QT1A6IFwidG9wYXotbm90aWZpY2F0aW9uLWNvdW50ZXItcG9wXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvclwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9USVRMRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3ItdGl0bGVcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1JfTUVTU0FHRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3ItbWVzc2FnZVwiXG59O1xuZXhwb3J0IGNvbnN0IERBVEFfQVRUUklCVVRFUyA9IHtcbiAgICBCTFVSX0lEOiBcImRhdGEtdG9wYXotYmx1ci1pZFwiLFxuICAgIFNUQVRFOiBcImRhdGEtdG9wYXotc3RhdGVcIlxufTtcbmV4cG9ydCBjb25zdCBFTEVNRU5UX1NUQVRFUyA9IHtcbiAgICBISURERU46IFwiaGlkZGVuXCIsXG4gICAgRkxBR0dFRDogXCJmbGFnZ2VkXCJcbn07XG4vLyAtLS0gVGltaW5nIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBUSU1JTkdTID0ge1xuICAgIE1VVEFUSU9OX0RFQk9VTkNFOiA1MDAsXG4gICAgQU5BTFlTSVNfVElNRU9VVDogMzAwMCxcbiAgICBOT1RJRklDQVRJT05fRElTUExBWTogNTAwMCxcbiAgICBOT1RJRklDQVRJT05fRkFERTogMjUwMCxcbiAgICBDT1VOVEVSX0FOSU1BVElPTl9TSE9SVDogNDAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX0xPTkc6IDgwMFxufTtcbi8vIC0tLSBHcmlkIERldGVjdGlvbiBDb25zdGFudHMgLS0tXG5leHBvcnQgY29uc3QgR1JJRF9WQUxJREFUSU9OID0ge1xuICAgIE1JTl9DSElMRFJFTjogMixcbiAgICBNSU5fVEVYVF9MRU5HVEg6IDEwLFxuICAgIE1JTl9TSU1JTEFSX0lURU1TOiAzLFxuICAgIE1BWF9DQVJEX0RFUFRIOiAxNSxcbiAgICBDTFVTVEVSX1NDT1JFX0NBUDogMTAsXG4gICAgVklFV1BPUlRfV0lEVEhfVEhSRVNIT0xEOiAwLjlcbn07XG4vLyAtLS0gRE9NIEVsZW1lbnRzIHRvIElnbm9yZSAtLS1cbmV4cG9ydCBjb25zdCBIQVJEQ09ERURfVEFHU19UT19JR05PUkUgPSBuZXcgU2V0KFtcbiAgICBcIlNDUklQVFwiLCBcIlNUWUxFXCIsIFwiTElOS1wiLCBcIk5PU0NSSVBUXCIsIFwiTUVUQVwiLCBcIlRJVExFXCJcbl0pO1xuZXhwb3J0IGNvbnN0IFNJTVBMRV9DT05URU5UX1RBR1MgPSBuZXcgU2V0KFtcbiAgICBcIlBcIiwgXCJTUEFOXCIsIFwiQVwiLCBcIkxJXCIsIFwiSDFcIiwgXCJIMlwiLCBcIkgzXCIsIFwiSDRcIiwgXCJINVwiLCBcIkg2XCIsXG4gICAgXCJFTVwiLCBcIlNUUk9OR1wiLCBcIklcIiwgXCJCXCIsIFwiVVwiLCBcIlNVQlwiLCBcIlNVUFwiLCBcIkNPREVcIiwgXCJJTUdcIlxuXSk7XG4vLyAtLS0gU3RvcmFnZSBLZXlzIC0tLVxuZXhwb3J0IGNvbnN0IFNUT1JBR0VfS0VZUyA9IHtcbiAgICBFWFRFTlNJT05fRU5BQkxFRDogXCJ0b3Bhel9leHRlbnNpb25FbmFibGVkXCIsXG4gICAgUFJPRklMRVM6IFwidG9wYXpfcHJvZmlsZXNcIixcbiAgICBWRVJTSU9OOiBcInRvcGF6X3ZlcnNpb25cIixcbn07XG4vLyAtLS0gRGVmYXVsdCBQcm9maWxlcyAtLS1cbmV4cG9ydCBjb25zdCBERUZBVUxUX1BST0ZJTEVTID0gW1xuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiWW91VHViZSBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiY2xpY2tiYWl0XCIsIFwic2hvcnRzXCIsIFwieW91dHViZSBzaG9ydHNcIiwgXCJkcmFtYVwiLCBcInByYW5rc1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ5b3V0dWJlLmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiVHdpdHRlciBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wicG9saXRpY3NcIiwgXCJkcmFtYVwiLCBcIm91dHJhZ2VcIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1widHdpdHRlci5jb21cIiwgXCJ4LmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiTGlua2VkSW4gRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImluZmx1ZW5jZXJcIiwgXCJ0aG91Z2h0IGxlYWRlclwiLCBcImh1bWJsZSBicmFnXCIsIFwic2VsZi1wcm9tb3Rpb25cIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1wibGlua2VkaW4uY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJSZWRkaXQgRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImRyYW1hXCIsIFwicmFudFwiLCBcInVucG9wdWxhciBvcGluaW9uXCIsIFwibnNmd1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJyZWRkaXQuY29tXCJdLFxuICAgIH0sXG5dO1xuIiwiLy8gVGhlIG1vZHVsZSBjYWNoZVxudmFyIF9fd2VicGFja19tb2R1bGVfY2FjaGVfXyA9IHt9O1xuXG4vLyBUaGUgcmVxdWlyZSBmdW5jdGlvblxuZnVuY3Rpb24gX193ZWJwYWNrX3JlcXVpcmVfXyhtb2R1bGVJZCkge1xuXHQvLyBDaGVjayBpZiBtb2R1bGUgaXMgaW4gY2FjaGVcblx0dmFyIGNhY2hlZE1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF07XG5cdGlmIChjYWNoZWRNb2R1bGUgIT09IHVuZGVmaW5lZCkge1xuXHRcdHJldHVybiBjYWNoZWRNb2R1bGUuZXhwb3J0cztcblx0fVxuXHQvLyBDcmVhdGUgYSBuZXcgbW9kdWxlIChhbmQgcHV0IGl0IGludG8gdGhlIGNhY2hlKVxuXHR2YXIgbW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXSA9IHtcblx0XHQvLyBubyBtb2R1bGUuaWQgbmVlZGVkXG5cdFx0Ly8gbm8gbW9kdWxlLmxvYWRlZCBuZWVkZWRcblx0XHRleHBvcnRzOiB7fVxuXHR9O1xuXG5cdC8vIEV4ZWN1dGUgdGhlIG1vZHVsZSBmdW5jdGlvblxuXHRfX3dlYnBhY2tfbW9kdWxlc19fW21vZHVsZUlkXShtb2R1bGUsIG1vZHVsZS5leHBvcnRzLCBfX3dlYnBhY2tfcmVxdWlyZV9fKTtcblxuXHQvLyBSZXR1cm4gdGhlIGV4cG9ydHMgb2YgdGhlIG1vZHVsZVxuXHRyZXR1cm4gbW9kdWxlLmV4cG9ydHM7XG59XG5cbiIsIi8vIGRlZmluZSBnZXR0ZXIgZnVuY3Rpb25zIGZvciBoYXJtb255IGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uZCA9IChleHBvcnRzLCBkZWZpbml0aW9uKSA9PiB7XG5cdGZvcih2YXIga2V5IGluIGRlZmluaXRpb24pIHtcblx0XHRpZihfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZGVmaW5pdGlvbiwga2V5KSAmJiAhX193ZWJwYWNrX3JlcXVpcmVfXy5vKGV4cG9ydHMsIGtleSkpIHtcblx0XHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBrZXksIHsgZW51bWVyYWJsZTogdHJ1ZSwgZ2V0OiBkZWZpbml0aW9uW2tleV0gfSk7XG5cdFx0fVxuXHR9XG59OyIsIl9fd2VicGFja19yZXF1aXJlX18ubyA9IChvYmosIHByb3ApID0+IChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwob2JqLCBwcm9wKSkiLCIvLyBkZWZpbmUgX19lc01vZHVsZSBvbiBleHBvcnRzXG5fX3dlYnBhY2tfcmVxdWlyZV9fLnIgPSAoZXhwb3J0cykgPT4ge1xuXHRpZih0eXBlb2YgU3ltYm9sICE9PSAndW5kZWZpbmVkJyAmJiBTeW1ib2wudG9TdHJpbmdUYWcpIHtcblx0XHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywgU3ltYm9sLnRvU3RyaW5nVGFnLCB7IHZhbHVlOiAnTW9kdWxlJyB9KTtcblx0fVxuXHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywgJ19fZXNNb2R1bGUnLCB7IHZhbHVlOiB0cnVlIH0pO1xufTsiLCJpbXBvcnQgeyBCYWNrZ3JvdW5kQ29udHJvbGxlciB9IGZyb20gXCIuL2NvcmUvQmFja2dyb3VuZENvbnRyb2xsZXJcIjtcbmNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgQmFja2dyb3VuZENvbnRyb2xsZXIoKTtcbmNvbnRyb2xsZXIuaW5pdGlhbGl6ZSgpO1xuIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9