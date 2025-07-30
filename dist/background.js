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
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.EXTENSION_TOGGLED, this.handleExtensionToggled.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.GET_SITE_SETTINGS, this.handleGetSiteSettings.bind(this));
        this.messageRouter.registerHandler(_shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.UPDATE_CUSTOM_LISTS, this.handleUpdateCustomLists.bind(this));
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
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Failed to update custom lists" };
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
            // THE TRANSFORMATION LOGIC:
            // This converts the complex API response shape into the simple, flat array
            // of strings that the content script is expecting.
            const elementIdsToHide = response.data.flatMap((gridInstruction) => {
                // Object.values returns an array of the values in the object.
                // Since each object has only one key (the grid ID), this gives us
                // an array containing a single element: the array of child IDs.
                // e.g., Object.values({"g3": ["id1", "id2"]}) -> [["id1", "id2"]]
                // We take the first element [0] to get the inner array.
                return Object.values(gridInstruction)[0] || [];
            });
            // Send the simple, flattened array to the content script.
            await this.tabManager.sendMessageToTab(tabId, {
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_5__.MESSAGE_TYPES.HIDE_GRID_CHILDREN,
                elementIds: elementIdsToHide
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
        this.tabManager.sendMessageToAllTabs({ type: messageType });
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
    }
    async loadState() {
        // TODO: Load from chrome.storage.local
        // For now, initialize with default profiles
        this.state.profiles = [..._shared_constants__WEBPACK_IMPORTED_MODULE_0__.DEFAULT_PROFILES];
    }
    async saveState() {
        // TODO: Save to chrome.storage.local
    }
    getState() {
        return this.state;
    }
    async setExtensionEnabled(enabled) {
        this.state.extensionEnabled = enabled;
        await this.saveState();
        this.eventBus.emit('EXTENSION_TOGGLED', { enabled });
    }
    async getRulesForSite(hostname) {
        return { whitelist: [], blacklist: [] };
    }
    async updateCustomListsForSite(hostname, customWhitelist, customBlacklist) { }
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
/* harmony export */   CONTENT_EVENTS: () => (/* binding */ CONTENT_EVENTS),
/* harmony export */   DEFAULT_PROFILES: () => (/* binding */ DEFAULT_PROFILES),
/* harmony export */   HARDCODED_TAGS_TO_IGNORE: () => (/* binding */ HARDCODED_TAGS_TO_IGNORE),
/* harmony export */   MESSAGE_TYPES: () => (/* binding */ MESSAGE_TYPES),
/* harmony export */   SIMPLE_CONTENT_TAGS: () => (/* binding */ SIMPLE_CONTENT_TAGS),
/* harmony export */   STORAGE_KEYS: () => (/* binding */ STORAGE_KEYS)
/* harmony export */ });
// --- Message Types ---
const MESSAGE_TYPES = {
    EXTENSION_TOGGLED: "EXTENSION_TOGGLED",
    ANALYZE_GRID_STRUCTURE: "ANALYZE_GRID_STRUCTURE",
    HIDE_GRID_CHILDREN: "HIDE_GRID_CHILDREN",
    // These message types reflect the "Simple Mode" abstraction
    GET_SITE_SETTINGS: "GET_SITE_SETTINGS",
    UPDATE_CUSTOM_LISTS: "UPDATE_CUSTOM_LISTS",
    DISABLE: "DISABLE",
    ENABLE: "ENABLE",
};
const CONTENT_EVENTS = {
    DOM_MUTATED: 'content:dom-mutated',
};
// --- Storage Keys ---
const STORAGE_KEYS = {
    EXTENSION_ENABLED: "topaz_extensionEnabled",
    PROFILES: "topaz_profiles", // We keep storing profiles
};
// --- Default Profiles ---
// This constant becomes the blueprint for the initial state.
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
    // ... other default profiles for twitter, linkedin, etc.
];
const HARDCODED_TAGS_TO_IGNORE = new Set([
    "SCRIPT", "STYLE", "LINK", "NOSCRIPT", "META", "TITLE"
]);
const SIMPLE_CONTENT_TAGS = new Set([
    "P", "SPAN", "A", "LI", "H1", "H2", "H3", "H4", "H5", "H6",
    "EM", "STRONG", "I", "B", "U", "SUB", "SUP", "CODE", "IMG"
]);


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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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O0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBOzs7Ozs7O1VDeENBO1VBQ0E7O1VBRUE7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7O1VBRUE7VUFDQTs7VUFFQTtVQUNBO1VBQ0E7Ozs7O1dDdEJBO1dBQ0E7V0FDQTtXQUNBO1dBQ0EseUNBQXlDLHdDQUF3QztXQUNqRjtXQUNBO1dBQ0EsRTs7Ozs7V0NQQSx3Rjs7Ozs7V0NBQTtXQUNBO1dBQ0E7V0FDQSx1REFBdUQsaUJBQWlCO1dBQ3hFO1dBQ0EsZ0RBQWdELGFBQWE7V0FDN0QsRTs7Ozs7Ozs7Ozs7O0FDTm1FO0FBQ25FLHVCQUF1Qiw0RUFBb0I7QUFDM0MiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9hcGkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvY29yZS9CYWNrZ3JvdW5kQ29udHJvbGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvYmFja2dyb3VuZC9jb3JlL0V2ZW50QnVzLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL21hbmFnZXJzL01lc3NhZ2VSb3V0ZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvbWFuYWdlcnMvU3RhdGVNYW5hZ2VyLnRzIiwid2VicGFjazovLy8uL3NyYy9iYWNrZ3JvdW5kL21hbmFnZXJzL1RhYk1hbmFnZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25maWcudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL2JhY2tncm91bmQvYmFja2dyb3VuZC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBDb25maWcgfSBmcm9tIFwiLi4vc2hhcmVkL2NvbmZpZ1wiOyAvLyBJTVBPUlQgVEhJU1xuZXhwb3J0IGNsYXNzIEFQSSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuVklTSVRPUl9JRF9LRVkgPSAndG9wYXpfdmlzaXRvcl9pZCc7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdlbmVyYXRlIGEgdW5pcXVlIHZpc2l0b3IgSURcbiAgICAgKi9cbiAgICBnZW5lcmF0ZVZpc2l0b3JJZCgpIHtcbiAgICAgICAgcmV0dXJuICgndmlzaXRvcl8nICsgTWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc3Vic3RyKDIsIDkpICsgJ18nICsgRGF0ZS5ub3coKS50b1N0cmluZygzNikpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgb3IgY3JlYXRlIHZpc2l0b3IgSUQgZnJvbSBzdG9yYWdlXG4gICAgICovXG4gICAgYXN5bmMgZ2V0VmlzaXRvcklkKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFt0aGlzLlZJU0lUT1JfSURfS0VZXSk7XG4gICAgICAgICAgICBpZiAocmVzdWx0W3RoaXMuVklTSVRPUl9JRF9LRVldKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlc3VsdFt0aGlzLlZJU0lUT1JfSURfS0VZXTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIEdlbmVyYXRlIG5ldyB2aXNpdG9yIElEIGlmIG5vbmUgZXhpc3RzXG4gICAgICAgICAgICBjb25zdCBuZXdWaXNpdG9ySWQgPSB0aGlzLmdlbmVyYXRlVmlzaXRvcklkKCk7XG4gICAgICAgICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoeyBbdGhpcy5WSVNJVE9SX0lEX0tFWV06IG5ld1Zpc2l0b3JJZCB9KTtcbiAgICAgICAgICAgIHJldHVybiBuZXdWaXNpdG9ySWQ7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBSZXR1cm4gYSB0ZW1wb3JhcnkgSUQgaWYgc3RvcmFnZSBmYWlsc1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZ2VuZXJhdGVWaXNpdG9ySWQoKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBmZXRjaERpc3RyYWN0aW5nQ2h1bmtzKGdyaWRTdHJ1Y3R1cmUsIGN1cnJlbnRVcmwsIHdoaXRlbGlzdCwgYmxhY2tsaXN0KSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB2aXNpdG9ySWQgPSBhd2FpdCB0aGlzLmdldFZpc2l0b3JJZCgpO1xuICAgICAgICAgICAgY29uc3QgcmVxdWVzdEJvZHkgPSB7XG4gICAgICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZSxcbiAgICAgICAgICAgICAgICBjdXJyZW50VXJsLFxuICAgICAgICAgICAgICAgIHdoaXRlbGlzdCxcbiAgICAgICAgICAgICAgICBibGFja2xpc3QsXG4gICAgICAgICAgICAgICAgdmlzaXRvcklkLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goYCR7Q29uZmlnLkFQSV9CQVNFX1VSTH0vZmV0Y2hfZGlzdHJhY3RpbmdfY2h1bmtzYCwge1xuICAgICAgICAgICAgICAgIG1ldGhvZDogXCJQT1NUXCIsXG4gICAgICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAgICAgICBcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIixcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHJlcXVlc3RCb2R5KSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKCFyZXNwb25zZS5vaykge1xuICAgICAgICAgICAgICAgIC8vIFRyeSB0byBnZXQgdGhlIGFjdHVhbCBlcnJvciBtZXNzYWdlIGZyb20gdGhlIHJlc3BvbnNlIGJvZHlcbiAgICAgICAgICAgICAgICBsZXQgZXJyb3JNZXNzYWdlID0gYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9OiAke3Jlc3BvbnNlLnN0YXR1c1RleHR9YDtcbiAgICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBlcnJvckRhdGEgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChlcnJvckRhdGE/LmRldGFpbCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZXJyb3JNZXNzYWdlID0gZXJyb3JEYXRhLmRldGFpbDtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBjYXRjaCAocGFyc2VFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICAvLyBLZWVwIHRoZSBkZWZhdWx0IGVycm9yIG1lc3NhZ2UgaWYgSlNPTiBwYXJzaW5nIGZhaWxzXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihlcnJvck1lc3NhZ2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IHRydWUsIGRhdGEgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogJ1Vua25vd24gQVBJIGVycm9yJztcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogZXJyb3JNZXNzYWdlIH07XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCJpbXBvcnQgeyBFdmVudEJ1cyB9IGZyb20gXCIuL0V2ZW50QnVzXCI7XG5pbXBvcnQgeyBTdGF0ZU1hbmFnZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvU3RhdGVNYW5hZ2VyXCI7XG5pbXBvcnQgeyBUYWJNYW5hZ2VyIH0gZnJvbSBcIi4uL21hbmFnZXJzL1RhYk1hbmFnZXJcIjtcbmltcG9ydCB7IE1lc3NhZ2VSb3V0ZXIgfSBmcm9tIFwiLi4vbWFuYWdlcnMvTWVzc2FnZVJvdXRlclwiO1xuaW1wb3J0IHsgQVBJIH0gZnJvbSBcIi4uL2FwaVwiO1xuaW1wb3J0IHsgTUVTU0FHRV9UWVBFUyB9IGZyb20gXCIuLi8uLi9zaGFyZWQvY29uc3RhbnRzXCI7XG5leHBvcnQgY2xhc3MgQmFja2dyb3VuZENvbnRyb2xsZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gbmV3IEV2ZW50QnVzKCk7XG4gICAgICAgIHRoaXMuYXBpID0gbmV3IEFQSSgpO1xuICAgICAgICB0aGlzLnN0YXRlTWFuYWdlciA9IG5ldyBTdGF0ZU1hbmFnZXIodGhpcy5ldmVudEJ1cyk7XG4gICAgICAgIHRoaXMudGFiTWFuYWdlciA9IG5ldyBUYWJNYW5hZ2VyKCk7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlciA9IG5ldyBNZXNzYWdlUm91dGVyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLnJlZ2lzdGVyTWVzc2FnZUhhbmRsZXJzKCk7XG4gICAgICAgIHRoaXMuc2V0dXBFdmVudExpc3RlbmVycygpO1xuICAgIH1cbiAgICBhc3luYyBpbml0aWFsaXplKCkge1xuICAgICAgICBhd2FpdCB0aGlzLnN0YXRlTWFuYWdlci5pbml0aWFsaXplKCk7XG4gICAgfVxuICAgIHNldHVwRXZlbnRMaXN0ZW5lcnMoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oJ0VYVEVOU0lPTl9UT0dHTEVEJywgdGhpcy5oYW5kbGVFeHRlbnNpb25TdGF0ZUNoYW5nZS5iaW5kKHRoaXMpKTtcbiAgICB9XG4gICAgcmVnaXN0ZXJNZXNzYWdlSGFuZGxlcnMoKSB7XG4gICAgICAgIHRoaXMubWVzc2FnZVJvdXRlci5yZWdpc3RlckhhbmRsZXIoTUVTU0FHRV9UWVBFUy5BTkFMWVpFX0dSSURfU1RSVUNUVVJFLCB0aGlzLmhhbmRsZUFuYWx5emVHcmlkU3RydWN0dXJlLmJpbmQodGhpcykpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VSb3V0ZXIucmVnaXN0ZXJIYW5kbGVyKE1FU1NBR0VfVFlQRVMuRVhURU5TSU9OX1RPR0dMRUQsIHRoaXMuaGFuZGxlRXh0ZW5zaW9uVG9nZ2xlZC5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLkdFVF9TSVRFX1NFVFRJTkdTLCB0aGlzLmhhbmRsZUdldFNpdGVTZXR0aW5ncy5iaW5kKHRoaXMpKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlUm91dGVyLnJlZ2lzdGVySGFuZGxlcihNRVNTQUdFX1RZUEVTLlVQREFURV9DVVNUT01fTElTVFMsIHRoaXMuaGFuZGxlVXBkYXRlQ3VzdG9tTGlzdHMuYmluZCh0aGlzKSk7XG4gICAgfVxuICAgIC8vIC0tLSBNZXNzYWdlIEhhbmRsZXJzIC0tLVxuICAgIGFzeW5jIGhhbmRsZUV4dGVuc2lvblRvZ2dsZWQobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgeyBlbmFibGVkIH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgaWYgKHR5cGVvZiBlbmFibGVkICE9PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiSW52YWxpZCBlbmFibGVkIHZhbHVlXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGF3YWl0IHRoaXMuc3RhdGVNYW5hZ2VyLnNldEV4dGVuc2lvbkVuYWJsZWQoZW5hYmxlZCk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHRvZ2dsZSBleHRlbnNpb25cIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUFuYWx5emVHcmlkU3RydWN0dXJlKG1lc3NhZ2UsIHNlbmRlcikge1xuICAgICAgICBjb25zdCB7IGdyaWRTdHJ1Y3R1cmUgfSA9IG1lc3NhZ2U7XG4gICAgICAgIGNvbnN0IHRhYklkID0gc2VuZGVyLnRhYj8uaWQ7XG4gICAgICAgIGNvbnN0IHVybCA9IHNlbmRlci50YWI/LnVybDtcbiAgICAgICAgaWYgKCFncmlkU3RydWN0dXJlIHx8ICF0YWJJZCB8fCAhdXJsKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiUmVxdWVzdCBmcm9tIGNvbnRlbnQgc2NyaXB0IGlzIG1pc3NpbmcgcmVxdWlyZWQgZGF0YS5cIiB9O1xuICAgICAgICB9XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmFuYWx5emVHcmlkU3RydWN0dXJlKGdyaWRTdHJ1Y3R1cmUsIHVybCwgdGFiSWQpO1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogdHJ1ZSwgZGF0YTogXCJBbmFseXNpcyBjb21wbGV0ZSBhbmQgaGlkZSBjb21tYW5kIHNlbnQuXCIgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnN0IGVycm9yTWVzc2FnZSA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogXCJBbiB1bmtub3duIGFuYWx5c2lzIGVycm9yIG9jY3VycmVkLlwiO1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignR3JpZCBhbmFseXNpcyBmYWlsZWQ6JywgZXJyb3JNZXNzYWdlKTtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogZXJyb3JNZXNzYWdlIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlR2V0U2l0ZVNldHRpbmdzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgaG9zdG5hbWUgfSA9IG1lc3NhZ2U7XG4gICAgICAgICAgICBpZiAoIWhvc3RuYW1lKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIk1pc3NpbmcgaG9zdG5hbWVcIiB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgcHJvZmlsZSA9IHRoaXMuZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpO1xuICAgICAgICAgICAgaWYgKCFwcm9maWxlKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgICAgICAgICAgICAgZGVmYXVsdFdoaXRlbGlzdDogW10sIGRlZmF1bHRCbGFja2xpc3Q6IFtdLFxuICAgICAgICAgICAgICAgICAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSwgY3VzdG9tQmxhY2tsaXN0OiBbXVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICAgICAgICBkYXRhOiB7XG4gICAgICAgICAgICAgICAgICAgIGRlZmF1bHRXaGl0ZWxpc3Q6IHByb2ZpbGUud2hpdGVsaXN0VGFncywgZGVmYXVsdEJsYWNrbGlzdDogcHJvZmlsZS5ibGFja2xpc3RUYWdzLFxuICAgICAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IHByb2ZpbGUuY3VzdG9tV2hpdGVsaXN0LCBjdXN0b21CbGFja2xpc3Q6IHByb2ZpbGUuY3VzdG9tQmxhY2tsaXN0XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogXCJGYWlsZWQgdG8gZ2V0IHNpdGUgc2V0dGluZ3NcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVVwZGF0ZUN1c3RvbUxpc3RzKG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHsgaG9zdG5hbWUsIGN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0IH0gPSBtZXNzYWdlO1xuICAgICAgICAgICAgaWYgKCFob3N0bmFtZSB8fCAhQXJyYXkuaXNBcnJheShjdXN0b21XaGl0ZWxpc3QpIHx8ICFBcnJheS5pc0FycmF5KGN1c3RvbUJsYWNrbGlzdCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiSW52YWxpZCBwYXJhbWV0ZXJzXCIgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgIGNvbnN0IHByb2ZpbGUgPSBzdGF0ZS5wcm9maWxlcy5maW5kKHAgPT4gcC5hbGxvd2VkV2Vic2l0ZXMuc29tZShzaXRlID0+IGhvc3RuYW1lLmluY2x1ZGVzKHNpdGUpKSk7XG4gICAgICAgICAgICBpZiAoIXByb2ZpbGUpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiTm8gcHJvZmlsZSBmb3VuZCBmb3Igc2l0ZVwiIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwcm9maWxlLmN1c3RvbVdoaXRlbGlzdCA9IGN1c3RvbVdoaXRlbGlzdDtcbiAgICAgICAgICAgIHByb2ZpbGUuY3VzdG9tQmxhY2tsaXN0ID0gY3VzdG9tQmxhY2tsaXN0O1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5zdGF0ZU1hbmFnZXIuc2F2ZVN0YXRlKCk7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiB0cnVlIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiRmFpbGVkIHRvIHVwZGF0ZSBjdXN0b20gbGlzdHNcIiB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGFuYWx5emVHcmlkU3RydWN0dXJlKGdyaWRTdHJ1Y3R1cmUsIHVybCwgdGFiSWQpIHtcbiAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBuZXcgVVJMKHVybCkuaG9zdG5hbWUucmVwbGFjZSgnd3d3LicsICcnKTtcbiAgICAgICAgY29uc3QgcHJvZmlsZSA9IHRoaXMuZ2V0QWN0aXZlUHJvZmlsZUZvclNpdGUoaG9zdG5hbWUpO1xuICAgICAgICBpZiAoIXByb2ZpbGUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IHdoaXRlbGlzdCA9IFsuLi5wcm9maWxlLndoaXRlbGlzdFRhZ3MsIC4uLnByb2ZpbGUuY3VzdG9tV2hpdGVsaXN0XTtcbiAgICAgICAgY29uc3QgYmxhY2tsaXN0ID0gWy4uLnByb2ZpbGUuYmxhY2tsaXN0VGFncywgLi4ucHJvZmlsZS5jdXN0b21CbGFja2xpc3RdO1xuICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuYXBpLmZldGNoRGlzdHJhY3RpbmdDaHVua3MoZ3JpZFN0cnVjdHVyZSwgdXJsLCB3aGl0ZWxpc3QsIGJsYWNrbGlzdCk7XG4gICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgIC8vIFRIRSBUUkFOU0ZPUk1BVElPTiBMT0dJQzpcbiAgICAgICAgICAgIC8vIFRoaXMgY29udmVydHMgdGhlIGNvbXBsZXggQVBJIHJlc3BvbnNlIHNoYXBlIGludG8gdGhlIHNpbXBsZSwgZmxhdCBhcnJheVxuICAgICAgICAgICAgLy8gb2Ygc3RyaW5ncyB0aGF0IHRoZSBjb250ZW50IHNjcmlwdCBpcyBleHBlY3RpbmcuXG4gICAgICAgICAgICBjb25zdCBlbGVtZW50SWRzVG9IaWRlID0gcmVzcG9uc2UuZGF0YS5mbGF0TWFwKChncmlkSW5zdHJ1Y3Rpb24pID0+IHtcbiAgICAgICAgICAgICAgICAvLyBPYmplY3QudmFsdWVzIHJldHVybnMgYW4gYXJyYXkgb2YgdGhlIHZhbHVlcyBpbiB0aGUgb2JqZWN0LlxuICAgICAgICAgICAgICAgIC8vIFNpbmNlIGVhY2ggb2JqZWN0IGhhcyBvbmx5IG9uZSBrZXkgKHRoZSBncmlkIElEKSwgdGhpcyBnaXZlcyB1c1xuICAgICAgICAgICAgICAgIC8vIGFuIGFycmF5IGNvbnRhaW5pbmcgYSBzaW5nbGUgZWxlbWVudDogdGhlIGFycmF5IG9mIGNoaWxkIElEcy5cbiAgICAgICAgICAgICAgICAvLyBlLmcuLCBPYmplY3QudmFsdWVzKHtcImczXCI6IFtcImlkMVwiLCBcImlkMlwiXX0pIC0+IFtbXCJpZDFcIiwgXCJpZDJcIl1dXG4gICAgICAgICAgICAgICAgLy8gV2UgdGFrZSB0aGUgZmlyc3QgZWxlbWVudCBbMF0gdG8gZ2V0IHRoZSBpbm5lciBhcnJheS5cbiAgICAgICAgICAgICAgICByZXR1cm4gT2JqZWN0LnZhbHVlcyhncmlkSW5zdHJ1Y3Rpb24pWzBdIHx8IFtdO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBTZW5kIHRoZSBzaW1wbGUsIGZsYXR0ZW5lZCBhcnJheSB0byB0aGUgY29udGVudCBzY3JpcHQuXG4gICAgICAgICAgICBhd2FpdCB0aGlzLnRhYk1hbmFnZXIuc2VuZE1lc3NhZ2VUb1RhYih0YWJJZCwge1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuSElERV9HUklEX0NISUxEUkVOLFxuICAgICAgICAgICAgICAgIGVsZW1lbnRJZHM6IGVsZW1lbnRJZHNUb0hpZGVcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKCFyZXNwb25zZS5zdWNjZXNzKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IocmVzcG9uc2UuZXJyb3IgfHwgXCJBUEkgYW5hbHlzaXMgZmFpbGVkXCIpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGdldEFjdGl2ZVByb2ZpbGVGb3JTaXRlKGhvc3RuYW1lKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgaWYgKCFzdGF0ZS5leHRlbnNpb25FbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIHJldHVybiBzdGF0ZS5wcm9maWxlcy5maW5kKHByb2ZpbGUgPT4gcHJvZmlsZS5pc0VuYWJsZWQgJiZcbiAgICAgICAgICAgIHByb2ZpbGUuYWxsb3dlZFdlYnNpdGVzLnNvbWUoc2l0ZSA9PiBob3N0bmFtZS5pbmNsdWRlcyhzaXRlKSkpIHx8IG51bGw7XG4gICAgfVxuICAgIGhhbmRsZUV4dGVuc2lvblN0YXRlQ2hhbmdlKGRhdGEpIHtcbiAgICAgICAgY29uc3QgbWVzc2FnZVR5cGUgPSBkYXRhLmVuYWJsZWQgPyBNRVNTQUdFX1RZUEVTLkVOQUJMRSA6IE1FU1NBR0VfVFlQRVMuRElTQUJMRTtcbiAgICAgICAgdGhpcy50YWJNYW5hZ2VyLnNlbmRNZXNzYWdlVG9BbGxUYWJzKHsgdHlwZTogbWVzc2FnZVR5cGUgfSk7XG4gICAgfVxufVxuIiwiZXhwb3J0IGNsYXNzIEV2ZW50QnVzIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5ldmVudHMgPSBuZXcgTWFwKCk7XG4gICAgfVxuICAgIG9uKGV2ZW50TmFtZSwgY2FsbGJhY2spIHtcbiAgICAgICAgaWYgKCF0aGlzLmV2ZW50cy5oYXMoZXZlbnROYW1lKSkge1xuICAgICAgICAgICAgdGhpcy5ldmVudHMuc2V0KGV2ZW50TmFtZSwgbmV3IFNldCgpKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjYWxsYmFja3MgPSB0aGlzLmV2ZW50cy5nZXQoZXZlbnROYW1lKTtcbiAgICAgICAgY2FsbGJhY2tzLmFkZChjYWxsYmFjayk7XG4gICAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgICAgICBjYWxsYmFja3MuZGVsZXRlKGNhbGxiYWNrKTtcbiAgICAgICAgICAgIGlmIChjYWxsYmFja3Muc2l6ZSA9PT0gMCkge1xuICAgICAgICAgICAgICAgIHRoaXMuZXZlbnRzLmRlbGV0ZShldmVudE5hbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuICAgIH1cbiAgICBlbWl0KGV2ZW50TmFtZSwgZGF0YSkge1xuICAgICAgICBjb25zdCBjYWxsYmFja3MgPSB0aGlzLmV2ZW50cy5nZXQoZXZlbnROYW1lKTtcbiAgICAgICAgaWYgKGNhbGxiYWNrcykge1xuICAgICAgICAgICAgY2FsbGJhY2tzLmZvckVhY2goY2FsbGJhY2sgPT4gY2FsbGJhY2soZGF0YSkpO1xuICAgICAgICB9XG4gICAgfVxufVxuIiwiZXhwb3J0IGNsYXNzIE1lc3NhZ2VSb3V0ZXIge1xuICAgIGNvbnN0cnVjdG9yKGV2ZW50QnVzKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMgPSBldmVudEJ1cztcbiAgICAgICAgdGhpcy5oYW5kbGVycyA9IG5ldyBNYXAoKTtcbiAgICAgICAgdGhpcy5zZXR1cE1lc3NhZ2VMaXN0ZW5lcigpO1xuICAgIH1cbiAgICByZWdpc3RlckhhbmRsZXIobWVzc2FnZVR5cGUsIGhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5zZXQobWVzc2FnZVR5cGUsIGhhbmRsZXIpO1xuICAgIH1cbiAgICBzZXR1cE1lc3NhZ2VMaXN0ZW5lcigpIHtcbiAgICAgICAgY2hyb21lLnJ1bnRpbWUub25NZXNzYWdlLmFkZExpc3RlbmVyKChtZXNzYWdlLCBzZW5kZXIsIHNlbmRSZXNwb25zZSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVNZXNzYWdlKG1lc3NhZ2UsIHNlbmRlciwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgIHJldHVybiB0cnVlOyAvLyBLZWVwIGNoYW5uZWwgb3BlbiBmb3IgYXN5bmMgcmVzcG9uc2VcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZU1lc3NhZ2UobWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZXIgPSB0aGlzLmhhbmRsZXJzLmdldChtZXNzYWdlLnR5cGUpO1xuICAgICAgICAgICAgaWYgKGhhbmRsZXIpIHtcbiAgICAgICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGhhbmRsZXIobWVzc2FnZSwgc2VuZGVyKTtcbiAgICAgICAgICAgICAgICBzZW5kUmVzcG9uc2UocmVzcG9uc2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIlVua25vd24gbWVzc2FnZSB0eXBlXCIgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UoeyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6IFwiTWVzc2FnZSBoYW5kbGluZyBmYWlsZWRcIiB9KTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImltcG9ydCB7IERFRkFVTFRfUFJPRklMRVMgfSBmcm9tIFwiLi4vLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuZXhwb3J0IGNsYXNzIFN0YXRlTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgIHByb2ZpbGVzOiBbXSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkU3RhdGUoKTtcbiAgICB9XG4gICAgYXN5bmMgbG9hZFN0YXRlKCkge1xuICAgICAgICAvLyBUT0RPOiBMb2FkIGZyb20gY2hyb21lLnN0b3JhZ2UubG9jYWxcbiAgICAgICAgLy8gRm9yIG5vdywgaW5pdGlhbGl6ZSB3aXRoIGRlZmF1bHQgcHJvZmlsZXNcbiAgICAgICAgdGhpcy5zdGF0ZS5wcm9maWxlcyA9IFsuLi5ERUZBVUxUX1BST0ZJTEVTXTtcbiAgICB9XG4gICAgYXN5bmMgc2F2ZVN0YXRlKCkge1xuICAgICAgICAvLyBUT0RPOiBTYXZlIHRvIGNocm9tZS5zdG9yYWdlLmxvY2FsXG4gICAgfVxuICAgIGdldFN0YXRlKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5zdGF0ZTtcbiAgICB9XG4gICAgYXN5bmMgc2V0RXh0ZW5zaW9uRW5hYmxlZChlbmFibGVkKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuZXh0ZW5zaW9uRW5hYmxlZCA9IGVuYWJsZWQ7XG4gICAgICAgIGF3YWl0IHRoaXMuc2F2ZVN0YXRlKCk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnRVhURU5TSU9OX1RPR0dMRUQnLCB7IGVuYWJsZWQgfSk7XG4gICAgfVxuICAgIGFzeW5jIGdldFJ1bGVzRm9yU2l0ZShob3N0bmFtZSkge1xuICAgICAgICByZXR1cm4geyB3aGl0ZWxpc3Q6IFtdLCBibGFja2xpc3Q6IFtdIH07XG4gICAgfVxuICAgIGFzeW5jIHVwZGF0ZUN1c3RvbUxpc3RzRm9yU2l0ZShob3N0bmFtZSwgY3VzdG9tV2hpdGVsaXN0LCBjdXN0b21CbGFja2xpc3QpIHsgfVxufVxuIiwiZXhwb3J0IGNsYXNzIFRhYk1hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLnNldHVwVGFiTGlzdGVuZXJzKCk7XG4gICAgfVxuICAgIHNldHVwVGFiTGlzdGVuZXJzKCkge1xuICAgICAgICBjaHJvbWUudGFicy5vbkNyZWF0ZWQuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVUYWJDcmVhdGVkLmJpbmQodGhpcykpO1xuICAgICAgICBjaHJvbWUudGFicy5vblVwZGF0ZWQuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVUYWJVcGRhdGVkLmJpbmQodGhpcykpO1xuICAgICAgICBjaHJvbWUudGFicy5vblJlbW92ZWQuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVUYWJSZW1vdmVkLmJpbmQodGhpcykpO1xuICAgIH1cbiAgICBoYW5kbGVUYWJDcmVhdGVkKHRhYikge1xuICAgICAgICAvLyBUYWIgY3JlYXRpb24gaGFuZGxlZCBieSBtYW5pZmVzdCBjb250ZW50IHNjcmlwdCBpbmplY3Rpb25cbiAgICB9XG4gICAgaGFuZGxlVGFiVXBkYXRlZCh0YWJJZCwgY2hhbmdlSW5mbywgdGFiKSB7XG4gICAgICAgIGlmIChjaGFuZ2VJbmZvLnVybCkge1xuICAgICAgICAgICAgLy8gVVJMIGNoYW5nZWQgLSBub3RpZnkgY29udGVudCBzY3JpcHQgdG8gcmVzZXRcbiAgICAgICAgICAgIHRoaXMuc2VuZE1lc3NhZ2VUb1RhYih0YWJJZCwgeyB0eXBlOiAnVVJMX0NIQU5HRUQnLCB1cmw6IGNoYW5nZUluZm8udXJsIH0pO1xuICAgICAgICB9XG4gICAgfVxuICAgIGhhbmRsZVRhYlJlbW92ZWQodGFiSWQpIHtcbiAgICAgICAgLy8gQ2xlYW51cCBhbnkgdGFiLXNwZWNpZmljIGRhdGEgaWYgbmVlZGVkXG4gICAgfVxuICAgIGFzeW5jIHNlbmRNZXNzYWdlVG9UYWIodGFiSWQsIG1lc3NhZ2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHJldHVybiBhd2FpdCBjaHJvbWUudGFicy5zZW5kTWVzc2FnZSh0YWJJZCwgbWVzc2FnZSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBUYWIgbWlnaHQgbm90IGhhdmUgY29udGVudCBzY3JpcHQgLSBpZ25vcmUgZ3JhY2VmdWxseVxuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgc2VuZE1lc3NhZ2VUb0FsbFRhYnMobWVzc2FnZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgdGFicyA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHt9KTtcbiAgICAgICAgICAgIGNvbnN0IHByb21pc2VzID0gdGFicy5tYXAodGFiID0+IHtcbiAgICAgICAgICAgICAgICBpZiAodGFiLmlkKSB7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLnNlbmRNZXNzYWdlVG9UYWIodGFiLmlkLCBtZXNzYWdlKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcmV0dXJuIFByb21pc2UucmVzb2x2ZShudWxsKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgYXdhaXQgUHJvbWlzZS5hbGxTZXR0bGVkKHByb21pc2VzKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBicm9hZGNhc3QgbWVzc2FnZSB0byB0YWJzOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsIi8vIHNyYy9zaGFyZWQvY29uZmlnLnRzXG4vLyAtLS0gQ29uZmlndXJhdGlvbiAtLS1cbi8vIFNldCB0aGlzIGJvb2xlYW4gdG8gYGZhbHNlYCBmb3IgZGV2ZWxvcG1lbnQgYnVpbGRzIHRvIHVzZSBkZXZlbG9wbWVudCBzZXR0aW5ncy5cbmNvbnN0IGlzUHJvZHVjdGlvbiA9IHByb2Nlc3MuZW52Lk5PREVfRU5WID09PSAncHJvZHVjdGlvbic7XG5jb25zdCBwcm9kQ29uZmlnID0ge1xuICAgIEFQSV9CQVNFX1VSTDogJ2h0dHBzOi8vbXkudG9wYXpibG9jay5jb20nLFxufTtcbmNvbnN0IGRldkNvbmZpZyA9IHtcbiAgICBBUElfQkFTRV9VUkw6ICdodHRwOi8vbG9jYWxob3N0OjgwMDAnLFxufTtcbmV4cG9ydCBjb25zdCBDb25maWcgPSBpc1Byb2R1Y3Rpb24gPyBwcm9kQ29uZmlnIDogZGV2Q29uZmlnO1xuIiwiLy8gLS0tIE1lc3NhZ2UgVHlwZXMgLS0tXG5leHBvcnQgY29uc3QgTUVTU0FHRV9UWVBFUyA9IHtcbiAgICBFWFRFTlNJT05fVE9HR0xFRDogXCJFWFRFTlNJT05fVE9HR0xFRFwiLFxuICAgIEFOQUxZWkVfR1JJRF9TVFJVQ1RVUkU6IFwiQU5BTFlaRV9HUklEX1NUUlVDVFVSRVwiLFxuICAgIEhJREVfR1JJRF9DSElMRFJFTjogXCJISURFX0dSSURfQ0hJTERSRU5cIixcbiAgICAvLyBUaGVzZSBtZXNzYWdlIHR5cGVzIHJlZmxlY3QgdGhlIFwiU2ltcGxlIE1vZGVcIiBhYnN0cmFjdGlvblxuICAgIEdFVF9TSVRFX1NFVFRJTkdTOiBcIkdFVF9TSVRFX1NFVFRJTkdTXCIsXG4gICAgVVBEQVRFX0NVU1RPTV9MSVNUUzogXCJVUERBVEVfQ1VTVE9NX0xJU1RTXCIsXG4gICAgRElTQUJMRTogXCJESVNBQkxFXCIsXG4gICAgRU5BQkxFOiBcIkVOQUJMRVwiLFxufTtcbmV4cG9ydCBjb25zdCBDT05URU5UX0VWRU5UUyA9IHtcbiAgICBET01fTVVUQVRFRDogJ2NvbnRlbnQ6ZG9tLW11dGF0ZWQnLFxufTtcbi8vIC0tLSBTdG9yYWdlIEtleXMgLS0tXG5leHBvcnQgY29uc3QgU1RPUkFHRV9LRVlTID0ge1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiBcInRvcGF6X2V4dGVuc2lvbkVuYWJsZWRcIixcbiAgICBQUk9GSUxFUzogXCJ0b3Bhel9wcm9maWxlc1wiLCAvLyBXZSBrZWVwIHN0b3JpbmcgcHJvZmlsZXNcbn07XG4vLyAtLS0gRGVmYXVsdCBQcm9maWxlcyAtLS1cbi8vIFRoaXMgY29uc3RhbnQgYmVjb21lcyB0aGUgYmx1ZXByaW50IGZvciB0aGUgaW5pdGlhbCBzdGF0ZS5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1BST0ZJTEVTID0gW1xuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiWW91VHViZSBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiY2xpY2tiYWl0XCIsIFwic2hvcnRzXCIsIFwieW91dHViZSBzaG9ydHNcIiwgXCJkcmFtYVwiLCBcInByYW5rc1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ5b3V0dWJlLmNvbVwiXSxcbiAgICB9LFxuICAgIC8vIC4uLiBvdGhlciBkZWZhdWx0IHByb2ZpbGVzIGZvciB0d2l0dGVyLCBsaW5rZWRpbiwgZXRjLlxuXTtcbmV4cG9ydCBjb25zdCBIQVJEQ09ERURfVEFHU19UT19JR05PUkUgPSBuZXcgU2V0KFtcbiAgICBcIlNDUklQVFwiLCBcIlNUWUxFXCIsIFwiTElOS1wiLCBcIk5PU0NSSVBUXCIsIFwiTUVUQVwiLCBcIlRJVExFXCJcbl0pO1xuZXhwb3J0IGNvbnN0IFNJTVBMRV9DT05URU5UX1RBR1MgPSBuZXcgU2V0KFtcbiAgICBcIlBcIiwgXCJTUEFOXCIsIFwiQVwiLCBcIkxJXCIsIFwiSDFcIiwgXCJIMlwiLCBcIkgzXCIsIFwiSDRcIiwgXCJINVwiLCBcIkg2XCIsXG4gICAgXCJFTVwiLCBcIlNUUk9OR1wiLCBcIklcIiwgXCJCXCIsIFwiVVwiLCBcIlNVQlwiLCBcIlNVUFwiLCBcIkNPREVcIiwgXCJJTUdcIlxuXSk7XG4iLCIvLyBUaGUgbW9kdWxlIGNhY2hlXG52YXIgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fID0ge307XG5cbi8vIFRoZSByZXF1aXJlIGZ1bmN0aW9uXG5mdW5jdGlvbiBfX3dlYnBhY2tfcmVxdWlyZV9fKG1vZHVsZUlkKSB7XG5cdC8vIENoZWNrIGlmIG1vZHVsZSBpcyBpbiBjYWNoZVxuXHR2YXIgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdHZhciBtb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdID0ge1xuXHRcdC8vIG5vIG1vZHVsZS5pZCBuZWVkZWRcblx0XHQvLyBubyBtb2R1bGUubG9hZGVkIG5lZWRlZFxuXHRcdGV4cG9ydHM6IHt9XG5cdH07XG5cblx0Ly8gRXhlY3V0ZSB0aGUgbW9kdWxlIGZ1bmN0aW9uXG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIGdldHRlciBmdW5jdGlvbnMgZm9yIGhhcm1vbnkgZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5kID0gKGV4cG9ydHMsIGRlZmluaXRpb24pID0+IHtcblx0Zm9yKHZhciBrZXkgaW4gZGVmaW5pdGlvbikge1xuXHRcdGlmKF9fd2VicGFja19yZXF1aXJlX18ubyhkZWZpbml0aW9uLCBrZXkpICYmICFfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZXhwb3J0cywga2V5KSkge1xuXHRcdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIGtleSwgeyBlbnVtZXJhYmxlOiB0cnVlLCBnZXQ6IGRlZmluaXRpb25ba2V5XSB9KTtcblx0XHR9XG5cdH1cbn07IiwiX193ZWJwYWNrX3JlcXVpcmVfXy5vID0gKG9iaiwgcHJvcCkgPT4gKE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvYmosIHByb3ApKSIsIi8vIGRlZmluZSBfX2VzTW9kdWxlIG9uIGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uciA9IChleHBvcnRzKSA9PiB7XG5cdGlmKHR5cGVvZiBTeW1ib2wgIT09ICd1bmRlZmluZWQnICYmIFN5bWJvbC50b1N0cmluZ1RhZykge1xuXHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBTeW1ib2wudG9TdHJpbmdUYWcsIHsgdmFsdWU6ICdNb2R1bGUnIH0pO1xuXHR9XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsImltcG9ydCB7IEJhY2tncm91bmRDb250cm9sbGVyIH0gZnJvbSBcIi4vY29yZS9CYWNrZ3JvdW5kQ29udHJvbGxlclwiO1xuY29uc3QgY29udHJvbGxlciA9IG5ldyBCYWNrZ3JvdW5kQ29udHJvbGxlcigpO1xuY29udHJvbGxlci5pbml0aWFsaXplKCk7XG4iXSwibmFtZXMiOltdLCJzb3VyY2VSb290IjoiIn0=