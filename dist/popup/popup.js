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
/* harmony export */   BackgroundAPI: () => (/* binding */ BackgroundAPI),
/* harmony export */   backgroundAPI: () => (/* binding */ backgroundAPI)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../shared/constants */ "./src/shared/constants.ts");

class BackgroundAPI {
    constructor() {
        this.TIMEOUT = 5000;
        this.MAX_RETRIES = 3;
    }
    /**
     * Send a message to the background script with retry logic
     */
    async sendMessage(messageData, timeout = this.TIMEOUT, maxRetries = this.MAX_RETRIES) {
        let lastError = null;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await new Promise((resolve, reject) => {
                    const timer = setTimeout(() => {
                        reject(new Error('Message timeout'));
                    }, timeout);
                    chrome.runtime.sendMessage(messageData, (response) => {
                        clearTimeout(timer);
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        }
                        else {
                            resolve(response);
                        }
                    });
                });
            }
            catch (error) {
                lastError = error;
                if (attempt < maxRetries) {
                    // Wait before retry with exponential backoff
                    await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 500));
                }
            }
        }
        throw lastError || new Error('Failed to send message');
    }
    /**
     * Get site settings for the specified hostname
     */
    async getSiteSettings(hostname) {
        try {
            const response = await this.sendMessage({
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
            console.error('Failed to get site settings:', error);
            return {
                defaultWhitelist: [],
                defaultBlacklist: [],
                customWhitelist: [],
                customBlacklist: [],
            };
        }
    }
    /**
     * Update custom lists for a specific hostname
     */
    async updateCustomLists(hostname, customWhitelist, customBlacklist) {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
                hostname,
                customWhitelist,
                customBlacklist
            });
            return response;
        }
        catch (error) {
            return {
                success: false,
                error: "Failed to communicate with background script"
            };
        }
    }
    /**
     * Toggle extension enabled/disabled state
     */
    async toggleExtension(enabled) {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.EXTENSION_TOGGLED,
                enabled
            });
            return response;
        }
        catch (error) {
            return {
                success: false,
                error: "Failed to toggle extension"
            };
        }
    }
    /**
     * Get current extension state
     */
    async getExtensionState() {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.GET_EXTENSION_STATE
            });
            if (response.success && response.data) {
                return { enabled: response.data.enabled || false };
            }
            return { enabled: true }; // Default to enabled
        }
        catch (error) {
            return { enabled: true };
        }
    }
    /**
     * Load user settings from background
     */
    async loadUserSettings() {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.GET_USER_SETTINGS
            });
            if (response.success && response.data) {
                const settings = response.data;
                return {
                    extensionEnabled: settings.extensionEnabled !== undefined ? settings.extensionEnabled : true,
                    customizationToggle: settings.customizationToggle !== undefined ? settings.customizationToggle : false,
                    showBlockCounter: settings.showBlockCounter !== undefined ? settings.showBlockCounter : true
                };
            }
            // Default settings
            return {
                extensionEnabled: true,
                customizationToggle: false,
                showBlockCounter: true
            };
        }
        catch (error) {
            console.error('Failed to load user settings:', error);
            return {
                extensionEnabled: true,
                customizationToggle: false,
                showBlockCounter: true
            };
        }
    }
    /**
     * Save user settings to background
     */
    async saveUserSettings(settings) {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.UPDATE_USER_SETTINGS,
                settings
            });
            return response;
        }
        catch (error) {
            return {
                success: false,
                error: "Failed to save settings"
            };
        }
    }
    /**
     * Get block statistics
     */
    async getBlockStats() {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.GET_BLOCK_STATS
            });
            if (response.success && response.data?.globalBlockStats) {
                return {
                    blockedToday: response.data.globalBlockStats.blockedToday || 0,
                    totalBlocked: response.data.globalBlockStats.totalBlocked || 0
                };
            }
            return { blockedToday: 0, totalBlocked: 0 };
        }
        catch (error) {
            console.error('Failed to get block stats:', error);
            return { blockedToday: 0, totalBlocked: 0 };
        }
    }
    /**
     * Check if toast notifications are enabled
     */
    async isToastEnabled() {
        try {
            const response = await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.GET_TOAST_ENABLED
            });
            if (response.success && response.data) {
                return response.data.showBlockCounter || true;
            }
            return true;
        }
        catch (error) {
            return true;
        }
    }
    /**
     * Notify background that popup is opened
     */
    async notifyPopupOpened() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            await this.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.POPUP_OPENED,
                tabId: tab?.id,
                url: tab?.url
            });
        }
        catch (error) {
            // Ignore errors for this non-critical operation
        }
    }
}
// Export singleton instance
const backgroundAPI = new BackgroundAPI();


/***/ }),

/***/ "./src/popup/state.ts":
/*!****************************!*\
  !*** ./src/popup/state.ts ***!
  \****************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   stateManager: () => (/* binding */ stateManager)
/* harmony export */ });
class StateManager {
    constructor() {
        this.state = {
            // Extension state
            isExtensionEnabled: true,
            // Current site settings
            hostname: null,
            siteSettings: null,
            // Simple mode state
            isCustomizationEnabled: false,
            showBlockCounter: true,
            activeTab: 'blacklist',
            // Stats
            blockedCount: 0,
            totalBlocked: 0,
            // UI state
            currentView: 'main',
            isLoading: false,
            error: null
        };
        this.listeners = new Set();
    }
    getState() {
        return this.state;
    }
    updateState(changes) {
        this.state = { ...this.state, ...changes };
        this.notifyListeners();
    }
    setNestedState(key, value) {
        this.state[key] = value;
        this.notifyListeners();
    }
    subscribe(listener) {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }
    notifyListeners() {
        this.listeners.forEach(listener => listener());
    }
    // Helper methods
    setLoading(isLoading) {
        this.updateState({ isLoading });
    }
    setError(error) {
        this.updateState({ error });
    }
    updateHostname(hostname) {
        this.updateState({ hostname });
    }
    updateSiteSettings(siteSettings) {
        this.updateState({ siteSettings });
    }
    setActiveTab(tab) {
        this.updateState({ activeTab: tab });
    }
    toggleCustomization(enabled) {
        this.updateState({ isCustomizationEnabled: enabled });
    }
    updateStats(blockedCount, totalBlocked) {
        this.updateState({ blockedCount, totalBlocked });
    }
}
// Export singleton instance
const stateManager = new StateManager();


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
/* harmony import */ var _state__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./state */ "./src/popup/state.ts");

class UI {
    constructor() {
        this.toggleButton = null;
        this.toggleStatus = null;
        this.settingsButton = null;
        this.simpleModeSection = null;
        this.simpleCustomizationToggle = null;
        this.simpleWhitelistTab = null;
        this.simpleBlacklistTab = null;
        this.simpleWhitelistContent = null;
        this.simpleBlacklistContent = null;
        this.simpleWhitelistChips = null;
        this.simpleBlacklistChips = null;
        this.simpleAddItemInput = null;
        this.simpleSendButton = null;
        this.simpleSaveButton = null;
        this.simpleResetButton = null;
        this.blockedCount = null;
        this.totalBlocked = null;
        // Settings page elements
        this.mainPage = null;
        this.settingsPage = null;
        this.settingsBackButton = null;
        this.settingsBlockCounterToggle = null;
        this.feedbackTextbox = null;
        this.feedbackSendButton = null;
        this.cacheElements();
        this.setupEventListeners();
        // Subscribe to state changes
        _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.subscribe(() => this.render());
    }
    cacheElements() {
        // Main page elements
        this.mainPage = document.getElementById('mainPage');
        this.toggleButton = document.getElementById('enableToggle');
        this.toggleStatus = document.getElementById('toggleStatus');
        this.settingsButton = document.getElementById('settingsButton');
        // Simple mode elements
        this.simpleModeSection = document.getElementById('simpleModeSection');
        this.simpleCustomizationToggle = document.getElementById('simpleCustomizationToggle');
        this.simpleWhitelistTab = document.getElementById('simpleWhitelistTab');
        this.simpleBlacklistTab = document.getElementById('simpleBlacklistTab');
        this.simpleWhitelistContent = document.getElementById('simpleWhitelistContent');
        this.simpleBlacklistContent = document.getElementById('simpleBlacklistContent');
        this.simpleWhitelistChips = document.getElementById('simpleWhitelistChips');
        this.simpleBlacklistChips = document.getElementById('simpleBlacklistChips');
        this.simpleAddItemInput = document.getElementById('simpleAddItemInput');
        this.simpleSendButton = document.getElementById('simpleSendButton');
        this.simpleSaveButton = document.getElementById('simpleSaveButton');
        this.simpleResetButton = document.getElementById('simpleResetButton');
        // Stats elements
        this.blockedCount = document.getElementById('blockedCount');
        this.totalBlocked = document.getElementById('totalBlocked');
        // Settings page elements
        this.settingsPage = document.getElementById('settingsPage');
        this.settingsBackButton = document.getElementById('settingsBackButton');
        this.settingsBlockCounterToggle = document.getElementById('settingsBlockCounterToggle');
        this.feedbackTextbox = document.getElementById('feedbackTextbox');
        this.feedbackSendButton = document.getElementById('feedbackSendButton');
    }
    setupEventListeners() {
        // Extension toggle
        this.toggleButton?.addEventListener('click', () => {
            if (this.onToggleExtension) {
                this.onToggleExtension();
            }
        });
        // Settings button
        this.settingsButton?.addEventListener('click', () => {
            if (this.onSettingsOpen) {
                this.onSettingsOpen();
            }
        });
        // Settings back button
        this.settingsBackButton?.addEventListener('click', () => {
            if (this.onSettingsBack) {
                this.onSettingsBack();
            }
        });
        // Customization toggle
        this.simpleCustomizationToggle?.addEventListener('change', (e) => {
            const enabled = e.target.checked;
            if (this.onCustomizationToggle) {
                this.onCustomizationToggle(enabled);
            }
        });
        // Tab switching
        this.simpleWhitelistTab?.addEventListener('click', () => {
            _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.setActiveTab('whitelist');
        });
        this.simpleBlacklistTab?.addEventListener('click', () => {
            _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.setActiveTab('blacklist');
        });
        // Add item
        this.simpleAddItemInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleAddItem();
            }
        });
        this.simpleSendButton?.addEventListener('click', () => {
            this.handleAddItem();
        });
        // Save button
        this.simpleSaveButton?.addEventListener('click', () => {
            if (this.onSubmitChanges) {
                const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
                const whitelist = state.siteSettings?.customWhitelist || [];
                const blacklist = state.siteSettings?.customBlacklist || [];
                this.onSubmitChanges(whitelist, blacklist);
            }
        });
        // Reset button
        this.simpleResetButton?.addEventListener('click', () => {
            if (this.onResetLists) {
                this.onResetLists();
            }
        });
        // Settings toggles
        this.settingsBlockCounterToggle?.addEventListener('change', (e) => {
            const enabled = e.target.checked;
            if (this.onBlockCounterToggle) {
                this.onBlockCounterToggle(enabled);
            }
        });
        // Feedback
        this.feedbackTextbox?.addEventListener('input', () => {
            this.updateFeedbackButton();
        });
        this.feedbackSendButton?.addEventListener('click', () => {
            const feedback = this.feedbackTextbox?.value.trim();
            if (feedback && this.onFeedbackSend) {
                this.onFeedbackSend(feedback);
            }
        });
    }
    handleAddItem() {
        const value = this.simpleAddItemInput?.value.trim();
        if (value && this.onAddItem) {
            const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
            this.onAddItem(value, state.activeTab);
            this.simpleAddItemInput.value = '';
        }
    }
    render() {
        const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
        // Update view visibility
        if (state.currentView === 'main') {
            this.showMainView();
        }
        else if (state.currentView === 'settings') {
            this.showSettingsView();
        }
        // Update extension toggle
        this.renderExtensionToggle();
        // Update stats
        this.renderStats();
        // Update simple mode
        this.renderSimpleMode();
    }
    showMainView() {
        if (this.mainPage)
            this.mainPage.classList.remove('hidden');
        if (this.settingsPage)
            this.settingsPage.classList.add('hidden');
        if (this.simpleModeSection)
            this.simpleModeSection.classList.remove('hidden');
    }
    showSettingsView() {
        if (this.mainPage)
            this.mainPage.classList.add('hidden');
        if (this.settingsPage)
            this.settingsPage.classList.remove('hidden');
        // Update settings toggles
        const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
        if (this.settingsBlockCounterToggle) {
            this.settingsBlockCounterToggle.checked = state.showBlockCounter;
        }
    }
    renderExtensionToggle() {
        const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
        if (this.toggleButton) {
            if (state.isExtensionEnabled) {
                this.toggleButton.classList.add('enabled');
                this.toggleButton.classList.remove('disabled');
            }
            else {
                this.toggleButton.classList.remove('enabled');
                this.toggleButton.classList.add('disabled');
            }
        }
        if (this.toggleStatus) {
            this.toggleStatus.textContent = state.isExtensionEnabled ? 'enabled' : 'disabled';
        }
    }
    renderStats() {
        const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
        if (this.blockedCount) {
            this.blockedCount.textContent = state.blockedCount.toString();
        }
        if (this.totalBlocked) {
            this.totalBlocked.textContent = state.totalBlocked.toString();
        }
    }
    renderSimpleMode() {
        const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
        // Update customization toggle
        if (this.simpleCustomizationToggle) {
            this.simpleCustomizationToggle.checked = state.isCustomizationEnabled;
        }
        // Update UI based on customization state
        this.updateCustomizationState(state.isCustomizationEnabled);
        // Update active tab
        this.updateActiveTab(state.activeTab);
        // Render chips
        if (state.siteSettings) {
            this.renderChips(state.siteSettings);
        }
    }
    updateCustomizationState(enabled) {
        const elements = [
            this.simpleWhitelistTab,
            this.simpleBlacklistTab,
            this.simpleAddItemInput,
            this.simpleSendButton,
            this.simpleSaveButton,
            this.simpleResetButton
        ];
        elements.forEach(element => {
            if (element) {
                element.style.opacity = enabled ? '1' : '0.4';
                element.style.pointerEvents = enabled ? 'auto' : 'none';
                if (element instanceof HTMLInputElement || element instanceof HTMLButtonElement) {
                    element.disabled = !enabled;
                }
            }
        });
        // Update chips container state
        const chipContainers = [this.simpleWhitelistChips, this.simpleBlacklistChips];
        chipContainers.forEach(container => {
            if (container) {
                container.style.opacity = enabled ? '1' : '0.4';
                container.style.pointerEvents = enabled ? 'auto' : 'none';
            }
        });
        // Update chips state
        const chips = document.querySelectorAll('.chip');
        chips.forEach(chip => {
            const chipElement = chip;
            if (enabled) {
                chipElement.classList.remove('disabled');
            }
            else {
                chipElement.classList.add('disabled');
            }
        });
    }
    updateActiveTab(tab) {
        // Update tab buttons
        if (this.simpleWhitelistTab && this.simpleBlacklistTab) {
            this.simpleWhitelistTab.classList.toggle('active', tab === 'whitelist');
            this.simpleBlacklistTab.classList.toggle('active', tab === 'blacklist');
        }
        // Update tab content
        if (this.simpleWhitelistContent && this.simpleBlacklistContent) {
            this.simpleWhitelistContent.classList.toggle('active', tab === 'whitelist');
            this.simpleBlacklistContent.classList.toggle('active', tab === 'blacklist');
        }
        // Update placeholder
        if (this.simpleAddItemInput) {
            const hostname = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState().hostname;
            const domainText = hostname ? ` for ${hostname}` : '';
            this.simpleAddItemInput.placeholder = tab === 'whitelist'
                ? `content to unblock${domainText}...`
                : `content to block${domainText}...`;
        }
    }
    renderChips(siteSettings) {
        if (this.simpleWhitelistChips) {
            this.renderChipList(this.simpleWhitelistChips, siteSettings.customWhitelist, 'whitelist');
        }
        if (this.simpleBlacklistChips) {
            this.renderChipList(this.simpleBlacklistChips, siteSettings.customBlacklist, 'blacklist');
        }
    }
    renderChipList(container, items, listType) {
        container.innerHTML = '';
        const state = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.getState();
        const enabled = state.isCustomizationEnabled;
        items.forEach(item => {
            const chip = document.createElement('div');
            chip.className = enabled ? 'chip' : 'chip disabled';
            chip.innerHTML = `<span class="chip-text">${this.escapeHtml(item)}</span>`;
            chip.addEventListener('click', () => {
                if (this.onRemoveItem && enabled) {
                    this.onRemoveItem(item, listType);
                }
            });
            container.appendChild(chip);
        });
    }
    updateFeedbackButton() {
        if (this.feedbackSendButton && this.feedbackTextbox) {
            const hasText = this.feedbackTextbox.value.trim().length > 0;
            this.feedbackSendButton.disabled = !hasText;
        }
    }
    setExtensionEnabled(enabled) {
        _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.updateState({ isExtensionEnabled: enabled });
    }
    showError(message) {
        _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.setError(message);
        // Notification removed - errors are handled silently
    }
    resetFeedbackForm() {
        if (this.feedbackTextbox) {
            this.feedbackTextbox.value = '';
            this.feedbackTextbox.disabled = false;
            this.feedbackTextbox.placeholder = 'Share your thoughts, suggestions, or report issues...';
        }
        if (this.feedbackSendButton) {
            this.feedbackSendButton.disabled = true;
        }
    }
    showFeedbackSuccess() {
        if (this.feedbackTextbox) {
            this.feedbackTextbox.value = '';
            this.feedbackTextbox.placeholder = 'Thanks for the feedback!';
            this.feedbackTextbox.disabled = true;
        }
    }
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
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
/*!****************************!*\
  !*** ./src/popup/popup.ts ***!
  \****************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var _background_api__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./background-api */ "./src/popup/background-api.ts");
/* harmony import */ var _ui__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! ./ui */ "./src/popup/ui.ts");
/* harmony import */ var _state__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! ./state */ "./src/popup/state.ts");



class PopupController {
    constructor() {
        this.api = _background_api__WEBPACK_IMPORTED_MODULE_0__.backgroundAPI;
        this.ui = new _ui__WEBPACK_IMPORTED_MODULE_1__.UI();
        this.initialize();
    }
    async initialize() {
        try {
            // Set version number
            this.setVersionNumber();
            // Setup event handlers
            this.setupUIEventHandlers();
            // Setup message listeners
            this.setupMessageListeners();
            // Load initial data
            await this.loadCurrentTab();
            // Load stats first to show them immediately
            await this.loadBlockStats();
            await this.loadInitialData();
            // Notify background that popup is opened
            await this.api.notifyPopupOpened();
            // Initial render
            this.ui.render();
        }
        catch (error) {
            console.error('Failed to initialize popup:', error);
            this.ui.showError('Failed to initialize extension');
        }
    }
    setVersionNumber() {
        try {
            const manifestData = chrome.runtime.getManifest();
            const versionElement = document.getElementById('versionNumber');
            if (versionElement && manifestData.version) {
                versionElement.textContent = `v${manifestData.version}`;
            }
        }
        catch (error) {
            console.error('Failed to set version number:', error);
        }
    }
    async loadCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab?.url) {
                const hostname = new URL(tab.url).hostname.replace('www.', '');
                _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateHostname(hostname);
            }
        }
        catch (error) {
            console.error('Failed to get current tab:', error);
        }
    }
    setupUIEventHandlers() {
        // Extension toggle
        this.ui.onToggleExtension = this.handleToggleExtension.bind(this);
        // Submit changes
        this.ui.onSubmitChanges = this.handleSubmitChanges.bind(this);
        // Add/remove items
        this.ui.onAddItem = this.handleAddItem.bind(this);
        this.ui.onRemoveItem = this.handleRemoveItem.bind(this);
        // Reset lists
        this.ui.onResetLists = this.handleResetLists.bind(this);
        // Customization toggle
        this.ui.onCustomizationToggle = this.handleCustomizationToggle.bind(this);
        // Settings
        this.ui.onSettingsOpen = this.handleSettingsOpen.bind(this);
        this.ui.onSettingsBack = this.handleSettingsBack.bind(this);
        this.ui.onBlockCounterToggle = this.handleBlockCounterToggle.bind(this);
        this.ui.onFeedbackSend = this.handleFeedbackSend.bind(this);
    }
    async loadInitialData() {
        _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.setLoading(true);
        try {
            // Load user settings
            const settings = await this.api.loadUserSettings();
            _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({
                isExtensionEnabled: settings.extensionEnabled,
                isCustomizationEnabled: settings.customizationToggle,
                showBlockCounter: settings.showBlockCounter
            });
            // Load site settings
            await this.loadSiteSettings();
            // Load block stats
            await this.loadBlockStats();
        }
        catch (error) {
            console.error('Failed to load initial data:', error);
            this.ui.showError('Failed to load settings');
        }
        finally {
            _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.setLoading(false);
        }
    }
    async loadSiteSettings() {
        const hostname = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState().hostname;
        if (!hostname)
            return;
        try {
            const siteSettings = await this.api.getSiteSettings(hostname);
            _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateSiteSettings(siteSettings);
        }
        catch (error) {
            console.error('Failed to load site settings:', error);
        }
    }
    async loadBlockStats() {
        try {
            const stats = await this.api.getBlockStats();
            _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateStats(stats.blockedToday, stats.totalBlocked);
        }
        catch (error) {
            console.error('Failed to load block stats:', error);
        }
    }
    async handleToggleExtension() {
        const state = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState();
        const newEnabled = !state.isExtensionEnabled;
        try {
            const response = await this.api.toggleExtension(newEnabled);
            if (response.success) {
                _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ isExtensionEnabled: newEnabled });
                // this.ui.showNotification(
                //   `Extension ${newEnabled ? 'enabled' : 'disabled'}`,
                //   'success'
                // );
            }
            else {
                throw new Error(response.error || 'Failed to toggle extension');
            }
        }
        catch (error) {
            this.ui.showError('Failed to toggle extension');
        }
    }
    async handleSubmitChanges(whitelist, blacklist) {
        const hostname = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState().hostname;
        if (!hostname)
            return;
        try {
            const response = await this.api.updateCustomLists(hostname, whitelist, blacklist);
            if (response.success) {
                await this.loadSiteSettings();
                // this.ui.showNotification('Changes saved successfully', 'success');
            }
            else {
                throw new Error(response.error || 'Failed to save changes');
            }
        }
        catch (error) {
            this.ui.showError('Failed to save changes');
        }
    }
    async handleAddItem(value, listType) {
        const state = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState();
        if (!state.siteSettings || !state.hostname)
            return;
        const { siteSettings } = state;
        const newWhitelist = [...siteSettings.customWhitelist];
        const newBlacklist = [...siteSettings.customBlacklist];
        if (listType === 'whitelist') {
            if (!newWhitelist.includes(value)) {
                newWhitelist.push(value);
                // Remove from blacklist if exists
                const blacklistIndex = newBlacklist.indexOf(value);
                if (blacklistIndex > -1) {
                    newBlacklist.splice(blacklistIndex, 1);
                }
            }
        }
        else {
            if (!newBlacklist.includes(value)) {
                newBlacklist.push(value);
                // Remove from whitelist if exists
                const whitelistIndex = newWhitelist.indexOf(value);
                if (whitelistIndex > -1) {
                    newWhitelist.splice(whitelistIndex, 1);
                }
            }
        }
        // Update state and save
        await this.handleSubmitChanges(newWhitelist, newBlacklist);
    }
    async handleRemoveItem(value, listType) {
        const state = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState();
        if (!state.siteSettings || !state.hostname)
            return;
        const { siteSettings } = state;
        const newWhitelist = siteSettings.customWhitelist.filter(item => item !== value);
        const newBlacklist = siteSettings.customBlacklist.filter(item => item !== value);
        // Update state and save
        await this.handleSubmitChanges(newWhitelist, newBlacklist);
    }
    async handleResetLists() {
        const confirmed = window.confirm('Are you sure you want to reset all custom whitelist and blacklist items? This action cannot be undone.');
        if (confirmed) {
            await this.handleSubmitChanges([], []);
            // this.ui.showNotification('Lists have been reset', 'success');
        }
    }
    async handleCustomizationToggle(enabled) {
        _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.toggleCustomization(enabled);
        try {
            const response = await this.api.saveUserSettings({ customizationToggle: enabled });
            if (!response.success) {
                throw new Error(response.error || 'Failed to save setting');
            }
        }
        catch (error) {
            // Revert on error
            _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.toggleCustomization(!enabled);
            this.ui.showError('Failed to save customization setting');
        }
    }
    handleSettingsOpen() {
        _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ currentView: 'settings' });
        this.ui.resetFeedbackForm();
        // Force UI render to ensure view change is applied
        this.ui.render();
    }
    async handleSettingsBack() {
        const state = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState();
        try {
            // Save settings
            const response = await this.api.saveUserSettings({
                showBlockCounter: state.showBlockCounter
            });
            if (response.success) {
                // this.ui.showNotification('Settings saved', 'success');
            }
        }
        catch (error) {
            console.error('Failed to save settings:', error);
        }
        // Return to main view
        _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ currentView: 'main' });
        // Force UI render to ensure view change is applied
        this.ui.render();
    }
    async handleBlockCounterToggle(enabled) {
        _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ showBlockCounter: enabled });
    }
    async handleFeedbackSend(feedback) {
        try {
            // Get visitor ID from storage
            const storageResult = await chrome.storage.local.get(['topaz_visitor_id']);
            const visitorId = storageResult.topaz_visitor_id || 'unknown';
            // Send feedback to Discord webhook
            const webhookUrl = 'https://discord.com/api/webhooks/1397948611500707921/LKipw-Nh-9sUTj_hYj9IQffO7RDAfGYHuZeQf1mLUg_8ji52DNHK0GH9H9s_pttEeIdM';
            const response = await fetch(webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    content: `\`${visitorId}\`\n\n${feedback}`
                })
            });
            if (!response.ok) {
                throw new Error(`Failed to send feedback: ${response.status}`);
            }
            this.ui.showFeedbackSuccess();
            // this.ui.showNotification('Thanks for your feedback!', 'success');
        }
        catch (error) {
            console.error('Failed to send feedback:', error);
            // Still show success to user
            this.ui.showFeedbackSuccess();
            // this.ui.showNotification('Thanks for your feedback!', 'success');
        }
    }
    setupMessageListeners() {
        // Currently no message listeners needed
        // Can be extended in the future if needed
    }
    async isCurrentSiteAllowed() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.url)
                return false;
            const url = new URL(tab.url);
            const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
            // List of allowed extension sites
            const allowedSites = ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'];
            return allowedSites.some(site => {
                return hostname === site || hostname.endsWith('.' + site);
            });
        }
        catch (error) {
            return false;
        }
    }
}
// Initialize popup when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new PopupController();
    });
}
else {
    new PopupController();
}

})();

/******/ })()
;
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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Iiwid2VicGFjazovLy8uL3NyYy9wb3B1cC9zdGF0ZS50cyIsIndlYnBhY2s6Ly8vLi9zcmMvcG9wdXAvdWkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL3BvcHVwL3BvcHVwLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IE1FU1NBR0VfVFlQRVMgfSBmcm9tIFwiLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuZXhwb3J0IGNsYXNzIEJhY2tncm91bmRBUEkge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLlRJTUVPVVQgPSA1MDAwO1xuICAgICAgICB0aGlzLk1BWF9SRVRSSUVTID0gMztcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2VuZCBhIG1lc3NhZ2UgdG8gdGhlIGJhY2tncm91bmQgc2NyaXB0IHdpdGggcmV0cnkgbG9naWNcbiAgICAgKi9cbiAgICBhc3luYyBzZW5kTWVzc2FnZShtZXNzYWdlRGF0YSwgdGltZW91dCA9IHRoaXMuVElNRU9VVCwgbWF4UmV0cmllcyA9IHRoaXMuTUFYX1JFVFJJRVMpIHtcbiAgICAgICAgbGV0IGxhc3RFcnJvciA9IG51bGw7XG4gICAgICAgIGZvciAobGV0IGF0dGVtcHQgPSAwOyBhdHRlbXB0IDw9IG1heFJldHJpZXM7IGF0dGVtcHQrKykge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICByZXR1cm4gYXdhaXQgbmV3IFByb21pc2UoKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVqZWN0KG5ldyBFcnJvcignTWVzc2FnZSB0aW1lb3V0JykpO1xuICAgICAgICAgICAgICAgICAgICB9LCB0aW1lb3V0KTtcbiAgICAgICAgICAgICAgICAgICAgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2UobWVzc2FnZURhdGEsIChyZXNwb25zZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjaHJvbWUucnVudGltZS5sYXN0RXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZWplY3QobmV3IEVycm9yKGNocm9tZS5ydW50aW1lLmxhc3RFcnJvci5tZXNzYWdlKSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXNvbHZlKHJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICBsYXN0RXJyb3IgPSBlcnJvcjtcbiAgICAgICAgICAgICAgICBpZiAoYXR0ZW1wdCA8IG1heFJldHJpZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gV2FpdCBiZWZvcmUgcmV0cnkgd2l0aCBleHBvbmVudGlhbCBiYWNrb2ZmXG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IG5ldyBQcm9taXNlKHJlc29sdmUgPT4gc2V0VGltZW91dChyZXNvbHZlLCBNYXRoLnBvdygyLCBhdHRlbXB0KSAqIDUwMCkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aHJvdyBsYXN0RXJyb3IgfHwgbmV3IEVycm9yKCdGYWlsZWQgdG8gc2VuZCBtZXNzYWdlJyk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBzaXRlIHNldHRpbmdzIGZvciB0aGUgc3BlY2lmaWVkIGhvc3RuYW1lXG4gICAgICovXG4gICAgYXN5bmMgZ2V0U2l0ZVNldHRpbmdzKGhvc3RuYW1lKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX1NJVEVfU0VUVElOR1MsXG4gICAgICAgICAgICAgICAgaG9zdG5hbWVcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MgJiYgcmVzcG9uc2UuZGF0YSkge1xuICAgICAgICAgICAgICAgIHJldHVybiByZXNwb25zZS5kYXRhO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gUmV0dXJuIGVtcHR5IHNldHRpbmdzIGlmIGZhaWxlZFxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBkZWZhdWx0QmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGdldCBzaXRlIHNldHRpbmdzOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGVmYXVsdFdoaXRlbGlzdDogW10sXG4gICAgICAgICAgICAgICAgZGVmYXVsdEJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBVcGRhdGUgY3VzdG9tIGxpc3RzIGZvciBhIHNwZWNpZmljIGhvc3RuYW1lXG4gICAgICovXG4gICAgYXN5bmMgdXBkYXRlQ3VzdG9tTGlzdHMoaG9zdG5hbWUsIGN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0KSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuVVBEQVRFX0NVU1RPTV9MSVNUUyxcbiAgICAgICAgICAgICAgICBob3N0bmFtZSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3QsXG4gICAgICAgICAgICAgICAgY3VzdG9tQmxhY2tsaXN0XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJldHVybiByZXNwb25zZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgICAgICAgICAgZXJyb3I6IFwiRmFpbGVkIHRvIGNvbW11bmljYXRlIHdpdGggYmFja2dyb3VuZCBzY3JpcHRcIlxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBUb2dnbGUgZXh0ZW5zaW9uIGVuYWJsZWQvZGlzYWJsZWQgc3RhdGVcbiAgICAgKi9cbiAgICBhc3luYyB0b2dnbGVFeHRlbnNpb24oZW5hYmxlZCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkVYVEVOU0lPTl9UT0dHTEVELFxuICAgICAgICAgICAgICAgIGVuYWJsZWRcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmV0dXJuIHJlc3BvbnNlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBlcnJvcjogXCJGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvblwiXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBjdXJyZW50IGV4dGVuc2lvbiBzdGF0ZVxuICAgICAqL1xuICAgIGFzeW5jIGdldEV4dGVuc2lvblN0YXRlKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9FWFRFTlNJT05fU1RBVEVcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MgJiYgcmVzcG9uc2UuZGF0YSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IGVuYWJsZWQ6IHJlc3BvbnNlLmRhdGEuZW5hYmxlZCB8fCBmYWxzZSB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHsgZW5hYmxlZDogdHJ1ZSB9OyAvLyBEZWZhdWx0IHRvIGVuYWJsZWRcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IGVuYWJsZWQ6IHRydWUgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBMb2FkIHVzZXIgc2V0dGluZ3MgZnJvbSBiYWNrZ3JvdW5kXG4gICAgICovXG4gICAgYXN5bmMgbG9hZFVzZXJTZXR0aW5ncygpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfVVNFUl9TRVRUSU5HU1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgc2V0dGluZ3MgPSByZXNwb25zZS5kYXRhO1xuICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgIGV4dGVuc2lvbkVuYWJsZWQ6IHNldHRpbmdzLmV4dGVuc2lvbkVuYWJsZWQgIT09IHVuZGVmaW5lZCA/IHNldHRpbmdzLmV4dGVuc2lvbkVuYWJsZWQgOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICBjdXN0b21pemF0aW9uVG9nZ2xlOiBzZXR0aW5ncy5jdXN0b21pemF0aW9uVG9nZ2xlICE9PSB1bmRlZmluZWQgPyBzZXR0aW5ncy5jdXN0b21pemF0aW9uVG9nZ2xlIDogZmFsc2UsXG4gICAgICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCA/IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgOiB0cnVlXG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIERlZmF1bHQgc2V0dGluZ3NcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICBjdXN0b21pemF0aW9uVG9nZ2xlOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBzaG93QmxvY2tDb3VudGVyOiB0cnVlXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgdXNlciBzZXR0aW5nczonLCBlcnJvcik7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGV4dGVuc2lvbkVuYWJsZWQ6IHRydWUsXG4gICAgICAgICAgICAgICAgY3VzdG9taXphdGlvblRvZ2dsZTogZmFsc2UsXG4gICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogdHJ1ZVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBTYXZlIHVzZXIgc2V0dGluZ3MgdG8gYmFja2dyb3VuZFxuICAgICAqL1xuICAgIGFzeW5jIHNhdmVVc2VyU2V0dGluZ3Moc2V0dGluZ3MpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5VUERBVEVfVVNFUl9TRVRUSU5HUyxcbiAgICAgICAgICAgICAgICBzZXR0aW5nc1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gcmVzcG9uc2U7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICAgICAgICAgIGVycm9yOiBcIkZhaWxlZCB0byBzYXZlIHNldHRpbmdzXCJcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IGJsb2NrIHN0YXRpc3RpY3NcbiAgICAgKi9cbiAgICBhc3luYyBnZXRCbG9ja1N0YXRzKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9CTE9DS19TVEFUU1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhPy5nbG9iYWxCbG9ja1N0YXRzKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICAgICAgYmxvY2tlZFRvZGF5OiByZXNwb25zZS5kYXRhLmdsb2JhbEJsb2NrU3RhdHMuYmxvY2tlZFRvZGF5IHx8IDAsXG4gICAgICAgICAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogcmVzcG9uc2UuZGF0YS5nbG9iYWxCbG9ja1N0YXRzLnRvdGFsQmxvY2tlZCB8fCAwXG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7IGJsb2NrZWRUb2RheTogMCwgdG90YWxCbG9ja2VkOiAwIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gZ2V0IGJsb2NrIHN0YXRzOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7IGJsb2NrZWRUb2RheTogMCwgdG90YWxCbG9ja2VkOiAwIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgdG9hc3Qgbm90aWZpY2F0aW9ucyBhcmUgZW5hYmxlZFxuICAgICAqL1xuICAgIGFzeW5jIGlzVG9hc3RFbmFibGVkKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9UT0FTVF9FTkFCTEVEXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzcG9uc2UuZGF0YS5zaG93QmxvY2tDb3VudGVyIHx8IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIE5vdGlmeSBiYWNrZ3JvdW5kIHRoYXQgcG9wdXAgaXMgb3BlbmVkXG4gICAgICovXG4gICAgYXN5bmMgbm90aWZ5UG9wdXBPcGVuZWQoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBbdGFiXSA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHsgYWN0aXZlOiB0cnVlLCBjdXJyZW50V2luZG93OiB0cnVlIH0pO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5QT1BVUF9PUEVORUQsXG4gICAgICAgICAgICAgICAgdGFiSWQ6IHRhYj8uaWQsXG4gICAgICAgICAgICAgICAgdXJsOiB0YWI/LnVybFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBJZ25vcmUgZXJyb3JzIGZvciB0aGlzIG5vbi1jcml0aWNhbCBvcGVyYXRpb25cbiAgICAgICAgfVxuICAgIH1cbn1cbi8vIEV4cG9ydCBzaW5nbGV0b24gaW5zdGFuY2VcbmV4cG9ydCBjb25zdCBiYWNrZ3JvdW5kQVBJID0gbmV3IEJhY2tncm91bmRBUEkoKTtcbiIsImNsYXNzIFN0YXRlTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICAgICAgICAvLyBFeHRlbnNpb24gc3RhdGVcbiAgICAgICAgICAgIGlzRXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgIC8vIEN1cnJlbnQgc2l0ZSBzZXR0aW5nc1xuICAgICAgICAgICAgaG9zdG5hbWU6IG51bGwsXG4gICAgICAgICAgICBzaXRlU2V0dGluZ3M6IG51bGwsXG4gICAgICAgICAgICAvLyBTaW1wbGUgbW9kZSBzdGF0ZVxuICAgICAgICAgICAgaXNDdXN0b21pemF0aW9uRW5hYmxlZDogZmFsc2UsXG4gICAgICAgICAgICBzaG93QmxvY2tDb3VudGVyOiB0cnVlLFxuICAgICAgICAgICAgYWN0aXZlVGFiOiAnYmxhY2tsaXN0JyxcbiAgICAgICAgICAgIC8vIFN0YXRzXG4gICAgICAgICAgICBibG9ja2VkQ291bnQ6IDAsXG4gICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDAsXG4gICAgICAgICAgICAvLyBVSSBzdGF0ZVxuICAgICAgICAgICAgY3VycmVudFZpZXc6ICdtYWluJyxcbiAgICAgICAgICAgIGlzTG9hZGluZzogZmFsc2UsXG4gICAgICAgICAgICBlcnJvcjogbnVsbFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmxpc3RlbmVycyA9IG5ldyBTZXQoKTtcbiAgICB9XG4gICAgZ2V0U3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnN0YXRlO1xuICAgIH1cbiAgICB1cGRhdGVTdGF0ZShjaGFuZ2VzKSB7XG4gICAgICAgIHRoaXMuc3RhdGUgPSB7IC4uLnRoaXMuc3RhdGUsIC4uLmNoYW5nZXMgfTtcbiAgICAgICAgdGhpcy5ub3RpZnlMaXN0ZW5lcnMoKTtcbiAgICB9XG4gICAgc2V0TmVzdGVkU3RhdGUoa2V5LCB2YWx1ZSkge1xuICAgICAgICB0aGlzLnN0YXRlW2tleV0gPSB2YWx1ZTtcbiAgICAgICAgdGhpcy5ub3RpZnlMaXN0ZW5lcnMoKTtcbiAgICB9XG4gICAgc3Vic2NyaWJlKGxpc3RlbmVyKSB7XG4gICAgICAgIHRoaXMubGlzdGVuZXJzLmFkZChsaXN0ZW5lcik7XG4gICAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmxpc3RlbmVycy5kZWxldGUobGlzdGVuZXIpO1xuICAgICAgICB9O1xuICAgIH1cbiAgICBub3RpZnlMaXN0ZW5lcnMoKSB7XG4gICAgICAgIHRoaXMubGlzdGVuZXJzLmZvckVhY2gobGlzdGVuZXIgPT4gbGlzdGVuZXIoKSk7XG4gICAgfVxuICAgIC8vIEhlbHBlciBtZXRob2RzXG4gICAgc2V0TG9hZGluZyhpc0xvYWRpbmcpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IGlzTG9hZGluZyB9KTtcbiAgICB9XG4gICAgc2V0RXJyb3IoZXJyb3IpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IGVycm9yIH0pO1xuICAgIH1cbiAgICB1cGRhdGVIb3N0bmFtZShob3N0bmFtZSkge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgaG9zdG5hbWUgfSk7XG4gICAgfVxuICAgIHVwZGF0ZVNpdGVTZXR0aW5ncyhzaXRlU2V0dGluZ3MpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IHNpdGVTZXR0aW5ncyB9KTtcbiAgICB9XG4gICAgc2V0QWN0aXZlVGFiKHRhYikge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgYWN0aXZlVGFiOiB0YWIgfSk7XG4gICAgfVxuICAgIHRvZ2dsZUN1c3RvbWl6YXRpb24oZW5hYmxlZCkge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgaXNDdXN0b21pemF0aW9uRW5hYmxlZDogZW5hYmxlZCB9KTtcbiAgICB9XG4gICAgdXBkYXRlU3RhdHMoYmxvY2tlZENvdW50LCB0b3RhbEJsb2NrZWQpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IGJsb2NrZWRDb3VudCwgdG90YWxCbG9ja2VkIH0pO1xuICAgIH1cbn1cbi8vIEV4cG9ydCBzaW5nbGV0b24gaW5zdGFuY2VcbmV4cG9ydCBjb25zdCBzdGF0ZU1hbmFnZXIgPSBuZXcgU3RhdGVNYW5hZ2VyKCk7XG4iLCJpbXBvcnQgeyBzdGF0ZU1hbmFnZXIgfSBmcm9tIFwiLi9zdGF0ZVwiO1xuZXhwb3J0IGNsYXNzIFVJIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy50b2dnbGVCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLnRvZ2dsZVN0YXR1cyA9IG51bGw7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZU1vZGVTZWN0aW9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0Q29udGVudCA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q29udGVudCA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdENoaXBzID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZVNlbmRCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZVNhdmVCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZVJlc2V0QnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5ibG9ja2VkQ291bnQgPSBudWxsO1xuICAgICAgICB0aGlzLnRvdGFsQmxvY2tlZCA9IG51bGw7XG4gICAgICAgIC8vIFNldHRpbmdzIHBhZ2UgZWxlbWVudHNcbiAgICAgICAgdGhpcy5tYWluUGFnZSA9IG51bGw7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NQYWdlID0gbnVsbDtcbiAgICAgICAgdGhpcy5zZXR0aW5nc0JhY2tCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLnNldHRpbmdzQmxvY2tDb3VudGVyVG9nZ2xlID0gbnVsbDtcbiAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3ggPSBudWxsO1xuICAgICAgICB0aGlzLmZlZWRiYWNrU2VuZEJ1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuY2FjaGVFbGVtZW50cygpO1xuICAgICAgICB0aGlzLnNldHVwRXZlbnRMaXN0ZW5lcnMoKTtcbiAgICAgICAgLy8gU3Vic2NyaWJlIHRvIHN0YXRlIGNoYW5nZXNcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnN1YnNjcmliZSgoKSA9PiB0aGlzLnJlbmRlcigpKTtcbiAgICB9XG4gICAgY2FjaGVFbGVtZW50cygpIHtcbiAgICAgICAgLy8gTWFpbiBwYWdlIGVsZW1lbnRzXG4gICAgICAgIHRoaXMubWFpblBhZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFpblBhZ2UnKTtcbiAgICAgICAgdGhpcy50b2dnbGVCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5hYmxlVG9nZ2xlJyk7XG4gICAgICAgIHRoaXMudG9nZ2xlU3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvZ2dsZVN0YXR1cycpO1xuICAgICAgICB0aGlzLnNldHRpbmdzQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NldHRpbmdzQnV0dG9uJyk7XG4gICAgICAgIC8vIFNpbXBsZSBtb2RlIGVsZW1lbnRzXG4gICAgICAgIHRoaXMuc2ltcGxlTW9kZVNlY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlTW9kZVNlY3Rpb24nKTtcbiAgICAgICAgdGhpcy5zaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGUnKTtcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlV2hpdGVsaXN0VGFiJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0VGFiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZUJsYWNrbGlzdFRhYicpO1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdENvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlV2hpdGVsaXN0Q29udGVudCcpO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdENvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlQmxhY2tsaXN0Q29udGVudCcpO1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdENoaXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZVdoaXRlbGlzdENoaXBzJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlQmxhY2tsaXN0Q2hpcHMnKTtcbiAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlQWRkSXRlbUlucHV0Jyk7XG4gICAgICAgIHRoaXMuc2ltcGxlU2VuZEJ1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVTZW5kQnV0dG9uJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlU2F2ZUJ1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVTYXZlQnV0dG9uJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlUmVzZXRCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlUmVzZXRCdXR0b24nKTtcbiAgICAgICAgLy8gU3RhdHMgZWxlbWVudHNcbiAgICAgICAgdGhpcy5ibG9ja2VkQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmxvY2tlZENvdW50Jyk7XG4gICAgICAgIHRoaXMudG90YWxCbG9ja2VkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvdGFsQmxvY2tlZCcpO1xuICAgICAgICAvLyBTZXR0aW5ncyBwYWdlIGVsZW1lbnRzXG4gICAgICAgIHRoaXMuc2V0dGluZ3NQYWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NldHRpbmdzUGFnZScpO1xuICAgICAgICB0aGlzLnNldHRpbmdzQmFja0J1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZXR0aW5nc0JhY2tCdXR0b24nKTtcbiAgICAgICAgdGhpcy5zZXR0aW5nc0Jsb2NrQ291bnRlclRvZ2dsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZXR0aW5nc0Jsb2NrQ291bnRlclRvZ2dsZScpO1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFja1RleHRib3gnKTtcbiAgICAgICAgdGhpcy5mZWVkYmFja1NlbmRCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2tTZW5kQnV0dG9uJyk7XG4gICAgfVxuICAgIHNldHVwRXZlbnRMaXN0ZW5lcnMoKSB7XG4gICAgICAgIC8vIEV4dGVuc2lvbiB0b2dnbGVcbiAgICAgICAgdGhpcy50b2dnbGVCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMub25Ub2dnbGVFeHRlbnNpb24pIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uVG9nZ2xlRXh0ZW5zaW9uKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBTZXR0aW5ncyBidXR0b25cbiAgICAgICAgdGhpcy5zZXR0aW5nc0J1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5vblNldHRpbmdzT3Blbikge1xuICAgICAgICAgICAgICAgIHRoaXMub25TZXR0aW5nc09wZW4oKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFNldHRpbmdzIGJhY2sgYnV0dG9uXG4gICAgICAgIHRoaXMuc2V0dGluZ3NCYWNrQnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uU2V0dGluZ3NCYWNrKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vblNldHRpbmdzQmFjaygpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gQ3VzdG9taXphdGlvbiB0b2dnbGVcbiAgICAgICAgdGhpcy5zaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlPy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoZSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgZW5hYmxlZCA9IGUudGFyZ2V0LmNoZWNrZWQ7XG4gICAgICAgICAgICBpZiAodGhpcy5vbkN1c3RvbWl6YXRpb25Ub2dnbGUpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uQ3VzdG9taXphdGlvblRvZ2dsZShlbmFibGVkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFRhYiBzd2l0Y2hpbmdcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWI/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnNldEFjdGl2ZVRhYignd2hpdGVsaXN0Jyk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBzdGF0ZU1hbmFnZXIuc2V0QWN0aXZlVGFiKCdibGFja2xpc3QnKTtcbiAgICAgICAgfSk7XG4gICAgICAgIC8vIEFkZCBpdGVtXG4gICAgICAgIHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0Py5hZGRFdmVudExpc3RlbmVyKCdrZXlwcmVzcycsIChlKSA9PiB7XG4gICAgICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmhhbmRsZUFkZEl0ZW0oKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuc2ltcGxlU2VuZEJ1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZUFkZEl0ZW0oKTtcbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFNhdmUgYnV0dG9uXG4gICAgICAgIHRoaXMuc2ltcGxlU2F2ZUJ1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5vblN1Ym1pdENoYW5nZXMpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHdoaXRlbGlzdCA9IHN0YXRlLnNpdGVTZXR0aW5ncz8uY3VzdG9tV2hpdGVsaXN0IHx8IFtdO1xuICAgICAgICAgICAgICAgIGNvbnN0IGJsYWNrbGlzdCA9IHN0YXRlLnNpdGVTZXR0aW5ncz8uY3VzdG9tQmxhY2tsaXN0IHx8IFtdO1xuICAgICAgICAgICAgICAgIHRoaXMub25TdWJtaXRDaGFuZ2VzKHdoaXRlbGlzdCwgYmxhY2tsaXN0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFJlc2V0IGJ1dHRvblxuICAgICAgICB0aGlzLnNpbXBsZVJlc2V0QnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uUmVzZXRMaXN0cykge1xuICAgICAgICAgICAgICAgIHRoaXMub25SZXNldExpc3RzKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBTZXR0aW5ncyB0b2dnbGVzXG4gICAgICAgIHRoaXMuc2V0dGluZ3NCbG9ja0NvdW50ZXJUb2dnbGU/LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIChlKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBlbmFibGVkID0gZS50YXJnZXQuY2hlY2tlZDtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uQmxvY2tDb3VudGVyVG9nZ2xlKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vbkJsb2NrQ291bnRlclRvZ2dsZShlbmFibGVkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIEZlZWRiYWNrXG4gICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94Py5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMudXBkYXRlRmVlZGJhY2tCdXR0b24oKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGZlZWRiYWNrID0gdGhpcy5mZWVkYmFja1RleHRib3g/LnZhbHVlLnRyaW0oKTtcbiAgICAgICAgICAgIGlmIChmZWVkYmFjayAmJiB0aGlzLm9uRmVlZGJhY2tTZW5kKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vbkZlZWRiYWNrU2VuZChmZWVkYmFjayk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBoYW5kbGVBZGRJdGVtKCkge1xuICAgICAgICBjb25zdCB2YWx1ZSA9IHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0Py52YWx1ZS50cmltKCk7XG4gICAgICAgIGlmICh2YWx1ZSAmJiB0aGlzLm9uQWRkSXRlbSkge1xuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgIHRoaXMub25BZGRJdGVtKHZhbHVlLCBzdGF0ZS5hY3RpdmVUYWIpO1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQudmFsdWUgPSAnJztcbiAgICAgICAgfVxuICAgIH1cbiAgICByZW5kZXIoKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIC8vIFVwZGF0ZSB2aWV3IHZpc2liaWxpdHlcbiAgICAgICAgaWYgKHN0YXRlLmN1cnJlbnRWaWV3ID09PSAnbWFpbicpIHtcbiAgICAgICAgICAgIHRoaXMuc2hvd01haW5WaWV3KCk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoc3RhdGUuY3VycmVudFZpZXcgPT09ICdzZXR0aW5ncycpIHtcbiAgICAgICAgICAgIHRoaXMuc2hvd1NldHRpbmdzVmlldygpO1xuICAgICAgICB9XG4gICAgICAgIC8vIFVwZGF0ZSBleHRlbnNpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMucmVuZGVyRXh0ZW5zaW9uVG9nZ2xlKCk7XG4gICAgICAgIC8vIFVwZGF0ZSBzdGF0c1xuICAgICAgICB0aGlzLnJlbmRlclN0YXRzKCk7XG4gICAgICAgIC8vIFVwZGF0ZSBzaW1wbGUgbW9kZVxuICAgICAgICB0aGlzLnJlbmRlclNpbXBsZU1vZGUoKTtcbiAgICB9XG4gICAgc2hvd01haW5WaWV3KCkge1xuICAgICAgICBpZiAodGhpcy5tYWluUGFnZSlcbiAgICAgICAgICAgIHRoaXMubWFpblBhZ2UuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIGlmICh0aGlzLnNldHRpbmdzUGFnZSlcbiAgICAgICAgICAgIHRoaXMuc2V0dGluZ3NQYWdlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICBpZiAodGhpcy5zaW1wbGVNb2RlU2VjdGlvbilcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlTW9kZVNlY3Rpb24uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuICAgIHNob3dTZXR0aW5nc1ZpZXcoKSB7XG4gICAgICAgIGlmICh0aGlzLm1haW5QYWdlKVxuICAgICAgICAgICAgdGhpcy5tYWluUGFnZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgaWYgKHRoaXMuc2V0dGluZ3NQYWdlKVxuICAgICAgICAgICAgdGhpcy5zZXR0aW5nc1BhZ2UuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIC8vIFVwZGF0ZSBzZXR0aW5ncyB0b2dnbGVzXG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIGlmICh0aGlzLnNldHRpbmdzQmxvY2tDb3VudGVyVG9nZ2xlKSB7XG4gICAgICAgICAgICB0aGlzLnNldHRpbmdzQmxvY2tDb3VudGVyVG9nZ2xlLmNoZWNrZWQgPSBzdGF0ZS5zaG93QmxvY2tDb3VudGVyO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJlbmRlckV4dGVuc2lvblRvZ2dsZSgpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgaWYgKHRoaXMudG9nZ2xlQnV0dG9uKSB7XG4gICAgICAgICAgICBpZiAoc3RhdGUuaXNFeHRlbnNpb25FbmFibGVkKSB7XG4gICAgICAgICAgICAgICAgdGhpcy50b2dnbGVCdXR0b24uY2xhc3NMaXN0LmFkZCgnZW5hYmxlZCcpO1xuICAgICAgICAgICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uLmNsYXNzTGlzdC5yZW1vdmUoJ2Rpc2FibGVkJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbi5jbGFzc0xpc3QucmVtb3ZlKCdlbmFibGVkJyk7XG4gICAgICAgICAgICAgICAgdGhpcy50b2dnbGVCdXR0b24uY2xhc3NMaXN0LmFkZCgnZGlzYWJsZWQnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy50b2dnbGVTdGF0dXMpIHtcbiAgICAgICAgICAgIHRoaXMudG9nZ2xlU3RhdHVzLnRleHRDb250ZW50ID0gc3RhdGUuaXNFeHRlbnNpb25FbmFibGVkID8gJ2VuYWJsZWQnIDogJ2Rpc2FibGVkJztcbiAgICAgICAgfVxuICAgIH1cbiAgICByZW5kZXJTdGF0cygpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgaWYgKHRoaXMuYmxvY2tlZENvdW50KSB7XG4gICAgICAgICAgICB0aGlzLmJsb2NrZWRDb3VudC50ZXh0Q29udGVudCA9IHN0YXRlLmJsb2NrZWRDb3VudC50b1N0cmluZygpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnRvdGFsQmxvY2tlZCkge1xuICAgICAgICAgICAgdGhpcy50b3RhbEJsb2NrZWQudGV4dENvbnRlbnQgPSBzdGF0ZS50b3RhbEJsb2NrZWQudG9TdHJpbmcoKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZW5kZXJTaW1wbGVNb2RlKCkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICAvLyBVcGRhdGUgY3VzdG9taXphdGlvbiB0b2dnbGVcbiAgICAgICAgaWYgKHRoaXMuc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZSkge1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlLmNoZWNrZWQgPSBzdGF0ZS5pc0N1c3RvbWl6YXRpb25FbmFibGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFVwZGF0ZSBVSSBiYXNlZCBvbiBjdXN0b21pemF0aW9uIHN0YXRlXG4gICAgICAgIHRoaXMudXBkYXRlQ3VzdG9taXphdGlvblN0YXRlKHN0YXRlLmlzQ3VzdG9taXphdGlvbkVuYWJsZWQpO1xuICAgICAgICAvLyBVcGRhdGUgYWN0aXZlIHRhYlxuICAgICAgICB0aGlzLnVwZGF0ZUFjdGl2ZVRhYihzdGF0ZS5hY3RpdmVUYWIpO1xuICAgICAgICAvLyBSZW5kZXIgY2hpcHNcbiAgICAgICAgaWYgKHN0YXRlLnNpdGVTZXR0aW5ncykge1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJDaGlwcyhzdGF0ZS5zaXRlU2V0dGluZ3MpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHVwZGF0ZUN1c3RvbWl6YXRpb25TdGF0ZShlbmFibGVkKSB7XG4gICAgICAgIGNvbnN0IGVsZW1lbnRzID0gW1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIsXG4gICAgICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYixcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0LFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVTZW5kQnV0dG9uLFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVTYXZlQnV0dG9uLFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVSZXNldEJ1dHRvblxuICAgICAgICBdO1xuICAgICAgICBlbGVtZW50cy5mb3JFYWNoKGVsZW1lbnQgPT4ge1xuICAgICAgICAgICAgaWYgKGVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLm9wYWNpdHkgPSBlbmFibGVkID8gJzEnIDogJzAuNCc7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5wb2ludGVyRXZlbnRzID0gZW5hYmxlZCA/ICdhdXRvJyA6ICdub25lJztcbiAgICAgICAgICAgICAgICBpZiAoZWxlbWVudCBpbnN0YW5jZW9mIEhUTUxJbnB1dEVsZW1lbnQgfHwgZWxlbWVudCBpbnN0YW5jZW9mIEhUTUxCdXR0b25FbGVtZW50KSB7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuZGlzYWJsZWQgPSAhZW5hYmxlZDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBVcGRhdGUgY2hpcHMgY29udGFpbmVyIHN0YXRlXG4gICAgICAgIGNvbnN0IGNoaXBDb250YWluZXJzID0gW3RoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMsIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q2hpcHNdO1xuICAgICAgICBjaGlwQ29udGFpbmVycy5mb3JFYWNoKGNvbnRhaW5lciA9PiB7XG4gICAgICAgICAgICBpZiAoY29udGFpbmVyKSB7XG4gICAgICAgICAgICAgICAgY29udGFpbmVyLnN0eWxlLm9wYWNpdHkgPSBlbmFibGVkID8gJzEnIDogJzAuNCc7XG4gICAgICAgICAgICAgICAgY29udGFpbmVyLnN0eWxlLnBvaW50ZXJFdmVudHMgPSBlbmFibGVkID8gJ2F1dG8nIDogJ25vbmUnO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gVXBkYXRlIGNoaXBzIHN0YXRlXG4gICAgICAgIGNvbnN0IGNoaXBzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLmNoaXAnKTtcbiAgICAgICAgY2hpcHMuZm9yRWFjaChjaGlwID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNoaXBFbGVtZW50ID0gY2hpcDtcbiAgICAgICAgICAgIGlmIChlbmFibGVkKSB7XG4gICAgICAgICAgICAgICAgY2hpcEVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZSgnZGlzYWJsZWQnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIGNoaXBFbGVtZW50LmNsYXNzTGlzdC5hZGQoJ2Rpc2FibGVkJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICB1cGRhdGVBY3RpdmVUYWIodGFiKSB7XG4gICAgICAgIC8vIFVwZGF0ZSB0YWIgYnV0dG9uc1xuICAgICAgICBpZiAodGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIgJiYgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWIpIHtcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0VGFiLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRhYiA9PT0gJ3doaXRlbGlzdCcpO1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnYmxhY2tsaXN0Jyk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIHRhYiBjb250ZW50XG4gICAgICAgIGlmICh0aGlzLnNpbXBsZVdoaXRlbGlzdENvbnRlbnQgJiYgdGhpcy5zaW1wbGVCbGFja2xpc3RDb250ZW50KSB7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdENvbnRlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnd2hpdGVsaXN0Jyk7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdENvbnRlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnYmxhY2tsaXN0Jyk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIHBsYWNlaG9sZGVyXG4gICAgICAgIGlmICh0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dCkge1xuICAgICAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKS5ob3N0bmFtZTtcbiAgICAgICAgICAgIGNvbnN0IGRvbWFpblRleHQgPSBob3N0bmFtZSA/IGAgZm9yICR7aG9zdG5hbWV9YCA6ICcnO1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQucGxhY2Vob2xkZXIgPSB0YWIgPT09ICd3aGl0ZWxpc3QnXG4gICAgICAgICAgICAgICAgPyBgY29udGVudCB0byB1bmJsb2NrJHtkb21haW5UZXh0fS4uLmBcbiAgICAgICAgICAgICAgICA6IGBjb250ZW50IHRvIGJsb2NrJHtkb21haW5UZXh0fS4uLmA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyQ2hpcHMoc2l0ZVNldHRpbmdzKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbXBsZVdoaXRlbGlzdENoaXBzKSB7XG4gICAgICAgICAgICB0aGlzLnJlbmRlckNoaXBMaXN0KHRoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMsIHNpdGVTZXR0aW5ncy5jdXN0b21XaGl0ZWxpc3QsICd3aGl0ZWxpc3QnKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5zaW1wbGVCbGFja2xpc3RDaGlwcykge1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJDaGlwTGlzdCh0aGlzLnNpbXBsZUJsYWNrbGlzdENoaXBzLCBzaXRlU2V0dGluZ3MuY3VzdG9tQmxhY2tsaXN0LCAnYmxhY2tsaXN0Jyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyQ2hpcExpc3QoY29udGFpbmVyLCBpdGVtcywgbGlzdFR5cGUpIHtcbiAgICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBjb25zdCBlbmFibGVkID0gc3RhdGUuaXNDdXN0b21pemF0aW9uRW5hYmxlZDtcbiAgICAgICAgaXRlbXMuZm9yRWFjaChpdGVtID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgICAgIGNoaXAuY2xhc3NOYW1lID0gZW5hYmxlZCA/ICdjaGlwJyA6ICdjaGlwIGRpc2FibGVkJztcbiAgICAgICAgICAgIGNoaXAuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY2hpcC10ZXh0XCI+JHt0aGlzLmVzY2FwZUh0bWwoaXRlbSl9PC9zcGFuPmA7XG4gICAgICAgICAgICBjaGlwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgICAgIGlmICh0aGlzLm9uUmVtb3ZlSXRlbSAmJiBlbmFibGVkKSB7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMub25SZW1vdmVJdGVtKGl0ZW0sIGxpc3RUeXBlKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIHVwZGF0ZUZlZWRiYWNrQnV0dG9uKCkge1xuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1NlbmRCdXR0b24gJiYgdGhpcy5mZWVkYmFja1RleHRib3gpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhc1RleHQgPSB0aGlzLmZlZWRiYWNrVGV4dGJveC52YWx1ZS50cmltKCkubGVuZ3RoID4gMDtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uLmRpc2FibGVkID0gIWhhc1RleHQ7XG4gICAgICAgIH1cbiAgICB9XG4gICAgc2V0RXh0ZW5zaW9uRW5hYmxlZChlbmFibGVkKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IGlzRXh0ZW5zaW9uRW5hYmxlZDogZW5hYmxlZCB9KTtcbiAgICB9XG4gICAgc2hvd0Vycm9yKG1lc3NhZ2UpIHtcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnNldEVycm9yKG1lc3NhZ2UpO1xuICAgICAgICAvLyBOb3RpZmljYXRpb24gcmVtb3ZlZCAtIGVycm9ycyBhcmUgaGFuZGxlZCBzaWxlbnRseVxuICAgIH1cbiAgICByZXNldEZlZWRiYWNrRm9ybSgpIHtcbiAgICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUZXh0Ym94KSB7XG4gICAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveC52YWx1ZSA9ICcnO1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3guZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94LnBsYWNlaG9sZGVyID0gJ1NoYXJlIHlvdXIgdGhvdWdodHMsIHN1Z2dlc3Rpb25zLCBvciByZXBvcnQgaXNzdWVzLi4uJztcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1NlbmRCdXR0b24pIHtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzaG93RmVlZGJhY2tTdWNjZXNzKCkge1xuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1RleHRib3gpIHtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94LnZhbHVlID0gJyc7XG4gICAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveC5wbGFjZWhvbGRlciA9ICdUaGFua3MgZm9yIHRoZSBmZWVkYmFjayEnO1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3guZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIGVzY2FwZUh0bWwodGV4dCkge1xuICAgICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgZGl2LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICAgICAgcmV0dXJuIGRpdi5pbm5lckhUTUw7XG4gICAgfVxufVxuIiwiLy8gLS0tIE1lc3NhZ2UgVHlwZXMgLS0tXG5leHBvcnQgY29uc3QgTUVTU0FHRV9UWVBFUyA9IHtcbiAgICAvLyBDb3JlIGV4dGVuc2lvbiBjb250cm9sXG4gICAgRVhURU5TSU9OX1RPR0dMRUQ6IFwiRVhURU5TSU9OX1RPR0dMRURcIixcbiAgICBESVNBQkxFOiBcIkRJU0FCTEVcIixcbiAgICBFTkFCTEU6IFwiRU5BQkxFXCIsXG4gICAgLy8gR3JpZCBhbmFseXNpcyBmbG93XG4gICAgQU5BTFlaRV9HUklEX1NUUlVDVFVSRTogXCJBTkFMWVpFX0dSSURfU1RSVUNUVVJFXCIsXG4gICAgQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRUQ6IFwiQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRURcIixcbiAgICBISURFX0dSSURfQ0hJTERSRU46IFwiSElERV9HUklEX0NISUxEUkVOXCIsXG4gICAgLy8gQ29udGVudCBtYW5hZ2VtZW50XG4gICAgQ09OVEVOVF9CTE9DS0VEOiBcIkNPTlRFTlRfQkxPQ0tFRFwiLFxuICAgIEdSSURfQ0hJTERSRU5fQkxPQ0tFRDogXCJHUklEX0NISUxEUkVOX0JMT0NLRURcIixcbiAgICBTVE9QX09CU0VSVklORzogXCJTVE9QX09CU0VSVklOR1wiLFxuICAgIFVOSElERV9FTEVNRU5UOiBcIlVOSElERV9FTEVNRU5UXCIsXG4gICAgUkVTVE9SRV9BTExfRUxFTUVOVFM6IFwiUkVTVE9SRV9BTExfRUxFTUVOVFNcIixcbiAgICBHRVRfSElEREVOX0VMRU1FTlRTOiBcIkdFVF9ISURERU5fRUxFTUVOVFNcIixcbiAgICAvLyBTZXR0aW5ncyBtYW5hZ2VtZW50IChTaW1wbGUgTW9kZSBVSSlcbiAgICBHRVRfU0lURV9TRVRUSU5HUzogXCJHRVRfU0lURV9TRVRUSU5HU1wiLFxuICAgIFVQREFURV9DVVNUT01fTElTVFM6IFwiVVBEQVRFX0NVU1RPTV9MSVNUU1wiLFxuICAgIEdFVF9DT05GSUc6IFwiR0VUX0NPTkZJR1wiLFxuICAgIEdFVF9UT0FTVF9FTkFCTEVEOiBcIkdFVF9UT0FTVF9FTkFCTEVEXCIsXG4gICAgR0VUX1VTRVJfU0VUVElOR1M6IFwiR0VUX1VTRVJfU0VUVElOR1NcIixcbiAgICBVUERBVEVfVVNFUl9TRVRUSU5HUzogXCJVUERBVEVfVVNFUl9TRVRUSU5HU1wiLFxuICAgIEdFVF9FWFRFTlNJT05fU1RBVEU6IFwiR0VUX0VYVEVOU0lPTl9TVEFURVwiLFxuICAgIEdFVF9CTE9DS19TVEFUUzogXCJHRVRfQkxPQ0tfU1RBVFNcIixcbiAgICAvLyBOYXZpZ2F0aW9uXG4gICAgVVJMX0NIQU5HRUQ6IFwiVVJMX0NIQU5HRURcIixcbiAgICAvLyBDb21tdW5pY2F0aW9uXG4gICAgUE9QVVBfT1BFTkVEOiBcIlBPUFVQX09QRU5FRFwiLFxuICAgIC8vIEVycm9yIGhhbmRsaW5nXG4gICAgRVJST1I6IFwiRVJST1JcIixcbn07XG4vLyAtLS0gSW50ZXJuYWwgRXZlbnQgQnVzIEV2ZW50cyAtLS1cbmV4cG9ydCBjb25zdCBFVkVOVFMgPSB7XG4gICAgLy8gQ29uZmlndXJhdGlvbiBldmVudHNcbiAgICBDT05GSUdfVVBEQVRFRDogJ2NvbmZpZzp1cGRhdGVkJyxcbiAgICBDT05GSUdfUkVTRVQ6ICdjb25maWc6cmVzZXQnLFxuICAgIC8vIEdyaWQgZXZlbnRzXG4gICAgR1JJRFNfREVURUNURUQ6ICdncmlkczpkZXRlY3RlZCcsXG4gICAgR1JJRFNfVVBEQVRFRDogJ2dyaWRzOnVwZGF0ZWQnLFxuICAgIEdSSURfQ0hJTERSRU5fSElEREVOOiAnZ3JpZHM6Y2hpbGRyZW4taGlkZGVuJyxcbiAgICAvLyBET00gZXZlbnRzXG4gICAgRE9NX01VVEFURUQ6ICdkb206bXV0YXRlZCcsXG4gICAgRE9NX1JFQURZOiAnZG9tOnJlYWR5JyxcbiAgICAvLyBOYXZpZ2F0aW9uIGV2ZW50c1xuICAgIE5BVklHQVRJT05fU1RBUlQ6ICduYXZpZ2F0aW9uOnN0YXJ0JyxcbiAgICBOQVZJR0FUSU9OX0NPTVBMRVRFOiAnbmF2aWdhdGlvbjpjb21wbGV0ZScsXG4gICAgLy8gRXh0ZW5zaW9uIHN0YXRlIGV2ZW50c1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiAnZXh0ZW5zaW9uOmVuYWJsZWQnLFxuICAgIEVYVEVOU0lPTl9ESVNBQkxFRDogJ2V4dGVuc2lvbjpkaXNhYmxlZCcsXG4gICAgLy8gQW5hbHlzaXMgZXZlbnRzXG4gICAgQU5BTFlTSVNfUkVRVUVTVEVEOiAnYW5hbHlzaXM6cmVxdWVzdGVkJyxcbiAgICBBTkFMWVNJU19DT01QTEVURTogJ2FuYWx5c2lzOmNvbXBsZXRlJyxcbiAgICAvLyBVSSBldmVudHNcbiAgICBOT1RJRklDQVRJT05fU0hPVzogJ25vdGlmaWNhdGlvbjpzaG93JyxcbiAgICBOT1RJRklDQVRJT05fVVBEQVRFOiAnbm90aWZpY2F0aW9uOnVwZGF0ZScsXG4gICAgTk9USUZJQ0FUSU9OX0hJREU6ICdub3RpZmljYXRpb246aGlkZScsXG4gICAgLy8gTWVzc2FnZSBldmVudHNcbiAgICBNRVNTQUdFX1JFQ0VJVkVEOiAnbWVzc2FnZTpyZWNlaXZlZCcsXG4gICAgTUVTU0FHRV9TRU5UOiAnbWVzc2FnZTpzZW50JyxcbiAgICAvLyBCYWNrZ3JvdW5kLXNwZWNpZmljIGV2ZW50c1xuICAgIFNUQVRFX0NIQU5HRUQ6ICdzdGF0ZTpjaGFuZ2VkJyxcbn07XG4vLyAtLS0gVUkgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IEhJRElOR19NRVRIT0RTID0ge1xuICAgIERJU1BMQVk6IFwiZGlzcGxheVwiLFxuICAgIEhFSUdIVDogXCJoZWlnaHRcIixcbiAgICBISUdITElHSFRJTkc6IFwiaGlnaGxpZ2h0aW5nXCJcbn07XG5leHBvcnQgY29uc3QgQ1NTX0NMQVNTRVMgPSB7XG4gICAgQkxVUlJFRDogXCJ0b3Bhei1lbGVtZW50LWJsdXJyZWRcIixcbiAgICBDT0xMQVBTRUQ6IFwidG9wYXotY29sbGFwc2VkLWVsZW1lbnRcIixcbiAgICBISURJTkdfQU5JTUFUSU9OOiBcInRvcGF6LWhpZGluZy1hbmltYXRpb25cIixcbiAgICBJTlNUQU5UX0hJREU6IFwidG9wYXotaW5zdGFudC1oaWRlXCIsXG4gICAgTk9USUZJQ0FUSU9OOiBcInRvcGF6LW5vdGlmaWNhdGlvblwiLFxuICAgIE5PVElGSUNBVElPTl9WSVNJQkxFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi12aXNpYmxlXCIsXG4gICAgTk9USUZJQ0FUSU9OX0hJRElORzogXCJ0b3Bhei1ub3RpZmljYXRpb24taGlkaW5nXCIsXG4gICAgTk9USUZJQ0FUSU9OX0ZBREVEOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1mYWRlZFwiLFxuICAgIE5PVElGSUNBVElPTl9DT1VOVEVSX1BPUDogXCJ0b3Bhei1ub3RpZmljYXRpb24tY291bnRlci1wb3BcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1I6IFwidG9wYXotbm90aWZpY2F0aW9uLWVycm9yXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SX1RJVExFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci10aXRsZVwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9NRVNTQUdFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci1tZXNzYWdlXCJcbn07XG5leHBvcnQgY29uc3QgREFUQV9BVFRSSUJVVEVTID0ge1xuICAgIEJMVVJfSUQ6IFwiZGF0YS10b3Bhei1ibHVyLWlkXCIsXG4gICAgU1RBVEU6IFwiZGF0YS10b3Bhei1zdGF0ZVwiXG59O1xuZXhwb3J0IGNvbnN0IEVMRU1FTlRfU1RBVEVTID0ge1xuICAgIEhJRERFTjogXCJoaWRkZW5cIixcbiAgICBGTEFHR0VEOiBcImZsYWdnZWRcIlxufTtcbi8vIC0tLSBUaW1pbmcgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IFRJTUlOR1MgPSB7XG4gICAgTVVUQVRJT05fREVCT1VOQ0U6IDUwMCxcbiAgICBBTkFMWVNJU19USU1FT1VUOiAzMDAwLFxuICAgIE5PVElGSUNBVElPTl9ESVNQTEFZOiA1MDAwLFxuICAgIE5PVElGSUNBVElPTl9GQURFOiAyNTAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX1NIT1JUOiA0MDAsXG4gICAgQ09VTlRFUl9BTklNQVRJT05fTE9ORzogODAwXG59O1xuLy8gLS0tIEdyaWQgRGV0ZWN0aW9uIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBHUklEX1ZBTElEQVRJT04gPSB7XG4gICAgTUlOX0NISUxEUkVOOiAyLFxuICAgIE1JTl9URVhUX0xFTkdUSDogMTAsXG4gICAgTUlOX1NJTUlMQVJfSVRFTVM6IDMsXG4gICAgTUFYX0NBUkRfREVQVEg6IDE1LFxuICAgIENMVVNURVJfU0NPUkVfQ0FQOiAxMCxcbiAgICBWSUVXUE9SVF9XSURUSF9USFJFU0hPTEQ6IDAuOVxufTtcbi8vIC0tLSBET00gRWxlbWVudHMgdG8gSWdub3JlIC0tLVxuZXhwb3J0IGNvbnN0IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSA9IG5ldyBTZXQoW1xuICAgIFwiU0NSSVBUXCIsIFwiU1RZTEVcIiwgXCJMSU5LXCIsIFwiTk9TQ1JJUFRcIiwgXCJNRVRBXCIsIFwiVElUTEVcIlxuXSk7XG5leHBvcnQgY29uc3QgU0lNUExFX0NPTlRFTlRfVEFHUyA9IG5ldyBTZXQoW1xuICAgIFwiUFwiLCBcIlNQQU5cIiwgXCJBXCIsIFwiTElcIiwgXCJIMVwiLCBcIkgyXCIsIFwiSDNcIiwgXCJINFwiLCBcIkg1XCIsIFwiSDZcIixcbiAgICBcIkVNXCIsIFwiU1RST05HXCIsIFwiSVwiLCBcIkJcIiwgXCJVXCIsIFwiU1VCXCIsIFwiU1VQXCIsIFwiQ09ERVwiLCBcIklNR1wiXG5dKTtcbi8vIC0tLSBTdG9yYWdlIEtleXMgLS0tXG5leHBvcnQgY29uc3QgU1RPUkFHRV9LRVlTID0ge1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiBcInRvcGF6X2V4dGVuc2lvbkVuYWJsZWRcIixcbiAgICBQUk9GSUxFUzogXCJ0b3Bhel9wcm9maWxlc1wiLFxufTtcbi8vIC0tLSBEZWZhdWx0IFByb2ZpbGVzIC0tLVxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUFJPRklMRVMgPSBbXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJZb3VUdWJlIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJjbGlja2JhaXRcIiwgXCJzaG9ydHNcIiwgXCJ5b3V0dWJlIHNob3J0c1wiLCBcImRyYW1hXCIsIFwicHJhbmtzXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInlvdXR1YmUuY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJUd2l0dGVyIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJwb2xpdGljc1wiLCBcImRyYW1hXCIsIFwib3V0cmFnZVwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ0d2l0dGVyLmNvbVwiLCBcInguY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJMaW5rZWRJbiBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiaW5mbHVlbmNlclwiLCBcInRob3VnaHQgbGVhZGVyXCIsIFwiaHVtYmxlIGJyYWdcIiwgXCJzZWxmLXByb21vdGlvblwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJsaW5rZWRpbi5jb21cIl0sXG4gICAgfSxcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIlJlZGRpdCBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiZHJhbWFcIiwgXCJyYW50XCIsIFwidW5wb3B1bGFyIG9waW5pb25cIiwgXCJuc2Z3XCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInJlZGRpdC5jb21cIl0sXG4gICAgfSxcbl07XG4iLCIvLyBUaGUgbW9kdWxlIGNhY2hlXG52YXIgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fID0ge307XG5cbi8vIFRoZSByZXF1aXJlIGZ1bmN0aW9uXG5mdW5jdGlvbiBfX3dlYnBhY2tfcmVxdWlyZV9fKG1vZHVsZUlkKSB7XG5cdC8vIENoZWNrIGlmIG1vZHVsZSBpcyBpbiBjYWNoZVxuXHR2YXIgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdHZhciBtb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdID0ge1xuXHRcdC8vIG5vIG1vZHVsZS5pZCBuZWVkZWRcblx0XHQvLyBubyBtb2R1bGUubG9hZGVkIG5lZWRlZFxuXHRcdGV4cG9ydHM6IHt9XG5cdH07XG5cblx0Ly8gRXhlY3V0ZSB0aGUgbW9kdWxlIGZ1bmN0aW9uXG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIGdldHRlciBmdW5jdGlvbnMgZm9yIGhhcm1vbnkgZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5kID0gKGV4cG9ydHMsIGRlZmluaXRpb24pID0+IHtcblx0Zm9yKHZhciBrZXkgaW4gZGVmaW5pdGlvbikge1xuXHRcdGlmKF9fd2VicGFja19yZXF1aXJlX18ubyhkZWZpbml0aW9uLCBrZXkpICYmICFfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZXhwb3J0cywga2V5KSkge1xuXHRcdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIGtleSwgeyBlbnVtZXJhYmxlOiB0cnVlLCBnZXQ6IGRlZmluaXRpb25ba2V5XSB9KTtcblx0XHR9XG5cdH1cbn07IiwiX193ZWJwYWNrX3JlcXVpcmVfXy5vID0gKG9iaiwgcHJvcCkgPT4gKE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvYmosIHByb3ApKSIsIi8vIGRlZmluZSBfX2VzTW9kdWxlIG9uIGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uciA9IChleHBvcnRzKSA9PiB7XG5cdGlmKHR5cGVvZiBTeW1ib2wgIT09ICd1bmRlZmluZWQnICYmIFN5bWJvbC50b1N0cmluZ1RhZykge1xuXHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBTeW1ib2wudG9TdHJpbmdUYWcsIHsgdmFsdWU6ICdNb2R1bGUnIH0pO1xuXHR9XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsImltcG9ydCB7IGJhY2tncm91bmRBUEkgfSBmcm9tIFwiLi9iYWNrZ3JvdW5kLWFwaVwiO1xuaW1wb3J0IHsgVUkgfSBmcm9tIFwiLi91aVwiO1xuaW1wb3J0IHsgc3RhdGVNYW5hZ2VyIH0gZnJvbSBcIi4vc3RhdGVcIjtcbmNsYXNzIFBvcHVwQ29udHJvbGxlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuYXBpID0gYmFja2dyb3VuZEFQSTtcbiAgICAgICAgdGhpcy51aSA9IG5ldyBVSSgpO1xuICAgICAgICB0aGlzLmluaXRpYWxpemUoKTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIFNldCB2ZXJzaW9uIG51bWJlclxuICAgICAgICAgICAgdGhpcy5zZXRWZXJzaW9uTnVtYmVyKCk7XG4gICAgICAgICAgICAvLyBTZXR1cCBldmVudCBoYW5kbGVyc1xuICAgICAgICAgICAgdGhpcy5zZXR1cFVJRXZlbnRIYW5kbGVycygpO1xuICAgICAgICAgICAgLy8gU2V0dXAgbWVzc2FnZSBsaXN0ZW5lcnNcbiAgICAgICAgICAgIHRoaXMuc2V0dXBNZXNzYWdlTGlzdGVuZXJzKCk7XG4gICAgICAgICAgICAvLyBMb2FkIGluaXRpYWwgZGF0YVxuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkQ3VycmVudFRhYigpO1xuICAgICAgICAgICAgLy8gTG9hZCBzdGF0cyBmaXJzdCB0byBzaG93IHRoZW0gaW1tZWRpYXRlbHlcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZEJsb2NrU3RhdHMoKTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZEluaXRpYWxEYXRhKCk7XG4gICAgICAgICAgICAvLyBOb3RpZnkgYmFja2dyb3VuZCB0aGF0IHBvcHVwIGlzIG9wZW5lZFxuICAgICAgICAgICAgYXdhaXQgdGhpcy5hcGkubm90aWZ5UG9wdXBPcGVuZWQoKTtcbiAgICAgICAgICAgIC8vIEluaXRpYWwgcmVuZGVyXG4gICAgICAgICAgICB0aGlzLnVpLnJlbmRlcigpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGluaXRpYWxpemUgcG9wdXA6JywgZXJyb3IpO1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byBpbml0aWFsaXplIGV4dGVuc2lvbicpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNldFZlcnNpb25OdW1iZXIoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBtYW5pZmVzdERhdGEgPSBjaHJvbWUucnVudGltZS5nZXRNYW5pZmVzdCgpO1xuICAgICAgICAgICAgY29uc3QgdmVyc2lvbkVsZW1lbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyc2lvbk51bWJlcicpO1xuICAgICAgICAgICAgaWYgKHZlcnNpb25FbGVtZW50ICYmIG1hbmlmZXN0RGF0YS52ZXJzaW9uKSB7XG4gICAgICAgICAgICAgICAgdmVyc2lvbkVsZW1lbnQudGV4dENvbnRlbnQgPSBgdiR7bWFuaWZlc3REYXRhLnZlcnNpb259YDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBzZXQgdmVyc2lvbiBudW1iZXI6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGxvYWRDdXJyZW50VGFiKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgW3RhYl0gPSBhd2FpdCBjaHJvbWUudGFicy5xdWVyeSh7IGFjdGl2ZTogdHJ1ZSwgY3VycmVudFdpbmRvdzogdHJ1ZSB9KTtcbiAgICAgICAgICAgIGlmICh0YWI/LnVybCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGhvc3RuYW1lID0gbmV3IFVSTCh0YWIudXJsKS5ob3N0bmFtZS5yZXBsYWNlKCd3d3cuJywgJycpO1xuICAgICAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVIb3N0bmFtZShob3N0bmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gZ2V0IGN1cnJlbnQgdGFiOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzZXR1cFVJRXZlbnRIYW5kbGVycygpIHtcbiAgICAgICAgLy8gRXh0ZW5zaW9uIHRvZ2dsZVxuICAgICAgICB0aGlzLnVpLm9uVG9nZ2xlRXh0ZW5zaW9uID0gdGhpcy5oYW5kbGVUb2dnbGVFeHRlbnNpb24uYmluZCh0aGlzKTtcbiAgICAgICAgLy8gU3VibWl0IGNoYW5nZXNcbiAgICAgICAgdGhpcy51aS5vblN1Ym1pdENoYW5nZXMgPSB0aGlzLmhhbmRsZVN1Ym1pdENoYW5nZXMuYmluZCh0aGlzKTtcbiAgICAgICAgLy8gQWRkL3JlbW92ZSBpdGVtc1xuICAgICAgICB0aGlzLnVpLm9uQWRkSXRlbSA9IHRoaXMuaGFuZGxlQWRkSXRlbS5iaW5kKHRoaXMpO1xuICAgICAgICB0aGlzLnVpLm9uUmVtb3ZlSXRlbSA9IHRoaXMuaGFuZGxlUmVtb3ZlSXRlbS5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBSZXNldCBsaXN0c1xuICAgICAgICB0aGlzLnVpLm9uUmVzZXRMaXN0cyA9IHRoaXMuaGFuZGxlUmVzZXRMaXN0cy5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBDdXN0b21pemF0aW9uIHRvZ2dsZVxuICAgICAgICB0aGlzLnVpLm9uQ3VzdG9taXphdGlvblRvZ2dsZSA9IHRoaXMuaGFuZGxlQ3VzdG9taXphdGlvblRvZ2dsZS5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBTZXR0aW5nc1xuICAgICAgICB0aGlzLnVpLm9uU2V0dGluZ3NPcGVuID0gdGhpcy5oYW5kbGVTZXR0aW5nc09wZW4uYmluZCh0aGlzKTtcbiAgICAgICAgdGhpcy51aS5vblNldHRpbmdzQmFjayA9IHRoaXMuaGFuZGxlU2V0dGluZ3NCYWNrLmJpbmQodGhpcyk7XG4gICAgICAgIHRoaXMudWkub25CbG9ja0NvdW50ZXJUb2dnbGUgPSB0aGlzLmhhbmRsZUJsb2NrQ291bnRlclRvZ2dsZS5iaW5kKHRoaXMpO1xuICAgICAgICB0aGlzLnVpLm9uRmVlZGJhY2tTZW5kID0gdGhpcy5oYW5kbGVGZWVkYmFja1NlbmQuYmluZCh0aGlzKTtcbiAgICB9XG4gICAgYXN5bmMgbG9hZEluaXRpYWxEYXRhKCkge1xuICAgICAgICBzdGF0ZU1hbmFnZXIuc2V0TG9hZGluZyh0cnVlKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIExvYWQgdXNlciBzZXR0aW5nc1xuICAgICAgICAgICAgY29uc3Qgc2V0dGluZ3MgPSBhd2FpdCB0aGlzLmFwaS5sb2FkVXNlclNldHRpbmdzKCk7XG4gICAgICAgICAgICBzdGF0ZU1hbmFnZXIudXBkYXRlU3RhdGUoe1xuICAgICAgICAgICAgICAgIGlzRXh0ZW5zaW9uRW5hYmxlZDogc2V0dGluZ3MuZXh0ZW5zaW9uRW5hYmxlZCxcbiAgICAgICAgICAgICAgICBpc0N1c3RvbWl6YXRpb25FbmFibGVkOiBzZXR0aW5ncy5jdXN0b21pemF0aW9uVG9nZ2xlLFxuICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXJcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgLy8gTG9hZCBzaXRlIHNldHRpbmdzXG4gICAgICAgICAgICBhd2FpdCB0aGlzLmxvYWRTaXRlU2V0dGluZ3MoKTtcbiAgICAgICAgICAgIC8vIExvYWQgYmxvY2sgc3RhdHNcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZEJsb2NrU3RhdHMoKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBsb2FkIGluaXRpYWwgZGF0YTonLCBlcnJvcik7XG4gICAgICAgICAgICB0aGlzLnVpLnNob3dFcnJvcignRmFpbGVkIHRvIGxvYWQgc2V0dGluZ3MnKTtcbiAgICAgICAgfVxuICAgICAgICBmaW5hbGx5IHtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci5zZXRMb2FkaW5nKGZhbHNlKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBsb2FkU2l0ZVNldHRpbmdzKCkge1xuICAgICAgICBjb25zdCBob3N0bmFtZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpLmhvc3RuYW1lO1xuICAgICAgICBpZiAoIWhvc3RuYW1lKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3Qgc2l0ZVNldHRpbmdzID0gYXdhaXQgdGhpcy5hcGkuZ2V0U2l0ZVNldHRpbmdzKGhvc3RuYW1lKTtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTaXRlU2V0dGluZ3Moc2l0ZVNldHRpbmdzKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBsb2FkIHNpdGUgc2V0dGluZ3M6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGxvYWRCbG9ja1N0YXRzKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3Qgc3RhdHMgPSBhd2FpdCB0aGlzLmFwaS5nZXRCbG9ja1N0YXRzKCk7XG4gICAgICAgICAgICBzdGF0ZU1hbmFnZXIudXBkYXRlU3RhdHMoc3RhdHMuYmxvY2tlZFRvZGF5LCBzdGF0cy50b3RhbEJsb2NrZWQpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgYmxvY2sgc3RhdHM6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVRvZ2dsZUV4dGVuc2lvbigpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgY29uc3QgbmV3RW5hYmxlZCA9ICFzdGF0ZS5pc0V4dGVuc2lvbkVuYWJsZWQ7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuYXBpLnRvZ2dsZUV4dGVuc2lvbihuZXdFbmFibGVkKTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVN0YXRlKHsgaXNFeHRlbnNpb25FbmFibGVkOiBuZXdFbmFibGVkIH0pO1xuICAgICAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbihcbiAgICAgICAgICAgICAgICAvLyAgIGBFeHRlbnNpb24gJHtuZXdFbmFibGVkID8gJ2VuYWJsZWQnIDogJ2Rpc2FibGVkJ31gLFxuICAgICAgICAgICAgICAgIC8vICAgJ3N1Y2Nlc3MnXG4gICAgICAgICAgICAgICAgLy8gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihyZXNwb25zZS5lcnJvciB8fCAnRmFpbGVkIHRvIHRvZ2dsZSBleHRlbnNpb24nKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0Vycm9yKCdGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvbicpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVN1Ym1pdENoYW5nZXMod2hpdGVsaXN0LCBibGFja2xpc3QpIHtcbiAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKS5ob3N0bmFtZTtcbiAgICAgICAgaWYgKCFob3N0bmFtZSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkudXBkYXRlQ3VzdG9tTGlzdHMoaG9zdG5hbWUsIHdoaXRlbGlzdCwgYmxhY2tsaXN0KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkU2l0ZVNldHRpbmdzKCk7XG4gICAgICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKCdDaGFuZ2VzIHNhdmVkIHN1Y2Nlc3NmdWxseScsICdzdWNjZXNzJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IocmVzcG9uc2UuZXJyb3IgfHwgJ0ZhaWxlZCB0byBzYXZlIGNoYW5nZXMnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0Vycm9yKCdGYWlsZWQgdG8gc2F2ZSBjaGFuZ2VzJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlQWRkSXRlbSh2YWx1ZSwgbGlzdFR5cGUpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgaWYgKCFzdGF0ZS5zaXRlU2V0dGluZ3MgfHwgIXN0YXRlLmhvc3RuYW1lKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBjb25zdCB7IHNpdGVTZXR0aW5ncyB9ID0gc3RhdGU7XG4gICAgICAgIGNvbnN0IG5ld1doaXRlbGlzdCA9IFsuLi5zaXRlU2V0dGluZ3MuY3VzdG9tV2hpdGVsaXN0XTtcbiAgICAgICAgY29uc3QgbmV3QmxhY2tsaXN0ID0gWy4uLnNpdGVTZXR0aW5ncy5jdXN0b21CbGFja2xpc3RdO1xuICAgICAgICBpZiAobGlzdFR5cGUgPT09ICd3aGl0ZWxpc3QnKSB7XG4gICAgICAgICAgICBpZiAoIW5ld1doaXRlbGlzdC5pbmNsdWRlcyh2YWx1ZSkpIHtcbiAgICAgICAgICAgICAgICBuZXdXaGl0ZWxpc3QucHVzaCh2YWx1ZSk7XG4gICAgICAgICAgICAgICAgLy8gUmVtb3ZlIGZyb20gYmxhY2tsaXN0IGlmIGV4aXN0c1xuICAgICAgICAgICAgICAgIGNvbnN0IGJsYWNrbGlzdEluZGV4ID0gbmV3QmxhY2tsaXN0LmluZGV4T2YodmFsdWUpO1xuICAgICAgICAgICAgICAgIGlmIChibGFja2xpc3RJbmRleCA+IC0xKSB7XG4gICAgICAgICAgICAgICAgICAgIG5ld0JsYWNrbGlzdC5zcGxpY2UoYmxhY2tsaXN0SW5kZXgsIDEpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIGlmICghbmV3QmxhY2tsaXN0LmluY2x1ZGVzKHZhbHVlKSkge1xuICAgICAgICAgICAgICAgIG5ld0JsYWNrbGlzdC5wdXNoKHZhbHVlKTtcbiAgICAgICAgICAgICAgICAvLyBSZW1vdmUgZnJvbSB3aGl0ZWxpc3QgaWYgZXhpc3RzXG4gICAgICAgICAgICAgICAgY29uc3Qgd2hpdGVsaXN0SW5kZXggPSBuZXdXaGl0ZWxpc3QuaW5kZXhPZih2YWx1ZSk7XG4gICAgICAgICAgICAgICAgaWYgKHdoaXRlbGlzdEluZGV4ID4gLTEpIHtcbiAgICAgICAgICAgICAgICAgICAgbmV3V2hpdGVsaXN0LnNwbGljZSh3aGl0ZWxpc3RJbmRleCwgMSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIFVwZGF0ZSBzdGF0ZSBhbmQgc2F2ZVxuICAgICAgICBhd2FpdCB0aGlzLmhhbmRsZVN1Ym1pdENoYW5nZXMobmV3V2hpdGVsaXN0LCBuZXdCbGFja2xpc3QpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVSZW1vdmVJdGVtKHZhbHVlLCBsaXN0VHlwZSkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAoIXN0YXRlLnNpdGVTZXR0aW5ncyB8fCAhc3RhdGUuaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IHsgc2l0ZVNldHRpbmdzIH0gPSBzdGF0ZTtcbiAgICAgICAgY29uc3QgbmV3V2hpdGVsaXN0ID0gc2l0ZVNldHRpbmdzLmN1c3RvbVdoaXRlbGlzdC5maWx0ZXIoaXRlbSA9PiBpdGVtICE9PSB2YWx1ZSk7XG4gICAgICAgIGNvbnN0IG5ld0JsYWNrbGlzdCA9IHNpdGVTZXR0aW5ncy5jdXN0b21CbGFja2xpc3QuZmlsdGVyKGl0ZW0gPT4gaXRlbSAhPT0gdmFsdWUpO1xuICAgICAgICAvLyBVcGRhdGUgc3RhdGUgYW5kIHNhdmVcbiAgICAgICAgYXdhaXQgdGhpcy5oYW5kbGVTdWJtaXRDaGFuZ2VzKG5ld1doaXRlbGlzdCwgbmV3QmxhY2tsaXN0KTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlUmVzZXRMaXN0cygpIHtcbiAgICAgICAgY29uc3QgY29uZmlybWVkID0gd2luZG93LmNvbmZpcm0oJ0FyZSB5b3Ugc3VyZSB5b3Ugd2FudCB0byByZXNldCBhbGwgY3VzdG9tIHdoaXRlbGlzdCBhbmQgYmxhY2tsaXN0IGl0ZW1zPyBUaGlzIGFjdGlvbiBjYW5ub3QgYmUgdW5kb25lLicpO1xuICAgICAgICBpZiAoY29uZmlybWVkKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmhhbmRsZVN1Ym1pdENoYW5nZXMoW10sIFtdKTtcbiAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbignTGlzdHMgaGF2ZSBiZWVuIHJlc2V0JywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVDdXN0b21pemF0aW9uVG9nZ2xlKGVuYWJsZWQpIHtcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnRvZ2dsZUN1c3RvbWl6YXRpb24oZW5hYmxlZCk7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuYXBpLnNhdmVVc2VyU2V0dGluZ3MoeyBjdXN0b21pemF0aW9uVG9nZ2xlOiBlbmFibGVkIH0pO1xuICAgICAgICAgICAgaWYgKCFyZXNwb25zZS5zdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKHJlc3BvbnNlLmVycm9yIHx8ICdGYWlsZWQgdG8gc2F2ZSBzZXR0aW5nJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBSZXZlcnQgb24gZXJyb3JcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci50b2dnbGVDdXN0b21pemF0aW9uKCFlbmFibGVkKTtcbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0Vycm9yKCdGYWlsZWQgdG8gc2F2ZSBjdXN0b21pemF0aW9uIHNldHRpbmcnKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBoYW5kbGVTZXR0aW5nc09wZW4oKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IGN1cnJlbnRWaWV3OiAnc2V0dGluZ3MnIH0pO1xuICAgICAgICB0aGlzLnVpLnJlc2V0RmVlZGJhY2tGb3JtKCk7XG4gICAgICAgIC8vIEZvcmNlIFVJIHJlbmRlciB0byBlbnN1cmUgdmlldyBjaGFuZ2UgaXMgYXBwbGllZFxuICAgICAgICB0aGlzLnVpLnJlbmRlcigpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVTZXR0aW5nc0JhY2soKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICAvLyBTYXZlIHNldHRpbmdzXG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuYXBpLnNhdmVVc2VyU2V0dGluZ3Moe1xuICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHN0YXRlLnNob3dCbG9ja0NvdW50ZXJcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICAvLyB0aGlzLnVpLnNob3dOb3RpZmljYXRpb24oJ1NldHRpbmdzIHNhdmVkJywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBzYXZlIHNldHRpbmdzOicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBSZXR1cm4gdG8gbWFpbiB2aWV3XG4gICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IGN1cnJlbnRWaWV3OiAnbWFpbicgfSk7XG4gICAgICAgIC8vIEZvcmNlIFVJIHJlbmRlciB0byBlbnN1cmUgdmlldyBjaGFuZ2UgaXMgYXBwbGllZFxuICAgICAgICB0aGlzLnVpLnJlbmRlcigpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVCbG9ja0NvdW50ZXJUb2dnbGUoZW5hYmxlZCkge1xuICAgICAgICBzdGF0ZU1hbmFnZXIudXBkYXRlU3RhdGUoeyBzaG93QmxvY2tDb3VudGVyOiBlbmFibGVkIH0pO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVGZWVkYmFja1NlbmQoZmVlZGJhY2spIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIEdldCB2aXNpdG9yIElEIGZyb20gc3RvcmFnZVxuICAgICAgICAgICAgY29uc3Qgc3RvcmFnZVJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ3RvcGF6X3Zpc2l0b3JfaWQnXSk7XG4gICAgICAgICAgICBjb25zdCB2aXNpdG9ySWQgPSBzdG9yYWdlUmVzdWx0LnRvcGF6X3Zpc2l0b3JfaWQgfHwgJ3Vua25vd24nO1xuICAgICAgICAgICAgLy8gU2VuZCBmZWVkYmFjayB0byBEaXNjb3JkIHdlYmhvb2tcbiAgICAgICAgICAgIGNvbnN0IHdlYmhvb2tVcmwgPSAnaHR0cHM6Ly9kaXNjb3JkLmNvbS9hcGkvd2ViaG9va3MvMTM5Nzk0ODYxMTUwMDcwNzkyMS9MS2lwdy1OaC05c1VUal9oWWo5SVFmZk83UkRBZkdZSHVaZVFmMW1MVWdfOGppNTJETkhLMEdIOUg5c19wdHRFZUlkTSc7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKHdlYmhvb2tVcmwsIHtcbiAgICAgICAgICAgICAgICBtZXRob2Q6ICdQT1NUJyxcbiAgICAgICAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAgICAgICAgICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRlbnQ6IGBcXGAke3Zpc2l0b3JJZH1cXGBcXG5cXG4ke2ZlZWRiYWNrfWBcbiAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAoIXJlc3BvbnNlLm9rKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBGYWlsZWQgdG8gc2VuZCBmZWVkYmFjazogJHtyZXNwb25zZS5zdGF0dXN9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLnVpLnNob3dGZWVkYmFja1N1Y2Nlc3MoKTtcbiAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbignVGhhbmtzIGZvciB5b3VyIGZlZWRiYWNrIScsICdzdWNjZXNzJyk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gc2VuZCBmZWVkYmFjazonLCBlcnJvcik7XG4gICAgICAgICAgICAvLyBTdGlsbCBzaG93IHN1Y2Nlc3MgdG8gdXNlclxuICAgICAgICAgICAgdGhpcy51aS5zaG93RmVlZGJhY2tTdWNjZXNzKCk7XG4gICAgICAgICAgICAvLyB0aGlzLnVpLnNob3dOb3RpZmljYXRpb24oJ1RoYW5rcyBmb3IgeW91ciBmZWVkYmFjayEnLCAnc3VjY2VzcycpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNldHVwTWVzc2FnZUxpc3RlbmVycygpIHtcbiAgICAgICAgLy8gQ3VycmVudGx5IG5vIG1lc3NhZ2UgbGlzdGVuZXJzIG5lZWRlZFxuICAgICAgICAvLyBDYW4gYmUgZXh0ZW5kZWQgaW4gdGhlIGZ1dHVyZSBpZiBuZWVkZWRcbiAgICB9XG4gICAgYXN5bmMgaXNDdXJyZW50U2l0ZUFsbG93ZWQoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBbdGFiXSA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHsgYWN0aXZlOiB0cnVlLCBjdXJyZW50V2luZG93OiB0cnVlIH0pO1xuICAgICAgICAgICAgaWYgKCF0YWI/LnVybClcbiAgICAgICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKHRhYi51cmwpO1xuICAgICAgICAgICAgY29uc3QgaG9zdG5hbWUgPSB1cmwuaG9zdG5hbWUudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC9ed3d3XFwuLywgJycpO1xuICAgICAgICAgICAgLy8gTGlzdCBvZiBhbGxvd2VkIGV4dGVuc2lvbiBzaXRlc1xuICAgICAgICAgICAgY29uc3QgYWxsb3dlZFNpdGVzID0gWyd5b3V0dWJlLmNvbScsICd0d2l0dGVyLmNvbScsICd4LmNvbScsICdsaW5rZWRpbi5jb20nLCAncmVkZGl0LmNvbSddO1xuICAgICAgICAgICAgcmV0dXJuIGFsbG93ZWRTaXRlcy5zb21lKHNpdGUgPT4ge1xuICAgICAgICAgICAgICAgIHJldHVybiBob3N0bmFtZSA9PT0gc2l0ZSB8fCBob3N0bmFtZS5lbmRzV2l0aCgnLicgKyBzaXRlKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgfVxufVxuLy8gSW5pdGlhbGl6ZSBwb3B1cCB3aGVuIERPTSBpcyByZWFkeVxuaWYgKGRvY3VtZW50LnJlYWR5U3RhdGUgPT09ICdsb2FkaW5nJykge1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gICAgICAgIG5ldyBQb3B1cENvbnRyb2xsZXIoKTtcbiAgICB9KTtcbn1cbmVsc2Uge1xuICAgIG5ldyBQb3B1cENvbnRyb2xsZXIoKTtcbn1cbiJdLCJuYW1lcyI6W10sInNvdXJjZVJvb3QiOiIifQ==