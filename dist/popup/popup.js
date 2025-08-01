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
    hasActiveProfile() {
        const { siteSettings } = this.state;
        if (!siteSettings)
            return false;
        // A site has an active profile if it has any default whitelist or blacklist items
        // (custom lists can be empty for a valid profile)
        return siteSettings.defaultWhitelist.length > 0 || siteSettings.defaultBlacklist.length > 0;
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
            // Only allow toggle if profile exists
            if (!_state__WEBPACK_IMPORTED_MODULE_0__.stateManager.hasActiveProfile()) {
                e.preventDefault();
                e.target.checked = false;
                return;
            }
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
        const hasProfile = _state__WEBPACK_IMPORTED_MODULE_0__.stateManager.hasActiveProfile();
        // Update customization toggle
        if (this.simpleCustomizationToggle) {
            this.simpleCustomizationToggle.checked = state.isCustomizationEnabled && hasProfile;
            this.simpleCustomizationToggle.disabled = !hasProfile;
            // Update toggle visual state
            const toggleContainer = this.simpleCustomizationToggle.closest('.customization-toggle-container');
            if (toggleContainer) {
                toggleContainer.style.opacity = hasProfile ? '1' : '0.4';
            }
        }
        // Show/hide no profile message
        this.updateNoProfileMessage(hasProfile);
        // Update UI based on customization state AND profile availability
        this.updateCustomizationState(state.isCustomizationEnabled && hasProfile);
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
    updateNoProfileMessage(hasProfile) {
        // Find or create the no-profile message element
        let messageElement = document.getElementById('noProfileMessage');
        if (!hasProfile) {
            if (!messageElement) {
                // Create the message element if it doesn't exist
                messageElement = document.createElement('div');
                messageElement.id = 'noProfileMessage';
                messageElement.style.cssText = `
          text-align: center;
          color: #999;
          font-size: 11px;
          padding: 20px 10px;
          line-height: 1.4;
        `;
                messageElement.innerHTML = `
          <div style="margin-bottom: 8px; font-weight: 600;">This site is not supported</div>
          <div>Topaz is only available on YouTube, Twitter/X, LinkedIn, and Reddit</div>
        `;
                // Insert it after the customization toggle container
                const toggleContainer = this.simpleCustomizationToggle?.closest('.customization-toggle-container');
                if (toggleContainer && toggleContainer.parentNode) {
                    toggleContainer.parentNode.insertBefore(messageElement, toggleContainer.nextSibling);
                }
            }
            messageElement.style.display = 'block';
            // Hide the tabs and content when no profile
            if (this.simpleWhitelistTab?.parentElement) {
                this.simpleWhitelistTab.parentElement.style.display = 'none';
            }
            const tabContent = document.querySelector('.tab-content');
            if (tabContent) {
                tabContent.style.display = 'none';
            }
            const addItemContainer = document.querySelector('.add-item-container');
            if (addItemContainer) {
                addItemContainer.style.display = 'none';
            }
        }
        else {
            // Hide the message and show normal content
            if (messageElement) {
                messageElement.style.display = 'none';
            }
            // Show the tabs and content when profile exists
            if (this.simpleWhitelistTab?.parentElement) {
                this.simpleWhitelistTab.parentElement.style.display = 'flex';
            }
            const tabContent = document.querySelector('.tab-content');
            if (tabContent) {
                tabContent.style.display = 'flex';
            }
            const addItemContainer = document.querySelector('.add-item-container');
            if (addItemContainer) {
                addItemContainer.style.display = 'flex';
            }
        }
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
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ../shared/constants */ "./src/shared/constants.ts");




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
                showBlockCounter: settings.showBlockCounter
                // Don't set isCustomizationEnabled here - wait until we know if the site is supported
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
            // If no profile exists (empty default lists), ensure customization is disabled in UI
            // but don't change the user's saved preference
            if (!_state__WEBPACK_IMPORTED_MODULE_2__.stateManager.hasActiveProfile()) {
                // Just update the UI state, don't save this as a preference
                _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ isCustomizationEnabled: false });
            }
            else {
                // Site has a profile, apply the user's saved preference
                const settings = await this.api.loadUserSettings();
                _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ isCustomizationEnabled: settings.customizationToggle });
            }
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
        // Don't allow enabling customization if no profile exists
        if (!_state__WEBPACK_IMPORTED_MODULE_2__.stateManager.hasActiveProfile()) {
            // Reset the toggle in the UI
            _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.updateState({ isCustomizationEnabled: false });
            return;
        }
        _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.toggleCustomization(enabled);
        try {
            // Only save the preference if we're on a supported site
            const response = await this.api.saveUserSettings({ customizationToggle: enabled });
            if (!response.success) {
                throw new Error(response.error || 'Failed to save setting');
            }
            // Trigger re-analysis on all tabs since customization toggle affects filtering
            const hostname = _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState().hostname;
            if (hostname) {
                // Send a message to background to trigger re-analysis
                await chrome.runtime.sendMessage({
                    type: _shared_constants__WEBPACK_IMPORTED_MODULE_3__.MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
                    hostname,
                    customWhitelist: _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState().siteSettings?.customWhitelist || [],
                    customBlacklist: _state__WEBPACK_IMPORTED_MODULE_2__.stateManager.getState().siteSettings?.customBlacklist || []
                });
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QUNBO0FBQ0EsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxTQUFTO0FBQ1Q7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsMEJBQTBCLGdEQUFZO0FBQ3RDO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxzQkFBc0IsZ0RBQVk7QUFDbEM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxzQkFBc0IsZ0RBQVk7QUFDbEM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHNCQUFzQixnREFBWTtBQUNsQztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxzQkFBc0IsZ0RBQVk7QUFDbEM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHNCQUFzQixnREFBWTtBQUNsQywyQkFBMkIsZ0RBQVk7QUFDdkM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsNkJBQTZCLGdEQUFZO0FBQ3pDLGtEQUFrRCxTQUFTO0FBQzNEO0FBQ0EsdUNBQXVDLFdBQVc7QUFDbEQscUNBQXFDLFdBQVc7QUFDaEQ7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esc0JBQXNCLGdEQUFZO0FBQ2xDO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esd0RBQXdELHNCQUFzQjtBQUM5RTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGFBQWE7QUFDYjtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsUUFBUSxnREFBWSxlQUFlLDZCQUE2QjtBQUNoRTtBQUNBO0FBQ0EsUUFBUSxnREFBWTtBQUNwQjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLDBDQUEwQyxpQkFBaUI7QUFDM0Q7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQ3paQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7Ozs7Ozs7VUN0S0E7VUFDQTs7VUFFQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtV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NERBQWE7QUFDdkM7QUFDQSxxQ0FBcUMsZ0RBQVk7QUFDakQscUNBQXFDLGdEQUFZO0FBQ2pELGlCQUFpQjtBQUNqQjtBQUNBO0FBQ0E7QUFDQTtBQUNBLFlBQVksZ0RBQVk7QUFDeEI7QUFDQTtBQUNBO0FBQ0E7QUFDQSxRQUFRLGdEQUFZLGVBQWUseUJBQXlCO0FBQzVEO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxzQkFBc0IsZ0RBQVk7QUFDbEM7QUFDQTtBQUNBO0FBQ0E7QUFDQSxhQUFhO0FBQ2I7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFFBQVEsZ0RBQVksZUFBZSxxQkFBcUI7QUFDeEQ7QUFDQTtBQUNBO0FBQ0E7QUFDQSxRQUFRLGdEQUFZLGVBQWUsMkJBQTJCO0FBQzlEO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLGlCQUFpQjtBQUNqQjtBQUNBLGtDQUFrQyxVQUFVLFFBQVEsU0FBUztBQUM3RCxpQkFBaUI7QUFDakIsYUFBYTtBQUNiO0FBQ0EsNERBQTRELGdCQUFnQjtBQUM1RTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esb0RBQW9ELG1DQUFtQztBQUN2RjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsYUFBYTtBQUNiO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQTtBQUNBIiwic291cmNlcyI6WyJ3ZWJwYWNrOi8vLy4vc3JjL3BvcHVwL2JhY2tncm91bmQtYXBpLnRzIiwid2VicGFjazovLy8uL3NyYy9wb3B1cC9zdGF0ZS50cyIsIndlYnBhY2s6Ly8vLi9zcmMvcG9wdXAvdWkudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL3BvcHVwL3BvcHVwLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IE1FU1NBR0VfVFlQRVMgfSBmcm9tIFwiLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuZXhwb3J0IGNsYXNzIEJhY2tncm91bmRBUEkge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLlRJTUVPVVQgPSA1MDAwO1xuICAgICAgICB0aGlzLk1BWF9SRVRSSUVTID0gMztcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2VuZCBhIG1lc3NhZ2UgdG8gdGhlIGJhY2tncm91bmQgc2NyaXB0IHdpdGggcmV0cnkgbG9naWNcbiAgICAgKi9cbiAgICBhc3luYyBzZW5kTWVzc2FnZShtZXNzYWdlRGF0YSwgdGltZW91dCA9IHRoaXMuVElNRU9VVCwgbWF4UmV0cmllcyA9IHRoaXMuTUFYX1JFVFJJRVMpIHtcbiAgICAgICAgbGV0IGxhc3RFcnJvciA9IG51bGw7XG4gICAgICAgIGZvciAobGV0IGF0dGVtcHQgPSAwOyBhdHRlbXB0IDw9IG1heFJldHJpZXM7IGF0dGVtcHQrKykge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICByZXR1cm4gYXdhaXQgbmV3IFByb21pc2UoKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVqZWN0KG5ldyBFcnJvcignTWVzc2FnZSB0aW1lb3V0JykpO1xuICAgICAgICAgICAgICAgICAgICB9LCB0aW1lb3V0KTtcbiAgICAgICAgICAgICAgICAgICAgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2UobWVzc2FnZURhdGEsIChyZXNwb25zZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjaHJvbWUucnVudGltZS5sYXN0RXJyb3IpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZWplY3QobmV3IEVycm9yKGNocm9tZS5ydW50aW1lLmxhc3RFcnJvci5tZXNzYWdlKSk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXNvbHZlKHJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICBsYXN0RXJyb3IgPSBlcnJvcjtcbiAgICAgICAgICAgICAgICBpZiAoYXR0ZW1wdCA8IG1heFJldHJpZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gV2FpdCBiZWZvcmUgcmV0cnkgd2l0aCBleHBvbmVudGlhbCBiYWNrb2ZmXG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IG5ldyBQcm9taXNlKHJlc29sdmUgPT4gc2V0VGltZW91dChyZXNvbHZlLCBNYXRoLnBvdygyLCBhdHRlbXB0KSAqIDUwMCkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aHJvdyBsYXN0RXJyb3IgfHwgbmV3IEVycm9yKCdGYWlsZWQgdG8gc2VuZCBtZXNzYWdlJyk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBzaXRlIHNldHRpbmdzIGZvciB0aGUgc3BlY2lmaWVkIGhvc3RuYW1lXG4gICAgICovXG4gICAgYXN5bmMgZ2V0U2l0ZVNldHRpbmdzKGhvc3RuYW1lKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX1NJVEVfU0VUVElOR1MsXG4gICAgICAgICAgICAgICAgaG9zdG5hbWVcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MgJiYgcmVzcG9uc2UuZGF0YSkge1xuICAgICAgICAgICAgICAgIHJldHVybiByZXNwb25zZS5kYXRhO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gUmV0dXJuIGVtcHR5IHNldHRpbmdzIGlmIGZhaWxlZFxuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBkZWZhdWx0V2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBkZWZhdWx0QmxhY2tsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICAgICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGdldCBzaXRlIHNldHRpbmdzOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZGVmYXVsdFdoaXRlbGlzdDogW10sXG4gICAgICAgICAgICAgICAgZGVmYXVsdEJsYWNrbGlzdDogW10sXG4gICAgICAgICAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBVcGRhdGUgY3VzdG9tIGxpc3RzIGZvciBhIHNwZWNpZmljIGhvc3RuYW1lXG4gICAgICovXG4gICAgYXN5bmMgdXBkYXRlQ3VzdG9tTGlzdHMoaG9zdG5hbWUsIGN1c3RvbVdoaXRlbGlzdCwgY3VzdG9tQmxhY2tsaXN0KSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHRoaXMuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuVVBEQVRFX0NVU1RPTV9MSVNUUyxcbiAgICAgICAgICAgICAgICBob3N0bmFtZSxcbiAgICAgICAgICAgICAgICBjdXN0b21XaGl0ZWxpc3QsXG4gICAgICAgICAgICAgICAgY3VzdG9tQmxhY2tsaXN0XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJldHVybiByZXNwb25zZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICAgICAgICAgICAgZXJyb3I6IFwiRmFpbGVkIHRvIGNvbW11bmljYXRlIHdpdGggYmFja2dyb3VuZCBzY3JpcHRcIlxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBUb2dnbGUgZXh0ZW5zaW9uIGVuYWJsZWQvZGlzYWJsZWQgc3RhdGVcbiAgICAgKi9cbiAgICBhc3luYyB0b2dnbGVFeHRlbnNpb24oZW5hYmxlZCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkVYVEVOU0lPTl9UT0dHTEVELFxuICAgICAgICAgICAgICAgIGVuYWJsZWRcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgcmV0dXJuIHJlc3BvbnNlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBlcnJvcjogXCJGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvblwiXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBjdXJyZW50IGV4dGVuc2lvbiBzdGF0ZVxuICAgICAqL1xuICAgIGFzeW5jIGdldEV4dGVuc2lvblN0YXRlKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9FWFRFTlNJT05fU1RBVEVcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MgJiYgcmVzcG9uc2UuZGF0YSkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IGVuYWJsZWQ6IHJlc3BvbnNlLmRhdGEuZW5hYmxlZCB8fCBmYWxzZSB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHsgZW5hYmxlZDogdHJ1ZSB9OyAvLyBEZWZhdWx0IHRvIGVuYWJsZWRcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB7IGVuYWJsZWQ6IHRydWUgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBMb2FkIHVzZXIgc2V0dGluZ3MgZnJvbSBiYWNrZ3JvdW5kXG4gICAgICovXG4gICAgYXN5bmMgbG9hZFVzZXJTZXR0aW5ncygpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfVVNFUl9TRVRUSU5HU1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgc2V0dGluZ3MgPSByZXNwb25zZS5kYXRhO1xuICAgICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgICAgIGV4dGVuc2lvbkVuYWJsZWQ6IHNldHRpbmdzLmV4dGVuc2lvbkVuYWJsZWQgIT09IHVuZGVmaW5lZCA/IHNldHRpbmdzLmV4dGVuc2lvbkVuYWJsZWQgOiB0cnVlLFxuICAgICAgICAgICAgICAgICAgICBjdXN0b21pemF0aW9uVG9nZ2xlOiBzZXR0aW5ncy5jdXN0b21pemF0aW9uVG9nZ2xlICE9PSB1bmRlZmluZWQgPyBzZXR0aW5ncy5jdXN0b21pemF0aW9uVG9nZ2xlIDogZmFsc2UsXG4gICAgICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCA/IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXIgOiB0cnVlXG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIERlZmF1bHQgc2V0dGluZ3NcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgZXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICBjdXN0b21pemF0aW9uVG9nZ2xlOiBmYWxzZSxcbiAgICAgICAgICAgICAgICBzaG93QmxvY2tDb3VudGVyOiB0cnVlXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgdXNlciBzZXR0aW5nczonLCBlcnJvcik7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIGV4dGVuc2lvbkVuYWJsZWQ6IHRydWUsXG4gICAgICAgICAgICAgICAgY3VzdG9taXphdGlvblRvZ2dsZTogZmFsc2UsXG4gICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogdHJ1ZVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBTYXZlIHVzZXIgc2V0dGluZ3MgdG8gYmFja2dyb3VuZFxuICAgICAqL1xuICAgIGFzeW5jIHNhdmVVc2VyU2V0dGluZ3Moc2V0dGluZ3MpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5VUERBVEVfVVNFUl9TRVRUSU5HUyxcbiAgICAgICAgICAgICAgICBzZXR0aW5nc1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gcmVzcG9uc2U7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgICAgICAgICAgIGVycm9yOiBcIkZhaWxlZCB0byBzYXZlIHNldHRpbmdzXCJcbiAgICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IGJsb2NrIHN0YXRpc3RpY3NcbiAgICAgKi9cbiAgICBhc3luYyBnZXRCbG9ja1N0YXRzKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9CTE9DS19TVEFUU1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhPy5nbG9iYWxCbG9ja1N0YXRzKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgICAgICAgICAgYmxvY2tlZFRvZGF5OiByZXNwb25zZS5kYXRhLmdsb2JhbEJsb2NrU3RhdHMuYmxvY2tlZFRvZGF5IHx8IDAsXG4gICAgICAgICAgICAgICAgICAgIHRvdGFsQmxvY2tlZDogcmVzcG9uc2UuZGF0YS5nbG9iYWxCbG9ja1N0YXRzLnRvdGFsQmxvY2tlZCB8fCAwXG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7IGJsb2NrZWRUb2RheTogMCwgdG90YWxCbG9ja2VkOiAwIH07XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gZ2V0IGJsb2NrIHN0YXRzOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7IGJsb2NrZWRUb2RheTogMCwgdG90YWxCbG9ja2VkOiAwIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgdG9hc3Qgbm90aWZpY2F0aW9ucyBhcmUgZW5hYmxlZFxuICAgICAqL1xuICAgIGFzeW5jIGlzVG9hc3RFbmFibGVkKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLnNlbmRNZXNzYWdlKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9UT0FTVF9FTkFCTEVEXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzcG9uc2UuZGF0YS5zaG93QmxvY2tDb3VudGVyIHx8IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIE5vdGlmeSBiYWNrZ3JvdW5kIHRoYXQgcG9wdXAgaXMgb3BlbmVkXG4gICAgICovXG4gICAgYXN5bmMgbm90aWZ5UG9wdXBPcGVuZWQoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBbdGFiXSA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHsgYWN0aXZlOiB0cnVlLCBjdXJyZW50V2luZG93OiB0cnVlIH0pO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5QT1BVUF9PUEVORUQsXG4gICAgICAgICAgICAgICAgdGFiSWQ6IHRhYj8uaWQsXG4gICAgICAgICAgICAgICAgdXJsOiB0YWI/LnVybFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBJZ25vcmUgZXJyb3JzIGZvciB0aGlzIG5vbi1jcml0aWNhbCBvcGVyYXRpb25cbiAgICAgICAgfVxuICAgIH1cbn1cbi8vIEV4cG9ydCBzaW5nbGV0b24gaW5zdGFuY2VcbmV4cG9ydCBjb25zdCBiYWNrZ3JvdW5kQVBJID0gbmV3IEJhY2tncm91bmRBUEkoKTtcbiIsImNsYXNzIFN0YXRlTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICAgICAgICAvLyBFeHRlbnNpb24gc3RhdGVcbiAgICAgICAgICAgIGlzRXh0ZW5zaW9uRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgICAgIC8vIEN1cnJlbnQgc2l0ZSBzZXR0aW5nc1xuICAgICAgICAgICAgaG9zdG5hbWU6IG51bGwsXG4gICAgICAgICAgICBzaXRlU2V0dGluZ3M6IG51bGwsXG4gICAgICAgICAgICAvLyBTaW1wbGUgbW9kZSBzdGF0ZVxuICAgICAgICAgICAgaXNDdXN0b21pemF0aW9uRW5hYmxlZDogZmFsc2UsXG4gICAgICAgICAgICBzaG93QmxvY2tDb3VudGVyOiB0cnVlLFxuICAgICAgICAgICAgYWN0aXZlVGFiOiAnYmxhY2tsaXN0JyxcbiAgICAgICAgICAgIC8vIFN0YXRzXG4gICAgICAgICAgICBibG9ja2VkQ291bnQ6IDAsXG4gICAgICAgICAgICB0b3RhbEJsb2NrZWQ6IDAsXG4gICAgICAgICAgICAvLyBVSSBzdGF0ZVxuICAgICAgICAgICAgY3VycmVudFZpZXc6ICdtYWluJyxcbiAgICAgICAgICAgIGlzTG9hZGluZzogZmFsc2UsXG4gICAgICAgICAgICBlcnJvcjogbnVsbFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmxpc3RlbmVycyA9IG5ldyBTZXQoKTtcbiAgICB9XG4gICAgZ2V0U3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnN0YXRlO1xuICAgIH1cbiAgICB1cGRhdGVTdGF0ZShjaGFuZ2VzKSB7XG4gICAgICAgIHRoaXMuc3RhdGUgPSB7IC4uLnRoaXMuc3RhdGUsIC4uLmNoYW5nZXMgfTtcbiAgICAgICAgdGhpcy5ub3RpZnlMaXN0ZW5lcnMoKTtcbiAgICB9XG4gICAgc2V0TmVzdGVkU3RhdGUoa2V5LCB2YWx1ZSkge1xuICAgICAgICB0aGlzLnN0YXRlW2tleV0gPSB2YWx1ZTtcbiAgICAgICAgdGhpcy5ub3RpZnlMaXN0ZW5lcnMoKTtcbiAgICB9XG4gICAgc3Vic2NyaWJlKGxpc3RlbmVyKSB7XG4gICAgICAgIHRoaXMubGlzdGVuZXJzLmFkZChsaXN0ZW5lcik7XG4gICAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmxpc3RlbmVycy5kZWxldGUobGlzdGVuZXIpO1xuICAgICAgICB9O1xuICAgIH1cbiAgICBub3RpZnlMaXN0ZW5lcnMoKSB7XG4gICAgICAgIHRoaXMubGlzdGVuZXJzLmZvckVhY2gobGlzdGVuZXIgPT4gbGlzdGVuZXIoKSk7XG4gICAgfVxuICAgIC8vIEhlbHBlciBtZXRob2RzXG4gICAgc2V0TG9hZGluZyhpc0xvYWRpbmcpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IGlzTG9hZGluZyB9KTtcbiAgICB9XG4gICAgc2V0RXJyb3IoZXJyb3IpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IGVycm9yIH0pO1xuICAgIH1cbiAgICB1cGRhdGVIb3N0bmFtZShob3N0bmFtZSkge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgaG9zdG5hbWUgfSk7XG4gICAgfVxuICAgIHVwZGF0ZVNpdGVTZXR0aW5ncyhzaXRlU2V0dGluZ3MpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IHNpdGVTZXR0aW5ncyB9KTtcbiAgICB9XG4gICAgc2V0QWN0aXZlVGFiKHRhYikge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgYWN0aXZlVGFiOiB0YWIgfSk7XG4gICAgfVxuICAgIHRvZ2dsZUN1c3RvbWl6YXRpb24oZW5hYmxlZCkge1xuICAgICAgICB0aGlzLnVwZGF0ZVN0YXRlKHsgaXNDdXN0b21pemF0aW9uRW5hYmxlZDogZW5hYmxlZCB9KTtcbiAgICB9XG4gICAgdXBkYXRlU3RhdHMoYmxvY2tlZENvdW50LCB0b3RhbEJsb2NrZWQpIHtcbiAgICAgICAgdGhpcy51cGRhdGVTdGF0ZSh7IGJsb2NrZWRDb3VudCwgdG90YWxCbG9ja2VkIH0pO1xuICAgIH1cbiAgICBoYXNBY3RpdmVQcm9maWxlKCkge1xuICAgICAgICBjb25zdCB7IHNpdGVTZXR0aW5ncyB9ID0gdGhpcy5zdGF0ZTtcbiAgICAgICAgaWYgKCFzaXRlU2V0dGluZ3MpXG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIC8vIEEgc2l0ZSBoYXMgYW4gYWN0aXZlIHByb2ZpbGUgaWYgaXQgaGFzIGFueSBkZWZhdWx0IHdoaXRlbGlzdCBvciBibGFja2xpc3QgaXRlbXNcbiAgICAgICAgLy8gKGN1c3RvbSBsaXN0cyBjYW4gYmUgZW1wdHkgZm9yIGEgdmFsaWQgcHJvZmlsZSlcbiAgICAgICAgcmV0dXJuIHNpdGVTZXR0aW5ncy5kZWZhdWx0V2hpdGVsaXN0Lmxlbmd0aCA+IDAgfHwgc2l0ZVNldHRpbmdzLmRlZmF1bHRCbGFja2xpc3QubGVuZ3RoID4gMDtcbiAgICB9XG59XG4vLyBFeHBvcnQgc2luZ2xldG9uIGluc3RhbmNlXG5leHBvcnQgY29uc3Qgc3RhdGVNYW5hZ2VyID0gbmV3IFN0YXRlTWFuYWdlcigpO1xuIiwiaW1wb3J0IHsgc3RhdGVNYW5hZ2VyIH0gZnJvbSBcIi4vc3RhdGVcIjtcbmV4cG9ydCBjbGFzcyBVSSB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy50b2dnbGVTdGF0dXMgPSBudWxsO1xuICAgICAgICB0aGlzLnNldHRpbmdzQnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVNb2RlU2VjdGlvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZSA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0VGFiID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWIgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdENvbnRlbnQgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdENvbnRlbnQgPSBudWxsO1xuICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdENoaXBzID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RDaGlwcyA9IG51bGw7XG4gICAgICAgIHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0ID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVTZW5kQnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVTYXZlQnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5zaW1wbGVSZXNldEJ1dHRvbiA9IG51bGw7XG4gICAgICAgIHRoaXMuYmxvY2tlZENvdW50ID0gbnVsbDtcbiAgICAgICAgdGhpcy50b3RhbEJsb2NrZWQgPSBudWxsO1xuICAgICAgICAvLyBTZXR0aW5ncyBwYWdlIGVsZW1lbnRzXG4gICAgICAgIHRoaXMubWFpblBhZ2UgPSBudWxsO1xuICAgICAgICB0aGlzLnNldHRpbmdzUGFnZSA9IG51bGw7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NCYWNrQnV0dG9uID0gbnVsbDtcbiAgICAgICAgdGhpcy5zZXR0aW5nc0Jsb2NrQ291bnRlclRvZ2dsZSA9IG51bGw7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94ID0gbnVsbDtcbiAgICAgICAgdGhpcy5mZWVkYmFja1NlbmRCdXR0b24gPSBudWxsO1xuICAgICAgICB0aGlzLmNhY2hlRWxlbWVudHMoKTtcbiAgICAgICAgdGhpcy5zZXR1cEV2ZW50TGlzdGVuZXJzKCk7XG4gICAgICAgIC8vIFN1YnNjcmliZSB0byBzdGF0ZSBjaGFuZ2VzXG4gICAgICAgIHN0YXRlTWFuYWdlci5zdWJzY3JpYmUoKCkgPT4gdGhpcy5yZW5kZXIoKSk7XG4gICAgfVxuICAgIGNhY2hlRWxlbWVudHMoKSB7XG4gICAgICAgIC8vIE1haW4gcGFnZSBlbGVtZW50c1xuICAgICAgICB0aGlzLm1haW5QYWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21haW5QYWdlJyk7XG4gICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuYWJsZVRvZ2dsZScpO1xuICAgICAgICB0aGlzLnRvZ2dsZVN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2dnbGVTdGF0dXMnKTtcbiAgICAgICAgdGhpcy5zZXR0aW5nc0J1dHRvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZXR0aW5nc0J1dHRvbicpO1xuICAgICAgICAvLyBTaW1wbGUgbW9kZSBlbGVtZW50c1xuICAgICAgICB0aGlzLnNpbXBsZU1vZGVTZWN0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZU1vZGVTZWN0aW9uJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0VGFiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZVdoaXRlbGlzdFRhYicpO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVCbGFja2xpc3RUYWInKTtcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZVdoaXRlbGlzdENvbnRlbnQnKTtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZUJsYWNrbGlzdENvbnRlbnQnKTtcbiAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RDaGlwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaW1wbGVXaGl0ZWxpc3RDaGlwcycpO1xuICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdENoaXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZUJsYWNrbGlzdENoaXBzJyk7XG4gICAgICAgIHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZUFkZEl0ZW1JbnB1dCcpO1xuICAgICAgICB0aGlzLnNpbXBsZVNlbmRCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlU2VuZEJ1dHRvbicpO1xuICAgICAgICB0aGlzLnNpbXBsZVNhdmVCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltcGxlU2F2ZUJ1dHRvbicpO1xuICAgICAgICB0aGlzLnNpbXBsZVJlc2V0QnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpbXBsZVJlc2V0QnV0dG9uJyk7XG4gICAgICAgIC8vIFN0YXRzIGVsZW1lbnRzXG4gICAgICAgIHRoaXMuYmxvY2tlZENvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jsb2NrZWRDb3VudCcpO1xuICAgICAgICB0aGlzLnRvdGFsQmxvY2tlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3RhbEJsb2NrZWQnKTtcbiAgICAgICAgLy8gU2V0dGluZ3MgcGFnZSBlbGVtZW50c1xuICAgICAgICB0aGlzLnNldHRpbmdzUGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZXR0aW5nc1BhZ2UnKTtcbiAgICAgICAgdGhpcy5zZXR0aW5nc0JhY2tCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2V0dGluZ3NCYWNrQnV0dG9uJyk7XG4gICAgICAgIHRoaXMuc2V0dGluZ3NCbG9ja0NvdW50ZXJUb2dnbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2V0dGluZ3NCbG9ja0NvdW50ZXJUb2dnbGUnKTtcbiAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2tUZXh0Ym94Jyk7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrU2VuZEJ1dHRvbicpO1xuICAgIH1cbiAgICBzZXR1cEV2ZW50TGlzdGVuZXJzKCkge1xuICAgICAgICAvLyBFeHRlbnNpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm9uVG9nZ2xlRXh0ZW5zaW9uKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vblRvZ2dsZUV4dGVuc2lvbigpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gU2V0dGluZ3MgYnV0dG9uXG4gICAgICAgIHRoaXMuc2V0dGluZ3NCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMub25TZXR0aW5nc09wZW4pIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uU2V0dGluZ3NPcGVuKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBTZXR0aW5ncyBiYWNrIGJ1dHRvblxuICAgICAgICB0aGlzLnNldHRpbmdzQmFja0J1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5vblNldHRpbmdzQmFjaykge1xuICAgICAgICAgICAgICAgIHRoaXMub25TZXR0aW5nc0JhY2soKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIC8vIEN1c3RvbWl6YXRpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMuc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZT8uYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKGUpID0+IHtcbiAgICAgICAgICAgIC8vIE9ubHkgYWxsb3cgdG9nZ2xlIGlmIHByb2ZpbGUgZXhpc3RzXG4gICAgICAgICAgICBpZiAoIXN0YXRlTWFuYWdlci5oYXNBY3RpdmVQcm9maWxlKCkpIHtcbiAgICAgICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICAgICAgZS50YXJnZXQuY2hlY2tlZCA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGVuYWJsZWQgPSBlLnRhcmdldC5jaGVja2VkO1xuICAgICAgICAgICAgaWYgKHRoaXMub25DdXN0b21pemF0aW9uVG9nZ2xlKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vbkN1c3RvbWl6YXRpb25Ub2dnbGUoZW5hYmxlZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBUYWIgc3dpdGNoaW5nXG4gICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0VGFiPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci5zZXRBY3RpdmVUYWIoJ3doaXRlbGlzdCcpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWI/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnNldEFjdGl2ZVRhYignYmxhY2tsaXN0Jyk7XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBBZGQgaXRlbVxuICAgICAgICB0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dD8uYWRkRXZlbnRMaXN0ZW5lcigna2V5cHJlc3MnLCAoZSkgPT4ge1xuICAgICAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVBZGRJdGVtKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnNpbXBsZVNlbmRCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVBZGRJdGVtKCk7XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBTYXZlIGJ1dHRvblxuICAgICAgICB0aGlzLnNpbXBsZVNhdmVCdXR0b24/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMub25TdWJtaXRDaGFuZ2VzKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgICAgICAgICBjb25zdCB3aGl0ZWxpc3QgPSBzdGF0ZS5zaXRlU2V0dGluZ3M/LmN1c3RvbVdoaXRlbGlzdCB8fCBbXTtcbiAgICAgICAgICAgICAgICBjb25zdCBibGFja2xpc3QgPSBzdGF0ZS5zaXRlU2V0dGluZ3M/LmN1c3RvbUJsYWNrbGlzdCB8fCBbXTtcbiAgICAgICAgICAgICAgICB0aGlzLm9uU3VibWl0Q2hhbmdlcyh3aGl0ZWxpc3QsIGJsYWNrbGlzdCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBSZXNldCBidXR0b25cbiAgICAgICAgdGhpcy5zaW1wbGVSZXNldEJ1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5vblJlc2V0TGlzdHMpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm9uUmVzZXRMaXN0cygpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gU2V0dGluZ3MgdG9nZ2xlc1xuICAgICAgICB0aGlzLnNldHRpbmdzQmxvY2tDb3VudGVyVG9nZ2xlPy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoZSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgZW5hYmxlZCA9IGUudGFyZ2V0LmNoZWNrZWQ7XG4gICAgICAgICAgICBpZiAodGhpcy5vbkJsb2NrQ291bnRlclRvZ2dsZSkge1xuICAgICAgICAgICAgICAgIHRoaXMub25CbG9ja0NvdW50ZXJUb2dnbGUoZW5hYmxlZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBGZWVkYmFja1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveD8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZUZlZWRiYWNrQnV0dG9uKCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmZlZWRiYWNrU2VuZEJ1dHRvbj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBmZWVkYmFjayA9IHRoaXMuZmVlZGJhY2tUZXh0Ym94Py52YWx1ZS50cmltKCk7XG4gICAgICAgICAgICBpZiAoZmVlZGJhY2sgJiYgdGhpcy5vbkZlZWRiYWNrU2VuZCkge1xuICAgICAgICAgICAgICAgIHRoaXMub25GZWVkYmFja1NlbmQoZmVlZGJhY2spO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgaGFuZGxlQWRkSXRlbSgpIHtcbiAgICAgICAgY29uc3QgdmFsdWUgPSB0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dD8udmFsdWUudHJpbSgpO1xuICAgICAgICBpZiAodmFsdWUgJiYgdGhpcy5vbkFkZEl0ZW0pIHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgICAgICB0aGlzLm9uQWRkSXRlbSh2YWx1ZSwgc3RhdGUuYWN0aXZlVGFiKTtcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0LnZhbHVlID0gJyc7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyKCkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICAvLyBVcGRhdGUgdmlldyB2aXNpYmlsaXR5XG4gICAgICAgIGlmIChzdGF0ZS5jdXJyZW50VmlldyA9PT0gJ21haW4nKSB7XG4gICAgICAgICAgICB0aGlzLnNob3dNYWluVmlldygpO1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKHN0YXRlLmN1cnJlbnRWaWV3ID09PSAnc2V0dGluZ3MnKSB7XG4gICAgICAgICAgICB0aGlzLnNob3dTZXR0aW5nc1ZpZXcoKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBVcGRhdGUgZXh0ZW5zaW9uIHRvZ2dsZVxuICAgICAgICB0aGlzLnJlbmRlckV4dGVuc2lvblRvZ2dsZSgpO1xuICAgICAgICAvLyBVcGRhdGUgc3RhdHNcbiAgICAgICAgdGhpcy5yZW5kZXJTdGF0cygpO1xuICAgICAgICAvLyBVcGRhdGUgc2ltcGxlIG1vZGVcbiAgICAgICAgdGhpcy5yZW5kZXJTaW1wbGVNb2RlKCk7XG4gICAgfVxuICAgIHNob3dNYWluVmlldygpIHtcbiAgICAgICAgaWYgKHRoaXMubWFpblBhZ2UpXG4gICAgICAgICAgICB0aGlzLm1haW5QYWdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICBpZiAodGhpcy5zZXR0aW5nc1BhZ2UpXG4gICAgICAgICAgICB0aGlzLnNldHRpbmdzUGFnZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgaWYgKHRoaXMuc2ltcGxlTW9kZVNlY3Rpb24pXG4gICAgICAgICAgICB0aGlzLnNpbXBsZU1vZGVTZWN0aW9uLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgICBzaG93U2V0dGluZ3NWaWV3KCkge1xuICAgICAgICBpZiAodGhpcy5tYWluUGFnZSlcbiAgICAgICAgICAgIHRoaXMubWFpblBhZ2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIGlmICh0aGlzLnNldHRpbmdzUGFnZSlcbiAgICAgICAgICAgIHRoaXMuc2V0dGluZ3NQYWdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICAvLyBVcGRhdGUgc2V0dGluZ3MgdG9nZ2xlc1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAodGhpcy5zZXR0aW5nc0Jsb2NrQ291bnRlclRvZ2dsZSkge1xuICAgICAgICAgICAgdGhpcy5zZXR0aW5nc0Jsb2NrQ291bnRlclRvZ2dsZS5jaGVja2VkID0gc3RhdGUuc2hvd0Jsb2NrQ291bnRlcjtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZW5kZXJFeHRlbnNpb25Ub2dnbGUoKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIGlmICh0aGlzLnRvZ2dsZUJ1dHRvbikge1xuICAgICAgICAgICAgaWYgKHN0YXRlLmlzRXh0ZW5zaW9uRW5hYmxlZCkge1xuICAgICAgICAgICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uLmNsYXNzTGlzdC5hZGQoJ2VuYWJsZWQnKTtcbiAgICAgICAgICAgICAgICB0aGlzLnRvZ2dsZUJ1dHRvbi5jbGFzc0xpc3QucmVtb3ZlKCdkaXNhYmxlZCcpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgdGhpcy50b2dnbGVCdXR0b24uY2xhc3NMaXN0LnJlbW92ZSgnZW5hYmxlZCcpO1xuICAgICAgICAgICAgICAgIHRoaXMudG9nZ2xlQnV0dG9uLmNsYXNzTGlzdC5hZGQoJ2Rpc2FibGVkJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMudG9nZ2xlU3RhdHVzKSB7XG4gICAgICAgICAgICB0aGlzLnRvZ2dsZVN0YXR1cy50ZXh0Q29udGVudCA9IHN0YXRlLmlzRXh0ZW5zaW9uRW5hYmxlZCA/ICdlbmFibGVkJyA6ICdkaXNhYmxlZCc7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyU3RhdHMoKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIGlmICh0aGlzLmJsb2NrZWRDb3VudCkge1xuICAgICAgICAgICAgdGhpcy5ibG9ja2VkQ291bnQudGV4dENvbnRlbnQgPSBzdGF0ZS5ibG9ja2VkQ291bnQudG9TdHJpbmcoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy50b3RhbEJsb2NrZWQpIHtcbiAgICAgICAgICAgIHRoaXMudG90YWxCbG9ja2VkLnRleHRDb250ZW50ID0gc3RhdGUudG90YWxCbG9ja2VkLnRvU3RyaW5nKCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyU2ltcGxlTW9kZSgpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgY29uc3QgaGFzUHJvZmlsZSA9IHN0YXRlTWFuYWdlci5oYXNBY3RpdmVQcm9maWxlKCk7XG4gICAgICAgIC8vIFVwZGF0ZSBjdXN0b21pemF0aW9uIHRvZ2dsZVxuICAgICAgICBpZiAodGhpcy5zaW1wbGVDdXN0b21pemF0aW9uVG9nZ2xlKSB7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGUuY2hlY2tlZCA9IHN0YXRlLmlzQ3VzdG9taXphdGlvbkVuYWJsZWQgJiYgaGFzUHJvZmlsZTtcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZS5kaXNhYmxlZCA9ICFoYXNQcm9maWxlO1xuICAgICAgICAgICAgLy8gVXBkYXRlIHRvZ2dsZSB2aXN1YWwgc3RhdGVcbiAgICAgICAgICAgIGNvbnN0IHRvZ2dsZUNvbnRhaW5lciA9IHRoaXMuc2ltcGxlQ3VzdG9taXphdGlvblRvZ2dsZS5jbG9zZXN0KCcuY3VzdG9taXphdGlvbi10b2dnbGUtY29udGFpbmVyJyk7XG4gICAgICAgICAgICBpZiAodG9nZ2xlQ29udGFpbmVyKSB7XG4gICAgICAgICAgICAgICAgdG9nZ2xlQ29udGFpbmVyLnN0eWxlLm9wYWNpdHkgPSBoYXNQcm9maWxlID8gJzEnIDogJzAuNCc7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2hvdy9oaWRlIG5vIHByb2ZpbGUgbWVzc2FnZVxuICAgICAgICB0aGlzLnVwZGF0ZU5vUHJvZmlsZU1lc3NhZ2UoaGFzUHJvZmlsZSk7XG4gICAgICAgIC8vIFVwZGF0ZSBVSSBiYXNlZCBvbiBjdXN0b21pemF0aW9uIHN0YXRlIEFORCBwcm9maWxlIGF2YWlsYWJpbGl0eVxuICAgICAgICB0aGlzLnVwZGF0ZUN1c3RvbWl6YXRpb25TdGF0ZShzdGF0ZS5pc0N1c3RvbWl6YXRpb25FbmFibGVkICYmIGhhc1Byb2ZpbGUpO1xuICAgICAgICAvLyBVcGRhdGUgYWN0aXZlIHRhYlxuICAgICAgICB0aGlzLnVwZGF0ZUFjdGl2ZVRhYihzdGF0ZS5hY3RpdmVUYWIpO1xuICAgICAgICAvLyBSZW5kZXIgY2hpcHNcbiAgICAgICAgaWYgKHN0YXRlLnNpdGVTZXR0aW5ncykge1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJDaGlwcyhzdGF0ZS5zaXRlU2V0dGluZ3MpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHVwZGF0ZUN1c3RvbWl6YXRpb25TdGF0ZShlbmFibGVkKSB7XG4gICAgICAgIGNvbnN0IGVsZW1lbnRzID0gW1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIsXG4gICAgICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdFRhYixcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlQWRkSXRlbUlucHV0LFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVTZW5kQnV0dG9uLFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVTYXZlQnV0dG9uLFxuICAgICAgICAgICAgdGhpcy5zaW1wbGVSZXNldEJ1dHRvblxuICAgICAgICBdO1xuICAgICAgICBlbGVtZW50cy5mb3JFYWNoKGVsZW1lbnQgPT4ge1xuICAgICAgICAgICAgaWYgKGVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLm9wYWNpdHkgPSBlbmFibGVkID8gJzEnIDogJzAuNCc7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5wb2ludGVyRXZlbnRzID0gZW5hYmxlZCA/ICdhdXRvJyA6ICdub25lJztcbiAgICAgICAgICAgICAgICBpZiAoZWxlbWVudCBpbnN0YW5jZW9mIEhUTUxJbnB1dEVsZW1lbnQgfHwgZWxlbWVudCBpbnN0YW5jZW9mIEhUTUxCdXR0b25FbGVtZW50KSB7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuZGlzYWJsZWQgPSAhZW5hYmxlZDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICAvLyBVcGRhdGUgY2hpcHMgY29udGFpbmVyIHN0YXRlXG4gICAgICAgIGNvbnN0IGNoaXBDb250YWluZXJzID0gW3RoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMsIHRoaXMuc2ltcGxlQmxhY2tsaXN0Q2hpcHNdO1xuICAgICAgICBjaGlwQ29udGFpbmVycy5mb3JFYWNoKGNvbnRhaW5lciA9PiB7XG4gICAgICAgICAgICBpZiAoY29udGFpbmVyKSB7XG4gICAgICAgICAgICAgICAgY29udGFpbmVyLnN0eWxlLm9wYWNpdHkgPSBlbmFibGVkID8gJzEnIDogJzAuNCc7XG4gICAgICAgICAgICAgICAgY29udGFpbmVyLnN0eWxlLnBvaW50ZXJFdmVudHMgPSBlbmFibGVkID8gJ2F1dG8nIDogJ25vbmUnO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gVXBkYXRlIGNoaXBzIHN0YXRlXG4gICAgICAgIGNvbnN0IGNoaXBzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLmNoaXAnKTtcbiAgICAgICAgY2hpcHMuZm9yRWFjaChjaGlwID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNoaXBFbGVtZW50ID0gY2hpcDtcbiAgICAgICAgICAgIGlmIChlbmFibGVkKSB7XG4gICAgICAgICAgICAgICAgY2hpcEVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZSgnZGlzYWJsZWQnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIGNoaXBFbGVtZW50LmNsYXNzTGlzdC5hZGQoJ2Rpc2FibGVkJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICB1cGRhdGVBY3RpdmVUYWIodGFiKSB7XG4gICAgICAgIC8vIFVwZGF0ZSB0YWIgYnV0dG9uc1xuICAgICAgICBpZiAodGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWIgJiYgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWIpIHtcbiAgICAgICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0VGFiLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRhYiA9PT0gJ3doaXRlbGlzdCcpO1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVCbGFja2xpc3RUYWIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnYmxhY2tsaXN0Jyk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIHRhYiBjb250ZW50XG4gICAgICAgIGlmICh0aGlzLnNpbXBsZVdoaXRlbGlzdENvbnRlbnQgJiYgdGhpcy5zaW1wbGVCbGFja2xpc3RDb250ZW50KSB7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdENvbnRlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnd2hpdGVsaXN0Jyk7XG4gICAgICAgICAgICB0aGlzLnNpbXBsZUJsYWNrbGlzdENvbnRlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGFiID09PSAnYmxhY2tsaXN0Jyk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIHBsYWNlaG9sZGVyXG4gICAgICAgIGlmICh0aGlzLnNpbXBsZUFkZEl0ZW1JbnB1dCkge1xuICAgICAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKS5ob3N0bmFtZTtcbiAgICAgICAgICAgIGNvbnN0IGRvbWFpblRleHQgPSBob3N0bmFtZSA/IGAgZm9yICR7aG9zdG5hbWV9YCA6ICcnO1xuICAgICAgICAgICAgdGhpcy5zaW1wbGVBZGRJdGVtSW5wdXQucGxhY2Vob2xkZXIgPSB0YWIgPT09ICd3aGl0ZWxpc3QnXG4gICAgICAgICAgICAgICAgPyBgY29udGVudCB0byB1bmJsb2NrJHtkb21haW5UZXh0fS4uLmBcbiAgICAgICAgICAgICAgICA6IGBjb250ZW50IHRvIGJsb2NrJHtkb21haW5UZXh0fS4uLmA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyQ2hpcHMoc2l0ZVNldHRpbmdzKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbXBsZVdoaXRlbGlzdENoaXBzKSB7XG4gICAgICAgICAgICB0aGlzLnJlbmRlckNoaXBMaXN0KHRoaXMuc2ltcGxlV2hpdGVsaXN0Q2hpcHMsIHNpdGVTZXR0aW5ncy5jdXN0b21XaGl0ZWxpc3QsICd3aGl0ZWxpc3QnKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5zaW1wbGVCbGFja2xpc3RDaGlwcykge1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJDaGlwTGlzdCh0aGlzLnNpbXBsZUJsYWNrbGlzdENoaXBzLCBzaXRlU2V0dGluZ3MuY3VzdG9tQmxhY2tsaXN0LCAnYmxhY2tsaXN0Jyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVuZGVyQ2hpcExpc3QoY29udGFpbmVyLCBpdGVtcywgbGlzdFR5cGUpIHtcbiAgICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBjb25zdCBlbmFibGVkID0gc3RhdGUuaXNDdXN0b21pemF0aW9uRW5hYmxlZDtcbiAgICAgICAgaXRlbXMuZm9yRWFjaChpdGVtID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgICAgIGNoaXAuY2xhc3NOYW1lID0gZW5hYmxlZCA/ICdjaGlwJyA6ICdjaGlwIGRpc2FibGVkJztcbiAgICAgICAgICAgIGNoaXAuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY2hpcC10ZXh0XCI+JHt0aGlzLmVzY2FwZUh0bWwoaXRlbSl9PC9zcGFuPmA7XG4gICAgICAgICAgICBjaGlwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgICAgIGlmICh0aGlzLm9uUmVtb3ZlSXRlbSAmJiBlbmFibGVkKSB7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMub25SZW1vdmVJdGVtKGl0ZW0sIGxpc3RUeXBlKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIHVwZGF0ZUZlZWRiYWNrQnV0dG9uKCkge1xuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1NlbmRCdXR0b24gJiYgdGhpcy5mZWVkYmFja1RleHRib3gpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhc1RleHQgPSB0aGlzLmZlZWRiYWNrVGV4dGJveC52YWx1ZS50cmltKCkubGVuZ3RoID4gMDtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uLmRpc2FibGVkID0gIWhhc1RleHQ7XG4gICAgICAgIH1cbiAgICB9XG4gICAgc2V0RXh0ZW5zaW9uRW5hYmxlZChlbmFibGVkKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IGlzRXh0ZW5zaW9uRW5hYmxlZDogZW5hYmxlZCB9KTtcbiAgICB9XG4gICAgc2hvd0Vycm9yKG1lc3NhZ2UpIHtcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnNldEVycm9yKG1lc3NhZ2UpO1xuICAgICAgICAvLyBOb3RpZmljYXRpb24gcmVtb3ZlZCAtIGVycm9ycyBhcmUgaGFuZGxlZCBzaWxlbnRseVxuICAgIH1cbiAgICByZXNldEZlZWRiYWNrRm9ybSgpIHtcbiAgICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUZXh0Ym94KSB7XG4gICAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveC52YWx1ZSA9ICcnO1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3guZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94LnBsYWNlaG9sZGVyID0gJ1NoYXJlIHlvdXIgdGhvdWdodHMsIHN1Z2dlc3Rpb25zLCBvciByZXBvcnQgaXNzdWVzLi4uJztcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1NlbmRCdXR0b24pIHtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tTZW5kQnV0dG9uLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzaG93RmVlZGJhY2tTdWNjZXNzKCkge1xuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1RleHRib3gpIHtcbiAgICAgICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0Ym94LnZhbHVlID0gJyc7XG4gICAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dGJveC5wbGFjZWhvbGRlciA9ICdUaGFua3MgZm9yIHRoZSBmZWVkYmFjayEnO1xuICAgICAgICAgICAgdGhpcy5mZWVkYmFja1RleHRib3guZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIGVzY2FwZUh0bWwodGV4dCkge1xuICAgICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgZGl2LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICAgICAgcmV0dXJuIGRpdi5pbm5lckhUTUw7XG4gICAgfVxuICAgIHVwZGF0ZU5vUHJvZmlsZU1lc3NhZ2UoaGFzUHJvZmlsZSkge1xuICAgICAgICAvLyBGaW5kIG9yIGNyZWF0ZSB0aGUgbm8tcHJvZmlsZSBtZXNzYWdlIGVsZW1lbnRcbiAgICAgICAgbGV0IG1lc3NhZ2VFbGVtZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vUHJvZmlsZU1lc3NhZ2UnKTtcbiAgICAgICAgaWYgKCFoYXNQcm9maWxlKSB7XG4gICAgICAgICAgICBpZiAoIW1lc3NhZ2VFbGVtZW50KSB7XG4gICAgICAgICAgICAgICAgLy8gQ3JlYXRlIHRoZSBtZXNzYWdlIGVsZW1lbnQgaWYgaXQgZG9lc24ndCBleGlzdFxuICAgICAgICAgICAgICAgIG1lc3NhZ2VFbGVtZW50ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgICAgICAgICAgbWVzc2FnZUVsZW1lbnQuaWQgPSAnbm9Qcm9maWxlTWVzc2FnZSc7XG4gICAgICAgICAgICAgICAgbWVzc2FnZUVsZW1lbnQuc3R5bGUuY3NzVGV4dCA9IGBcbiAgICAgICAgICB0ZXh0LWFsaWduOiBjZW50ZXI7XG4gICAgICAgICAgY29sb3I6ICM5OTk7XG4gICAgICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgICAgIHBhZGRpbmc6IDIwcHggMTBweDtcbiAgICAgICAgICBsaW5lLWhlaWdodDogMS40O1xuICAgICAgICBgO1xuICAgICAgICAgICAgICAgIG1lc3NhZ2VFbGVtZW50LmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLWJvdHRvbTogOHB4OyBmb250LXdlaWdodDogNjAwO1wiPlRoaXMgc2l0ZSBpcyBub3Qgc3VwcG9ydGVkPC9kaXY+XG4gICAgICAgICAgPGRpdj5Ub3BheiBpcyBvbmx5IGF2YWlsYWJsZSBvbiBZb3VUdWJlLCBUd2l0dGVyL1gsIExpbmtlZEluLCBhbmQgUmVkZGl0PC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgICAgICAgICAgLy8gSW5zZXJ0IGl0IGFmdGVyIHRoZSBjdXN0b21pemF0aW9uIHRvZ2dsZSBjb250YWluZXJcbiAgICAgICAgICAgICAgICBjb25zdCB0b2dnbGVDb250YWluZXIgPSB0aGlzLnNpbXBsZUN1c3RvbWl6YXRpb25Ub2dnbGU/LmNsb3Nlc3QoJy5jdXN0b21pemF0aW9uLXRvZ2dsZS1jb250YWluZXInKTtcbiAgICAgICAgICAgICAgICBpZiAodG9nZ2xlQ29udGFpbmVyICYmIHRvZ2dsZUNvbnRhaW5lci5wYXJlbnROb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIHRvZ2dsZUNvbnRhaW5lci5wYXJlbnROb2RlLmluc2VydEJlZm9yZShtZXNzYWdlRWxlbWVudCwgdG9nZ2xlQ29udGFpbmVyLm5leHRTaWJsaW5nKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBtZXNzYWdlRWxlbWVudC5zdHlsZS5kaXNwbGF5ID0gJ2Jsb2NrJztcbiAgICAgICAgICAgIC8vIEhpZGUgdGhlIHRhYnMgYW5kIGNvbnRlbnQgd2hlbiBubyBwcm9maWxlXG4gICAgICAgICAgICBpZiAodGhpcy5zaW1wbGVXaGl0ZWxpc3RUYWI/LnBhcmVudEVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYi5wYXJlbnRFbGVtZW50LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCB0YWJDb250ZW50ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLnRhYi1jb250ZW50Jyk7XG4gICAgICAgICAgICBpZiAodGFiQ29udGVudCkge1xuICAgICAgICAgICAgICAgIHRhYkNvbnRlbnQuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGFkZEl0ZW1Db250YWluZXIgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcuYWRkLWl0ZW0tY29udGFpbmVyJyk7XG4gICAgICAgICAgICBpZiAoYWRkSXRlbUNvbnRhaW5lcikge1xuICAgICAgICAgICAgICAgIGFkZEl0ZW1Db250YWluZXIuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIC8vIEhpZGUgdGhlIG1lc3NhZ2UgYW5kIHNob3cgbm9ybWFsIGNvbnRlbnRcbiAgICAgICAgICAgIGlmIChtZXNzYWdlRWxlbWVudCkge1xuICAgICAgICAgICAgICAgIG1lc3NhZ2VFbGVtZW50LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBTaG93IHRoZSB0YWJzIGFuZCBjb250ZW50IHdoZW4gcHJvZmlsZSBleGlzdHNcbiAgICAgICAgICAgIGlmICh0aGlzLnNpbXBsZVdoaXRlbGlzdFRhYj8ucGFyZW50RWxlbWVudCkge1xuICAgICAgICAgICAgICAgIHRoaXMuc2ltcGxlV2hpdGVsaXN0VGFiLnBhcmVudEVsZW1lbnQuc3R5bGUuZGlzcGxheSA9ICdmbGV4JztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IHRhYkNvbnRlbnQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcudGFiLWNvbnRlbnQnKTtcbiAgICAgICAgICAgIGlmICh0YWJDb250ZW50KSB7XG4gICAgICAgICAgICAgICAgdGFiQ29udGVudC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgYWRkSXRlbUNvbnRhaW5lciA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5hZGQtaXRlbS1jb250YWluZXInKTtcbiAgICAgICAgICAgIGlmIChhZGRJdGVtQ29udGFpbmVyKSB7XG4gICAgICAgICAgICAgICAgYWRkSXRlbUNvbnRhaW5lci5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxufVxuIiwiLy8gLS0tIE1lc3NhZ2UgVHlwZXMgLS0tXG5leHBvcnQgY29uc3QgTUVTU0FHRV9UWVBFUyA9IHtcbiAgICAvLyBDb3JlIGV4dGVuc2lvbiBjb250cm9sXG4gICAgRVhURU5TSU9OX1RPR0dMRUQ6IFwiRVhURU5TSU9OX1RPR0dMRURcIixcbiAgICBESVNBQkxFOiBcIkRJU0FCTEVcIixcbiAgICBFTkFCTEU6IFwiRU5BQkxFXCIsXG4gICAgLy8gR3JpZCBhbmFseXNpcyBmbG93XG4gICAgQU5BTFlaRV9HUklEX1NUUlVDVFVSRTogXCJBTkFMWVpFX0dSSURfU1RSVUNUVVJFXCIsXG4gICAgQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRUQ6IFwiQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRURcIixcbiAgICBISURFX0dSSURfQ0hJTERSRU46IFwiSElERV9HUklEX0NISUxEUkVOXCIsXG4gICAgLy8gQ29udGVudCBtYW5hZ2VtZW50XG4gICAgQ09OVEVOVF9CTE9DS0VEOiBcIkNPTlRFTlRfQkxPQ0tFRFwiLFxuICAgIEdSSURfQ0hJTERSRU5fQkxPQ0tFRDogXCJHUklEX0NISUxEUkVOX0JMT0NLRURcIixcbiAgICBTVE9QX09CU0VSVklORzogXCJTVE9QX09CU0VSVklOR1wiLFxuICAgIFVOSElERV9FTEVNRU5UOiBcIlVOSElERV9FTEVNRU5UXCIsXG4gICAgUkVTVE9SRV9BTExfRUxFTUVOVFM6IFwiUkVTVE9SRV9BTExfRUxFTUVOVFNcIixcbiAgICBHRVRfSElEREVOX0VMRU1FTlRTOiBcIkdFVF9ISURERU5fRUxFTUVOVFNcIixcbiAgICAvLyBTZXR0aW5ncyBtYW5hZ2VtZW50IChTaW1wbGUgTW9kZSBVSSlcbiAgICBHRVRfU0lURV9TRVRUSU5HUzogXCJHRVRfU0lURV9TRVRUSU5HU1wiLFxuICAgIFVQREFURV9DVVNUT01fTElTVFM6IFwiVVBEQVRFX0NVU1RPTV9MSVNUU1wiLFxuICAgIEdFVF9DT05GSUc6IFwiR0VUX0NPTkZJR1wiLFxuICAgIEdFVF9UT0FTVF9FTkFCTEVEOiBcIkdFVF9UT0FTVF9FTkFCTEVEXCIsXG4gICAgR0VUX1VTRVJfU0VUVElOR1M6IFwiR0VUX1VTRVJfU0VUVElOR1NcIixcbiAgICBVUERBVEVfVVNFUl9TRVRUSU5HUzogXCJVUERBVEVfVVNFUl9TRVRUSU5HU1wiLFxuICAgIEdFVF9FWFRFTlNJT05fU1RBVEU6IFwiR0VUX0VYVEVOU0lPTl9TVEFURVwiLFxuICAgIEdFVF9CTE9DS19TVEFUUzogXCJHRVRfQkxPQ0tfU1RBVFNcIixcbiAgICAvLyBOYXZpZ2F0aW9uXG4gICAgVVJMX0NIQU5HRUQ6IFwiVVJMX0NIQU5HRURcIixcbiAgICAvLyBDb21tdW5pY2F0aW9uXG4gICAgUE9QVVBfT1BFTkVEOiBcIlBPUFVQX09QRU5FRFwiLFxuICAgIC8vIEVycm9yIGhhbmRsaW5nXG4gICAgRVJST1I6IFwiRVJST1JcIixcbn07XG4vLyAtLS0gSW50ZXJuYWwgRXZlbnQgQnVzIEV2ZW50cyAtLS1cbmV4cG9ydCBjb25zdCBFVkVOVFMgPSB7XG4gICAgLy8gQ29uZmlndXJhdGlvbiBldmVudHNcbiAgICBDT05GSUdfVVBEQVRFRDogJ2NvbmZpZzp1cGRhdGVkJyxcbiAgICBDT05GSUdfUkVTRVQ6ICdjb25maWc6cmVzZXQnLFxuICAgIC8vIEdyaWQgZXZlbnRzXG4gICAgR1JJRFNfREVURUNURUQ6ICdncmlkczpkZXRlY3RlZCcsXG4gICAgR1JJRFNfVVBEQVRFRDogJ2dyaWRzOnVwZGF0ZWQnLFxuICAgIEdSSURfQ0hJTERSRU5fSElEREVOOiAnZ3JpZHM6Y2hpbGRyZW4taGlkZGVuJyxcbiAgICAvLyBET00gZXZlbnRzXG4gICAgRE9NX01VVEFURUQ6ICdkb206bXV0YXRlZCcsXG4gICAgRE9NX1JFQURZOiAnZG9tOnJlYWR5JyxcbiAgICAvLyBOYXZpZ2F0aW9uIGV2ZW50c1xuICAgIE5BVklHQVRJT05fU1RBUlQ6ICduYXZpZ2F0aW9uOnN0YXJ0JyxcbiAgICBOQVZJR0FUSU9OX0NPTVBMRVRFOiAnbmF2aWdhdGlvbjpjb21wbGV0ZScsXG4gICAgLy8gRXh0ZW5zaW9uIHN0YXRlIGV2ZW50c1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiAnZXh0ZW5zaW9uOmVuYWJsZWQnLFxuICAgIEVYVEVOU0lPTl9ESVNBQkxFRDogJ2V4dGVuc2lvbjpkaXNhYmxlZCcsXG4gICAgLy8gQW5hbHlzaXMgZXZlbnRzXG4gICAgQU5BTFlTSVNfUkVRVUVTVEVEOiAnYW5hbHlzaXM6cmVxdWVzdGVkJyxcbiAgICBBTkFMWVNJU19DT01QTEVURTogJ2FuYWx5c2lzOmNvbXBsZXRlJyxcbiAgICAvLyBVSSBldmVudHNcbiAgICBOT1RJRklDQVRJT05fU0hPVzogJ25vdGlmaWNhdGlvbjpzaG93JyxcbiAgICBOT1RJRklDQVRJT05fVVBEQVRFOiAnbm90aWZpY2F0aW9uOnVwZGF0ZScsXG4gICAgTk9USUZJQ0FUSU9OX0hJREU6ICdub3RpZmljYXRpb246aGlkZScsXG4gICAgLy8gTWVzc2FnZSBldmVudHNcbiAgICBNRVNTQUdFX1JFQ0VJVkVEOiAnbWVzc2FnZTpyZWNlaXZlZCcsXG4gICAgTUVTU0FHRV9TRU5UOiAnbWVzc2FnZTpzZW50JyxcbiAgICAvLyBCYWNrZ3JvdW5kLXNwZWNpZmljIGV2ZW50c1xuICAgIFNUQVRFX0NIQU5HRUQ6ICdzdGF0ZTpjaGFuZ2VkJyxcbn07XG4vLyAtLS0gVUkgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IEhJRElOR19NRVRIT0RTID0ge1xuICAgIERJU1BMQVk6IFwiZGlzcGxheVwiLFxuICAgIEhFSUdIVDogXCJoZWlnaHRcIixcbiAgICBISUdITElHSFRJTkc6IFwiaGlnaGxpZ2h0aW5nXCJcbn07XG5leHBvcnQgY29uc3QgQ1NTX0NMQVNTRVMgPSB7XG4gICAgQkxVUlJFRDogXCJ0b3Bhei1lbGVtZW50LWJsdXJyZWRcIixcbiAgICBDT0xMQVBTRUQ6IFwidG9wYXotY29sbGFwc2VkLWVsZW1lbnRcIixcbiAgICBISURJTkdfQU5JTUFUSU9OOiBcInRvcGF6LWhpZGluZy1hbmltYXRpb25cIixcbiAgICBJTlNUQU5UX0hJREU6IFwidG9wYXotaW5zdGFudC1oaWRlXCIsXG4gICAgTk9USUZJQ0FUSU9OOiBcInRvcGF6LW5vdGlmaWNhdGlvblwiLFxuICAgIE5PVElGSUNBVElPTl9WSVNJQkxFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi12aXNpYmxlXCIsXG4gICAgTk9USUZJQ0FUSU9OX0hJRElORzogXCJ0b3Bhei1ub3RpZmljYXRpb24taGlkaW5nXCIsXG4gICAgTk9USUZJQ0FUSU9OX0ZBREVEOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1mYWRlZFwiLFxuICAgIE5PVElGSUNBVElPTl9DT1VOVEVSX1BPUDogXCJ0b3Bhei1ub3RpZmljYXRpb24tY291bnRlci1wb3BcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1I6IFwidG9wYXotbm90aWZpY2F0aW9uLWVycm9yXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SX1RJVExFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci10aXRsZVwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9NRVNTQUdFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci1tZXNzYWdlXCJcbn07XG5leHBvcnQgY29uc3QgREFUQV9BVFRSSUJVVEVTID0ge1xuICAgIEJMVVJfSUQ6IFwiZGF0YS10b3Bhei1ibHVyLWlkXCIsXG4gICAgU1RBVEU6IFwiZGF0YS10b3Bhei1zdGF0ZVwiXG59O1xuZXhwb3J0IGNvbnN0IEVMRU1FTlRfU1RBVEVTID0ge1xuICAgIEhJRERFTjogXCJoaWRkZW5cIixcbiAgICBGTEFHR0VEOiBcImZsYWdnZWRcIlxufTtcbi8vIC0tLSBUaW1pbmcgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IFRJTUlOR1MgPSB7XG4gICAgTVVUQVRJT05fREVCT1VOQ0U6IDUwMCxcbiAgICBBTkFMWVNJU19USU1FT1VUOiAzMDAwLFxuICAgIE5PVElGSUNBVElPTl9ESVNQTEFZOiA1MDAwLFxuICAgIE5PVElGSUNBVElPTl9GQURFOiAyNTAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX1NIT1JUOiA0MDAsXG4gICAgQ09VTlRFUl9BTklNQVRJT05fTE9ORzogODAwXG59O1xuLy8gLS0tIEdyaWQgRGV0ZWN0aW9uIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBHUklEX1ZBTElEQVRJT04gPSB7XG4gICAgTUlOX0NISUxEUkVOOiAyLFxuICAgIE1JTl9URVhUX0xFTkdUSDogMTAsXG4gICAgTUlOX1NJTUlMQVJfSVRFTVM6IDMsXG4gICAgTUFYX0NBUkRfREVQVEg6IDE1LFxuICAgIENMVVNURVJfU0NPUkVfQ0FQOiAxMCxcbiAgICBWSUVXUE9SVF9XSURUSF9USFJFU0hPTEQ6IDAuOVxufTtcbi8vIC0tLSBET00gRWxlbWVudHMgdG8gSWdub3JlIC0tLVxuZXhwb3J0IGNvbnN0IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSA9IG5ldyBTZXQoW1xuICAgIFwiU0NSSVBUXCIsIFwiU1RZTEVcIiwgXCJMSU5LXCIsIFwiTk9TQ1JJUFRcIiwgXCJNRVRBXCIsIFwiVElUTEVcIlxuXSk7XG5leHBvcnQgY29uc3QgU0lNUExFX0NPTlRFTlRfVEFHUyA9IG5ldyBTZXQoW1xuICAgIFwiUFwiLCBcIlNQQU5cIiwgXCJBXCIsIFwiTElcIiwgXCJIMVwiLCBcIkgyXCIsIFwiSDNcIiwgXCJINFwiLCBcIkg1XCIsIFwiSDZcIixcbiAgICBcIkVNXCIsIFwiU1RST05HXCIsIFwiSVwiLCBcIkJcIiwgXCJVXCIsIFwiU1VCXCIsIFwiU1VQXCIsIFwiQ09ERVwiLCBcIklNR1wiXG5dKTtcbi8vIC0tLSBTdG9yYWdlIEtleXMgLS0tXG5leHBvcnQgY29uc3QgU1RPUkFHRV9LRVlTID0ge1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiBcInRvcGF6X2V4dGVuc2lvbkVuYWJsZWRcIixcbiAgICBQUk9GSUxFUzogXCJ0b3Bhel9wcm9maWxlc1wiLFxuICAgIFZFUlNJT046IFwidG9wYXpfdmVyc2lvblwiLFxufTtcbi8vIC0tLSBEZWZhdWx0IFByb2ZpbGVzIC0tLVxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUFJPRklMRVMgPSBbXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJZb3VUdWJlIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJjbGlja2JhaXRcIiwgXCJzaG9ydHNcIiwgXCJ5b3V0dWJlIHNob3J0c1wiLCBcImRyYW1hXCIsIFwicHJhbmtzXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInlvdXR1YmUuY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJUd2l0dGVyIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJwb2xpdGljc1wiLCBcImRyYW1hXCIsIFwib3V0cmFnZVwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ0d2l0dGVyLmNvbVwiLCBcInguY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJMaW5rZWRJbiBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiaW5mbHVlbmNlclwiLCBcInRob3VnaHQgbGVhZGVyXCIsIFwiaHVtYmxlIGJyYWdcIiwgXCJzZWxmLXByb21vdGlvblwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJsaW5rZWRpbi5jb21cIl0sXG4gICAgfSxcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIlJlZGRpdCBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiZHJhbWFcIiwgXCJyYW50XCIsIFwidW5wb3B1bGFyIG9waW5pb25cIiwgXCJuc2Z3XCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInJlZGRpdC5jb21cIl0sXG4gICAgfSxcbl07XG4iLCIvLyBUaGUgbW9kdWxlIGNhY2hlXG52YXIgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fID0ge307XG5cbi8vIFRoZSByZXF1aXJlIGZ1bmN0aW9uXG5mdW5jdGlvbiBfX3dlYnBhY2tfcmVxdWlyZV9fKG1vZHVsZUlkKSB7XG5cdC8vIENoZWNrIGlmIG1vZHVsZSBpcyBpbiBjYWNoZVxuXHR2YXIgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdHZhciBtb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdID0ge1xuXHRcdC8vIG5vIG1vZHVsZS5pZCBuZWVkZWRcblx0XHQvLyBubyBtb2R1bGUubG9hZGVkIG5lZWRlZFxuXHRcdGV4cG9ydHM6IHt9XG5cdH07XG5cblx0Ly8gRXhlY3V0ZSB0aGUgbW9kdWxlIGZ1bmN0aW9uXG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIGdldHRlciBmdW5jdGlvbnMgZm9yIGhhcm1vbnkgZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5kID0gKGV4cG9ydHMsIGRlZmluaXRpb24pID0+IHtcblx0Zm9yKHZhciBrZXkgaW4gZGVmaW5pdGlvbikge1xuXHRcdGlmKF9fd2VicGFja19yZXF1aXJlX18ubyhkZWZpbml0aW9uLCBrZXkpICYmICFfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZXhwb3J0cywga2V5KSkge1xuXHRcdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIGtleSwgeyBlbnVtZXJhYmxlOiB0cnVlLCBnZXQ6IGRlZmluaXRpb25ba2V5XSB9KTtcblx0XHR9XG5cdH1cbn07IiwiX193ZWJwYWNrX3JlcXVpcmVfXy5vID0gKG9iaiwgcHJvcCkgPT4gKE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvYmosIHByb3ApKSIsIi8vIGRlZmluZSBfX2VzTW9kdWxlIG9uIGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uciA9IChleHBvcnRzKSA9PiB7XG5cdGlmKHR5cGVvZiBTeW1ib2wgIT09ICd1bmRlZmluZWQnICYmIFN5bWJvbC50b1N0cmluZ1RhZykge1xuXHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBTeW1ib2wudG9TdHJpbmdUYWcsIHsgdmFsdWU6ICdNb2R1bGUnIH0pO1xuXHR9XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsImltcG9ydCB7IGJhY2tncm91bmRBUEkgfSBmcm9tIFwiLi9iYWNrZ3JvdW5kLWFwaVwiO1xuaW1wb3J0IHsgVUkgfSBmcm9tIFwiLi91aVwiO1xuaW1wb3J0IHsgc3RhdGVNYW5hZ2VyIH0gZnJvbSBcIi4vc3RhdGVcIjtcbmltcG9ydCB7IE1FU1NBR0VfVFlQRVMgfSBmcm9tIFwiLi4vc2hhcmVkL2NvbnN0YW50c1wiO1xuY2xhc3MgUG9wdXBDb250cm9sbGVyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5hcGkgPSBiYWNrZ3JvdW5kQVBJO1xuICAgICAgICB0aGlzLnVpID0gbmV3IFVJKCk7XG4gICAgICAgIHRoaXMuaW5pdGlhbGl6ZSgpO1xuICAgIH1cbiAgICBhc3luYyBpbml0aWFsaXplKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gU2V0IHZlcnNpb24gbnVtYmVyXG4gICAgICAgICAgICB0aGlzLnNldFZlcnNpb25OdW1iZXIoKTtcbiAgICAgICAgICAgIC8vIFNldHVwIGV2ZW50IGhhbmRsZXJzXG4gICAgICAgICAgICB0aGlzLnNldHVwVUlFdmVudEhhbmRsZXJzKCk7XG4gICAgICAgICAgICAvLyBTZXR1cCBtZXNzYWdlIGxpc3RlbmVyc1xuICAgICAgICAgICAgdGhpcy5zZXR1cE1lc3NhZ2VMaXN0ZW5lcnMoKTtcbiAgICAgICAgICAgIC8vIExvYWQgaW5pdGlhbCBkYXRhXG4gICAgICAgICAgICBhd2FpdCB0aGlzLmxvYWRDdXJyZW50VGFiKCk7XG4gICAgICAgICAgICAvLyBMb2FkIHN0YXRzIGZpcnN0IHRvIHNob3cgdGhlbSBpbW1lZGlhdGVseVxuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkQmxvY2tTdGF0cygpO1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkSW5pdGlhbERhdGEoKTtcbiAgICAgICAgICAgIC8vIE5vdGlmeSBiYWNrZ3JvdW5kIHRoYXQgcG9wdXAgaXMgb3BlbmVkXG4gICAgICAgICAgICBhd2FpdCB0aGlzLmFwaS5ub3RpZnlQb3B1cE9wZW5lZCgpO1xuICAgICAgICAgICAgLy8gSW5pdGlhbCByZW5kZXJcbiAgICAgICAgICAgIHRoaXMudWkucmVuZGVyKCk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gaW5pdGlhbGl6ZSBwb3B1cDonLCBlcnJvcik7XG4gICAgICAgICAgICB0aGlzLnVpLnNob3dFcnJvcignRmFpbGVkIHRvIGluaXRpYWxpemUgZXh0ZW5zaW9uJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgc2V0VmVyc2lvbk51bWJlcigpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IG1hbmlmZXN0RGF0YSA9IGNocm9tZS5ydW50aW1lLmdldE1hbmlmZXN0KCk7XG4gICAgICAgICAgICBjb25zdCB2ZXJzaW9uRWxlbWVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJzaW9uTnVtYmVyJyk7XG4gICAgICAgICAgICBpZiAodmVyc2lvbkVsZW1lbnQgJiYgbWFuaWZlc3REYXRhLnZlcnNpb24pIHtcbiAgICAgICAgICAgICAgICB2ZXJzaW9uRWxlbWVudC50ZXh0Q29udGVudCA9IGB2JHttYW5pZmVzdERhdGEudmVyc2lvbn1gO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHNldCB2ZXJzaW9uIG51bWJlcjonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgbG9hZEN1cnJlbnRUYWIoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBbdGFiXSA9IGF3YWl0IGNocm9tZS50YWJzLnF1ZXJ5KHsgYWN0aXZlOiB0cnVlLCBjdXJyZW50V2luZG93OiB0cnVlIH0pO1xuICAgICAgICAgICAgaWYgKHRhYj8udXJsKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaG9zdG5hbWUgPSBuZXcgVVJMKHRhYi51cmwpLmhvc3RuYW1lLnJlcGxhY2UoJ3d3dy4nLCAnJyk7XG4gICAgICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZUhvc3RuYW1lKGhvc3RuYW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBnZXQgY3VycmVudCB0YWI6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNldHVwVUlFdmVudEhhbmRsZXJzKCkge1xuICAgICAgICAvLyBFeHRlbnNpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMudWkub25Ub2dnbGVFeHRlbnNpb24gPSB0aGlzLmhhbmRsZVRvZ2dsZUV4dGVuc2lvbi5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBTdWJtaXQgY2hhbmdlc1xuICAgICAgICB0aGlzLnVpLm9uU3VibWl0Q2hhbmdlcyA9IHRoaXMuaGFuZGxlU3VibWl0Q2hhbmdlcy5iaW5kKHRoaXMpO1xuICAgICAgICAvLyBBZGQvcmVtb3ZlIGl0ZW1zXG4gICAgICAgIHRoaXMudWkub25BZGRJdGVtID0gdGhpcy5oYW5kbGVBZGRJdGVtLmJpbmQodGhpcyk7XG4gICAgICAgIHRoaXMudWkub25SZW1vdmVJdGVtID0gdGhpcy5oYW5kbGVSZW1vdmVJdGVtLmJpbmQodGhpcyk7XG4gICAgICAgIC8vIFJlc2V0IGxpc3RzXG4gICAgICAgIHRoaXMudWkub25SZXNldExpc3RzID0gdGhpcy5oYW5kbGVSZXNldExpc3RzLmJpbmQodGhpcyk7XG4gICAgICAgIC8vIEN1c3RvbWl6YXRpb24gdG9nZ2xlXG4gICAgICAgIHRoaXMudWkub25DdXN0b21pemF0aW9uVG9nZ2xlID0gdGhpcy5oYW5kbGVDdXN0b21pemF0aW9uVG9nZ2xlLmJpbmQodGhpcyk7XG4gICAgICAgIC8vIFNldHRpbmdzXG4gICAgICAgIHRoaXMudWkub25TZXR0aW5nc09wZW4gPSB0aGlzLmhhbmRsZVNldHRpbmdzT3Blbi5iaW5kKHRoaXMpO1xuICAgICAgICB0aGlzLnVpLm9uU2V0dGluZ3NCYWNrID0gdGhpcy5oYW5kbGVTZXR0aW5nc0JhY2suYmluZCh0aGlzKTtcbiAgICAgICAgdGhpcy51aS5vbkJsb2NrQ291bnRlclRvZ2dsZSA9IHRoaXMuaGFuZGxlQmxvY2tDb3VudGVyVG9nZ2xlLmJpbmQodGhpcyk7XG4gICAgICAgIHRoaXMudWkub25GZWVkYmFja1NlbmQgPSB0aGlzLmhhbmRsZUZlZWRiYWNrU2VuZC5iaW5kKHRoaXMpO1xuICAgIH1cbiAgICBhc3luYyBsb2FkSW5pdGlhbERhdGEoKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci5zZXRMb2FkaW5nKHRydWUpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gTG9hZCB1c2VyIHNldHRpbmdzXG4gICAgICAgICAgICBjb25zdCBzZXR0aW5ncyA9IGF3YWl0IHRoaXMuYXBpLmxvYWRVc2VyU2V0dGluZ3MoKTtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7XG4gICAgICAgICAgICAgICAgaXNFeHRlbnNpb25FbmFibGVkOiBzZXR0aW5ncy5leHRlbnNpb25FbmFibGVkLFxuICAgICAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHNldHRpbmdzLnNob3dCbG9ja0NvdW50ZXJcbiAgICAgICAgICAgICAgICAvLyBEb24ndCBzZXQgaXNDdXN0b21pemF0aW9uRW5hYmxlZCBoZXJlIC0gd2FpdCB1bnRpbCB3ZSBrbm93IGlmIHRoZSBzaXRlIGlzIHN1cHBvcnRlZFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBMb2FkIHNpdGUgc2V0dGluZ3NcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZFNpdGVTZXR0aW5ncygpO1xuICAgICAgICAgICAgLy8gTG9hZCBibG9jayBzdGF0c1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkQmxvY2tTdGF0cygpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgaW5pdGlhbCBkYXRhOicsIGVycm9yKTtcbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0Vycm9yKCdGYWlsZWQgdG8gbG9hZCBzZXR0aW5ncycpO1xuICAgICAgICB9XG4gICAgICAgIGZpbmFsbHkge1xuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnNldExvYWRpbmcoZmFsc2UpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGxvYWRTaXRlU2V0dGluZ3MoKSB7XG4gICAgICAgIGNvbnN0IGhvc3RuYW1lID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCkuaG9zdG5hbWU7XG4gICAgICAgIGlmICghaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzaXRlU2V0dGluZ3MgPSBhd2FpdCB0aGlzLmFwaS5nZXRTaXRlU2V0dGluZ3MoaG9zdG5hbWUpO1xuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVNpdGVTZXR0aW5ncyhzaXRlU2V0dGluZ3MpO1xuICAgICAgICAgICAgLy8gSWYgbm8gcHJvZmlsZSBleGlzdHMgKGVtcHR5IGRlZmF1bHQgbGlzdHMpLCBlbnN1cmUgY3VzdG9taXphdGlvbiBpcyBkaXNhYmxlZCBpbiBVSVxuICAgICAgICAgICAgLy8gYnV0IGRvbid0IGNoYW5nZSB0aGUgdXNlcidzIHNhdmVkIHByZWZlcmVuY2VcbiAgICAgICAgICAgIGlmICghc3RhdGVNYW5hZ2VyLmhhc0FjdGl2ZVByb2ZpbGUoKSkge1xuICAgICAgICAgICAgICAgIC8vIEp1c3QgdXBkYXRlIHRoZSBVSSBzdGF0ZSwgZG9uJ3Qgc2F2ZSB0aGlzIGFzIGEgcHJlZmVyZW5jZVxuICAgICAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IGlzQ3VzdG9taXphdGlvbkVuYWJsZWQ6IGZhbHNlIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8gU2l0ZSBoYXMgYSBwcm9maWxlLCBhcHBseSB0aGUgdXNlcidzIHNhdmVkIHByZWZlcmVuY2VcbiAgICAgICAgICAgICAgICBjb25zdCBzZXR0aW5ncyA9IGF3YWl0IHRoaXMuYXBpLmxvYWRVc2VyU2V0dGluZ3MoKTtcbiAgICAgICAgICAgICAgICBzdGF0ZU1hbmFnZXIudXBkYXRlU3RhdGUoeyBpc0N1c3RvbWl6YXRpb25FbmFibGVkOiBzZXR0aW5ncy5jdXN0b21pemF0aW9uVG9nZ2xlIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIGxvYWQgc2l0ZSBzZXR0aW5nczonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgbG9hZEJsb2NrU3RhdHMoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0cyA9IGF3YWl0IHRoaXMuYXBpLmdldEJsb2NrU3RhdHMoKTtcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0cyhzdGF0cy5ibG9ja2VkVG9kYXksIHN0YXRzLnRvdGFsQmxvY2tlZCk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdGYWlsZWQgdG8gbG9hZCBibG9jayBzdGF0czonLCBlcnJvcik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlVG9nZ2xlRXh0ZW5zaW9uKCkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBjb25zdCBuZXdFbmFibGVkID0gIXN0YXRlLmlzRXh0ZW5zaW9uRW5hYmxlZDtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkudG9nZ2xlRXh0ZW5zaW9uKG5ld0VuYWJsZWQpO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICBzdGF0ZU1hbmFnZXIudXBkYXRlU3RhdGUoeyBpc0V4dGVuc2lvbkVuYWJsZWQ6IG5ld0VuYWJsZWQgfSk7XG4gICAgICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKFxuICAgICAgICAgICAgICAgIC8vICAgYEV4dGVuc2lvbiAke25ld0VuYWJsZWQgPyAnZW5hYmxlZCcgOiAnZGlzYWJsZWQnfWAsXG4gICAgICAgICAgICAgICAgLy8gICAnc3VjY2VzcydcbiAgICAgICAgICAgICAgICAvLyApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKHJlc3BvbnNlLmVycm9yIHx8ICdGYWlsZWQgdG8gdG9nZ2xlIGV4dGVuc2lvbicpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byB0b2dnbGUgZXh0ZW5zaW9uJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlU3VibWl0Q2hhbmdlcyh3aGl0ZWxpc3QsIGJsYWNrbGlzdCkge1xuICAgICAgICBjb25zdCBob3N0bmFtZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpLmhvc3RuYW1lO1xuICAgICAgICBpZiAoIWhvc3RuYW1lKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLmFwaS51cGRhdGVDdXN0b21MaXN0cyhob3N0bmFtZSwgd2hpdGVsaXN0LCBibGFja2xpc3QpO1xuICAgICAgICAgICAgaWYgKHJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICBhd2FpdCB0aGlzLmxvYWRTaXRlU2V0dGluZ3MoKTtcbiAgICAgICAgICAgICAgICAvLyB0aGlzLnVpLnNob3dOb3RpZmljYXRpb24oJ0NoYW5nZXMgc2F2ZWQgc3VjY2Vzc2Z1bGx5JywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihyZXNwb25zZS5lcnJvciB8fCAnRmFpbGVkIHRvIHNhdmUgY2hhbmdlcycpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byBzYXZlIGNoYW5nZXMnKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBoYW5kbGVBZGRJdGVtKHZhbHVlLCBsaXN0VHlwZSkge1xuICAgICAgICBjb25zdCBzdGF0ZSA9IHN0YXRlTWFuYWdlci5nZXRTdGF0ZSgpO1xuICAgICAgICBpZiAoIXN0YXRlLnNpdGVTZXR0aW5ncyB8fCAhc3RhdGUuaG9zdG5hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IHsgc2l0ZVNldHRpbmdzIH0gPSBzdGF0ZTtcbiAgICAgICAgY29uc3QgbmV3V2hpdGVsaXN0ID0gWy4uLnNpdGVTZXR0aW5ncy5jdXN0b21XaGl0ZWxpc3RdO1xuICAgICAgICBjb25zdCBuZXdCbGFja2xpc3QgPSBbLi4uc2l0ZVNldHRpbmdzLmN1c3RvbUJsYWNrbGlzdF07XG4gICAgICAgIGlmIChsaXN0VHlwZSA9PT0gJ3doaXRlbGlzdCcpIHtcbiAgICAgICAgICAgIGlmICghbmV3V2hpdGVsaXN0LmluY2x1ZGVzKHZhbHVlKSkge1xuICAgICAgICAgICAgICAgIG5ld1doaXRlbGlzdC5wdXNoKHZhbHVlKTtcbiAgICAgICAgICAgICAgICAvLyBSZW1vdmUgZnJvbSBibGFja2xpc3QgaWYgZXhpc3RzXG4gICAgICAgICAgICAgICAgY29uc3QgYmxhY2tsaXN0SW5kZXggPSBuZXdCbGFja2xpc3QuaW5kZXhPZih2YWx1ZSk7XG4gICAgICAgICAgICAgICAgaWYgKGJsYWNrbGlzdEluZGV4ID4gLTEpIHtcbiAgICAgICAgICAgICAgICAgICAgbmV3QmxhY2tsaXN0LnNwbGljZShibGFja2xpc3RJbmRleCwgMSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgaWYgKCFuZXdCbGFja2xpc3QuaW5jbHVkZXModmFsdWUpKSB7XG4gICAgICAgICAgICAgICAgbmV3QmxhY2tsaXN0LnB1c2godmFsdWUpO1xuICAgICAgICAgICAgICAgIC8vIFJlbW92ZSBmcm9tIHdoaXRlbGlzdCBpZiBleGlzdHNcbiAgICAgICAgICAgICAgICBjb25zdCB3aGl0ZWxpc3RJbmRleCA9IG5ld1doaXRlbGlzdC5pbmRleE9mKHZhbHVlKTtcbiAgICAgICAgICAgICAgICBpZiAod2hpdGVsaXN0SW5kZXggPiAtMSkge1xuICAgICAgICAgICAgICAgICAgICBuZXdXaGl0ZWxpc3Quc3BsaWNlKHdoaXRlbGlzdEluZGV4LCAxKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gVXBkYXRlIHN0YXRlIGFuZCBzYXZlXG4gICAgICAgIGF3YWl0IHRoaXMuaGFuZGxlU3VibWl0Q2hhbmdlcyhuZXdXaGl0ZWxpc3QsIG5ld0JsYWNrbGlzdCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVJlbW92ZUl0ZW0odmFsdWUsIGxpc3RUeXBlKSB7XG4gICAgICAgIGNvbnN0IHN0YXRlID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCk7XG4gICAgICAgIGlmICghc3RhdGUuc2l0ZVNldHRpbmdzIHx8ICFzdGF0ZS5ob3N0bmFtZSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3QgeyBzaXRlU2V0dGluZ3MgfSA9IHN0YXRlO1xuICAgICAgICBjb25zdCBuZXdXaGl0ZWxpc3QgPSBzaXRlU2V0dGluZ3MuY3VzdG9tV2hpdGVsaXN0LmZpbHRlcihpdGVtID0+IGl0ZW0gIT09IHZhbHVlKTtcbiAgICAgICAgY29uc3QgbmV3QmxhY2tsaXN0ID0gc2l0ZVNldHRpbmdzLmN1c3RvbUJsYWNrbGlzdC5maWx0ZXIoaXRlbSA9PiBpdGVtICE9PSB2YWx1ZSk7XG4gICAgICAgIC8vIFVwZGF0ZSBzdGF0ZSBhbmQgc2F2ZVxuICAgICAgICBhd2FpdCB0aGlzLmhhbmRsZVN1Ym1pdENoYW5nZXMobmV3V2hpdGVsaXN0LCBuZXdCbGFja2xpc3QpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVSZXNldExpc3RzKCkge1xuICAgICAgICBjb25zdCBjb25maXJtZWQgPSB3aW5kb3cuY29uZmlybSgnQXJlIHlvdSBzdXJlIHlvdSB3YW50IHRvIHJlc2V0IGFsbCBjdXN0b20gd2hpdGVsaXN0IGFuZCBibGFja2xpc3QgaXRlbXM/IFRoaXMgYWN0aW9uIGNhbm5vdCBiZSB1bmRvbmUuJyk7XG4gICAgICAgIGlmIChjb25maXJtZWQpIHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuaGFuZGxlU3VibWl0Q2hhbmdlcyhbXSwgW10pO1xuICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKCdMaXN0cyBoYXZlIGJlZW4gcmVzZXQnLCAnc3VjY2VzcycpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUN1c3RvbWl6YXRpb25Ub2dnbGUoZW5hYmxlZCkge1xuICAgICAgICAvLyBEb24ndCBhbGxvdyBlbmFibGluZyBjdXN0b21pemF0aW9uIGlmIG5vIHByb2ZpbGUgZXhpc3RzXG4gICAgICAgIGlmICghc3RhdGVNYW5hZ2VyLmhhc0FjdGl2ZVByb2ZpbGUoKSkge1xuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIHRvZ2dsZSBpbiB0aGUgVUlcbiAgICAgICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IGlzQ3VzdG9taXphdGlvbkVuYWJsZWQ6IGZhbHNlIH0pO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHN0YXRlTWFuYWdlci50b2dnbGVDdXN0b21pemF0aW9uKGVuYWJsZWQpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gT25seSBzYXZlIHRoZSBwcmVmZXJlbmNlIGlmIHdlJ3JlIG9uIGEgc3VwcG9ydGVkIHNpdGVcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkuc2F2ZVVzZXJTZXR0aW5ncyh7IGN1c3RvbWl6YXRpb25Ub2dnbGU6IGVuYWJsZWQgfSk7XG4gICAgICAgICAgICBpZiAoIXJlc3BvbnNlLnN1Y2Nlc3MpIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IocmVzcG9uc2UuZXJyb3IgfHwgJ0ZhaWxlZCB0byBzYXZlIHNldHRpbmcnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIFRyaWdnZXIgcmUtYW5hbHlzaXMgb24gYWxsIHRhYnMgc2luY2UgY3VzdG9taXphdGlvbiB0b2dnbGUgYWZmZWN0cyBmaWx0ZXJpbmdcbiAgICAgICAgICAgIGNvbnN0IGhvc3RuYW1lID0gc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCkuaG9zdG5hbWU7XG4gICAgICAgICAgICBpZiAoaG9zdG5hbWUpIHtcbiAgICAgICAgICAgICAgICAvLyBTZW5kIGEgbWVzc2FnZSB0byBiYWNrZ3JvdW5kIHRvIHRyaWdnZXIgcmUtYW5hbHlzaXNcbiAgICAgICAgICAgICAgICBhd2FpdCBjaHJvbWUucnVudGltZS5zZW5kTWVzc2FnZSh7XG4gICAgICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuVVBEQVRFX0NVU1RPTV9MSVNUUyxcbiAgICAgICAgICAgICAgICAgICAgaG9zdG5hbWUsXG4gICAgICAgICAgICAgICAgICAgIGN1c3RvbVdoaXRlbGlzdDogc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCkuc2l0ZVNldHRpbmdzPy5jdXN0b21XaGl0ZWxpc3QgfHwgW10sXG4gICAgICAgICAgICAgICAgICAgIGN1c3RvbUJsYWNrbGlzdDogc3RhdGVNYW5hZ2VyLmdldFN0YXRlKCkuc2l0ZVNldHRpbmdzPy5jdXN0b21CbGFja2xpc3QgfHwgW11cbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIC8vIFJldmVydCBvbiBlcnJvclxuICAgICAgICAgICAgc3RhdGVNYW5hZ2VyLnRvZ2dsZUN1c3RvbWl6YXRpb24oIWVuYWJsZWQpO1xuICAgICAgICAgICAgdGhpcy51aS5zaG93RXJyb3IoJ0ZhaWxlZCB0byBzYXZlIGN1c3RvbWl6YXRpb24gc2V0dGluZycpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGhhbmRsZVNldHRpbmdzT3BlbigpIHtcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVN0YXRlKHsgY3VycmVudFZpZXc6ICdzZXR0aW5ncycgfSk7XG4gICAgICAgIHRoaXMudWkucmVzZXRGZWVkYmFja0Zvcm0oKTtcbiAgICAgICAgLy8gRm9yY2UgVUkgcmVuZGVyIHRvIGVuc3VyZSB2aWV3IGNoYW5nZSBpcyBhcHBsaWVkXG4gICAgICAgIHRoaXMudWkucmVuZGVyKCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVNldHRpbmdzQmFjaygpIHtcbiAgICAgICAgY29uc3Qgc3RhdGUgPSBzdGF0ZU1hbmFnZXIuZ2V0U3RhdGUoKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIC8vIFNhdmUgc2V0dGluZ3NcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5hcGkuc2F2ZVVzZXJTZXR0aW5ncyh7XG4gICAgICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogc3RhdGUuc2hvd0Jsb2NrQ291bnRlclxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2Vzcykge1xuICAgICAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbignU2V0dGluZ3Mgc2F2ZWQnLCAnc3VjY2VzcycpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgY29uc29sZS5lcnJvcignRmFpbGVkIHRvIHNhdmUgc2V0dGluZ3M6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgICAgIC8vIFJldHVybiB0byBtYWluIHZpZXdcbiAgICAgICAgc3RhdGVNYW5hZ2VyLnVwZGF0ZVN0YXRlKHsgY3VycmVudFZpZXc6ICdtYWluJyB9KTtcbiAgICAgICAgLy8gRm9yY2UgVUkgcmVuZGVyIHRvIGVuc3VyZSB2aWV3IGNoYW5nZSBpcyBhcHBsaWVkXG4gICAgICAgIHRoaXMudWkucmVuZGVyKCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUJsb2NrQ291bnRlclRvZ2dsZShlbmFibGVkKSB7XG4gICAgICAgIHN0YXRlTWFuYWdlci51cGRhdGVTdGF0ZSh7IHNob3dCbG9ja0NvdW50ZXI6IGVuYWJsZWQgfSk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUZlZWRiYWNrU2VuZChmZWVkYmFjaykge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgLy8gR2V0IHZpc2l0b3IgSUQgZnJvbSBzdG9yYWdlXG4gICAgICAgICAgICBjb25zdCBzdG9yYWdlUmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFsndG9wYXpfdmlzaXRvcl9pZCddKTtcbiAgICAgICAgICAgIGNvbnN0IHZpc2l0b3JJZCA9IHN0b3JhZ2VSZXN1bHQudG9wYXpfdmlzaXRvcl9pZCB8fCAndW5rbm93bic7XG4gICAgICAgICAgICAvLyBTZW5kIGZlZWRiYWNrIHRvIERpc2NvcmQgd2ViaG9va1xuICAgICAgICAgICAgY29uc3Qgd2ViaG9va1VybCA9ICdodHRwczovL2Rpc2NvcmQuY29tL2FwaS93ZWJob29rcy8xMzk3OTQ4NjExNTAwNzA3OTIxL0xLaXB3LU5oLTlzVVRqX2hZajlJUWZmTzdSREFmR1lIdVplUWYxbUxVZ184amk1MkROSEswR0g5SDlzX3B0dEVlSWRNJztcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2god2ViaG9va1VybCwge1xuICAgICAgICAgICAgICAgIG1ldGhvZDogJ1BPU1QnLFxuICAgICAgICAgICAgICAgIGhlYWRlcnM6IHtcbiAgICAgICAgICAgICAgICAgICAgJ0NvbnRlbnQtVHlwZSc6ICdhcHBsaWNhdGlvbi9qc29uJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHtcbiAgICAgICAgICAgICAgICAgICAgY29udGVudDogYFxcYCR7dmlzaXRvcklkfVxcYFxcblxcbiR7ZmVlZGJhY2t9YFxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmICghcmVzcG9uc2Uub2spIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEZhaWxlZCB0byBzZW5kIGZlZWRiYWNrOiAke3Jlc3BvbnNlLnN0YXR1c31gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrU3VjY2VzcygpO1xuICAgICAgICAgICAgLy8gdGhpcy51aS5zaG93Tm90aWZpY2F0aW9uKCdUaGFua3MgZm9yIHlvdXIgZmVlZGJhY2shJywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBzZW5kIGZlZWRiYWNrOicsIGVycm9yKTtcbiAgICAgICAgICAgIC8vIFN0aWxsIHNob3cgc3VjY2VzcyB0byB1c2VyXG4gICAgICAgICAgICB0aGlzLnVpLnNob3dGZWVkYmFja1N1Y2Nlc3MoKTtcbiAgICAgICAgICAgIC8vIHRoaXMudWkuc2hvd05vdGlmaWNhdGlvbignVGhhbmtzIGZvciB5b3VyIGZlZWRiYWNrIScsICdzdWNjZXNzJyk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgc2V0dXBNZXNzYWdlTGlzdGVuZXJzKCkge1xuICAgICAgICAvLyBDdXJyZW50bHkgbm8gbWVzc2FnZSBsaXN0ZW5lcnMgbmVlZGVkXG4gICAgICAgIC8vIENhbiBiZSBleHRlbmRlZCBpbiB0aGUgZnV0dXJlIGlmIG5lZWRlZFxuICAgIH1cbiAgICBhc3luYyBpc0N1cnJlbnRTaXRlQWxsb3dlZCgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IFt0YWJdID0gYXdhaXQgY2hyb21lLnRhYnMucXVlcnkoeyBhY3RpdmU6IHRydWUsIGN1cnJlbnRXaW5kb3c6IHRydWUgfSk7XG4gICAgICAgICAgICBpZiAoIXRhYj8udXJsKVxuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIGNvbnN0IHVybCA9IG5ldyBVUkwodGFiLnVybCk7XG4gICAgICAgICAgICBjb25zdCBob3N0bmFtZSA9IHVybC5ob3N0bmFtZS50b0xvd2VyQ2FzZSgpLnJlcGxhY2UoL153d3dcXC4vLCAnJyk7XG4gICAgICAgICAgICAvLyBMaXN0IG9mIGFsbG93ZWQgZXh0ZW5zaW9uIHNpdGVzXG4gICAgICAgICAgICBjb25zdCBhbGxvd2VkU2l0ZXMgPSBbJ3lvdXR1YmUuY29tJywgJ3R3aXR0ZXIuY29tJywgJ3guY29tJywgJ2xpbmtlZGluLmNvbScsICdyZWRkaXQuY29tJ107XG4gICAgICAgICAgICByZXR1cm4gYWxsb3dlZFNpdGVzLnNvbWUoc2l0ZSA9PiB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGhvc3RuYW1lID09PSBzaXRlIHx8IGhvc3RuYW1lLmVuZHNXaXRoKCcuJyArIHNpdGUpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICB9XG59XG4vLyBJbml0aWFsaXplIHBvcHVwIHdoZW4gRE9NIGlzIHJlYWR5XG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgICAgICAgbmV3IFBvcHVwQ29udHJvbGxlcigpO1xuICAgIH0pO1xufVxuZWxzZSB7XG4gICAgbmV3IFBvcHVwQ29udHJvbGxlcigpO1xufVxuIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9