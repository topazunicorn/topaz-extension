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
            // Get showBlockCounter and customizationToggle from storage
            const result = await chrome.storage.local.get(['showBlockCounter', 'customizationToggle']);
            const showBlockCounter = result.showBlockCounter !== undefined ? result.showBlockCounter : true;
            const customizationToggle = result.customizationToggle !== undefined ? result.customizationToggle : false;
            return {
                success: true,
                data: {
                    extensionEnabled: state.extensionEnabled,
                    customizationToggle: customizationToggle,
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
            // Store the settings in chrome.storage.local
            const updates = {};
            if (settings.showBlockCounter !== undefined) {
                updates.showBlockCounter = settings.showBlockCounter;
            }
            if (settings.customizationToggle !== undefined) {
                updates.customizationToggle = settings.customizationToggle;
            }
            if (Object.keys(updates).length > 0) {
                await chrome.storage.local.set(updates);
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
        // Check if customization is enabled
        const result = await chrome.storage.local.get(['customizationToggle']);
        const customizationEnabled = result.customizationToggle || false;
        // Only include custom lists if customization is enabled
        const whitelist = customizationEnabled
            ? [...profile.whitelistTags, ...profile.customWhitelist]
            : [...profile.whitelistTags];
        const blacklist = customizationEnabled
            ? [...profile.blacklistTags, ...profile.customBlacklist]
            : [...profile.blacklistTags];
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLDJDQUEyQywwQ0FBMEM7QUFDckY7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxtREFBbUQ7QUFDbkQ7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGFBQWE7QUFDYjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTs7Ozs7Ozs7Ozs7Ozs7O0FDN0NBO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQixhQUFvQjtBQUN6QztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUNWUDtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7Ozs7Ozs7VUN0S0E7VUFDQTs7VUFFQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTs7VUFFQTtVQUNBOztVQUVBO1VBQ0E7VUFDQTs7Ozs7V0N0QkE7V0FDQTtXQUNBO1dBQ0E7V0FDQSx5Q0FBeUMsd0NBQXdDO1dBQ2pGO1dBQ0E7V0FDQSxFOzs7OztXQ1BBLHdGOzs7OztXQ0FBO1dBQ0E7V0FDQTtXQUNBLHVEQUF1RCxpQkFBaUI7V0FDeEU7V0FDQSxnREFBZ0QsYUFBYTtXQUM3RCxFOzs7Ozs7Ozs7Ozs7QUNObUU7QUFDbkUsdUJBQXVCLDRFQUFvQjtBQUMzQyIsInNvdXJjZXMiOlsid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL2FwaS50cyIsIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9jb3JlL0JhY2tncm91bmRDb250cm9sbGVyLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL2NvcmUvRXZlbnRCdXMudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvbWFuYWdlcnMvTWVzc2FnZVJvdXRlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9tYW5hZ2Vycy9TdGF0ZU1hbmFnZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvbWFuYWdlcnMvVGFiTWFuYWdlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvc2hhcmVkL2NvbmZpZy50cyIsIndlYnBhY2s6Ly8vLi9zcmMvc2hhcmVkL2NvbnN0YW50cy50cyIsIndlYnBhY2s6Ly8vd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9kZWZpbmUgcHJvcGVydHkgZ2V0dGVycyIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL2hhc093blByb3BlcnR5IHNob3J0aGFuZCIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL21ha2UgbmFtZXNwYWNlIG9iamVjdCIsIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9iYWNrZ3JvdW5kLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IENvbmZpZyB9IGZyb20gXCIuLi9zaGFyZWQvY29uZmlnXCI7IC8vIElNUE9SVCBUSElTXG5leHBvcnQgY2xhc3MgQVBJIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5WSVNJVE9SX0lEX0tFWSA9ICd0b3Bhel92aXNpdG9yX2lkJztcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2VuZXJhdGUgYSB1bmlxdWUgdmlzaXRvciBJRFxuICAgICAqL1xuICAgIGdlbmVyYXRlVmlzaXRvcklkKCkge1xuICAgICAgICByZXR1cm4gKCd2aXNpdG9yXycgKyBNYXRoLnJhbmRvbSgpLnRvU3RyaW5nKDM2KS5zdWJzdHIoMiwgOSkgKyAnXycgKyBEYXRlLm5vdygpLnRvU3RyaW5nKDM2KSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBvciBjcmVhdGUgdmlzaXRvciBJRCBmcm9tIHN0b3JhZ2VcbiAgICAgKi9cbiAgICBhc3luYyBnZXRWaXNpdG9ySWQoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoW3RoaXMuVklTSVRPUl9JRF9LRVldKTtcbiAgICAgICAgICAgIGlmIChyZXN1bHRbdGhpcy5WSVNJVE9SX0lEX0tFWV0pIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzdWx0W3RoaXMuVklTSVRPUl9JRF9LRVldO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gR2VuZXJhdGUgbmV3IHZpc2l0b3IgSUQgaWYgbm9uZSBleGlzdHNcbiAgICAgICAgICAgIGNvbnN0IG5ld1Zpc2l0b3JJZCA9IHRoaXMuZ2VuZXJhdGVWaXNpdG9ySWQoKTtcbiAgICAgICAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IFt0aGlzLlZJU0lUT1JfSURfS0VZXTogbmV3VmlzaXRvcklkIH0pO1xuICAgICAgICAgICAgcmV0dXJuIG5ld1Zpc2l0b3JJZDtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIC8vIFJldHVybiBhIHRlbXBvcmFyeSBJRCBpZiBzdG9yYWdlIGZhaWxzXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5nZW5lcmF0ZVZpc2l0b3JJZCgpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGZldGNoRGlzdHJhY3RpbmdDaHVua3MoZ3JpZFN0cnVjdHVyZSwgY3VycmVudFVybCwgd2hpdGVsaXN0LCBibGFja2xpc3QpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHZpc2l0b3JJZCA9IGF3YWl0IHRoaXMuZ2V0VmlzaXRvcklkKCk7XG4gICAgICAgICAgICBjb25zdCByZXF1ZXN0Qm9keSA9IHtcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlLFxuICAgICAgICAgICAgICAgIGN1cnJlbnRVcmwsXG4gICAgICAgICAgICAgICAgd2hpdGVsaXN0LFxuICAgICAgICAgICAgICAgIGJsYWNrbGlzdCxcbiAgICAgICAgICAgICAgICB2aXNpdG9ySWQsXG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaChgJHtDb25maWcuQVBJX0JBU0VfVVJMfS9mZXRjaF9kaXN0cmFjdGluZ19jaHVua3NgLCB7XG4gICAgICAgICAgICAgICAgbWV0aG9kOiBcIlBPU1RcIixcbiAgICAgICAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAgICAgICAgIFwiQ29udGVudC1UeXBlXCI6IFwiYXBwbGljYXRpb24vanNvblwiLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkocmVxdWVzdEJvZHkpLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAoIXJlc3BvbnNlLm9rKSB7XG4gICAgICAgICAgICAgICAgLy8gVHJ5IHRvIGdldCB0aGUgYWN0dWFsIGVycm9yIG1lc3NhZ2UgZnJvbSB0aGUgcmVzcG9uc2UgYm9keVxuICAgICAgICAgICAgICAgIGxldCBlcnJvck1lc3NhZ2UgPSBgSFRUUCAke3Jlc3BvbnNlLnN0YXR1c306ICR7cmVzcG9uc2Uuc3RhdHVzVGV4dH1gO1xuICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGVycm9yRGF0YSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGVycm9yRGF0YT8uZGV0YWlsKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBlcnJvck1lc3NhZ2UgPSBlcnJvckRhdGEuZGV0YWlsO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNhdGNoIChwYXJzZUVycm9yKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIEtlZXAgdGhlIGRlZmF1bHQgZXJyb3IgbWVzc2FnZSBpZiBKU09OIHBhcnNpbmcgZmFpbHNcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGVycm9yTWVzc2FnZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBkYXRhID0gYXdhaXQgcmVzcG9uc2UuanNvbigpO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSwgZGF0YSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc3QgZXJyb3JNZXNzYWdlID0gZXJyb3IgaW5zdGFuY2VvZiBFcnJvciA/IGVycm9yLm1lc3NhZ2UgOiAnVW5rbm93biBBUEkgZXJyb3InO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBlcnJvck1lc3NhZ2UgfTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImltcG9ydCB7IEV2ZW50QnVzIH0gZnJvbSBcIi4vRXZlbnRCdXNcIjtcbmltcG9ydCB7IFN0YXRlTWFuYWdlciB9IGZyb20gXCIuLi9tYW5hZ2Vycy9TdGF0ZU1hbmFnZXJcIjtcbmltcG9ydCB7IFRhYk1hbmFnZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvVGFiTWFuYWdlclwiO1xuaW1wb3J0IHsgTWVzc2FnZVJvdXRlciB9IGZyb20gXCIuLi9tYW5hZ2Vycy9NZXNzYWdlUm91dGVyXCI7XG5pbXBvcnQgeyBBUEkgfSBmcm9tIFwiLi4vYXBpXCI7XG5pbXBvcnQgeyBNRVNTQUdFX1RZUEVTLCBTVE9SQUdFX0tFWVMgfSBmcm9tIFwiLi4vLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuZXhwb3J0IGNsYXNzIEJhY2tncm91bmRDb250cm9sbGVyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IG5ldyBFdmVudEJ1cygpO1xuICAgICAgICB0aGlzLmFwaSA9IG5ldyBBUEkoKTtcbiAgICAgICAgdGhpcy5zdGF0ZU1hbmFnZXIgPSBuZXcgU3RhdGVNYW5hZ2VyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLnRhYk1hbmFnZXIgPSBuZXcgVGFiTWFuYWdlcigpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIgPSBuZXcgTWVzc2FnZVJvdXRlcih0aGlzLmV2ZW50QnVzKTtcbiAgICAgICAgdGhpcy5yZWdpc3Rlck1lc3NhZ2VIYW5kbGVycygpO1xuICAgICAgICB0aGlzLnNldHVwRXZlbnRMaXN0ZW5lcnMoKTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5zdGF0ZU1hbmFnZXIuaW5pdGlhbGl6ZSgpO1xuICAgICAgICBhd2FpdCB0aGlzLmNoZWNrVmVyc2lvbkFuZFJlZGlyZWN0KCk7XG4gICAgfVxuICAgIHNldHVwRXZlbnRMaXN0ZW5lcnMoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oJ0VYVEVOU0lPTl9UT0dHTEVEJywgdGhpcy5oYW5kbGVFeHRlbnNpb25TdGF0ZUNoYW5nZS5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgcmVnaXN0ZXJNZXNzYWdlSGFuZGxlcnMoKSB7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5BTkFMWVpFX0dSSURfU1RSVUNUVVJFLCB0aGlzLmhhbmRsZUFuYWx5emVHcmlkU3RydWN0dXJlLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRUQsIHRoaXMuaGFuZGxlQ2hlY2tBbmFseXNpc1JlcXVpcmVkLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuRVhURU5TSU9OX1RPR0dMRUQsIHRoaXMuaGFuZGxlRXh0ZW5zaW9uVG9nZ2xlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9TSVRFX1NFVFRJTkdTLCB0aGlzLmhhbmRsZUdldFNpdGVTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlVQREFURV9DVVNUT01fTElTVFMsIHRoaXMuaGFuZGxlVXBkYXRlQ3VzdG9tTGlzdHMuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfVE9BU1RfRU5BQkxFRCwgdGhpcy5oYW5kbGVHZXRUb2FzdEVuYWJsZWQuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5DT05URU5UX0JMT0NLRUQsIHRoaXMuaGFuZGxlQ29udGVudEJsb2NrZWQuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HUklEX0NISUxEUkVOX0JMT0NLRUQsIHRoaXMuaGFuZGxlR3JpZENoaWxkcmVuQmxvY2tlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9VU0VSX1NFVFRJTkdTLCB0aGlzLmhhbmRsZUdldFVzZXJTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlVQREFURV9VU0VSX1NFVFRJTkdTLCB0aGlzLmhhbmRsZVVwZGF0ZVVzZXJTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9FWFRFTlNJT05fU1RBVEUsIHRoaXMuaGFuZGxlR2V0RXh0ZW5zaW9uU3RhdGUuYmluZCh0aGlzKSk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5HRVRfQkxPQ0tfU1RBVFMsIHRoaXMuaGFuZGxlR2V0QmxvY2tTdGF0cy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlBPUFVQX09QRU5FRCwgdGhpcy5oYW5kbGVQb3B1cE9wZW5lZC5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgLy8gLS0tIE1lc3NhZ2UgSGFuZGxlcnMgLS0tXG4gICAgYXN5bmMgaGFuZGxlRXh0ZW5zaW9uVG9nZ2xlZChtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGVuYWJsZWQgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGVuYWJsZWQgIT09ICdib29sZWFuJykge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJJbnZhbGlkIGVuYWJsZWQgdmFsdWVcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgYXdhaXQgdGhpcy5zdGF0ZU1hbmFnZXIuc2V0RXh0ZW5zaW9uRW5hYmxlZChlbmFibGVkKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvblwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0VXNlclNldHRpbmdzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgIC8vIEdldCBzaG93QmxvY2tDb3VudGVyIGFuZCBjdXN0b21pemF0aW9uVG9nZ2xlIGZyb20gc3RvcmFnZVxuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFsnc2hvd0Jsb2NrQ291bnRlcicsICdjdXN0b21pemF0aW9uVG9nZ2xlJ10pO1xuICAgICAgICAgICAgY29uc3Qgc2hvd0Jsb2NrQ291bnRlciA9IHJlc3VsdC5zaG93QmxvY2tDb3VudGVyICE9PSB1bmRlZmluZWQgPyByZXN1bHQuc2hvd0Jsb2NrQ291bnRlciA6IHRydWU7XG4gICAgICAgICAgICBjb25zdCBjdXN0b21pemF0aW9uVG9nZ2xlID0gcmVzdWx0LmN1c3RvbWl6YXRpb25Ub2dnbGUgIT09IHVuZGVmaW5lZCA/IHJlc3VsdC5jdXN0b21pemF0aW9uVG9nZ2xlIDogZmFsc2U7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IHRydWUsXG4gICAgICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgICAgICBleHRlbnNpb25FbmFibGVkOiBzdGF0ZS5leHRlbnNpb25FbmFibGVkLFxuICAgICAgICAgICAgICAgICAgICBjdXN0b21pemF0aW9uVG9nZ2xlOiBjdXN0b21pemF0aW9uVG9nZ2xlLFxuICAgICAgICAgICAgICAgICAgICBzaG93QmxvY2tDb3VudGVyOiBzaG93QmxvY2tDb3VudGVyLFxuICAgICAgICAgICAgICAgICAgICBwcm9maWxlczogc3RhdGUucHJvZmlsZXNcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBnZXQgdXNlciBzZXR0aW5nc1wiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlVXBkYXRlVXNlclNldHRpbmdzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgc2V0dGluZ3MgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICBpZiAoIXNldHRpbmdzKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIk5vIHNldHRpbmdzIHByb3ZpZGVkXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIFN0b3JlIHRoZSBzZXR0aW5ncyBpbiBjaHJvbWUuc3RvcmFnZS5sb2NhbFxuICAgICAgICAgICAgY29uc3QgdXBkYXRlcyA9IHt9O1xuICAgICAgICAgICAgaWYgKHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIHVwZGF0ZXMuc2hvd0Jsb2NrQ291bnRlciA9IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXI7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoc2V0dGluZ3MuY3VzdG9taXphdGlvblRvZ2dsZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgdXBkYXRlcy5jdXN0b21pemF0aW9uVG9nZ2xlID0gc2V0dGluZ3MuY3VzdG9taXphdGlvblRvZ2dsZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChPYmplY3Qua2V5cyh1cGRhdGVzKS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHVwZGF0ZXMpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byB1cGRhdGUgdXNlciBzZXR0aW5nc1wiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0RXh0ZW5zaW9uU3RhdGUobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLnN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgICAgICAgIGRhdGE6IHtcbiAgICAgICAgICAgICAgICAgICAgZW5hYmxlZDogc3RhdGUuZXh0ZW5zaW9uRW5hYmxlZFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGdldCBleHRlbnNpb24gc3RhdGVcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUdldEJsb2NrU3RhdHMobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3Qgc3RhdHMgPSBhd2FpdCB0aGlzLmdldEJsb2NrU3RhdHMoKTtcbiAgICAgICAgICAgIGNvbnN0IHRvZGF5ID0gbmV3IERhdGUoKS50b0lTT1N0cmluZygpLnNwbGl0KCdUJylbMF07XG4gICAgICAgICAgICBjb25zdCBibG9ja2VkVG9kYXkgPSBzdGF0cy5kYWlseVN0YXRzW3RvZGF5XSB8fCAwO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgICAgICAgIGRhdGE6IHtcbiAgICAgICAgICAgICAgICAgICAgZ2xvYmFsQmxvY2tTdGF0czoge1xuICAgICAgICAgICAgICAgICAgICAgICAgYmxvY2tlZFRvZGF5OiBibG9ja2VkVG9kYXksXG4gICAgICAgICAgICAgICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IHN0YXRzLnRvdGFsQmxvY2tlZFxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gZ2V0IGJsb2NrIHN0YXRzXCIgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVQb3B1cE9wZW5lZChtZXNzYWdlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICAvLyBIYW5kbGUgcG9wdXAgb3BlbmVkIGV2ZW50IGlmIG5lZWRlZFxuICAgICAgICAgICAgLy8gRm9yIG5vdywgdGhpcyBpcyBhIG5vLW9wXG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIGhhbmRsZSBwb3B1cCBvcGVuZWRcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUFuYWx5emVHcmlkU3RydWN0dXJlKG1lc3NhZ2UsIHNlbmRlcikge1xuICAgICAgICBjb25zdCB7IGdyaWRTdHJ1Y3R1cmUgfSA9IG1lc3NhZ2U7XG4gICAgICAgIGNvbnN0IHRhYklkID0gc2VuZGVyLnRhYj8uaWQ7XG4gICAgICAgIGNvbnN0IHVybCA9IHNlbmRlci50YWI/LnVybDtcbiAgICAgICAgaWYgKCFncmlkU3RydWN0dXJlIHx8ICF0YWJJZCB8fCAhdXJsKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiUmVxdWVzdCBmcm9tIGNvbnRlbnQgc2NyaXB0IGlzIG1pc3NpbmcgcmVxdWlyZWQgZGF0YS5cIiB9O1xuICAgICAgICB9XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmFuYWx5emVHcmlkU3RydWN0dXJlKGdyaWRTdHJ1Y3R1cmUsIHVybCwgdGFiSWQpO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSwgZGF0YTogXCJBbmFseXNpcyBjb21wbGV0ZSBhbmQgaGlkZSBjb21tYW5kIHNlbnQuXCIgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogXCJBbiB1bmtub3duIGFuYWx5c2lzIGVycm9yIG9jY3VycmVkLlwiO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignR3JpZCBhbmFseXNpcyBmYWlsZWQ6JywgZXJyb3JNZXNzYWdlKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogZXJyb3JNZXNzYWdlIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlQ2hlY2tBbmFseXNpc1JlcXVpcmVkKG1lc3NhZ2UsIHNlbmRlcikge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgdXJsID0gc2VuZGVyLnRhYj8udXJsO1xuICAgICAgICAgICAgaWYgKCF1cmwpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlLCBkYXRhOiB7IGFuYWx5c2lzUmVxdWlyZWQ6IGZhbHNlIH0gfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGhvc3RuYW1lID0gbmV3IFVSTCh1cmwpLmhvc3RuYW1lLnJlcGxhY2UoJ3d3dy4nLCAnJyk7XG4gICAgICAgICAgICBjb25zdCBwcm9maWxlID0gdGhpcy5nZXRBY3RpdmVQcm9maWxlRm9yU2l0ZShob3N0bmFtZSk7XG4gICAgICAgICAgICAvLyBBbmFseXNpcyBpcyByZXF1aXJlZCBpZiBleHRlbnNpb24gaXMgZW5hYmxlZCBhbmQgdGhlcmUncyBhbiBhY3RpdmUgcHJvZmlsZSBmb3IgdGhlIHNpdGVcbiAgICAgICAgICAgIGNvbnN0IGFuYWx5c2lzUmVxdWlyZWQgPSAhIXByb2ZpbGU7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlLCBkYXRhOiB7IGFuYWx5c2lzUmVxdWlyZWQgfSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBjaGVjayBhbmFseXNpcyByZXF1aXJlbWVudFwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0U2l0ZVNldHRpbmdzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgaG9zdG5hbWUgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICBpZiAoIWhvc3RuYW1lKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIk1pc3NpbmcgaG9zdG5hbWVcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgcHJvZmlsZSA9IHRoaXMuZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpO1xuICAgICAgICAgICAgaWYgKCFwcm9maWxlKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgICAgICAgICAgZGVmYXVsdFdoaXRlbGlzdDogW10sIGRlZmF1bHRCbGFja2xpc3Q6IFtdLFxuICAgICAgICAgICAgICAgICAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSwgY3VzdG9tQmxhY2tsaXN0OiBbXVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICBkYXRhOiB7XG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHRXaGl0ZWxpc3Q6IHByb2ZpbGUud2hpdGVsaXN0VGFncywgZGVmYXVsdEJsYWNrbGlzdDogcHJvZmlsZS5ibGFja2xpc3RUYWdzLFxuICAgICAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IHByb2ZpbGUuY3VzdG9tV2hpdGVsaXN0LCBjdXN0b21CbGFja2xpc3Q6IHByb2ZpbGUuY3VzdG9tQmxhY2tsaXN0XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gZ2V0IHNpdGUgc2V0dGluZ3NcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVVwZGF0ZUN1c3RvbUxpc3RzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgaG9zdG5hbWUsIGN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0IH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgaWYgKCFob3N0bmFtZSB8fCAhQXJyYXkuaXNBcnJheShjdXN0b21XaGl0ZWxpc3QpIHx8ICFBcnJheS5pc0FycmF5KGN1c3RvbUJsYWNrbGlzdCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiSW52YWxpZCBwYXJhbWV0ZXJzXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgIGNvbnN0IHByb2ZpbGUgPSBzdGF0ZS5wcm9maWxlcy5maW5kKHAgPT4gcC5hbGxvd2VkV2Vic2l0ZXMuc29tZShzaXRlID0+IGhvc3RuYW1lLmluY2x1ZGVzKHNpdGUpKSk7XG4gICAgICAgICAgICBpZiAoIXByb2ZpbGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiTm8gcHJvZmlsZSBmb3VuZCBmb3Igc2l0ZVwiIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwcm9maWxlLmN1c3RvbVdoaXRlbGlzdCA9IGN1c3RvbVdoaXRlbGlzdDtcbiAgICAgICAgICAgIHByb2ZpbGUuY3VzdG9tQmxhY2tsaXN0ID0gY3VzdG9tQmxhY2tsaXN0O1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5zdGF0ZU1hbmFnZXIuc2F2ZVN0YXRlKCk7XG4gICAgICAgICAgICAvLyBUcmlnZ2VyIHJlLWFuYWx5c2lzIG9uIGFsbCB0YWJzIGZvciB0aGlzIHNpdGVcbiAgICAgICAgICAgIGNvbnN0IHRhYnMgPSBhd2FpdCBjaHJvbWUudGFicy5xdWVyeSh7fSk7XG4gICAgICAgICAgICBjb25zdCBtYXRjaGluZ1RhYnMgPSB0YWJzLmZpbHRlcih0YWIgPT4ge1xuICAgICAgICAgICAgICAgIGlmICghdGFiLnVybCB8fCAhdGFiLmlkKVxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdGFiSG9zdG5hbWUgPSBuZXcgVVJMKHRhYi51cmwpLmhvc3RuYW1lLnJlcGxhY2UoJ3d3dy4nLCAnJyk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBwcm9maWxlLmFsbG93ZWRXZWJzaXRlcy5zb21lKHNpdGUgPT4gdGFiSG9zdG5hbWUuaW5jbHVkZXMoc2l0ZSkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjYXRjaCB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIC8vIFNlbmQgcmUtYW5hbHl6ZSBtZXNzYWdlIHRvIG1hdGNoaW5nIHRhYnNcbiAgICAgICAgICAgIGZvciAoY29uc3QgdGFiIG9mIG1hdGNoaW5nVGFicykge1xuICAgICAgICAgICAgICAgIGlmICh0YWIuaWQpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gRmlyc3Qgc2VuZCBkaXNhYmxlIHRvIGNsZWFyIGN1cnJlbnQgc3RhdGVcbiAgICAgICAgICAgICAgICAgICAgYXdhaXQgdGhpcy50YWJNYW5hZ2VyLnNlbmRNZXNzYWdlVG9UYWIodGFiLmlkLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkRJU0FCTEUsXG4gICAgICAgICAgICAgICAgICAgICAgICByZXZpdmU6IGZhbHNlXG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgICAgICAvLyBUaGVuIHNlbmQgZW5hYmxlIHRvIHJlLWFuYWx5emUgd2l0aCBuZXcgc2V0dGluZ3NcbiAgICAgICAgICAgICAgICAgICAgYXdhaXQgdGhpcy50YWJNYW5hZ2VyLnNlbmRNZXNzYWdlVG9UYWIodGFiLmlkLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkVOQUJMRVxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHVwZGF0ZSBjdXN0b20gbGlzdHNcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUdldFRvYXN0RW5hYmxlZChtZXNzYWdlLCBzZW5kZXIpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIEdldCB0aGUgc2hvd0Jsb2NrQ291bnRlciBzZXR0aW5nIGZyb20gc3RvcmFnZVxuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFsnc2hvd0Jsb2NrQ291bnRlciddKTtcbiAgICAgICAgICAgIGNvbnN0IHNob3dCbG9ja0NvdW50ZXIgPSByZXN1bHQuc2hvd0Jsb2NrQ291bnRlciAhPT0gdW5kZWZpbmVkID8gcmVzdWx0LnNob3dCbG9ja0NvdW50ZXIgOiB0cnVlO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSwgZGF0YTogeyBzaG93QmxvY2tDb3VudGVyIH0gfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gZ2V0IHRvYXN0IGVuYWJsZWQgc2V0dGluZ1wiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlQ29udGVudEJsb2NrZWQobWVzc2FnZSwgc2VuZGVyKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB7IGJsb2NrZWRDb3VudCwgY3VycmVudFVybCB9ID0gbWVzc2FnZTtcbiAgICAgICAgICAgIC8vIFVwZGF0ZSBibG9jayBzdGF0c1xuICAgICAgICAgICAgYXdhaXQgdGhpcy51cGRhdGVCbG9ja1N0YXRzKGJsb2NrZWRDb3VudCk7XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgQ29udGVudCBibG9ja2VkOiAke2Jsb2NrZWRDb3VudH0gaXRlbXMgb24gJHtjdXJyZW50VXJsfWApO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBwcm9jZXNzIGNvbnRlbnQgYmxvY2tlZCBldmVudFwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR3JpZENoaWxkcmVuQmxvY2tlZChtZXNzYWdlLCBzZW5kZXIpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgY291bnQsIHVybCB9ID0gbWVzc2FnZTtcbiAgICAgICAgICAgIC8vIFVwZGF0ZSBibG9jayBzdGF0c1xuICAgICAgICAgICAgYXdhaXQgdGhpcy51cGRhdGVCbG9ja1N0YXRzKGNvdW50KTtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGBHcmlkIGNoaWxkcmVuIGJsb2NrZWQ6ICR7Y291bnR9IGl0ZW1zIG9uICR7dXJsfWApO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBwcm9jZXNzIGdyaWQgY2hpbGRyZW4gYmxvY2tlZCBldmVudFwiIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgYW5hbHl6ZUdyaWRTdHJ1Y3R1cmUoZ3JpZFN0cnVjdHVyZSwgdXJsLCB0YWJJZCkge1xuICAgICAgICBjb25zdCBob3N0bmFtZSA9IG5ldyBVUkwodXJsKS5ob3N0bmFtZS5yZXBsYWNlKCd3d3cuJywgJycpO1xuICAgICAgICBjb25zdCBwcm9maWxlID0gdGhpcy5nZXRBY3RpdmVQcm9maWxlRm9yU2l0ZShob3N0bmFtZSk7XG4gICAgICAgIGlmICghcHJvZmlsZSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgLy8gQ2hlY2sgaWYgY3VzdG9taXphdGlvbiBpcyBlbmFibGVkXG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ2N1c3RvbWl6YXRpb25Ub2dnbGUnXSk7XG4gICAgICAgIGNvbnN0IGN1c3RvbWl6YXRpb25FbmFibGVkID0gcmVzdWx0LmN1c3RvbWl6YXRpb25Ub2dnbGUgfHwgZmFsc2U7XG4gICAgICAgIC8vIE9ubHkgaW5jbHVkZSBjdXN0b20gbGlzdHMgaWYgY3VzdG9taXphdGlvbiBpcyBlbmFibGVkXG4gICAgICAgIGNvbnN0IHdoaXRlbGlzdCA9IGN1c3RvbWl6YXRpb25FbmFibGVkXG4gICAgICAgICAgICA/IFsuLi5wcm9maWxlLndoaXRlbGlzdFRhZ3MsIC4uLnByb2ZpbGUuY3VzdG9tV2hpdGVsaXN0XVxuICAgICAgICAgICAgOiBbLi4ucHJvZmlsZS53aGl0ZWxpc3RUYWdzXTtcbiAgICAgICAgY29uc3QgYmxhY2tsaXN0ID0gY3VzdG9taXphdGlvbkVuYWJsZWRcbiAgICAgICAgICAgID8gWy4uLnByb2ZpbGUuYmxhY2tsaXN0VGFncywgLi4ucHJvZmlsZS5jdXN0b21CbGFja2xpc3RdXG4gICAgICAgICAgICA6IFsuLi5wcm9maWxlLmJsYWNrbGlzdFRhZ3NdO1xuICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuYXBpLmZldGNoRGlzdHJhY3RpbmdDaHVua3MoZ3JpZFN0cnVjdHVyZSwgdXJsLCB3aGl0ZWxpc3QsIGJsYWNrbGlzdCk7XG4gICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgIC8vIENhbGN1bGF0ZSB0b3RhbCBmbGFnZ2VkIGNvdW50IGZvciB0aGUgbm90aWZpY2F0aW9uXG4gICAgICAgICAgICBjb25zdCB0b3RhbEZsYWdnZWRDb3VudCA9IHJlc3BvbnNlLmRhdGEucmVkdWNlKCh0b3RhbCwgZ3JpZEluc3RydWN0aW9uKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGRJZHMgPSBPYmplY3QudmFsdWVzKGdyaWRJbnN0cnVjdGlvbilbMF0gfHwgW107XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRvdGFsICsgY2hpbGRJZHMubGVuZ3RoO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgICAvLyBTZW5kIHRoZSBncmlkIGluc3RydWN0aW9ucyBpbiB0aGUgZm9ybWF0IGV4cGVjdGVkIGJ5IHRoZSBjb250ZW50IHNjcmlwdFxuICAgICAgICAgICAgYXdhaXQgdGhpcy50YWJNYW5hZ2VyLnNlbmRNZXNzYWdlVG9UYWIodGFiSWQsIHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkhJREVfR1JJRF9DSElMRFJFTixcbiAgICAgICAgICAgICAgICBncmlkSW5zdHJ1Y3Rpb25zOiByZXNwb25zZS5kYXRhLFxuICAgICAgICAgICAgICAgIHRvdGFsRmxhZ2dlZENvdW50OiB0b3RhbEZsYWdnZWRDb3VudFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoIXJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihyZXNwb25zZS5lcnJvciB8fCBcIkFQSSBhbmFseXNpcyBmYWlsZWRcIik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLnN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAoIXN0YXRlLmV4dGVuc2lvbkVuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgcmV0dXJuIHN0YXRlLnByb2ZpbGVzLmZpbmQocHJvZmlsZSA9PiBwcm9maWxlLmlzRW5hYmxlZCAmJlxuICAgICAgICAgICAgcHJvZmlsZS5hbGxvd2VkV2Vic2l0ZXMuc29tZShzaXRlID0+IGhvc3RuYW1lLmluY2x1ZGVzKHNpdGUpKSkgfHwgbnVsbDtcbiAgICB9XG4gICAgaGFuZGxlRXh0ZW5zaW9uU3RhdGVDaGFuZ2UoZGF0YSkge1xuICAgICAgICBjb25zdCBtZXNzYWdlVHlwZSA9IGRhdGEuZW5hYmxlZCA/IE1FU1NBR0VfVFlQRVMuRU5BQkxFIDogTUVTU0FHRV9UWVBFUy5ESVNBQkxFO1xuICAgICAgICBpZiAoZGF0YS5lbmFibGVkKSB7XG4gICAgICAgICAgICAvLyBXaGVuIGVuYWJsaW5nLCBzZW5kIGVuYWJsZSBtZXNzYWdlIHRvIHRyaWdnZXIgcmUtYW5hbHlzaXNcbiAgICAgICAgICAgIHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvQWxsVGFicyh7IHR5cGU6IG1lc3NhZ2VUeXBlIH0pO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgLy8gV2hlbiBkaXNhYmxpbmcsIGluY2x1ZGUgcmV2aXZlIGZsYWcgdG8gcmVzdG9yZSBoaWRkZW4gZWxlbWVudHNcbiAgICAgICAgICAgIHRoaXMudGFiTWFuYWdlci5zZW5kTWVzc2FnZVRvQWxsVGFicyh7IHR5cGU6IG1lc3NhZ2VUeXBlLCByZXZpdmU6IHRydWUgfSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgZ2V0QmxvY2tTdGF0cygpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ2Jsb2NrU3RhdHMnXSk7XG4gICAgICAgICAgICBpZiAocmVzdWx0LmJsb2NrU3RhdHMpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzdWx0LmJsb2NrU3RhdHM7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBSZXR1cm4gZGVmYXVsdCBzdGF0cyBpZiBub25lIGV4aXN0XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGRhaWx5U3RhdHM6IHt9LFxuICAgICAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogMFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBnZXQgYmxvY2sgc3RhdHM6JywgZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkYWlseVN0YXRzOiB7fSxcbiAgICAgICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDBcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgdXBkYXRlQmxvY2tTdGF0cyhjb3VudCkge1xuICAgICAgICBpZiAoY291bnQgPD0gMClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRzID0gYXdhaXQgdGhpcy5nZXRCbG9ja1N0YXRzKCk7XG4gICAgICAgICAgICBjb25zdCB0b2RheSA9IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdO1xuICAgICAgICAgICAgLy8gVXBkYXRlIGRhaWx5IHN0YXRzXG4gICAgICAgICAgICBpZiAoIXN0YXRzLmRhaWx5U3RhdHNbdG9kYXldKSB7XG4gICAgICAgICAgICAgICAgc3RhdHMuZGFpbHlTdGF0c1t0b2RheV0gPSAwO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc3RhdHMuZGFpbHlTdGF0c1t0b2RheV0gKz0gY291bnQ7XG4gICAgICAgICAgICAvLyBVcGRhdGUgdG90YWxcbiAgICAgICAgICAgIHN0YXRzLnRvdGFsQmxvY2tlZCArPSBjb3VudDtcbiAgICAgICAgICAgIC8vIENsZWFuIHVwIG9sZCBkYWlseSBzdGF0cyAoa2VlcCBvbmx5IGxhc3QgMzAgZGF5cylcbiAgICAgICAgICAgIGNvbnN0IHRoaXJ0eURheXNBZ28gPSBuZXcgRGF0ZSgpO1xuICAgICAgICAgICAgdGhpcnR5RGF5c0Fnby5zZXREYXRlKHRoaXJ0eURheXNBZ28uZ2V0RGF0ZSgpIC0gMzApO1xuICAgICAgICAgICAgY29uc3QgY3V0b2ZmRGF0ZSA9IHRoaXJ0eURheXNBZ28udG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdO1xuICAgICAgICAgICAgT2JqZWN0LmtleXMoc3RhdHMuZGFpbHlTdGF0cykuZm9yRWFjaChkYXRlID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoZGF0ZSA8IGN1dG9mZkRhdGUpIHtcbiAgICAgICAgICAgICAgICAgICAgZGVsZXRlIHN0YXRzLmRhaWx5U3RhdHNbZGF0ZV07XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBTYXZlIHVwZGF0ZWQgc3RhdHNcbiAgICAgICAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IGJsb2NrU3RhdHM6IHN0YXRzIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHVwZGF0ZSBibG9jayBzdGF0czonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgY2hlY2tWZXJzaW9uQW5kUmVkaXJlY3QoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZygnQ2hlY2tpbmcgZXh0ZW5zaW9uIHZlcnNpb24uLi4nKTtcbiAgICAgICAgICAgIC8vIEdldCBjdXJyZW50IHZlcnNpb24gZnJvbSBtYW5pZmVzdFxuICAgICAgICAgICAgY29uc3QgbWFuaWZlc3QgPSBjaHJvbWUucnVudGltZS5nZXRNYW5pZmVzdCgpO1xuICAgICAgICAgICAgY29uc3QgY3VycmVudFZlcnNpb24gPSBtYW5pZmVzdC52ZXJzaW9uO1xuICAgICAgICAgICAgY29uc29sZS5sb2coJ0N1cnJlbnQgbWFuaWZlc3QgdmVyc2lvbjonLCBjdXJyZW50VmVyc2lvbik7XG4gICAgICAgICAgICAvLyBHZXQgc3RvcmVkIHZlcnNpb24gZnJvbSBjaHJvbWUuc3RvcmFnZS5sb2NhbFxuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFtTVE9SQUdFX0tFWVMuVkVSU0lPTl0pO1xuICAgICAgICAgICAgY29uc3Qgc3RvcmVkVmVyc2lvbiA9IHJlc3VsdFtTVE9SQUdFX0tFWVMuVkVSU0lPTl07XG4gICAgICAgICAgICBjb25zb2xlLmxvZygnU3RvcmVkIHZlcnNpb246Jywgc3RvcmVkVmVyc2lvbiB8fCAnTm9uZScpO1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdmVyc2lvbiBuZWVkcyB1cGRhdGVcbiAgICAgICAgICAgIGlmICghc3RvcmVkVmVyc2lvbiB8fCBzdG9yZWRWZXJzaW9uICE9PSBjdXJyZW50VmVyc2lvbikge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKCdWZXJzaW9uIHVwZGF0ZSBkZXRlY3RlZC4gUmVkaXJlY3RpbmcgdG8gdXBkYXRlIHBhZ2UuLi4nKTtcbiAgICAgICAgICAgICAgICAvLyBVcGRhdGUgc3RvcmVkIHZlcnNpb25cbiAgICAgICAgICAgICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoeyBbU1RPUkFHRV9LRVlTLlZFUlNJT05dOiBjdXJyZW50VmVyc2lvbiB9KTtcbiAgICAgICAgICAgICAgICAvLyBPcGVuIHVwZGF0ZSBwYWdlIGluIG5ldyB0YWJcbiAgICAgICAgICAgICAgICBjb25zdCB1cGRhdGVVcmwgPSBgaHR0cHM6Ly90b3BhemJsb2NrLmNvbS91cGRhdGUvdiR7Y3VycmVudFZlcnNpb259YDtcbiAgICAgICAgICAgICAgICBhd2FpdCBjaHJvbWUudGFicy5jcmVhdGUoeyB1cmw6IHVwZGF0ZVVybCB9KTtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnVXBkYXRlIHJlZGlyZWN0IGNvbXBsZXRlZDonLCB1cGRhdGVVcmwpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ1ZlcnNpb24gaXMgdXAgdG8gZGF0ZS4gTm8gcmVkaXJlY3QgbmVlZGVkLicpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGNoZWNrIHZlcnNpb24gYW5kIHJlZGlyZWN0OicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBFdmVudEJ1cyB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRzID0gbmV3IE1hcCgpO1xuICAgIH1cbiAgICBvbihldmVudE5hbWUsIGNhbGxiYWNrKSB7XG4gICAgICAgIGlmICghdGhpcy5ldmVudHMuaGFzKGV2ZW50TmFtZSkpIHtcbiAgICAgICAgICAgIHRoaXMuZXZlbnRzLnNldChldmVudE5hbWUsIG5ldyBTZXQoKSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2FsbGJhY2tzID0gdGhpcy5ldmVudHMuZ2V0KGV2ZW50TmFtZSk7XG4gICAgICAgIGNhbGxiYWNrcy5hZGQoY2FsbGJhY2spO1xuICAgICAgICByZXR1cm4gKCkgPT4ge1xuICAgICAgICAgICAgY2FsbGJhY2tzLmRlbGV0ZShjYWxsYmFjayk7XG4gICAgICAgICAgICBpZiAoY2FsbGJhY2tzLnNpemUgPT09IDApIHtcbiAgICAgICAgICAgICAgICB0aGlzLmV2ZW50cy5kZWxldGUoZXZlbnROYW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICB9XG4gICAgZW1pdChldmVudE5hbWUsIGRhdGEpIHtcbiAgICAgICAgY29uc3QgY2FsbGJhY2tzID0gdGhpcy5ldmVudHMuZ2V0KGV2ZW50TmFtZSk7XG4gICAgICAgIGlmIChjYWxsYmFja3MpIHtcbiAgICAgICAgICAgIGNhbGxiYWNrcy5mb3JFYWNoKGNhbGxiYWNrID0+IGNhbGxiYWNrKGRhdGEpKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBNZXNzYWdlUm91dGVyIHtcbiAgICBjb25zdHJ1Y3RvcihldmVudEJ1cykge1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gZXZlbnRCdXM7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMgPSBuZXcgTWFwKCk7XG4gICAgICAgIHRoaXMuc2V0dXBNZXNzYWdlTGlzdGVuZXIoKTtcbiAgICB9XG4gICAgcmVnaXN0ZXJIYW5kbGVyKG1lc3NhZ2VUeXBlLCBoYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMuc2V0KG1lc3NhZ2VUeXBlLCBoYW5kbGVyKTtcbiAgICB9XG4gICAgc2V0dXBNZXNzYWdlTGlzdGVuZXIoKSB7XG4gICAgICAgIGNocm9tZS5ydW50aW1lLm9uTWVzc2FnZS5hZGRMaXN0ZW5lcigobWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlTWVzc2FnZShtZXNzYWdlLCBzZW5kZXIsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTsgLy8gS2VlcCBjaGFubmVsIG9wZW4gZm9yIGFzeW5jIHJlc3BvbnNlXG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVNZXNzYWdlKG1lc3NhZ2UsIHNlbmRlciwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBoYW5kbGVyID0gdGhpcy5oYW5kbGVycy5nZXQobWVzc2FnZS50eXBlKTtcbiAgICAgICAgICAgIGlmIChoYW5kbGVyKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBoYW5kbGVyKG1lc3NhZ2UsIHNlbmRlcik7XG4gICAgICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHJlc3BvbnNlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHNlbmRSZXNwb25zZSh7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJVbmtub3duIG1lc3NhZ2UgdHlwZVwiIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIk1lc3NhZ2UgaGFuZGxpbmcgZmFpbGVkXCIgfSk7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJpbXBvcnQgeyBERUZBVUxUX1BST0ZJTEVTLCBTVE9SQUdFX0tFWVMsIEVWRU5UUyB9IGZyb20gXCIuLi8uLi9zaGFyZWQvY29uc3RhbnRzXCI7XG5leHBvcnQgY2xhc3MgU3RhdGVNYW5hZ2VyIHtcbiAgICBjb25zdHJ1Y3RvcihldmVudEJ1cykge1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gZXZlbnRCdXM7XG4gICAgICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICAgICAgICBleHRlbnNpb25FbmFibGVkOiB0cnVlLFxuICAgICAgICAgICAgcHJvZmlsZXM6IFtdLFxuICAgICAgICB9O1xuICAgIH1cbiAgICBhc3luYyBpbml0aWFsaXplKCkge1xuICAgICAgICBhd2FpdCB0aGlzLmxvYWRTdGF0ZSgpO1xuICAgICAgICBhd2FpdCB0aGlzLmluaXRpYWxpemVCbG9ja1N0YXRzKCk7XG4gICAgfVxuICAgIGFzeW5jIGxvYWRTdGF0ZSgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbXG4gICAgICAgICAgICAgICAgU1RPUkFHRV9LRVlTLkVYVEVOU0lPTl9FTkFCTEVELFxuICAgICAgICAgICAgICAgIFNUT1JBR0VfS0VZUy5QUk9GSUxFU1xuICAgICAgICAgICAgXSk7XG4gICAgICAgICAgICAvLyBMb2FkIGV4dGVuc2lvbiBlbmFibGVkIHN0YXRlXG4gICAgICAgICAgICB0aGlzLnN0YXRlLmV4dGVuc2lvbkVuYWJsZWQgPSByZXN1bHRbU1RPUkFHRV9LRVlTLkVYVEVOU0lPTl9FTkFCTEVEXSAhPT0gdW5kZWZpbmVkXG4gICAgICAgICAgICAgICAgPyByZXN1bHRbU1RPUkFHRV9LRVlTLkVYVEVOU0lPTl9FTkFCTEVEXVxuICAgICAgICAgICAgICAgIDogdHJ1ZTtcbiAgICAgICAgICAgIC8vIExvYWQgcHJvZmlsZXMgb3IgdXNlIGRlZmF1bHRzXG4gICAgICAgICAgICB0aGlzLnN0YXRlLnByb2ZpbGVzID0gcmVzdWx0W1NUT1JBR0VfS0VZUy5QUk9GSUxFU11cbiAgICAgICAgICAgICAgICA/IHJlc3VsdFtTVE9SQUdFX0tFWVMuUFJPRklMRVNdXG4gICAgICAgICAgICAgICAgOiBbLi4uREVGQVVMVF9QUk9GSUxFU107XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gbG9hZCBzdGF0ZSBmcm9tIHN0b3JhZ2U6JywgZXJyb3IpO1xuICAgICAgICAgICAgLy8gRmFsbCBiYWNrIHRvIGRlZmF1bHRzIG9uIGVycm9yXG4gICAgICAgICAgICB0aGlzLnN0YXRlLmV4dGVuc2lvbkVuYWJsZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5zdGF0ZS5wcm9maWxlcyA9IFsuLi5ERUZBVUxUX1BST0ZJTEVTXTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBzYXZlU3RhdGUoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoe1xuICAgICAgICAgICAgICAgIFtTVE9SQUdFX0tFWVMuRVhURU5TSU9OX0VOQUJMRURdOiB0aGlzLnN0YXRlLmV4dGVuc2lvbkVuYWJsZWQsXG4gICAgICAgICAgICAgICAgW1NUT1JBR0VfS0VZUy5QUk9GSUxFU106IHRoaXMuc3RhdGUucHJvZmlsZXNcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHNhdmUgc3RhdGUgdG8gc3RvcmFnZTonLCBlcnJvcik7XG4gICAgICAgICAgICB0aHJvdyBlcnJvcjtcbiAgICAgICAgfVxuICAgIH1cbiAgICBnZXRTdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuc3RhdGU7XG4gICAgfVxuICAgIGFzeW5jIHNldEV4dGVuc2lvbkVuYWJsZWQoZW5hYmxlZCkge1xuICAgICAgICB0aGlzLnN0YXRlLmV4dGVuc2lvbkVuYWJsZWQgPSBlbmFibGVkO1xuICAgICAgICBhd2FpdCB0aGlzLnNhdmVTdGF0ZSgpO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ0VYVEVOU0lPTl9UT0dHTEVEJywgeyBlbmFibGVkIH0pO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoRVZFTlRTLlNUQVRFX0NIQU5HRUQsIHRoaXMuc3RhdGUpO1xuICAgIH1cbiAgICBhc3luYyBnZXRSdWxlc0ZvclNpdGUoaG9zdG5hbWUpIHtcbiAgICAgICAgcmV0dXJuIHsgd2hpdGVsaXN0OiBbXSwgYmxhY2tsaXN0OiBbXSB9O1xuICAgIH1cbiAgICBhc3luYyB1cGRhdGVDdXN0b21MaXN0c0ZvclNpdGUoaG9zdG5hbWUsIGN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0KSB7IH1cbiAgICBhc3luYyBpbml0aWFsaXplQmxvY2tTdGF0cygpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ2Jsb2NrU3RhdHMnXSk7XG4gICAgICAgICAgICBpZiAoIXJlc3VsdC5ibG9ja1N0YXRzKSB7XG4gICAgICAgICAgICAgICAgLy8gSW5pdGlhbGl6ZSBzdGF0cyBmb3IgbmV3IG9yIGV4aXN0aW5nIHVzZXJzIHdobyBkb24ndCBoYXZlIHN0YXRzIHlldFxuICAgICAgICAgICAgICAgIGNvbnN0IGluaXRpYWxTdGF0cyA9IHtcbiAgICAgICAgICAgICAgICAgICAgZGFpbHlTdGF0czoge30sXG4gICAgICAgICAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogMFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHsgYmxvY2tTdGF0czogaW5pdGlhbFN0YXRzIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGluaXRpYWxpemUgYmxvY2sgc3RhdHM6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxufVxuIiwiZXhwb3J0IGNsYXNzIFRhYk1hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLnNldHVwVGFiTGlzdGVuZXJzKCk7XG4gICAgfVxuICAgIHNldHVwVGFiTGlzdGVuZXJzKCkge1xuICAgICAgICBjaHJvbWUudGFicy5vbkNyZWF0ZWQuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVUYWJDcmVhdGVkLmJpbmQodGhpcykpO1xuICAgICAgICBjaHJvbWUudGFicy5vblVwZGF0ZWQuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVUYWJVcGRhdGVkLmJpbmQodGhpcykpO1xuICAgICAgICBjaHJvbWUudGFicy5vblJlbW92ZWQuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVUYWJSZW1vdmVkLmJpbmQodGhpcykpO1xuICAgIH1cbiAgICBoYW5kbGVUYWJDcmVhdGVkKHRhYikge1xuICAgICAgICAvLyBUYWIgY3JlYXRpb24gaGFuZGxlZCBieSBtYW5pZmVzdCBjb250ZW50IHNjcmlwdCBpbmplY3Rpb25cbiAgICB9XG4gICAgaGFuZGxlVGFiVXBkYXRlZCh0YWJJZCwgY2hhbmdlSW5mbywgdGFiKSB7XG4gICAgICAgIGlmIChjaGFuZ2VJbmZvLnVybCkge1xuICAgICAgICAgICAgLy8gVVJMIGNoYW5nZWQgLSBub3RpZnkgY29udGVudCBzY3JpcHQgdG8gcmVzZXRcbiAgICAgICAgICAgIHRoaXMuc2VuZE1lc3NhZ2VUb1RhYih0YWJJZCwgeyB0eXBlOiAnVVJMX0NIQU5HRUQnLCB1cmw6IGNoYW5nZUluZm8udXJsIH0pO1xuICAgICAgICB9XG4gICAgfVxuICAgIGhhbmRsZVRhYlJlbW92ZWQodGFiSWQpIHtcbiAgICAgICAgLy8gQ2xlYW51cCBhbnkgdGFiLXNwZWNpZmljIGRhdGEgaWYgbmVlZGVkXG4gICAgfVxuICAgIGFzeW5jIHNlbmRNZXNzYWdlVG9UYWIodGFiSWQsIG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldHVybiBhd2FpdCBjaHJvbWUudGFicy5zZW5kTWVzc2FnZSh0YWJJZCwgbWVzc2FnZSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBUYWIgbWlnaHQgbm90IGhhdmUgY29udGVudCBzY3JpcHQgLSBpZ25vcmUgZ3JhY2VmdWxseVxuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgc2VuZE1lc3NhZ2VUb0FsbFRhYnMobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgdGFicyA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHt9KTtcbiAgICAgICAgICAgIGNvbnN0IHByb21pc2VzID0gdGFicy5tYXAodGFiID0+IHtcbiAgICAgICAgICAgICAgICBpZiAodGFiLmlkKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLnNlbmRNZXNzYWdlVG9UYWIodGFiLmlkLCBtZXNzYWdlKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuIFByb21pc2UucmVzb2x2ZShudWxsKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGxTZXR0bGVkKHByb21pc2VzKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBicm9hZGNhc3QgbWVzc2FnZSB0byB0YWJzOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsIi8vIHNyYy9zaGFyZWQvY29uZmlnLnRzXG4vLyAtLS0gQ29uZmlndXJhdGlvbiAtLS1cbi8vIFNldCB0aGlzIGJvb2xlYW4gdG8gYGZhbHNlYCBmb3IgZGV2ZWxvcG1lbnQgYnVpbGRzIHRvIHVzZSBkZXZlbG9wbWVudCBzZXR0aW5ncy5cbmNvbnN0IGlzUHJvZHVjdGlvbiA9IHByb2Nlc3MuZW52Lk5PREVfRU5WID09PSAncHJvZHVjdGlvbic7XG5jb25zdCBwcm9kQ29uZmlnID0ge1xuICAgIEFQSV9CQVNFX1VSTDogJ2h0dHBzOi8vbXkudG9wYXpibG9jay5jb20nLFxufTtcbmNvbnN0IGRldkNvbmZpZyA9IHtcbiAgICBBUElfQkFTRV9VUkw6ICdodHRwOi8vbG9jYWxob3N0OjgwMDAnLFxufTtcbmV4cG9ydCBjb25zdCBDb25maWcgPSBpc1Byb2R1Y3Rpb24gPyBwcm9kQ29uZmlnIDogZGV2Q29uZmlnO1xuIiwiLy8gLS0tIE1lc3NhZ2UgVHlwZXMgLS0tXG5leHBvcnQgY29uc3QgTUVTU0FHRV9UWVBFUyA9IHtcbiAgICAvLyBDb3JlIGV4dGVuc2lvbiBjb250cm9sXG4gICAgRVhURU5TSU9OX1RPR0dMRUQ6IFwiRVhURU5TSU9OX1RPR0dMRURcIixcbiAgICBESVNBQkxFOiBcIkRJU0FCTEVcIixcbiAgICBFTkFCTEU6IFwiRU5BQkxFXCIsXG4gICAgLy8gR3JpZCBhbmFseXNpcyBmbG93XG4gICAgQU5BTFlaRV9HUklEX1NUUlVDVFVSRTogXCJBTkFMWVpFX0dSSURfU1RSVUNUVVJFXCIsXG4gICAgQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRUQ6IFwiQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRURcIixcbiAgICBISURFX0dSSURfQ0hJTERSRU46IFwiSElERV9HUklEX0NISUxEUkVOXCIsXG4gICAgLy8gQ29udGVudCBtYW5hZ2VtZW50XG4gICAgQ09OVEVOVF9CTE9DS0VEOiBcIkNPTlRFTlRfQkxPQ0tFRFwiLFxuICAgIEdSSURfQ0hJTERSRU5fQkxPQ0tFRDogXCJHUklEX0NISUxEUkVOX0JMT0NLRURcIixcbiAgICBTVE9QX09CU0VSVklORzogXCJTVE9QX09CU0VSVklOR1wiLFxuICAgIFVOSElERV9FTEVNRU5UOiBcIlVOSElERV9FTEVNRU5UXCIsXG4gICAgUkVTVE9SRV9BTExfRUxFTUVOVFM6IFwiUkVTVE9SRV9BTExfRUxFTUVOVFNcIixcbiAgICBHRVRfSElEREVOX0VMRU1FTlRTOiBcIkdFVF9ISURERU5fRUxFTUVOVFNcIixcbiAgICAvLyBTZXR0aW5ncyBtYW5hZ2VtZW50IChTaW1wbGUgTW9kZSBVSSlcbiAgICBHRVRfU0lURV9TRVRUSU5HUzogXCJHRVRfU0lURV9TRVRUSU5HU1wiLFxuICAgIFVQREFURV9DVVNUT01fTElTVFM6IFwiVVBEQVRFX0NVU1RPTV9MSVNUU1wiLFxuICAgIEdFVF9DT05GSUc6IFwiR0VUX0NPTkZJR1wiLFxuICAgIEdFVF9UT0FTVF9FTkFCTEVEOiBcIkdFVF9UT0FTVF9FTkFCTEVEXCIsXG4gICAgR0VUX1VTRVJfU0VUVElOR1M6IFwiR0VUX1VTRVJfU0VUVElOR1NcIixcbiAgICBVUERBVEVfVVNFUl9TRVRUSU5HUzogXCJVUERBVEVfVVNFUl9TRVRUSU5HU1wiLFxuICAgIEdFVF9FWFRFTlNJT05fU1RBVEU6IFwiR0VUX0VYVEVOU0lPTl9TVEFURVwiLFxuICAgIEdFVF9CTE9DS19TVEFUUzogXCJHRVRfQkxPQ0tfU1RBVFNcIixcbiAgICAvLyBOYXZpZ2F0aW9uXG4gICAgVVJMX0NIQU5HRUQ6IFwiVVJMX0NIQU5HRURcIixcbiAgICAvLyBDb21tdW5pY2F0aW9uXG4gICAgUE9QVVBfT1BFTkVEOiBcIlBPUFVQX09QRU5FRFwiLFxuICAgIC8vIEVycm9yIGhhbmRsaW5nXG4gICAgRVJST1I6IFwiRVJST1JcIixcbn07XG4vLyAtLS0gSW50ZXJuYWwgRXZlbnQgQnVzIEV2ZW50cyAtLS1cbmV4cG9ydCBjb25zdCBFVkVOVFMgPSB7XG4gICAgLy8gQ29uZmlndXJhdGlvbiBldmVudHNcbiAgICBDT05GSUdfVVBEQVRFRDogJ2NvbmZpZzp1cGRhdGVkJyxcbiAgICBDT05GSUdfUkVTRVQ6ICdjb25maWc6cmVzZXQnLFxuICAgIC8vIEdyaWQgZXZlbnRzXG4gICAgR1JJRFNfREVURUNURUQ6ICdncmlkczpkZXRlY3RlZCcsXG4gICAgR1JJRFNfVVBEQVRFRDogJ2dyaWRzOnVwZGF0ZWQnLFxuICAgIEdSSURfQ0hJTERSRU5fSElEREVOOiAnZ3JpZHM6Y2hpbGRyZW4taGlkZGVuJyxcbiAgICAvLyBET00gZXZlbnRzXG4gICAgRE9NX01VVEFURUQ6ICdkb206bXV0YXRlZCcsXG4gICAgRE9NX1JFQURZOiAnZG9tOnJlYWR5JyxcbiAgICAvLyBOYXZpZ2F0aW9uIGV2ZW50c1xuICAgIE5BVklHQVRJT05fU1RBUlQ6ICduYXZpZ2F0aW9uOnN0YXJ0JyxcbiAgICBOQVZJR0FUSU9OX0NPTVBMRVRFOiAnbmF2aWdhdGlvbjpjb21wbGV0ZScsXG4gICAgLy8gRXh0ZW5zaW9uIHN0YXRlIGV2ZW50c1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiAnZXh0ZW5zaW9uOmVuYWJsZWQnLFxuICAgIEVYVEVOU0lPTl9ESVNBQkxFRDogJ2V4dGVuc2lvbjpkaXNhYmxlZCcsXG4gICAgLy8gQW5hbHlzaXMgZXZlbnRzXG4gICAgQU5BTFlTSVNfUkVRVUVTVEVEOiAnYW5hbHlzaXM6cmVxdWVzdGVkJyxcbiAgICBBTkFMWVNJU19DT01QTEVURTogJ2FuYWx5c2lzOmNvbXBsZXRlJyxcbiAgICAvLyBVSSBldmVudHNcbiAgICBOT1RJRklDQVRJT05fU0hPVzogJ25vdGlmaWNhdGlvbjpzaG93JyxcbiAgICBOT1RJRklDQVRJT05fVVBEQVRFOiAnbm90aWZpY2F0aW9uOnVwZGF0ZScsXG4gICAgTk9USUZJQ0FUSU9OX0hJREU6ICdub3RpZmljYXRpb246aGlkZScsXG4gICAgLy8gTWVzc2FnZSBldmVudHNcbiAgICBNRVNTQUdFX1JFQ0VJVkVEOiAnbWVzc2FnZTpyZWNlaXZlZCcsXG4gICAgTUVTU0FHRV9TRU5UOiAnbWVzc2FnZTpzZW50JyxcbiAgICAvLyBCYWNrZ3JvdW5kLXNwZWNpZmljIGV2ZW50c1xuICAgIFNUQVRFX0NIQU5HRUQ6ICdzdGF0ZTpjaGFuZ2VkJyxcbn07XG4vLyAtLS0gVUkgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IEhJRElOR19NRVRIT0RTID0ge1xuICAgIERJU1BMQVk6IFwiZGlzcGxheVwiLFxuICAgIEhFSUdIVDogXCJoZWlnaHRcIixcbiAgICBISUdITElHSFRJTkc6IFwiaGlnaGxpZ2h0aW5nXCJcbn07XG5leHBvcnQgY29uc3QgQ1NTX0NMQVNTRVMgPSB7XG4gICAgQkxVUlJFRDogXCJ0b3Bhei1lbGVtZW50LWJsdXJyZWRcIixcbiAgICBDT0xMQVBTRUQ6IFwidG9wYXotY29sbGFwc2VkLWVsZW1lbnRcIixcbiAgICBISURJTkdfQU5JTUFUSU9OOiBcInRvcGF6LWhpZGluZy1hbmltYXRpb25cIixcbiAgICBJTlNUQU5UX0hJREU6IFwidG9wYXotaW5zdGFudC1oaWRlXCIsXG4gICAgTk9USUZJQ0FUSU9OOiBcInRvcGF6LW5vdGlmaWNhdGlvblwiLFxuICAgIE5PVElGSUNBVElPTl9WSVNJQkxFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi12aXNpYmxlXCIsXG4gICAgTk9USUZJQ0FUSU9OX0hJRElORzogXCJ0b3Bhei1ub3RpZmljYXRpb24taGlkaW5nXCIsXG4gICAgTk9USUZJQ0FUSU9OX0ZBREVEOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1mYWRlZFwiLFxuICAgIE5PVElGSUNBVElPTl9DT1VOVEVSX1BPUDogXCJ0b3Bhei1ub3RpZmljYXRpb24tY291bnRlci1wb3BcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1I6IFwidG9wYXotbm90aWZpY2F0aW9uLWVycm9yXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SX1RJVExFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci10aXRsZVwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9NRVNTQUdFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci1tZXNzYWdlXCJcbn07XG5leHBvcnQgY29uc3QgREFUQV9BVFRSSUJVVEVTID0ge1xuICAgIEJMVVJfSUQ6IFwiZGF0YS10b3Bhei1ibHVyLWlkXCIsXG4gICAgU1RBVEU6IFwiZGF0YS10b3Bhei1zdGF0ZVwiXG59O1xuZXhwb3J0IGNvbnN0IEVMRU1FTlRfU1RBVEVTID0ge1xuICAgIEhJRERFTjogXCJoaWRkZW5cIixcbiAgICBGTEFHR0VEOiBcImZsYWdnZWRcIlxufTtcbi8vIC0tLSBUaW1pbmcgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IFRJTUlOR1MgPSB7XG4gICAgTVVUQVRJT05fREVCT1VOQ0U6IDUwMCxcbiAgICBBTkFMWVNJU19USU1FT1VUOiAzMDAwLFxuICAgIE5PVElGSUNBVElPTl9ESVNQTEFZOiA1MDAwLFxuICAgIE5PVElGSUNBVElPTl9GQURFOiAyNTAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX1NIT1JUOiA0MDAsXG4gICAgQ09VTlRFUl9BTklNQVRJT05fTE9ORzogODAwXG59O1xuLy8gLS0tIEdyaWQgRGV0ZWN0aW9uIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBHUklEX1ZBTElEQVRJT04gPSB7XG4gICAgTUlOX0NISUxEUkVOOiAyLFxuICAgIE1JTl9URVhUX0xFTkdUSDogMTAsXG4gICAgTUlOX1NJTUlMQVJfSVRFTVM6IDMsXG4gICAgTUFYX0NBUkRfREVQVEg6IDE1LFxuICAgIENMVVNURVJfU0NPUkVfQ0FQOiAxMCxcbiAgICBWSUVXUE9SVF9XSURUSF9USFJFU0hPTEQ6IDAuOVxufTtcbi8vIC0tLSBET00gRWxlbWVudHMgdG8gSWdub3JlIC0tLVxuZXhwb3J0IGNvbnN0IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSA9IG5ldyBTZXQoW1xuICAgIFwiU0NSSVBUXCIsIFwiU1RZTEVcIiwgXCJMSU5LXCIsIFwiTk9TQ1JJUFRcIiwgXCJNRVRBXCIsIFwiVElUTEVcIlxuXSk7XG5leHBvcnQgY29uc3QgU0lNUExFX0NPTlRFTlRfVEFHUyA9IG5ldyBTZXQoW1xuICAgIFwiUFwiLCBcIlNQQU5cIiwgXCJBXCIsIFwiTElcIiwgXCJIMVwiLCBcIkgyXCIsIFwiSDNcIiwgXCJINFwiLCBcIkg1XCIsIFwiSDZcIixcbiAgICBcIkVNXCIsIFwiU1RST05HXCIsIFwiSVwiLCBcIkJcIiwgXCJVXCIsIFwiU1VCXCIsIFwiU1VQXCIsIFwiQ09ERVwiLCBcIklNR1wiXG5dKTtcbi8vIC0tLSBTdG9yYWdlIEtleXMgLS0tXG5leHBvcnQgY29uc3QgU1RPUkFHRV9LRVlTID0ge1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiBcInRvcGF6X2V4dGVuc2lvbkVuYWJsZWRcIixcbiAgICBQUk9GSUxFUzogXCJ0b3Bhel9wcm9maWxlc1wiLFxuICAgIFZFUlNJT046IFwidG9wYXpfdmVyc2lvblwiLFxufTtcbi8vIC0tLSBEZWZhdWx0IFByb2ZpbGVzIC0tLVxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUFJPRklMRVMgPSBbXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJZb3VUdWJlIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJjbGlja2JhaXRcIiwgXCJzaG9ydHNcIiwgXCJ5b3V0dWJlIHNob3J0c1wiLCBcImRyYW1hXCIsIFwicHJhbmtzXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInlvdXR1YmUuY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJUd2l0dGVyIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJwb2xpdGljc1wiLCBcImRyYW1hXCIsIFwib3V0cmFnZVwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ0d2l0dGVyLmNvbVwiLCBcInguY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJMaW5rZWRJbiBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiaW5mbHVlbmNlclwiLCBcInRob3VnaHQgbGVhZGVyXCIsIFwiaHVtYmxlIGJyYWdcIiwgXCJzZWxmLXByb21vdGlvblwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJsaW5rZWRpbi5jb21cIl0sXG4gICAgfSxcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIlJlZGRpdCBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiZHJhbWFcIiwgXCJyYW50XCIsIFwidW5wb3B1bGFyIG9waW5pb25cIiwgXCJuc2Z3XCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInJlZGRpdC5jb21cIl0sXG4gICAgfSxcbl07XG4iLCIvLyBUaGUgbW9kdWxlIGNhY2hlXG52YXIgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fID0ge307XG5cbi8vIFRoZSByZXF1aXJlIGZ1bmN0aW9uXG5mdW5jdGlvbiBfX3dlYnBhY2tfcmVxdWlyZV9fKG1vZHVsZUlkKSB7XG5cdC8vIENoZWNrIGlmIG1vZHVsZSBpcyBpbiBjYWNoZVxuXHR2YXIgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdHZhciBtb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdID0ge1xuXHRcdC8vIG5vIG1vZHVsZS5pZCBuZWVkZWRcblx0XHQvLyBubyBtb2R1bGUubG9hZGVkIG5lZWRlZFxuXHRcdGV4cG9ydHM6IHt9XG5cdH07XG5cblx0Ly8gRXhlY3V0ZSB0aGUgbW9kdWxlIGZ1bmN0aW9uXG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIGdldHRlciBmdW5jdGlvbnMgZm9yIGhhcm1vbnkgZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5kID0gKGV4cG9ydHMsIGRlZmluaXRpb24pID0+IHtcblx0Zm9yKHZhciBrZXkgaW4gZGVmaW5pdGlvbikge1xuXHRcdGlmKF9fd2VicGFja19yZXF1aXJlX18ubyhkZWZpbml0aW9uLCBrZXkpICYmICFfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZXhwb3J0cywga2V5KSkge1xuXHRcdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIGtleSwgeyBlbnVtZXJhYmxlOiB0cnVlLCBnZXQ6IGRlZmluaXRpb25ba2V5XSB9KTtcblx0XHR9XG5cdH1cbn07IiwiX193ZWJwYWNrX3JlcXVpcmVfXy5vID0gKG9iaiwgcHJvcCkgPT4gKE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvYmosIHByb3ApKSIsIi8vIGRlZmluZSBfX2VzTW9kdWxlIG9uIGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uciA9IChleHBvcnRzKSA9PiB7XG5cdGlmKHR5cGVvZiBTeW1ib2wgIT09ICd1bmRlZmluZWQnICYmIFN5bWJvbC50b1N0cmluZ1RhZykge1xuXHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBTeW1ib2wudG9TdHJpbmdUYWcsIHsgdmFsdWU6ICdNb2R1bGUnIH0pO1xuXHR9XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsImltcG9ydCB7IEJhY2tncm91bmRDb250cm9sbGVyIH0gZnJvbSBcIi4vY29yZS9CYWNrZ3JvdW5kQ29udHJvbGxlclwiO1xuY29uc3QgY29udHJvbGxlciA9IG5ldyBCYWNrZ3JvdW5kQ29udHJvbGxlcigpO1xuY29udHJvbGxlci5pbml0aWFsaXplKCk7XG4iXSwibmFtZXMiOltdLCJzb3VyY2VSb290IjoiIn0=