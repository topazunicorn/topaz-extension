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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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cGkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3BvcHVwL3N0YXRlLnRzIiwid2VicGFjazovLy8uL3NyYy9wb3B1cC91aS50cyIsIndlYnBhY2s6Ly8vLi9zcmMvc2hhcmVkL2NvbnN0YW50cy50cyIsIndlYnBhY2s6Ly8vd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9kZWZpbmUgcHJvcGVydHkgZ2V0dGVycyIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL2hhc093blByb3BlcnR5IHNob3J0aGFuZCIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL21ha2UgbmFtZXNwYWNlIG9iamVjdCIsIndlYnBhY2s6Ly8vLi9zcmMvcG9wdXAvcG9wdXAudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgTUVTU0FHRV9UWVBFUyB9IGZyb20gXCIuLi9zaGFyZWQvY29uc3RhbnRzXCI7XG5leHBvcnQgY2xhc3MgQmFja2dyb3VuZEFQSSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuVElNRU9VVCA9IDUwMDA7XG4gICAgICAgIHRoaXMuTUFYX1JFVFJJRVMgPSAzO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTZW5kIGEgbWVzc2FnZSB0byB0aGUgYmFja2dyb3VuZCBzY3JpcHQgd2l0aCByZXRyeSBsb2dpY1xuICAgICAqL1xuICAgIGFzeW5jIHNlbmRNZXNzYWdlKG1lc3NhZ2VEYXRhLCB0aW1lb3V0ID0gdGhpcy5USU1FT1VULCBtYXhSZXRyaWVzID0gdGhpcy5NQVhfUkVUUklFUykge1xuICAgICAgICBsZXQgbGFzdEVycm9yID0gbnVsbDtcbiAgICAgICAgZm9yIChsZXQgYXR0ZW1wdCA9IDA7IGF0dGVtcHQgPD0gbWF4UmV0cmllczsgYXR0ZW1wdCsrKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIHJldHVybiBhd2FpdCBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZWplY3QobmV3IEVycm9yKCdNZXNzYWdlIHRpbWVvdXQnKSk7XG4gICAgICAgICAgICAgICAgICAgIH0sIHRpbWVvdXQpO1xuICAgICAgICAgICAgICAgICAgICBjaHJvbWUucnVudGltZS5zZW5kTWVzc2FnZShtZXNzYWdlRGF0YSwgKHJlc3BvbnNlKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lLmxhc3RFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJlamVjdChuZXcgRXJyb3IoY2hyb21lLnJ1bnRpbWUubGFzdEVycm9yLm1lc3NhZ2UpKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJlc29sdmUocmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIGxhc3RFcnJvciA9IGVycm9yO1xuICAgICAgICAgICAgICAgIGlmIChhdHRlbXB0IDwgbWF4UmV0cmllcykge1xuICAgICAgICAgICAgICAgICAgICAvLyBXYWl0IGJlZm9yZSByZXRyeSB3aXRoIGV4cG9uZW50aWFsIGJhY2tvZmZcbiAgICAgICAgICAgICAgICAgICAgYXdhaXQgbmV3IFByb21pc2UocmVzb2x2ZSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIE1hdGgucG93KDIsIGF0dGVtcHQpICogNTAwKSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRocm93IGxhc3RFcnJvciB8fCBuZXcgRXJyb3IoJ0ZhaWxlZCB0byBzZW5kIG1lc3NhZ2UnKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IHNpdGUgc2V0dGluZ3MgZm9yIHRoZSBzcGVjaWZpZWQgaG9zdG5hbWVcbiAgICAgKi9cbiAgICBhc3luYyBnZXRTaXRlU2V0dGluZ3MoaG9zdG5hbWUpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfU0lURV9TRVRUSU5HUyxcbiAgICAgICAgICAgICAgICBob3N0bmFtZVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlc3BvbnNlLmRhdGE7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBSZXR1cm4gZW1wdHkgc2V0dGluZ3MgaWYgZmFpbGVkXG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGRlZmF1bHRXaGl0ZWxpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGRlZmF1bHRCbGFja2xpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgICAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gZ2V0IHNpdGUgc2V0dGluZ3M6JywgZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBkZWZhdWx0QmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFVwZGF0ZSBjdXN0b20gbGlzdHMgZm9yIGEgc3BlY2lmaWMgaG9zdG5hbWVcbiAgICAgKi9cbiAgICBhc3luYyB1cGRhdGVDdXN0b21MaXN0cyhob3N0bmFtZSwgY3VzdG9tV2hpdGVsaXN0LCBjdXN0b21CbGFja2xpc3QpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5VUERBVEVfQ1VTVE9NX0xJU1RTLFxuICAgICAgICAgICAgICAgIGhvc3RuYW1lLFxuICAgICAgICAgICAgICAgIGN1c3RvbVdoaXRlbGlzdCxcbiAgICAgICAgICAgICAgICBjdXN0b21CbGFja2xpc3RcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmV0dXJuIHJlc3BvbnNlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBlcnJvcjogXCJGYWlsZWQgdG8gY29tbXVuaWNhdGUgd2l0aCBiYWNrZ3JvdW5kIHNjcmlwdFwiXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFRvZ2dsZSBleHRlbnNpb24gZW5hYmxlZC9kaXNhYmxlZCBzdGF0ZVxuICAgICAqL1xuICAgIGFzeW5jIHRvZ2dsZUV4dGVuc2lvbihlbmFibGVkKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuRVhURU5TSU9OX1RPR0dMRUQsXG4gICAgICAgICAgICAgICAgZW5hYmxlZFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gcmVzcG9uc2U7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICAgICAgICAgIGVycm9yOiBcIkZhaWxlZCB0byB0b2dnbGUgZXh0ZW5zaW9uXCJcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IGN1cnJlbnQgZXh0ZW5zaW9uIHN0YXRlXG4gICAgICovXG4gICAgYXN5bmMgZ2V0RXh0ZW5zaW9uU3RhdGUoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX0VYVEVOU0lPTl9TVEFURVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgZW5hYmxlZDogcmVzcG9uc2UuZGF0YS5lbmFibGVkIHx8IGZhbHNlIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4geyBlbmFibGVkOiB0cnVlIH07IC8vIERlZmF1bHQgdG8gZW5hYmxlZFxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHsgZW5hYmxlZDogdHJ1ZSB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIExvYWQgdXNlciBzZXR0aW5ncyBmcm9tIGJhY2tncm91bmRcbiAgICAgKi9cbiAgICBhc3luYyBsb2FkVXNlclNldHRpbmdzKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9VU0VSX1NFVFRJTkdTXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBzZXR0aW5ncyA9IHJlc3BvbnNlLmRhdGE7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogc2V0dGluZ3MuZXh0ZW5zaW9uRW5hYmxlZCAhPT0gdW5kZWZpbmVkID8gc2V0dGluZ3MuZXh0ZW5zaW9uRW5hYmxlZCA6IHRydWUsXG4gICAgICAgICAgICAgICAgICAgIGN1c3RvbWl6YXRpb25Ub2dnbGU6IHNldHRpbmdzLmN1c3RvbWl6YXRpb25Ub2dnbGUgIT09IHVuZGVmaW5lZCA/IHNldHRpbmdzLmN1c3RvbWl6YXRpb25Ub2dnbGUgOiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogc2V0dGluZ3Muc2hvd0Jsb2NrQ291bnRlciAhPT0gdW5kZWZpbmVkID8gc2V0dGluZ3Muc2hvd0Jsb2NrQ291bnRlciA6IHRydWVcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gRGVmYXVsdCBzZXR0aW5nc1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBleHRlbnNpb25FbmFibGVkOiB0cnVlLFxuICAgICAgICAgICAgICAgIGN1c3RvbWl6YXRpb25Ub2dnbGU6IGZhbHNlLFxuICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHRydWVcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gbG9hZCB1c2VyIHNldHRpbmdzOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICBjdXN0b21pemF0aW9uVG9nZ2xlOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBzaG93QmxvY2tDb3VudGVyOiB0cnVlXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFNhdmUgdXNlciBzZXR0aW5ncyB0byBiYWNrZ3JvdW5kXG4gICAgICovXG4gICAgYXN5bmMgc2F2ZVVzZXJTZXR0aW5ncyhzZXR0aW5ncykge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLlVQREFURV9VU0VSX1NFVFRJTkdTLFxuICAgICAgICAgICAgICAgIHNldHRpbmdzXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJldHVybiByZXNwb25zZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgICAgICAgICAgZXJyb3I6IFwiRmFpbGVkIHRvIHNhdmUgc2V0dGluZ3NcIlxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgYmxvY2sgc3RhdGlzdGljc1xuICAgICAqL1xuICAgIGFzeW5jIGdldEJsb2NrU3RhdHMoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX0JMT0NLX1NUQVRTXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGE/Lmdsb2JhbEJsb2NrU3RhdHMpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgICAgICBibG9ja2VkVG9kYXk6IHJlc3BvbnNlLmRhdGEuZ2xvYmFsQmxvY2tTdGF0cy5ibG9ja2VkVG9kYXkgfHwgMCxcbiAgICAgICAgICAgICAgICAgICAgdG90YWxCbG9ja2VkOiByZXNwb25zZS5kYXRhLmdsb2JhbEJsb2NrU3RhdHMudG90YWxCbG9ja2VkIHx8IDBcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHsgYmxvY2tlZFRvZGF5OiAwLCB0b3RhbEJsb2NrZWQ6IDAgfTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBnZXQgYmxvY2sgc3RhdHM6JywgZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuIHsgYmxvY2tlZFRvZGF5OiAwLCB0b3RhbEJsb2NrZWQ6IDAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiB0b2FzdCBub3RpZmljYXRpb25zIGFyZSBlbmFibGVkXG4gICAgICovXG4gICAgYXN5bmMgaXNUb2FzdEVuYWJsZWQoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX1RPQVNUX0VOQUJMRURcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MgJiYgcmVzcG9uc2UuZGF0YSkge1xuICAgICAgICAgICAgICAgIHJldHVybiByZXNwb25zZS5kYXRhLnNob3dCbG9ja0NvdW50ZXIgfHwgdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogTm90aWZ5IGJhY2tncm91bmQgdGhhdCBwb3B1cCBpcyBvcGVuZWRcbiAgICAgKi9cbiAgICBhc3luYyBub3RpZnlQb3B1cE9wZW5lZCgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IFt0YWJdID0gYXdhaXQgY2hyb21lLnRhYnMucXVlcnkoeyBhY3RpdmU6IHRydWUsIGN1cnJlbnRXaW5kb3c6IHRydWUgfSk7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLlBPUFVQX09QRU5FRCxcbiAgICAgICAgICAgICAgICB0YWJJZDogdGFiPy5pZCxcbiAgICAgICAgICAgICAgICB1cmw6IHRhYj8udXJsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIC8vIElnbm9yZSBlcnJvcnMgZm9yIHRoaXMgbm9uLWNyaXRpY2FsIG9wZXJhdGlvblxuICAgICAgICB9XG4gICAgfVxufVxuLy8gRXhwb3J0IHNpbmdsZXRvbiBpbnN0YW5jZVxuZXhwb3J0IGNvbnN0IGJhY2tncm91bmRBUEkgPSBuZXcgQmFja2dyb3VuZEFQSSgpO1xuIiwiY2xhc3MgU3RhdGVNYW5hZ2VyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgICAgICAgIC8vIEV4dGVuc2lvbiBzdGF0ZVxuICAgICAgICAgICAgaXNFeHRlbnNpb25FbmFibGVkOiB0cnVlLFxuICAgICAgICAgICAgLy8gQ3VycmVudCBzaXRlIHNldHRpbmdzXG4gICAgICAgICAgICBob3N0bmFtZTogbnVsbCxcbiAgICAgICAgICAgIHNpdGVTZXR0aW5nczogbnVsbCxcbiAgICAgICAgICAgIC8vIFNpbXBsZSBtb2RlIHN0YXRlXG4gICAgICAgICAgICBpc0N1c3RvbWl6YXRpb25FbmFibGVkOiBmYWxzZSxcbiAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHRydWUsXG4gICAgICAgICAgICBhY3RpdmVUYWI6ICdibGFja2xpc3QnLFxuICAgICAgICAgICAgLy8gU3RhdHNcbiAgICAgICAgICAgIGJsb2NrZWRDb3VudDogMCxcbiAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogMCxcbiAgICAgICAgICAgIC8vIFVJIHN0YXRlXG4gICAgICAgICAgICBjdXJyZW50VmlldzogJ21haW4nLFxuICAgICAgICAgICAgaXNMb2FkaW5nOiBmYWxzZSxcbiAgICAgICAgICAgIGVycm9yOiBudWxsXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMubGlzdGVuZXJzID0gbmV3IFNldCgpO1xuICAgIH1cbiAgICBnZXRTdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuc3RhdGU7XG4gICAgfVxuICAgIHVwZGF0ZVN0YXRlKGNoYW5nZXMpIHtcbiAgICAgICAgdGhpcy5zdGF0ZSA9IHsgLi4udGhpcy5zdGF0ZSwgLi4uY2hhbmdlcyB9O1xuICAgICAgICB0aGlzLm5vdGlmeUxpc3RlbmVycygpO1xuICAgIH1cbiAgICBzZXROZXN0ZWRTdGF0ZShrZXksIHZhbHVlKSB7XG4gICAgICAgIHRoaXMuc3RhdGVba2V5XSA9IHZhbHVlO1xuICAgICAgICB0aGlzLm5vdGlmeUxpc3RlbmVycygpO1xuICAgIH1cbiAgICBzdWJzY3JpYmUobGlzdGVuZXIpIHtcbiAgICAgICAgdGhpcy5saXN0ZW5lcnMuYWRkKGxpc3RlbmVyKTtcbiAgICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMubGlzdGVuZXJzLmRlbGV0ZShsaXN0ZW5lcik7XG4gICAgICAgIH07XG4gICAgfVxuICAgIG5vdGlmeUxpc3RlbmVycygpIHtcbiAgICAgICAgdGhpcy5saXN0ZW5lcnMuZm9yRWFjaChsaXN0ZW5lciA9PiBsaXN0ZW5lcigpKTtcbiAgICB9XG4gICAgLy8gSGVscGVyIG1ldGhvZHNcbiAgICBzZXRMb2FkaW5nKGlzTG9hZGluZykge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgaXNMb2FkaW5nIH0pO1xuICAgIH1cbiAgICBzZXRFcnJvcihlcnJvcikge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgZXJyb3IgfSk7XG4gICAgfVxuICAgIHVwZGF0ZUhvc3RuYW1lKGhvc3RuYW1lKSB7XG4gICAgICAgIHRoaXMudXBkYXRlU3RhdGUoeyBob3N0bmFtZSB9KTtcbiAgICB9XG4gICAgdXBkYXRlU2l0ZVNldHRpbmdzKHNpdGVTZXR0aW5ncykge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgc2l0ZVNldHRpbmdzIH0pO1xuICAgIH1cbiAgICBzZXRBY3RpdmVUYWIodGFiKSB7XG4gICAgICAgIHRoaXMudXBkYXRlU3RhdGUoeyBhY3RpdmVUYWI6IHRhYiB9KTtcbiAgICB9XG4gICAgdG9nZ2xlQ3VzdG9taXphdGlvbihlbmFibGVkKSB7XG4gICAgICAgIHRoaXMudXBkYXRlU3RhdGUoeyBpc0N1c3RvbWl6YXRpb25FbmFibGVkOiBlbmFibGVkIH0pO1xuICAgIH1cbiAgICB1cGRhdGVTdGF0cyhibG9ja2VkQ291bnQsIHRvdGFsQmxvY2tlZCkge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgYmxvY2tlZENvdW50LCB0b3RhbEJsb2NrZWQgfSk7XG4gICAgfVxufVxuLy8gRXhwb3J0IHNpbmdsZXRvbiBpbnN0YW5jZVxuZXhwb3J0IGNvbnN0IHN0YXRlTWFuYWdlciA9IG5ldyBTdGF0ZU1hbmFnZXIoKTtcbiIsImltcG9ydCB7IHN0YXRlTWFuYWdlciB9IGZyb20gXCIuL3N0YXRlXCI7XG5leHBvcnQgY2xhc3MgVUkge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMudG9nZ2xlU3RhdHVzID0gbnVsbDtcbiAgICAgICAgdGhpcy5zZXR0aW5nc0J1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlTW9kZVNlY3Rpb24gPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGUgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0VGFiID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RDb250ZW50ID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RDb250ZW50ID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RDaGlwcyA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q2hpcHMgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dCA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlU2VuZEJ1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlU2F2ZUJ1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlUmVzZXRCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLmJsb2NrZWRDb3VudCA9IG51bGw7XG4gICAgICAgIHRoaXMudG90YWxCbG9ja2VkID0gbnVsbDtcbiAgICAgICAgLy8gU2V0dGluZ3MgcGFnZSBlbGVtZW50c1xuICAgICAgICB0aGlzLm1haW5QYWdlID0gbnVsbDtcbiAgICAgICAgdGhpcy5zZXR0aW5nc1BhZ2UgPSBudWxsO1xuICAgICAgICB0aGlzLnNldHRpbmdzQmFja0J1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NCbG9ja0NvdW50ZXJUb2dnbGUgPSBudWxsO1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveCA9IG51bGw7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5jYWNoZUVsZW1lbnRzKCk7XG4gICAgICAgIHRoaXMuc2V0dXBFdmVudExpc3RlbmVycygpO1xuICAgICAgICAvLyBTdWJzY3JpYmUgdG8gc3RhdGUgY2hhbmdlc1xuICAgICAgICBzdGF0ZU1hbmFnZXIuc3Vic2NyaWJlKCgpID0+IHRoaXMucmVuZGVyKCkpO1xuICAgIH1cbiAgICBjYWNoZUVsZW1lbnRzKCkge1xuICAgICAgICAvLyBNYWluIHBhZ2UgZWxlbWVudHNcbiAgICAgICAgdGhpcy5tYWluUGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYWluUGFnZScpO1xuICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmFibGVUb2dnbGUnKTtcbiAgICAgICAgdGhpcy50b2dnbGVTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9nZ2xlU3RhdHVzJyk7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2V0dGluZ3NCdXR0b24nKTtcbiAgICAgICAgLy8gU2ltcGxlIG1vZGUgZWxlbWVudHNcbiAgICAgICAgdGhpcy5zaW1wbGVNb2RlU2VjdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVNb2RlU2VjdGlvbicpO1xuICAgICAgICB0aGlzLnNpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZScpO1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVXaGl0ZWxpc3RUYWInKTtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlQmxhY2tsaXN0VGFiJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0Q29udGVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVXaGl0ZWxpc3RDb250ZW50Jyk7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q29udGVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVCbGFja2xpc3RDb250ZW50Jyk7XG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlV2hpdGVsaXN0Q2hpcHMnKTtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RDaGlwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVCbGFja2xpc3RDaGlwcycpO1xuICAgICAgICB0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVBZGRJdGVtSW5wdXQnKTtcbiAgICAgICAgdGhpcy5zaW1wbGVTZW5kQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZVNlbmRCdXR0b24nKTtcbiAgICAgICAgdGhpcy5zaW1wbGVTYXZlQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZVNhdmVCdXR0b24nKTtcbiAgICAgICAgdGhpcy5zaW1wbGVSZXNldEJ1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVSZXNldEJ1dHRvbicpO1xuICAgICAgICAvLyBTdGF0cyBlbGVtZW50c1xuICAgICAgICB0aGlzLmJsb2NrZWRDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdibG9ja2VkQ291bnQnKTtcbiAgICAgICAgdGhpcy50b3RhbEJsb2NrZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG90YWxCbG9ja2VkJyk7XG4gICAgICAgIC8vIFNldHRpbmdzIHBhZ2UgZWxlbWVudHNcbiAgICAgICAgdGhpcy5zZXR0aW5nc1BhZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2V0dGluZ3NQYWdlJyk7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NCYWNrQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NldHRpbmdzQmFja0J1dHRvbicpO1xuICAgICAgICB0aGlzLnNldHRpbmdzQmxvY2tDb3VudGVyVG9nZ2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NldHRpbmdzQmxvY2tDb3VudGVyVG9nZ2xlJyk7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrVGV4dGJveCcpO1xuICAgICAgICB0aGlzLmZlZWRiYWNrU2VuZEJ1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFja1NlbmRCdXR0b24nKTtcbiAgICB9XG4gICAgc2V0dXBFdmVudExpc3RlbmVycygpIHtcbiAgICAgICAgLy8gRXh0ZW5zaW9uIHRvZ2dsZVxuICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5vblRvZ2dsZUV4dGVuc2lvbikge1xuICAgICAgICAgICAgICAgIHRoaXMub25Ub2dnbGVFeHRlbnNpb24oKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFNldHRpbmdzIGJ1dHRvblxuICAgICAgICB0aGlzLnNldHRpbmdzQnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uU2V0dGluZ3NPcGVuKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vblNldHRpbmdzT3BlbigpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gU2V0dGluZ3MgYmFjayBidXR0b25cbiAgICAgICAgdGhpcy5zZXR0aW5nc0JhY2tCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMub25TZXR0aW5nc0JhY2spIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uU2V0dGluZ3NCYWNrKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBDdXN0b21pemF0aW9uIHRvZ2dsZVxuICAgICAgICB0aGlzLnNpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGU/LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIChlKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBlbmFibGVkID0gZS50YXJnZXQuY2hlY2tlZDtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uQ3VzdG9taXphdGlvblRvZ2dsZSkge1xuICAgICAgICAgICAgICAgIHRoaXMub25DdXN0b21pemF0aW9uVG9nZ2xlKGVuYWJsZWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gVGFiIHN3aXRjaGluZ1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBzdGF0ZU1hbmFnZXIuc2V0QWN0aXZlVGFiKCd3aGl0ZWxpc3QnKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0VGFiPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci5zZXRBY3RpdmVUYWIoJ2JsYWNrbGlzdCcpO1xuICAgICAgICB9KTtcbiAgICAgICAgLy8gQWRkIGl0ZW1cbiAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQ/LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXByZXNzJywgKGUpID0+IHtcbiAgICAgICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlQWRkSXRlbSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zaW1wbGVTZW5kQnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlQWRkSXRlbSgpO1xuICAgICAgICB9KTtcbiAgICAgICAgLy8gU2F2ZSBidXR0b25cbiAgICAgICAgdGhpcy5zaW1wbGVTYXZlQnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uU3VibWl0Q2hhbmdlcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgICAgICAgICAgY29uc3Qgd2hpdGVsaXN0ID0gc3RhdGUuc2l0ZVNldHRpbmdzPy5jdXN0b21XaGl0ZWxpc3QgfHwgW107XG4gICAgICAgICAgICAgICAgY29uc3QgYmxhY2tsaXN0ID0gc3RhdGUuc2l0ZVNldHRpbmdzPy5jdXN0b21CbGFja2xpc3QgfHwgW107XG4gICAgICAgICAgICAgICAgdGhpcy5vblN1Ym1pdENoYW5nZXMod2hpdGVsaXN0LCBibGFja2xpc3QpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gUmVzZXQgYnV0dG9uXG4gICAgICAgIHRoaXMuc2ltcGxlUmVzZXRCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMub25SZXNldExpc3RzKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vblJlc2V0TGlzdHMoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFNldHRpbmdzIHRvZ2dsZXNcbiAgICAgICAgdGhpcy5zZXR0aW5nc0Jsb2NrQ291bnRlclRvZ2dsZT8uYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKGUpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVuYWJsZWQgPSBlLnRhcmdldC5jaGVja2VkO1xuICAgICAgICAgICAgaWYgKHRoaXMub25CbG9ja0NvdW50ZXJUb2dnbGUpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uQmxvY2tDb3VudGVyVG9nZ2xlKGVuYWJsZWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gRmVlZGJhY2tcbiAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3g/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy51cGRhdGVGZWVkYmFja0J1dHRvbigpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5mZWVkYmFja1NlbmRCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgZmVlZGJhY2sgPSB0aGlzLmZlZWRiYWNrVGV4dGJveD8udmFsdWUudHJpbSgpO1xuICAgICAgICAgICAgaWYgKGZlZWRiYWNrICYmIHRoaXMub25GZWVkYmFja1NlbmQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uRmVlZGJhY2tTZW5kKGZlZWRiYWNrKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGhhbmRsZUFkZEl0ZW0oKSB7XG4gICAgICAgIGNvbnN0IHZhbHVlID0gdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQ/LnZhbHVlLnRyaW0oKTtcbiAgICAgICAgaWYgKHZhbHVlICYmIHRoaXMub25BZGRJdGVtKSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICAgICAgdGhpcy5vbkFkZEl0ZW0odmFsdWUsIHN0YXRlLmFjdGl2ZVRhYik7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dC52YWx1ZSA9ICcnO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJlbmRlcigpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgLy8gVXBkYXRlIHZpZXcgdmlzaWJpbGl0eVxuICAgICAgICBpZiAoc3RhdGUuY3VycmVudFZpZXcgPT09ICdtYWluJykge1xuICAgICAgICAgICAgdGhpcy5zaG93TWFpblZpZXcoKTtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIGlmIChzdGF0ZS5jdXJyZW50VmlldyA9PT0gJ3NldHRpbmdzJykge1xuICAgICAgICAgICAgdGhpcy5zaG93U2V0dGluZ3NWaWV3KCk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIGV4dGVuc2lvbiB0b2dnbGVcbiAgICAgICAgdGhpcy5yZW5kZXJFeHRlbnNpb25Ub2dnbGUoKTtcbiAgICAgICAgLy8gVXBkYXRlIHN0YXRzXG4gICAgICAgIHRoaXMucmVuZGVyU3RhdHMoKTtcbiAgICAgICAgLy8gVXBkYXRlIHNpbXBsZSBtb2RlXG4gICAgICAgIHRoaXMucmVuZGVyU2ltcGxlTW9kZSgpO1xuICAgIH1cbiAgICBzaG93TWFpblZpZXcoKSB7XG4gICAgICAgIGlmICh0aGlzLm1haW5QYWdlKVxuICAgICAgICAgICAgdGhpcy5tYWluUGFnZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgaWYgKHRoaXMuc2V0dGluZ3NQYWdlKVxuICAgICAgICAgICAgdGhpcy5zZXR0aW5nc1BhZ2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIGlmICh0aGlzLnNpbXBsZU1vZGVTZWN0aW9uKVxuICAgICAgICAgICAgdGhpcy5zaW1wbGVNb2RlU2VjdGlvbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gICAgc2hvd1NldHRpbmdzVmlldygpIHtcbiAgICAgICAgaWYgKHRoaXMubWFpblBhZ2UpXG4gICAgICAgICAgICB0aGlzLm1haW5QYWdlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICBpZiAodGhpcy5zZXR0aW5nc1BhZ2UpXG4gICAgICAgICAgICB0aGlzLnNldHRpbmdzUGFnZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgLy8gVXBkYXRlIHNldHRpbmdzIHRvZ2dsZXNcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgaWYgKHRoaXMuc2V0dGluZ3NCbG9ja0NvdW50ZXJUb2dnbGUpIHtcbiAgICAgICAgICAgIHRoaXMuc2V0dGluZ3NCbG9ja0NvdW50ZXJUb2dnbGUuY2hlY2tlZCA9IHN0YXRlLnNob3dCbG9ja0NvdW50ZXI7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyRXh0ZW5zaW9uVG9nZ2xlKCkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAodGhpcy50b2dnbGVCdXR0b24pIHtcbiAgICAgICAgICAgIGlmIChzdGF0ZS5pc0V4dGVuc2lvbkVuYWJsZWQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbi5jbGFzc0xpc3QuYWRkKCdlbmFibGVkJyk7XG4gICAgICAgICAgICAgICAgdGhpcy50b2dnbGVCdXR0b24uY2xhc3NMaXN0LnJlbW92ZSgnZGlzYWJsZWQnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uLmNsYXNzTGlzdC5yZW1vdmUoJ2VuYWJsZWQnKTtcbiAgICAgICAgICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbi5jbGFzc0xpc3QuYWRkKCdkaXNhYmxlZCcpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnRvZ2dsZVN0YXR1cykge1xuICAgICAgICAgICAgdGhpcy50b2dnbGVTdGF0dXMudGV4dENvbnRlbnQgPSBzdGF0ZS5pc0V4dGVuc2lvbkVuYWJsZWQgPyAnZW5hYmxlZCcgOiAnZGlzYWJsZWQnO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJlbmRlclN0YXRzKCkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAodGhpcy5ibG9ja2VkQ291bnQpIHtcbiAgICAgICAgICAgIHRoaXMuYmxvY2tlZENvdW50LnRleHRDb250ZW50ID0gc3RhdGUuYmxvY2tlZENvdW50LnRvU3RyaW5nKCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMudG90YWxCbG9ja2VkKSB7XG4gICAgICAgICAgICB0aGlzLnRvdGFsQmxvY2tlZC50ZXh0Q29udGVudCA9IHN0YXRlLnRvdGFsQmxvY2tlZC50b1N0cmluZygpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJlbmRlclNpbXBsZU1vZGUoKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIC8vIFVwZGF0ZSBjdXN0b21pemF0aW9uIHRvZ2dsZVxuICAgICAgICBpZiAodGhpcy5zaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlKSB7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGUuY2hlY2tlZCA9IHN0YXRlLmlzQ3VzdG9taXphdGlvbkVuYWJsZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIFVJIGJhc2VkIG9uIGN1c3RvbWl6YXRpb24gc3RhdGVcbiAgICAgICAgdGhpcy51cGRhdGVDdXN0b21pemF0aW9uU3RhdGUoc3RhdGUuaXNDdXN0b21pemF0aW9uRW5hYmxlZCk7XG4gICAgICAgIC8vIFVwZGF0ZSBhY3RpdmUgdGFiXG4gICAgICAgIHRoaXMudXBkYXRlQWN0aXZlVGFiKHN0YXRlLmFjdGl2ZVRhYik7XG4gICAgICAgIC8vIFJlbmRlciBjaGlwc1xuICAgICAgICBpZiAoc3RhdGUuc2l0ZVNldHRpbmdzKSB7XG4gICAgICAgICAgICB0aGlzLnJlbmRlckNoaXBzKHN0YXRlLnNpdGVTZXR0aW5ncyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgdXBkYXRlQ3VzdG9taXphdGlvblN0YXRlKGVuYWJsZWQpIHtcbiAgICAgICAgY29uc3QgZWxlbWVudHMgPSBbXG4gICAgICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYixcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0VGFiLFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQsXG4gICAgICAgICAgICB0aGlzLnNpbXBsZVNlbmRCdXR0b24sXG4gICAgICAgICAgICB0aGlzLnNpbXBsZVNhdmVCdXR0b24sXG4gICAgICAgICAgICB0aGlzLnNpbXBsZVJlc2V0QnV0dG9uXG4gICAgICAgIF07XG4gICAgICAgIGVsZW1lbnRzLmZvckVhY2goZWxlbWVudCA9PiB7XG4gICAgICAgICAgICBpZiAoZWxlbWVudCkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUub3BhY2l0eSA9IGVuYWJsZWQgPyAnMScgOiAnMC40JztcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLnBvaW50ZXJFdmVudHMgPSBlbmFibGVkID8gJ2F1dG8nIDogJ25vbmUnO1xuICAgICAgICAgICAgICAgIGlmIChlbGVtZW50IGluc3RhbmNlb2YgSFRNTElucHV0RWxlbWVudCB8fCBlbGVtZW50IGluc3RhbmNlb2YgSFRNTEJ1dHRvbkVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5kaXNhYmxlZCA9ICFlbmFibGVkO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIFVwZGF0ZSBjaGlwcyBjb250YWluZXIgc3RhdGVcbiAgICAgICAgY29uc3QgY2hpcENvbnRhaW5lcnMgPSBbdGhpcy5zaW1wbGVXaGl0ZWxpc3RDaGlwcywgdGhpcy5zaW1wbGVCbGFja2xpc3RDaGlwc107XG4gICAgICAgIGNoaXBDb250YWluZXJzLmZvckVhY2goY29udGFpbmVyID0+IHtcbiAgICAgICAgICAgIGlmIChjb250YWluZXIpIHtcbiAgICAgICAgICAgICAgICBjb250YWluZXIuc3R5bGUub3BhY2l0eSA9IGVuYWJsZWQgPyAnMScgOiAnMC40JztcbiAgICAgICAgICAgICAgICBjb250YWluZXIuc3R5bGUucG9pbnRlckV2ZW50cyA9IGVuYWJsZWQgPyAnYXV0bycgOiAnbm9uZSc7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBVcGRhdGUgY2hpcHMgc3RhdGVcbiAgICAgICAgY29uc3QgY2hpcHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuY2hpcCcpO1xuICAgICAgICBjaGlwcy5mb3JFYWNoKGNoaXAgPT4ge1xuICAgICAgICAgICAgY29uc3QgY2hpcEVsZW1lbnQgPSBjaGlwO1xuICAgICAgICAgICAgaWYgKGVuYWJsZWQpIHtcbiAgICAgICAgICAgICAgICBjaGlwRWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKCdkaXNhYmxlZCcpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgY2hpcEVsZW1lbnQuY2xhc3NMaXN0LmFkZCgnZGlzYWJsZWQnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuICAgIHVwZGF0ZUFjdGl2ZVRhYih0YWIpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRhYiBidXR0b25zXG4gICAgICAgIGlmICh0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYiAmJiB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYikge1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnd2hpdGVsaXN0Jyk7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICdibGFja2xpc3QnKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBVcGRhdGUgdGFiIGNvbnRlbnRcbiAgICAgICAgaWYgKHRoaXMuc2ltcGxlV2hpdGVsaXN0Q29udGVudCAmJiB0aGlzLnNpbXBsZUJsYWNrbGlzdENvbnRlbnQpIHtcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0Q29udGVudC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICd3aGl0ZWxpc3QnKTtcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q29udGVudC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0YWIgPT09ICdibGFja2xpc3QnKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBVcGRhdGUgcGxhY2Vob2xkZXJcbiAgICAgICAgaWYgKHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0KSB7XG4gICAgICAgICAgICBjb25zdCBob3N0bmFtZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpLmhvc3RuYW1lO1xuICAgICAgICAgICAgY29uc3QgZG9tYWluVGV4dCA9IGhvc3RuYW1lID8gYCBmb3IgJHtob3N0bmFtZX1gIDogJyc7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dC5wbGFjZWhvbGRlciA9IHRhYiA9PT0gJ3doaXRlbGlzdCdcbiAgICAgICAgICAgICAgICA/IGBjb250ZW50IHRvIHVuYmxvY2ske2RvbWFpblRleHR9Li4uYFxuICAgICAgICAgICAgICAgIDogYGNvbnRlbnQgdG8gYmxvY2ske2RvbWFpblRleHR9Li4uYDtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZW5kZXJDaGlwcyhzaXRlU2V0dGluZ3MpIHtcbiAgICAgICAgaWYgKHRoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMpIHtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyQ2hpcExpc3QodGhpcy5zaW1wbGVXaGl0ZWxpc3RDaGlwcywgc2l0ZVNldHRpbmdzLmN1c3RvbVdoaXRlbGlzdCwgJ3doaXRlbGlzdCcpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnNpbXBsZUJsYWNrbGlzdENoaXBzKSB7XG4gICAgICAgICAgICB0aGlzLnJlbmRlckNoaXBMaXN0KHRoaXMuc2ltcGxlQmxhY2tsaXN0Q2hpcHMsIHNpdGVTZXR0aW5ncy5jdXN0b21CbGFja2xpc3QsICdibGFja2xpc3QnKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZW5kZXJDaGlwTGlzdChjb250YWluZXIsIGl0ZW1zLCBsaXN0VHlwZSkge1xuICAgICAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIGNvbnN0IGVuYWJsZWQgPSBzdGF0ZS5pc0N1c3RvbWl6YXRpb25FbmFibGVkO1xuICAgICAgICBpdGVtcy5mb3JFYWNoKGl0ZW0gPT4ge1xuICAgICAgICAgICAgY29uc3QgY2hpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICAgICAgY2hpcC5jbGFzc05hbWUgPSBlbmFibGVkID8gJ2NoaXAnIDogJ2NoaXAgZGlzYWJsZWQnO1xuICAgICAgICAgICAgY2hpcC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaGlwLXRleHRcIj4ke3RoaXMuZXNjYXBlSHRtbChpdGVtKX08L3NwYW4+YDtcbiAgICAgICAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKHRoaXMub25SZW1vdmVJdGVtICYmIGVuYWJsZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5vblJlbW92ZUl0ZW0oaXRlbSwgbGlzdFR5cGUpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgY29udGFpbmVyLmFwcGVuZENoaWxkKGNoaXApO1xuICAgICAgICB9KTtcbiAgICB9XG4gICAgdXBkYXRlRmVlZGJhY2tCdXR0b24oKSB7XG4gICAgICAgIGlmICh0aGlzLmZlZWRiYWNrU2VuZEJ1dHRvbiAmJiB0aGlzLmZlZWRiYWNrVGV4dGJveCkge1xuICAgICAgICAgICAgY29uc3QgaGFzVGV4dCA9IHRoaXMuZmVlZGJhY2tUZXh0Ym94LnZhbHVlLnRyaW0oKS5sZW5ndGggPiAwO1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1NlbmRCdXR0b24uZGlzYWJsZWQgPSAhaGFzVGV4dDtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzZXRFeHRlbnNpb25FbmFibGVkKGVuYWJsZWQpIHtcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVN0YXRlKHsgaXNFeHRlbnNpb25FbmFibGVkOiBlbmFibGVkIH0pO1xuICAgIH1cbiAgICBzaG93RXJyb3IobWVzc2FnZSkge1xuICAgICAgICBzdGF0ZU1hbmFnZXIuc2V0RXJyb3IobWVzc2FnZSk7XG4gICAgICAgIC8vIE5vdGlmaWNhdGlvbiByZW1vdmVkIC0gZXJyb3JzIGFyZSBoYW5kbGVkIHNpbGVudGx5XG4gICAgfVxuICAgIHJlc2V0RmVlZGJhY2tGb3JtKCkge1xuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1RleHRib3gpIHtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94LnZhbHVlID0gJyc7XG4gICAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3gucGxhY2Vob2xkZXIgPSAnU2hhcmUgeW91ciB0aG91Z2h0cywgc3VnZ2VzdGlvbnMsIG9yIHJlcG9ydCBpc3N1ZXMuLi4nO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmZlZWRiYWNrU2VuZEJ1dHRvbikge1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1NlbmRCdXR0b24uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNob3dGZWVkYmFja1N1Y2Nlc3MoKSB7XG4gICAgICAgIGlmICh0aGlzLmZlZWRiYWNrVGV4dGJveCkge1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3gudmFsdWUgPSAnJztcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94LnBsYWNlaG9sZGVyID0gJ1RoYW5rcyBmb3IgdGhlIGZlZWRiYWNrISc7XG4gICAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZXNjYXBlSHRtbCh0ZXh0KSB7XG4gICAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBkaXYudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgICAgICByZXR1cm4gZGl2LmlubmVySFRNTDtcbiAgICB9XG59XG4iLCIvLyAtLS0gTWVzc2FnZSBUeXBlcyAtLS1cbmV4cG9ydCBjb25zdCBNRVNTQUdFX1RZUEVTID0ge1xuICAgIC8vIENvcmUgZXh0ZW5zaW9uIGNvbnRyb2xcbiAgICBFWFRFTlNJT05fVE9HR0xFRDogXCJFWFRFTlNJT05fVE9HR0xFRFwiLFxuICAgIERJU0FCTEU6IFwiRElTQUJMRVwiLFxuICAgIEVOQUJMRTogXCJFTkFCTEVcIixcbiAgICAvLyBHcmlkIGFuYWx5c2lzIGZsb3dcbiAgICBBTkFMWVpFX0dSSURfU1RSVUNUVVJFOiBcIkFOQUxZWkVfR1JJRF9TVFJVQ1RVUkVcIixcbiAgICBDSEVDS19BTkFMWVNJU19SRVFVSVJFRDogXCJDSEVDS19BTkFMWVNJU19SRVFVSVJFRFwiLFxuICAgIEhJREVfR1JJRF9DSElMRFJFTjogXCJISURFX0dSSURfQ0hJTERSRU5cIixcbiAgICAvLyBDb250ZW50IG1hbmFnZW1lbnRcbiAgICBDT05URU5UX0JMT0NLRUQ6IFwiQ09OVEVOVF9CTE9DS0VEXCIsXG4gICAgR1JJRF9DSElMRFJFTl9CTE9DS0VEOiBcIkdSSURfQ0hJTERSRU5fQkxPQ0tFRFwiLFxuICAgIFNUT1BfT0JTRVJWSU5HOiBcIlNUT1BfT0JTRVJWSU5HXCIsXG4gICAgVU5ISURFX0VMRU1FTlQ6IFwiVU5ISURFX0VMRU1FTlRcIixcbiAgICBSRVNUT1JFX0FMTF9FTEVNRU5UUzogXCJSRVNUT1JFX0FMTF9FTEVNRU5UU1wiLFxuICAgIEdFVF9ISURERU5fRUxFTUVOVFM6IFwiR0VUX0hJRERFTl9FTEVNRU5UU1wiLFxuICAgIC8vIFNldHRpbmdzIG1hbmFnZW1lbnQgKFNpbXBsZSBNb2RlIFVJKVxuICAgIEdFVF9TSVRFX1NFVFRJTkdTOiBcIkdFVF9TSVRFX1NFVFRJTkdTXCIsXG4gICAgVVBEQVRFX0NVU1RPTV9MSVNUUzogXCJVUERBVEVfQ1VTVE9NX0xJU1RTXCIsXG4gICAgR0VUX0NPTkZJRzogXCJHRVRfQ09ORklHXCIsXG4gICAgR0VUX1RPQVNUX0VOQUJMRUQ6IFwiR0VUX1RPQVNUX0VOQUJMRURcIixcbiAgICBHRVRfVVNFUl9TRVRUSU5HUzogXCJHRVRfVVNFUl9TRVRUSU5HU1wiLFxuICAgIFVQREFURV9VU0VSX1NFVFRJTkdTOiBcIlVQREFURV9VU0VSX1NFVFRJTkdTXCIsXG4gICAgR0VUX0VYVEVOU0lPTl9TVEFURTogXCJHRVRfRVhURU5TSU9OX1NUQVRFXCIsXG4gICAgR0VUX0JMT0NLX1NUQVRTOiBcIkdFVF9CTE9DS19TVEFUU1wiLFxuICAgIC8vIE5hdmlnYXRpb25cbiAgICBVUkxfQ0hBTkdFRDogXCJVUkxfQ0hBTkdFRFwiLFxuICAgIC8vIENvbW11bmljYXRpb25cbiAgICBQT1BVUF9PUEVORUQ6IFwiUE9QVVBfT1BFTkVEXCIsXG4gICAgLy8gRXJyb3IgaGFuZGxpbmdcbiAgICBFUlJPUjogXCJFUlJPUlwiLFxufTtcbi8vIC0tLSBJbnRlcm5hbCBFdmVudCBCdXMgRXZlbnRzIC0tLVxuZXhwb3J0IGNvbnN0IEVWRU5UUyA9IHtcbiAgICAvLyBDb25maWd1cmF0aW9uIGV2ZW50c1xuICAgIENPTkZJR19VUERBVEVEOiAnY29uZmlnOnVwZGF0ZWQnLFxuICAgIENPTkZJR19SRVNFVDogJ2NvbmZpZzpyZXNldCcsXG4gICAgLy8gR3JpZCBldmVudHNcbiAgICBHUklEU19ERVRFQ1RFRDogJ2dyaWRzOmRldGVjdGVkJyxcbiAgICBHUklEU19VUERBVEVEOiAnZ3JpZHM6dXBkYXRlZCcsXG4gICAgR1JJRF9DSElMRFJFTl9ISURERU46ICdncmlkczpjaGlsZHJlbi1oaWRkZW4nLFxuICAgIC8vIERPTSBldmVudHNcbiAgICBET01fTVVUQVRFRDogJ2RvbTptdXRhdGVkJyxcbiAgICBET01fUkVBRFk6ICdkb206cmVhZHknLFxuICAgIC8vIE5hdmlnYXRpb24gZXZlbnRzXG4gICAgTkFWSUdBVElPTl9TVEFSVDogJ25hdmlnYXRpb246c3RhcnQnLFxuICAgIE5BVklHQVRJT05fQ09NUExFVEU6ICduYXZpZ2F0aW9uOmNvbXBsZXRlJyxcbiAgICAvLyBFeHRlbnNpb24gc3RhdGUgZXZlbnRzXG4gICAgRVhURU5TSU9OX0VOQUJMRUQ6ICdleHRlbnNpb246ZW5hYmxlZCcsXG4gICAgRVhURU5TSU9OX0RJU0FCTEVEOiAnZXh0ZW5zaW9uOmRpc2FibGVkJyxcbiAgICAvLyBBbmFseXNpcyBldmVudHNcbiAgICBBTkFMWVNJU19SRVFVRVNURUQ6ICdhbmFseXNpczpyZXF1ZXN0ZWQnLFxuICAgIEFOQUxZU0lTX0NPTVBMRVRFOiAnYW5hbHlzaXM6Y29tcGxldGUnLFxuICAgIC8vIFVJIGV2ZW50c1xuICAgIE5PVElGSUNBVElPTl9TSE9XOiAnbm90aWZpY2F0aW9uOnNob3cnLFxuICAgIE5PVElGSUNBVElPTl9VUERBVEU6ICdub3RpZmljYXRpb246dXBkYXRlJyxcbiAgICBOT1RJRklDQVRJT05fSElERTogJ25vdGlmaWNhdGlvbjpoaWRlJyxcbiAgICAvLyBNZXNzYWdlIGV2ZW50c1xuICAgIE1FU1NBR0VfUkVDRUlWRUQ6ICdtZXNzYWdlOnJlY2VpdmVkJyxcbiAgICBNRVNTQUdFX1NFTlQ6ICdtZXNzYWdlOnNlbnQnLFxuICAgIC8vIEJhY2tncm91bmQtc3BlY2lmaWMgZXZlbnRzXG4gICAgU1RBVEVfQ0hBTkdFRDogJ3N0YXRlOmNoYW5nZWQnLFxufTtcbi8vIC0tLSBVSSBDb25zdGFudHMgLS0tXG5leHBvcnQgY29uc3QgSElESU5HX01FVEhPRFMgPSB7XG4gICAgRElTUExBWTogXCJkaXNwbGF5XCIsXG4gICAgSEVJR0hUOiBcImhlaWdodFwiLFxuICAgIEhJR0hMSUdIVElORzogXCJoaWdobGlnaHRpbmdcIlxufTtcbmV4cG9ydCBjb25zdCBDU1NfQ0xBU1NFUyA9IHtcbiAgICBCTFVSUkVEOiBcInRvcGF6LWVsZW1lbnQtYmx1cnJlZFwiLFxuICAgIENPTExBUFNFRDogXCJ0b3Bhei1jb2xsYXBzZWQtZWxlbWVudFwiLFxuICAgIEhJRElOR19BTklNQVRJT046IFwidG9wYXotaGlkaW5nLWFuaW1hdGlvblwiLFxuICAgIElOU1RBTlRfSElERTogXCJ0b3Bhei1pbnN0YW50LWhpZGVcIixcbiAgICBOT1RJRklDQVRJT046IFwidG9wYXotbm90aWZpY2F0aW9uXCIsXG4gICAgTk9USUZJQ0FUSU9OX1ZJU0lCTEU6IFwidG9wYXotbm90aWZpY2F0aW9uLXZpc2libGVcIixcbiAgICBOT1RJRklDQVRJT05fSElESU5HOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1oaWRpbmdcIixcbiAgICBOT1RJRklDQVRJT05fRkFERUQ6IFwidG9wYXotbm90aWZpY2F0aW9uLWZhZGVkXCIsXG4gICAgTk9USUZJQ0FUSU9OX0NPVU5URVJfUE9QOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1jb3VudGVyLXBvcFwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUjogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3JcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1JfVElUTEU6IFwidG9wYXotbm90aWZpY2F0aW9uLWVycm9yLXRpdGxlXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SX01FU1NBR0U6IFwidG9wYXotbm90aWZpY2F0aW9uLWVycm9yLW1lc3NhZ2VcIlxufTtcbmV4cG9ydCBjb25zdCBEQVRBX0FUVFJJQlVURVMgPSB7XG4gICAgQkxVUl9JRDogXCJkYXRhLXRvcGF6LWJsdXItaWRcIixcbiAgICBTVEFURTogXCJkYXRhLXRvcGF6LXN0YXRlXCJcbn07XG5leHBvcnQgY29uc3QgRUxFTUVOVF9TVEFURVMgPSB7XG4gICAgSElEREVOOiBcImhpZGRlblwiLFxuICAgIEZMQUdHRUQ6IFwiZmxhZ2dlZFwiXG59O1xuLy8gLS0tIFRpbWluZyBDb25zdGFudHMgLS0tXG5leHBvcnQgY29uc3QgVElNSU5HUyA9IHtcbiAgICBNVVRBVElPTl9ERUJPVU5DRTogNTAwLFxuICAgIEFOQUxZU0lTX1RJTUVPVVQ6IDMwMDAsXG4gICAgTk9USUZJQ0FUSU9OX0RJU1BMQVk6IDUwMDAsXG4gICAgTk9USUZJQ0FUSU9OX0ZBREU6IDI1MDAsXG4gICAgQ09VTlRFUl9BTklNQVRJT05fU0hPUlQ6IDQwMCxcbiAgICBDT1VOVEVSX0FOSU1BVElPTl9MT05HOiA4MDBcbn07XG4vLyAtLS0gR3JpZCBEZXRlY3Rpb24gQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IEdSSURfVkFMSURBVElPTiA9IHtcbiAgICBNSU5fQ0hJTERSRU46IDIsXG4gICAgTUlOX1RFWFRfTEVOR1RIOiAxMCxcbiAgICBNSU5fU0lNSUxBUl9JVEVNUzogMyxcbiAgICBNQVhfQ0FSRF9ERVBUSDogMTUsXG4gICAgQ0xVU1RFUl9TQ09SRV9DQVA6IDEwLFxuICAgIFZJRVdQT1JUX1dJRFRIX1RIUkVTSE9MRDogMC45XG59O1xuLy8gLS0tIERPTSBFbGVtZW50cyB0byBJZ25vcmUgLS0tXG5leHBvcnQgY29uc3QgSEFSRENPREVEX1RBR1NfVE9fSUdOT1JFID0gbmV3IFNldChbXG4gICAgXCJTQ1JJUFRcIiwgXCJTVFlMRVwiLCBcIkxJTktcIiwgXCJOT1NDUklQVFwiLCBcIk1FVEFcIiwgXCJUSVRMRVwiXG5dKTtcbmV4cG9ydCBjb25zdCBTSU1QTEVfQ09OVEVOVF9UQUdTID0gbmV3IFNldChbXG4gICAgXCJQXCIsIFwiU1BBTlwiLCBcIkFcIiwgXCJMSVwiLCBcIkgxXCIsIFwiSDJcIiwgXCJIM1wiLCBcIkg0XCIsIFwiSDVcIiwgXCJINlwiLFxuICAgIFwiRU1cIiwgXCJTVFJPTkdcIiwgXCJJXCIsIFwiQlwiLCBcIlVcIiwgXCJTVUJcIiwgXCJTVVBcIiwgXCJDT0RFXCIsIFwiSU1HXCJcbl0pO1xuLy8gLS0tIFN0b3JhZ2UgS2V5cyAtLS1cbmV4cG9ydCBjb25zdCBTVE9SQUdFX0tFWVMgPSB7XG4gICAgRVhURU5TSU9OX0VOQUJMRUQ6IFwidG9wYXpfZXh0ZW5zaW9uRW5hYmxlZFwiLFxuICAgIFBST0ZJTEVTOiBcInRvcGF6X3Byb2ZpbGVzXCIsXG4gICAgVkVSU0lPTjogXCJ0b3Bhel92ZXJzaW9uXCIsXG59O1xuLy8gLS0tIERlZmF1bHQgUHJvZmlsZXMgLS0tXG5leHBvcnQgY29uc3QgREVGQVVMVF9QUk9GSUxFUyA9IFtcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIllvdVR1YmUgRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImNsaWNrYmFpdFwiLCBcInNob3J0c1wiLCBcInlvdXR1YmUgc2hvcnRzXCIsIFwiZHJhbWFcIiwgXCJwcmFua3NcIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1wieW91dHViZS5jb21cIl0sXG4gICAgfSxcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIlR3aXR0ZXIgRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcInBvbGl0aWNzXCIsIFwiZHJhbWFcIiwgXCJvdXRyYWdlXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInR3aXR0ZXIuY29tXCIsIFwieC5jb21cIl0sXG4gICAgfSxcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIkxpbmtlZEluIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJpbmZsdWVuY2VyXCIsIFwidGhvdWdodCBsZWFkZXJcIiwgXCJodW1ibGUgYnJhZ1wiLCBcInNlbGYtcHJvbW90aW9uXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcImxpbmtlZGluLmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiUmVkZGl0IERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJkcmFtYVwiLCBcInJhbnRcIiwgXCJ1bnBvcHVsYXIgb3BpbmlvblwiLCBcIm5zZndcIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1wicmVkZGl0LmNvbVwiXSxcbiAgICB9LFxuXTtcbiIsIi8vIFRoZSBtb2R1bGUgY2FjaGVcbnZhciBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX18gPSB7fTtcblxuLy8gVGhlIHJlcXVpcmUgZnVuY3Rpb25cbmZ1bmN0aW9uIF9fd2VicGFja19yZXF1aXJlX18obW9kdWxlSWQpIHtcblx0Ly8gQ2hlY2sgaWYgbW9kdWxlIGlzIGluIGNhY2hlXG5cdHZhciBjYWNoZWRNb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdO1xuXHRpZiAoY2FjaGVkTW9kdWxlICE9PSB1bmRlZmluZWQpIHtcblx0XHRyZXR1cm4gY2FjaGVkTW9kdWxlLmV4cG9ydHM7XG5cdH1cblx0Ly8gQ3JlYXRlIGEgbmV3IG1vZHVsZSAoYW5kIHB1dCBpdCBpbnRvIHRoZSBjYWNoZSlcblx0dmFyIG1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF0gPSB7XG5cdFx0Ly8gbm8gbW9kdWxlLmlkIG5lZWRlZFxuXHRcdC8vIG5vIG1vZHVsZS5sb2FkZWQgbmVlZGVkXG5cdFx0ZXhwb3J0czoge31cblx0fTtcblxuXHQvLyBFeGVjdXRlIHRoZSBtb2R1bGUgZnVuY3Rpb25cblx0X193ZWJwYWNrX21vZHVsZXNfX1ttb2R1bGVJZF0obW9kdWxlLCBtb2R1bGUuZXhwb3J0cywgX193ZWJwYWNrX3JlcXVpcmVfXyk7XG5cblx0Ly8gUmV0dXJuIHRoZSBleHBvcnRzIG9mIHRoZSBtb2R1bGVcblx0cmV0dXJuIG1vZHVsZS5leHBvcnRzO1xufVxuXG4iLCIvLyBkZWZpbmUgZ2V0dGVyIGZ1bmN0aW9ucyBmb3IgaGFybW9ueSBleHBvcnRzXG5fX3dlYnBhY2tfcmVxdWlyZV9fLmQgPSAoZXhwb3J0cywgZGVmaW5pdGlvbikgPT4ge1xuXHRmb3IodmFyIGtleSBpbiBkZWZpbml0aW9uKSB7XG5cdFx0aWYoX193ZWJwYWNrX3JlcXVpcmVfXy5vKGRlZmluaXRpb24sIGtleSkgJiYgIV9fd2VicGFja19yZXF1aXJlX18ubyhleHBvcnRzLCBrZXkpKSB7XG5cdFx0XHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywga2V5LCB7IGVudW1lcmFibGU6IHRydWUsIGdldDogZGVmaW5pdGlvbltrZXldIH0pO1xuXHRcdH1cblx0fVxufTsiLCJfX3dlYnBhY2tfcmVxdWlyZV9fLm8gPSAob2JqLCBwcm9wKSA9PiAoT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKG9iaiwgcHJvcCkpIiwiLy8gZGVmaW5lIF9fZXNNb2R1bGUgb24gZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5yID0gKGV4cG9ydHMpID0+IHtcblx0aWYodHlwZW9mIFN5bWJvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgU3ltYm9sLnRvU3RyaW5nVGFnKSB7XG5cdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIFN5bWJvbC50b1N0cmluZ1RhZywgeyB2YWx1ZTogJ01vZHVsZScgfSk7XG5cdH1cblx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsICdfX2VzTW9kdWxlJywgeyB2YWx1ZTogdHJ1ZSB9KTtcbn07IiwiaW1wb3J0IHsgYmFja2dyb3VuZEFQSSB9IGZyb20gXCIuL2JhY2tncm91bmQtYXBpXCI7XG5pbXBvcnQgeyBVSSB9IGZyb20gXCIuL3VpXCI7XG5pbXBvcnQgeyBzdGF0ZU1hbmFnZXIgfSBmcm9tIFwiLi9zdGF0ZVwiO1xuY2xhc3MgUG9wdXBDb250cm9sbGVyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5hcGkgPSBiYWNrZ3JvdW5kQVBJO1xuICAgICAgICB0aGlzLnVpID0gbmV3IFVJKCk7XG4gICAgICAgIHRoaXMuaW5pdGlhbGl6ZSgpO1xuICAgIH1cbiAgICBhc3luYyBpbml0aWFsaXplKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gU2V0IHZlcnNpb24gbnVtYmVyXG4gICAgICAgICAgICB0aGlzLnNldFZlcnNpb25OdW1iZXIoKTtcbiAgICAgICAgICAgIC8vIFNldHVwIGV2ZW50IGhhbmRsZXJzXG4gICAgICAgICAgICB0aGlzLnNldHVwVUlFdmVudEhhbmRsZXJzKCk7XG4gICAgICAgICAgICAvLyBTZXR1cCBtZXNzYWdlIGxpc3RlbmVyc1xuICAgICAgICAgICAgdGhpcy5zZXR1cE1lc3NhZ2VMaXN0ZW5lcnMoKTtcbiAgICAgICAgICAgIC8vIExvYWQgaW5pdGlhbCBkYXRhXG4gICAgICAgICAgICBhd2FpdCB0aGlzLmxvYWRDdXJyZW50VGFiKCk7XG4gICAgICAgICAgICAvLyBMb2FkIHN0YXRzIGZpcnN0IHRvIHNob3cgdGhlbSBpbW1lZGlhdGVseVxuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkQmxvY2tTdGF0cygpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkSW5pdGlhbERhdGEoKTtcbiAgICAgICAgICAgIC8vIE5vdGlmeSBiYWNrZ3JvdW5kIHRoYXQgcG9wdXAgaXMgb3BlbmVkXG4gICAgICAgICAgICBhd2FpdCB0aGlzLmFwaS5ub3RpZnlQb3B1cE9wZW5lZCgpO1xuICAgICAgICAgICAgLy8gSW5pdGlhbCByZW5kZXJcbiAgICAgICAgICAgIHRoaXMudWkucmVuZGVyKCk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gaW5pdGlhbGl6ZSBwb3B1cDonLCBlcnJvcik7XG4gICAgICAgICAgICB0aGlzLnVpLnNob3dFcnJvcignRmFpbGVkIHRvIGluaXRpYWxpemUgZXh0ZW5zaW9uJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgc2V0VmVyc2lvbk51bWJlcigpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IG1hbmlmZXN0RGF0YSA9IGNocm9tZS5ydW50aW1lLmdldE1hbmlmZXN0KCk7XG4gICAgICAgICAgICBjb25zdCB2ZXJzaW9uRWxlbWVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJzaW9uTnVtYmVyJyk7XG4gICAgICAgICAgICBpZiAodmVyc2lvbkVsZW1lbnQgJiYgbWFuaWZlc3REYXRhLnZlcnNpb24pIHtcbiAgICAgICAgICAgICAgICB2ZXJzaW9uRWxlbWVudC50ZXh0Q29udGVudCA9IGB2JHttYW5pZmVzdERhdGEudmVyc2lvbn1gO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHNldCB2ZXJzaW9uIG51bWJlcjonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgbG9hZEN1cnJlbnRUYWIoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBbdGFiXSA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHsgYWN0aXZlOiB0cnVlLCBjdXJyZW50V2luZG93OiB0cnVlIH0pO1xuICAgICAgICAgICAgaWYgKHRhYj8udXJsKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBuZXcgVVJMKHRhYi51cmwpLmhvc3RuYW1lLnJlcGxhY2UoJ3d3dy4nLCAnJyk7XG4gICAgICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZUhvc3RuYW1lKGhvc3RuYW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBnZXQgY3VycmVudCB0YWI6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNldHVwVUlFdmVudEhhbmRsZXJzKCkge1xuICAgICAgICAvLyBFeHRlbnNpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMudWkub25Ub2dnbGVFeHRlbnNpb24gPSB0aGlzLmhhbmRsZVRvZ2dsZUV4dGVuc2lvbi5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBTdWJtaXQgY2hhbmdlc1xuICAgICAgICB0aGlzLnVpLm9uU3VibWl0Q2hhbmdlcyA9IHRoaXMuaGFuZGxlU3VibWl0Q2hhbmdlcy5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBBZGQvcmVtb3ZlIGl0ZW1zXG4gICAgICAgIHRoaXMudWkub25BZGRJdGVtID0gdGhpcy5oYW5kbGVBZGRJdGVtLmJpbmQodGhpcyk7XG4gICAgICAgIHRoaXMudWkub25SZW1vdmVJdGVtID0gdGhpcy5oYW5kbGVSZW1vdmVJdGVtLmJpbmQodGhpcyk7XG4gICAgICAgIC8vIFJlc2V0IGxpc3RzXG4gICAgICAgIHRoaXMudWkub25SZXNldExpc3RzID0gdGhpcy5oYW5kbGVSZXNldExpc3RzLmJpbmQodGhpcyk7XG4gICAgICAgIC8vIEN1c3RvbWl6YXRpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMudWkub25DdXN0b21pemF0aW9uVG9nZ2xlID0gdGhpcy5oYW5kbGVDdXN0b21pemF0aW9uVG9nZ2xlLmJpbmQodGhpcyk7XG4gICAgICAgIC8vIFNldHRpbmdzXG4gICAgICAgIHRoaXMudWkub25TZXR0aW5nc09wZW4gPSB0aGlzLmhhbmRsZVNldHRpbmdzT3Blbi5iaW5kKHRoaXMpO1xuICAgICAgICB0aGlzLnVpLm9uU2V0dGluZ3NCYWNrID0gdGhpcy5oYW5kbGVTZXR0aW5nc0JhY2suYmluZCh0aGlzKTtcbiAgICAgICAgdGhpcy51aS5vbkJsb2NrQ291bnRlclRvZ2dsZSA9IHRoaXMuaGFuZGxlQmxvY2tDb3VudGVyVG9nZ2xlLmJpbmQodGhpcyk7XG4gICAgICAgIHRoaXMudWkub25GZWVkYmFja1NlbmQgPSB0aGlzLmhhbmRsZUZlZWRiYWNrU2VuZC5iaW5kKHRoaXMpO1xuICAgIH1cbiAgICBhc3luYyBsb2FkSW5pdGlhbERhdGEoKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci5zZXRMb2FkaW5nKHRydWUpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gTG9hZCB1c2VyIHNldHRpbmdzXG4gICAgICAgICAgICBjb25zdCBzZXR0aW5ncyA9IGF3YWl0IHRoaXMuYXBpLmxvYWRVc2VyU2V0dGluZ3MoKTtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7XG4gICAgICAgICAgICAgICAgaXNFeHRlbnNpb25FbmFibGVkOiBzZXR0aW5ncy5leHRlbnNpb25FbmFibGVkLFxuICAgICAgICAgICAgICAgIGlzQ3VzdG9taXphdGlvbkVuYWJsZWQ6IHNldHRpbmdzLmN1c3RvbWl6YXRpb25Ub2dnbGUsXG4gICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogc2V0dGluZ3Muc2hvd0Jsb2NrQ291bnRlclxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBMb2FkIHNpdGUgc2V0dGluZ3NcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZFNpdGVTZXR0aW5ncygpO1xuICAgICAgICAgICAgLy8gTG9hZCBibG9jayBzdGF0c1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkQmxvY2tTdGF0cygpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgaW5pdGlhbCBkYXRhOicsIGVycm9yKTtcbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0Vycm9yKCdGYWlsZWQgdG8gbG9hZCBzZXR0aW5ncycpO1xuICAgICAgICB9XG4gICAgICAgIGZpbmFsbHkge1xuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnNldExvYWRpbmcoZmFsc2UpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGxvYWRTaXRlU2V0dGluZ3MoKSB7XG4gICAgICAgIGNvbnN0IGhvc3RuYW1lID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCkuaG9zdG5hbWU7XG4gICAgICAgIGlmICghaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzaXRlU2V0dGluZ3MgPSBhd2FpdCB0aGlzLmFwaS5nZXRTaXRlU2V0dGluZ3MoaG9zdG5hbWUpO1xuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVNpdGVTZXR0aW5ncyhzaXRlU2V0dGluZ3MpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgc2l0ZSBzZXR0aW5nczonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgbG9hZEJsb2NrU3RhdHMoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0cyA9IGF3YWl0IHRoaXMuYXBpLmdldEJsb2NrU3RhdHMoKTtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0cyhzdGF0cy5ibG9ja2VkVG9kYXksIHN0YXRzLnRvdGFsQmxvY2tlZCk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gbG9hZCBibG9jayBzdGF0czonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlVG9nZ2xlRXh0ZW5zaW9uKCkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBjb25zdCBuZXdFbmFibGVkID0gIXN0YXRlLmlzRXh0ZW5zaW9uRW5hYmxlZDtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkudG9nZ2xlRXh0ZW5zaW9uKG5ld0VuYWJsZWQpO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICBzdGF0ZU1hbmFnZXIudXBkYXRlU3RhdGUoeyBpc0V4dGVuc2lvbkVuYWJsZWQ6IG5ld0VuYWJsZWQgfSk7XG4gICAgICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKFxuICAgICAgICAgICAgICAgIC8vICAgYEV4dGVuc2lvbiAke25ld0VuYWJsZWQgPyAnZW5hYmxlZCcgOiAnZGlzYWJsZWQnfWAsXG4gICAgICAgICAgICAgICAgLy8gICAnc3VjY2VzcydcbiAgICAgICAgICAgICAgICAvLyApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKHJlc3BvbnNlLmVycm9yIHx8ICdGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvbicpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byB0b2dnbGUgZXh0ZW5zaW9uJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlU3VibWl0Q2hhbmdlcyh3aGl0ZWxpc3QsIGJsYWNrbGlzdCkge1xuICAgICAgICBjb25zdCBob3N0bmFtZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpLmhvc3RuYW1lO1xuICAgICAgICBpZiAoIWhvc3RuYW1lKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLmFwaS51cGRhdGVDdXN0b21MaXN0cyhob3N0bmFtZSwgd2hpdGVsaXN0LCBibGFja2xpc3QpO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLmxvYWRTaXRlU2V0dGluZ3MoKTtcbiAgICAgICAgICAgICAgICAvLyB0aGlzLnVpLnNob3dOb3RpZmljYXRpb24oJ0NoYW5nZXMgc2F2ZWQgc3VjY2Vzc2Z1bGx5JywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihyZXNwb25zZS5lcnJvciB8fCAnRmFpbGVkIHRvIHNhdmUgY2hhbmdlcycpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byBzYXZlIGNoYW5nZXMnKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVBZGRJdGVtKHZhbHVlLCBsaXN0VHlwZSkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAoIXN0YXRlLnNpdGVTZXR0aW5ncyB8fCAhc3RhdGUuaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IHsgc2l0ZVNldHRpbmdzIH0gPSBzdGF0ZTtcbiAgICAgICAgY29uc3QgbmV3V2hpdGVsaXN0ID0gWy4uLnNpdGVTZXR0aW5ncy5jdXN0b21XaGl0ZWxpc3RdO1xuICAgICAgICBjb25zdCBuZXdCbGFja2xpc3QgPSBbLi4uc2l0ZVNldHRpbmdzLmN1c3RvbUJsYWNrbGlzdF07XG4gICAgICAgIGlmIChsaXN0VHlwZSA9PT0gJ3doaXRlbGlzdCcpIHtcbiAgICAgICAgICAgIGlmICghbmV3V2hpdGVsaXN0LmluY2x1ZGVzKHZhbHVlKSkge1xuICAgICAgICAgICAgICAgIG5ld1doaXRlbGlzdC5wdXNoKHZhbHVlKTtcbiAgICAgICAgICAgICAgICAvLyBSZW1vdmUgZnJvbSBibGFja2xpc3QgaWYgZXhpc3RzXG4gICAgICAgICAgICAgICAgY29uc3QgYmxhY2tsaXN0SW5kZXggPSBuZXdCbGFja2xpc3QuaW5kZXhPZih2YWx1ZSk7XG4gICAgICAgICAgICAgICAgaWYgKGJsYWNrbGlzdEluZGV4ID4gLTEpIHtcbiAgICAgICAgICAgICAgICAgICAgbmV3QmxhY2tsaXN0LnNwbGljZShibGFja2xpc3RJbmRleCwgMSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgaWYgKCFuZXdCbGFja2xpc3QuaW5jbHVkZXModmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgbmV3QmxhY2tsaXN0LnB1c2godmFsdWUpO1xuICAgICAgICAgICAgICAgIC8vIFJlbW92ZSBmcm9tIHdoaXRlbGlzdCBpZiBleGlzdHNcbiAgICAgICAgICAgICAgICBjb25zdCB3aGl0ZWxpc3RJbmRleCA9IG5ld1doaXRlbGlzdC5pbmRleE9mKHZhbHVlKTtcbiAgICAgICAgICAgICAgICBpZiAod2hpdGVsaXN0SW5kZXggPiAtMSkge1xuICAgICAgICAgICAgICAgICAgICBuZXdXaGl0ZWxpc3Quc3BsaWNlKHdoaXRlbGlzdEluZGV4LCAxKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIHN0YXRlIGFuZCBzYXZlXG4gICAgICAgIGF3YWl0IHRoaXMuaGFuZGxlU3VibWl0Q2hhbmdlcyhuZXdXaGl0ZWxpc3QsIG5ld0JsYWNrbGlzdCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVJlbW92ZUl0ZW0odmFsdWUsIGxpc3RUeXBlKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIGlmICghc3RhdGUuc2l0ZVNldHRpbmdzIHx8ICFzdGF0ZS5ob3N0bmFtZSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3QgeyBzaXRlU2V0dGluZ3MgfSA9IHN0YXRlO1xuICAgICAgICBjb25zdCBuZXdXaGl0ZWxpc3QgPSBzaXRlU2V0dGluZ3MuY3VzdG9tV2hpdGVsaXN0LmZpbHRlcihpdGVtID0+IGl0ZW0gIT09IHZhbHVlKTtcbiAgICAgICAgY29uc3QgbmV3QmxhY2tsaXN0ID0gc2l0ZVNldHRpbmdzLmN1c3RvbUJsYWNrbGlzdC5maWx0ZXIoaXRlbSA9PiBpdGVtICE9PSB2YWx1ZSk7XG4gICAgICAgIC8vIFVwZGF0ZSBzdGF0ZSBhbmQgc2F2ZVxuICAgICAgICBhd2FpdCB0aGlzLmhhbmRsZVN1Ym1pdENoYW5nZXMobmV3V2hpdGVsaXN0LCBuZXdCbGFja2xpc3QpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVSZXNldExpc3RzKCkge1xuICAgICAgICBjb25zdCBjb25maXJtZWQgPSB3aW5kb3cuY29uZmlybSgnQXJlIHlvdSBzdXJlIHlvdSB3YW50IHRvIHJlc2V0IGFsbCBjdXN0b20gd2hpdGVsaXN0IGFuZCBibGFja2xpc3QgaXRlbXM/IFRoaXMgYWN0aW9uIGNhbm5vdCBiZSB1bmRvbmUuJyk7XG4gICAgICAgIGlmIChjb25maXJtZWQpIHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuaGFuZGxlU3VibWl0Q2hhbmdlcyhbXSwgW10pO1xuICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKCdMaXN0cyBoYXZlIGJlZW4gcmVzZXQnLCAnc3VjY2VzcycpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUN1c3RvbWl6YXRpb25Ub2dnbGUoZW5hYmxlZCkge1xuICAgICAgICBzdGF0ZU1hbmFnZXIudG9nZ2xlQ3VzdG9taXphdGlvbihlbmFibGVkKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkuc2F2ZVVzZXJTZXR0aW5ncyh7IGN1c3RvbWl6YXRpb25Ub2dnbGU6IGVuYWJsZWQgfSk7XG4gICAgICAgICAgICBpZiAoIXJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IocmVzcG9uc2UuZXJyb3IgfHwgJ0ZhaWxlZCB0byBzYXZlIHNldHRpbmcnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIC8vIFJldmVydCBvbiBlcnJvclxuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnRvZ2dsZUN1c3RvbWl6YXRpb24oIWVuYWJsZWQpO1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byBzYXZlIGN1c3RvbWl6YXRpb24gc2V0dGluZycpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGhhbmRsZVNldHRpbmdzT3BlbigpIHtcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVN0YXRlKHsgY3VycmVudFZpZXc6ICdzZXR0aW5ncycgfSk7XG4gICAgICAgIHRoaXMudWkucmVzZXRGZWVkYmFja0Zvcm0oKTtcbiAgICAgICAgLy8gRm9yY2UgVUkgcmVuZGVyIHRvIGVuc3VyZSB2aWV3IGNoYW5nZSBpcyBhcHBsaWVkXG4gICAgICAgIHRoaXMudWkucmVuZGVyKCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVNldHRpbmdzQmFjaygpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIFNhdmUgc2V0dGluZ3NcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkuc2F2ZVVzZXJTZXR0aW5ncyh7XG4gICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogc3RhdGUuc2hvd0Jsb2NrQ291bnRlclxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2Vzcykge1xuICAgICAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbignU2V0dGluZ3Mgc2F2ZWQnLCAnc3VjY2VzcycpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHNhdmUgc2V0dGluZ3M6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgICAgIC8vIFJldHVybiB0byBtYWluIHZpZXdcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVN0YXRlKHsgY3VycmVudFZpZXc6ICdtYWluJyB9KTtcbiAgICAgICAgLy8gRm9yY2UgVUkgcmVuZGVyIHRvIGVuc3VyZSB2aWV3IGNoYW5nZSBpcyBhcHBsaWVkXG4gICAgICAgIHRoaXMudWkucmVuZGVyKCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUJsb2NrQ291bnRlclRvZ2dsZShlbmFibGVkKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IHNob3dCbG9ja0NvdW50ZXI6IGVuYWJsZWQgfSk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUZlZWRiYWNrU2VuZChmZWVkYmFjaykge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gR2V0IHZpc2l0b3IgSUQgZnJvbSBzdG9yYWdlXG4gICAgICAgICAgICBjb25zdCBzdG9yYWdlUmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFsndG9wYXpfdmlzaXRvcl9pZCddKTtcbiAgICAgICAgICAgIGNvbnN0IHZpc2l0b3JJZCA9IHN0b3JhZ2VSZXN1bHQudG9wYXpfdmlzaXRvcl9pZCB8fCAndW5rbm93bic7XG4gICAgICAgICAgICAvLyBTZW5kIGZlZWRiYWNrIHRvIERpc2NvcmQgd2ViaG9va1xuICAgICAgICAgICAgY29uc3Qgd2ViaG9va1VybCA9ICdodHRwczovL2Rpc2NvcmQuY29tL2FwaS93ZWJob29rcy8xMzk3OTQ4NjExNTAwNzA3OTIxL0xLaXB3LU5oLTlzVVRqX2hZajlJUWZmTzdSREFmR1lIdVplUWYxbUxVZ184amk1MkROSEswR0g5SDlzX3B0dEVlSWRNJztcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2god2ViaG9va1VybCwge1xuICAgICAgICAgICAgICAgIG1ldGhvZDogJ1BPU1QnLFxuICAgICAgICAgICAgICAgIGhlYWRlcnM6IHtcbiAgICAgICAgICAgICAgICAgICAgJ0NvbnRlbnQtVHlwZSc6ICdhcHBsaWNhdGlvbi9qc29uJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHtcbiAgICAgICAgICAgICAgICAgICAgY29udGVudDogYFxcYCR7dmlzaXRvcklkfVxcYFxcblxcbiR7ZmVlZGJhY2t9YFxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmICghcmVzcG9uc2Uub2spIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEZhaWxlZCB0byBzZW5kIGZlZWRiYWNrOiAke3Jlc3BvbnNlLnN0YXR1c31gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrU3VjY2VzcygpO1xuICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKCdUaGFua3MgZm9yIHlvdXIgZmVlZGJhY2shJywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBzZW5kIGZlZWRiYWNrOicsIGVycm9yKTtcbiAgICAgICAgICAgIC8vIFN0aWxsIHNob3cgc3VjY2VzcyB0byB1c2VyXG4gICAgICAgICAgICB0aGlzLnVpLnNob3dGZWVkYmFja1N1Y2Nlc3MoKTtcbiAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbignVGhhbmtzIGZvciB5b3VyIGZlZWRiYWNrIScsICdzdWNjZXNzJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgc2V0dXBNZXNzYWdlTGlzdGVuZXJzKCkge1xuICAgICAgICAvLyBDdXJyZW50bHkgbm8gbWVzc2FnZSBsaXN0ZW5lcnMgbmVlZGVkXG4gICAgICAgIC8vIENhbiBiZSBleHRlbmRlZCBpbiB0aGUgZnV0dXJlIGlmIG5lZWRlZFxuICAgIH1cbiAgICBhc3luYyBpc0N1cnJlbnRTaXRlQWxsb3dlZCgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IFt0YWJdID0gYXdhaXQgY2hyb21lLnRhYnMucXVlcnkoeyBhY3RpdmU6IHRydWUsIGN1cnJlbnRXaW5kb3c6IHRydWUgfSk7XG4gICAgICAgICAgICBpZiAoIXRhYj8udXJsKVxuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIGNvbnN0IHVybCA9IG5ldyBVUkwodGFiLnVybCk7XG4gICAgICAgICAgICBjb25zdCBob3N0bmFtZSA9IHVybC5ob3N0bmFtZS50b0xvd2VyQ2FzZSgpLnJlcGxhY2UoL153d3dcXC4vLCAnJyk7XG4gICAgICAgICAgICAvLyBMaXN0IG9mIGFsbG93ZWQgZXh0ZW5zaW9uIHNpdGVzXG4gICAgICAgICAgICBjb25zdCBhbGxvd2VkU2l0ZXMgPSBbJ3lvdXR1YmUuY29tJywgJ3R3aXR0ZXIuY29tJywgJ3guY29tJywgJ2xpbmtlZGluLmNvbScsICdyZWRkaXQuY29tJ107XG4gICAgICAgICAgICByZXR1cm4gYWxsb3dlZFNpdGVzLnNvbWUoc2l0ZSA9PiB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGhvc3RuYW1lID09PSBzaXRlIHx8IGhvc3RuYW1lLmVuZHNXaXRoKCcuJyArIHNpdGUpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICB9XG59XG4vLyBJbml0aWFsaXplIHBvcHVwIHdoZW4gRE9NIGlzIHJlYWR5XG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgICAgICAgbmV3IFBvcHVwQ29udHJvbGxlcigpO1xuICAgIH0pO1xufVxuZWxzZSB7XG4gICAgbmV3IFBvcHVwQ29udHJvbGxlcigpO1xufVxuIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9