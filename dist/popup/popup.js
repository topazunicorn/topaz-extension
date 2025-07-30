/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/popup/background-api.ts":
/*!*************************************!*\
  !*** ./src/popup/background-api.ts ***!
  \*************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   BackgroundAPI: () => (/* binding */ BackgroundAPI)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../shared/constants */ "./src/shared/constants.ts");

// The API provided to the popup is simple and abstracts away the profile complexity.
class BackgroundAPI {
    constructor() { }
    async getSiteSettings(hostname) {
        try {
            const response = await chrome.runtime.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.GET_SITE_SETTINGS,
                hostname
            });
            if (response.success && response.data) {
                return response.data;
            }
            // Return empty settings if failed
            return {
                defaultWhitelist: [],
                defaultBlacklist: [],
                customWhitelist: [],
                customBlacklist: [],
            };
        }
        catch (error) {
            return {
                defaultWhitelist: [],
                defaultBlacklist: [],
                customWhitelist: [],
                customBlacklist: [],
            };
        }
    }
    async updateCustomLists(hostname, customWhitelist, customBlacklist) {
        try {
            const response = await chrome.runtime.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
                hostname,
                customWhitelist,
                customBlacklist
            });
            return response;
        }
        catch (error) {
            return { success: false, error: "Failed to communicate with background script" };
        }
    }
}


/***/ }),

/***/ "./src/popup/state.ts":
/*!****************************!*\
  !*** ./src/popup/state.ts ***!
  \****************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   State: () => (/* binding */ State)
/* harmony export */ });
class State {
    constructor() {
        this.state = {
            hostname: null,
            siteSettings: null,
            isLoading: true,
        };
    }
    updateHostname(hostname) {
        this.state.hostname = hostname;
    }
    updateSiteSettings(siteSettings) {
        this.state.siteSettings = siteSettings;
    }
    setLoading(isLoading) {
        this.state.isLoading = isLoading;
    }
    getState() {
        return this.state;
    }
}


/***/ }),

/***/ "./src/popup/ui.ts":
/*!*************************!*\
  !*** ./src/popup/ui.ts ***!
  \*************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   UI: () => (/* binding */ UI)
/* harmony export */ });
class UI {
    constructor() {
        this.toggleButton = document.getElementById('toggleButton');
        this.whitelistTextarea = document.getElementById('whitelist');
        this.blacklistTextarea = document.getElementById('blacklist');
        this.submitButton = document.getElementById('submitButton');
        this.setupEventListeners();
    }
    setupEventListeners() {
        this.toggleButton.addEventListener('click', () => {
            if (this.onToggleExtension) {
                this.onToggleExtension();
            }
        });
        this.submitButton.addEventListener('click', () => {
            if (this.onSubmitChanges) {
                const whitelist = this.getTextareaLines(this.whitelistTextarea);
                const blacklist = this.getTextareaLines(this.blacklistTextarea);
                this.onSubmitChanges(whitelist, blacklist);
            }
        });
    }
    getTextareaLines(textarea) {
        return textarea.value
            .split('\n')
            .map(line => line.trim())
            .filter(line => line.length > 0);
    }
    render(state) {
        if (state.isLoading) {
            this.submitButton.disabled = true;
            this.submitButton.textContent = 'Loading...';
            return;
        }
        this.submitButton.disabled = false;
        this.submitButton.textContent = 'Save Changes';
        if (state.siteSettings) {
            // Combine default and custom lists for display
            const allWhitelist = [
                ...state.siteSettings.defaultWhitelist,
                ...state.siteSettings.customWhitelist
            ];
            const allBlacklist = [
                ...state.siteSettings.defaultBlacklist,
                ...state.siteSettings.customBlacklist
            ];
            this.whitelistTextarea.value = allWhitelist.join('\n');
            this.blacklistTextarea.value = allBlacklist.join('\n');
        }
    }
    setExtensionEnabled(enabled) {
        this.toggleButton.textContent = enabled ? 'ON' : 'OFF';
        this.toggleButton.className = enabled ? 'toggle-btn' : 'toggle-btn off';
    }
}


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
/*!****************************!*\
  !*** ./src/popup/popup.ts ***!
  \****************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var _background_api__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./background-api */ "./src/popup/background-api.ts");
/* harmony import */ var _ui__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! ./ui */ "./src/popup/ui.ts");
/* harmony import */ var _state__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! ./state */ "./src/popup/state.ts");



class PopupController {
    constructor() {
        this.extensionEnabled = true;
        this.api = new _background_api__WEBPACK_IMPORTED_MODULE_0__.BackgroundAPI();
        this.ui = new _ui__WEBPACK_IMPORTED_MODULE_1__.UI();
        this.state = new _state__WEBPACK_IMPORTED_MODULE_2__.State();
        this.initialize();
    }
    async initialize() {
        await this.loadCurrentTab();
        await this.loadExtensionState();
        this.setupUIEventHandlers();
        await this.loadSiteSettings();
    }
    async loadCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab?.url) {
                const hostname = new URL(tab.url).hostname.replace('www.', '');
                this.state.updateHostname(hostname);
            }
        }
        catch (error) {
            console.error('Failed to get current tab:', error);
        }
    }
    setupUIEventHandlers() {
        this.ui.onToggleExtension = this.handleToggleExtension.bind(this);
        this.ui.onSubmitChanges = this.handleSubmitChanges.bind(this);
    }
    async loadSiteSettings() {
        const hostname = this.state.getState().hostname;
        if (!hostname)
            return;
        this.state.setLoading(true);
        this.ui.render(this.state.getState());
        try {
            const siteSettings = await this.api.getSiteSettings(hostname);
            this.state.updateSiteSettings(siteSettings);
        }
        catch (error) {
            console.error('Failed to load site settings:', error);
        }
        finally {
            this.state.setLoading(false);
            this.ui.render(this.state.getState());
        }
    }
    async loadExtensionState() {
        try {
            // For now, assume enabled. TODO: Get from background script
            this.extensionEnabled = true;
            this.ui.setExtensionEnabled(this.extensionEnabled);
        }
        catch (error) {
            console.error('Failed to load extension state:', error);
        }
    }
    async handleToggleExtension() {
        try {
            const newState = !this.extensionEnabled;
            const response = await chrome.runtime.sendMessage({
                type: 'EXTENSION_TOGGLED',
                enabled: newState
            });
            if (response.success) {
                this.extensionEnabled = newState;
                this.ui.setExtensionEnabled(this.extensionEnabled);
            }
        }
        catch (error) {
            console.error('Failed to toggle extension:', error);
        }
    }
    async handleSubmitChanges(whitelist, blacklist) {
        const hostname = this.state.getState().hostname;
        if (!hostname)
            return;
        const currentSettings = this.state.getState().siteSettings;
        if (!currentSettings)
            return;
        // Separate custom lists from default lists
        const customWhitelist = whitelist.filter(item => !currentSettings.defaultWhitelist.includes(item));
        const customBlacklist = blacklist.filter(item => !currentSettings.defaultBlacklist.includes(item));
        try {
            const response = await this.api.updateCustomLists(hostname, customWhitelist, customBlacklist);
            if (response.success) {
                // Reload settings to reflect changes
                await this.loadSiteSettings();
            }
            else {
                console.error('Failed to update custom lists:', response.error);
            }
        }
        catch (error) {
            console.error('Failed to submit changes:', error);
        }
    }
}
new PopupController();

})();

/******/ })()
;
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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Q0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly8vLi9zcmMvcG9wdXAvYmFja2dyb3VuZC1hcGkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3BvcHVwL3N0YXRlLnRzIiwid2VicGFjazovLy8uL3NyYy9wb3B1cC91aS50cyIsIndlYnBhY2s6Ly8vLi9zcmMvc2hhcmVkL2NvbnN0YW50cy50cyIsIndlYnBhY2s6Ly8vd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9kZWZpbmUgcHJvcGVydHkgZ2V0dGVycyIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL2hhc093blByb3BlcnR5IHNob3J0aGFuZCIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL21ha2UgbmFtZXNwYWNlIG9iamVjdCIsIndlYnBhY2s6Ly8vLi9zcmMvcG9wdXAvcG9wdXAudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgTUVTU0FHRV9UWVBFUyB9IGZyb20gXCIuLi9zaGFyZWQvY29uc3RhbnRzXCI7XG4vLyBUaGUgQVBJIHByb3ZpZGVkIHRvIHRoZSBwb3B1cCBpcyBzaW1wbGUgYW5kIGFic3RyYWN0cyBhd2F5IHRoZSBwcm9maWxlIGNvbXBsZXhpdHkuXG5leHBvcnQgY2xhc3MgQmFja2dyb3VuZEFQSSB7XG4gICAgY29uc3RydWN0b3IoKSB7IH1cbiAgICBhc3luYyBnZXRTaXRlU2V0dGluZ3MoaG9zdG5hbWUpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX1NJVEVfU0VUVElOR1MsXG4gICAgICAgICAgICAgICAgaG9zdG5hbWVcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MgJiYgcmVzcG9uc2UuZGF0YSkge1xuICAgICAgICAgICAgICAgIHJldHVybiByZXNwb25zZS5kYXRhO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gUmV0dXJuIGVtcHR5IHNldHRpbmdzIGlmIGZhaWxlZFxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBkZWZhdWx0QmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBkZWZhdWx0QmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIHVwZGF0ZUN1c3RvbUxpc3RzKGhvc3RuYW1lLCBjdXN0b21XaGl0ZWxpc3QsIGN1c3RvbUJsYWNrbGlzdCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBjaHJvbWUucnVudGltZS5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5VUERBVEVfQ1VTVE9NX0xJU1RTLFxuICAgICAgICAgICAgICAgIGhvc3RuYW1lLFxuICAgICAgICAgICAgICAgIGN1c3RvbVdoaXRlbGlzdCxcbiAgICAgICAgICAgICAgICBjdXN0b21CbGFja2xpc3RcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmV0dXJuIHJlc3BvbnNlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBcIkZhaWxlZCB0byBjb21tdW5pY2F0ZSB3aXRoIGJhY2tncm91bmQgc2NyaXB0XCIgfTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBTdGF0ZSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICAgICAgICBob3N0bmFtZTogbnVsbCxcbiAgICAgICAgICAgIHNpdGVTZXR0aW5nczogbnVsbCxcbiAgICAgICAgICAgIGlzTG9hZGluZzogdHJ1ZSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgdXBkYXRlSG9zdG5hbWUoaG9zdG5hbWUpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5ob3N0bmFtZSA9IGhvc3RuYW1lO1xuICAgIH1cbiAgICB1cGRhdGVTaXRlU2V0dGluZ3Moc2l0ZVNldHRpbmdzKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuc2l0ZVNldHRpbmdzID0gc2l0ZVNldHRpbmdzO1xuICAgIH1cbiAgICBzZXRMb2FkaW5nKGlzTG9hZGluZykge1xuICAgICAgICB0aGlzLnN0YXRlLmlzTG9hZGluZyA9IGlzTG9hZGluZztcbiAgICB9XG4gICAgZ2V0U3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnN0YXRlO1xuICAgIH1cbn1cbiIsImV4cG9ydCBjbGFzcyBVSSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvZ2dsZUJ1dHRvbicpO1xuICAgICAgICB0aGlzLndoaXRlbGlzdFRleHRhcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3doaXRlbGlzdCcpO1xuICAgICAgICB0aGlzLmJsYWNrbGlzdFRleHRhcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JsYWNrbGlzdCcpO1xuICAgICAgICB0aGlzLnN1Ym1pdEJ1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWJtaXRCdXR0b24nKTtcbiAgICAgICAgdGhpcy5zZXR1cEV2ZW50TGlzdGVuZXJzKCk7XG4gICAgfVxuICAgIHNldHVwRXZlbnRMaXN0ZW5lcnMoKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMub25Ub2dnbGVFeHRlbnNpb24pIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uVG9nZ2xlRXh0ZW5zaW9uKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnN1Ym1pdEJ1dHRvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uU3VibWl0Q2hhbmdlcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHdoaXRlbGlzdCA9IHRoaXMuZ2V0VGV4dGFyZWFMaW5lcyh0aGlzLndoaXRlbGlzdFRleHRhcmVhKTtcbiAgICAgICAgICAgICAgICBjb25zdCBibGFja2xpc3QgPSB0aGlzLmdldFRleHRhcmVhTGluZXModGhpcy5ibGFja2xpc3RUZXh0YXJlYSk7XG4gICAgICAgICAgICAgICAgdGhpcy5vblN1Ym1pdENoYW5nZXMod2hpdGVsaXN0LCBibGFja2xpc3QpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgZ2V0VGV4dGFyZWFMaW5lcyh0ZXh0YXJlYSkge1xuICAgICAgICByZXR1cm4gdGV4dGFyZWEudmFsdWVcbiAgICAgICAgICAgIC5zcGxpdCgnXFxuJylcbiAgICAgICAgICAgIC5tYXAobGluZSA9PiBsaW5lLnRyaW0oKSlcbiAgICAgICAgICAgIC5maWx0ZXIobGluZSA9PiBsaW5lLmxlbmd0aCA+IDApO1xuICAgIH1cbiAgICByZW5kZXIoc3RhdGUpIHtcbiAgICAgICAgaWYgKHN0YXRlLmlzTG9hZGluZykge1xuICAgICAgICAgICAgdGhpcy5zdWJtaXRCdXR0b24uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5zdWJtaXRCdXR0b24udGV4dENvbnRlbnQgPSAnTG9hZGluZy4uLic7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zdWJtaXRCdXR0b24uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zdWJtaXRCdXR0b24udGV4dENvbnRlbnQgPSAnU2F2ZSBDaGFuZ2VzJztcbiAgICAgICAgaWYgKHN0YXRlLnNpdGVTZXR0aW5ncykge1xuICAgICAgICAgICAgLy8gQ29tYmluZSBkZWZhdWx0IGFuZCBjdXN0b20gbGlzdHMgZm9yIGRpc3BsYXlcbiAgICAgICAgICAgIGNvbnN0IGFsbFdoaXRlbGlzdCA9IFtcbiAgICAgICAgICAgICAgICAuLi5zdGF0ZS5zaXRlU2V0dGluZ3MuZGVmYXVsdFdoaXRlbGlzdCxcbiAgICAgICAgICAgICAgICAuLi5zdGF0ZS5zaXRlU2V0dGluZ3MuY3VzdG9tV2hpdGVsaXN0XG4gICAgICAgICAgICBdO1xuICAgICAgICAgICAgY29uc3QgYWxsQmxhY2tsaXN0ID0gW1xuICAgICAgICAgICAgICAgIC4uLnN0YXRlLnNpdGVTZXR0aW5ncy5kZWZhdWx0QmxhY2tsaXN0LFxuICAgICAgICAgICAgICAgIC4uLnN0YXRlLnNpdGVTZXR0aW5ncy5jdXN0b21CbGFja2xpc3RcbiAgICAgICAgICAgIF07XG4gICAgICAgICAgICB0aGlzLndoaXRlbGlzdFRleHRhcmVhLnZhbHVlID0gYWxsV2hpdGVsaXN0LmpvaW4oJ1xcbicpO1xuICAgICAgICAgICAgdGhpcy5ibGFja2xpc3RUZXh0YXJlYS52YWx1ZSA9IGFsbEJsYWNrbGlzdC5qb2luKCdcXG4nKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzZXRFeHRlbnNpb25FbmFibGVkKGVuYWJsZWQpIHtcbiAgICAgICAgdGhpcy50b2dnbGVCdXR0b24udGV4dENvbnRlbnQgPSBlbmFibGVkID8gJ09OJyA6ICdPRkYnO1xuICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbi5jbGFzc05hbWUgPSBlbmFibGVkID8gJ3RvZ2dsZS1idG4nIDogJ3RvZ2dsZS1idG4gb2ZmJztcbiAgICB9XG59XG4iLCIvLyAtLS0gTWVzc2FnZSBUeXBlcyAtLS1cbmV4cG9ydCBjb25zdCBNRVNTQUdFX1RZUEVTID0ge1xuICAgIEVYVEVOU0lPTl9UT0dHTEVEOiBcIkVYVEVOU0lPTl9UT0dHTEVEXCIsXG4gICAgQU5BTFlaRV9HUklEX1NUUlVDVFVSRTogXCJBTkFMWVpFX0dSSURfU1RSVUNUVVJFXCIsXG4gICAgSElERV9HUklEX0NISUxEUkVOOiBcIkhJREVfR1JJRF9DSElMRFJFTlwiLFxuICAgIC8vIFRoZXNlIG1lc3NhZ2UgdHlwZXMgcmVmbGVjdCB0aGUgXCJTaW1wbGUgTW9kZVwiIGFic3RyYWN0aW9uXG4gICAgR0VUX1NJVEVfU0VUVElOR1M6IFwiR0VUX1NJVEVfU0VUVElOR1NcIixcbiAgICBVUERBVEVfQ1VTVE9NX0xJU1RTOiBcIlVQREFURV9DVVNUT01fTElTVFNcIixcbiAgICBESVNBQkxFOiBcIkRJU0FCTEVcIixcbiAgICBFTkFCTEU6IFwiRU5BQkxFXCIsXG59O1xuZXhwb3J0IGNvbnN0IENPTlRFTlRfRVZFTlRTID0ge1xuICAgIERPTV9NVVRBVEVEOiAnY29udGVudDpkb20tbXV0YXRlZCcsXG59O1xuLy8gLS0tIFN0b3JhZ2UgS2V5cyAtLS1cbmV4cG9ydCBjb25zdCBTVE9SQUdFX0tFWVMgPSB7XG4gICAgRVhURU5TSU9OX0VOQUJMRUQ6IFwidG9wYXpfZXh0ZW5zaW9uRW5hYmxlZFwiLFxuICAgIFBST0ZJTEVTOiBcInRvcGF6X3Byb2ZpbGVzXCIsIC8vIFdlIGtlZXAgc3RvcmluZyBwcm9maWxlc1xufTtcbi8vIC0tLSBEZWZhdWx0IFByb2ZpbGVzIC0tLVxuLy8gVGhpcyBjb25zdGFudCBiZWNvbWVzIHRoZSBibHVlcHJpbnQgZm9yIHRoZSBpbml0aWFsIHN0YXRlLlxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUFJPRklMRVMgPSBbXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJZb3VUdWJlIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJjbGlja2JhaXRcIiwgXCJzaG9ydHNcIiwgXCJ5b3V0dWJlIHNob3J0c1wiLCBcImRyYW1hXCIsIFwicHJhbmtzXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInlvdXR1YmUuY29tXCJdLFxuICAgIH0sXG4gICAgLy8gLi4uIG90aGVyIGRlZmF1bHQgcHJvZmlsZXMgZm9yIHR3aXR0ZXIsIGxpbmtlZGluLCBldGMuXG5dO1xuZXhwb3J0IGNvbnN0IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSA9IG5ldyBTZXQoW1xuICAgIFwiU0NSSVBUXCIsIFwiU1RZTEVcIiwgXCJMSU5LXCIsIFwiTk9TQ1JJUFRcIiwgXCJNRVRBXCIsIFwiVElUTEVcIlxuXSk7XG5leHBvcnQgY29uc3QgU0lNUExFX0NPTlRFTlRfVEFHUyA9IG5ldyBTZXQoW1xuICAgIFwiUFwiLCBcIlNQQU5cIiwgXCJBXCIsIFwiTElcIiwgXCJIMVwiLCBcIkgyXCIsIFwiSDNcIiwgXCJINFwiLCBcIkg1XCIsIFwiSDZcIixcbiAgICBcIkVNXCIsIFwiU1RST05HXCIsIFwiSVwiLCBcIkJcIiwgXCJVXCIsIFwiU1VCXCIsIFwiU1VQXCIsIFwiQ09ERVwiLCBcIklNR1wiXG5dKTtcbiIsIi8vIFRoZSBtb2R1bGUgY2FjaGVcbnZhciBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX18gPSB7fTtcblxuLy8gVGhlIHJlcXVpcmUgZnVuY3Rpb25cbmZ1bmN0aW9uIF9fd2VicGFja19yZXF1aXJlX18obW9kdWxlSWQpIHtcblx0Ly8gQ2hlY2sgaWYgbW9kdWxlIGlzIGluIGNhY2hlXG5cdHZhciBjYWNoZWRNb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdO1xuXHRpZiAoY2FjaGVkTW9kdWxlICE9PSB1bmRlZmluZWQpIHtcblx0XHRyZXR1cm4gY2FjaGVkTW9kdWxlLmV4cG9ydHM7XG5cdH1cblx0Ly8gQ3JlYXRlIGEgbmV3IG1vZHVsZSAoYW5kIHB1dCBpdCBpbnRvIHRoZSBjYWNoZSlcblx0dmFyIG1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF0gPSB7XG5cdFx0Ly8gbm8gbW9kdWxlLmlkIG5lZWRlZFxuXHRcdC8vIG5vIG1vZHVsZS5sb2FkZWQgbmVlZGVkXG5cdFx0ZXhwb3J0czoge31cblx0fTtcblxuXHQvLyBFeGVjdXRlIHRoZSBtb2R1bGUgZnVuY3Rpb25cblx0X193ZWJwYWNrX21vZHVsZXNfX1ttb2R1bGVJZF0obW9kdWxlLCBtb2R1bGUuZXhwb3J0cywgX193ZWJwYWNrX3JlcXVpcmVfXyk7XG5cblx0Ly8gUmV0dXJuIHRoZSBleHBvcnRzIG9mIHRoZSBtb2R1bGVcblx0cmV0dXJuIG1vZHVsZS5leHBvcnRzO1xufVxuXG4iLCIvLyBkZWZpbmUgZ2V0dGVyIGZ1bmN0aW9ucyBmb3IgaGFybW9ueSBleHBvcnRzXG5fX3dlYnBhY2tfcmVxdWlyZV9fLmQgPSAoZXhwb3J0cywgZGVmaW5pdGlvbikgPT4ge1xuXHRmb3IodmFyIGtleSBpbiBkZWZpbml0aW9uKSB7XG5cdFx0aWYoX193ZWJwYWNrX3JlcXVpcmVfXy5vKGRlZmluaXRpb24sIGtleSkgJiYgIV9fd2VicGFja19yZXF1aXJlX18ubyhleHBvcnRzLCBrZXkpKSB7XG5cdFx0XHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywga2V5LCB7IGVudW1lcmFibGU6IHRydWUsIGdldDogZGVmaW5pdGlvbltrZXldIH0pO1xuXHRcdH1cblx0fVxufTsiLCJfX3dlYnBhY2tfcmVxdWlyZV9fLm8gPSAob2JqLCBwcm9wKSA9PiAoT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKG9iaiwgcHJvcCkpIiwiLy8gZGVmaW5lIF9fZXNNb2R1bGUgb24gZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5yID0gKGV4cG9ydHMpID0+IHtcblx0aWYodHlwZW9mIFN5bWJvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgU3ltYm9sLnRvU3RyaW5nVGFnKSB7XG5cdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIFN5bWJvbC50b1N0cmluZ1RhZywgeyB2YWx1ZTogJ01vZHVsZScgfSk7XG5cdH1cblx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsICdfX2VzTW9kdWxlJywgeyB2YWx1ZTogdHJ1ZSB9KTtcbn07IiwiaW1wb3J0IHsgQmFja2dyb3VuZEFQSSB9IGZyb20gXCIuL2JhY2tncm91bmQtYXBpXCI7XG5pbXBvcnQgeyBVSSB9IGZyb20gXCIuL3VpXCI7XG5pbXBvcnQgeyBTdGF0ZSB9IGZyb20gXCIuL3N0YXRlXCI7XG5jbGFzcyBQb3B1cENvbnRyb2xsZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV4dGVuc2lvbkVuYWJsZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmFwaSA9IG5ldyBCYWNrZ3JvdW5kQVBJKCk7XG4gICAgICAgIHRoaXMudWkgPSBuZXcgVUkoKTtcbiAgICAgICAgdGhpcy5zdGF0ZSA9IG5ldyBTdGF0ZSgpO1xuICAgICAgICB0aGlzLmluaXRpYWxpemUoKTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5sb2FkQ3VycmVudFRhYigpO1xuICAgICAgICBhd2FpdCB0aGlzLmxvYWRFeHRlbnNpb25TdGF0ZSgpO1xuICAgICAgICB0aGlzLnNldHVwVUlFdmVudEhhbmRsZXJzKCk7XG4gICAgICAgIGF3YWl0IHRoaXMubG9hZFNpdGVTZXR0aW5ncygpO1xuICAgIH1cbiAgICBhc3luYyBsb2FkQ3VycmVudFRhYigpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IFt0YWJdID0gYXdhaXQgY2hyb21lLnRhYnMucXVlcnkoeyBhY3RpdmU6IHRydWUsIGN1cnJlbnRXaW5kb3c6IHRydWUgfSk7XG4gICAgICAgICAgICBpZiAodGFiPy51cmwpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBob3N0bmFtZSA9IG5ldyBVUkwodGFiLnVybCkuaG9zdG5hbWUucmVwbGFjZSgnd3d3LicsICcnKTtcbiAgICAgICAgICAgICAgICB0aGlzLnN0YXRlLnVwZGF0ZUhvc3RuYW1lKGhvc3RuYW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBnZXQgY3VycmVudCB0YWI6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNldHVwVUlFdmVudEhhbmRsZXJzKCkge1xuICAgICAgICB0aGlzLnVpLm9uVG9nZ2xlRXh0ZW5zaW9uID0gdGhpcy5oYW5kbGVUb2dnbGVFeHRlbnNpb24uYmluZCh0aGlzKTtcbiAgICAgICAgdGhpcy51aS5vblN1Ym1pdENoYW5nZXMgPSB0aGlzLmhhbmRsZVN1Ym1pdENoYW5nZXMuYmluZCh0aGlzKTtcbiAgICB9XG4gICAgYXN5bmMgbG9hZFNpdGVTZXR0aW5ncygpIHtcbiAgICAgICAgY29uc3QgaG9zdG5hbWUgPSB0aGlzLnN0YXRlLmdldFN0YXRlKCkuaG9zdG5hbWU7XG4gICAgICAgIGlmICghaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRoaXMuc3RhdGUuc2V0TG9hZGluZyh0cnVlKTtcbiAgICAgICAgdGhpcy51aS5yZW5kZXIodGhpcy5zdGF0ZS5nZXRTdGF0ZSgpKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHNpdGVTZXR0aW5ncyA9IGF3YWl0IHRoaXMuYXBpLmdldFNpdGVTZXR0aW5ncyhob3N0bmFtZSk7XG4gICAgICAgICAgICB0aGlzLnN0YXRlLnVwZGF0ZVNpdGVTZXR0aW5ncyhzaXRlU2V0dGluZ3MpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgc2l0ZSBzZXR0aW5nczonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICAgICAgZmluYWxseSB7XG4gICAgICAgICAgICB0aGlzLnN0YXRlLnNldExvYWRpbmcoZmFsc2UpO1xuICAgICAgICAgICAgdGhpcy51aS5yZW5kZXIodGhpcy5zdGF0ZS5nZXRTdGF0ZSgpKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBsb2FkRXh0ZW5zaW9uU3RhdGUoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICAvLyBGb3Igbm93LCBhc3N1bWUgZW5hYmxlZC4gVE9ETzogR2V0IGZyb20gYmFja2dyb3VuZCBzY3JpcHRcbiAgICAgICAgICAgIHRoaXMuZXh0ZW5zaW9uRW5hYmxlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLnVpLnNldEV4dGVuc2lvbkVuYWJsZWQodGhpcy5leHRlbnNpb25FbmFibGVkKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBsb2FkIGV4dGVuc2lvbiBzdGF0ZTonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlVG9nZ2xlRXh0ZW5zaW9uKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgbmV3U3RhdGUgPSAhdGhpcy5leHRlbnNpb25FbmFibGVkO1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBjaHJvbWUucnVudGltZS5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogJ0VYVEVOU0lPTl9UT0dHTEVEJyxcbiAgICAgICAgICAgICAgICBlbmFibGVkOiBuZXdTdGF0ZVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2Vzcykge1xuICAgICAgICAgICAgICAgIHRoaXMuZXh0ZW5zaW9uRW5hYmxlZCA9IG5ld1N0YXRlO1xuICAgICAgICAgICAgICAgIHRoaXMudWkuc2V0RXh0ZW5zaW9uRW5hYmxlZCh0aGlzLmV4dGVuc2lvbkVuYWJsZWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHRvZ2dsZSBleHRlbnNpb246JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVN1Ym1pdENoYW5nZXMod2hpdGVsaXN0LCBibGFja2xpc3QpIHtcbiAgICAgICAgY29uc3QgaG9zdG5hbWUgPSB0aGlzLnN0YXRlLmdldFN0YXRlKCkuaG9zdG5hbWU7XG4gICAgICAgIGlmICghaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IGN1cnJlbnRTZXR0aW5ncyA9IHRoaXMuc3RhdGUuZ2V0U3RhdGUoKS5zaXRlU2V0dGluZ3M7XG4gICAgICAgIGlmICghY3VycmVudFNldHRpbmdzKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAvLyBTZXBhcmF0ZSBjdXN0b20gbGlzdHMgZnJvbSBkZWZhdWx0IGxpc3RzXG4gICAgICAgIGNvbnN0IGN1c3RvbVdoaXRlbGlzdCA9IHdoaXRlbGlzdC5maWx0ZXIoaXRlbSA9PiAhY3VycmVudFNldHRpbmdzLmRlZmF1bHRXaGl0ZWxpc3QuaW5jbHVkZXMoaXRlbSkpO1xuICAgICAgICBjb25zdCBjdXN0b21CbGFja2xpc3QgPSBibGFja2xpc3QuZmlsdGVyKGl0ZW0gPT4gIWN1cnJlbnRTZXR0aW5ncy5kZWZhdWx0QmxhY2tsaXN0LmluY2x1ZGVzKGl0ZW0pKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkudXBkYXRlQ3VzdG9tTGlzdHMoaG9zdG5hbWUsIGN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgLy8gUmVsb2FkIHNldHRpbmdzIHRvIHJlZmxlY3QgY2hhbmdlc1xuICAgICAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZFNpdGVTZXR0aW5ncygpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHVwZGF0ZSBjdXN0b20gbGlzdHM6JywgcmVzcG9uc2UuZXJyb3IpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHN1Ym1pdCBjaGFuZ2VzOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbn1cbm5ldyBQb3B1cENvbnRyb2xsZXIoKTtcbiJdLCJuYW1lcyI6W10sInNvdXJjZVJvb3QiOiIifQ==