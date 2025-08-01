/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/content/core/ConfigManager.ts":
/*!*******************************************!*\
  !*** ./src/content/core/ConfigManager.ts ***!
  \*******************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ConfigManager: () => (/* binding */ ConfigManager)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

class ConfigManager {
    constructor(eventBus) {
        this.siteConfigs = {};
        this.eventBus = eventBus;
        this.config = this.getDefaultConfig();
    }
    /**
     * Get default configuration
     */
    getDefaultConfig() {
        return {
            tagsToIgnore: [],
            tagsToCollapse: [],
            skipExtraction: true,
            hidingMethod: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY,
            showBlockCounter: true
        };
    }
    async setConfigFromUrl(url) {
        try {
            await this.loadConfig();
            let matchedConfig = null;
            let matchedSiteName = null;
            for (const [siteName, siteConfig] of Object.entries(this.siteConfigs)) {
                if (siteConfig.urlPattern) {
                    try {
                        const pattern = new RegExp(siteConfig.urlPattern);
                        const matches = pattern.test(url);
                        if (matches) {
                            matchedConfig = siteConfig;
                            matchedSiteName = siteName;
                            break;
                        }
                    }
                    catch (regexError) {
                        // Invalid regex, skip this config
                    }
                }
            }
            if (matchedConfig) {
                this.applyConfig(matchedConfig);
                return;
            }
            // No specific config found, use defaults
            this.resetToDefaults();
        }
        catch (error) {
            this.resetToDefaults();
            throw error;
        }
    }
    /**
     * Apply configuration
     */
    applyConfig(config) {
        if (!config || typeof config !== 'object') {
            return;
        }
        // Map SiteConfig to ContentConfig
        const contentConfig = {
            tagsToIgnore: config.tagsToIgnore,
            tagsToCollapse: config.tagsToCollapse,
            skipExtraction: config.skipExtraction,
            hidingMethod: config.hidingMethod,
        };
        this.config = { ...this.config, ...contentConfig };
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS.CONFIG_UPDATED, this.config);
    }
    resetConfig() {
        const oldConfig = { ...this.config };
        this.config = this.getDefaultConfig();
        if (JSON.stringify(oldConfig) !== JSON.stringify(this.config)) {
            this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS.CONFIG_RESET, this.config);
        }
    }
    getConfig() {
        return { ...this.config };
    }
    /**
     * Get tags to ignore
     */
    getTagsToIgnore() {
        return [...this.config.tagsToIgnore];
    }
    /**
     * Get tags to collapse
     */
    getTagsToCollapse() {
        return Array.isArray(this.config.tagsToCollapse) ? [...this.config.tagsToCollapse] : [];
    }
    /**
     * Check if extraction should be skipped
     */
    shouldSkipExtraction() {
        return this.config.skipExtraction;
    }
    /**
     * Get hiding method
     */
    getHidingMethod() {
        return this.config.hidingMethod;
    }
    /**
     * Check if block counter should be shown
     */
    getShowBlockCounter() {
        return this.config.showBlockCounter !== false;
    }
    /**
     * Update specific config property
     */
    updateConfigProperty(key, value) {
        if (key in this.config) {
            const oldValue = this.config[key];
            this.config[key] = value;
            if (oldValue !== value) {
                this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS.CONFIG_UPDATED, this.config);
            }
        }
    }
    destroy() {
        this.resetConfig();
    }
    async loadConfig() {
        try {
            const configUrl = chrome.runtime.getURL('content/config.json');
            const response = await fetch(configUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const config = await response.json();
            this.siteConfigs = config;
            return config;
        }
        catch (error) {
            this.siteConfigs = {};
            throw error;
        }
    }
    resetToDefaults() {
        this.resetConfig();
    }
}


/***/ }),

/***/ "./src/content/core/EventBus.ts":
/*!**************************************!*\
  !*** ./src/content/core/EventBus.ts ***!
  \**************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   EVENTS: () => (/* reexport safe */ _shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS),
/* harmony export */   EventBus: () => (/* binding */ EventBus)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

/**
 * EventBus provides a decoupled communication mechanism between modules
 * using the publish-subscribe pattern
 */
class EventBus {
    constructor() {
        this.events = new Map();
        this.oneTimeEvents = new Map();
    }
    /**
     * Subscribe to an event
     * @param event - Event name
     * @param callback - Callback function
     * @returns Unsubscribe function
     */
    on(event, callback) {
        if (!this.events.has(event)) {
            this.events.set(event, new Set());
        }
        this.events.get(event).add(callback);
        // Return unsubscribe function
        return () => this.off(event, callback);
    }
    /**
     * Subscribe to an event only once
     * @param event - Event name
     * @param callback - Callback function
     */
    once(event, callback) {
        const wrappedCallback = (data) => {
            callback(data);
            this.off(event, wrappedCallback);
        };
        this.on(event, wrappedCallback);
    }
    /**
     * Unsubscribe from an event
     * @param event - Event name
     * @param callback - Callback function
     */
    off(event, callback) {
        if (!this.events.has(event)) {
            return;
        }
        this.events.get(event).delete(callback);
        if (this.events.get(event).size === 0) {
            this.events.delete(event);
        }
    }
    /**
     * Emit an event
     * @param event - Event name
     * @param data - Data to pass to callbacks
     */
    emit(event, data) {
        if (!this.events.has(event)) {
            return;
        }
        const callbacks = this.events.get(event);
        callbacks.forEach(callback => {
            try {
                callback(data);
            }
            catch (error) {
                // Silently handle errors to prevent one listener from breaking others
            }
        });
    }
    /**
     * Remove all listeners for an event
     * @param event - Event name (optional)
     */
    removeAllListeners(event) {
        if (event) {
            this.events.delete(event);
        }
        else {
            this.events.clear();
        }
    }
    /**
     * Get listener count for an event
     * @param event - Event name
     * @returns Number of listeners
     */
    listenerCount(event) {
        return this.events.has(event) ? this.events.get(event).size : 0;
    }
    /**
     * Destroy the event bus
     */
    destroy() {
        this.events.clear();
        this.oneTimeEvents.clear();
    }
}



/***/ }),

/***/ "./src/content/core/ExtensionController.ts":
/*!*************************************************!*\
  !*** ./src/content/core/ExtensionController.ts ***!
  \*************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ExtensionController: () => (/* binding */ ExtensionController),
/* harmony export */   "default": () => (__WEBPACK_DEFAULT_EXPORT__)
/* harmony export */ });
/* harmony import */ var _EventBus__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./EventBus */ "./src/content/core/EventBus.ts");
/* harmony import */ var _ConfigManager__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! ./ConfigManager */ "./src/content/core/ConfigManager.ts");
/* harmony import */ var _grid_GridManager__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! ../grid/GridManager */ "./src/content/grid/GridManager.ts");
/* harmony import */ var _grid_ContentFingerprint__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ../grid/ContentFingerprint */ "./src/content/grid/ContentFingerprint.ts");
/* harmony import */ var _observers_DOMObserver__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__(/*! ../observers/DOMObserver */ "./src/content/observers/DOMObserver.ts");
/* harmony import */ var _messaging_MessageHandler__WEBPACK_IMPORTED_MODULE_5__ = __webpack_require__(/*! ../messaging/MessageHandler */ "./src/content/messaging/MessageHandler.ts");
/* harmony import */ var _ui_NotificationManager__WEBPACK_IMPORTED_MODULE_6__ = __webpack_require__(/*! ../ui/NotificationManager */ "./src/content/ui/NotificationManager.ts");
/* harmony import */ var _ui_ElementEffects__WEBPACK_IMPORTED_MODULE_7__ = __webpack_require__(/*! ../ui/ElementEffects */ "./src/content/ui/ElementEffects.ts");
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_8__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");









class ExtensionController {
    constructor() {
        this.isDisabled = false;
        this.analysisTimeout = null;
        this.eventBus = new _EventBus__WEBPACK_IMPORTED_MODULE_0__.EventBus();
        this.configManager = new _ConfigManager__WEBPACK_IMPORTED_MODULE_1__.ConfigManager(this.eventBus);
        this.gridManager = new _grid_GridManager__WEBPACK_IMPORTED_MODULE_2__.GridManager();
        this.domObserver = new _observers_DOMObserver__WEBPACK_IMPORTED_MODULE_4__.DOMObserver(this.eventBus);
        this.messageHandler = new _messaging_MessageHandler__WEBPACK_IMPORTED_MODULE_5__.MessageHandler(this.eventBus);
        this.notificationManager = new _ui_NotificationManager__WEBPACK_IMPORTED_MODULE_6__.NotificationManager();
        this.elementEffects = new _ui_ElementEffects__WEBPACK_IMPORTED_MODULE_7__.ElementEffects();
        this.contentFingerprint = new _grid_ContentFingerprint__WEBPACK_IMPORTED_MODULE_3__.ContentFingerprint();
        this.elementsAnalyzedInCurrentCycle = new Map();
        this.setupEventListeners();
        this.messageHandler.setupMessageListener();
    }
    setupEventListeners() {
        this.eventBus.on(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.EVENTS.DOM_MUTATED, async (data) => {
            await this.handleDOMMutation(data);
        });
        this.eventBus.on("message:disable", ({ revive, sendResponse }) => {
            this.handleDisable(revive, sendResponse);
        });
        this.eventBus.on("message:enable", ({ config, sendResponse }) => {
            this.handleEnable(config, sendResponse);
        });
        this.eventBus.on("message:hide-grid-children", ({ gridInstructions, totalFlaggedCount, sendResponse }) => {
            this.handleHideGridChildren(gridInstructions, totalFlaggedCount, sendResponse);
        });
        this.eventBus.on("message:stop-observing", ({ sendResponse }) => {
            this.handleStopObserving(sendResponse);
        });
        this.eventBus.on("message:unhide-element", ({ elementId, sendResponse }) => {
            this.handleUnhideElement(elementId, sendResponse);
        });
        this.eventBus.on("message:restore-all-elements", ({ sendResponse }) => {
            this.handleRestoreAllElements(sendResponse);
        });
        this.eventBus.on("message:get-hidden-elements", ({ sendResponse }) => {
            this.handleGetHiddenElements(sendResponse);
        });
        this.eventBus.on("message:url-changed", ({ url }) => {
            this.handleUrlChanged(url);
        });
        this.eventBus.on("message:error", ({ errorMessage, errorType, sendResponse }) => {
            this.handleError(errorMessage, errorType, sendResponse);
        });
        this.eventBus.on(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.EVENTS.CONFIG_UPDATED, (config) => {
            this.handleConfigUpdate(config);
        });
    }
    handleConfigUpdate(config) {
        if (!config) {
            return;
        }
        if (config.tagsToIgnore) {
            this.gridManager.setTagsToIgnore(config.tagsToIgnore);
            this.domObserver.setTagsToIgnore?.(config.tagsToIgnore);
        }
        if (config.showBlockCounter !== undefined) {
            this.notificationManager.setEnabled(config.showBlockCounter);
        }
    }
    /**
     * Check if toast notifications are enabled by querying background
     */
    async isToastEnabled() {
        try {
            const response = await this.messageHandler.sendMessageToBackground({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_8__.MESSAGE_TYPES.GET_TOAST_ENABLED
            });
            if (response.success && response.data && 'showBlockCounter' in response.data) {
                return response.data.showBlockCounter;
            }
            else {
                return true; // Default to enabled if we can't get the setting
            }
        }
        catch (error) {
            return true; // Default to enabled if there's an error
        }
    }
    async enable() {
        // Don't enable if page is not ready (prefetched or hidden)
        if (!this.isPageReady()) {
            return;
        }
        try {
            const result = await chrome.storage.local.get(['extensionEnabled']);
            const isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
            if (!isExtensionEnabled) {
                this.isDisabled = true;
                return;
            }
        }
        catch (error) {
            // Continue if storage check fails
        }
        this.isDisabled = false;
        // Clear any existing blurs before re-analyzing
        this.elementEffects.clearAllBlurs();
        await this.configManager.setConfigFromUrl(window.location.href);
        // Auto-click Videos filter on YouTube search results
        await this.autoClickYouTubeVideosFilter();
        const shouldSkip = this.configManager.shouldSkipExtraction();
        if (!shouldSkip) {
            await this.performInitialExtraction();
        }
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.EVENTS.EXTENSION_ENABLED);
    }
    async disable(revive = true) {
        this.isDisabled = true;
        this.domObserver.stopObserving();
        this.clearAnalysisTimeout();
        if (revive) {
            await this.elementEffects.restoreAllElements();
        }
        this.gridManager.reset();
        this.contentFingerprint.clear();
        this.notificationManager.hide();
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.EVENTS.EXTENSION_DISABLED);
    }
    async autoClickYouTubeVideosFilter() {
        // Only run on YouTube search results pages
        if (!window.location.href.includes('youtube.com/results')) {
            return;
        }
        // Retry logic in case filters haven't loaded
        const maxRetries = 5;
        const retryDelay = 500;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                // Wait before each attempt
                if (attempt > 0) {
                    await new Promise(resolve => setTimeout(resolve, retryDelay));
                }
                // Find all chip renderers with more specific selectors
                const chips = document.querySelectorAll('yt-chip-cloud-chip-renderer[chip-style="STYLE_HOME_FILTER"]');
                if (chips.length === 0) {
                    continue; // Retry if no chips found yet
                }
                for (const chip of chips) {
                    // Look for the chip shape button text more specifically
                    const buttonText = chip.querySelector('chip-shape button .ytChipShapeChip')?.textContent?.trim();
                    if (buttonText === 'Videos') {
                        // Check if it's not already selected
                        const isSelected = chip.hasAttribute('selected') ||
                            chip.classList.contains('iron-selected') ||
                            chip.querySelector('button[aria-selected="true"]') !== null;
                        if (!isSelected) {
                            // Find the button and click it
                            const button = chip.querySelector('chip-shape button') || chip.querySelector('button');
                            if (button) {
                                button.click();
                                console.log('Auto-clicked Videos filter on YouTube search');
                                return; // Success, exit function
                            }
                        }
                        else {
                            // Already selected, nothing to do
                            return;
                        }
                    }
                }
                // If we got here, Videos filter wasn't found, continue retrying
            }
            catch (error) {
                // Silently fail on errors and retry
                if (attempt === maxRetries - 1) {
                    console.debug('Failed to auto-click Videos filter after retries:', error);
                }
            }
        }
    }
    async performInitialExtraction() {
        // Clear tracking of analyzed elements for new cycle
        this.elementsAnalyzedInCurrentCycle.clear();
        const analysisRequired = await this.checkAnalysisRequired();
        if (!analysisRequired) {
            return;
        }
        this.gridManager.findAllGridContainers();
        const elementsToBlur = this.gridManager.getElementsToBlur();
        const blurredCount = this.elementEffects.blurElements(elementsToBlur);
        const allGrids = this.gridManager.getAllGrids();
        const gridStructure = {
            timestamp: new Date().toISOString(),
            totalGrids: 0,
            grids: []
        };
        for (const grid of allGrids) {
            const childrenToAnalyze = [];
            for (const child of grid.children) {
                const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
                if (autoDeleteResult.shouldDelete) {
                    const hidingMethod = this.configManager.getHidingMethod();
                    const hiddenCount = this.elementEffects.hideElements([{
                            id: child.id,
                            element: child.element
                        }], hidingMethod);
                }
                else {
                    // Include ALL grid children regardless of fingerprint status for re-analysis
                    childrenToAnalyze.push(child);
                    // Track that this element was sent for analysis
                    const elementState = this.elementEffects.getElementState(child.element);
                    this.elementsAnalyzedInCurrentCycle.set(child.id, {
                        id: child.id,
                        element: child.element,
                        wasHidden: elementState.hidden === true
                    });
                }
            }
            if (childrenToAnalyze.length > 0) {
                gridStructure.grids.push({
                    id: grid.id,
                    totalChildren: childrenToAnalyze.length,
                    gridTag: this.gridManager.getBestAccessibilitySelector(grid.element),
                    children: childrenToAnalyze.map(child => ({
                        id: child.id,
                        text: child.text,
                        image: child.image
                    }))
                });
            }
        }
        gridStructure.totalGrids = gridStructure.grids.length;
        if (gridStructure.totalGrids > 0) {
            this.sendGridStructureForAnalysis(gridStructure);
            for (const gridData of gridStructure.grids) {
                const grid = this.gridManager.getGridById(gridData.id);
                if (grid) {
                    const elementsToStore = [];
                    for (const childData of gridData.children) {
                        const child = grid.children.find(c => c.id === childData.id);
                        if (child && child.element) {
                            elementsToStore.push(child.element);
                        }
                    }
                    if (elementsToStore.length > 0) {
                        this.contentFingerprint.storeFingerprints(elementsToStore);
                    }
                }
            }
        }
        this.domObserver.startObserving();
    }
    async handleUrlChanged(url) {
        this.clearAnalysisTimeout();
        this.gridManager.reset();
        await this.configManager.setConfigFromUrl(url);
        // Auto-click Videos filter on YouTube search results
        await this.autoClickYouTubeVideosFilter();
    }
    async handleDOMMutation(data) {
        if (this.isDisabled) {
            return;
        }
        if (this.configManager.shouldSkipExtraction()) {
            return;
        }
        // Check if analysis is required before doing any work
        const analysisRequired = await this.checkAnalysisRequired();
        if (!analysisRequired) {
            return;
        }
        const previousGrids = this.gridManager.getAllGrids().map((grid) => ({
            id: grid.id,
            element: grid.element,
            childrenData: new Map(grid.children.map((child) => [child.id, child.text])),
        }));
        const newGrids = this.gridManager.findAllGridContainers();
        const currentGrids = this.gridManager.getAllGrids();
        const gridStructure = [];
        for (const grid of newGrids) {
            const childrenToAnalyze = [];
            for (const child of grid.children) {
                const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
                if (autoDeleteResult.shouldDelete) {
                    const hidingMethod = this.configManager.getHidingMethod();
                    const hiddenCount = this.elementEffects.hideElements([{
                            id: child.id,
                            element: child.element
                        }], hidingMethod);
                }
                else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
                    childrenToAnalyze.push(child);
                }
            }
            if (childrenToAnalyze.length > 0) {
                this.elementEffects.blurElements(childrenToAnalyze);
                gridStructure.push({
                    id: grid.id,
                    totalChildren: grid.children.length,
                    gridTag: this.gridManager.getBestAccessibilitySelector(grid.element),
                    children: childrenToAnalyze.map((child) => ({
                        id: child.id,
                        text: child.text,
                        image: child.image,
                    })),
                });
            }
        }
        for (const previousGrid of previousGrids) {
            const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
            if (!currentGrid)
                continue;
            this.gridManager.updateGridChildren(currentGrid);
            const newChildren = currentGrid.children.filter((child) => !previousGrid.childrenData.has(child.id));
            const changedChildren = currentGrid.children.filter((child) => previousGrid.childrenData.has(child.id) &&
                previousGrid.childrenData.get(child.id) !== child.text);
            const childrenToAnalyze = [];
            for (const child of [...newChildren, ...changedChildren]) {
                const autoDeleteResult = this.contentFingerprint.checkForAutoDelete(child.element);
                if (autoDeleteResult.shouldDelete) {
                    const hidingMethod = this.configManager.getHidingMethod();
                    const hiddenCount = this.elementEffects.hideElements([{
                            id: child.id,
                            element: child.element
                        }], hidingMethod);
                }
                else if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
                    childrenToAnalyze.push(child);
                }
            }
            if (childrenToAnalyze.length > 0) {
                this.elementEffects.blurElements(childrenToAnalyze);
                gridStructure.push({
                    id: currentGrid.id,
                    totalChildren: currentGrid.children.length,
                    gridTag: this.gridManager.getBestAccessibilitySelector(currentGrid.element),
                    children: childrenToAnalyze.map((child) => ({
                        id: child.id,
                        text: child.text,
                        image: child.image,
                    })),
                });
            }
        }
        if (gridStructure.length > 0) {
            const analysisData = {
                timestamp: new Date().toISOString(),
                totalGrids: gridStructure.length,
                grids: gridStructure,
            };
            this.sendGridStructureForAnalysis(analysisData);
            for (const grid of gridStructure) {
                const gridObj = this.gridManager.getGridById(grid.id);
                if (gridObj) {
                    const elementsToStore = [];
                    for (const childData of grid.children) {
                        const child = gridObj.children.find(c => c.id === childData.id);
                        if (child && child.element) {
                            elementsToStore.push(child.element);
                        }
                    }
                    if (elementsToStore.length > 0) {
                        this.contentFingerprint.storeFingerprints(elementsToStore);
                    }
                }
            }
        }
    }
    /**
     * Check if page is ready for analysis (not prefetched)
     */
    isPageReady() {
        return document.visibilityState === 'visible' &&
            !document.hidden &&
            window.location.href !== 'chrome://newtab/' &&
            window.location.href !== 'about:blank';
    }
    async checkAnalysisRequired() {
        // Don't analyze if we're on a prefetched/hidden page
        if (!this.isPageReady()) {
            return false;
        }
        try {
            const response = await this.messageHandler.sendMessageToBackground({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_8__.MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
                gridStructure: null,
            });
            return response.data?.analysisRequired || false;
        }
        catch (error) {
            // If check fails, assume analysis is required and continue
            return true;
        }
    }
    async sendGridStructureForAnalysis(gridStructure) {
        if (this.isDisabled || !gridStructure || gridStructure.totalGrids === 0) {
            return;
        }
        this.clearAnalysisTimeout();
        await this.autoCollapseElements();
        this.analysisTimeout = window.setTimeout(() => {
            if (!this.isDisabled) {
                this.elementEffects.clearAllBlurs();
            }
            this.analysisTimeout = null;
        }, _shared_constants__WEBPACK_IMPORTED_MODULE_8__.TIMINGS.ANALYSIS_TIMEOUT);
        this.messageHandler
            .sendMessageToBackground({
            type: _shared_constants__WEBPACK_IMPORTED_MODULE_8__.MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
            gridStructure: gridStructure,
        })
            .catch(() => { });
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.EVENTS.ANALYSIS_REQUESTED, gridStructure);
    }
    async autoCollapseElements() {
        const tagsToCollapse = this.configManager.getTagsToCollapse();
        if (!tagsToCollapse || tagsToCollapse.length === 0) {
            return;
        }
        const hidingMethod = this.configManager.getHidingMethod();
        const hiddenCount = this.elementEffects.hideElementsBySelectors(tagsToCollapse, hidingMethod);
    }
    clearAnalysisTimeout() {
        if (this.analysisTimeout) {
            clearTimeout(this.analysisTimeout);
            this.analysisTimeout = null;
        }
    }
    handleDisable(revive, sendResponse) {
        this.disable(revive);
        sendResponse(this.messageHandler.createResponse(true, "Extension disabled and all functionality stopped"));
    }
    async handleEnable(config, sendResponse) {
        await this.enable();
        sendResponse(this.messageHandler.createResponse(true, "Extension enabled and functionality restored"));
    }
    async handleHideGridChildren(gridInstructions, totalFlaggedCount, sendResponse) {
        if (this.isDisabled) {
            sendResponse(this.messageHandler.createResponse(false, "Extension is disabled", {
                markedCount: 0,
            }));
            return;
        }
        this.clearAnalysisTimeout();
        if (!gridInstructions || !Array.isArray(gridInstructions)) {
            sendResponse(this.messageHandler.createResponse(true, "No grid instructions provided", { markedCount: 0 }));
            return;
        }
        const clearedCount = this.elementEffects.clearAllBlurs();
        const elementsToHide = this.gridManager.getElementsToHide(gridInstructions);
        // Create a set of element IDs that should be hidden based on new instructions
        const elementsToHideIds = new Set(elementsToHide.map(el => el.id));
        // Find elements that were analyzed in this cycle, were previously hidden, 
        // but are NOT in the new hide instructions (should be unhidden)
        const elementsToUnhide = [];
        for (const [elementId, analyzedElement] of this.elementsAnalyzedInCurrentCycle) {
            if (analyzedElement.wasHidden && !elementsToHideIds.has(elementId)) {
                elementsToUnhide.push(analyzedElement.element);
            }
        }
        // Unhide elements that were analyzed but no longer match the filter criteria
        if (elementsToUnhide.length > 0) {
            const unhiddenCount = await this.elementEffects.restoreElements(elementsToUnhide);
        }
        if (elementsToHide.length > 0) {
            const deletionResults = this.contentFingerprint.markFingerprintsAsDeleted(elementsToHide.map(el => el.element));
        }
        const hidingMethod = this.configManager.getHidingMethod();
        const markedCount = this.elementEffects.hideElements(elementsToHide, hidingMethod);
        // Use the total flagged count from background if provided, otherwise use markedCount
        const displayCount = totalFlaggedCount !== undefined ? totalFlaggedCount : markedCount;
        if (displayCount > 0) {
            const toastEnabled = await this.isToastEnabled();
            if (toastEnabled) {
                this.notificationManager.incrementBlockedCount(displayCount);
            }
            this.messageHandler.sendMessageToBackground({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_8__.MESSAGE_TYPES.GRID_CHILDREN_BLOCKED,
                count: displayCount,
                url: window.location.href
            });
            this.messageHandler.sendMessageToBackground({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_8__.MESSAGE_TYPES.CONTENT_BLOCKED,
                blockedCount: displayCount,
                currentUrl: window.location.href,
            });
        }
        sendResponse(this.messageHandler.createResponse(true, "Grid children hidden", {
            markedCount,
        }));
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.EVENTS.GRID_CHILDREN_HIDDEN, { markedCount });
    }
    handleStopObserving(sendResponse) {
        this.domObserver.stopObserving();
        sendResponse(this.messageHandler.createResponse(true, "Observer stopped"));
    }
    handleUnhideElement(elementId, sendResponse) {
        if (this.isDisabled) {
            sendResponse(this.messageHandler.createResponse(false, "Extension is disabled"));
            return;
        }
        if (!elementId) {
            sendResponse(this.messageHandler.createResponse(false, "Missing element ID"));
            return;
        }
        const result = this.gridManager.findChildById(elementId);
        let success = false;
        if (result) {
            const unhiddenCount = this.elementEffects.unhideElements([
                {
                    id: elementId,
                    element: result.child.element,
                },
            ]);
            success = unhiddenCount > 0;
            if (success) {
                result.child.isHidden = false;
            }
        }
        else {
            const unhiddenCount = this.elementEffects.unhideElements([
                {
                    id: elementId,
                },
            ]);
            success = unhiddenCount > 0;
        }
        const message = success ? "Element unhidden" : "Element not found";
        sendResponse(this.messageHandler.createResponse(success, message, { elementId }));
    }
    handleGetHiddenElements(sendResponse) {
        const hiddenElements = this.gridManager.getHiddenElements();
        if (!Array.isArray(hiddenElements)) {
            sendResponse(this.messageHandler.createResponse(false, "Invalid hidden elements data"));
            return;
        }
        sendResponse(this.messageHandler.createResponse(true, "Hidden elements retrieved", {
            hiddenElements: hiddenElements,
            count: hiddenElements.length,
        }));
    }
    async handleRestoreAllElements(sendResponse) {
        try {
            const restoredCount = await this.elementEffects.restoreAllElements();
            sendResponse(this.messageHandler.createResponse(true, "All elements restored", {
                restoredCount: restoredCount,
            }));
        }
        catch (error) {
            sendResponse(this.messageHandler.createResponse(false, `Error restoring elements: ${error.message}`));
        }
    }
    handleError(errorMessage, errorType, sendResponse) {
        // Show error notification using the notification manager
        this.notificationManager.showError(errorMessage, errorType);
        if (sendResponse) {
            sendResponse(this.messageHandler.createResponse(true, "Error notification displayed"));
        }
    }
    destroy() {
        this.disable();
        this.configManager.destroy();
        this.gridManager.destroy();
        this.domObserver.destroy();
        this.messageHandler.destroy();
        this.notificationManager.destroy();
        this.elementEffects.destroy();
        this.contentFingerprint.clear();
        this.eventBus.destroy();
    }
}
/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = (ExtensionController);


/***/ }),

/***/ "./src/content/grid/ContentFingerprint.ts":
/*!************************************************!*\
  !*** ./src/content/grid/ContentFingerprint.ts ***!
  \************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ContentFingerprint: () => (/* binding */ ContentFingerprint)
/* harmony export */ });
class ContentFingerprint {
    constructor(options = {}) {
        // Configuration
        this.hammingThreshold = options.hammingThreshold || 15; // Max bit differences for similarity
        this.shingleSize = options.shingleSize || 2; // Words per shingle
        this.minTextLength = options.minTextLength || 10; // Minimum text length to process
        this.fingerprints = new Set(); // Stores 64-bit fingerprints as string
        this.deletedFingerprints = new Set(); // Stores fingerprints of content marked for deletion
    }
    /**
     * Store fingerprints for multiple elements
     */
    storeFingerprints(elements) {
        const results = {
            processed: 0,
            stored: 0,
            duplicates: 0,
            skipped: 0
        };
        for (const element of elements) {
            const text = this.extractText(element);
            // Skip if text is too short
            if (text.length < this.minTextLength) {
                results.skipped++;
                continue;
            }
            const fingerprint = this.generateSimhash(text);
            // Check if similar fingerprint exists
            const exists = this.findSimilarFingerprint(fingerprint);
            if (!exists) {
                this.fingerprints.add(fingerprint);
                results.stored++;
            }
            else {
                results.duplicates++;
            }
            results.processed++;
        }
        return results;
    }
    /**
     * Check if an element's fingerprint (or similar) already exists
     */
    checkFingerprintExists(element) {
        const text = this.extractText(element);
        // Skip if text is too short
        if (text.length < this.minTextLength) {
            return false;
        }
        const fingerprint = this.generateSimhash(text);
        const similarFingerprint = this.findSimilarFingerprint(fingerprint);
        return !!similarFingerprint;
    }
    /**
     * Generate Simhash fingerprint from text
     */
    generateSimhash(text) {
        const normalizedText = this.normalizeText(text);
        const shingles = this.createShingles(normalizedText, this.shingleSize);
        // Initialize bit counters for 64 positions
        const bitCounts = new Array(64).fill(0);
        // Process each shingle
        for (const shingle of shingles) {
            // Get 64-bit hash for this shingle
            const hash = this.hash64(shingle);
            // Vote on each bit position
            for (let i = 0; i < 64; i++) {
                const bit = (hash >> BigInt(i)) & 1n;
                bitCounts[i] += bit === 1n ? 1 : -1;
            }
        }
        // Build final fingerprint based on votes
        let fingerprint = 0n;
        for (let i = 0; i < 64; i++) {
            if (bitCounts[i] > 0) {
                fingerprint |= (1n << BigInt(i));
            }
        }
        // Return as hex string for storage
        return fingerprint.toString(16).padStart(16, '0');
    }
    /**
     * Normalize text for consistent processing
     */
    normalizeText(text) {
        return text
            .toLowerCase() // Convert to lowercase
            .replace(/\s+/g, ' ') // Collapse all whitespace to single spaces
            .replace(/[^\w\s]/g, '') // Remove punctuation, keep alphanumeric + spaces
            .trim() // Remove leading/trailing spaces
            .replace(/\d+/g, 'NUM'); // Replace numbers with token
    }
    /**
     * Create shingles (n-grams) from text
     */
    createShingles(text, size) {
        const words = text.split(' ').filter(word => word.length > 0);
        if (words.length < size) {
            return [text]; // Return whole text if too short
        }
        const shingles = [];
        for (let i = 0; i <= words.length - size; i++) {
            shingles.push(words.slice(i, i + size).join(' '));
        }
        return shingles;
    }
    /**
     * Calculate Hamming distance between two fingerprints
     */
    hammingDistance(fp1, fp2) {
        // Convert hex strings to BigInt
        const n1 = BigInt('0x' + fp1);
        const n2 = BigInt('0x' + fp2);
        // XOR to find differing bits
        let xor = n1 ^ n2;
        // Count set bits (Brian Kernighan's algorithm)
        let count = 0;
        while (xor !== 0n) {
            xor &= xor - 1n;
            count++;
        }
        return count;
    }
    /**
     * Find if a similar fingerprint exists in storage
     */
    findSimilarFingerprint(fingerprint) {
        for (const stored of this.fingerprints) {
            const distance = this.hammingDistance(fingerprint, stored);
            if (distance <= this.hammingThreshold) {
                return stored;
            }
        }
        return null;
    }
    /**
     * Generate 64-bit hash from string
     */
    hash64(str) {
        // Use two different 32-bit hashes to create 64-bit hash
        const h1 = this.hash32(str, 0x9747b28c);
        const h2 = this.hash32(str, 0x7ed558cc);
        // Combine into 64-bit value
        return (BigInt(h1) << 32n) | BigInt(h2);
    }
    /**
     * Simple 32-bit hash function (murmur-inspired)
     */
    hash32(str, seed = 0) {
        let hash = seed;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        // Final mixing
        hash ^= hash >>> 16;
        hash = Math.imul(hash, 0x85ebca6b);
        hash ^= hash >>> 13;
        hash = Math.imul(hash, 0xc2b2ae35);
        hash ^= hash >>> 16;
        return hash >>> 0; // Ensure unsigned 32-bit
    }
    /**
     * Extract text from element
     */
    extractText(element) {
        return (element.innerText || element.textContent || '').trim();
    }
    /**
     * Clear all stored fingerprints
     */
    clear() {
        this.fingerprints.clear();
        this.deletedFingerprints.clear();
    }
    /**
     * Get statistics about stored fingerprints
     */
    getStats() {
        return {
            totalFingerprints: this.fingerprints.size,
            deletedFingerprints: this.deletedFingerprints.size,
            hammingThreshold: this.hammingThreshold,
            shingleSize: this.shingleSize,
            minTextLength: this.minTextLength
        };
    }
    /**
     * Set Hamming distance threshold
     */
    setHammingThreshold(threshold) {
        this.hammingThreshold = threshold;
    }
    /**
     * Check if content should be automatically deleted based on previous AI decisions
     */
    checkForAutoDelete(element) {
        const text = this.extractText(element);
        // Skip if text is too short
        if (text.length < this.minTextLength) {
            return { shouldDelete: false, reason: 'text_too_short' };
        }
        const fingerprint = this.generateSimhash(text);
        // Check if similar deleted fingerprint exists
        const deletedMatch = this.findSimilarDeletedFingerprint(fingerprint);
        if (deletedMatch) {
            const distance = this.hammingDistance(fingerprint, deletedMatch);
            return {
                shouldDelete: true,
                reason: 'similar_to_deleted',
                matchedFingerprint: deletedMatch,
                distance: distance
            };
        }
        else {
            return { shouldDelete: false, reason: 'no_deleted_match' };
        }
    }
    /**
     * Mark fingerprints as deleted based on elements that were hidden by AI
     */
    markFingerprintsAsDeleted(elements) {
        const results = {
            processed: 0,
            stored: 0,
            duplicates: 0,
            skipped: 0
        };
        for (const element of elements) {
            const text = this.extractText(element);
            // Skip if text is too short
            if (text.length < this.minTextLength) {
                results.skipped++;
                continue;
            }
            const fingerprint = this.generateSimhash(text);
            // Check if already marked as deleted
            const alreadyDeleted = this.findSimilarDeletedFingerprint(fingerprint);
            if (!alreadyDeleted) {
                this.deletedFingerprints.add(fingerprint);
                results.stored++;
            }
            else {
                results.duplicates++;
            }
            results.processed++;
        }
        return results;
    }
    /**
     * Find if a similar deleted fingerprint exists
     */
    findSimilarDeletedFingerprint(fingerprint) {
        for (const deletedFingerprint of this.deletedFingerprints) {
            const distance = this.hammingDistance(fingerprint, deletedFingerprint);
            if (distance <= this.hammingThreshold) {
                return deletedFingerprint;
            }
        }
        return null;
    }
}


/***/ }),

/***/ "./src/content/grid/GridDetector.ts":
/*!******************************************!*\
  !*** ./src/content/grid/GridDetector.ts ***!
  \******************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   GridDetector: () => (/* binding */ GridDetector)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

class GridDetector {
    constructor() {
        this.tagsToIgnore = [];
        this.signatureCache = new Map();
        this.ancestorCache = new Map();
    }
    setTagsToIgnore(tags) {
        this.tagsToIgnore = tags || [];
    }
    findAllGridContainers() {
        // Clear caches at the start of each run to ensure data is not stale
        this.signatureCache.clear();
        this.ancestorCache.clear();
        const foundGrids = new Set();
        const allElements = Array.from(document.querySelectorAll("body *"));
        // Merge hardcoded tags with user-defined selectors
        const allSelectorsToIgnore = [
            ...Array.from(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.HARDCODED_TAGS_TO_IGNORE),
            ...this.tagsToIgnore
        ];
        for (const element of allElements) {
            // Check if element matches any CSS selector to ignore
            if (this.matchesAnySelector(element, allSelectorsToIgnore)) {
                continue;
            }
            let isProcessed = false;
            for (const grid of foundGrids) {
                if (grid.contains(element)) {
                    isProcessed = true;
                    break;
                }
            }
            if (isProcessed)
                continue;
            // Find, validate, and add the grid
            const gridContainer = this.findGridContainer(element);
            if (gridContainer &&
                !foundGrids.has(gridContainer) &&
                this.isGridValid(gridContainer)) {
                // Check if grid container matches any CSS selector to ignore
                if (this.matchesAnySelector(gridContainer, allSelectorsToIgnore)) {
                    continue;
                }
                foundGrids.add(gridContainer);
            }
        }
        const gridsArray = Array.from(foundGrids);
        return gridsArray;
    }
    findGridContainer(startElement) {
        const cardElement = this.findCardAncestor(startElement);
        return cardElement && cardElement.parentElement
            ? cardElement.parentElement
            : null;
    }
    findCardAncestor(anchorElement) {
        if (this.ancestorCache.has(anchorElement)) {
            return this.ancestorCache.get(anchorElement);
        }
        let currentNode = anchorElement;
        let bestCandidate = null;
        let highestScore = 0;
        const maxDepth = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.MAX_CARD_DEPTH;
        const viewportWidth = document.documentElement.clientWidth;
        const MIN_SIMILAR_ITEMS = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.MIN_SIMILAR_ITEMS;
        for (let i = 0; i < maxDepth && currentNode && currentNode.parentElement; i++) {
            currentNode = currentNode.parentElement;
            if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML")
                break;
            const elementWidth = currentNode.getBoundingClientRect().width;
            if (elementWidth / viewportWidth > _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.VIEWPORT_WIDTH_THRESHOLD)
                continue;
            const parent = currentNode.parentElement;
            if (!parent)
                continue;
            // --- Scoring Logic ---
            // 1. Cluster Score: How many siblings have the same structure?
            const siblings = Array.from(parent.children);
            const ourSignature = this.generateDeepSignature(currentNode);
            const matchCount = siblings.filter((s) => this.generateDeepSignature(s) === ourSignature).length;
            if (matchCount < MIN_SIMILAR_ITEMS)
                continue;
            const CLUSTER_SCORE_CAP = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.CLUSTER_SCORE_CAP;
            const clusterStrengthScore = Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;
            // 2. Containment Score: Does this element look like a container?
            const children = Array.from(currentNode.children);
            let containmentScore = 0.5; // Default score
            if (children.length > 0) {
                const simpleChildrenCount = children.filter((c) => _shared_constants__WEBPACK_IMPORTED_MODULE_0__.SIMPLE_CONTENT_TAGS.has(c.tagName)).length;
                const simplicityRatio = simpleChildrenCount / children.length;
                containmentScore = 1 - simplicityRatio;
            }
            // Combine scores (cluster strength is more important)
            const finalScore = clusterStrengthScore * 0.6 + containmentScore * 0.4;
            if (finalScore > highestScore) {
                highestScore = finalScore;
                bestCandidate = currentNode;
            }
        }
        this.ancestorCache.set(anchorElement, bestCandidate);
        return bestCandidate;
    }
    generateDeepSignature(el) {
        if (!el)
            return "";
        if (this.signatureCache.has(el)) {
            return this.signatureCache.get(el);
        }
        const signatureParts = [el.tagName];
        const maxDepth = 3;
        function traverse(node, depth, counts) {
            if (depth > maxDepth)
                return;
            for (const child of Array.from(node.children)) {
                const key = `d${depth}_${child.tagName}`;
                counts[key] = (counts[key] || 0) + 1;
                traverse(child, depth + 1, counts);
            }
        }
        const counts = {};
        traverse(el, 1, counts);
        const sortedKeys = Object.keys(counts).sort();
        const structure = sortedKeys.map((key) => `${key}:${counts[key]}`).join(",");
        signatureParts.push(structure);
        const result = signatureParts.join("|");
        this.signatureCache.set(el, result);
        return result;
    }
    isGridValid(gridElement) {
        if (!gridElement || gridElement.children.length < _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.MIN_CHILDREN)
            return false;
        // Merge hardcoded tags with user-defined selectors
        const allSelectorsToIgnore = [
            ...Array.from(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.HARDCODED_TAGS_TO_IGNORE),
            ...this.tagsToIgnore
        ];
        // Check if grid element matches any CSS selector to ignore
        if (this.matchesAnySelector(gridElement, allSelectorsToIgnore)) {
            return false;
        }
        const childrenWithText = Array.from(gridElement.children).filter((child) => {
            const element = child;
            return element.innerText && element.innerText.trim().length > _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.MIN_TEXT_LENGTH;
        });
        const MIN_VALID_CHILDREN = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.GRID_VALIDATION.MIN_CHILDREN;
        return childrenWithText.length >= MIN_VALID_CHILDREN;
    }
    getValidGridChildren(gridElement) {
        if (!gridElement || !document.contains(gridElement)) {
            return [];
        }
        const children = Array.from(gridElement.children);
        // Merge hardcoded tags with user-defined selectors
        const allSelectorsToIgnore = [
            ...Array.from(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.HARDCODED_TAGS_TO_IGNORE),
            ...this.tagsToIgnore
        ];
        const validChildren = [];
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            // Check if child matches any CSS selector to ignore
            if (this.matchesAnySelector(child, allSelectorsToIgnore)) {
                continue;
            }
            // Find and store the largest image URL for this child
            const imageSrc = this.findImageInElement(child);
            child.image = imageSrc;
            validChildren.push(child);
        }
        return validChildren;
    }
    /**
     * Check if an element matches any of the provided CSS selectors
     */
    matchesAnySelector(element, selectors) {
        if (!element || !selectors || selectors.length === 0) {
            return false;
        }
        for (const selector of selectors) {
            try {
                if (element.matches(selector)) {
                    return true;
                }
            }
            catch (e) {
                // Invalid selector, skip it
            }
        }
        return false;
    }
    /**
     * Given a parent DOM element, finds the URL of the largest visible image contained within it.
     *
     * @private
     * @param {HTMLElement | null} parentElement The DOM element to search within.
     * @returns {string | null} The URL of the largest qualifying image, or null if none are found.
     */
    findImageInElement(parentElement) {
        // 1. Validate the input parameter
        if (!parentElement) {
            return null;
        }
        // 2. Define the minimum size threshold based on the viewport
        const minWidth = window.innerWidth * 0.10;
        const minHeight = window.innerHeight * 0.10;
        // 3. Initialize a variable with an inline type to track the largest image
        let image = {
            url: null,
            area: 0,
        };
        // 4. Get all descendant elements to check.
        const allElements = Array.from(parentElement.querySelectorAll('*'));
        const elementsToCheck = [parentElement, ...allElements];
        // 5. Iterate over all elements to find images
        elementsToCheck.forEach((element) => {
            if (!(element instanceof HTMLElement)) {
                return; // Skip non-HTML elements
            }
            let imageUrl = null;
            // Case A: The element is an <img> tag
            if (element.tagName === 'IMG') {
                const imgElement = element;
                if (imgElement.src) {
                    imageUrl = imgElement.src;
                }
            }
            // Case B: The element has a CSS background-image
            else {
                const style = window.getComputedStyle(element);
                const bgImage = style.backgroundImage;
                if (bgImage && bgImage !== 'none' && bgImage.includes('url')) {
                    const urlMatch = bgImage.match(/url\(['"]?([^'"]+)['"]?\)/);
                    if (urlMatch && urlMatch[1]) {
                        imageUrl = urlMatch[1];
                    }
                }
            }
            // If an image URL was found, check its validity
            if (imageUrl) {
                const rect = element.getBoundingClientRect();
                // Check for visibility and minimum size
                if (element.offsetParent !== null && rect.width >= minWidth && rect.height >= minHeight) {
                    const area = rect.width * rect.height;
                    // If this image is larger than the current largest, update the record
                    if (area > image.area) {
                        image = {
                            url: imageUrl,
                            area: area,
                        };
                    }
                }
            }
        });
        // 6. Return the URL of the largest image found
        return image.url;
    }
}


/***/ }),

/***/ "./src/content/grid/GridManager.ts":
/*!*****************************************!*\
  !*** ./src/content/grid/GridManager.ts ***!
  \*****************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   GridManager: () => (/* binding */ GridManager)
/* harmony export */ });
/* harmony import */ var _GridDetector__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./GridDetector */ "./src/content/grid/GridDetector.ts");

class GridManager {
    constructor() {
        this.grids = [];
        this.gridIndex = 0;
        this.gridDetector = new _GridDetector__WEBPACK_IMPORTED_MODULE_0__.GridDetector();
    }
    /**
     * Finds the best CSS selector for a given DOM element, prioritizing data-* and aria-* attributes.
     * @param {Element} element The DOM element for which to find a selector.
     * @returns {string} The best CSS selector for the element.
     */
    getBestAccessibilitySelector(element) {
        if (!(element instanceof Element)) {
            throw new Error('Invalid input: The provided input is not a DOM element.');
        }
        const ACCESSIBILITY_ATTRS = [
            'data-',
            'aria-',
            'role',
            'alt',
            'title',
            'for'
        ];
        /**
         * Checks if a given selector uniquely identifies an element in the document.
         * @param {string} selector The CSS selector to test.
         * @returns {boolean} True if the selector is unique, otherwise false.
         */
        const isUnique = (selector) => {
            try {
                return document.querySelectorAll(selector).length === 1;
            }
            catch (e) {
                return false;
            }
        };
        /**
         * Escapes special characters in a string for use in a CSS selector value.
         * @param {string} value The string to escape.
         * @returns {string} The escaped string.
         */
        const escapeCssValue = (value) => {
            return CSS.escape(value);
        };
        // 1. Prefer a unique ID
        if (element.id) {
            const idSelector = `#${escapeCssValue(element.id)}`;
            if (isUnique(idSelector)) {
                return idSelector;
            }
        }
        const tagName = element.tagName.toLowerCase();
        const attributes = Array.from(element.attributes);
        const preferredAttributes = attributes.filter(attr => {
            return ACCESSIBILITY_ATTRS.some(prefix => attr.name.startsWith(prefix));
        });
        // 2. Try a single preferred attribute
        for (const attr of preferredAttributes) {
            const attrSelector = `[${attr.name}="${escapeCssValue(attr.value)}"]`;
            if (isUnique(`${tagName}${attrSelector}`)) {
                return `${tagName}${attrSelector}`;
            }
        }
        // 3. Try a combination of preferred attributes
        if (preferredAttributes.length > 1) {
            const combinedAttrs = preferredAttributes.map(attr => `[${attr.name}="${escapeCssValue(attr.value)}"]`).join('');
            const combinedSelector = tagName + combinedAttrs;
            if (isUnique(combinedSelector)) {
                return combinedSelector;
            }
        }
        // 4. Traverse up the DOM tree
        let selector = '';
        let currentElement = element;
        while (currentElement && currentElement.nodeType === Node.ELEMENT_NODE) {
            let elementSelector = currentElement.tagName.toLowerCase();
            const currentPreferredAttributes = Array.from(currentElement.attributes).filter(attr => {
                return ACCESSIBILITY_ATTRS.some(prefix => attr.name.startsWith(prefix));
            });
            if (currentElement.id) {
                elementSelector = `#${escapeCssValue(currentElement.id)}`;
            }
            else if (currentPreferredAttributes.length > 0) {
                elementSelector += currentPreferredAttributes.map(attr => `[${attr.name}="${escapeCssValue(attr.value)}"]`).join('');
            }
            else {
                let sibling = currentElement;
                let nth = 1;
                while ((sibling = sibling.previousElementSibling)) {
                    if (sibling.tagName === currentElement.tagName) {
                        nth++;
                    }
                }
                if (nth > 1) {
                    elementSelector += `:nth-of-type(${nth})`;
                }
            }
            selector = selector ? `${elementSelector} > ${selector}` : elementSelector;
            if (isUnique(selector)) {
                return selector;
            }
            currentElement = currentElement.parentElement;
        }
        // 5. Fallback to a basic tag and nth-of-type selector
        let fallbackSelector = tagName;
        let sibling = element;
        let nth = 1;
        while ((sibling = sibling.previousElementSibling)) {
            if (sibling.tagName === element.tagName) {
                nth++;
            }
        }
        if (nth > 1) {
            fallbackSelector += `:nth-of-type(${nth})`;
        }
        if (isUnique(fallbackSelector)) {
            return fallbackSelector;
        }
        // Return the most specific selector found, even if not unique
        return selector;
    }
    setTagsToIgnore(tags) {
        this.gridDetector.setTagsToIgnore(tags);
    }
    findAllGridContainers() {
        const startTime = performance.now();
        const gridElements = this.gridDetector.findAllGridContainers();
        const endTime = performance.now();
        const newGrids = [];
        for (const gridElement of gridElements) {
            let existingGrid = this.getGridByElement(gridElement);
            if (existingGrid) {
                this.updateGridChildren(existingGrid);
            }
            else {
                const newGrid = this.addGrid(gridElement);
                if (newGrid) {
                    newGrids.push(newGrid);
                }
            }
        }
        return newGrids;
    }
    addGrid(gridElement) {
        if (!gridElement || !gridElement.nodeType) {
            return null;
        }
        const existingGrid = this.grids.find(g => g.element === gridElement);
        if (existingGrid) {
            return existingGrid;
        }
        const gridId = `g${++this.gridIndex}`;
        const gridObject = {
            id: gridId,
            element: gridElement,
            children: []
        };
        this.updateGridChildren(gridObject);
        this.grids.push(gridObject);
        return gridObject;
    }
    updateGridChildren(gridObject) {
        if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
            return false;
        }
        const validChildren = this.gridDetector.getValidGridChildren(gridObject.element);
        if (!gridObject.children) {
            gridObject.children = [];
        }
        // Find the highest index among existing children
        let maxIndex = -1;
        gridObject.children.forEach(child => {
            const indexMatch = child.id.match(/c(\d+)$/);
            if (indexMatch) {
                const index = parseInt(indexMatch[1]);
                if (index > maxIndex)
                    maxIndex = index;
            }
        });
        let nextIndex = maxIndex + 1;
        validChildren.forEach(child => {
            const isAlreadyTracked = gridObject.children.some(c => c.element === child);
            if (!isAlreadyTracked) {
                const childId = `${gridObject.id}c${nextIndex++}`;
                const childObject = {
                    id: childId,
                    element: child,
                    text: child.innerText,
                    image: child.image || null
                };
                gridObject.children.push(childObject);
            }
        });
        return true;
    }
    getGridByElement(element) {
        return this.grids.find(g => g.element === element);
    }
    getGridById(id) {
        return this.grids.find(g => g.id === id);
    }
    getAllGrids() {
        return this.grids;
    }
    getGridJSON() {
        const gridStructure = {
            timestamp: new Date().toISOString(),
            totalGrids: this.grids.length,
            grids: []
        };
        for (const grid of this.grids) {
            const gridData = {
                id: grid.id,
                totalChildren: grid.children.length,
                gridTag: this.getBestAccessibilitySelector(grid.element),
                children: grid.children.map(child => ({
                    id: child.id,
                    text: child.text,
                    image: child.image
                }))
            };
            gridStructure.grids.push(gridData);
        }
        return gridStructure;
    }
    getElementsToBlur() {
        const elements = [];
        for (const grid of this.grids) {
            for (const child of grid.children) {
                if (!child.isHidden && child.element && document.contains(child.element)) {
                    elements.push({
                        id: child.id,
                        element: child.element
                    });
                }
            }
        }
        return elements;
    }
    getElementsToHide(gridInstructions) {
        const elements = [];
        for (const instructionObj of gridInstructions) {
            for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
                const grid = this.getGridById(gridId);
                if (!grid)
                    continue;
                for (const childId of childIdsToHide) {
                    const child = grid.children.find(c => c.id === childId);
                    if (child && child.element && document.contains(child.element)) {
                        elements.push({
                            id: child.id,
                            element: child.element
                        });
                        child.isHidden = true;
                    }
                }
            }
        }
        return elements;
    }
    getHiddenElements() {
        const hiddenElements = [];
        for (const grid of this.grids) {
            const hiddenChildren = grid.children.filter(child => child.isHidden);
            hiddenElements.push(...hiddenChildren.map(child => ({
                id: child.id,
                text: child.text
            })));
        }
        return hiddenElements;
    }
    findChildById(elementId) {
        for (const grid of this.grids) {
            const child = grid.children.find(c => c.id === elementId);
            if (child) {
                return { grid, child };
            }
        }
        return null;
    }
    reset() {
        this.grids = [];
        this.gridIndex = 0;
    }
    destroy() {
        this.reset();
    }
}


/***/ }),

/***/ "./src/content/messaging/MessageHandler.ts":
/*!*************************************************!*\
  !*** ./src/content/messaging/MessageHandler.ts ***!
  \*************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   MessageHandler: () => (/* binding */ MessageHandler)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

/**
 * Handles Chrome extension messaging
 */
class MessageHandler {
    constructor(eventBus) {
        this.messageListenerSetup = false;
        this.eventBus = eventBus;
        // Bind methods
        this.handleMessage = this.handleMessage.bind(this);
    }
    setupMessageListener() {
        if (this.messageListenerSetup) {
            return;
        }
        chrome.runtime.onMessage.addListener(this.handleMessage);
        this.messageListenerSetup = true;
    }
    handleMessage(message, sender, sendResponse) {
        switch (message.type) {
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.DISABLE:
                this.handleDisable(message, sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.ENABLE:
                this.handleEnable(message, sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.ERROR:
                this.handleError(message, sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.HIDE_GRID_CHILDREN:
                this.handleHideGridChildren(message, sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.STOP_OBSERVING:
                this.handleStopObserving(sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.UNHIDE_ELEMENT:
                this.handleUnhideElement(message, sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.RESTORE_ALL_ELEMENTS:
                this.handleRestoreAllElements(sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.GET_HIDDEN_ELEMENTS:
                this.handleGetHiddenElements(sendResponse);
                break;
            case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.URL_CHANGED:
                this.handleUrlChanged(message, sendResponse);
                break;
            default:
                sendResponse(this.createResponse(false, `Unknown message type: ${message.type}`));
        }
        // Keep channel open for async responses
        return true;
    }
    /**
     * Handle DISABLE message
     */
    handleDisable(message, sendResponse) {
        const revive = message.revive !== undefined ? message.revive : true;
        this.eventBus.emit('message:disable', { revive, sendResponse });
    }
    /**
     * Handle ENABLE message
     */
    handleEnable(message, sendResponse) {
        this.eventBus.emit('message:enable', {
            config: message.config,
            sendResponse
        });
    }
    /**
     * Handle ERROR message
     */
    handleError(message, sendResponse) {
        this.eventBus.emit('message:error', {
            errorMessage: message.errorMessage,
            errorType: message.errorType || 'general',
            sendResponse
        });
    }
    /**
     * Handle HIDE_GRID_CHILDREN message
     */
    handleHideGridChildren(message, sendResponse) {
        this.eventBus.emit('message:hide-grid-children', {
            gridInstructions: message.gridInstructions,
            totalFlaggedCount: message.totalFlaggedCount,
            sendResponse
        });
    }
    handleStopObserving(sendResponse) {
        this.eventBus.emit('message:stop-observing', { sendResponse });
    }
    handleUnhideElement(message, sendResponse) {
        this.eventBus.emit('message:unhide-element', {
            elementId: message.elementId,
            sendResponse
        });
    }
    /**
     * Handle RESTORE_ALL_ELEMENTS message
     */
    handleRestoreAllElements(sendResponse) {
        this.eventBus.emit('message:restore-all-elements', { sendResponse });
    }
    /**
     * Handle GET_HIDDEN_ELEMENTS message
     */
    handleGetHiddenElements(sendResponse) {
        this.eventBus.emit('message:get-hidden-elements', { sendResponse });
    }
    handleUrlChanged(message, sendResponse) {
        this.eventBus.emit('message:url-changed', {
            url: message.url,
            sendResponse
        });
    }
    async sendMessageToBackground(message) {
        return new Promise((resolve, reject) => {
            if (!chrome.runtime || !chrome.runtime.sendMessage) {
                reject(new Error('Chrome runtime not available'));
                return;
            }
            chrome.runtime.sendMessage(message, (response) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                }
                else {
                    resolve(response);
                }
            });
            // Emit message sent event
            this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS.MESSAGE_SENT, { message });
        });
    }
    createResponse(success, message = '', extraData = {}) {
        return {
            success,
            message,
            timestamp: new Date().toISOString(),
            url: window.location.href,
            ...extraData
        };
    }
    /**
     * Remove message listener
     */
    removeMessageListener() {
        if (this.messageListenerSetup) {
            chrome.runtime.onMessage.removeListener(this.handleMessage);
            this.messageListenerSetup = false;
        }
    }
    /**
     * Destroy message handler
     */
    destroy() {
        this.removeMessageListener();
    }
}


/***/ }),

/***/ "./src/content/observers/DOMObserver.ts":
/*!**********************************************!*\
  !*** ./src/content/observers/DOMObserver.ts ***!
  \**********************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   DOMObserver: () => (/* binding */ DOMObserver)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

class DOMObserver {
    constructor(eventBus, options = {}) {
        this.observer = null;
        this.isObserving = false;
        this.mutationsBuffer = [];
        this.throttleTimeoutId = null;
        this.tagsToIgnore = [];
        this.eventBus = eventBus;
        this.throttleDelay = options.throttleDelay || 50; // Default delay in ms
        // Bind methods
        this.handleMutations = this.handleMutations.bind(this);
        this.processMutations = this.processMutations.bind(this);
    }
    startObserving() {
        if (this.isObserving)
            return true;
        if (!document.body) {
            return false;
        }
        try {
            this.observer = new MutationObserver(this.handleMutations);
            this.observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: false
            });
            this.isObserving = true;
            return true;
        }
        catch (error) {
            return false;
        }
    }
    stopObserving() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        // Important: Cancel any pending timeout to prevent it from running after stop
        if (this.throttleTimeoutId) {
            clearTimeout(this.throttleTimeoutId);
            this.throttleTimeoutId = null;
        }
        this.mutationsBuffer = []; // Clear the buffer on stop
        this.isObserving = false;
    }
    /**
     * Buffers mutations and schedules a single processing call using a timer
     */
    handleMutations(mutations) {
        this.mutationsBuffer.push(...mutations);
        // Schedule processing only if a timer isn't already pending
        // This is the core of the throttling mechanism
        if (!this.throttleTimeoutId) {
            this.throttleTimeoutId = window.setTimeout(this.processMutations, this.throttleDelay);
        }
    }
    cloneMutationData(mutations) {
        return mutations.map(mutation => ({
            type: mutation.type,
            target: mutation.target,
            addedNodes: Array.from(mutation.addedNodes),
            removedNodes: Array.from(mutation.removedNodes),
            previousSibling: mutation.previousSibling,
            nextSibling: mutation.nextSibling,
            attributeName: mutation.attributeName,
            attributeNamespace: mutation.attributeNamespace,
            oldValue: mutation.oldValue
        }));
    }
    /**
     * Called by setTimeout to process the entire batch of accumulated mutations
     */
    processMutations() {
        // If observing has been stopped or the buffer is empty, just reset and exit
        if (!this.isObserving || this.mutationsBuffer.length === 0) {
            this.throttleTimeoutId = null;
            return;
        }
        const clonedMutations = this.cloneMutationData(this.mutationsBuffer);
        this.mutationsBuffer = []; // Clear the buffer for the next cycle
        // Emit the mutations event
        const eventData = {
            mutations: clonedMutations,
            timestamp: Date.now()
        };
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.EVENTS.DOM_MUTATED, eventData);
        // CRITICAL: Reset the timeout ID so the next mutation can schedule a new call
        this.throttleTimeoutId = null;
    }
    isCurrentlyObserving() {
        return this.isObserving;
    }
    pause() {
        if (this.observer && this.isObserving) {
            this.observer.disconnect();
        }
    }
    resume() {
        if (this.observer && this.isObserving && document.body) {
            // Re-attaches the observer with the same configuration
            this.observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: false
            });
        }
    }
    setTagsToIgnore(tags) {
        this.tagsToIgnore = tags || [];
    }
    destroy() {
        this.stopObserving();
    }
}


/***/ }),

/***/ "./src/content/ui/ElementEffects.ts":
/*!******************************************!*\
  !*** ./src/content/ui/ElementEffects.ts ***!
  \******************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ElementEffects: () => (/* binding */ ElementEffects)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

/**
 * Handles all visual effects and DOM manipulations for elements
 */
class ElementEffects {
    constructor() {
        // Use WeakMap to track element states without polluting DOM
        this.elementStates = new WeakMap();
    }
    /**
     * Blur elements
     */
    blurElements(elements) {
        if (!Array.isArray(elements)) {
            return 0;
        }
        let successCount = 0;
        elements.forEach(({ id, element }) => {
            if (!element || !document.contains(element)) {
                return;
            }
            // Skip if element already has blur class
            if (element.classList.contains(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.BLURRED)) {
                return;
            }
            element.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.BLURRED);
            element.setAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""), id);
            // Update state in WeakMap
            const state = this.getElementState(element);
            state.blurred = true;
            state.blurId = id;
            this.setElementState(element, state);
            successCount++;
        });
        return successCount;
    }
    /**
     * Remove blur from element by ID
     */
    removeBlurById(id) {
        const element = document.querySelector(`[${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.BLUR_ID}="${id}"]`);
        if (!element) {
            return false;
        }
        element.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.BLURRED);
        element.removeAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""));
        // Update state
        const state = this.getElementState(element);
        delete state.blurred;
        delete state.blurId;
        this.setElementState(element, state);
        return true;
    }
    /**
     * Clear all blur effects
     */
    clearAllBlurs() {
        // Try attribute selector first
        let blurredElements = document.querySelectorAll(`[${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.BLUR_ID}]`);
        // If no elements found with attribute, try class selector as fallback
        if (blurredElements.length === 0) {
            blurredElements = document.querySelectorAll(`.${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.BLURRED}`);
        }
        const count = blurredElements.length;
        blurredElements.forEach((element) => {
            const htmlElement = element;
            htmlElement.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.BLURRED);
            htmlElement.removeAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.BLUR_ID);
        });
        return count;
    }
    /**
     * Hide elements using specified method
     */
    hideElements(elements, method = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY) {
        if (!Array.isArray(elements)) {
            return 0;
        }
        let successCount = 0;
        elements.forEach(({ id, element }) => {
            if (!element || !document.contains(element)) {
                return;
            }
            // Remove any blur effect first
            this.removeBlurById(id);
            const state = this.getElementState(element);
            switch (method) {
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HEIGHT:
                    element.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.COLLAPSED);
                    element.setAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", ""), _shared_constants__WEBPACK_IMPORTED_MODULE_0__.ELEMENT_STATES.HIDDEN);
                    state.hidden = true;
                    state.hidingMethod = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HEIGHT;
                    break;
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY:
                    element.style.display = "none";
                    element.setAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", ""), _shared_constants__WEBPACK_IMPORTED_MODULE_0__.ELEMENT_STATES.HIDDEN);
                    state.hidden = true;
                    state.hidingMethod = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY;
                    break;
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HIGHLIGHTING:
                    element.style.outline = "3px solid #ff6b6b";
                    element.style.outlineOffset = "2px";
                    element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
                    element.setAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", ""), _shared_constants__WEBPACK_IMPORTED_MODULE_0__.ELEMENT_STATES.FLAGGED);
                    state.flagged = true;
                    state.hidingMethod = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HIGHLIGHTING;
                    break;
                default:
                    return;
            }
            state.elementId = id;
            this.setElementState(element, state);
            successCount++;
        });
        return successCount;
    }
    /**
     * Hide elements matching the given CSS selectors using specified method
     */
    hideElementsBySelectors(selectors, method = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY) {
        if (!Array.isArray(selectors)) {
            return 0;
        }
        const elementsToHide = [];
        selectors.forEach(selector => {
            const matchedElements = document.querySelectorAll(selector);
            matchedElements.forEach(element => {
                const htmlElement = element;
                // Generate a unique ID if not already present
                let id = htmlElement.getAttribute('data-topaz-id');
                if (!id) {
                    id = 'topaz-' + Math.random().toString(36).substr(2, 9);
                    htmlElement.setAttribute('data-topaz-id', id);
                }
                elementsToHide.push({ id, element: htmlElement });
            });
        });
        return this.hideElements(elementsToHide, method);
    }
    /**
     * Unhide elements by ID
     */
    unhideElements(elements) {
        if (!Array.isArray(elements)) {
            return 0;
        }
        let successCount = 0;
        elements.forEach(({ id, element = null }) => {
            // Find element if not provided
            if (!element) {
                // Search by state attribute
                const hiddenElements = document.querySelectorAll(`[${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE}]`);
                element = Array.from(hiddenElements).find((el) => {
                    const htmlEl = el;
                    const state = this.getElementState(htmlEl);
                    return state.elementId === id;
                });
            }
            if (!element || !document.contains(element)) {
                return;
            }
            // Restore element based on hiding method
            const state = this.getElementState(element);
            if (state.hidingMethod === _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HEIGHT ||
                element.classList.contains(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.COLLAPSED)) {
                element.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.COLLAPSED);
            }
            if (state.hidingMethod === _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY ||
                element.style.display === "none") {
                element.style.removeProperty("display");
            }
            if (state.hidingMethod === _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HIGHLIGHTING || state.flagged) {
                // Remove highlighting from individual element
                element.style.removeProperty("outline");
                element.style.removeProperty("outline-offset");
                element.style.removeProperty("box-shadow");
            }
            // Clear attributes
            element.removeAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", ""));
            // Clear state
            delete state.hidden;
            delete state.flagged;
            delete state.hidingMethod;
            this.setElementState(element, state);
            successCount++;
        });
        return successCount;
    }
    /**
     * Get all hidden elements
     */
    getHiddenElements() {
        const hiddenElements = [];
        const elements = document.querySelectorAll(`[${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", "")}="${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.ELEMENT_STATES.HIDDEN}"]`);
        elements.forEach((element) => {
            const htmlElement = element;
            const state = this.getElementState(htmlElement);
            if (state.hidden && state.elementId) {
                hiddenElements.push({
                    id: state.elementId,
                    element: htmlElement,
                    text: htmlElement.innerText || "",
                });
            }
        });
        return hiddenElements;
    }
    /**
     * Restore elements that were hidden by hideElements method
     */
    async restoreElements(elements = null) {
        let elementsToRestore = [];
        if (elements && Array.isArray(elements)) {
            elementsToRestore = elements;
        }
        else {
            const hiddenElements = document.querySelectorAll(`[${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", "")}="${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.ELEMENT_STATES.HIDDEN}"]`);
            const flaggedElements = document.querySelectorAll(`[${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", "")}="${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.ELEMENT_STATES.FLAGGED}"]`);
            elementsToRestore = [...Array.from(hiddenElements), ...Array.from(flaggedElements)];
        }
        let restoredCount = 0;
        elementsToRestore.forEach((element) => {
            if (!element || !document.contains(element)) {
                return;
            }
            // Get the element's state to determine how it was hidden
            const state = this.getElementState(element);
            let wasRestored = false;
            // Restore based on hiding method used
            if (state.hidingMethod === _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HEIGHT || element.classList.contains(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.COLLAPSED)) {
                element.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.COLLAPSED);
                wasRestored = true;
            }
            if (state.hidingMethod === _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.DISPLAY || element.style.display === "none") {
                element.style.removeProperty("display");
                wasRestored = true;
            }
            if (state.hidingMethod === _shared_constants__WEBPACK_IMPORTED_MODULE_0__.HIDING_METHODS.HIGHLIGHTING || state.flagged) {
                // Remove highlighting from individual element
                element.style.removeProperty("outline");
                element.style.removeProperty("outline-offset");
                element.style.removeProperty("box-shadow");
                wasRestored = true;
            }
            // Clear state attributes
            if (element.hasAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", ""))) {
                element.removeAttribute(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.DATA_ATTRIBUTES.STATE.replace("data-", ""));
                wasRestored = true;
            }
            // Clear state from WeakMap
            if (state.hidden || state.flagged) {
                delete state.hidden;
                delete state.flagged;
                delete state.hidingMethod;
                delete state.elementId;
                this.setElementState(element, state);
                wasRestored = true;
            }
            if (wasRestored) {
                restoredCount++;
            }
        });
        return restoredCount;
    }
    /**
     * Restore all elements that were hidden by hideElements method (convenience method)
     */
    async restoreAllElements() {
        const restoredCount = await this.restoreElements();
        // Also clear all blurs
        const clearedBlursCount = this.clearAllBlurs();
        return restoredCount;
    }
    /**
     * Get element state from WeakMap
     */
    getElementState(element) {
        return this.elementStates.get(element) || {};
    }
    /**
     * Set element state in WeakMap
     */
    setElementState(element, state) {
        this.elementStates.set(element, state);
    }
    /**
     * Destroy effects manager
     */
    destroy() {
        this.restoreAllElements();
        this.elementStates = new WeakMap();
    }
}


/***/ }),

/***/ "./src/content/ui/NotificationManager.ts":
/*!***********************************************!*\
  !*** ./src/content/ui/NotificationManager.ts ***!
  \***********************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   NotificationManager: () => (/* binding */ NotificationManager)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");

/**
 * Manages toast notifications for blocked content
 */
class NotificationManager {
    constructor() {
        this.notificationElement = null;
        this.notificationTimeout = null;
        this.fadeTimeout = null;
        this.blockedCount = 0;
        this.counterAnimationFrame = null;
        this.enabled = true;
        this.lastAnimationTarget = 0;
    }
    show(count, startValue = null) {
        if (!this.enabled)
            return;
        if (this.notificationElement && document.contains(this.notificationElement)) {
            this.update(count);
            return;
        }
        this.notificationElement = this.createNotificationElement();
        document.body.appendChild(this.notificationElement);
        // Trigger animation after DOM insertion
        setTimeout(() => {
            if (this.notificationElement) {
                this.notificationElement.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_VISIBLE);
                const counterElement = this.notificationElement.querySelector('.topaz-notification-counter');
                if (counterElement) {
                    // Ensure values are valid and non-negative
                    const animateFrom = Math.max(0, startValue !== null ? startValue : 0);
                    const animateTo = Math.max(0, this.blockedCount);
                    // Initialize lastAnimationTarget for new notification
                    this.lastAnimationTarget = animateFrom;
                    this.animateCounter(counterElement, animateFrom, animateTo);
                }
            }
        }, 10);
        this.resetNotificationTimeout();
    }
    /**
     * Update notification with additional blocked count
     */
    update(additionalCount) {
        if (!this.notificationElement)
            return;
        const counterElement = this.notificationElement.querySelector('.topaz-notification-counter');
        if (counterElement) {
            // Use the last animation target as the starting point, not the DOM value
            // This ensures we start from the correct value even if animation is in progress
            const currentValue = this.lastAnimationTarget;
            const targetValue = Math.max(0, this.blockedCount);
            this.animateCounter(counterElement, currentValue, targetValue);
        }
        this.notificationElement.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_VISIBLE);
        this.resetNotificationTimeout();
        this.resetFadeTimeout();
    }
    /**
     * Hide the notification
     */
    hide() {
        if (!this.notificationElement)
            return;
        // Cancel any ongoing animation immediately
        if (this.counterAnimationFrame) {
            cancelAnimationFrame(this.counterAnimationFrame);
            this.counterAnimationFrame = null;
        }
        // Reset animation tracking
        this.lastAnimationTarget = 0;
        this.notificationElement.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_HIDING);
        this.notificationElement.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_VISIBLE);
        setTimeout(() => {
            if (this.notificationElement && this.notificationElement.parentNode) {
                this.notificationElement.parentNode.removeChild(this.notificationElement);
            }
            this.notificationElement = null;
        }, 500);
        this.clearTimeouts();
    }
    /**
     * Update blocked count and show notification
     */
    incrementBlockedCount(delta) {
        // Validate delta is a positive integer
        const validDelta = Math.max(0, Math.floor(delta) || 0);
        if (validDelta === 0)
            return;
        const oldCount = this.blockedCount;
        this.blockedCount = Math.max(0, this.blockedCount + validDelta);
        if (this.enabled) {
            this.show(validDelta, oldCount);
        }
    }
    /**
     * Create notification DOM element
     */
    createNotificationElement() {
        const notification = document.createElement('div');
        notification.className = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION;
        notification.addEventListener('click', () => this.hide());
        notification.addEventListener('mouseover', () => this.hide());
        const content = document.createElement('div');
        content.className = 'topaz-notification-content';
        const title = document.createElement('div');
        title.className = 'topaz-notification-title';
        title.innerHTML = '<span class="topaz-notification-counter">0</span> items removed';
        content.appendChild(title);
        notification.appendChild(content);
        return notification;
    }
    /**
     * Animate counter from start to end value
     */
    animateCounter(element, startValue, endValue) {
        if (this.counterAnimationFrame) {
            cancelAnimationFrame(this.counterAnimationFrame);
            this.counterAnimationFrame = null;
        }
        // Track the target value for future animations
        this.lastAnimationTarget = endValue;
        if (startValue === endValue) {
            element.textContent = endValue.toString();
            return;
        }
        const incrementSize = Math.abs(endValue - startValue);
        const duration = incrementSize <= 3 ? _shared_constants__WEBPACK_IMPORTED_MODULE_0__.TIMINGS.COUNTER_ANIMATION_SHORT : _shared_constants__WEBPACK_IMPORTED_MODULE_0__.TIMINGS.COUNTER_ANIMATION_LONG;
        const startTime = performance.now();
        const updateCounter = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = incrementSize <= 3
                ? 1 - Math.pow(1 - progress, 2)
                : 1 - Math.pow(1 - progress, 3);
            const prevValue = parseInt(element.textContent || '0') || 0;
            const currentValue = Math.round(startValue + (endValue - startValue) * easedProgress);
            if (currentValue !== prevValue && currentValue !== startValue) {
                element.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_COUNTER_POP);
                element.style.transform = 'scale(1.4)';
                element.style.color = '#ffb74d';
                void element.offsetWidth;
                element.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_COUNTER_POP);
                setTimeout(() => {
                    if (element && document.contains(element)) {
                        element.style.transform = '';
                        element.style.color = '';
                    }
                }, 600);
            }
            element.textContent = currentValue.toString();
            if (progress < 1) {
                this.counterAnimationFrame = requestAnimationFrame(updateCounter);
            }
            else {
                element.textContent = endValue.toString();
                this.counterAnimationFrame = null;
            }
        };
        this.counterAnimationFrame = requestAnimationFrame(updateCounter);
    }
    /**
     * Reset notification display timeout
     */
    resetNotificationTimeout() {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
            this.notificationTimeout = null;
        }
        this.notificationTimeout = window.setTimeout(() => {
            this.hide();
            // Reset the counter after auto-hide so next notification starts fresh
            this.blockedCount = 0;
            this.lastAnimationTarget = 0;
        }, _shared_constants__WEBPACK_IMPORTED_MODULE_0__.TIMINGS.NOTIFICATION_DISPLAY);
        this.resetFadeTimeout();
        if (this.notificationElement &&
            this.notificationElement.classList.contains(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_FADED)) {
            this.notificationElement.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_FADED);
        }
    }
    /**
     * Reset fade timeout
     */
    resetFadeTimeout() {
        if (this.fadeTimeout) {
            clearTimeout(this.fadeTimeout);
            this.fadeTimeout = null;
        }
        if (this.notificationElement &&
            this.notificationElement.classList.contains(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_FADED)) {
            this.notificationElement.classList.remove(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_FADED);
        }
        this.fadeTimeout = window.setTimeout(() => {
            if (this.notificationElement) {
                this.notificationElement.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_FADED);
            }
        }, _shared_constants__WEBPACK_IMPORTED_MODULE_0__.TIMINGS.NOTIFICATION_FADE);
    }
    /**
     * Show error notification with message
     */
    showError(errorMessage, errorType = 'general') {
        if (!this.enabled)
            return;
        // Hide any existing notification first
        this.hide();
        // Create error notification element
        this.notificationElement = this.createErrorNotificationElement(errorMessage, errorType);
        document.body.appendChild(this.notificationElement);
        // Trigger animation after DOM insertion
        setTimeout(() => {
            if (this.notificationElement) {
                this.notificationElement.classList.add(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_VISIBLE);
            }
        }, 10);
        // Set longer timeout for error messages
        this.notificationTimeout = window.setTimeout(() => {
            this.hide();
        }, _shared_constants__WEBPACK_IMPORTED_MODULE_0__.TIMINGS.NOTIFICATION_DISPLAY * 2); // Double the normal display time for errors
        this.resetFadeTimeout();
    }
    createErrorNotificationElement(errorMessage, errorType) {
        const notification = document.createElement('div');
        notification.className = `${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION} ${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_ERROR}`;
        notification.addEventListener('click', () => this.hide());
        notification.addEventListener('mouseover', () => this.hide());
        const content = document.createElement('div');
        content.className = 'topaz-notification-content';
        const title = document.createElement('div');
        title.className = `topaz-notification-title ${_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_ERROR_TITLE}`;
        title.textContent = 'Topaz Error';
        const message = document.createElement('div');
        message.className = _shared_constants__WEBPACK_IMPORTED_MODULE_0__.CSS_CLASSES.NOTIFICATION_ERROR_MESSAGE;
        message.textContent = errorMessage;
        content.appendChild(title);
        content.appendChild(message);
        notification.appendChild(content);
        return notification;
    }
    /**
     * Clear all timeouts
     */
    clearTimeouts() {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
            this.notificationTimeout = null;
        }
        if (this.fadeTimeout) {
            clearTimeout(this.fadeTimeout);
            this.fadeTimeout = null;
        }
    }
    /**
     * Set whether notifications are enabled
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        if (!enabled) {
            this.hide();
        }
    }
    /**
     * Destroy notification manager
     */
    destroy() {
        this.hide();
        this.clearTimeouts();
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
/*!******************************!*\
  !*** ./src/content/index.ts ***!
  \******************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var _core_ExtensionController__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./core/ExtensionController */ "./src/content/core/ExtensionController.ts");

function loadCSS() {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.type = "text/css";
    link.href = chrome.runtime.getURL("content/content.css");
    document.head.appendChild(link);
}
function isPageReady() {
    return document.visibilityState === 'visible' &&
        !document.hidden &&
        window.location.href !== 'chrome://newtab/' &&
        window.location.href !== 'about:blank';
}
function initialize() {
    const allowedWebsites = [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'x.com',
        'twitter.com',
        'linkedin.com',
        'reddit.com'
    ];
    function isAllowedWebsite() {
        const currentHostname = window.location.hostname.toLowerCase();
        const isAllowed = allowedWebsites.some(allowedSite => currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite));
        return isAllowed;
    }
    if (!isAllowedWebsite()) {
        return;
    }
    loadCSS();
    const controller = new _core_ExtensionController__WEBPACK_IMPORTED_MODULE_0__.ExtensionController();
    // Expose controller for debugging (optional)
    window.__topazController = controller;
    async function handleInitialExtraction() {
        if (isPageReady()) {
            await controller.enable();
            return;
        }
        document.addEventListener('visibilitychange', function onVisibilityChange() {
            if (isPageReady()) {
                document.removeEventListener('visibilitychange', onVisibilityChange);
                controller.enable();
            }
        });
    }
    // Start when DOM is ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            handleInitialExtraction();
        });
    }
    else {
        handleInitialExtraction();
    }
}
// Initialize the extension
initialize();

})();

/******/ })()
;
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EseUJBQXlCO0FBQ3pCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckIsaUJBQWlCO0FBQ2pCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHlCQUF5QjtBQUN6QjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxxQkFBcUI7QUFDckIsaUJBQWlCO0FBQ2pCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHlCQUF5QjtBQUN6QjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FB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QTtBQUNBO0FBQ0EsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxTQUFTO0FBQ1Q7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9jb3JlL0NvbmZpZ01hbmFnZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvY29yZS9FdmVudEJ1cy50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9jb3JlL0V4dGVuc2lvbkNvbnRyb2xsZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvZ3JpZC9Db250ZW50RmluZ2VycHJpbnQudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvZ3JpZC9HcmlkRGV0ZWN0b3IudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvZ3JpZC9HcmlkTWFuYWdlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9tZXNzYWdpbmcvTWVzc2FnZUhhbmRsZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvb2JzZXJ2ZXJzL0RPTU9ic2VydmVyLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L3VpL0VsZW1lbnRFZmZlY3RzLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L3VpL05vdGlmaWNhdGlvbk1hbmFnZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgRVZFTlRTLCBISURJTkdfTUVUSE9EUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuZXhwb3J0IGNsYXNzIENvbmZpZ01hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKGV2ZW50QnVzKSB7XG4gICAgICAgIHRoaXMuc2l0ZUNvbmZpZ3MgPSB7fTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLmNvbmZpZyA9IHRoaXMuZ2V0RGVmYXVsdENvbmZpZygpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgZGVmYXVsdCBjb25maWd1cmF0aW9uXG4gICAgICovXG4gICAgZ2V0RGVmYXVsdENvbmZpZygpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHRhZ3NUb0lnbm9yZTogW10sXG4gICAgICAgICAgICB0YWdzVG9Db2xsYXBzZTogW10sXG4gICAgICAgICAgICBza2lwRXh0cmFjdGlvbjogdHJ1ZSxcbiAgICAgICAgICAgIGhpZGluZ01ldGhvZDogSElESU5HX01FVEhPRFMuRElTUExBWSxcbiAgICAgICAgICAgIHNob3dCbG9ja0NvdW50ZXI6IHRydWVcbiAgICAgICAgfTtcbiAgICB9XG4gICAgYXN5bmMgc2V0Q29uZmlnRnJvbVVybCh1cmwpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMubG9hZENvbmZpZygpO1xuICAgICAgICAgICAgbGV0IG1hdGNoZWRDb25maWcgPSBudWxsO1xuICAgICAgICAgICAgbGV0IG1hdGNoZWRTaXRlTmFtZSA9IG51bGw7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IFtzaXRlTmFtZSwgc2l0ZUNvbmZpZ10gb2YgT2JqZWN0LmVudHJpZXModGhpcy5zaXRlQ29uZmlncykpIHtcbiAgICAgICAgICAgICAgICBpZiAoc2l0ZUNvbmZpZy51cmxQYXR0ZXJuKSB7XG4gICAgICAgICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBwYXR0ZXJuID0gbmV3IFJlZ0V4cChzaXRlQ29uZmlnLnVybFBhdHRlcm4pO1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgbWF0Y2hlcyA9IHBhdHRlcm4udGVzdCh1cmwpO1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKG1hdGNoZXMpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBtYXRjaGVkQ29uZmlnID0gc2l0ZUNvbmZpZztcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBtYXRjaGVkU2l0ZU5hbWUgPSBzaXRlTmFtZTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBjYXRjaCAocmVnZXhFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8gSW52YWxpZCByZWdleCwgc2tpcCB0aGlzIGNvbmZpZ1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKG1hdGNoZWRDb25maWcpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmFwcGx5Q29uZmlnKG1hdGNoZWRDb25maWcpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIE5vIHNwZWNpZmljIGNvbmZpZyBmb3VuZCwgdXNlIGRlZmF1bHRzXG4gICAgICAgICAgICB0aGlzLnJlc2V0VG9EZWZhdWx0cygpO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgdGhpcy5yZXNldFRvRGVmYXVsdHMoKTtcbiAgICAgICAgICAgIHRocm93IGVycm9yO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEFwcGx5IGNvbmZpZ3VyYXRpb25cbiAgICAgKi9cbiAgICBhcHBseUNvbmZpZyhjb25maWcpIHtcbiAgICAgICAgaWYgKCFjb25maWcgfHwgdHlwZW9mIGNvbmZpZyAhPT0gJ29iamVjdCcpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyBNYXAgU2l0ZUNvbmZpZyB0byBDb250ZW50Q29uZmlnXG4gICAgICAgIGNvbnN0IGNvbnRlbnRDb25maWcgPSB7XG4gICAgICAgICAgICB0YWdzVG9JZ25vcmU6IGNvbmZpZy50YWdzVG9JZ25vcmUsXG4gICAgICAgICAgICB0YWdzVG9Db2xsYXBzZTogY29uZmlnLnRhZ3NUb0NvbGxhcHNlLFxuICAgICAgICAgICAgc2tpcEV4dHJhY3Rpb246IGNvbmZpZy5za2lwRXh0cmFjdGlvbixcbiAgICAgICAgICAgIGhpZGluZ01ldGhvZDogY29uZmlnLmhpZGluZ01ldGhvZCxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5jb25maWcgPSB7IC4uLnRoaXMuY29uZmlnLCAuLi5jb250ZW50Q29uZmlnIH07XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuQ09ORklHX1VQREFURUQsIHRoaXMuY29uZmlnKTtcbiAgICB9XG4gICAgcmVzZXRDb25maWcoKSB7XG4gICAgICAgIGNvbnN0IG9sZENvbmZpZyA9IHsgLi4udGhpcy5jb25maWcgfTtcbiAgICAgICAgdGhpcy5jb25maWcgPSB0aGlzLmdldERlZmF1bHRDb25maWcoKTtcbiAgICAgICAgaWYgKEpTT04uc3RyaW5naWZ5KG9sZENvbmZpZykgIT09IEpTT04uc3RyaW5naWZ5KHRoaXMuY29uZmlnKSkge1xuICAgICAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5DT05GSUdfUkVTRVQsIHRoaXMuY29uZmlnKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBnZXRDb25maWcoKSB7XG4gICAgICAgIHJldHVybiB7IC4uLnRoaXMuY29uZmlnIH07XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCB0YWdzIHRvIGlnbm9yZVxuICAgICAqL1xuICAgIGdldFRhZ3NUb0lnbm9yZSgpIHtcbiAgICAgICAgcmV0dXJuIFsuLi50aGlzLmNvbmZpZy50YWdzVG9JZ25vcmVdO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgdGFncyB0byBjb2xsYXBzZVxuICAgICAqL1xuICAgIGdldFRhZ3NUb0NvbGxhcHNlKCkge1xuICAgICAgICByZXR1cm4gQXJyYXkuaXNBcnJheSh0aGlzLmNvbmZpZy50YWdzVG9Db2xsYXBzZSkgPyBbLi4udGhpcy5jb25maWcudGFnc1RvQ29sbGFwc2VdIDogW107XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIGV4dHJhY3Rpb24gc2hvdWxkIGJlIHNraXBwZWRcbiAgICAgKi9cbiAgICBzaG91bGRTa2lwRXh0cmFjdGlvbigpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuY29uZmlnLnNraXBFeHRyYWN0aW9uO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgaGlkaW5nIG1ldGhvZFxuICAgICAqL1xuICAgIGdldEhpZGluZ01ldGhvZCgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuY29uZmlnLmhpZGluZ01ldGhvZDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYmxvY2sgY291bnRlciBzaG91bGQgYmUgc2hvd25cbiAgICAgKi9cbiAgICBnZXRTaG93QmxvY2tDb3VudGVyKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5jb25maWcuc2hvd0Jsb2NrQ291bnRlciAhPT0gZmFsc2U7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFVwZGF0ZSBzcGVjaWZpYyBjb25maWcgcHJvcGVydHlcbiAgICAgKi9cbiAgICB1cGRhdGVDb25maWdQcm9wZXJ0eShrZXksIHZhbHVlKSB7XG4gICAgICAgIGlmIChrZXkgaW4gdGhpcy5jb25maWcpIHtcbiAgICAgICAgICAgIGNvbnN0IG9sZFZhbHVlID0gdGhpcy5jb25maWdba2V5XTtcbiAgICAgICAgICAgIHRoaXMuY29uZmlnW2tleV0gPSB2YWx1ZTtcbiAgICAgICAgICAgIGlmIChvbGRWYWx1ZSAhPT0gdmFsdWUpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoRVZFTlRTLkNPTkZJR19VUERBVEVELCB0aGlzLmNvbmZpZyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5yZXNldENvbmZpZygpO1xuICAgIH1cbiAgICBhc3luYyBsb2FkQ29uZmlnKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgY29uZmlnVXJsID0gY2hyb21lLnJ1bnRpbWUuZ2V0VVJMKCdjb250ZW50L2NvbmZpZy5qc29uJyk7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKGNvbmZpZ1VybCk7XG4gICAgICAgICAgICBpZiAoIXJlc3BvbnNlLm9rKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBIVFRQIGVycm9yISBzdGF0dXM6ICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgY29uZmlnID0gYXdhaXQgcmVzcG9uc2UuanNvbigpO1xuICAgICAgICAgICAgdGhpcy5zaXRlQ29uZmlncyA9IGNvbmZpZztcbiAgICAgICAgICAgIHJldHVybiBjb25maWc7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICB0aGlzLnNpdGVDb25maWdzID0ge307XG4gICAgICAgICAgICB0aHJvdyBlcnJvcjtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZXNldFRvRGVmYXVsdHMoKSB7XG4gICAgICAgIHRoaXMucmVzZXRDb25maWcoKTtcbiAgICB9XG59XG4iLCJpbXBvcnQgeyBFVkVOVFMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbi8qKlxuICogRXZlbnRCdXMgcHJvdmlkZXMgYSBkZWNvdXBsZWQgY29tbXVuaWNhdGlvbiBtZWNoYW5pc20gYmV0d2VlbiBtb2R1bGVzXG4gKiB1c2luZyB0aGUgcHVibGlzaC1zdWJzY3JpYmUgcGF0dGVyblxuICovXG5leHBvcnQgY2xhc3MgRXZlbnRCdXMge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV2ZW50cyA9IG5ldyBNYXAoKTtcbiAgICAgICAgdGhpcy5vbmVUaW1lRXZlbnRzID0gbmV3IE1hcCgpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTdWJzY3JpYmUgdG8gYW4gZXZlbnRcbiAgICAgKiBAcGFyYW0gZXZlbnQgLSBFdmVudCBuYW1lXG4gICAgICogQHBhcmFtIGNhbGxiYWNrIC0gQ2FsbGJhY2sgZnVuY3Rpb25cbiAgICAgKiBAcmV0dXJucyBVbnN1YnNjcmliZSBmdW5jdGlvblxuICAgICAqL1xuICAgIG9uKGV2ZW50LCBjYWxsYmFjaykge1xuICAgICAgICBpZiAoIXRoaXMuZXZlbnRzLmhhcyhldmVudCkpIHtcbiAgICAgICAgICAgIHRoaXMuZXZlbnRzLnNldChldmVudCwgbmV3IFNldCgpKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmV2ZW50cy5nZXQoZXZlbnQpLmFkZChjYWxsYmFjayk7XG4gICAgICAgIC8vIFJldHVybiB1bnN1YnNjcmliZSBmdW5jdGlvblxuICAgICAgICByZXR1cm4gKCkgPT4gdGhpcy5vZmYoZXZlbnQsIGNhbGxiYWNrKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU3Vic2NyaWJlIHRvIGFuIGV2ZW50IG9ubHkgb25jZVxuICAgICAqIEBwYXJhbSBldmVudCAtIEV2ZW50IG5hbWVcbiAgICAgKiBAcGFyYW0gY2FsbGJhY2sgLSBDYWxsYmFjayBmdW5jdGlvblxuICAgICAqL1xuICAgIG9uY2UoZXZlbnQsIGNhbGxiYWNrKSB7XG4gICAgICAgIGNvbnN0IHdyYXBwZWRDYWxsYmFjayA9IChkYXRhKSA9PiB7XG4gICAgICAgICAgICBjYWxsYmFjayhkYXRhKTtcbiAgICAgICAgICAgIHRoaXMub2ZmKGV2ZW50LCB3cmFwcGVkQ2FsbGJhY2spO1xuICAgICAgICB9O1xuICAgICAgICB0aGlzLm9uKGV2ZW50LCB3cmFwcGVkQ2FsbGJhY2spO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBVbnN1YnNjcmliZSBmcm9tIGFuIGV2ZW50XG4gICAgICogQHBhcmFtIGV2ZW50IC0gRXZlbnQgbmFtZVxuICAgICAqIEBwYXJhbSBjYWxsYmFjayAtIENhbGxiYWNrIGZ1bmN0aW9uXG4gICAgICovXG4gICAgb2ZmKGV2ZW50LCBjYWxsYmFjaykge1xuICAgICAgICBpZiAoIXRoaXMuZXZlbnRzLmhhcyhldmVudCkpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmV2ZW50cy5nZXQoZXZlbnQpLmRlbGV0ZShjYWxsYmFjayk7XG4gICAgICAgIGlmICh0aGlzLmV2ZW50cy5nZXQoZXZlbnQpLnNpemUgPT09IDApIHtcbiAgICAgICAgICAgIHRoaXMuZXZlbnRzLmRlbGV0ZShldmVudCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogRW1pdCBhbiBldmVudFxuICAgICAqIEBwYXJhbSBldmVudCAtIEV2ZW50IG5hbWVcbiAgICAgKiBAcGFyYW0gZGF0YSAtIERhdGEgdG8gcGFzcyB0byBjYWxsYmFja3NcbiAgICAgKi9cbiAgICBlbWl0KGV2ZW50LCBkYXRhKSB7XG4gICAgICAgIGlmICghdGhpcy5ldmVudHMuaGFzKGV2ZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudCk7XG4gICAgICAgIGNhbGxiYWNrcy5mb3JFYWNoKGNhbGxiYWNrID0+IHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY2FsbGJhY2soZGF0YSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAvLyBTaWxlbnRseSBoYW5kbGUgZXJyb3JzIHRvIHByZXZlbnQgb25lIGxpc3RlbmVyIGZyb20gYnJlYWtpbmcgb3RoZXJzXG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBSZW1vdmUgYWxsIGxpc3RlbmVycyBmb3IgYW4gZXZlbnRcbiAgICAgKiBAcGFyYW0gZXZlbnQgLSBFdmVudCBuYW1lIChvcHRpb25hbClcbiAgICAgKi9cbiAgICByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgICAgICAgaWYgKGV2ZW50KSB7XG4gICAgICAgICAgICB0aGlzLmV2ZW50cy5kZWxldGUoZXZlbnQpO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5ldmVudHMuY2xlYXIoKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXQgbGlzdGVuZXIgY291bnQgZm9yIGFuIGV2ZW50XG4gICAgICogQHBhcmFtIGV2ZW50IC0gRXZlbnQgbmFtZVxuICAgICAqIEByZXR1cm5zIE51bWJlciBvZiBsaXN0ZW5lcnNcbiAgICAgKi9cbiAgICBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gICAgICAgIHJldHVybiB0aGlzLmV2ZW50cy5oYXMoZXZlbnQpID8gdGhpcy5ldmVudHMuZ2V0KGV2ZW50KS5zaXplIDogMDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogRGVzdHJveSB0aGUgZXZlbnQgYnVzXG4gICAgICovXG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5ldmVudHMuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5vbmVUaW1lRXZlbnRzLmNsZWFyKCk7XG4gICAgfVxufVxuZXhwb3J0IHsgRVZFTlRTIH07XG4iLCJpbXBvcnQgeyBFdmVudEJ1cyB9IGZyb20gJy4vRXZlbnRCdXMnO1xuaW1wb3J0IHsgQ29uZmlnTWFuYWdlciB9IGZyb20gJy4vQ29uZmlnTWFuYWdlcic7XG5pbXBvcnQgeyBHcmlkTWFuYWdlciB9IGZyb20gJy4uL2dyaWQvR3JpZE1hbmFnZXInO1xuaW1wb3J0IHsgQ29udGVudEZpbmdlcnByaW50IH0gZnJvbSAnLi4vZ3JpZC9Db250ZW50RmluZ2VycHJpbnQnO1xuaW1wb3J0IHsgRE9NT2JzZXJ2ZXIgfSBmcm9tICcuLi9vYnNlcnZlcnMvRE9NT2JzZXJ2ZXInO1xuaW1wb3J0IHsgTWVzc2FnZUhhbmRsZXIgfSBmcm9tICcuLi9tZXNzYWdpbmcvTWVzc2FnZUhhbmRsZXInO1xuaW1wb3J0IHsgTm90aWZpY2F0aW9uTWFuYWdlciB9IGZyb20gJy4uL3VpL05vdGlmaWNhdGlvbk1hbmFnZXInO1xuaW1wb3J0IHsgRWxlbWVudEVmZmVjdHMgfSBmcm9tICcuLi91aS9FbGVtZW50RWZmZWN0cyc7XG5pbXBvcnQgeyBNRVNTQUdFX1RZUEVTLCBFVkVOVFMsIFRJTUlOR1MgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbmV4cG9ydCBjbGFzcyBFeHRlbnNpb25Db250cm9sbGVyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5pc0Rpc2FibGVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuYW5hbHlzaXNUaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IG5ldyBFdmVudEJ1cygpO1xuICAgICAgICB0aGlzLmNvbmZpZ01hbmFnZXIgPSBuZXcgQ29uZmlnTWFuYWdlcih0aGlzLmV2ZW50QnVzKTtcbiAgICAgICAgdGhpcy5ncmlkTWFuYWdlciA9IG5ldyBHcmlkTWFuYWdlcigpO1xuICAgICAgICB0aGlzLmRvbU9ic2VydmVyID0gbmV3IERPTU9ic2VydmVyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyID0gbmV3IE1lc3NhZ2VIYW5kbGVyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbk1hbmFnZXIgPSBuZXcgTm90aWZpY2F0aW9uTWFuYWdlcigpO1xuICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzID0gbmV3IEVsZW1lbnRFZmZlY3RzKCk7XG4gICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50ID0gbmV3IENvbnRlbnRGaW5nZXJwcmludCgpO1xuICAgICAgICB0aGlzLmVsZW1lbnRzQW5hbHl6ZWRJbkN1cnJlbnRDeWNsZSA9IG5ldyBNYXAoKTtcbiAgICAgICAgdGhpcy5zZXR1cEV2ZW50TGlzdGVuZXJzKCk7XG4gICAgICAgIHRoaXMubWVzc2FnZUhhbmRsZXIuc2V0dXBNZXNzYWdlTGlzdGVuZXIoKTtcbiAgICB9XG4gICAgc2V0dXBFdmVudExpc3RlbmVycygpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihFVkVOVFMuRE9NX01VVEFURUQsIGFzeW5jIChkYXRhKSA9PiB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmhhbmRsZURPTU11dGF0aW9uKGRhdGEpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6ZGlzYWJsZVwiLCAoeyByZXZpdmUsIHNlbmRSZXNwb25zZSB9KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZURpc2FibGUocmV2aXZlLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6ZW5hYmxlXCIsICh7IGNvbmZpZywgc2VuZFJlc3BvbnNlIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlRW5hYmxlKGNvbmZpZywgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOmhpZGUtZ3JpZC1jaGlsZHJlblwiLCAoeyBncmlkSW5zdHJ1Y3Rpb25zLCB0b3RhbEZsYWdnZWRDb3VudCwgc2VuZFJlc3BvbnNlIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlSGlkZUdyaWRDaGlsZHJlbihncmlkSW5zdHJ1Y3Rpb25zLCB0b3RhbEZsYWdnZWRDb3VudCwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOnN0b3Atb2JzZXJ2aW5nXCIsICh7IHNlbmRSZXNwb25zZSB9KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZVN0b3BPYnNlcnZpbmcoc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOnVuaGlkZS1lbGVtZW50XCIsICh7IGVsZW1lbnRJZCwgc2VuZFJlc3BvbnNlIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlVW5oaWRlRWxlbWVudChlbGVtZW50SWQsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLm9uKFwibWVzc2FnZTpyZXN0b3JlLWFsbC1lbGVtZW50c1wiLCAoeyBzZW5kUmVzcG9uc2UgfSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVSZXN0b3JlQWxsRWxlbWVudHMoc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOmdldC1oaWRkZW4tZWxlbWVudHNcIiwgKHsgc2VuZFJlc3BvbnNlIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlR2V0SGlkZGVuRWxlbWVudHMoc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOnVybC1jaGFuZ2VkXCIsICh7IHVybCB9KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZVVybENoYW5nZWQodXJsKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOmVycm9yXCIsICh7IGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlLCBzZW5kUmVzcG9uc2UgfSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVFcnJvcihlcnJvck1lc3NhZ2UsIGVycm9yVHlwZSwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oRVZFTlRTLkNPTkZJR19VUERBVEVELCAoY29uZmlnKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZUNvbmZpZ1VwZGF0ZShjb25maWcpO1xuICAgICAgICB9KTtcbiAgICB9XG4gICAgaGFuZGxlQ29uZmlnVXBkYXRlKGNvbmZpZykge1xuICAgICAgICBpZiAoIWNvbmZpZykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjb25maWcudGFnc1RvSWdub3JlKSB7XG4gICAgICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLnNldFRhZ3NUb0lnbm9yZShjb25maWcudGFnc1RvSWdub3JlKTtcbiAgICAgICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIuc2V0VGFnc1RvSWdub3JlPy4oY29uZmlnLnRhZ3NUb0lnbm9yZSk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNvbmZpZy5zaG93QmxvY2tDb3VudGVyICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uTWFuYWdlci5zZXRFbmFibGVkKGNvbmZpZy5zaG93QmxvY2tDb3VudGVyKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiB0b2FzdCBub3RpZmljYXRpb25zIGFyZSBlbmFibGVkIGJ5IHF1ZXJ5aW5nIGJhY2tncm91bmRcbiAgICAgKi9cbiAgICBhc3luYyBpc1RvYXN0RW5hYmxlZCgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5tZXNzYWdlSGFuZGxlci5zZW5kTWVzc2FnZVRvQmFja2dyb3VuZCh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfVE9BU1RfRU5BQkxFRFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICBpZiAocmVzcG9uc2Uuc3VjY2VzcyAmJiByZXNwb25zZS5kYXRhICYmICdzaG93QmxvY2tDb3VudGVyJyBpbiByZXNwb25zZS5kYXRhKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHJlc3BvbnNlLmRhdGEuc2hvd0Jsb2NrQ291bnRlcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHJldHVybiB0cnVlOyAvLyBEZWZhdWx0IHRvIGVuYWJsZWQgaWYgd2UgY2FuJ3QgZ2V0IHRoZSBzZXR0aW5nXG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTsgLy8gRGVmYXVsdCB0byBlbmFibGVkIGlmIHRoZXJlJ3MgYW4gZXJyb3JcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBlbmFibGUoKSB7XG4gICAgICAgIC8vIERvbid0IGVuYWJsZSBpZiBwYWdlIGlzIG5vdCByZWFkeSAocHJlZmV0Y2hlZCBvciBoaWRkZW4pXG4gICAgICAgIGlmICghdGhpcy5pc1BhZ2VSZWFkeSgpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChbJ2V4dGVuc2lvbkVuYWJsZWQnXSk7XG4gICAgICAgICAgICBjb25zdCBpc0V4dGVuc2lvbkVuYWJsZWQgPSByZXN1bHQuZXh0ZW5zaW9uRW5hYmxlZCAhPT0gdW5kZWZpbmVkID8gcmVzdWx0LmV4dGVuc2lvbkVuYWJsZWQgOiB0cnVlO1xuICAgICAgICAgICAgaWYgKCFpc0V4dGVuc2lvbkVuYWJsZWQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmlzRGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIC8vIENvbnRpbnVlIGlmIHN0b3JhZ2UgY2hlY2sgZmFpbHNcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmlzRGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgLy8gQ2xlYXIgYW55IGV4aXN0aW5nIGJsdXJzIGJlZm9yZSByZS1hbmFseXppbmdcbiAgICAgICAgdGhpcy5lbGVtZW50RWZmZWN0cy5jbGVhckFsbEJsdXJzKCk7XG4gICAgICAgIGF3YWl0IHRoaXMuY29uZmlnTWFuYWdlci5zZXRDb25maWdGcm9tVXJsKHdpbmRvdy5sb2NhdGlvbi5ocmVmKTtcbiAgICAgICAgLy8gQXV0by1jbGljayBWaWRlb3MgZmlsdGVyIG9uIFlvdVR1YmUgc2VhcmNoIHJlc3VsdHNcbiAgICAgICAgYXdhaXQgdGhpcy5hdXRvQ2xpY2tZb3VUdWJlVmlkZW9zRmlsdGVyKCk7XG4gICAgICAgIGNvbnN0IHNob3VsZFNraXAgPSB0aGlzLmNvbmZpZ01hbmFnZXIuc2hvdWxkU2tpcEV4dHJhY3Rpb24oKTtcbiAgICAgICAgaWYgKCFzaG91bGRTa2lwKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLnBlcmZvcm1Jbml0aWFsRXh0cmFjdGlvbigpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuRVhURU5TSU9OX0VOQUJMRUQpO1xuICAgIH1cbiAgICBhc3luYyBkaXNhYmxlKHJldml2ZSA9IHRydWUpIHtcbiAgICAgICAgdGhpcy5pc0Rpc2FibGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5kb21PYnNlcnZlci5zdG9wT2JzZXJ2aW5nKCk7XG4gICAgICAgIHRoaXMuY2xlYXJBbmFseXNpc1RpbWVvdXQoKTtcbiAgICAgICAgaWYgKHJldml2ZSkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5lbGVtZW50RWZmZWN0cy5yZXN0b3JlQWxsRWxlbWVudHMoKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLnJlc2V0KCk7XG4gICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50LmNsZWFyKCk7XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uTWFuYWdlci5oaWRlKCk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuRVhURU5TSU9OX0RJU0FCTEVEKTtcbiAgICB9XG4gICAgYXN5bmMgYXV0b0NsaWNrWW91VHViZVZpZGVvc0ZpbHRlcigpIHtcbiAgICAgICAgLy8gT25seSBydW4gb24gWW91VHViZSBzZWFyY2ggcmVzdWx0cyBwYWdlc1xuICAgICAgICBpZiAoIXdpbmRvdy5sb2NhdGlvbi5ocmVmLmluY2x1ZGVzKCd5b3V0dWJlLmNvbS9yZXN1bHRzJykpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyBSZXRyeSBsb2dpYyBpbiBjYXNlIGZpbHRlcnMgaGF2ZW4ndCBsb2FkZWRcbiAgICAgICAgY29uc3QgbWF4UmV0cmllcyA9IDU7XG4gICAgICAgIGNvbnN0IHJldHJ5RGVsYXkgPSA1MDA7XG4gICAgICAgIGZvciAobGV0IGF0dGVtcHQgPSAwOyBhdHRlbXB0IDwgbWF4UmV0cmllczsgYXR0ZW1wdCsrKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIC8vIFdhaXQgYmVmb3JlIGVhY2ggYXR0ZW1wdFxuICAgICAgICAgICAgICAgIGlmIChhdHRlbXB0ID4gMCkge1xuICAgICAgICAgICAgICAgICAgICBhd2FpdCBuZXcgUHJvbWlzZShyZXNvbHZlID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgcmV0cnlEZWxheSkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAvLyBGaW5kIGFsbCBjaGlwIHJlbmRlcmVycyB3aXRoIG1vcmUgc3BlY2lmaWMgc2VsZWN0b3JzXG4gICAgICAgICAgICAgICAgY29uc3QgY2hpcHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCd5dC1jaGlwLWNsb3VkLWNoaXAtcmVuZGVyZXJbY2hpcC1zdHlsZT1cIlNUWUxFX0hPTUVfRklMVEVSXCJdJyk7XG4gICAgICAgICAgICAgICAgaWYgKGNoaXBzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTsgLy8gUmV0cnkgaWYgbm8gY2hpcHMgZm91bmQgeWV0XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGZvciAoY29uc3QgY2hpcCBvZiBjaGlwcykge1xuICAgICAgICAgICAgICAgICAgICAvLyBMb29rIGZvciB0aGUgY2hpcCBzaGFwZSBidXR0b24gdGV4dCBtb3JlIHNwZWNpZmljYWxseVxuICAgICAgICAgICAgICAgICAgICBjb25zdCBidXR0b25UZXh0ID0gY2hpcC5xdWVyeVNlbGVjdG9yKCdjaGlwLXNoYXBlIGJ1dHRvbiAueXRDaGlwU2hhcGVDaGlwJyk/LnRleHRDb250ZW50Py50cmltKCk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChidXR0b25UZXh0ID09PSAnVmlkZW9zJykge1xuICAgICAgICAgICAgICAgICAgICAgICAgLy8gQ2hlY2sgaWYgaXQncyBub3QgYWxyZWFkeSBzZWxlY3RlZFxuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IGNoaXAuaGFzQXR0cmlidXRlKCdzZWxlY3RlZCcpIHx8XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY2hpcC5jbGFzc0xpc3QuY29udGFpbnMoJ2lyb24tc2VsZWN0ZWQnKSB8fFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNoaXAucXVlcnlTZWxlY3RvcignYnV0dG9uW2FyaWEtc2VsZWN0ZWQ9XCJ0cnVlXCJdJykgIT09IG51bGw7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoIWlzU2VsZWN0ZWQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyBGaW5kIHRoZSBidXR0b24gYW5kIGNsaWNrIGl0XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgYnV0dG9uID0gY2hpcC5xdWVyeVNlbGVjdG9yKCdjaGlwLXNoYXBlIGJ1dHRvbicpIHx8IGNoaXAucXVlcnlTZWxlY3RvcignYnV0dG9uJyk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGJ1dHRvbikge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBidXR0b24uY2xpY2soKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ0F1dG8tY2xpY2tlZCBWaWRlb3MgZmlsdGVyIG9uIFlvdVR1YmUgc2VhcmNoJyk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybjsgLy8gU3VjY2VzcywgZXhpdCBmdW5jdGlvblxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIEFscmVhZHkgc2VsZWN0ZWQsIG5vdGhpbmcgdG8gZG9cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgLy8gSWYgd2UgZ290IGhlcmUsIFZpZGVvcyBmaWx0ZXIgd2Fzbid0IGZvdW5kLCBjb250aW51ZSByZXRyeWluZ1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgLy8gU2lsZW50bHkgZmFpbCBvbiBlcnJvcnMgYW5kIHJldHJ5XG4gICAgICAgICAgICAgICAgaWYgKGF0dGVtcHQgPT09IG1heFJldHJpZXMgLSAxKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZGVidWcoJ0ZhaWxlZCB0byBhdXRvLWNsaWNrIFZpZGVvcyBmaWx0ZXIgYWZ0ZXIgcmV0cmllczonLCBlcnJvcik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIHBlcmZvcm1Jbml0aWFsRXh0cmFjdGlvbigpIHtcbiAgICAgICAgLy8gQ2xlYXIgdHJhY2tpbmcgb2YgYW5hbHl6ZWQgZWxlbWVudHMgZm9yIG5ldyBjeWNsZVxuICAgICAgICB0aGlzLmVsZW1lbnRzQW5hbHl6ZWRJbkN1cnJlbnRDeWNsZS5jbGVhcigpO1xuICAgICAgICBjb25zdCBhbmFseXNpc1JlcXVpcmVkID0gYXdhaXQgdGhpcy5jaGVja0FuYWx5c2lzUmVxdWlyZWQoKTtcbiAgICAgICAgaWYgKCFhbmFseXNpc1JlcXVpcmVkKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5ncmlkTWFuYWdlci5maW5kQWxsR3JpZENvbnRhaW5lcnMoKTtcbiAgICAgICAgY29uc3QgZWxlbWVudHNUb0JsdXIgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEVsZW1lbnRzVG9CbHVyKCk7XG4gICAgICAgIGNvbnN0IGJsdXJyZWRDb3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuYmx1ckVsZW1lbnRzKGVsZW1lbnRzVG9CbHVyKTtcbiAgICAgICAgY29uc3QgYWxsR3JpZHMgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEFsbEdyaWRzKCk7XG4gICAgICAgIGNvbnN0IGdyaWRTdHJ1Y3R1cmUgPSB7XG4gICAgICAgICAgICB0aW1lc3RhbXA6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgICAgICAgIHRvdGFsR3JpZHM6IDAsXG4gICAgICAgICAgICBncmlkczogW11cbiAgICAgICAgfTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIGFsbEdyaWRzKSB7XG4gICAgICAgICAgICBjb25zdCBjaGlsZHJlblRvQW5hbHl6ZSA9IFtdO1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBncmlkLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYXV0b0RlbGV0ZVJlc3VsdCA9IHRoaXMuY29udGVudEZpbmdlcnByaW50LmNoZWNrRm9yQXV0b0RlbGV0ZShjaGlsZC5lbGVtZW50KTtcbiAgICAgICAgICAgICAgICBpZiAoYXV0b0RlbGV0ZVJlc3VsdC5zaG91bGREZWxldGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGlkaW5nTWV0aG9kID0gdGhpcy5jb25maWdNYW5hZ2VyLmdldEhpZGluZ01ldGhvZCgpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoaWRkZW5Db3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuaGlkZUVsZW1lbnRzKFt7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnRcbiAgICAgICAgICAgICAgICAgICAgICAgIH1dLCBoaWRpbmdNZXRob2QpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gSW5jbHVkZSBBTEwgZ3JpZCBjaGlsZHJlbiByZWdhcmRsZXNzIG9mIGZpbmdlcnByaW50IHN0YXR1cyBmb3IgcmUtYW5hbHlzaXNcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRyZW5Ub0FuYWx5emUucHVzaChjaGlsZCk7XG4gICAgICAgICAgICAgICAgICAgIC8vIFRyYWNrIHRoYXQgdGhpcyBlbGVtZW50IHdhcyBzZW50IGZvciBhbmFseXNpc1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBlbGVtZW50U3RhdGUgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLmdldEVsZW1lbnRTdGF0ZShjaGlsZC5lbGVtZW50KTtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5lbGVtZW50c0FuYWx5emVkSW5DdXJyZW50Q3ljbGUuc2V0KGNoaWxkLmlkLCB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZDogY2hpbGQuaWQsXG4gICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiBjaGlsZC5lbGVtZW50LFxuICAgICAgICAgICAgICAgICAgICAgICAgd2FzSGlkZGVuOiBlbGVtZW50U3RhdGUuaGlkZGVuID09PSB0cnVlXG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjaGlsZHJlblRvQW5hbHl6ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZS5ncmlkcy5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IGdyaWQuaWQsXG4gICAgICAgICAgICAgICAgICAgIHRvdGFsQ2hpbGRyZW46IGNoaWxkcmVuVG9BbmFseXplLmxlbmd0aCxcbiAgICAgICAgICAgICAgICAgICAgZ3JpZFRhZzogdGhpcy5ncmlkTWFuYWdlci5nZXRCZXN0QWNjZXNzaWJpbGl0eVNlbGVjdG9yKGdyaWQuZWxlbWVudCksXG4gICAgICAgICAgICAgICAgICAgIGNoaWxkcmVuOiBjaGlsZHJlblRvQW5hbHl6ZS5tYXAoY2hpbGQgPT4gKHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRleHQ6IGNoaWxkLnRleHQsXG4gICAgICAgICAgICAgICAgICAgICAgICBpbWFnZTogY2hpbGQuaW1hZ2VcbiAgICAgICAgICAgICAgICAgICAgfSkpXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgZ3JpZFN0cnVjdHVyZS50b3RhbEdyaWRzID0gZ3JpZFN0cnVjdHVyZS5ncmlkcy5sZW5ndGg7XG4gICAgICAgIGlmIChncmlkU3RydWN0dXJlLnRvdGFsR3JpZHMgPiAwKSB7XG4gICAgICAgICAgICB0aGlzLnNlbmRHcmlkU3RydWN0dXJlRm9yQW5hbHlzaXMoZ3JpZFN0cnVjdHVyZSk7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGdyaWREYXRhIG9mIGdyaWRTdHJ1Y3R1cmUuZ3JpZHMpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBncmlkID0gdGhpcy5ncmlkTWFuYWdlci5nZXRHcmlkQnlJZChncmlkRGF0YS5pZCk7XG4gICAgICAgICAgICAgICAgaWYgKGdyaWQpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgZWxlbWVudHNUb1N0b3JlID0gW107XG4gICAgICAgICAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGREYXRhIG9mIGdyaWREYXRhLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBjaGlsZCA9IGdyaWQuY2hpbGRyZW4uZmluZChjID0+IGMuaWQgPT09IGNoaWxkRGF0YS5pZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoY2hpbGQgJiYgY2hpbGQuZWxlbWVudCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnRzVG9TdG9yZS5wdXNoKGNoaWxkLmVsZW1lbnQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGlmIChlbGVtZW50c1RvU3RvcmUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQuc3RvcmVGaW5nZXJwcmludHMoZWxlbWVudHNUb1N0b3JlKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRvbU9ic2VydmVyLnN0YXJ0T2JzZXJ2aW5nKCk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVVybENoYW5nZWQodXJsKSB7XG4gICAgICAgIHRoaXMuY2xlYXJBbmFseXNpc1RpbWVvdXQoKTtcbiAgICAgICAgdGhpcy5ncmlkTWFuYWdlci5yZXNldCgpO1xuICAgICAgICBhd2FpdCB0aGlzLmNvbmZpZ01hbmFnZXIuc2V0Q29uZmlnRnJvbVVybCh1cmwpO1xuICAgICAgICAvLyBBdXRvLWNsaWNrIFZpZGVvcyBmaWx0ZXIgb24gWW91VHViZSBzZWFyY2ggcmVzdWx0c1xuICAgICAgICBhd2FpdCB0aGlzLmF1dG9DbGlja1lvdVR1YmVWaWRlb3NGaWx0ZXIoKTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlRE9NTXV0YXRpb24oZGF0YSkge1xuICAgICAgICBpZiAodGhpcy5pc0Rpc2FibGVkKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuY29uZmlnTWFuYWdlci5zaG91bGRTa2lwRXh0cmFjdGlvbigpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gQ2hlY2sgaWYgYW5hbHlzaXMgaXMgcmVxdWlyZWQgYmVmb3JlIGRvaW5nIGFueSB3b3JrXG4gICAgICAgIGNvbnN0IGFuYWx5c2lzUmVxdWlyZWQgPSBhd2FpdCB0aGlzLmNoZWNrQW5hbHlzaXNSZXF1aXJlZCgpO1xuICAgICAgICBpZiAoIWFuYWx5c2lzUmVxdWlyZWQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwcmV2aW91c0dyaWRzID0gdGhpcy5ncmlkTWFuYWdlci5nZXRBbGxHcmlkcygpLm1hcCgoZ3JpZCkgPT4gKHtcbiAgICAgICAgICAgIGlkOiBncmlkLmlkLFxuICAgICAgICAgICAgZWxlbWVudDogZ3JpZC5lbGVtZW50LFxuICAgICAgICAgICAgY2hpbGRyZW5EYXRhOiBuZXcgTWFwKGdyaWQuY2hpbGRyZW4ubWFwKChjaGlsZCkgPT4gW2NoaWxkLmlkLCBjaGlsZC50ZXh0XSkpLFxuICAgICAgICB9KSk7XG4gICAgICAgIGNvbnN0IG5ld0dyaWRzID0gdGhpcy5ncmlkTWFuYWdlci5maW5kQWxsR3JpZENvbnRhaW5lcnMoKTtcbiAgICAgICAgY29uc3QgY3VycmVudEdyaWRzID0gdGhpcy5ncmlkTWFuYWdlci5nZXRBbGxHcmlkcygpO1xuICAgICAgICBjb25zdCBncmlkU3RydWN0dXJlID0gW107XG4gICAgICAgIGZvciAoY29uc3QgZ3JpZCBvZiBuZXdHcmlkcykge1xuICAgICAgICAgICAgY29uc3QgY2hpbGRyZW5Ub0FuYWx5emUgPSBbXTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgZ3JpZC5jaGlsZHJlbikge1xuICAgICAgICAgICAgICAgIGNvbnN0IGF1dG9EZWxldGVSZXN1bHQgPSB0aGlzLmNvbnRlbnRGaW5nZXJwcmludC5jaGVja0ZvckF1dG9EZWxldGUoY2hpbGQuZWxlbWVudCk7XG4gICAgICAgICAgICAgICAgaWYgKGF1dG9EZWxldGVSZXN1bHQuc2hvdWxkRGVsZXRlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhpZGluZ01ldGhvZCA9IHRoaXMuY29uZmlnTWFuYWdlci5nZXRIaWRpbmdNZXRob2QoKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGlkZGVuQ291bnQgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLmhpZGVFbGVtZW50cyhbe1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiBjaGlsZC5lbGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgICB9XSwgaGlkaW5nTWV0aG9kKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZWxzZSBpZiAoIXRoaXMuY29udGVudEZpbmdlcnByaW50LmNoZWNrRmluZ2VycHJpbnRFeGlzdHMoY2hpbGQuZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRyZW5Ub0FuYWx5emUucHVzaChjaGlsZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGNoaWxkcmVuVG9BbmFseXplLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLmJsdXJFbGVtZW50cyhjaGlsZHJlblRvQW5hbHl6ZSk7XG4gICAgICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZS5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IGdyaWQuaWQsXG4gICAgICAgICAgICAgICAgICAgIHRvdGFsQ2hpbGRyZW46IGdyaWQuY2hpbGRyZW4ubGVuZ3RoLFxuICAgICAgICAgICAgICAgICAgICBncmlkVGFnOiB0aGlzLmdyaWRNYW5hZ2VyLmdldEJlc3RBY2Nlc3NpYmlsaXR5U2VsZWN0b3IoZ3JpZC5lbGVtZW50KSxcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRyZW46IGNoaWxkcmVuVG9BbmFseXplLm1hcCgoY2hpbGQpID0+ICh7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZDogY2hpbGQuaWQsXG4gICAgICAgICAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZC50ZXh0LFxuICAgICAgICAgICAgICAgICAgICAgICAgaW1hZ2U6IGNoaWxkLmltYWdlLFxuICAgICAgICAgICAgICAgICAgICB9KSksXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChjb25zdCBwcmV2aW91c0dyaWQgb2YgcHJldmlvdXNHcmlkcykge1xuICAgICAgICAgICAgY29uc3QgY3VycmVudEdyaWQgPSBjdXJyZW50R3JpZHMuZmluZCgoZykgPT4gZy5pZCA9PT0gcHJldmlvdXNHcmlkLmlkKTtcbiAgICAgICAgICAgIGlmICghY3VycmVudEdyaWQpXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLnVwZGF0ZUdyaWRDaGlsZHJlbihjdXJyZW50R3JpZCk7XG4gICAgICAgICAgICBjb25zdCBuZXdDaGlsZHJlbiA9IGN1cnJlbnRHcmlkLmNoaWxkcmVuLmZpbHRlcigoY2hpbGQpID0+ICFwcmV2aW91c0dyaWQuY2hpbGRyZW5EYXRhLmhhcyhjaGlsZC5pZCkpO1xuICAgICAgICAgICAgY29uc3QgY2hhbmdlZENoaWxkcmVuID0gY3VycmVudEdyaWQuY2hpbGRyZW4uZmlsdGVyKChjaGlsZCkgPT4gcHJldmlvdXNHcmlkLmNoaWxkcmVuRGF0YS5oYXMoY2hpbGQuaWQpICYmXG4gICAgICAgICAgICAgICAgcHJldmlvdXNHcmlkLmNoaWxkcmVuRGF0YS5nZXQoY2hpbGQuaWQpICE9PSBjaGlsZC50ZXh0KTtcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkcmVuVG9BbmFseXplID0gW107XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIFsuLi5uZXdDaGlsZHJlbiwgLi4uY2hhbmdlZENoaWxkcmVuXSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGF1dG9EZWxldGVSZXN1bHQgPSB0aGlzLmNvbnRlbnRGaW5nZXJwcmludC5jaGVja0ZvckF1dG9EZWxldGUoY2hpbGQuZWxlbWVudCk7XG4gICAgICAgICAgICAgICAgaWYgKGF1dG9EZWxldGVSZXN1bHQuc2hvdWxkRGVsZXRlKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhpZGluZ01ldGhvZCA9IHRoaXMuY29uZmlnTWFuYWdlci5nZXRIaWRpbmdNZXRob2QoKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGlkZGVuQ291bnQgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLmhpZGVFbGVtZW50cyhbe1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiBjaGlsZC5lbGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgICB9XSwgaGlkaW5nTWV0aG9kKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZWxzZSBpZiAoIXRoaXMuY29udGVudEZpbmdlcnByaW50LmNoZWNrRmluZ2VycHJpbnRFeGlzdHMoY2hpbGQuZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRyZW5Ub0FuYWx5emUucHVzaChjaGlsZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGNoaWxkcmVuVG9BbmFseXplLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLmJsdXJFbGVtZW50cyhjaGlsZHJlblRvQW5hbHl6ZSk7XG4gICAgICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZS5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IGN1cnJlbnRHcmlkLmlkLFxuICAgICAgICAgICAgICAgICAgICB0b3RhbENoaWxkcmVuOiBjdXJyZW50R3JpZC5jaGlsZHJlbi5sZW5ndGgsXG4gICAgICAgICAgICAgICAgICAgIGdyaWRUYWc6IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0QmVzdEFjY2Vzc2liaWxpdHlTZWxlY3RvcihjdXJyZW50R3JpZC5lbGVtZW50KSxcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRyZW46IGNoaWxkcmVuVG9BbmFseXplLm1hcCgoY2hpbGQpID0+ICh7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZDogY2hpbGQuaWQsXG4gICAgICAgICAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZC50ZXh0LFxuICAgICAgICAgICAgICAgICAgICAgICAgaW1hZ2U6IGNoaWxkLmltYWdlLFxuICAgICAgICAgICAgICAgICAgICB9KSksXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGdyaWRTdHJ1Y3R1cmUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgY29uc3QgYW5hbHlzaXNEYXRhID0ge1xuICAgICAgICAgICAgICAgIHRpbWVzdGFtcDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgICAgIHRvdGFsR3JpZHM6IGdyaWRTdHJ1Y3R1cmUubGVuZ3RoLFxuICAgICAgICAgICAgICAgIGdyaWRzOiBncmlkU3RydWN0dXJlLFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIHRoaXMuc2VuZEdyaWRTdHJ1Y3R1cmVGb3JBbmFseXNpcyhhbmFseXNpc0RhdGEpO1xuICAgICAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIGdyaWRTdHJ1Y3R1cmUpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBncmlkT2JqID0gdGhpcy5ncmlkTWFuYWdlci5nZXRHcmlkQnlJZChncmlkLmlkKTtcbiAgICAgICAgICAgICAgICBpZiAoZ3JpZE9iaikge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBlbGVtZW50c1RvU3RvcmUgPSBbXTtcbiAgICAgICAgICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZERhdGEgb2YgZ3JpZC5jaGlsZHJlbikge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgY2hpbGQgPSBncmlkT2JqLmNoaWxkcmVuLmZpbmQoYyA9PiBjLmlkID09PSBjaGlsZERhdGEuaWQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGNoaWxkICYmIGNoaWxkLmVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50c1RvU3RvcmUucHVzaChjaGlsZC5lbGVtZW50KTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBpZiAoZWxlbWVudHNUb1N0b3JlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50LnN0b3JlRmluZ2VycHJpbnRzKGVsZW1lbnRzVG9TdG9yZSk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgcGFnZSBpcyByZWFkeSBmb3IgYW5hbHlzaXMgKG5vdCBwcmVmZXRjaGVkKVxuICAgICAqL1xuICAgIGlzUGFnZVJlYWR5KCkge1xuICAgICAgICByZXR1cm4gZG9jdW1lbnQudmlzaWJpbGl0eVN0YXRlID09PSAndmlzaWJsZScgJiZcbiAgICAgICAgICAgICFkb2N1bWVudC5oaWRkZW4gJiZcbiAgICAgICAgICAgIHdpbmRvdy5sb2NhdGlvbi5ocmVmICE9PSAnY2hyb21lOi8vbmV3dGFiLycgJiZcbiAgICAgICAgICAgIHdpbmRvdy5sb2NhdGlvbi5ocmVmICE9PSAnYWJvdXQ6YmxhbmsnO1xuICAgIH1cbiAgICBhc3luYyBjaGVja0FuYWx5c2lzUmVxdWlyZWQoKSB7XG4gICAgICAgIC8vIERvbid0IGFuYWx5emUgaWYgd2UncmUgb24gYSBwcmVmZXRjaGVkL2hpZGRlbiBwYWdlXG4gICAgICAgIGlmICghdGhpcy5pc1BhZ2VSZWFkeSgpKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgdGhpcy5tZXNzYWdlSGFuZGxlci5zZW5kTWVzc2FnZVRvQmFja2dyb3VuZCh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5DSEVDS19BTkFMWVNJU19SRVFVSVJFRCxcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlOiBudWxsLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gcmVzcG9uc2UuZGF0YT8uYW5hbHlzaXNSZXF1aXJlZCB8fCBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIC8vIElmIGNoZWNrIGZhaWxzLCBhc3N1bWUgYW5hbHlzaXMgaXMgcmVxdWlyZWQgYW5kIGNvbnRpbnVlXG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBhc3luYyBzZW5kR3JpZFN0cnVjdHVyZUZvckFuYWx5c2lzKGdyaWRTdHJ1Y3R1cmUpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNEaXNhYmxlZCB8fCAhZ3JpZFN0cnVjdHVyZSB8fCBncmlkU3RydWN0dXJlLnRvdGFsR3JpZHMgPT09IDApIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNsZWFyQW5hbHlzaXNUaW1lb3V0KCk7XG4gICAgICAgIGF3YWl0IHRoaXMuYXV0b0NvbGxhcHNlRWxlbWVudHMoKTtcbiAgICAgICAgdGhpcy5hbmFseXNpc1RpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICBpZiAoIXRoaXMuaXNEaXNhYmxlZCkge1xuICAgICAgICAgICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMuY2xlYXJBbGxCbHVycygpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy5hbmFseXNpc1RpbWVvdXQgPSBudWxsO1xuICAgICAgICB9LCBUSU1JTkdTLkFOQUxZU0lTX1RJTUVPVVQpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyXG4gICAgICAgICAgICAuc2VuZE1lc3NhZ2VUb0JhY2tncm91bmQoe1xuICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5BTkFMWVpFX0dSSURfU1RSVUNUVVJFLFxuICAgICAgICAgICAgZ3JpZFN0cnVjdHVyZTogZ3JpZFN0cnVjdHVyZSxcbiAgICAgICAgfSlcbiAgICAgICAgICAgIC5jYXRjaCgoKSA9PiB7IH0pO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoRVZFTlRTLkFOQUxZU0lTX1JFUVVFU1RFRCwgZ3JpZFN0cnVjdHVyZSk7XG4gICAgfVxuICAgIGFzeW5jIGF1dG9Db2xsYXBzZUVsZW1lbnRzKCkge1xuICAgICAgICBjb25zdCB0YWdzVG9Db2xsYXBzZSA9IHRoaXMuY29uZmlnTWFuYWdlci5nZXRUYWdzVG9Db2xsYXBzZSgpO1xuICAgICAgICBpZiAoIXRhZ3NUb0NvbGxhcHNlIHx8IHRhZ3NUb0NvbGxhcHNlLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGhpZGluZ01ldGhvZCA9IHRoaXMuY29uZmlnTWFuYWdlci5nZXRIaWRpbmdNZXRob2QoKTtcbiAgICAgICAgY29uc3QgaGlkZGVuQ291bnQgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLmhpZGVFbGVtZW50c0J5U2VsZWN0b3JzKHRhZ3NUb0NvbGxhcHNlLCBoaWRpbmdNZXRob2QpO1xuICAgIH1cbiAgICBjbGVhckFuYWx5c2lzVGltZW91dCgpIHtcbiAgICAgICAgaWYgKHRoaXMuYW5hbHlzaXNUaW1lb3V0KSB7XG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy5hbmFseXNpc1RpbWVvdXQpO1xuICAgICAgICAgICAgdGhpcy5hbmFseXNpc1RpbWVvdXQgPSBudWxsO1xuICAgICAgICB9XG4gICAgfVxuICAgIGhhbmRsZURpc2FibGUocmV2aXZlLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdGhpcy5kaXNhYmxlKHJldml2ZSk7XG4gICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKHRydWUsIFwiRXh0ZW5zaW9uIGRpc2FibGVkIGFuZCBhbGwgZnVuY3Rpb25hbGl0eSBzdG9wcGVkXCIpKTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlRW5hYmxlKGNvbmZpZywgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIGF3YWl0IHRoaXMuZW5hYmxlKCk7XG4gICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKHRydWUsIFwiRXh0ZW5zaW9uIGVuYWJsZWQgYW5kIGZ1bmN0aW9uYWxpdHkgcmVzdG9yZWRcIikpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVIaWRlR3JpZENoaWxkcmVuKGdyaWRJbnN0cnVjdGlvbnMsIHRvdGFsRmxhZ2dlZENvdW50LCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNEaXNhYmxlZCkge1xuICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UoZmFsc2UsIFwiRXh0ZW5zaW9uIGlzIGRpc2FibGVkXCIsIHtcbiAgICAgICAgICAgICAgICBtYXJrZWRDb3VudDogMCxcbiAgICAgICAgICAgIH0pKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNsZWFyQW5hbHlzaXNUaW1lb3V0KCk7XG4gICAgICAgIGlmICghZ3JpZEluc3RydWN0aW9ucyB8fCAhQXJyYXkuaXNBcnJheShncmlkSW5zdHJ1Y3Rpb25zKSkge1xuICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJObyBncmlkIGluc3RydWN0aW9ucyBwcm92aWRlZFwiLCB7IG1hcmtlZENvdW50OiAwIH0pKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjbGVhcmVkQ291bnQgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLmNsZWFyQWxsQmx1cnMoKTtcbiAgICAgICAgY29uc3QgZWxlbWVudHNUb0hpZGUgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEVsZW1lbnRzVG9IaWRlKGdyaWRJbnN0cnVjdGlvbnMpO1xuICAgICAgICAvLyBDcmVhdGUgYSBzZXQgb2YgZWxlbWVudCBJRHMgdGhhdCBzaG91bGQgYmUgaGlkZGVuIGJhc2VkIG9uIG5ldyBpbnN0cnVjdGlvbnNcbiAgICAgICAgY29uc3QgZWxlbWVudHNUb0hpZGVJZHMgPSBuZXcgU2V0KGVsZW1lbnRzVG9IaWRlLm1hcChlbCA9PiBlbC5pZCkpO1xuICAgICAgICAvLyBGaW5kIGVsZW1lbnRzIHRoYXQgd2VyZSBhbmFseXplZCBpbiB0aGlzIGN5Y2xlLCB3ZXJlIHByZXZpb3VzbHkgaGlkZGVuLCBcbiAgICAgICAgLy8gYnV0IGFyZSBOT1QgaW4gdGhlIG5ldyBoaWRlIGluc3RydWN0aW9ucyAoc2hvdWxkIGJlIHVuaGlkZGVuKVxuICAgICAgICBjb25zdCBlbGVtZW50c1RvVW5oaWRlID0gW107XG4gICAgICAgIGZvciAoY29uc3QgW2VsZW1lbnRJZCwgYW5hbHl6ZWRFbGVtZW50XSBvZiB0aGlzLmVsZW1lbnRzQW5hbHl6ZWRJbkN1cnJlbnRDeWNsZSkge1xuICAgICAgICAgICAgaWYgKGFuYWx5emVkRWxlbWVudC53YXNIaWRkZW4gJiYgIWVsZW1lbnRzVG9IaWRlSWRzLmhhcyhlbGVtZW50SWQpKSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudHNUb1VuaGlkZS5wdXNoKGFuYWx5emVkRWxlbWVudC5lbGVtZW50KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyBVbmhpZGUgZWxlbWVudHMgdGhhdCB3ZXJlIGFuYWx5emVkIGJ1dCBubyBsb25nZXIgbWF0Y2ggdGhlIGZpbHRlciBjcml0ZXJpYVxuICAgICAgICBpZiAoZWxlbWVudHNUb1VuaGlkZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBjb25zdCB1bmhpZGRlbkNvdW50ID0gYXdhaXQgdGhpcy5lbGVtZW50RWZmZWN0cy5yZXN0b3JlRWxlbWVudHMoZWxlbWVudHNUb1VuaGlkZSk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGVsZW1lbnRzVG9IaWRlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIGNvbnN0IGRlbGV0aW9uUmVzdWx0cyA9IHRoaXMuY29udGVudEZpbmdlcnByaW50Lm1hcmtGaW5nZXJwcmludHNBc0RlbGV0ZWQoZWxlbWVudHNUb0hpZGUubWFwKGVsID0+IGVsLmVsZW1lbnQpKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBoaWRpbmdNZXRob2QgPSB0aGlzLmNvbmZpZ01hbmFnZXIuZ2V0SGlkaW5nTWV0aG9kKCk7XG4gICAgICAgIGNvbnN0IG1hcmtlZENvdW50ID0gdGhpcy5lbGVtZW50RWZmZWN0cy5oaWRlRWxlbWVudHMoZWxlbWVudHNUb0hpZGUsIGhpZGluZ01ldGhvZCk7XG4gICAgICAgIC8vIFVzZSB0aGUgdG90YWwgZmxhZ2dlZCBjb3VudCBmcm9tIGJhY2tncm91bmQgaWYgcHJvdmlkZWQsIG90aGVyd2lzZSB1c2UgbWFya2VkQ291bnRcbiAgICAgICAgY29uc3QgZGlzcGxheUNvdW50ID0gdG90YWxGbGFnZ2VkQ291bnQgIT09IHVuZGVmaW5lZCA/IHRvdGFsRmxhZ2dlZENvdW50IDogbWFya2VkQ291bnQ7XG4gICAgICAgIGlmIChkaXNwbGF5Q291bnQgPiAwKSB7XG4gICAgICAgICAgICBjb25zdCB0b2FzdEVuYWJsZWQgPSBhd2FpdCB0aGlzLmlzVG9hc3RFbmFibGVkKCk7XG4gICAgICAgICAgICBpZiAodG9hc3RFbmFibGVkKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25NYW5hZ2VyLmluY3JlbWVudEJsb2NrZWRDb3VudChkaXNwbGF5Q291bnQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy5tZXNzYWdlSGFuZGxlci5zZW5kTWVzc2FnZVRvQmFja2dyb3VuZCh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5HUklEX0NISUxEUkVOX0JMT0NLRUQsXG4gICAgICAgICAgICAgICAgY291bnQ6IGRpc3BsYXlDb3VudCxcbiAgICAgICAgICAgICAgICB1cmw6IHdpbmRvdy5sb2NhdGlvbi5ocmVmXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHRoaXMubWVzc2FnZUhhbmRsZXIuc2VuZE1lc3NhZ2VUb0JhY2tncm91bmQoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuQ09OVEVOVF9CTE9DS0VELFxuICAgICAgICAgICAgICAgIGJsb2NrZWRDb3VudDogZGlzcGxheUNvdW50LFxuICAgICAgICAgICAgICAgIGN1cnJlbnRVcmw6IHdpbmRvdy5sb2NhdGlvbi5ocmVmLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJHcmlkIGNoaWxkcmVuIGhpZGRlblwiLCB7XG4gICAgICAgICAgICBtYXJrZWRDb3VudCxcbiAgICAgICAgfSkpO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoRVZFTlRTLkdSSURfQ0hJTERSRU5fSElEREVOLCB7IG1hcmtlZENvdW50IH0pO1xuICAgIH1cbiAgICBoYW5kbGVTdG9wT2JzZXJ2aW5nKHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmRvbU9ic2VydmVyLnN0b3BPYnNlcnZpbmcoKTtcbiAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJPYnNlcnZlciBzdG9wcGVkXCIpKTtcbiAgICB9XG4gICAgaGFuZGxlVW5oaWRlRWxlbWVudChlbGVtZW50SWQsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICBpZiAodGhpcy5pc0Rpc2FibGVkKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZShmYWxzZSwgXCJFeHRlbnNpb24gaXMgZGlzYWJsZWRcIikpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICghZWxlbWVudElkKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZShmYWxzZSwgXCJNaXNzaW5nIGVsZW1lbnQgSURcIikpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IHRoaXMuZ3JpZE1hbmFnZXIuZmluZENoaWxkQnlJZChlbGVtZW50SWQpO1xuICAgICAgICBsZXQgc3VjY2VzcyA9IGZhbHNlO1xuICAgICAgICBpZiAocmVzdWx0KSB7XG4gICAgICAgICAgICBjb25zdCB1bmhpZGRlbkNvdW50ID0gdGhpcy5lbGVtZW50RWZmZWN0cy51bmhpZGVFbGVtZW50cyhbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICBpZDogZWxlbWVudElkLFxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiByZXN1bHQuY2hpbGQuZWxlbWVudCxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgXSk7XG4gICAgICAgICAgICBzdWNjZXNzID0gdW5oaWRkZW5Db3VudCA+IDA7XG4gICAgICAgICAgICBpZiAoc3VjY2Vzcykge1xuICAgICAgICAgICAgICAgIHJlc3VsdC5jaGlsZC5pc0hpZGRlbiA9IGZhbHNlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgdW5oaWRkZW5Db3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMudW5oaWRlRWxlbWVudHMoW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IGVsZW1lbnRJZCxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgXSk7XG4gICAgICAgICAgICBzdWNjZXNzID0gdW5oaWRkZW5Db3VudCA+IDA7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbWVzc2FnZSA9IHN1Y2Nlc3MgPyBcIkVsZW1lbnQgdW5oaWRkZW5cIiA6IFwiRWxlbWVudCBub3QgZm91bmRcIjtcbiAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2Uoc3VjY2VzcywgbWVzc2FnZSwgeyBlbGVtZW50SWQgfSkpO1xuICAgIH1cbiAgICBoYW5kbGVHZXRIaWRkZW5FbGVtZW50cyhzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgY29uc3QgaGlkZGVuRWxlbWVudHMgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEhpZGRlbkVsZW1lbnRzKCk7XG4gICAgICAgIGlmICghQXJyYXkuaXNBcnJheShoaWRkZW5FbGVtZW50cykpIHtcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKGZhbHNlLCBcIkludmFsaWQgaGlkZGVuIGVsZW1lbnRzIGRhdGFcIikpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKHRydWUsIFwiSGlkZGVuIGVsZW1lbnRzIHJldHJpZXZlZFwiLCB7XG4gICAgICAgICAgICBoaWRkZW5FbGVtZW50czogaGlkZGVuRWxlbWVudHMsXG4gICAgICAgICAgICBjb3VudDogaGlkZGVuRWxlbWVudHMubGVuZ3RoLFxuICAgICAgICB9KSk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVJlc3RvcmVBbGxFbGVtZW50cyhzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3RvcmVkQ291bnQgPSBhd2FpdCB0aGlzLmVsZW1lbnRFZmZlY3RzLnJlc3RvcmVBbGxFbGVtZW50cygpO1xuICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJBbGwgZWxlbWVudHMgcmVzdG9yZWRcIiwge1xuICAgICAgICAgICAgICAgIHJlc3RvcmVkQ291bnQ6IHJlc3RvcmVkQ291bnQsXG4gICAgICAgICAgICB9KSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZShmYWxzZSwgYEVycm9yIHJlc3RvcmluZyBlbGVtZW50czogJHtlcnJvci5tZXNzYWdlfWApKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBoYW5kbGVFcnJvcihlcnJvck1lc3NhZ2UsIGVycm9yVHlwZSwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIC8vIFNob3cgZXJyb3Igbm90aWZpY2F0aW9uIHVzaW5nIHRoZSBub3RpZmljYXRpb24gbWFuYWdlclxuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbk1hbmFnZXIuc2hvd0Vycm9yKGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlKTtcbiAgICAgICAgaWYgKHNlbmRSZXNwb25zZSkge1xuICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJFcnJvciBub3RpZmljYXRpb24gZGlzcGxheWVkXCIpKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBkZXN0cm95KCkge1xuICAgICAgICB0aGlzLmRpc2FibGUoKTtcbiAgICAgICAgdGhpcy5jb25maWdNYW5hZ2VyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5ncmlkTWFuYWdlci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5ub3RpZmljYXRpb25NYW5hZ2VyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5lbGVtZW50RWZmZWN0cy5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50LmNsZWFyKCk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZGVzdHJveSgpO1xuICAgIH1cbn1cbmV4cG9ydCBkZWZhdWx0IEV4dGVuc2lvbkNvbnRyb2xsZXI7XG4iLCJleHBvcnQgY2xhc3MgQ29udGVudEZpbmdlcnByaW50IHtcbiAgICBjb25zdHJ1Y3RvcihvcHRpb25zID0ge30pIHtcbiAgICAgICAgLy8gQ29uZmlndXJhdGlvblxuICAgICAgICB0aGlzLmhhbW1pbmdUaHJlc2hvbGQgPSBvcHRpb25zLmhhbW1pbmdUaHJlc2hvbGQgfHwgMTU7IC8vIE1heCBiaXQgZGlmZmVyZW5jZXMgZm9yIHNpbWlsYXJpdHlcbiAgICAgICAgdGhpcy5zaGluZ2xlU2l6ZSA9IG9wdGlvbnMuc2hpbmdsZVNpemUgfHwgMjsgLy8gV29yZHMgcGVyIHNoaW5nbGVcbiAgICAgICAgdGhpcy5taW5UZXh0TGVuZ3RoID0gb3B0aW9ucy5taW5UZXh0TGVuZ3RoIHx8IDEwOyAvLyBNaW5pbXVtIHRleHQgbGVuZ3RoIHRvIHByb2Nlc3NcbiAgICAgICAgdGhpcy5maW5nZXJwcmludHMgPSBuZXcgU2V0KCk7IC8vIFN0b3JlcyA2NC1iaXQgZmluZ2VycHJpbnRzIGFzIHN0cmluZ1xuICAgICAgICB0aGlzLmRlbGV0ZWRGaW5nZXJwcmludHMgPSBuZXcgU2V0KCk7IC8vIFN0b3JlcyBmaW5nZXJwcmludHMgb2YgY29udGVudCBtYXJrZWQgZm9yIGRlbGV0aW9uXG4gICAgfVxuICAgIC8qKlxuICAgICAqIFN0b3JlIGZpbmdlcnByaW50cyBmb3IgbXVsdGlwbGUgZWxlbWVudHNcbiAgICAgKi9cbiAgICBzdG9yZUZpbmdlcnByaW50cyhlbGVtZW50cykge1xuICAgICAgICBjb25zdCByZXN1bHRzID0ge1xuICAgICAgICAgICAgcHJvY2Vzc2VkOiAwLFxuICAgICAgICAgICAgc3RvcmVkOiAwLFxuICAgICAgICAgICAgZHVwbGljYXRlczogMCxcbiAgICAgICAgICAgIHNraXBwZWQ6IDBcbiAgICAgICAgfTtcbiAgICAgICAgZm9yIChjb25zdCBlbGVtZW50IG9mIGVsZW1lbnRzKSB7XG4gICAgICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgICAgIC8vIFNraXAgaWYgdGV4dCBpcyB0b28gc2hvcnRcbiAgICAgICAgICAgIGlmICh0ZXh0Lmxlbmd0aCA8IHRoaXMubWluVGV4dExlbmd0aCkge1xuICAgICAgICAgICAgICAgIHJlc3VsdHMuc2tpcHBlZCsrO1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZmluZ2VycHJpbnQgPSB0aGlzLmdlbmVyYXRlU2ltaGFzaCh0ZXh0KTtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHNpbWlsYXIgZmluZ2VycHJpbnQgZXhpc3RzXG4gICAgICAgICAgICBjb25zdCBleGlzdHMgPSB0aGlzLmZpbmRTaW1pbGFyRmluZ2VycHJpbnQoZmluZ2VycHJpbnQpO1xuICAgICAgICAgICAgaWYgKCFleGlzdHMpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmZpbmdlcnByaW50cy5hZGQoZmluZ2VycHJpbnQpO1xuICAgICAgICAgICAgICAgIHJlc3VsdHMuc3RvcmVkKys7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICByZXN1bHRzLmR1cGxpY2F0ZXMrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJlc3VsdHMucHJvY2Vzc2VkKys7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHJlc3VsdHM7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIGFuIGVsZW1lbnQncyBmaW5nZXJwcmludCAob3Igc2ltaWxhcikgYWxyZWFkeSBleGlzdHNcbiAgICAgKi9cbiAgICBjaGVja0ZpbmdlcnByaW50RXhpc3RzKGVsZW1lbnQpIHtcbiAgICAgICAgY29uc3QgdGV4dCA9IHRoaXMuZXh0cmFjdFRleHQoZWxlbWVudCk7XG4gICAgICAgIC8vIFNraXAgaWYgdGV4dCBpcyB0b28gc2hvcnRcbiAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgZmluZ2VycHJpbnQgPSB0aGlzLmdlbmVyYXRlU2ltaGFzaCh0ZXh0KTtcbiAgICAgICAgY29uc3Qgc2ltaWxhckZpbmdlcnByaW50ID0gdGhpcy5maW5kU2ltaWxhckZpbmdlcnByaW50KGZpbmdlcnByaW50KTtcbiAgICAgICAgcmV0dXJuICEhc2ltaWxhckZpbmdlcnByaW50O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZW5lcmF0ZSBTaW1oYXNoIGZpbmdlcnByaW50IGZyb20gdGV4dFxuICAgICAqL1xuICAgIGdlbmVyYXRlU2ltaGFzaCh0ZXh0KSB7XG4gICAgICAgIGNvbnN0IG5vcm1hbGl6ZWRUZXh0ID0gdGhpcy5ub3JtYWxpemVUZXh0KHRleHQpO1xuICAgICAgICBjb25zdCBzaGluZ2xlcyA9IHRoaXMuY3JlYXRlU2hpbmdsZXMobm9ybWFsaXplZFRleHQsIHRoaXMuc2hpbmdsZVNpemUpO1xuICAgICAgICAvLyBJbml0aWFsaXplIGJpdCBjb3VudGVycyBmb3IgNjQgcG9zaXRpb25zXG4gICAgICAgIGNvbnN0IGJpdENvdW50cyA9IG5ldyBBcnJheSg2NCkuZmlsbCgwKTtcbiAgICAgICAgLy8gUHJvY2VzcyBlYWNoIHNoaW5nbGVcbiAgICAgICAgZm9yIChjb25zdCBzaGluZ2xlIG9mIHNoaW5nbGVzKSB7XG4gICAgICAgICAgICAvLyBHZXQgNjQtYml0IGhhc2ggZm9yIHRoaXMgc2hpbmdsZVxuICAgICAgICAgICAgY29uc3QgaGFzaCA9IHRoaXMuaGFzaDY0KHNoaW5nbGUpO1xuICAgICAgICAgICAgLy8gVm90ZSBvbiBlYWNoIGJpdCBwb3NpdGlvblxuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NDsgaSsrKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYml0ID0gKGhhc2ggPj4gQmlnSW50KGkpKSAmIDFuO1xuICAgICAgICAgICAgICAgIGJpdENvdW50c1tpXSArPSBiaXQgPT09IDFuID8gMSA6IC0xO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIEJ1aWxkIGZpbmFsIGZpbmdlcnByaW50IGJhc2VkIG9uIHZvdGVzXG4gICAgICAgIGxldCBmaW5nZXJwcmludCA9IDBuO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY0OyBpKyspIHtcbiAgICAgICAgICAgIGlmIChiaXRDb3VudHNbaV0gPiAwKSB7XG4gICAgICAgICAgICAgICAgZmluZ2VycHJpbnQgfD0gKDFuIDw8IEJpZ0ludChpKSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gUmV0dXJuIGFzIGhleCBzdHJpbmcgZm9yIHN0b3JhZ2VcbiAgICAgICAgcmV0dXJuIGZpbmdlcnByaW50LnRvU3RyaW5nKDE2KS5wYWRTdGFydCgxNiwgJzAnKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogTm9ybWFsaXplIHRleHQgZm9yIGNvbnNpc3RlbnQgcHJvY2Vzc2luZ1xuICAgICAqL1xuICAgIG5vcm1hbGl6ZVRleHQodGV4dCkge1xuICAgICAgICByZXR1cm4gdGV4dFxuICAgICAgICAgICAgLnRvTG93ZXJDYXNlKCkgLy8gQ29udmVydCB0byBsb3dlcmNhc2VcbiAgICAgICAgICAgIC5yZXBsYWNlKC9cXHMrL2csICcgJykgLy8gQ29sbGFwc2UgYWxsIHdoaXRlc3BhY2UgdG8gc2luZ2xlIHNwYWNlc1xuICAgICAgICAgICAgLnJlcGxhY2UoL1teXFx3XFxzXS9nLCAnJykgLy8gUmVtb3ZlIHB1bmN0dWF0aW9uLCBrZWVwIGFscGhhbnVtZXJpYyArIHNwYWNlc1xuICAgICAgICAgICAgLnRyaW0oKSAvLyBSZW1vdmUgbGVhZGluZy90cmFpbGluZyBzcGFjZXNcbiAgICAgICAgICAgIC5yZXBsYWNlKC9cXGQrL2csICdOVU0nKTsgLy8gUmVwbGFjZSBudW1iZXJzIHdpdGggdG9rZW5cbiAgICB9XG4gICAgLyoqXG4gICAgICogQ3JlYXRlIHNoaW5nbGVzIChuLWdyYW1zKSBmcm9tIHRleHRcbiAgICAgKi9cbiAgICBjcmVhdGVTaGluZ2xlcyh0ZXh0LCBzaXplKSB7XG4gICAgICAgIGNvbnN0IHdvcmRzID0gdGV4dC5zcGxpdCgnICcpLmZpbHRlcih3b3JkID0+IHdvcmQubGVuZ3RoID4gMCk7XG4gICAgICAgIGlmICh3b3Jkcy5sZW5ndGggPCBzaXplKSB7XG4gICAgICAgICAgICByZXR1cm4gW3RleHRdOyAvLyBSZXR1cm4gd2hvbGUgdGV4dCBpZiB0b28gc2hvcnRcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBzaGluZ2xlcyA9IFtdO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB3b3Jkcy5sZW5ndGggLSBzaXplOyBpKyspIHtcbiAgICAgICAgICAgIHNoaW5nbGVzLnB1c2god29yZHMuc2xpY2UoaSwgaSArIHNpemUpLmpvaW4oJyAnKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHNoaW5nbGVzO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDYWxjdWxhdGUgSGFtbWluZyBkaXN0YW5jZSBiZXR3ZWVuIHR3byBmaW5nZXJwcmludHNcbiAgICAgKi9cbiAgICBoYW1taW5nRGlzdGFuY2UoZnAxLCBmcDIpIHtcbiAgICAgICAgLy8gQ29udmVydCBoZXggc3RyaW5ncyB0byBCaWdJbnRcbiAgICAgICAgY29uc3QgbjEgPSBCaWdJbnQoJzB4JyArIGZwMSk7XG4gICAgICAgIGNvbnN0IG4yID0gQmlnSW50KCcweCcgKyBmcDIpO1xuICAgICAgICAvLyBYT1IgdG8gZmluZCBkaWZmZXJpbmcgYml0c1xuICAgICAgICBsZXQgeG9yID0gbjEgXiBuMjtcbiAgICAgICAgLy8gQ291bnQgc2V0IGJpdHMgKEJyaWFuIEtlcm5pZ2hhbidzIGFsZ29yaXRobSlcbiAgICAgICAgbGV0IGNvdW50ID0gMDtcbiAgICAgICAgd2hpbGUgKHhvciAhPT0gMG4pIHtcbiAgICAgICAgICAgIHhvciAmPSB4b3IgLSAxbjtcbiAgICAgICAgICAgIGNvdW50Kys7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGNvdW50O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBGaW5kIGlmIGEgc2ltaWxhciBmaW5nZXJwcmludCBleGlzdHMgaW4gc3RvcmFnZVxuICAgICAqL1xuICAgIGZpbmRTaW1pbGFyRmluZ2VycHJpbnQoZmluZ2VycHJpbnQpIHtcbiAgICAgICAgZm9yIChjb25zdCBzdG9yZWQgb2YgdGhpcy5maW5nZXJwcmludHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGRpc3RhbmNlID0gdGhpcy5oYW1taW5nRGlzdGFuY2UoZmluZ2VycHJpbnQsIHN0b3JlZCk7XG4gICAgICAgICAgICBpZiAoZGlzdGFuY2UgPD0gdGhpcy5oYW1taW5nVGhyZXNob2xkKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHN0b3JlZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2VuZXJhdGUgNjQtYml0IGhhc2ggZnJvbSBzdHJpbmdcbiAgICAgKi9cbiAgICBoYXNoNjQoc3RyKSB7XG4gICAgICAgIC8vIFVzZSB0d28gZGlmZmVyZW50IDMyLWJpdCBoYXNoZXMgdG8gY3JlYXRlIDY0LWJpdCBoYXNoXG4gICAgICAgIGNvbnN0IGgxID0gdGhpcy5oYXNoMzIoc3RyLCAweDk3NDdiMjhjKTtcbiAgICAgICAgY29uc3QgaDIgPSB0aGlzLmhhc2gzMihzdHIsIDB4N2VkNTU4Y2MpO1xuICAgICAgICAvLyBDb21iaW5lIGludG8gNjQtYml0IHZhbHVlXG4gICAgICAgIHJldHVybiAoQmlnSW50KGgxKSA8PCAzMm4pIHwgQmlnSW50KGgyKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2ltcGxlIDMyLWJpdCBoYXNoIGZ1bmN0aW9uIChtdXJtdXItaW5zcGlyZWQpXG4gICAgICovXG4gICAgaGFzaDMyKHN0ciwgc2VlZCA9IDApIHtcbiAgICAgICAgbGV0IGhhc2ggPSBzZWVkO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ci5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY2hhciA9IHN0ci5jaGFyQ29kZUF0KGkpO1xuICAgICAgICAgICAgaGFzaCA9ICgoaGFzaCA8PCA1KSAtIGhhc2gpICsgY2hhcjtcbiAgICAgICAgICAgIGhhc2ggPSBoYXNoICYgaGFzaDsgLy8gQ29udmVydCB0byAzMi1iaXQgaW50ZWdlclxuICAgICAgICB9XG4gICAgICAgIC8vIEZpbmFsIG1peGluZ1xuICAgICAgICBoYXNoIF49IGhhc2ggPj4+IDE2O1xuICAgICAgICBoYXNoID0gTWF0aC5pbXVsKGhhc2gsIDB4ODVlYmNhNmIpO1xuICAgICAgICBoYXNoIF49IGhhc2ggPj4+IDEzO1xuICAgICAgICBoYXNoID0gTWF0aC5pbXVsKGhhc2gsIDB4YzJiMmFlMzUpO1xuICAgICAgICBoYXNoIF49IGhhc2ggPj4+IDE2O1xuICAgICAgICByZXR1cm4gaGFzaCA+Pj4gMDsgLy8gRW5zdXJlIHVuc2lnbmVkIDMyLWJpdFxuICAgIH1cbiAgICAvKipcbiAgICAgKiBFeHRyYWN0IHRleHQgZnJvbSBlbGVtZW50XG4gICAgICovXG4gICAgZXh0cmFjdFRleHQoZWxlbWVudCkge1xuICAgICAgICByZXR1cm4gKGVsZW1lbnQuaW5uZXJUZXh0IHx8IGVsZW1lbnQudGV4dENvbnRlbnQgfHwgJycpLnRyaW0oKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2xlYXIgYWxsIHN0b3JlZCBmaW5nZXJwcmludHNcbiAgICAgKi9cbiAgICBjbGVhcigpIHtcbiAgICAgICAgdGhpcy5maW5nZXJwcmludHMuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5kZWxldGVkRmluZ2VycHJpbnRzLmNsZWFyKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBzdGF0aXN0aWNzIGFib3V0IHN0b3JlZCBmaW5nZXJwcmludHNcbiAgICAgKi9cbiAgICBnZXRTdGF0cygpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHRvdGFsRmluZ2VycHJpbnRzOiB0aGlzLmZpbmdlcnByaW50cy5zaXplLFxuICAgICAgICAgICAgZGVsZXRlZEZpbmdlcnByaW50czogdGhpcy5kZWxldGVkRmluZ2VycHJpbnRzLnNpemUsXG4gICAgICAgICAgICBoYW1taW5nVGhyZXNob2xkOiB0aGlzLmhhbW1pbmdUaHJlc2hvbGQsXG4gICAgICAgICAgICBzaGluZ2xlU2l6ZTogdGhpcy5zaGluZ2xlU2l6ZSxcbiAgICAgICAgICAgIG1pblRleHRMZW5ndGg6IHRoaXMubWluVGV4dExlbmd0aFxuICAgICAgICB9O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTZXQgSGFtbWluZyBkaXN0YW5jZSB0aHJlc2hvbGRcbiAgICAgKi9cbiAgICBzZXRIYW1taW5nVGhyZXNob2xkKHRocmVzaG9sZCkge1xuICAgICAgICB0aGlzLmhhbW1pbmdUaHJlc2hvbGQgPSB0aHJlc2hvbGQ7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIGNvbnRlbnQgc2hvdWxkIGJlIGF1dG9tYXRpY2FsbHkgZGVsZXRlZCBiYXNlZCBvbiBwcmV2aW91cyBBSSBkZWNpc2lvbnNcbiAgICAgKi9cbiAgICBjaGVja0ZvckF1dG9EZWxldGUoZWxlbWVudCkge1xuICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgLy8gU2tpcCBpZiB0ZXh0IGlzIHRvbyBzaG9ydFxuICAgICAgICBpZiAodGV4dC5sZW5ndGggPCB0aGlzLm1pblRleHRMZW5ndGgpIHtcbiAgICAgICAgICAgIHJldHVybiB7IHNob3VsZERlbGV0ZTogZmFsc2UsIHJlYXNvbjogJ3RleHRfdG9vX3Nob3J0JyB9O1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGZpbmdlcnByaW50ID0gdGhpcy5nZW5lcmF0ZVNpbWhhc2godGV4dCk7XG4gICAgICAgIC8vIENoZWNrIGlmIHNpbWlsYXIgZGVsZXRlZCBmaW5nZXJwcmludCBleGlzdHNcbiAgICAgICAgY29uc3QgZGVsZXRlZE1hdGNoID0gdGhpcy5maW5kU2ltaWxhckRlbGV0ZWRGaW5nZXJwcmludChmaW5nZXJwcmludCk7XG4gICAgICAgIGlmIChkZWxldGVkTWF0Y2gpIHtcbiAgICAgICAgICAgIGNvbnN0IGRpc3RhbmNlID0gdGhpcy5oYW1taW5nRGlzdGFuY2UoZmluZ2VycHJpbnQsIGRlbGV0ZWRNYXRjaCk7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHNob3VsZERlbGV0ZTogdHJ1ZSxcbiAgICAgICAgICAgICAgICByZWFzb246ICdzaW1pbGFyX3RvX2RlbGV0ZWQnLFxuICAgICAgICAgICAgICAgIG1hdGNoZWRGaW5nZXJwcmludDogZGVsZXRlZE1hdGNoLFxuICAgICAgICAgICAgICAgIGRpc3RhbmNlOiBkaXN0YW5jZVxuICAgICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIHJldHVybiB7IHNob3VsZERlbGV0ZTogZmFsc2UsIHJlYXNvbjogJ25vX2RlbGV0ZWRfbWF0Y2gnIH07XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogTWFyayBmaW5nZXJwcmludHMgYXMgZGVsZXRlZCBiYXNlZCBvbiBlbGVtZW50cyB0aGF0IHdlcmUgaGlkZGVuIGJ5IEFJXG4gICAgICovXG4gICAgbWFya0ZpbmdlcnByaW50c0FzRGVsZXRlZChlbGVtZW50cykge1xuICAgICAgICBjb25zdCByZXN1bHRzID0ge1xuICAgICAgICAgICAgcHJvY2Vzc2VkOiAwLFxuICAgICAgICAgICAgc3RvcmVkOiAwLFxuICAgICAgICAgICAgZHVwbGljYXRlczogMCxcbiAgICAgICAgICAgIHNraXBwZWQ6IDBcbiAgICAgICAgfTtcbiAgICAgICAgZm9yIChjb25zdCBlbGVtZW50IG9mIGVsZW1lbnRzKSB7XG4gICAgICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgICAgIC8vIFNraXAgaWYgdGV4dCBpcyB0b28gc2hvcnRcbiAgICAgICAgICAgIGlmICh0ZXh0Lmxlbmd0aCA8IHRoaXMubWluVGV4dExlbmd0aCkge1xuICAgICAgICAgICAgICAgIHJlc3VsdHMuc2tpcHBlZCsrO1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZmluZ2VycHJpbnQgPSB0aGlzLmdlbmVyYXRlU2ltaGFzaCh0ZXh0KTtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIGFscmVhZHkgbWFya2VkIGFzIGRlbGV0ZWRcbiAgICAgICAgICAgIGNvbnN0IGFscmVhZHlEZWxldGVkID0gdGhpcy5maW5kU2ltaWxhckRlbGV0ZWRGaW5nZXJwcmludChmaW5nZXJwcmludCk7XG4gICAgICAgICAgICBpZiAoIWFscmVhZHlEZWxldGVkKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5kZWxldGVkRmluZ2VycHJpbnRzLmFkZChmaW5nZXJwcmludCk7XG4gICAgICAgICAgICAgICAgcmVzdWx0cy5zdG9yZWQrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHJlc3VsdHMuZHVwbGljYXRlcysrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmVzdWx0cy5wcm9jZXNzZWQrKztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcmVzdWx0cztcbiAgICB9XG4gICAgLyoqXG4gICAgICogRmluZCBpZiBhIHNpbWlsYXIgZGVsZXRlZCBmaW5nZXJwcmludCBleGlzdHNcbiAgICAgKi9cbiAgICBmaW5kU2ltaWxhckRlbGV0ZWRGaW5nZXJwcmludChmaW5nZXJwcmludCkge1xuICAgICAgICBmb3IgKGNvbnN0IGRlbGV0ZWRGaW5nZXJwcmludCBvZiB0aGlzLmRlbGV0ZWRGaW5nZXJwcmludHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGRpc3RhbmNlID0gdGhpcy5oYW1taW5nRGlzdGFuY2UoZmluZ2VycHJpbnQsIGRlbGV0ZWRGaW5nZXJwcmludCk7XG4gICAgICAgICAgICBpZiAoZGlzdGFuY2UgPD0gdGhpcy5oYW1taW5nVGhyZXNob2xkKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGRlbGV0ZWRGaW5nZXJwcmludDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG59XG4iLCJpbXBvcnQgeyBIQVJEQ09ERURfVEFHU19UT19JR05PUkUsIFNJTVBMRV9DT05URU5UX1RBR1MsIEdSSURfVkFMSURBVElPTiB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuZXhwb3J0IGNsYXNzIEdyaWREZXRlY3RvciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMudGFnc1RvSWdub3JlID0gW107XG4gICAgICAgIHRoaXMuc2lnbmF0dXJlQ2FjaGUgPSBuZXcgTWFwKCk7XG4gICAgICAgIHRoaXMuYW5jZXN0b3JDYWNoZSA9IG5ldyBNYXAoKTtcbiAgICB9XG4gICAgc2V0VGFnc1RvSWdub3JlKHRhZ3MpIHtcbiAgICAgICAgdGhpcy50YWdzVG9JZ25vcmUgPSB0YWdzIHx8IFtdO1xuICAgIH1cbiAgICBmaW5kQWxsR3JpZENvbnRhaW5lcnMoKSB7XG4gICAgICAgIC8vIENsZWFyIGNhY2hlcyBhdCB0aGUgc3RhcnQgb2YgZWFjaCBydW4gdG8gZW5zdXJlIGRhdGEgaXMgbm90IHN0YWxlXG4gICAgICAgIHRoaXMuc2lnbmF0dXJlQ2FjaGUuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5hbmNlc3RvckNhY2hlLmNsZWFyKCk7XG4gICAgICAgIGNvbnN0IGZvdW5kR3JpZHMgPSBuZXcgU2V0KCk7XG4gICAgICAgIGNvbnN0IGFsbEVsZW1lbnRzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKFwiYm9keSAqXCIpKTtcbiAgICAgICAgLy8gTWVyZ2UgaGFyZGNvZGVkIHRhZ3Mgd2l0aCB1c2VyLWRlZmluZWQgc2VsZWN0b3JzXG4gICAgICAgIGNvbnN0IGFsbFNlbGVjdG9yc1RvSWdub3JlID0gW1xuICAgICAgICAgICAgLi4uQXJyYXkuZnJvbShIQVJEQ09ERURfVEFHU19UT19JR05PUkUpLFxuICAgICAgICAgICAgLi4udGhpcy50YWdzVG9JZ25vcmVcbiAgICAgICAgXTtcbiAgICAgICAgZm9yIChjb25zdCBlbGVtZW50IG9mIGFsbEVsZW1lbnRzKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiBlbGVtZW50IG1hdGNoZXMgYW55IENTUyBzZWxlY3RvciB0byBpZ25vcmVcbiAgICAgICAgICAgIGlmICh0aGlzLm1hdGNoZXNBbnlTZWxlY3RvcihlbGVtZW50LCBhbGxTZWxlY3RvcnNUb0lnbm9yZSkpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGxldCBpc1Byb2Nlc3NlZCA9IGZhbHNlO1xuICAgICAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIGZvdW5kR3JpZHMpIHtcbiAgICAgICAgICAgICAgICBpZiAoZ3JpZC5jb250YWlucyhlbGVtZW50KSkge1xuICAgICAgICAgICAgICAgICAgICBpc1Byb2Nlc3NlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChpc1Byb2Nlc3NlZClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIC8vIEZpbmQsIHZhbGlkYXRlLCBhbmQgYWRkIHRoZSBncmlkXG4gICAgICAgICAgICBjb25zdCBncmlkQ29udGFpbmVyID0gdGhpcy5maW5kR3JpZENvbnRhaW5lcihlbGVtZW50KTtcbiAgICAgICAgICAgIGlmIChncmlkQ29udGFpbmVyICYmXG4gICAgICAgICAgICAgICAgIWZvdW5kR3JpZHMuaGFzKGdyaWRDb250YWluZXIpICYmXG4gICAgICAgICAgICAgICAgdGhpcy5pc0dyaWRWYWxpZChncmlkQ29udGFpbmVyKSkge1xuICAgICAgICAgICAgICAgIC8vIENoZWNrIGlmIGdyaWQgY29udGFpbmVyIG1hdGNoZXMgYW55IENTUyBzZWxlY3RvciB0byBpZ25vcmVcbiAgICAgICAgICAgICAgICBpZiAodGhpcy5tYXRjaGVzQW55U2VsZWN0b3IoZ3JpZENvbnRhaW5lciwgYWxsU2VsZWN0b3JzVG9JZ25vcmUpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBmb3VuZEdyaWRzLmFkZChncmlkQ29udGFpbmVyKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb25zdCBncmlkc0FycmF5ID0gQXJyYXkuZnJvbShmb3VuZEdyaWRzKTtcbiAgICAgICAgcmV0dXJuIGdyaWRzQXJyYXk7XG4gICAgfVxuICAgIGZpbmRHcmlkQ29udGFpbmVyKHN0YXJ0RWxlbWVudCkge1xuICAgICAgICBjb25zdCBjYXJkRWxlbWVudCA9IHRoaXMuZmluZENhcmRBbmNlc3RvcihzdGFydEVsZW1lbnQpO1xuICAgICAgICByZXR1cm4gY2FyZEVsZW1lbnQgJiYgY2FyZEVsZW1lbnQucGFyZW50RWxlbWVudFxuICAgICAgICAgICAgPyBjYXJkRWxlbWVudC5wYXJlbnRFbGVtZW50XG4gICAgICAgICAgICA6IG51bGw7XG4gICAgfVxuICAgIGZpbmRDYXJkQW5jZXN0b3IoYW5jaG9yRWxlbWVudCkge1xuICAgICAgICBpZiAodGhpcy5hbmNlc3RvckNhY2hlLmhhcyhhbmNob3JFbGVtZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuYW5jZXN0b3JDYWNoZS5nZXQoYW5jaG9yRWxlbWVudCk7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IGN1cnJlbnROb2RlID0gYW5jaG9yRWxlbWVudDtcbiAgICAgICAgbGV0IGJlc3RDYW5kaWRhdGUgPSBudWxsO1xuICAgICAgICBsZXQgaGlnaGVzdFNjb3JlID0gMDtcbiAgICAgICAgY29uc3QgbWF4RGVwdGggPSBHUklEX1ZBTElEQVRJT04uTUFYX0NBUkRfREVQVEg7XG4gICAgICAgIGNvbnN0IHZpZXdwb3J0V2lkdGggPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xpZW50V2lkdGg7XG4gICAgICAgIGNvbnN0IE1JTl9TSU1JTEFSX0lURU1TID0gR1JJRF9WQUxJREFUSU9OLk1JTl9TSU1JTEFSX0lURU1TO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG1heERlcHRoICYmIGN1cnJlbnROb2RlICYmIGN1cnJlbnROb2RlLnBhcmVudEVsZW1lbnQ7IGkrKykge1xuICAgICAgICAgICAgY3VycmVudE5vZGUgPSBjdXJyZW50Tm9kZS5wYXJlbnRFbGVtZW50O1xuICAgICAgICAgICAgaWYgKGN1cnJlbnROb2RlLnRhZ05hbWUgPT09IFwiQk9EWVwiIHx8IGN1cnJlbnROb2RlLnRhZ05hbWUgPT09IFwiSFRNTFwiKVxuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY29uc3QgZWxlbWVudFdpZHRoID0gY3VycmVudE5vZGUuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGg7XG4gICAgICAgICAgICBpZiAoZWxlbWVudFdpZHRoIC8gdmlld3BvcnRXaWR0aCA+IEdSSURfVkFMSURBVElPTi5WSUVXUE9SVF9XSURUSF9USFJFU0hPTEQpXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBwYXJlbnQgPSBjdXJyZW50Tm9kZS5wYXJlbnRFbGVtZW50O1xuICAgICAgICAgICAgaWYgKCFwYXJlbnQpXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAvLyAtLS0gU2NvcmluZyBMb2dpYyAtLS1cbiAgICAgICAgICAgIC8vIDEuIENsdXN0ZXIgU2NvcmU6IEhvdyBtYW55IHNpYmxpbmdzIGhhdmUgdGhlIHNhbWUgc3RydWN0dXJlP1xuICAgICAgICAgICAgY29uc3Qgc2libGluZ3MgPSBBcnJheS5mcm9tKHBhcmVudC5jaGlsZHJlbik7XG4gICAgICAgICAgICBjb25zdCBvdXJTaWduYXR1cmUgPSB0aGlzLmdlbmVyYXRlRGVlcFNpZ25hdHVyZShjdXJyZW50Tm9kZSk7XG4gICAgICAgICAgICBjb25zdCBtYXRjaENvdW50ID0gc2libGluZ3MuZmlsdGVyKChzKSA9PiB0aGlzLmdlbmVyYXRlRGVlcFNpZ25hdHVyZShzKSA9PT0gb3VyU2lnbmF0dXJlKS5sZW5ndGg7XG4gICAgICAgICAgICBpZiAobWF0Y2hDb3VudCA8IE1JTl9TSU1JTEFSX0lURU1TKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgQ0xVU1RFUl9TQ09SRV9DQVAgPSBHUklEX1ZBTElEQVRJT04uQ0xVU1RFUl9TQ09SRV9DQVA7XG4gICAgICAgICAgICBjb25zdCBjbHVzdGVyU3RyZW5ndGhTY29yZSA9IE1hdGgubWluKG1hdGNoQ291bnQsIENMVVNURVJfU0NPUkVfQ0FQKSAvIENMVVNURVJfU0NPUkVfQ0FQO1xuICAgICAgICAgICAgLy8gMi4gQ29udGFpbm1lbnQgU2NvcmU6IERvZXMgdGhpcyBlbGVtZW50IGxvb2sgbGlrZSBhIGNvbnRhaW5lcj9cbiAgICAgICAgICAgIGNvbnN0IGNoaWxkcmVuID0gQXJyYXkuZnJvbShjdXJyZW50Tm9kZS5jaGlsZHJlbik7XG4gICAgICAgICAgICBsZXQgY29udGFpbm1lbnRTY29yZSA9IDAuNTsgLy8gRGVmYXVsdCBzY29yZVxuICAgICAgICAgICAgaWYgKGNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICBjb25zdCBzaW1wbGVDaGlsZHJlbkNvdW50ID0gY2hpbGRyZW4uZmlsdGVyKChjKSA9PiBTSU1QTEVfQ09OVEVOVF9UQUdTLmhhcyhjLnRhZ05hbWUpKS5sZW5ndGg7XG4gICAgICAgICAgICAgICAgY29uc3Qgc2ltcGxpY2l0eVJhdGlvID0gc2ltcGxlQ2hpbGRyZW5Db3VudCAvIGNoaWxkcmVuLmxlbmd0aDtcbiAgICAgICAgICAgICAgICBjb250YWlubWVudFNjb3JlID0gMSAtIHNpbXBsaWNpdHlSYXRpbztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIENvbWJpbmUgc2NvcmVzIChjbHVzdGVyIHN0cmVuZ3RoIGlzIG1vcmUgaW1wb3J0YW50KVxuICAgICAgICAgICAgY29uc3QgZmluYWxTY29yZSA9IGNsdXN0ZXJTdHJlbmd0aFNjb3JlICogMC42ICsgY29udGFpbm1lbnRTY29yZSAqIDAuNDtcbiAgICAgICAgICAgIGlmIChmaW5hbFNjb3JlID4gaGlnaGVzdFNjb3JlKSB7XG4gICAgICAgICAgICAgICAgaGlnaGVzdFNjb3JlID0gZmluYWxTY29yZTtcbiAgICAgICAgICAgICAgICBiZXN0Q2FuZGlkYXRlID0gY3VycmVudE5vZGU7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hbmNlc3RvckNhY2hlLnNldChhbmNob3JFbGVtZW50LCBiZXN0Q2FuZGlkYXRlKTtcbiAgICAgICAgcmV0dXJuIGJlc3RDYW5kaWRhdGU7XG4gICAgfVxuICAgIGdlbmVyYXRlRGVlcFNpZ25hdHVyZShlbCkge1xuICAgICAgICBpZiAoIWVsKVxuICAgICAgICAgICAgcmV0dXJuIFwiXCI7XG4gICAgICAgIGlmICh0aGlzLnNpZ25hdHVyZUNhY2hlLmhhcyhlbCkpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLnNpZ25hdHVyZUNhY2hlLmdldChlbCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3Qgc2lnbmF0dXJlUGFydHMgPSBbZWwudGFnTmFtZV07XG4gICAgICAgIGNvbnN0IG1heERlcHRoID0gMztcbiAgICAgICAgZnVuY3Rpb24gdHJhdmVyc2Uobm9kZSwgZGVwdGgsIGNvdW50cykge1xuICAgICAgICAgICAgaWYgKGRlcHRoID4gbWF4RGVwdGgpXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBBcnJheS5mcm9tKG5vZGUuY2hpbGRyZW4pKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qga2V5ID0gYGQke2RlcHRofV8ke2NoaWxkLnRhZ05hbWV9YDtcbiAgICAgICAgICAgICAgICBjb3VudHNba2V5XSA9IChjb3VudHNba2V5XSB8fCAwKSArIDE7XG4gICAgICAgICAgICAgICAgdHJhdmVyc2UoY2hpbGQsIGRlcHRoICsgMSwgY291bnRzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjb3VudHMgPSB7fTtcbiAgICAgICAgdHJhdmVyc2UoZWwsIDEsIGNvdW50cyk7XG4gICAgICAgIGNvbnN0IHNvcnRlZEtleXMgPSBPYmplY3Qua2V5cyhjb3VudHMpLnNvcnQoKTtcbiAgICAgICAgY29uc3Qgc3RydWN0dXJlID0gc29ydGVkS2V5cy5tYXAoKGtleSkgPT4gYCR7a2V5fToke2NvdW50c1trZXldfWApLmpvaW4oXCIsXCIpO1xuICAgICAgICBzaWduYXR1cmVQYXJ0cy5wdXNoKHN0cnVjdHVyZSk7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IHNpZ25hdHVyZVBhcnRzLmpvaW4oXCJ8XCIpO1xuICAgICAgICB0aGlzLnNpZ25hdHVyZUNhY2hlLnNldChlbCwgcmVzdWx0KTtcbiAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG4gICAgaXNHcmlkVmFsaWQoZ3JpZEVsZW1lbnQpIHtcbiAgICAgICAgaWYgKCFncmlkRWxlbWVudCB8fCBncmlkRWxlbWVudC5jaGlsZHJlbi5sZW5ndGggPCBHUklEX1ZBTElEQVRJT04uTUlOX0NISUxEUkVOKVxuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAvLyBNZXJnZSBoYXJkY29kZWQgdGFncyB3aXRoIHVzZXItZGVmaW5lZCBzZWxlY3RvcnNcbiAgICAgICAgY29uc3QgYWxsU2VsZWN0b3JzVG9JZ25vcmUgPSBbXG4gICAgICAgICAgICAuLi5BcnJheS5mcm9tKEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSksXG4gICAgICAgICAgICAuLi50aGlzLnRhZ3NUb0lnbm9yZVxuICAgICAgICBdO1xuICAgICAgICAvLyBDaGVjayBpZiBncmlkIGVsZW1lbnQgbWF0Y2hlcyBhbnkgQ1NTIHNlbGVjdG9yIHRvIGlnbm9yZVxuICAgICAgICBpZiAodGhpcy5tYXRjaGVzQW55U2VsZWN0b3IoZ3JpZEVsZW1lbnQsIGFsbFNlbGVjdG9yc1RvSWdub3JlKSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNoaWxkcmVuV2l0aFRleHQgPSBBcnJheS5mcm9tKGdyaWRFbGVtZW50LmNoaWxkcmVuKS5maWx0ZXIoKGNoaWxkKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBlbGVtZW50ID0gY2hpbGQ7XG4gICAgICAgICAgICByZXR1cm4gZWxlbWVudC5pbm5lclRleHQgJiYgZWxlbWVudC5pbm5lclRleHQudHJpbSgpLmxlbmd0aCA+IEdSSURfVkFMSURBVElPTi5NSU5fVEVYVF9MRU5HVEg7XG4gICAgICAgIH0pO1xuICAgICAgICBjb25zdCBNSU5fVkFMSURfQ0hJTERSRU4gPSBHUklEX1ZBTElEQVRJT04uTUlOX0NISUxEUkVOO1xuICAgICAgICByZXR1cm4gY2hpbGRyZW5XaXRoVGV4dC5sZW5ndGggPj0gTUlOX1ZBTElEX0NISUxEUkVOO1xuICAgIH1cbiAgICBnZXRWYWxpZEdyaWRDaGlsZHJlbihncmlkRWxlbWVudCkge1xuICAgICAgICBpZiAoIWdyaWRFbGVtZW50IHx8ICFkb2N1bWVudC5jb250YWlucyhncmlkRWxlbWVudCkpIHtcbiAgICAgICAgICAgIHJldHVybiBbXTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjaGlsZHJlbiA9IEFycmF5LmZyb20oZ3JpZEVsZW1lbnQuY2hpbGRyZW4pO1xuICAgICAgICAvLyBNZXJnZSBoYXJkY29kZWQgdGFncyB3aXRoIHVzZXItZGVmaW5lZCBzZWxlY3RvcnNcbiAgICAgICAgY29uc3QgYWxsU2VsZWN0b3JzVG9JZ25vcmUgPSBbXG4gICAgICAgICAgICAuLi5BcnJheS5mcm9tKEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSksXG4gICAgICAgICAgICAuLi50aGlzLnRhZ3NUb0lnbm9yZVxuICAgICAgICBdO1xuICAgICAgICBjb25zdCB2YWxpZENoaWxkcmVuID0gW107XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2hpbGRyZW4ubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkID0gY2hpbGRyZW5baV07XG4gICAgICAgICAgICAvLyBDaGVjayBpZiBjaGlsZCBtYXRjaGVzIGFueSBDU1Mgc2VsZWN0b3IgdG8gaWdub3JlXG4gICAgICAgICAgICBpZiAodGhpcy5tYXRjaGVzQW55U2VsZWN0b3IoY2hpbGQsIGFsbFNlbGVjdG9yc1RvSWdub3JlKSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gRmluZCBhbmQgc3RvcmUgdGhlIGxhcmdlc3QgaW1hZ2UgVVJMIGZvciB0aGlzIGNoaWxkXG4gICAgICAgICAgICBjb25zdCBpbWFnZVNyYyA9IHRoaXMuZmluZEltYWdlSW5FbGVtZW50KGNoaWxkKTtcbiAgICAgICAgICAgIGNoaWxkLmltYWdlID0gaW1hZ2VTcmM7XG4gICAgICAgICAgICB2YWxpZENoaWxkcmVuLnB1c2goY2hpbGQpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB2YWxpZENoaWxkcmVuO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBhbiBlbGVtZW50IG1hdGNoZXMgYW55IG9mIHRoZSBwcm92aWRlZCBDU1Mgc2VsZWN0b3JzXG4gICAgICovXG4gICAgbWF0Y2hlc0FueVNlbGVjdG9yKGVsZW1lbnQsIHNlbGVjdG9ycykge1xuICAgICAgICBpZiAoIWVsZW1lbnQgfHwgIXNlbGVjdG9ycyB8fCBzZWxlY3RvcnMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChjb25zdCBzZWxlY3RvciBvZiBzZWxlY3RvcnMpIHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgaWYgKGVsZW1lbnQubWF0Y2hlcyhzZWxlY3RvcikpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgICAgICAvLyBJbnZhbGlkIHNlbGVjdG9yLCBza2lwIGl0XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHaXZlbiBhIHBhcmVudCBET00gZWxlbWVudCwgZmluZHMgdGhlIFVSTCBvZiB0aGUgbGFyZ2VzdCB2aXNpYmxlIGltYWdlIGNvbnRhaW5lZCB3aXRoaW4gaXQuXG4gICAgICpcbiAgICAgKiBAcHJpdmF0ZVxuICAgICAqIEBwYXJhbSB7SFRNTEVsZW1lbnQgfCBudWxsfSBwYXJlbnRFbGVtZW50IFRoZSBET00gZWxlbWVudCB0byBzZWFyY2ggd2l0aGluLlxuICAgICAqIEByZXR1cm5zIHtzdHJpbmcgfCBudWxsfSBUaGUgVVJMIG9mIHRoZSBsYXJnZXN0IHF1YWxpZnlpbmcgaW1hZ2UsIG9yIG51bGwgaWYgbm9uZSBhcmUgZm91bmQuXG4gICAgICovXG4gICAgZmluZEltYWdlSW5FbGVtZW50KHBhcmVudEVsZW1lbnQpIHtcbiAgICAgICAgLy8gMS4gVmFsaWRhdGUgdGhlIGlucHV0IHBhcmFtZXRlclxuICAgICAgICBpZiAoIXBhcmVudEVsZW1lbnQpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIDIuIERlZmluZSB0aGUgbWluaW11bSBzaXplIHRocmVzaG9sZCBiYXNlZCBvbiB0aGUgdmlld3BvcnRcbiAgICAgICAgY29uc3QgbWluV2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aCAqIDAuMTA7XG4gICAgICAgIGNvbnN0IG1pbkhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuMTA7XG4gICAgICAgIC8vIDMuIEluaXRpYWxpemUgYSB2YXJpYWJsZSB3aXRoIGFuIGlubGluZSB0eXBlIHRvIHRyYWNrIHRoZSBsYXJnZXN0IGltYWdlXG4gICAgICAgIGxldCBpbWFnZSA9IHtcbiAgICAgICAgICAgIHVybDogbnVsbCxcbiAgICAgICAgICAgIGFyZWE6IDAsXG4gICAgICAgIH07XG4gICAgICAgIC8vIDQuIEdldCBhbGwgZGVzY2VuZGFudCBlbGVtZW50cyB0byBjaGVjay5cbiAgICAgICAgY29uc3QgYWxsRWxlbWVudHMgPSBBcnJheS5mcm9tKHBhcmVudEVsZW1lbnQucXVlcnlTZWxlY3RvckFsbCgnKicpKTtcbiAgICAgICAgY29uc3QgZWxlbWVudHNUb0NoZWNrID0gW3BhcmVudEVsZW1lbnQsIC4uLmFsbEVsZW1lbnRzXTtcbiAgICAgICAgLy8gNS4gSXRlcmF0ZSBvdmVyIGFsbCBlbGVtZW50cyB0byBmaW5kIGltYWdlc1xuICAgICAgICBlbGVtZW50c1RvQ2hlY2suZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgICAgICAgaWYgKCEoZWxlbWVudCBpbnN0YW5jZW9mIEhUTUxFbGVtZW50KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjsgLy8gU2tpcCBub24tSFRNTCBlbGVtZW50c1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgbGV0IGltYWdlVXJsID0gbnVsbDtcbiAgICAgICAgICAgIC8vIENhc2UgQTogVGhlIGVsZW1lbnQgaXMgYW4gPGltZz4gdGFnXG4gICAgICAgICAgICBpZiAoZWxlbWVudC50YWdOYW1lID09PSAnSU1HJykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGltZ0VsZW1lbnQgPSBlbGVtZW50O1xuICAgICAgICAgICAgICAgIGlmIChpbWdFbGVtZW50LnNyYykge1xuICAgICAgICAgICAgICAgICAgICBpbWFnZVVybCA9IGltZ0VsZW1lbnQuc3JjO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIENhc2UgQjogVGhlIGVsZW1lbnQgaGFzIGEgQ1NTIGJhY2tncm91bmQtaW1hZ2VcbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIGNvbnN0IHN0eWxlID0gd2luZG93LmdldENvbXB1dGVkU3R5bGUoZWxlbWVudCk7XG4gICAgICAgICAgICAgICAgY29uc3QgYmdJbWFnZSA9IHN0eWxlLmJhY2tncm91bmRJbWFnZTtcbiAgICAgICAgICAgICAgICBpZiAoYmdJbWFnZSAmJiBiZ0ltYWdlICE9PSAnbm9uZScgJiYgYmdJbWFnZS5pbmNsdWRlcygndXJsJykpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdXJsTWF0Y2ggPSBiZ0ltYWdlLm1hdGNoKC91cmxcXChbJ1wiXT8oW14nXCJdKylbJ1wiXT9cXCkvKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHVybE1hdGNoICYmIHVybE1hdGNoWzFdKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpbWFnZVVybCA9IHVybE1hdGNoWzFdO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gSWYgYW4gaW1hZ2UgVVJMIHdhcyBmb3VuZCwgY2hlY2sgaXRzIHZhbGlkaXR5XG4gICAgICAgICAgICBpZiAoaW1hZ2VVcmwpIHtcbiAgICAgICAgICAgICAgICBjb25zdCByZWN0ID0gZWxlbWVudC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgICAgICAgICAvLyBDaGVjayBmb3IgdmlzaWJpbGl0eSBhbmQgbWluaW11bSBzaXplXG4gICAgICAgICAgICAgICAgaWYgKGVsZW1lbnQub2Zmc2V0UGFyZW50ICE9PSBudWxsICYmIHJlY3Qud2lkdGggPj0gbWluV2lkdGggJiYgcmVjdC5oZWlnaHQgPj0gbWluSGVpZ2h0KSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGFyZWEgPSByZWN0LndpZHRoICogcmVjdC5oZWlnaHQ7XG4gICAgICAgICAgICAgICAgICAgIC8vIElmIHRoaXMgaW1hZ2UgaXMgbGFyZ2VyIHRoYW4gdGhlIGN1cnJlbnQgbGFyZ2VzdCwgdXBkYXRlIHRoZSByZWNvcmRcbiAgICAgICAgICAgICAgICAgICAgaWYgKGFyZWEgPiBpbWFnZS5hcmVhKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpbWFnZSA9IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB1cmw6IGltYWdlVXJsLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGFyZWE6IGFyZWEsXG4gICAgICAgICAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgLy8gNi4gUmV0dXJuIHRoZSBVUkwgb2YgdGhlIGxhcmdlc3QgaW1hZ2UgZm91bmRcbiAgICAgICAgcmV0dXJuIGltYWdlLnVybDtcbiAgICB9XG59XG4iLCJpbXBvcnQgeyBHcmlkRGV0ZWN0b3IgfSBmcm9tICcuL0dyaWREZXRlY3Rvcic7XG5leHBvcnQgY2xhc3MgR3JpZE1hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmdyaWRzID0gW107XG4gICAgICAgIHRoaXMuZ3JpZEluZGV4ID0gMDtcbiAgICAgICAgdGhpcy5ncmlkRGV0ZWN0b3IgPSBuZXcgR3JpZERldGVjdG9yKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEZpbmRzIHRoZSBiZXN0IENTUyBzZWxlY3RvciBmb3IgYSBnaXZlbiBET00gZWxlbWVudCwgcHJpb3JpdGl6aW5nIGRhdGEtKiBhbmQgYXJpYS0qIGF0dHJpYnV0ZXMuXG4gICAgICogQHBhcmFtIHtFbGVtZW50fSBlbGVtZW50IFRoZSBET00gZWxlbWVudCBmb3Igd2hpY2ggdG8gZmluZCBhIHNlbGVjdG9yLlxuICAgICAqIEByZXR1cm5zIHtzdHJpbmd9IFRoZSBiZXN0IENTUyBzZWxlY3RvciBmb3IgdGhlIGVsZW1lbnQuXG4gICAgICovXG4gICAgZ2V0QmVzdEFjY2Vzc2liaWxpdHlTZWxlY3RvcihlbGVtZW50KSB7XG4gICAgICAgIGlmICghKGVsZW1lbnQgaW5zdGFuY2VvZiBFbGVtZW50KSkge1xuICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKCdJbnZhbGlkIGlucHV0OiBUaGUgcHJvdmlkZWQgaW5wdXQgaXMgbm90IGEgRE9NIGVsZW1lbnQuJyk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgQUNDRVNTSUJJTElUWV9BVFRSUyA9IFtcbiAgICAgICAgICAgICdkYXRhLScsXG4gICAgICAgICAgICAnYXJpYS0nLFxuICAgICAgICAgICAgJ3JvbGUnLFxuICAgICAgICAgICAgJ2FsdCcsXG4gICAgICAgICAgICAndGl0bGUnLFxuICAgICAgICAgICAgJ2ZvcidcbiAgICAgICAgXTtcbiAgICAgICAgLyoqXG4gICAgICAgICAqIENoZWNrcyBpZiBhIGdpdmVuIHNlbGVjdG9yIHVuaXF1ZWx5IGlkZW50aWZpZXMgYW4gZWxlbWVudCBpbiB0aGUgZG9jdW1lbnQuXG4gICAgICAgICAqIEBwYXJhbSB7c3RyaW5nfSBzZWxlY3RvciBUaGUgQ1NTIHNlbGVjdG9yIHRvIHRlc3QuXG4gICAgICAgICAqIEByZXR1cm5zIHtib29sZWFufSBUcnVlIGlmIHRoZSBzZWxlY3RvciBpcyB1bmlxdWUsIG90aGVyd2lzZSBmYWxzZS5cbiAgICAgICAgICovXG4gICAgICAgIGNvbnN0IGlzVW5pcXVlID0gKHNlbGVjdG9yKSA9PiB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIHJldHVybiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKHNlbGVjdG9yKS5sZW5ndGggPT09IDE7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgICAgLyoqXG4gICAgICAgICAqIEVzY2FwZXMgc3BlY2lhbCBjaGFyYWN0ZXJzIGluIGEgc3RyaW5nIGZvciB1c2UgaW4gYSBDU1Mgc2VsZWN0b3IgdmFsdWUuXG4gICAgICAgICAqIEBwYXJhbSB7c3RyaW5nfSB2YWx1ZSBUaGUgc3RyaW5nIHRvIGVzY2FwZS5cbiAgICAgICAgICogQHJldHVybnMge3N0cmluZ30gVGhlIGVzY2FwZWQgc3RyaW5nLlxuICAgICAgICAgKi9cbiAgICAgICAgY29uc3QgZXNjYXBlQ3NzVmFsdWUgPSAodmFsdWUpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBDU1MuZXNjYXBlKHZhbHVlKTtcbiAgICAgICAgfTtcbiAgICAgICAgLy8gMS4gUHJlZmVyIGEgdW5pcXVlIElEXG4gICAgICAgIGlmIChlbGVtZW50LmlkKSB7XG4gICAgICAgICAgICBjb25zdCBpZFNlbGVjdG9yID0gYCMke2VzY2FwZUNzc1ZhbHVlKGVsZW1lbnQuaWQpfWA7XG4gICAgICAgICAgICBpZiAoaXNVbmlxdWUoaWRTZWxlY3RvcikpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gaWRTZWxlY3RvcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjb25zdCB0YWdOYW1lID0gZWxlbWVudC50YWdOYW1lLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgIGNvbnN0IGF0dHJpYnV0ZXMgPSBBcnJheS5mcm9tKGVsZW1lbnQuYXR0cmlidXRlcyk7XG4gICAgICAgIGNvbnN0IHByZWZlcnJlZEF0dHJpYnV0ZXMgPSBhdHRyaWJ1dGVzLmZpbHRlcihhdHRyID0+IHtcbiAgICAgICAgICAgIHJldHVybiBBQ0NFU1NJQklMSVRZX0FUVFJTLnNvbWUocHJlZml4ID0+IGF0dHIubmFtZS5zdGFydHNXaXRoKHByZWZpeCkpO1xuICAgICAgICB9KTtcbiAgICAgICAgLy8gMi4gVHJ5IGEgc2luZ2xlIHByZWZlcnJlZCBhdHRyaWJ1dGVcbiAgICAgICAgZm9yIChjb25zdCBhdHRyIG9mIHByZWZlcnJlZEF0dHJpYnV0ZXMpIHtcbiAgICAgICAgICAgIGNvbnN0IGF0dHJTZWxlY3RvciA9IGBbJHthdHRyLm5hbWV9PVwiJHtlc2NhcGVDc3NWYWx1ZShhdHRyLnZhbHVlKX1cIl1gO1xuICAgICAgICAgICAgaWYgKGlzVW5pcXVlKGAke3RhZ05hbWV9JHthdHRyU2VsZWN0b3J9YCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gYCR7dGFnTmFtZX0ke2F0dHJTZWxlY3Rvcn1gO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIDMuIFRyeSBhIGNvbWJpbmF0aW9uIG9mIHByZWZlcnJlZCBhdHRyaWJ1dGVzXG4gICAgICAgIGlmIChwcmVmZXJyZWRBdHRyaWJ1dGVzLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgICAgIGNvbnN0IGNvbWJpbmVkQXR0cnMgPSBwcmVmZXJyZWRBdHRyaWJ1dGVzLm1hcChhdHRyID0+IGBbJHthdHRyLm5hbWV9PVwiJHtlc2NhcGVDc3NWYWx1ZShhdHRyLnZhbHVlKX1cIl1gKS5qb2luKCcnKTtcbiAgICAgICAgICAgIGNvbnN0IGNvbWJpbmVkU2VsZWN0b3IgPSB0YWdOYW1lICsgY29tYmluZWRBdHRycztcbiAgICAgICAgICAgIGlmIChpc1VuaXF1ZShjb21iaW5lZFNlbGVjdG9yKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBjb21iaW5lZFNlbGVjdG9yO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIDQuIFRyYXZlcnNlIHVwIHRoZSBET00gdHJlZVxuICAgICAgICBsZXQgc2VsZWN0b3IgPSAnJztcbiAgICAgICAgbGV0IGN1cnJlbnRFbGVtZW50ID0gZWxlbWVudDtcbiAgICAgICAgd2hpbGUgKGN1cnJlbnRFbGVtZW50ICYmIGN1cnJlbnRFbGVtZW50Lm5vZGVUeXBlID09PSBOb2RlLkVMRU1FTlRfTk9ERSkge1xuICAgICAgICAgICAgbGV0IGVsZW1lbnRTZWxlY3RvciA9IGN1cnJlbnRFbGVtZW50LnRhZ05hbWUudG9Mb3dlckNhc2UoKTtcbiAgICAgICAgICAgIGNvbnN0IGN1cnJlbnRQcmVmZXJyZWRBdHRyaWJ1dGVzID0gQXJyYXkuZnJvbShjdXJyZW50RWxlbWVudC5hdHRyaWJ1dGVzKS5maWx0ZXIoYXR0ciA9PiB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIEFDQ0VTU0lCSUxJVFlfQVRUUlMuc29tZShwcmVmaXggPT4gYXR0ci5uYW1lLnN0YXJ0c1dpdGgocHJlZml4KSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChjdXJyZW50RWxlbWVudC5pZCkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnRTZWxlY3RvciA9IGAjJHtlc2NhcGVDc3NWYWx1ZShjdXJyZW50RWxlbWVudC5pZCl9YDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2UgaWYgKGN1cnJlbnRQcmVmZXJyZWRBdHRyaWJ1dGVzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50U2VsZWN0b3IgKz0gY3VycmVudFByZWZlcnJlZEF0dHJpYnV0ZXMubWFwKGF0dHIgPT4gYFske2F0dHIubmFtZX09XCIke2VzY2FwZUNzc1ZhbHVlKGF0dHIudmFsdWUpfVwiXWApLmpvaW4oJycpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgbGV0IHNpYmxpbmcgPSBjdXJyZW50RWxlbWVudDtcbiAgICAgICAgICAgICAgICBsZXQgbnRoID0gMTtcbiAgICAgICAgICAgICAgICB3aGlsZSAoKHNpYmxpbmcgPSBzaWJsaW5nLnByZXZpb3VzRWxlbWVudFNpYmxpbmcpKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChzaWJsaW5nLnRhZ05hbWUgPT09IGN1cnJlbnRFbGVtZW50LnRhZ05hbWUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIG50aCsrO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGlmIChudGggPiAxKSB7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnRTZWxlY3RvciArPSBgOm50aC1vZi10eXBlKCR7bnRofSlgO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHNlbGVjdG9yID0gc2VsZWN0b3IgPyBgJHtlbGVtZW50U2VsZWN0b3J9ID4gJHtzZWxlY3Rvcn1gIDogZWxlbWVudFNlbGVjdG9yO1xuICAgICAgICAgICAgaWYgKGlzVW5pcXVlKHNlbGVjdG9yKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBzZWxlY3RvcjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGN1cnJlbnRFbGVtZW50ID0gY3VycmVudEVsZW1lbnQucGFyZW50RWxlbWVudDtcbiAgICAgICAgfVxuICAgICAgICAvLyA1LiBGYWxsYmFjayB0byBhIGJhc2ljIHRhZyBhbmQgbnRoLW9mLXR5cGUgc2VsZWN0b3JcbiAgICAgICAgbGV0IGZhbGxiYWNrU2VsZWN0b3IgPSB0YWdOYW1lO1xuICAgICAgICBsZXQgc2libGluZyA9IGVsZW1lbnQ7XG4gICAgICAgIGxldCBudGggPSAxO1xuICAgICAgICB3aGlsZSAoKHNpYmxpbmcgPSBzaWJsaW5nLnByZXZpb3VzRWxlbWVudFNpYmxpbmcpKSB7XG4gICAgICAgICAgICBpZiAoc2libGluZy50YWdOYW1lID09PSBlbGVtZW50LnRhZ05hbWUpIHtcbiAgICAgICAgICAgICAgICBudGgrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAobnRoID4gMSkge1xuICAgICAgICAgICAgZmFsbGJhY2tTZWxlY3RvciArPSBgOm50aC1vZi10eXBlKCR7bnRofSlgO1xuICAgICAgICB9XG4gICAgICAgIGlmIChpc1VuaXF1ZShmYWxsYmFja1NlbGVjdG9yKSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbGxiYWNrU2VsZWN0b3I7XG4gICAgICAgIH1cbiAgICAgICAgLy8gUmV0dXJuIHRoZSBtb3N0IHNwZWNpZmljIHNlbGVjdG9yIGZvdW5kLCBldmVuIGlmIG5vdCB1bmlxdWVcbiAgICAgICAgcmV0dXJuIHNlbGVjdG9yO1xuICAgIH1cbiAgICBzZXRUYWdzVG9JZ25vcmUodGFncykge1xuICAgICAgICB0aGlzLmdyaWREZXRlY3Rvci5zZXRUYWdzVG9JZ25vcmUodGFncyk7XG4gICAgfVxuICAgIGZpbmRBbGxHcmlkQ29udGFpbmVycygpIHtcbiAgICAgICAgY29uc3Qgc3RhcnRUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICAgIGNvbnN0IGdyaWRFbGVtZW50cyA9IHRoaXMuZ3JpZERldGVjdG9yLmZpbmRBbGxHcmlkQ29udGFpbmVycygpO1xuICAgICAgICBjb25zdCBlbmRUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICAgIGNvbnN0IG5ld0dyaWRzID0gW107XG4gICAgICAgIGZvciAoY29uc3QgZ3JpZEVsZW1lbnQgb2YgZ3JpZEVsZW1lbnRzKSB7XG4gICAgICAgICAgICBsZXQgZXhpc3RpbmdHcmlkID0gdGhpcy5nZXRHcmlkQnlFbGVtZW50KGdyaWRFbGVtZW50KTtcbiAgICAgICAgICAgIGlmIChleGlzdGluZ0dyaWQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZUdyaWRDaGlsZHJlbihleGlzdGluZ0dyaWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc3QgbmV3R3JpZCA9IHRoaXMuYWRkR3JpZChncmlkRWxlbWVudCk7XG4gICAgICAgICAgICAgICAgaWYgKG5ld0dyaWQpIHtcbiAgICAgICAgICAgICAgICAgICAgbmV3R3JpZHMucHVzaChuZXdHcmlkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG5ld0dyaWRzO1xuICAgIH1cbiAgICBhZGRHcmlkKGdyaWRFbGVtZW50KSB7XG4gICAgICAgIGlmICghZ3JpZEVsZW1lbnQgfHwgIWdyaWRFbGVtZW50Lm5vZGVUeXBlKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBleGlzdGluZ0dyaWQgPSB0aGlzLmdyaWRzLmZpbmQoZyA9PiBnLmVsZW1lbnQgPT09IGdyaWRFbGVtZW50KTtcbiAgICAgICAgaWYgKGV4aXN0aW5nR3JpZCkge1xuICAgICAgICAgICAgcmV0dXJuIGV4aXN0aW5nR3JpZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBncmlkSWQgPSBgZyR7Kyt0aGlzLmdyaWRJbmRleH1gO1xuICAgICAgICBjb25zdCBncmlkT2JqZWN0ID0ge1xuICAgICAgICAgICAgaWQ6IGdyaWRJZCxcbiAgICAgICAgICAgIGVsZW1lbnQ6IGdyaWRFbGVtZW50LFxuICAgICAgICAgICAgY2hpbGRyZW46IFtdXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMudXBkYXRlR3JpZENoaWxkcmVuKGdyaWRPYmplY3QpO1xuICAgICAgICB0aGlzLmdyaWRzLnB1c2goZ3JpZE9iamVjdCk7XG4gICAgICAgIHJldHVybiBncmlkT2JqZWN0O1xuICAgIH1cbiAgICB1cGRhdGVHcmlkQ2hpbGRyZW4oZ3JpZE9iamVjdCkge1xuICAgICAgICBpZiAoIWdyaWRPYmplY3QgfHwgIWdyaWRPYmplY3QuZWxlbWVudCB8fCAhZG9jdW1lbnQuY29udGFpbnMoZ3JpZE9iamVjdC5lbGVtZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHZhbGlkQ2hpbGRyZW4gPSB0aGlzLmdyaWREZXRlY3Rvci5nZXRWYWxpZEdyaWRDaGlsZHJlbihncmlkT2JqZWN0LmVsZW1lbnQpO1xuICAgICAgICBpZiAoIWdyaWRPYmplY3QuY2hpbGRyZW4pIHtcbiAgICAgICAgICAgIGdyaWRPYmplY3QuY2hpbGRyZW4gPSBbXTtcbiAgICAgICAgfVxuICAgICAgICAvLyBGaW5kIHRoZSBoaWdoZXN0IGluZGV4IGFtb25nIGV4aXN0aW5nIGNoaWxkcmVuXG4gICAgICAgIGxldCBtYXhJbmRleCA9IC0xO1xuICAgICAgICBncmlkT2JqZWN0LmNoaWxkcmVuLmZvckVhY2goY2hpbGQgPT4ge1xuICAgICAgICAgICAgY29uc3QgaW5kZXhNYXRjaCA9IGNoaWxkLmlkLm1hdGNoKC9jKFxcZCspJC8pO1xuICAgICAgICAgICAgaWYgKGluZGV4TWF0Y2gpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBpbmRleCA9IHBhcnNlSW50KGluZGV4TWF0Y2hbMV0pO1xuICAgICAgICAgICAgICAgIGlmIChpbmRleCA+IG1heEluZGV4KVxuICAgICAgICAgICAgICAgICAgICBtYXhJbmRleCA9IGluZGV4O1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgbGV0IG5leHRJbmRleCA9IG1heEluZGV4ICsgMTtcbiAgICAgICAgdmFsaWRDaGlsZHJlbi5mb3JFYWNoKGNoaWxkID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGlzQWxyZWFkeVRyYWNrZWQgPSBncmlkT2JqZWN0LmNoaWxkcmVuLnNvbWUoYyA9PiBjLmVsZW1lbnQgPT09IGNoaWxkKTtcbiAgICAgICAgICAgIGlmICghaXNBbHJlYWR5VHJhY2tlZCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkSWQgPSBgJHtncmlkT2JqZWN0LmlkfWMke25leHRJbmRleCsrfWA7XG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGRPYmplY3QgPSB7XG4gICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZElkLFxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiBjaGlsZCxcbiAgICAgICAgICAgICAgICAgICAgdGV4dDogY2hpbGQuaW5uZXJUZXh0LFxuICAgICAgICAgICAgICAgICAgICBpbWFnZTogY2hpbGQuaW1hZ2UgfHwgbnVsbFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgZ3JpZE9iamVjdC5jaGlsZHJlbi5wdXNoKGNoaWxkT2JqZWN0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cbiAgICBnZXRHcmlkQnlFbGVtZW50KGVsZW1lbnQpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZ3JpZHMuZmluZChnID0+IGcuZWxlbWVudCA9PT0gZWxlbWVudCk7XG4gICAgfVxuICAgIGdldEdyaWRCeUlkKGlkKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmdyaWRzLmZpbmQoZyA9PiBnLmlkID09PSBpZCk7XG4gICAgfVxuICAgIGdldEFsbEdyaWRzKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5ncmlkcztcbiAgICB9XG4gICAgZ2V0R3JpZEpTT04oKSB7XG4gICAgICAgIGNvbnN0IGdyaWRTdHJ1Y3R1cmUgPSB7XG4gICAgICAgICAgICB0aW1lc3RhbXA6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgICAgICAgIHRvdGFsR3JpZHM6IHRoaXMuZ3JpZHMubGVuZ3RoLFxuICAgICAgICAgICAgZ3JpZHM6IFtdXG4gICAgICAgIH07XG4gICAgICAgIGZvciAoY29uc3QgZ3JpZCBvZiB0aGlzLmdyaWRzKSB7XG4gICAgICAgICAgICBjb25zdCBncmlkRGF0YSA9IHtcbiAgICAgICAgICAgICAgICBpZDogZ3JpZC5pZCxcbiAgICAgICAgICAgICAgICB0b3RhbENoaWxkcmVuOiBncmlkLmNoaWxkcmVuLmxlbmd0aCxcbiAgICAgICAgICAgICAgICBncmlkVGFnOiB0aGlzLmdldEJlc3RBY2Nlc3NpYmlsaXR5U2VsZWN0b3IoZ3JpZC5lbGVtZW50KSxcbiAgICAgICAgICAgICAgICBjaGlsZHJlbjogZ3JpZC5jaGlsZHJlbi5tYXAoY2hpbGQgPT4gKHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZC50ZXh0LFxuICAgICAgICAgICAgICAgICAgICBpbWFnZTogY2hpbGQuaW1hZ2VcbiAgICAgICAgICAgICAgICB9KSlcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBncmlkU3RydWN0dXJlLmdyaWRzLnB1c2goZ3JpZERhdGEpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBncmlkU3RydWN0dXJlO1xuICAgIH1cbiAgICBnZXRFbGVtZW50c1RvQmx1cigpIHtcbiAgICAgICAgY29uc3QgZWxlbWVudHMgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIHRoaXMuZ3JpZHMpIHtcbiAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgZ3JpZC5jaGlsZHJlbikge1xuICAgICAgICAgICAgICAgIGlmICghY2hpbGQuaXNIaWRkZW4gJiYgY2hpbGQuZWxlbWVudCAmJiBkb2N1bWVudC5jb250YWlucyhjaGlsZC5lbGVtZW50KSkge1xuICAgICAgICAgICAgICAgICAgICBlbGVtZW50cy5wdXNoKHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnRcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBlbGVtZW50cztcbiAgICB9XG4gICAgZ2V0RWxlbWVudHNUb0hpZGUoZ3JpZEluc3RydWN0aW9ucykge1xuICAgICAgICBjb25zdCBlbGVtZW50cyA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IGluc3RydWN0aW9uT2JqIG9mIGdyaWRJbnN0cnVjdGlvbnMpIHtcbiAgICAgICAgICAgIGZvciAoY29uc3QgW2dyaWRJZCwgY2hpbGRJZHNUb0hpZGVdIG9mIE9iamVjdC5lbnRyaWVzKGluc3RydWN0aW9uT2JqKSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGdyaWQgPSB0aGlzLmdldEdyaWRCeUlkKGdyaWRJZCk7XG4gICAgICAgICAgICAgICAgaWYgKCFncmlkKVxuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkSWQgb2YgY2hpbGRJZHNUb0hpZGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY2hpbGQgPSBncmlkLmNoaWxkcmVuLmZpbmQoYyA9PiBjLmlkID09PSBjaGlsZElkKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGNoaWxkICYmIGNoaWxkLmVsZW1lbnQgJiYgZG9jdW1lbnQuY29udGFpbnMoY2hpbGQuZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnRzLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiBjaGlsZC5lbGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNoaWxkLmlzSGlkZGVuID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZWxlbWVudHM7XG4gICAgfVxuICAgIGdldEhpZGRlbkVsZW1lbnRzKCkge1xuICAgICAgICBjb25zdCBoaWRkZW5FbGVtZW50cyA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgdGhpcy5ncmlkcykge1xuICAgICAgICAgICAgY29uc3QgaGlkZGVuQ2hpbGRyZW4gPSBncmlkLmNoaWxkcmVuLmZpbHRlcihjaGlsZCA9PiBjaGlsZC5pc0hpZGRlbik7XG4gICAgICAgICAgICBoaWRkZW5FbGVtZW50cy5wdXNoKC4uLmhpZGRlbkNoaWxkcmVuLm1hcChjaGlsZCA9PiAoe1xuICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZC50ZXh0XG4gICAgICAgICAgICB9KSkpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBoaWRkZW5FbGVtZW50cztcbiAgICB9XG4gICAgZmluZENoaWxkQnlJZChlbGVtZW50SWQpIHtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIHRoaXMuZ3JpZHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkID0gZ3JpZC5jaGlsZHJlbi5maW5kKGMgPT4gYy5pZCA9PT0gZWxlbWVudElkKTtcbiAgICAgICAgICAgIGlmIChjaGlsZCkge1xuICAgICAgICAgICAgICAgIHJldHVybiB7IGdyaWQsIGNoaWxkIH07XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIHJlc2V0KCkge1xuICAgICAgICB0aGlzLmdyaWRzID0gW107XG4gICAgICAgIHRoaXMuZ3JpZEluZGV4ID0gMDtcbiAgICB9XG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5yZXNldCgpO1xuICAgIH1cbn1cbiIsImltcG9ydCB7IE1FU1NBR0VfVFlQRVMsIEVWRU5UUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuLyoqXG4gKiBIYW5kbGVzIENocm9tZSBleHRlbnNpb24gbWVzc2FnaW5nXG4gKi9cbmV4cG9ydCBjbGFzcyBNZXNzYWdlSGFuZGxlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5tZXNzYWdlTGlzdGVuZXJTZXR1cCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gZXZlbnRCdXM7XG4gICAgICAgIC8vIEJpbmQgbWV0aG9kc1xuICAgICAgICB0aGlzLmhhbmRsZU1lc3NhZ2UgPSB0aGlzLmhhbmRsZU1lc3NhZ2UuYmluZCh0aGlzKTtcbiAgICB9XG4gICAgc2V0dXBNZXNzYWdlTGlzdGVuZXIoKSB7XG4gICAgICAgIGlmICh0aGlzLm1lc3NhZ2VMaXN0ZW5lclNldHVwKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY2hyb21lLnJ1bnRpbWUub25NZXNzYWdlLmFkZExpc3RlbmVyKHRoaXMuaGFuZGxlTWVzc2FnZSk7XG4gICAgICAgIHRoaXMubWVzc2FnZUxpc3RlbmVyU2V0dXAgPSB0cnVlO1xuICAgIH1cbiAgICBoYW5kbGVNZXNzYWdlKG1lc3NhZ2UsIHNlbmRlciwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHN3aXRjaCAobWVzc2FnZS50eXBlKSB7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuRElTQUJMRTpcbiAgICAgICAgICAgICAgICB0aGlzLmhhbmRsZURpc2FibGUobWVzc2FnZSwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5FTkFCTEU6XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVFbmFibGUobWVzc2FnZSwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5FUlJPUjpcbiAgICAgICAgICAgICAgICB0aGlzLmhhbmRsZUVycm9yKG1lc3NhZ2UsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuSElERV9HUklEX0NISUxEUkVOOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlSGlkZUdyaWRDaGlsZHJlbihtZXNzYWdlLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLlNUT1BfT0JTRVJWSU5HOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlU3RvcE9ic2VydmluZyhzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLlVOSElERV9FTEVNRU5UOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlVW5oaWRlRWxlbWVudChtZXNzYWdlLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLlJFU1RPUkVfQUxMX0VMRU1FTlRTOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlUmVzdG9yZUFsbEVsZW1lbnRzKHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuR0VUX0hJRERFTl9FTEVNRU5UUzpcbiAgICAgICAgICAgICAgICB0aGlzLmhhbmRsZUdldEhpZGRlbkVsZW1lbnRzKHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuVVJMX0NIQU5HRUQ6XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVVcmxDaGFuZ2VkKG1lc3NhZ2UsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLmNyZWF0ZVJlc3BvbnNlKGZhbHNlLCBgVW5rbm93biBtZXNzYWdlIHR5cGU6ICR7bWVzc2FnZS50eXBlfWApKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBLZWVwIGNoYW5uZWwgb3BlbiBmb3IgYXN5bmMgcmVzcG9uc2VzXG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgRElTQUJMRSBtZXNzYWdlXG4gICAgICovXG4gICAgaGFuZGxlRGlzYWJsZShtZXNzYWdlLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgY29uc3QgcmV2aXZlID0gbWVzc2FnZS5yZXZpdmUgIT09IHVuZGVmaW5lZCA/IG1lc3NhZ2UucmV2aXZlIDogdHJ1ZTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdtZXNzYWdlOmRpc2FibGUnLCB7IHJldml2ZSwgc2VuZFJlc3BvbnNlIH0pO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgRU5BQkxFIG1lc3NhZ2VcbiAgICAgKi9cbiAgICBoYW5kbGVFbmFibGUobWVzc2FnZSwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTplbmFibGUnLCB7XG4gICAgICAgICAgICBjb25maWc6IG1lc3NhZ2UuY29uZmlnLFxuICAgICAgICAgICAgc2VuZFJlc3BvbnNlXG4gICAgICAgIH0pO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgRVJST1IgbWVzc2FnZVxuICAgICAqL1xuICAgIGhhbmRsZUVycm9yKG1lc3NhZ2UsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ21lc3NhZ2U6ZXJyb3InLCB7XG4gICAgICAgICAgICBlcnJvck1lc3NhZ2U6IG1lc3NhZ2UuZXJyb3JNZXNzYWdlLFxuICAgICAgICAgICAgZXJyb3JUeXBlOiBtZXNzYWdlLmVycm9yVHlwZSB8fCAnZ2VuZXJhbCcsXG4gICAgICAgICAgICBzZW5kUmVzcG9uc2VcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBISURFX0dSSURfQ0hJTERSRU4gbWVzc2FnZVxuICAgICAqL1xuICAgIGhhbmRsZUhpZGVHcmlkQ2hpbGRyZW4obWVzc2FnZSwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTpoaWRlLWdyaWQtY2hpbGRyZW4nLCB7XG4gICAgICAgICAgICBncmlkSW5zdHJ1Y3Rpb25zOiBtZXNzYWdlLmdyaWRJbnN0cnVjdGlvbnMsXG4gICAgICAgICAgICB0b3RhbEZsYWdnZWRDb3VudDogbWVzc2FnZS50b3RhbEZsYWdnZWRDb3VudCxcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgaGFuZGxlU3RvcE9ic2VydmluZyhzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdtZXNzYWdlOnN0b3Atb2JzZXJ2aW5nJywgeyBzZW5kUmVzcG9uc2UgfSk7XG4gICAgfVxuICAgIGhhbmRsZVVuaGlkZUVsZW1lbnQobWVzc2FnZSwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTp1bmhpZGUtZWxlbWVudCcsIHtcbiAgICAgICAgICAgIGVsZW1lbnRJZDogbWVzc2FnZS5lbGVtZW50SWQsXG4gICAgICAgICAgICBzZW5kUmVzcG9uc2VcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBSRVNUT1JFX0FMTF9FTEVNRU5UUyBtZXNzYWdlXG4gICAgICovXG4gICAgaGFuZGxlUmVzdG9yZUFsbEVsZW1lbnRzKHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ21lc3NhZ2U6cmVzdG9yZS1hbGwtZWxlbWVudHMnLCB7IHNlbmRSZXNwb25zZSB9KTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogSGFuZGxlIEdFVF9ISURERU5fRUxFTUVOVFMgbWVzc2FnZVxuICAgICAqL1xuICAgIGhhbmRsZUdldEhpZGRlbkVsZW1lbnRzKHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ21lc3NhZ2U6Z2V0LWhpZGRlbi1lbGVtZW50cycsIHsgc2VuZFJlc3BvbnNlIH0pO1xuICAgIH1cbiAgICBoYW5kbGVVcmxDaGFuZ2VkKG1lc3NhZ2UsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ21lc3NhZ2U6dXJsLWNoYW5nZWQnLCB7XG4gICAgICAgICAgICB1cmw6IG1lc3NhZ2UudXJsLFxuICAgICAgICAgICAgc2VuZFJlc3BvbnNlXG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBhc3luYyBzZW5kTWVzc2FnZVRvQmFja2dyb3VuZChtZXNzYWdlKSB7XG4gICAgICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgICAgICBpZiAoIWNocm9tZS5ydW50aW1lIHx8ICFjaHJvbWUucnVudGltZS5zZW5kTWVzc2FnZSkge1xuICAgICAgICAgICAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0Nocm9tZSBydW50aW1lIG5vdCBhdmFpbGFibGUnKSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2UobWVzc2FnZSwgKHJlc3BvbnNlKSA9PiB7XG4gICAgICAgICAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lLmxhc3RFcnJvcikge1xuICAgICAgICAgICAgICAgICAgICByZWplY3QoY2hyb21lLnJ1bnRpbWUubGFzdEVycm9yKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHJlc29sdmUocmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgLy8gRW1pdCBtZXNzYWdlIHNlbnQgZXZlbnRcbiAgICAgICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuTUVTU0FHRV9TRU5ULCB7IG1lc3NhZ2UgfSk7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBjcmVhdGVSZXNwb25zZShzdWNjZXNzLCBtZXNzYWdlID0gJycsIGV4dHJhRGF0YSA9IHt9KSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdWNjZXNzLFxuICAgICAgICAgICAgbWVzc2FnZSxcbiAgICAgICAgICAgIHRpbWVzdGFtcDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgdXJsOiB3aW5kb3cubG9jYXRpb24uaHJlZixcbiAgICAgICAgICAgIC4uLmV4dHJhRGF0YVxuICAgICAgICB9O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBSZW1vdmUgbWVzc2FnZSBsaXN0ZW5lclxuICAgICAqL1xuICAgIHJlbW92ZU1lc3NhZ2VMaXN0ZW5lcigpIHtcbiAgICAgICAgaWYgKHRoaXMubWVzc2FnZUxpc3RlbmVyU2V0dXApIHtcbiAgICAgICAgICAgIGNocm9tZS5ydW50aW1lLm9uTWVzc2FnZS5yZW1vdmVMaXN0ZW5lcih0aGlzLmhhbmRsZU1lc3NhZ2UpO1xuICAgICAgICAgICAgdGhpcy5tZXNzYWdlTGlzdGVuZXJTZXR1cCA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIERlc3Ryb3kgbWVzc2FnZSBoYW5kbGVyXG4gICAgICovXG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5yZW1vdmVNZXNzYWdlTGlzdGVuZXIoKTtcbiAgICB9XG59XG4iLCJpbXBvcnQgeyBFVkVOVFMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbmV4cG9ydCBjbGFzcyBET01PYnNlcnZlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMsIG9wdGlvbnMgPSB7fSkge1xuICAgICAgICB0aGlzLm9ic2VydmVyID0gbnVsbDtcbiAgICAgICAgdGhpcy5pc09ic2VydmluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLm11dGF0aW9uc0J1ZmZlciA9IFtdO1xuICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICAgICAgdGhpcy50YWdzVG9JZ25vcmUgPSBbXTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLnRocm90dGxlRGVsYXkgPSBvcHRpb25zLnRocm90dGxlRGVsYXkgfHwgNTA7IC8vIERlZmF1bHQgZGVsYXkgaW4gbXNcbiAgICAgICAgLy8gQmluZCBtZXRob2RzXG4gICAgICAgIHRoaXMuaGFuZGxlTXV0YXRpb25zID0gdGhpcy5oYW5kbGVNdXRhdGlvbnMuYmluZCh0aGlzKTtcbiAgICAgICAgdGhpcy5wcm9jZXNzTXV0YXRpb25zID0gdGhpcy5wcm9jZXNzTXV0YXRpb25zLmJpbmQodGhpcyk7XG4gICAgfVxuICAgIHN0YXJ0T2JzZXJ2aW5nKCkge1xuICAgICAgICBpZiAodGhpcy5pc09ic2VydmluZylcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICBpZiAoIWRvY3VtZW50LmJvZHkpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgdGhpcy5vYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKHRoaXMuaGFuZGxlTXV0YXRpb25zKTtcbiAgICAgICAgICAgIHRoaXMub2JzZXJ2ZXIub2JzZXJ2ZShkb2N1bWVudC5ib2R5LCB7XG4gICAgICAgICAgICAgICAgY2hpbGRMaXN0OiB0cnVlLFxuICAgICAgICAgICAgICAgIHN1YnRyZWU6IHRydWUsXG4gICAgICAgICAgICAgICAgY2hhcmFjdGVyRGF0YTogZmFsc2VcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgdGhpcy5pc09ic2VydmluZyA9IHRydWU7XG4gICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzdG9wT2JzZXJ2aW5nKCkge1xuICAgICAgICBpZiAodGhpcy5vYnNlcnZlcikge1xuICAgICAgICAgICAgdGhpcy5vYnNlcnZlci5kaXNjb25uZWN0KCk7XG4gICAgICAgICAgICB0aGlzLm9ic2VydmVyID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICAvLyBJbXBvcnRhbnQ6IENhbmNlbCBhbnkgcGVuZGluZyB0aW1lb3V0IHRvIHByZXZlbnQgaXQgZnJvbSBydW5uaW5nIGFmdGVyIHN0b3BcbiAgICAgICAgaWYgKHRoaXMudGhyb3R0bGVUaW1lb3V0SWQpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLnRocm90dGxlVGltZW91dElkKTtcbiAgICAgICAgICAgIHRoaXMudGhyb3R0bGVUaW1lb3V0SWQgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyID0gW107IC8vIENsZWFyIHRoZSBidWZmZXIgb24gc3RvcFxuICAgICAgICB0aGlzLmlzT2JzZXJ2aW5nID0gZmFsc2U7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEJ1ZmZlcnMgbXV0YXRpb25zIGFuZCBzY2hlZHVsZXMgYSBzaW5nbGUgcHJvY2Vzc2luZyBjYWxsIHVzaW5nIGEgdGltZXJcbiAgICAgKi9cbiAgICBoYW5kbGVNdXRhdGlvbnMobXV0YXRpb25zKSB7XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyLnB1c2goLi4ubXV0YXRpb25zKTtcbiAgICAgICAgLy8gU2NoZWR1bGUgcHJvY2Vzc2luZyBvbmx5IGlmIGEgdGltZXIgaXNuJ3QgYWxyZWFkeSBwZW5kaW5nXG4gICAgICAgIC8vIFRoaXMgaXMgdGhlIGNvcmUgb2YgdGhlIHRocm90dGxpbmcgbWVjaGFuaXNtXG4gICAgICAgIGlmICghdGhpcy50aHJvdHRsZVRpbWVvdXRJZCkge1xuICAgICAgICAgICAgdGhpcy50aHJvdHRsZVRpbWVvdXRJZCA9IHdpbmRvdy5zZXRUaW1lb3V0KHRoaXMucHJvY2Vzc011dGF0aW9ucywgdGhpcy50aHJvdHRsZURlbGF5KTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBjbG9uZU11dGF0aW9uRGF0YShtdXRhdGlvbnMpIHtcbiAgICAgICAgcmV0dXJuIG11dGF0aW9ucy5tYXAobXV0YXRpb24gPT4gKHtcbiAgICAgICAgICAgIHR5cGU6IG11dGF0aW9uLnR5cGUsXG4gICAgICAgICAgICB0YXJnZXQ6IG11dGF0aW9uLnRhcmdldCxcbiAgICAgICAgICAgIGFkZGVkTm9kZXM6IEFycmF5LmZyb20obXV0YXRpb24uYWRkZWROb2RlcyksXG4gICAgICAgICAgICByZW1vdmVkTm9kZXM6IEFycmF5LmZyb20obXV0YXRpb24ucmVtb3ZlZE5vZGVzKSxcbiAgICAgICAgICAgIHByZXZpb3VzU2libGluZzogbXV0YXRpb24ucHJldmlvdXNTaWJsaW5nLFxuICAgICAgICAgICAgbmV4dFNpYmxpbmc6IG11dGF0aW9uLm5leHRTaWJsaW5nLFxuICAgICAgICAgICAgYXR0cmlidXRlTmFtZTogbXV0YXRpb24uYXR0cmlidXRlTmFtZSxcbiAgICAgICAgICAgIGF0dHJpYnV0ZU5hbWVzcGFjZTogbXV0YXRpb24uYXR0cmlidXRlTmFtZXNwYWNlLFxuICAgICAgICAgICAgb2xkVmFsdWU6IG11dGF0aW9uLm9sZFZhbHVlXG4gICAgICAgIH0pKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2FsbGVkIGJ5IHNldFRpbWVvdXQgdG8gcHJvY2VzcyB0aGUgZW50aXJlIGJhdGNoIG9mIGFjY3VtdWxhdGVkIG11dGF0aW9uc1xuICAgICAqL1xuICAgIHByb2Nlc3NNdXRhdGlvbnMoKSB7XG4gICAgICAgIC8vIElmIG9ic2VydmluZyBoYXMgYmVlbiBzdG9wcGVkIG9yIHRoZSBidWZmZXIgaXMgZW1wdHksIGp1c3QgcmVzZXQgYW5kIGV4aXRcbiAgICAgICAgaWYgKCF0aGlzLmlzT2JzZXJ2aW5nIHx8IHRoaXMubXV0YXRpb25zQnVmZmVyLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgdGhpcy50aHJvdHRsZVRpbWVvdXRJZCA9IG51bGw7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2xvbmVkTXV0YXRpb25zID0gdGhpcy5jbG9uZU11dGF0aW9uRGF0YSh0aGlzLm11dGF0aW9uc0J1ZmZlcik7XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyID0gW107IC8vIENsZWFyIHRoZSBidWZmZXIgZm9yIHRoZSBuZXh0IGN5Y2xlXG4gICAgICAgIC8vIEVtaXQgdGhlIG11dGF0aW9ucyBldmVudFxuICAgICAgICBjb25zdCBldmVudERhdGEgPSB7XG4gICAgICAgICAgICBtdXRhdGlvbnM6IGNsb25lZE11dGF0aW9ucyxcbiAgICAgICAgICAgIHRpbWVzdGFtcDogRGF0ZS5ub3coKVxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoRVZFTlRTLkRPTV9NVVRBVEVELCBldmVudERhdGEpO1xuICAgICAgICAvLyBDUklUSUNBTDogUmVzZXQgdGhlIHRpbWVvdXQgSUQgc28gdGhlIG5leHQgbXV0YXRpb24gY2FuIHNjaGVkdWxlIGEgbmV3IGNhbGxcbiAgICAgICAgdGhpcy50aHJvdHRsZVRpbWVvdXRJZCA9IG51bGw7XG4gICAgfVxuICAgIGlzQ3VycmVudGx5T2JzZXJ2aW5nKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5pc09ic2VydmluZztcbiAgICB9XG4gICAgcGF1c2UoKSB7XG4gICAgICAgIGlmICh0aGlzLm9ic2VydmVyICYmIHRoaXMuaXNPYnNlcnZpbmcpIHtcbiAgICAgICAgICAgIHRoaXMub2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJlc3VtZSgpIHtcbiAgICAgICAgaWYgKHRoaXMub2JzZXJ2ZXIgJiYgdGhpcy5pc09ic2VydmluZyAmJiBkb2N1bWVudC5ib2R5KSB7XG4gICAgICAgICAgICAvLyBSZS1hdHRhY2hlcyB0aGUgb2JzZXJ2ZXIgd2l0aCB0aGUgc2FtZSBjb25maWd1cmF0aW9uXG4gICAgICAgICAgICB0aGlzLm9ic2VydmVyLm9ic2VydmUoZG9jdW1lbnQuYm9keSwge1xuICAgICAgICAgICAgICAgIGNoaWxkTGlzdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICBzdWJ0cmVlOiB0cnVlLFxuICAgICAgICAgICAgICAgIGNoYXJhY3RlckRhdGE6IGZhbHNlXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzZXRUYWdzVG9JZ25vcmUodGFncykge1xuICAgICAgICB0aGlzLnRhZ3NUb0lnbm9yZSA9IHRhZ3MgfHwgW107XG4gICAgfVxuICAgIGRlc3Ryb3koKSB7XG4gICAgICAgIHRoaXMuc3RvcE9ic2VydmluZygpO1xuICAgIH1cbn1cbiIsImltcG9ydCB7IENTU19DTEFTU0VTLCBEQVRBX0FUVFJJQlVURVMsIEVMRU1FTlRfU1RBVEVTLCBISURJTkdfTUVUSE9EUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuLyoqXG4gKiBIYW5kbGVzIGFsbCB2aXN1YWwgZWZmZWN0cyBhbmQgRE9NIG1hbmlwdWxhdGlvbnMgZm9yIGVsZW1lbnRzXG4gKi9cbmV4cG9ydCBjbGFzcyBFbGVtZW50RWZmZWN0cyB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIC8vIFVzZSBXZWFrTWFwIHRvIHRyYWNrIGVsZW1lbnQgc3RhdGVzIHdpdGhvdXQgcG9sbHV0aW5nIERPTVxuICAgICAgICB0aGlzLmVsZW1lbnRTdGF0ZXMgPSBuZXcgV2Vha01hcCgpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBCbHVyIGVsZW1lbnRzXG4gICAgICovXG4gICAgYmx1ckVsZW1lbnRzKGVsZW1lbnRzKSB7XG4gICAgICAgIGlmICghQXJyYXkuaXNBcnJheShlbGVtZW50cykpIHtcbiAgICAgICAgICAgIHJldHVybiAwO1xuICAgICAgICB9XG4gICAgICAgIGxldCBzdWNjZXNzQ291bnQgPSAwO1xuICAgICAgICBlbGVtZW50cy5mb3JFYWNoKCh7IGlkLCBlbGVtZW50IH0pID0+IHtcbiAgICAgICAgICAgIGlmICghZWxlbWVudCB8fCAhZG9jdW1lbnQuY29udGFpbnMoZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBTa2lwIGlmIGVsZW1lbnQgYWxyZWFkeSBoYXMgYmx1ciBjbGFzc1xuICAgICAgICAgICAgaWYgKGVsZW1lbnQuY2xhc3NMaXN0LmNvbnRhaW5zKENTU19DTEFTU0VTLkJMVVJSRUQpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLkJMVVJSRUQpO1xuICAgICAgICAgICAgZWxlbWVudC5zZXRBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLkJMVVJfSUQucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpLCBpZCk7XG4gICAgICAgICAgICAvLyBVcGRhdGUgc3RhdGUgaW4gV2Vha01hcFxuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLmdldEVsZW1lbnRTdGF0ZShlbGVtZW50KTtcbiAgICAgICAgICAgIHN0YXRlLmJsdXJyZWQgPSB0cnVlO1xuICAgICAgICAgICAgc3RhdGUuYmx1cklkID0gaWQ7XG4gICAgICAgICAgICB0aGlzLnNldEVsZW1lbnRTdGF0ZShlbGVtZW50LCBzdGF0ZSk7XG4gICAgICAgICAgICBzdWNjZXNzQ291bnQrKztcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiBzdWNjZXNzQ291bnQ7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFJlbW92ZSBibHVyIGZyb20gZWxlbWVudCBieSBJRFxuICAgICAqL1xuICAgIHJlbW92ZUJsdXJCeUlkKGlkKSB7XG4gICAgICAgIGNvbnN0IGVsZW1lbnQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKGBbJHtEQVRBX0FUVFJJQlVURVMuQkxVUl9JRH09XCIke2lkfVwiXWApO1xuICAgICAgICBpZiAoIWVsZW1lbnQpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoQ1NTX0NMQVNTRVMuQkxVUlJFRCk7XG4gICAgICAgIGVsZW1lbnQucmVtb3ZlQXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5CTFVSX0lELnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKSk7XG4gICAgICAgIC8vIFVwZGF0ZSBzdGF0ZVxuICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpO1xuICAgICAgICBkZWxldGUgc3RhdGUuYmx1cnJlZDtcbiAgICAgICAgZGVsZXRlIHN0YXRlLmJsdXJJZDtcbiAgICAgICAgdGhpcy5zZXRFbGVtZW50U3RhdGUoZWxlbWVudCwgc3RhdGUpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2xlYXIgYWxsIGJsdXIgZWZmZWN0c1xuICAgICAqL1xuICAgIGNsZWFyQWxsQmx1cnMoKSB7XG4gICAgICAgIC8vIFRyeSBhdHRyaWJ1dGUgc2VsZWN0b3IgZmlyc3RcbiAgICAgICAgbGV0IGJsdXJyZWRFbGVtZW50cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoYFske0RBVEFfQVRUUklCVVRFUy5CTFVSX0lEfV1gKTtcbiAgICAgICAgLy8gSWYgbm8gZWxlbWVudHMgZm91bmQgd2l0aCBhdHRyaWJ1dGUsIHRyeSBjbGFzcyBzZWxlY3RvciBhcyBmYWxsYmFja1xuICAgICAgICBpZiAoYmx1cnJlZEVsZW1lbnRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgYmx1cnJlZEVsZW1lbnRzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChgLiR7Q1NTX0NMQVNTRVMuQkxVUlJFRH1gKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjb3VudCA9IGJsdXJyZWRFbGVtZW50cy5sZW5ndGg7XG4gICAgICAgIGJsdXJyZWRFbGVtZW50cy5mb3JFYWNoKChlbGVtZW50KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBodG1sRWxlbWVudCA9IGVsZW1lbnQ7XG4gICAgICAgICAgICBodG1sRWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLkJMVVJSRUQpO1xuICAgICAgICAgICAgaHRtbEVsZW1lbnQucmVtb3ZlQXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5CTFVSX0lEKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiBjb3VudDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogSGlkZSBlbGVtZW50cyB1c2luZyBzcGVjaWZpZWQgbWV0aG9kXG4gICAgICovXG4gICAgaGlkZUVsZW1lbnRzKGVsZW1lbnRzLCBtZXRob2QgPSBISURJTkdfTUVUSE9EUy5ESVNQTEFZKSB7XG4gICAgICAgIGlmICghQXJyYXkuaXNBcnJheShlbGVtZW50cykpIHtcbiAgICAgICAgICAgIHJldHVybiAwO1xuICAgICAgICB9XG4gICAgICAgIGxldCBzdWNjZXNzQ291bnQgPSAwO1xuICAgICAgICBlbGVtZW50cy5mb3JFYWNoKCh7IGlkLCBlbGVtZW50IH0pID0+IHtcbiAgICAgICAgICAgIGlmICghZWxlbWVudCB8fCAhZG9jdW1lbnQuY29udGFpbnMoZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBSZW1vdmUgYW55IGJsdXIgZWZmZWN0IGZpcnN0XG4gICAgICAgICAgICB0aGlzLnJlbW92ZUJsdXJCeUlkKGlkKTtcbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5nZXRFbGVtZW50U3RhdGUoZWxlbWVudCk7XG4gICAgICAgICAgICBzd2l0Y2ggKG1ldGhvZCkge1xuICAgICAgICAgICAgICAgIGNhc2UgSElESU5HX01FVEhPRFMuSEVJR0hUOlxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5hZGQoQ1NTX0NMQVNTRVMuQ09MTEFQU0VEKTtcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5zZXRBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLlNUQVRFLnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKSwgRUxFTUVOVF9TVEFURVMuSElEREVOKTtcbiAgICAgICAgICAgICAgICAgICAgc3RhdGUuaGlkZGVuID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgc3RhdGUuaGlkaW5nTWV0aG9kID0gSElESU5HX01FVEhPRFMuSEVJR0hUO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlIEhJRElOR19NRVRIT0RTLkRJU1BMQVk6XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUuZGlzcGxheSA9IFwibm9uZVwiO1xuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnNldEF0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpLCBFTEVNRU5UX1NUQVRFUy5ISURERU4pO1xuICAgICAgICAgICAgICAgICAgICBzdGF0ZS5oaWRkZW4gPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICBzdGF0ZS5oaWRpbmdNZXRob2QgPSBISURJTkdfTUVUSE9EUy5ESVNQTEFZO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlIEhJRElOR19NRVRIT0RTLkhJR0hMSUdIVElORzpcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5vdXRsaW5lID0gXCIzcHggc29saWQgI2ZmNmI2YlwiO1xuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLm91dGxpbmVPZmZzZXQgPSBcIjJweFwiO1xuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLmJveFNoYWRvdyA9IFwiMCAwIDEwcHggcmdiYSgyNTUsIDEwNywgMTA3LCAwLjMpXCI7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc2V0QXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5TVEFURS5yZXBsYWNlKFwiZGF0YS1cIiwgXCJcIiksIEVMRU1FTlRfU1RBVEVTLkZMQUdHRUQpO1xuICAgICAgICAgICAgICAgICAgICBzdGF0ZS5mbGFnZ2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgc3RhdGUuaGlkaW5nTWV0aG9kID0gSElESU5HX01FVEhPRFMuSElHSExJR0hUSU5HO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzdGF0ZS5lbGVtZW50SWQgPSBpZDtcbiAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgICAgIHN1Y2Nlc3NDb3VudCsrO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHN1Y2Nlc3NDb3VudDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogSGlkZSBlbGVtZW50cyBtYXRjaGluZyB0aGUgZ2l2ZW4gQ1NTIHNlbGVjdG9ycyB1c2luZyBzcGVjaWZpZWQgbWV0aG9kXG4gICAgICovXG4gICAgaGlkZUVsZW1lbnRzQnlTZWxlY3RvcnMoc2VsZWN0b3JzLCBtZXRob2QgPSBISURJTkdfTUVUSE9EUy5ESVNQTEFZKSB7XG4gICAgICAgIGlmICghQXJyYXkuaXNBcnJheShzZWxlY3RvcnMpKSB7XG4gICAgICAgICAgICByZXR1cm4gMDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBlbGVtZW50c1RvSGlkZSA9IFtdO1xuICAgICAgICBzZWxlY3RvcnMuZm9yRWFjaChzZWxlY3RvciA9PiB7XG4gICAgICAgICAgICBjb25zdCBtYXRjaGVkRWxlbWVudHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKHNlbGVjdG9yKTtcbiAgICAgICAgICAgIG1hdGNoZWRFbGVtZW50cy5mb3JFYWNoKGVsZW1lbnQgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGh0bWxFbGVtZW50ID0gZWxlbWVudDtcbiAgICAgICAgICAgICAgICAvLyBHZW5lcmF0ZSBhIHVuaXF1ZSBJRCBpZiBub3QgYWxyZWFkeSBwcmVzZW50XG4gICAgICAgICAgICAgICAgbGV0IGlkID0gaHRtbEVsZW1lbnQuZ2V0QXR0cmlidXRlKCdkYXRhLXRvcGF6LWlkJyk7XG4gICAgICAgICAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgICAgICAgICAgICBpZCA9ICd0b3Bhei0nICsgTWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc3Vic3RyKDIsIDkpO1xuICAgICAgICAgICAgICAgICAgICBodG1sRWxlbWVudC5zZXRBdHRyaWJ1dGUoJ2RhdGEtdG9wYXotaWQnLCBpZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGVsZW1lbnRzVG9IaWRlLnB1c2goeyBpZCwgZWxlbWVudDogaHRtbEVsZW1lbnQgfSk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiB0aGlzLmhpZGVFbGVtZW50cyhlbGVtZW50c1RvSGlkZSwgbWV0aG9kKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogVW5oaWRlIGVsZW1lbnRzIGJ5IElEXG4gICAgICovXG4gICAgdW5oaWRlRWxlbWVudHMoZWxlbWVudHMpIHtcbiAgICAgICAgaWYgKCFBcnJheS5pc0FycmF5KGVsZW1lbnRzKSkge1xuICAgICAgICAgICAgcmV0dXJuIDA7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IHN1Y2Nlc3NDb3VudCA9IDA7XG4gICAgICAgIGVsZW1lbnRzLmZvckVhY2goKHsgaWQsIGVsZW1lbnQgPSBudWxsIH0pID0+IHtcbiAgICAgICAgICAgIC8vIEZpbmQgZWxlbWVudCBpZiBub3QgcHJvdmlkZWRcbiAgICAgICAgICAgIGlmICghZWxlbWVudCkge1xuICAgICAgICAgICAgICAgIC8vIFNlYXJjaCBieSBzdGF0ZSBhdHRyaWJ1dGVcbiAgICAgICAgICAgICAgICBjb25zdCBoaWRkZW5FbGVtZW50cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoYFske0RBVEFfQVRUUklCVVRFUy5TVEFURX1dYCk7XG4gICAgICAgICAgICAgICAgZWxlbWVudCA9IEFycmF5LmZyb20oaGlkZGVuRWxlbWVudHMpLmZpbmQoKGVsKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGh0bWxFbCA9IGVsO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGh0bWxFbCk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBzdGF0ZS5lbGVtZW50SWQgPT09IGlkO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKCFlbGVtZW50IHx8ICFkb2N1bWVudC5jb250YWlucyhlbGVtZW50KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIFJlc3RvcmUgZWxlbWVudCBiYXNlZCBvbiBoaWRpbmcgbWV0aG9kXG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpO1xuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGluZ01ldGhvZCA9PT0gSElESU5HX01FVEhPRFMuSEVJR0hUIHx8XG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoQ1NTX0NMQVNTRVMuQ09MTEFQU0VEKSkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZShDU1NfQ0xBU1NFUy5DT0xMQVBTRUQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGluZ01ldGhvZCA9PT0gSElESU5HX01FVEhPRFMuRElTUExBWSB8fFxuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUuZGlzcGxheSA9PT0gXCJub25lXCIpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLnJlbW92ZVByb3BlcnR5KFwiZGlzcGxheVwiKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChzdGF0ZS5oaWRpbmdNZXRob2QgPT09IEhJRElOR19NRVRIT0RTLkhJR0hMSUdIVElORyB8fCBzdGF0ZS5mbGFnZ2VkKSB7XG4gICAgICAgICAgICAgICAgLy8gUmVtb3ZlIGhpZ2hsaWdodGluZyBmcm9tIGluZGl2aWR1YWwgZWxlbWVudFxuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJvdXRsaW5lXCIpO1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJvdXRsaW5lLW9mZnNldFwiKTtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLnJlbW92ZVByb3BlcnR5KFwiYm94LXNoYWRvd1wiKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIENsZWFyIGF0dHJpYnV0ZXNcbiAgICAgICAgICAgIGVsZW1lbnQucmVtb3ZlQXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5TVEFURS5yZXBsYWNlKFwiZGF0YS1cIiwgXCJcIikpO1xuICAgICAgICAgICAgLy8gQ2xlYXIgc3RhdGVcbiAgICAgICAgICAgIGRlbGV0ZSBzdGF0ZS5oaWRkZW47XG4gICAgICAgICAgICBkZWxldGUgc3RhdGUuZmxhZ2dlZDtcbiAgICAgICAgICAgIGRlbGV0ZSBzdGF0ZS5oaWRpbmdNZXRob2Q7XG4gICAgICAgICAgICB0aGlzLnNldEVsZW1lbnRTdGF0ZShlbGVtZW50LCBzdGF0ZSk7XG4gICAgICAgICAgICBzdWNjZXNzQ291bnQrKztcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiBzdWNjZXNzQ291bnQ7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBhbGwgaGlkZGVuIGVsZW1lbnRzXG4gICAgICovXG4gICAgZ2V0SGlkZGVuRWxlbWVudHMoKSB7XG4gICAgICAgIGNvbnN0IGhpZGRlbkVsZW1lbnRzID0gW107XG4gICAgICAgIGNvbnN0IGVsZW1lbnRzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChgWyR7REFUQV9BVFRSSUJVVEVTLlNUQVRFLnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKX09XCIke0VMRU1FTlRfU1RBVEVTLkhJRERFTn1cIl1gKTtcbiAgICAgICAgZWxlbWVudHMuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgaHRtbEVsZW1lbnQgPSBlbGVtZW50O1xuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLmdldEVsZW1lbnRTdGF0ZShodG1sRWxlbWVudCk7XG4gICAgICAgICAgICBpZiAoc3RhdGUuaGlkZGVuICYmIHN0YXRlLmVsZW1lbnRJZCkge1xuICAgICAgICAgICAgICAgIGhpZGRlbkVsZW1lbnRzLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICBpZDogc3RhdGUuZWxlbWVudElkLFxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50OiBodG1sRWxlbWVudCxcbiAgICAgICAgICAgICAgICAgICAgdGV4dDogaHRtbEVsZW1lbnQuaW5uZXJUZXh0IHx8IFwiXCIsXG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gaGlkZGVuRWxlbWVudHM7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFJlc3RvcmUgZWxlbWVudHMgdGhhdCB3ZXJlIGhpZGRlbiBieSBoaWRlRWxlbWVudHMgbWV0aG9kXG4gICAgICovXG4gICAgYXN5bmMgcmVzdG9yZUVsZW1lbnRzKGVsZW1lbnRzID0gbnVsbCkge1xuICAgICAgICBsZXQgZWxlbWVudHNUb1Jlc3RvcmUgPSBbXTtcbiAgICAgICAgaWYgKGVsZW1lbnRzICYmIEFycmF5LmlzQXJyYXkoZWxlbWVudHMpKSB7XG4gICAgICAgICAgICBlbGVtZW50c1RvUmVzdG9yZSA9IGVsZW1lbnRzO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgaGlkZGVuRWxlbWVudHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKGBbJHtEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpfT1cIiR7RUxFTUVOVF9TVEFURVMuSElEREVOfVwiXWApO1xuICAgICAgICAgICAgY29uc3QgZmxhZ2dlZEVsZW1lbnRzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChgWyR7REFUQV9BVFRSSUJVVEVTLlNUQVRFLnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKX09XCIke0VMRU1FTlRfU1RBVEVTLkZMQUdHRUR9XCJdYCk7XG4gICAgICAgICAgICBlbGVtZW50c1RvUmVzdG9yZSA9IFsuLi5BcnJheS5mcm9tKGhpZGRlbkVsZW1lbnRzKSwgLi4uQXJyYXkuZnJvbShmbGFnZ2VkRWxlbWVudHMpXTtcbiAgICAgICAgfVxuICAgICAgICBsZXQgcmVzdG9yZWRDb3VudCA9IDA7XG4gICAgICAgIGVsZW1lbnRzVG9SZXN0b3JlLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgICAgICAgIGlmICghZWxlbWVudCB8fCAhZG9jdW1lbnQuY29udGFpbnMoZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBHZXQgdGhlIGVsZW1lbnQncyBzdGF0ZSB0byBkZXRlcm1pbmUgaG93IGl0IHdhcyBoaWRkZW5cbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5nZXRFbGVtZW50U3RhdGUoZWxlbWVudCk7XG4gICAgICAgICAgICBsZXQgd2FzUmVzdG9yZWQgPSBmYWxzZTtcbiAgICAgICAgICAgIC8vIFJlc3RvcmUgYmFzZWQgb24gaGlkaW5nIG1ldGhvZCB1c2VkXG4gICAgICAgICAgICBpZiAoc3RhdGUuaGlkaW5nTWV0aG9kID09PSBISURJTkdfTUVUSE9EUy5IRUlHSFQgfHwgZWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoQ1NTX0NMQVNTRVMuQ09MTEFQU0VEKSkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZShDU1NfQ0xBU1NFUy5DT0xMQVBTRUQpO1xuICAgICAgICAgICAgICAgIHdhc1Jlc3RvcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChzdGF0ZS5oaWRpbmdNZXRob2QgPT09IEhJRElOR19NRVRIT0RTLkRJU1BMQVkgfHwgZWxlbWVudC5zdHlsZS5kaXNwbGF5ID09PSBcIm5vbmVcIikge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJkaXNwbGF5XCIpO1xuICAgICAgICAgICAgICAgIHdhc1Jlc3RvcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChzdGF0ZS5oaWRpbmdNZXRob2QgPT09IEhJRElOR19NRVRIT0RTLkhJR0hMSUdIVElORyB8fCBzdGF0ZS5mbGFnZ2VkKSB7XG4gICAgICAgICAgICAgICAgLy8gUmVtb3ZlIGhpZ2hsaWdodGluZyBmcm9tIGluZGl2aWR1YWwgZWxlbWVudFxuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJvdXRsaW5lXCIpO1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJvdXRsaW5lLW9mZnNldFwiKTtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLnJlbW92ZVByb3BlcnR5KFwiYm94LXNoYWRvd1wiKTtcbiAgICAgICAgICAgICAgICB3YXNSZXN0b3JlZCA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBDbGVhciBzdGF0ZSBhdHRyaWJ1dGVzXG4gICAgICAgICAgICBpZiAoZWxlbWVudC5oYXNBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLlNUQVRFLnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKSkpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnJlbW92ZUF0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpKTtcbiAgICAgICAgICAgICAgICB3YXNSZXN0b3JlZCA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBDbGVhciBzdGF0ZSBmcm9tIFdlYWtNYXBcbiAgICAgICAgICAgIGlmIChzdGF0ZS5oaWRkZW4gfHwgc3RhdGUuZmxhZ2dlZCkge1xuICAgICAgICAgICAgICAgIGRlbGV0ZSBzdGF0ZS5oaWRkZW47XG4gICAgICAgICAgICAgICAgZGVsZXRlIHN0YXRlLmZsYWdnZWQ7XG4gICAgICAgICAgICAgICAgZGVsZXRlIHN0YXRlLmhpZGluZ01ldGhvZDtcbiAgICAgICAgICAgICAgICBkZWxldGUgc3RhdGUuZWxlbWVudElkO1xuICAgICAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgICAgICAgICB3YXNSZXN0b3JlZCA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAod2FzUmVzdG9yZWQpIHtcbiAgICAgICAgICAgICAgICByZXN0b3JlZENvdW50Kys7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gcmVzdG9yZWRDb3VudDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogUmVzdG9yZSBhbGwgZWxlbWVudHMgdGhhdCB3ZXJlIGhpZGRlbiBieSBoaWRlRWxlbWVudHMgbWV0aG9kIChjb252ZW5pZW5jZSBtZXRob2QpXG4gICAgICovXG4gICAgYXN5bmMgcmVzdG9yZUFsbEVsZW1lbnRzKCkge1xuICAgICAgICBjb25zdCByZXN0b3JlZENvdW50ID0gYXdhaXQgdGhpcy5yZXN0b3JlRWxlbWVudHMoKTtcbiAgICAgICAgLy8gQWxzbyBjbGVhciBhbGwgYmx1cnNcbiAgICAgICAgY29uc3QgY2xlYXJlZEJsdXJzQ291bnQgPSB0aGlzLmNsZWFyQWxsQmx1cnMoKTtcbiAgICAgICAgcmV0dXJuIHJlc3RvcmVkQ291bnQ7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBlbGVtZW50IHN0YXRlIGZyb20gV2Vha01hcFxuICAgICAqL1xuICAgIGdldEVsZW1lbnRTdGF0ZShlbGVtZW50KSB7XG4gICAgICAgIHJldHVybiB0aGlzLmVsZW1lbnRTdGF0ZXMuZ2V0KGVsZW1lbnQpIHx8IHt9O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTZXQgZWxlbWVudCBzdGF0ZSBpbiBXZWFrTWFwXG4gICAgICovXG4gICAgc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKSB7XG4gICAgICAgIHRoaXMuZWxlbWVudFN0YXRlcy5zZXQoZWxlbWVudCwgc3RhdGUpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBEZXN0cm95IGVmZmVjdHMgbWFuYWdlclxuICAgICAqL1xuICAgIGRlc3Ryb3koKSB7XG4gICAgICAgIHRoaXMucmVzdG9yZUFsbEVsZW1lbnRzKCk7XG4gICAgICAgIHRoaXMuZWxlbWVudFN0YXRlcyA9IG5ldyBXZWFrTWFwKCk7XG4gICAgfVxufVxuIiwiaW1wb3J0IHsgQ1NTX0NMQVNTRVMsIFRJTUlOR1MgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbi8qKlxuICogTWFuYWdlcyB0b2FzdCBub3RpZmljYXRpb25zIGZvciBibG9ja2VkIGNvbnRlbnRcbiAqL1xuZXhwb3J0IGNsYXNzIE5vdGlmaWNhdGlvbk1hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgPSBudWxsO1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQgPSBudWxsO1xuICAgICAgICB0aGlzLmZhZGVUaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgdGhpcy5ibG9ja2VkQ291bnQgPSAwO1xuICAgICAgICB0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSA9IG51bGw7XG4gICAgICAgIHRoaXMuZW5hYmxlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubGFzdEFuaW1hdGlvblRhcmdldCA9IDA7XG4gICAgfVxuICAgIHNob3coY291bnQsIHN0YXJ0VmFsdWUgPSBudWxsKSB7XG4gICAgICAgIGlmICghdGhpcy5lbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBpZiAodGhpcy5ub3RpZmljYXRpb25FbGVtZW50ICYmIGRvY3VtZW50LmNvbnRhaW5zKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCkpIHtcbiAgICAgICAgICAgIHRoaXMudXBkYXRlKGNvdW50KTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgPSB0aGlzLmNyZWF0ZU5vdGlmaWNhdGlvbkVsZW1lbnQoKTtcbiAgICAgICAgZG9jdW1lbnQuYm9keS5hcHBlbmRDaGlsZCh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpO1xuICAgICAgICAvLyBUcmlnZ2VyIGFuaW1hdGlvbiBhZnRlciBET00gaW5zZXJ0aW9uXG4gICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCkge1xuICAgICAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9WSVNJQkxFKTtcbiAgICAgICAgICAgICAgICBjb25zdCBjb3VudGVyRWxlbWVudCA9IHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5xdWVyeVNlbGVjdG9yKCcudG9wYXotbm90aWZpY2F0aW9uLWNvdW50ZXInKTtcbiAgICAgICAgICAgICAgICBpZiAoY291bnRlckVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gRW5zdXJlIHZhbHVlcyBhcmUgdmFsaWQgYW5kIG5vbi1uZWdhdGl2ZVxuICAgICAgICAgICAgICAgICAgICBjb25zdCBhbmltYXRlRnJvbSA9IE1hdGgubWF4KDAsIHN0YXJ0VmFsdWUgIT09IG51bGwgPyBzdGFydFZhbHVlIDogMCk7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGFuaW1hdGVUbyA9IE1hdGgubWF4KDAsIHRoaXMuYmxvY2tlZENvdW50KTtcbiAgICAgICAgICAgICAgICAgICAgLy8gSW5pdGlhbGl6ZSBsYXN0QW5pbWF0aW9uVGFyZ2V0IGZvciBuZXcgbm90aWZpY2F0aW9uXG4gICAgICAgICAgICAgICAgICAgIHRoaXMubGFzdEFuaW1hdGlvblRhcmdldCA9IGFuaW1hdGVGcm9tO1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmFuaW1hdGVDb3VudGVyKGNvdW50ZXJFbGVtZW50LCBhbmltYXRlRnJvbSwgYW5pbWF0ZVRvKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH0sIDEwKTtcbiAgICAgICAgdGhpcy5yZXNldE5vdGlmaWNhdGlvblRpbWVvdXQoKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogVXBkYXRlIG5vdGlmaWNhdGlvbiB3aXRoIGFkZGl0aW9uYWwgYmxvY2tlZCBjb3VudFxuICAgICAqL1xuICAgIHVwZGF0ZShhZGRpdGlvbmFsQ291bnQpIHtcbiAgICAgICAgaWYgKCF0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IGNvdW50ZXJFbGVtZW50ID0gdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LnF1ZXJ5U2VsZWN0b3IoJy50b3Bhei1ub3RpZmljYXRpb24tY291bnRlcicpO1xuICAgICAgICBpZiAoY291bnRlckVsZW1lbnQpIHtcbiAgICAgICAgICAgIC8vIFVzZSB0aGUgbGFzdCBhbmltYXRpb24gdGFyZ2V0IGFzIHRoZSBzdGFydGluZyBwb2ludCwgbm90IHRoZSBET00gdmFsdWVcbiAgICAgICAgICAgIC8vIFRoaXMgZW5zdXJlcyB3ZSBzdGFydCBmcm9tIHRoZSBjb3JyZWN0IHZhbHVlIGV2ZW4gaWYgYW5pbWF0aW9uIGlzIGluIHByb2dyZXNzXG4gICAgICAgICAgICBjb25zdCBjdXJyZW50VmFsdWUgPSB0aGlzLmxhc3RBbmltYXRpb25UYXJnZXQ7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRWYWx1ZSA9IE1hdGgubWF4KDAsIHRoaXMuYmxvY2tlZENvdW50KTtcbiAgICAgICAgICAgIHRoaXMuYW5pbWF0ZUNvdW50ZXIoY291bnRlckVsZW1lbnQsIGN1cnJlbnRWYWx1ZSwgdGFyZ2V0VmFsdWUpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9WSVNJQkxFKTtcbiAgICAgICAgdGhpcy5yZXNldE5vdGlmaWNhdGlvblRpbWVvdXQoKTtcbiAgICAgICAgdGhpcy5yZXNldEZhZGVUaW1lb3V0KCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhpZGUgdGhlIG5vdGlmaWNhdGlvblxuICAgICAqL1xuICAgIGhpZGUoKSB7XG4gICAgICAgIGlmICghdGhpcy5ub3RpZmljYXRpb25FbGVtZW50KVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAvLyBDYW5jZWwgYW55IG9uZ29pbmcgYW5pbWF0aW9uIGltbWVkaWF0ZWx5XG4gICAgICAgIGlmICh0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSkge1xuICAgICAgICAgICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5jb3VudGVyQW5pbWF0aW9uRnJhbWUpO1xuICAgICAgICAgICAgdGhpcy5jb3VudGVyQW5pbWF0aW9uRnJhbWUgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIFJlc2V0IGFuaW1hdGlvbiB0cmFja2luZ1xuICAgICAgICB0aGlzLmxhc3RBbmltYXRpb25UYXJnZXQgPSAwO1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LmFkZChDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fSElESU5HKTtcbiAgICAgICAgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX1ZJU0lCTEUpO1xuICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgJiYgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LnBhcmVudE5vZGUpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQucGFyZW50Tm9kZS5yZW1vdmVDaGlsZCh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50ID0gbnVsbDtcbiAgICAgICAgfSwgNTAwKTtcbiAgICAgICAgdGhpcy5jbGVhclRpbWVvdXRzKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFVwZGF0ZSBibG9ja2VkIGNvdW50IGFuZCBzaG93IG5vdGlmaWNhdGlvblxuICAgICAqL1xuICAgIGluY3JlbWVudEJsb2NrZWRDb3VudChkZWx0YSkge1xuICAgICAgICAvLyBWYWxpZGF0ZSBkZWx0YSBpcyBhIHBvc2l0aXZlIGludGVnZXJcbiAgICAgICAgY29uc3QgdmFsaWREZWx0YSA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoZGVsdGEpIHx8IDApO1xuICAgICAgICBpZiAodmFsaWREZWx0YSA9PT0gMClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3Qgb2xkQ291bnQgPSB0aGlzLmJsb2NrZWRDb3VudDtcbiAgICAgICAgdGhpcy5ibG9ja2VkQ291bnQgPSBNYXRoLm1heCgwLCB0aGlzLmJsb2NrZWRDb3VudCArIHZhbGlkRGVsdGEpO1xuICAgICAgICBpZiAodGhpcy5lbmFibGVkKSB7XG4gICAgICAgICAgICB0aGlzLnNob3codmFsaWREZWx0YSwgb2xkQ291bnQpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENyZWF0ZSBub3RpZmljYXRpb24gRE9NIGVsZW1lbnRcbiAgICAgKi9cbiAgICBjcmVhdGVOb3RpZmljYXRpb25FbGVtZW50KCkge1xuICAgICAgICBjb25zdCBub3RpZmljYXRpb24gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgbm90aWZpY2F0aW9uLmNsYXNzTmFtZSA9IENTU19DTEFTU0VTLk5PVElGSUNBVElPTjtcbiAgICAgICAgbm90aWZpY2F0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oaWRlKCkpO1xuICAgICAgICBub3RpZmljYXRpb24uYWRkRXZlbnRMaXN0ZW5lcignbW91c2VvdmVyJywgKCkgPT4gdGhpcy5oaWRlKCkpO1xuICAgICAgICBjb25zdCBjb250ZW50ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGNvbnRlbnQuY2xhc3NOYW1lID0gJ3RvcGF6LW5vdGlmaWNhdGlvbi1jb250ZW50JztcbiAgICAgICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgdGl0bGUuY2xhc3NOYW1lID0gJ3RvcGF6LW5vdGlmaWNhdGlvbi10aXRsZSc7XG4gICAgICAgIHRpdGxlLmlubmVySFRNTCA9ICc8c3BhbiBjbGFzcz1cInRvcGF6LW5vdGlmaWNhdGlvbi1jb3VudGVyXCI+MDwvc3Bhbj4gaXRlbXMgcmVtb3ZlZCc7XG4gICAgICAgIGNvbnRlbnQuYXBwZW5kQ2hpbGQodGl0bGUpO1xuICAgICAgICBub3RpZmljYXRpb24uYXBwZW5kQ2hpbGQoY29udGVudCk7XG4gICAgICAgIHJldHVybiBub3RpZmljYXRpb247XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEFuaW1hdGUgY291bnRlciBmcm9tIHN0YXJ0IHRvIGVuZCB2YWx1ZVxuICAgICAqL1xuICAgIGFuaW1hdGVDb3VudGVyKGVsZW1lbnQsIHN0YXJ0VmFsdWUsIGVuZFZhbHVlKSB7XG4gICAgICAgIGlmICh0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSkge1xuICAgICAgICAgICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5jb3VudGVyQW5pbWF0aW9uRnJhbWUpO1xuICAgICAgICAgICAgdGhpcy5jb3VudGVyQW5pbWF0aW9uRnJhbWUgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIFRyYWNrIHRoZSB0YXJnZXQgdmFsdWUgZm9yIGZ1dHVyZSBhbmltYXRpb25zXG4gICAgICAgIHRoaXMubGFzdEFuaW1hdGlvblRhcmdldCA9IGVuZFZhbHVlO1xuICAgICAgICBpZiAoc3RhcnRWYWx1ZSA9PT0gZW5kVmFsdWUpIHtcbiAgICAgICAgICAgIGVsZW1lbnQudGV4dENvbnRlbnQgPSBlbmRWYWx1ZS50b1N0cmluZygpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGluY3JlbWVudFNpemUgPSBNYXRoLmFicyhlbmRWYWx1ZSAtIHN0YXJ0VmFsdWUpO1xuICAgICAgICBjb25zdCBkdXJhdGlvbiA9IGluY3JlbWVudFNpemUgPD0gMyA/IFRJTUlOR1MuQ09VTlRFUl9BTklNQVRJT05fU0hPUlQgOiBUSU1JTkdTLkNPVU5URVJfQU5JTUFUSU9OX0xPTkc7XG4gICAgICAgIGNvbnN0IHN0YXJ0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgICBjb25zdCB1cGRhdGVDb3VudGVyID0gKGN1cnJlbnRUaW1lKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBlbGFwc2VkID0gY3VycmVudFRpbWUgLSBzdGFydFRpbWU7XG4gICAgICAgICAgICBjb25zdCBwcm9ncmVzcyA9IE1hdGgubWluKGVsYXBzZWQgLyBkdXJhdGlvbiwgMSk7XG4gICAgICAgICAgICBjb25zdCBlYXNlZFByb2dyZXNzID0gaW5jcmVtZW50U2l6ZSA8PSAzXG4gICAgICAgICAgICAgICAgPyAxIC0gTWF0aC5wb3coMSAtIHByb2dyZXNzLCAyKVxuICAgICAgICAgICAgICAgIDogMSAtIE1hdGgucG93KDEgLSBwcm9ncmVzcywgMyk7XG4gICAgICAgICAgICBjb25zdCBwcmV2VmFsdWUgPSBwYXJzZUludChlbGVtZW50LnRleHRDb250ZW50IHx8ICcwJykgfHwgMDtcbiAgICAgICAgICAgIGNvbnN0IGN1cnJlbnRWYWx1ZSA9IE1hdGgucm91bmQoc3RhcnRWYWx1ZSArIChlbmRWYWx1ZSAtIHN0YXJ0VmFsdWUpICogZWFzZWRQcm9ncmVzcyk7XG4gICAgICAgICAgICBpZiAoY3VycmVudFZhbHVlICE9PSBwcmV2VmFsdWUgJiYgY3VycmVudFZhbHVlICE9PSBzdGFydFZhbHVlKSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9DT1VOVEVSX1BPUCk7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS50cmFuc2Zvcm0gPSAnc2NhbGUoMS40KSc7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5jb2xvciA9ICcjZmZiNzRkJztcbiAgICAgICAgICAgICAgICB2b2lkIGVsZW1lbnQub2Zmc2V0V2lkdGg7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9DT1VOVEVSX1BPUCk7XG4gICAgICAgICAgICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChlbGVtZW50ICYmIGRvY3VtZW50LmNvbnRhaW5zKGVsZW1lbnQpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLnRyYW5zZm9ybSA9ICcnO1xuICAgICAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5jb2xvciA9ICcnO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSwgNjAwKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsZW1lbnQudGV4dENvbnRlbnQgPSBjdXJyZW50VmFsdWUudG9TdHJpbmcoKTtcbiAgICAgICAgICAgIGlmIChwcm9ncmVzcyA8IDEpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh1cGRhdGVDb3VudGVyKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQudGV4dENvbnRlbnQgPSBlbmRWYWx1ZS50b1N0cmluZygpO1xuICAgICAgICAgICAgICAgIHRoaXMuY291bnRlckFuaW1hdGlvbkZyYW1lID0gbnVsbDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5jb3VudGVyQW5pbWF0aW9uRnJhbWUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodXBkYXRlQ291bnRlcik7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFJlc2V0IG5vdGlmaWNhdGlvbiBkaXNwbGF5IHRpbWVvdXRcbiAgICAgKi9cbiAgICByZXNldE5vdGlmaWNhdGlvblRpbWVvdXQoKSB7XG4gICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQpO1xuICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25UaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGUoKTtcbiAgICAgICAgICAgIC8vIFJlc2V0IHRoZSBjb3VudGVyIGFmdGVyIGF1dG8taGlkZSBzbyBuZXh0IG5vdGlmaWNhdGlvbiBzdGFydHMgZnJlc2hcbiAgICAgICAgICAgIHRoaXMuYmxvY2tlZENvdW50ID0gMDtcbiAgICAgICAgICAgIHRoaXMubGFzdEFuaW1hdGlvblRhcmdldCA9IDA7XG4gICAgICAgIH0sIFRJTUlOR1MuTk9USUZJQ0FUSU9OX0RJU1BMQVkpO1xuICAgICAgICB0aGlzLnJlc2V0RmFkZVRpbWVvdXQoKTtcbiAgICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCAmJlxuICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LmNsYXNzTGlzdC5jb250YWlucyhDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fRkFERUQpKSB7XG4gICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZShDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fRkFERUQpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFJlc2V0IGZhZGUgdGltZW91dFxuICAgICAqL1xuICAgIHJlc2V0RmFkZVRpbWVvdXQoKSB7XG4gICAgICAgIGlmICh0aGlzLmZhZGVUaW1lb3V0KSB7XG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy5mYWRlVGltZW91dCk7XG4gICAgICAgICAgICB0aGlzLmZhZGVUaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5ub3RpZmljYXRpb25FbGVtZW50ICYmXG4gICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LmNvbnRhaW5zKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9GQURFRCkpIHtcbiAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9GQURFRCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5mYWRlVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LmFkZChDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fRkFERUQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9LCBUSU1JTkdTLk5PVElGSUNBVElPTl9GQURFKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2hvdyBlcnJvciBub3RpZmljYXRpb24gd2l0aCBtZXNzYWdlXG4gICAgICovXG4gICAgc2hvd0Vycm9yKGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlID0gJ2dlbmVyYWwnKSB7XG4gICAgICAgIGlmICghdGhpcy5lbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAvLyBIaWRlIGFueSBleGlzdGluZyBub3RpZmljYXRpb24gZmlyc3RcbiAgICAgICAgdGhpcy5oaWRlKCk7XG4gICAgICAgIC8vIENyZWF0ZSBlcnJvciBub3RpZmljYXRpb24gZWxlbWVudFxuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgPSB0aGlzLmNyZWF0ZUVycm9yTm90aWZpY2F0aW9uRWxlbWVudChlcnJvck1lc3NhZ2UsIGVycm9yVHlwZSk7XG4gICAgICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQodGhpcy5ub3RpZmljYXRpb25FbGVtZW50KTtcbiAgICAgICAgLy8gVHJpZ2dlciBhbmltYXRpb24gYWZ0ZXIgRE9NIGluc2VydGlvblxuICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LmFkZChDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fVklTSUJMRSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0sIDEwKTtcbiAgICAgICAgLy8gU2V0IGxvbmdlciB0aW1lb3V0IGZvciBlcnJvciBtZXNzYWdlc1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGUoKTtcbiAgICAgICAgfSwgVElNSU5HUy5OT1RJRklDQVRJT05fRElTUExBWSAqIDIpOyAvLyBEb3VibGUgdGhlIG5vcm1hbCBkaXNwbGF5IHRpbWUgZm9yIGVycm9yc1xuICAgICAgICB0aGlzLnJlc2V0RmFkZVRpbWVvdXQoKTtcbiAgICB9XG4gICAgY3JlYXRlRXJyb3JOb3RpZmljYXRpb25FbGVtZW50KGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlKSB7XG4gICAgICAgIGNvbnN0IG5vdGlmaWNhdGlvbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBub3RpZmljYXRpb24uY2xhc3NOYW1lID0gYCR7Q1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OfSAke0NTU19DTEFTU0VTLk5PVElGSUNBVElPTl9FUlJPUn1gO1xuICAgICAgICBub3RpZmljYXRpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhpZGUoKSk7XG4gICAgICAgIG5vdGlmaWNhdGlvbi5hZGRFdmVudExpc3RlbmVyKCdtb3VzZW92ZXInLCAoKSA9PiB0aGlzLmhpZGUoKSk7XG4gICAgICAgIGNvbnN0IGNvbnRlbnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgY29udGVudC5jbGFzc05hbWUgPSAndG9wYXotbm90aWZpY2F0aW9uLWNvbnRlbnQnO1xuICAgICAgICBjb25zdCB0aXRsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICB0aXRsZS5jbGFzc05hbWUgPSBgdG9wYXotbm90aWZpY2F0aW9uLXRpdGxlICR7Q1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0VSUk9SX1RJVExFfWA7XG4gICAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gJ1RvcGF6IEVycm9yJztcbiAgICAgICAgY29uc3QgbWVzc2FnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBtZXNzYWdlLmNsYXNzTmFtZSA9IENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9FUlJPUl9NRVNTQUdFO1xuICAgICAgICBtZXNzYWdlLnRleHRDb250ZW50ID0gZXJyb3JNZXNzYWdlO1xuICAgICAgICBjb250ZW50LmFwcGVuZENoaWxkKHRpdGxlKTtcbiAgICAgICAgY29udGVudC5hcHBlbmRDaGlsZChtZXNzYWdlKTtcbiAgICAgICAgbm90aWZpY2F0aW9uLmFwcGVuZENoaWxkKGNvbnRlbnQpO1xuICAgICAgICByZXR1cm4gbm90aWZpY2F0aW9uO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDbGVhciBhbGwgdGltZW91dHNcbiAgICAgKi9cbiAgICBjbGVhclRpbWVvdXRzKCkge1xuICAgICAgICBpZiAodGhpcy5ub3RpZmljYXRpb25UaW1lb3V0KSB7XG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy5ub3RpZmljYXRpb25UaW1lb3V0KTtcbiAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uVGltZW91dCA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuZmFkZVRpbWVvdXQpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLmZhZGVUaW1lb3V0KTtcbiAgICAgICAgICAgIHRoaXMuZmFkZVRpbWVvdXQgPSBudWxsO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFNldCB3aGV0aGVyIG5vdGlmaWNhdGlvbnMgYXJlIGVuYWJsZWRcbiAgICAgKi9cbiAgICBzZXRFbmFibGVkKGVuYWJsZWQpIHtcbiAgICAgICAgdGhpcy5lbmFibGVkID0gZW5hYmxlZDtcbiAgICAgICAgaWYgKCFlbmFibGVkKSB7XG4gICAgICAgICAgICB0aGlzLmhpZGUoKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBEZXN0cm95IG5vdGlmaWNhdGlvbiBtYW5hZ2VyXG4gICAgICovXG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5oaWRlKCk7XG4gICAgICAgIHRoaXMuY2xlYXJUaW1lb3V0cygpO1xuICAgIH1cbn1cbiIsIi8vIC0tLSBNZXNzYWdlIFR5cGVzIC0tLVxuZXhwb3J0IGNvbnN0IE1FU1NBR0VfVFlQRVMgPSB7XG4gICAgLy8gQ29yZSBleHRlbnNpb24gY29udHJvbFxuICAgIEVYVEVOU0lPTl9UT0dHTEVEOiBcIkVYVEVOU0lPTl9UT0dHTEVEXCIsXG4gICAgRElTQUJMRTogXCJESVNBQkxFXCIsXG4gICAgRU5BQkxFOiBcIkVOQUJMRVwiLFxuICAgIC8vIEdyaWQgYW5hbHlzaXMgZmxvd1xuICAgIEFOQUxZWkVfR1JJRF9TVFJVQ1RVUkU6IFwiQU5BTFlaRV9HUklEX1NUUlVDVFVSRVwiLFxuICAgIENIRUNLX0FOQUxZU0lTX1JFUVVJUkVEOiBcIkNIRUNLX0FOQUxZU0lTX1JFUVVJUkVEXCIsXG4gICAgSElERV9HUklEX0NISUxEUkVOOiBcIkhJREVfR1JJRF9DSElMRFJFTlwiLFxuICAgIC8vIENvbnRlbnQgbWFuYWdlbWVudFxuICAgIENPTlRFTlRfQkxPQ0tFRDogXCJDT05URU5UX0JMT0NLRURcIixcbiAgICBHUklEX0NISUxEUkVOX0JMT0NLRUQ6IFwiR1JJRF9DSElMRFJFTl9CTE9DS0VEXCIsXG4gICAgU1RPUF9PQlNFUlZJTkc6IFwiU1RPUF9PQlNFUlZJTkdcIixcbiAgICBVTkhJREVfRUxFTUVOVDogXCJVTkhJREVfRUxFTUVOVFwiLFxuICAgIFJFU1RPUkVfQUxMX0VMRU1FTlRTOiBcIlJFU1RPUkVfQUxMX0VMRU1FTlRTXCIsXG4gICAgR0VUX0hJRERFTl9FTEVNRU5UUzogXCJHRVRfSElEREVOX0VMRU1FTlRTXCIsXG4gICAgLy8gU2V0dGluZ3MgbWFuYWdlbWVudCAoU2ltcGxlIE1vZGUgVUkpXG4gICAgR0VUX1NJVEVfU0VUVElOR1M6IFwiR0VUX1NJVEVfU0VUVElOR1NcIixcbiAgICBVUERBVEVfQ1VTVE9NX0xJU1RTOiBcIlVQREFURV9DVVNUT01fTElTVFNcIixcbiAgICBHRVRfQ09ORklHOiBcIkdFVF9DT05GSUdcIixcbiAgICBHRVRfVE9BU1RfRU5BQkxFRDogXCJHRVRfVE9BU1RfRU5BQkxFRFwiLFxuICAgIEdFVF9VU0VSX1NFVFRJTkdTOiBcIkdFVF9VU0VSX1NFVFRJTkdTXCIsXG4gICAgVVBEQVRFX1VTRVJfU0VUVElOR1M6IFwiVVBEQVRFX1VTRVJfU0VUVElOR1NcIixcbiAgICBHRVRfRVhURU5TSU9OX1NUQVRFOiBcIkdFVF9FWFRFTlNJT05fU1RBVEVcIixcbiAgICBHRVRfQkxPQ0tfU1RBVFM6IFwiR0VUX0JMT0NLX1NUQVRTXCIsXG4gICAgLy8gTmF2aWdhdGlvblxuICAgIFVSTF9DSEFOR0VEOiBcIlVSTF9DSEFOR0VEXCIsXG4gICAgLy8gQ29tbXVuaWNhdGlvblxuICAgIFBPUFVQX09QRU5FRDogXCJQT1BVUF9PUEVORURcIixcbiAgICAvLyBFcnJvciBoYW5kbGluZ1xuICAgIEVSUk9SOiBcIkVSUk9SXCIsXG59O1xuLy8gLS0tIEludGVybmFsIEV2ZW50IEJ1cyBFdmVudHMgLS0tXG5leHBvcnQgY29uc3QgRVZFTlRTID0ge1xuICAgIC8vIENvbmZpZ3VyYXRpb24gZXZlbnRzXG4gICAgQ09ORklHX1VQREFURUQ6ICdjb25maWc6dXBkYXRlZCcsXG4gICAgQ09ORklHX1JFU0VUOiAnY29uZmlnOnJlc2V0JyxcbiAgICAvLyBHcmlkIGV2ZW50c1xuICAgIEdSSURTX0RFVEVDVEVEOiAnZ3JpZHM6ZGV0ZWN0ZWQnLFxuICAgIEdSSURTX1VQREFURUQ6ICdncmlkczp1cGRhdGVkJyxcbiAgICBHUklEX0NISUxEUkVOX0hJRERFTjogJ2dyaWRzOmNoaWxkcmVuLWhpZGRlbicsXG4gICAgLy8gRE9NIGV2ZW50c1xuICAgIERPTV9NVVRBVEVEOiAnZG9tOm11dGF0ZWQnLFxuICAgIERPTV9SRUFEWTogJ2RvbTpyZWFkeScsXG4gICAgLy8gTmF2aWdhdGlvbiBldmVudHNcbiAgICBOQVZJR0FUSU9OX1NUQVJUOiAnbmF2aWdhdGlvbjpzdGFydCcsXG4gICAgTkFWSUdBVElPTl9DT01QTEVURTogJ25hdmlnYXRpb246Y29tcGxldGUnLFxuICAgIC8vIEV4dGVuc2lvbiBzdGF0ZSBldmVudHNcbiAgICBFWFRFTlNJT05fRU5BQkxFRDogJ2V4dGVuc2lvbjplbmFibGVkJyxcbiAgICBFWFRFTlNJT05fRElTQUJMRUQ6ICdleHRlbnNpb246ZGlzYWJsZWQnLFxuICAgIC8vIEFuYWx5c2lzIGV2ZW50c1xuICAgIEFOQUxZU0lTX1JFUVVFU1RFRDogJ2FuYWx5c2lzOnJlcXVlc3RlZCcsXG4gICAgQU5BTFlTSVNfQ09NUExFVEU6ICdhbmFseXNpczpjb21wbGV0ZScsXG4gICAgLy8gVUkgZXZlbnRzXG4gICAgTk9USUZJQ0FUSU9OX1NIT1c6ICdub3RpZmljYXRpb246c2hvdycsXG4gICAgTk9USUZJQ0FUSU9OX1VQREFURTogJ25vdGlmaWNhdGlvbjp1cGRhdGUnLFxuICAgIE5PVElGSUNBVElPTl9ISURFOiAnbm90aWZpY2F0aW9uOmhpZGUnLFxuICAgIC8vIE1lc3NhZ2UgZXZlbnRzXG4gICAgTUVTU0FHRV9SRUNFSVZFRDogJ21lc3NhZ2U6cmVjZWl2ZWQnLFxuICAgIE1FU1NBR0VfU0VOVDogJ21lc3NhZ2U6c2VudCcsXG4gICAgLy8gQmFja2dyb3VuZC1zcGVjaWZpYyBldmVudHNcbiAgICBTVEFURV9DSEFOR0VEOiAnc3RhdGU6Y2hhbmdlZCcsXG59O1xuLy8gLS0tIFVJIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBISURJTkdfTUVUSE9EUyA9IHtcbiAgICBESVNQTEFZOiBcImRpc3BsYXlcIixcbiAgICBIRUlHSFQ6IFwiaGVpZ2h0XCIsXG4gICAgSElHSExJR0hUSU5HOiBcImhpZ2hsaWdodGluZ1wiXG59O1xuZXhwb3J0IGNvbnN0IENTU19DTEFTU0VTID0ge1xuICAgIEJMVVJSRUQ6IFwidG9wYXotZWxlbWVudC1ibHVycmVkXCIsXG4gICAgQ09MTEFQU0VEOiBcInRvcGF6LWNvbGxhcHNlZC1lbGVtZW50XCIsXG4gICAgSElESU5HX0FOSU1BVElPTjogXCJ0b3Bhei1oaWRpbmctYW5pbWF0aW9uXCIsXG4gICAgSU5TVEFOVF9ISURFOiBcInRvcGF6LWluc3RhbnQtaGlkZVwiLFxuICAgIE5PVElGSUNBVElPTjogXCJ0b3Bhei1ub3RpZmljYXRpb25cIixcbiAgICBOT1RJRklDQVRJT05fVklTSUJMRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tdmlzaWJsZVwiLFxuICAgIE5PVElGSUNBVElPTl9ISURJTkc6IFwidG9wYXotbm90aWZpY2F0aW9uLWhpZGluZ1wiLFxuICAgIE5PVElGSUNBVElPTl9GQURFRDogXCJ0b3Bhei1ub3RpZmljYXRpb24tZmFkZWRcIixcbiAgICBOT1RJRklDQVRJT05fQ09VTlRFUl9QT1A6IFwidG9wYXotbm90aWZpY2F0aW9uLWNvdW50ZXItcG9wXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvclwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9USVRMRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3ItdGl0bGVcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1JfTUVTU0FHRTogXCJ0b3Bhei1ub3RpZmljYXRpb24tZXJyb3ItbWVzc2FnZVwiXG59O1xuZXhwb3J0IGNvbnN0IERBVEFfQVRUUklCVVRFUyA9IHtcbiAgICBCTFVSX0lEOiBcImRhdGEtdG9wYXotYmx1ci1pZFwiLFxuICAgIFNUQVRFOiBcImRhdGEtdG9wYXotc3RhdGVcIlxufTtcbmV4cG9ydCBjb25zdCBFTEVNRU5UX1NUQVRFUyA9IHtcbiAgICBISURERU46IFwiaGlkZGVuXCIsXG4gICAgRkxBR0dFRDogXCJmbGFnZ2VkXCJcbn07XG4vLyAtLS0gVGltaW5nIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBUSU1JTkdTID0ge1xuICAgIE1VVEFUSU9OX0RFQk9VTkNFOiA1MDAsXG4gICAgQU5BTFlTSVNfVElNRU9VVDogMzAwMCxcbiAgICBOT1RJRklDQVRJT05fRElTUExBWTogNTAwMCxcbiAgICBOT1RJRklDQVRJT05fRkFERTogMjUwMCxcbiAgICBDT1VOVEVSX0FOSU1BVElPTl9TSE9SVDogNDAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX0xPTkc6IDgwMFxufTtcbi8vIC0tLSBHcmlkIERldGVjdGlvbiBDb25zdGFudHMgLS0tXG5leHBvcnQgY29uc3QgR1JJRF9WQUxJREFUSU9OID0ge1xuICAgIE1JTl9DSElMRFJFTjogMixcbiAgICBNSU5fVEVYVF9MRU5HVEg6IDEwLFxuICAgIE1JTl9TSU1JTEFSX0lURU1TOiAzLFxuICAgIE1BWF9DQVJEX0RFUFRIOiAxNSxcbiAgICBDTFVTVEVSX1NDT1JFX0NBUDogMTAsXG4gICAgVklFV1BPUlRfV0lEVEhfVEhSRVNIT0xEOiAwLjlcbn07XG4vLyAtLS0gRE9NIEVsZW1lbnRzIHRvIElnbm9yZSAtLS1cbmV4cG9ydCBjb25zdCBIQVJEQ09ERURfVEFHU19UT19JR05PUkUgPSBuZXcgU2V0KFtcbiAgICBcIlNDUklQVFwiLCBcIlNUWUxFXCIsIFwiTElOS1wiLCBcIk5PU0NSSVBUXCIsIFwiTUVUQVwiLCBcIlRJVExFXCJcbl0pO1xuZXhwb3J0IGNvbnN0IFNJTVBMRV9DT05URU5UX1RBR1MgPSBuZXcgU2V0KFtcbiAgICBcIlBcIiwgXCJTUEFOXCIsIFwiQVwiLCBcIkxJXCIsIFwiSDFcIiwgXCJIMlwiLCBcIkgzXCIsIFwiSDRcIiwgXCJINVwiLCBcIkg2XCIsXG4gICAgXCJFTVwiLCBcIlNUUk9OR1wiLCBcIklcIiwgXCJCXCIsIFwiVVwiLCBcIlNVQlwiLCBcIlNVUFwiLCBcIkNPREVcIiwgXCJJTUdcIlxuXSk7XG4vLyAtLS0gU3RvcmFnZSBLZXlzIC0tLVxuZXhwb3J0IGNvbnN0IFNUT1JBR0VfS0VZUyA9IHtcbiAgICBFWFRFTlNJT05fRU5BQkxFRDogXCJ0b3Bhel9leHRlbnNpb25FbmFibGVkXCIsXG4gICAgUFJPRklMRVM6IFwidG9wYXpfcHJvZmlsZXNcIixcbiAgICBWRVJTSU9OOiBcInRvcGF6X3ZlcnNpb25cIixcbn07XG4vLyAtLS0gRGVmYXVsdCBQcm9maWxlcyAtLS1cbmV4cG9ydCBjb25zdCBERUZBVUxUX1BST0ZJTEVTID0gW1xuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiWW91VHViZSBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiY2xpY2tiYWl0XCIsIFwic2hvcnRzXCIsIFwieW91dHViZSBzaG9ydHNcIiwgXCJkcmFtYVwiLCBcInByYW5rc1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ5b3V0dWJlLmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiVHdpdHRlciBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wicG9saXRpY3NcIiwgXCJkcmFtYVwiLCBcIm91dHJhZ2VcIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1widHdpdHRlci5jb21cIiwgXCJ4LmNvbVwiXSxcbiAgICB9LFxuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiTGlua2VkSW4gRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImluZmx1ZW5jZXJcIiwgXCJ0aG91Z2h0IGxlYWRlclwiLCBcImh1bWJsZSBicmFnXCIsIFwic2VsZi1wcm9tb3Rpb25cIl0sXG4gICAgICAgIGN1c3RvbVdoaXRlbGlzdDogW10sXG4gICAgICAgIGN1c3RvbUJsYWNrbGlzdDogW10sXG4gICAgICAgIGFsbG93ZWRXZWJzaXRlczogW1wibGlua2VkaW4uY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJSZWRkaXQgRGVmYXVsdFwiLFxuICAgICAgICBpc0VuYWJsZWQ6IHRydWUsXG4gICAgICAgIGlzRGVmYXVsdDogdHJ1ZSxcbiAgICAgICAgd2hpdGVsaXN0VGFnczogW10sXG4gICAgICAgIGJsYWNrbGlzdFRhZ3M6IFtcImRyYW1hXCIsIFwicmFudFwiLCBcInVucG9wdWxhciBvcGluaW9uXCIsIFwibnNmd1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJyZWRkaXQuY29tXCJdLFxuICAgIH0sXG5dO1xuIiwiLy8gVGhlIG1vZHVsZSBjYWNoZVxudmFyIF9fd2VicGFja19tb2R1bGVfY2FjaGVfXyA9IHt9O1xuXG4vLyBUaGUgcmVxdWlyZSBmdW5jdGlvblxuZnVuY3Rpb24gX193ZWJwYWNrX3JlcXVpcmVfXyhtb2R1bGVJZCkge1xuXHQvLyBDaGVjayBpZiBtb2R1bGUgaXMgaW4gY2FjaGVcblx0dmFyIGNhY2hlZE1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF07XG5cdGlmIChjYWNoZWRNb2R1bGUgIT09IHVuZGVmaW5lZCkge1xuXHRcdHJldHVybiBjYWNoZWRNb2R1bGUuZXhwb3J0cztcblx0fVxuXHQvLyBDcmVhdGUgYSBuZXcgbW9kdWxlIChhbmQgcHV0IGl0IGludG8gdGhlIGNhY2hlKVxuXHR2YXIgbW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXSA9IHtcblx0XHQvLyBubyBtb2R1bGUuaWQgbmVlZGVkXG5cdFx0Ly8gbm8gbW9kdWxlLmxvYWRlZCBuZWVkZWRcblx0XHRleHBvcnRzOiB7fVxuXHR9O1xuXG5cdC8vIEV4ZWN1dGUgdGhlIG1vZHVsZSBmdW5jdGlvblxuXHRfX3dlYnBhY2tfbW9kdWxlc19fW21vZHVsZUlkXShtb2R1bGUsIG1vZHVsZS5leHBvcnRzLCBfX3dlYnBhY2tfcmVxdWlyZV9fKTtcblxuXHQvLyBSZXR1cm4gdGhlIGV4cG9ydHMgb2YgdGhlIG1vZHVsZVxuXHRyZXR1cm4gbW9kdWxlLmV4cG9ydHM7XG59XG5cbiIsIi8vIGRlZmluZSBnZXR0ZXIgZnVuY3Rpb25zIGZvciBoYXJtb255IGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uZCA9IChleHBvcnRzLCBkZWZpbml0aW9uKSA9PiB7XG5cdGZvcih2YXIga2V5IGluIGRlZmluaXRpb24pIHtcblx0XHRpZihfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZGVmaW5pdGlvbiwga2V5KSAmJiAhX193ZWJwYWNrX3JlcXVpcmVfXy5vKGV4cG9ydHMsIGtleSkpIHtcblx0XHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBrZXksIHsgZW51bWVyYWJsZTogdHJ1ZSwgZ2V0OiBkZWZpbml0aW9uW2tleV0gfSk7XG5cdFx0fVxuXHR9XG59OyIsIl9fd2VicGFja19yZXF1aXJlX18ubyA9IChvYmosIHByb3ApID0+IChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwob2JqLCBwcm9wKSkiLCIvLyBkZWZpbmUgX19lc01vZHVsZSBvbiBleHBvcnRzXG5fX3dlYnBhY2tfcmVxdWlyZV9fLnIgPSAoZXhwb3J0cykgPT4ge1xuXHRpZih0eXBlb2YgU3ltYm9sICE9PSAndW5kZWZpbmVkJyAmJiBTeW1ib2wudG9TdHJpbmdUYWcpIHtcblx0XHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywgU3ltYm9sLnRvU3RyaW5nVGFnLCB7IHZhbHVlOiAnTW9kdWxlJyB9KTtcblx0fVxuXHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywgJ19fZXNNb2R1bGUnLCB7IHZhbHVlOiB0cnVlIH0pO1xufTsiLCJpbXBvcnQgeyBFeHRlbnNpb25Db250cm9sbGVyIH0gZnJvbSAnLi9jb3JlL0V4dGVuc2lvbkNvbnRyb2xsZXInO1xuZnVuY3Rpb24gbG9hZENTUygpIHtcbiAgICBjb25zdCBsaW5rID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudChcImxpbmtcIik7XG4gICAgbGluay5yZWwgPSBcInN0eWxlc2hlZXRcIjtcbiAgICBsaW5rLnR5cGUgPSBcInRleHQvY3NzXCI7XG4gICAgbGluay5ocmVmID0gY2hyb21lLnJ1bnRpbWUuZ2V0VVJMKFwiY29udGVudC9jb250ZW50LmNzc1wiKTtcbiAgICBkb2N1bWVudC5oZWFkLmFwcGVuZENoaWxkKGxpbmspO1xufVxuZnVuY3Rpb24gaXNQYWdlUmVhZHkoKSB7XG4gICAgcmV0dXJuIGRvY3VtZW50LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ3Zpc2libGUnICYmXG4gICAgICAgICFkb2N1bWVudC5oaWRkZW4gJiZcbiAgICAgICAgd2luZG93LmxvY2F0aW9uLmhyZWYgIT09ICdjaHJvbWU6Ly9uZXd0YWIvJyAmJlxuICAgICAgICB3aW5kb3cubG9jYXRpb24uaHJlZiAhPT0gJ2Fib3V0OmJsYW5rJztcbn1cbmZ1bmN0aW9uIGluaXRpYWxpemUoKSB7XG4gICAgY29uc3QgYWxsb3dlZFdlYnNpdGVzID0gW1xuICAgICAgICAneW91dHViZS5jb20nLFxuICAgICAgICAnd3d3LnlvdXR1YmUuY29tJyxcbiAgICAgICAgJ20ueW91dHViZS5jb20nLFxuICAgICAgICAneC5jb20nLFxuICAgICAgICAndHdpdHRlci5jb20nLFxuICAgICAgICAnbGlua2VkaW4uY29tJyxcbiAgICAgICAgJ3JlZGRpdC5jb20nXG4gICAgXTtcbiAgICBmdW5jdGlvbiBpc0FsbG93ZWRXZWJzaXRlKCkge1xuICAgICAgICBjb25zdCBjdXJyZW50SG9zdG5hbWUgPSB3aW5kb3cubG9jYXRpb24uaG9zdG5hbWUudG9Mb3dlckNhc2UoKTtcbiAgICAgICAgY29uc3QgaXNBbGxvd2VkID0gYWxsb3dlZFdlYnNpdGVzLnNvbWUoYWxsb3dlZFNpdGUgPT4gY3VycmVudEhvc3RuYW1lID09PSBhbGxvd2VkU2l0ZSB8fCBjdXJyZW50SG9zdG5hbWUuZW5kc1dpdGgoJy4nICsgYWxsb3dlZFNpdGUpKTtcbiAgICAgICAgcmV0dXJuIGlzQWxsb3dlZDtcbiAgICB9XG4gICAgaWYgKCFpc0FsbG93ZWRXZWJzaXRlKCkpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBsb2FkQ1NTKCk7XG4gICAgY29uc3QgY29udHJvbGxlciA9IG5ldyBFeHRlbnNpb25Db250cm9sbGVyKCk7XG4gICAgLy8gRXhwb3NlIGNvbnRyb2xsZXIgZm9yIGRlYnVnZ2luZyAob3B0aW9uYWwpXG4gICAgd2luZG93Ll9fdG9wYXpDb250cm9sbGVyID0gY29udHJvbGxlcjtcbiAgICBhc3luYyBmdW5jdGlvbiBoYW5kbGVJbml0aWFsRXh0cmFjdGlvbigpIHtcbiAgICAgICAgaWYgKGlzUGFnZVJlYWR5KCkpIHtcbiAgICAgICAgICAgIGF3YWl0IGNvbnRyb2xsZXIuZW5hYmxlKCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndmlzaWJpbGl0eWNoYW5nZScsIGZ1bmN0aW9uIG9uVmlzaWJpbGl0eUNoYW5nZSgpIHtcbiAgICAgICAgICAgIGlmIChpc1BhZ2VSZWFkeSgpKSB7XG4gICAgICAgICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndmlzaWJpbGl0eWNoYW5nZScsIG9uVmlzaWJpbGl0eUNoYW5nZSk7XG4gICAgICAgICAgICAgICAgY29udHJvbGxlci5lbmFibGUoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuICAgIC8vIFN0YXJ0IHdoZW4gRE9NIGlzIHJlYWR5XG4gICAgaWYgKGRvY3VtZW50LnJlYWR5U3RhdGUgPT09IFwibG9hZGluZ1wiKSB7XG4gICAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoXCJET01Db250ZW50TG9hZGVkXCIsICgpID0+IHtcbiAgICAgICAgICAgIGhhbmRsZUluaXRpYWxFeHRyYWN0aW9uKCk7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBlbHNlIHtcbiAgICAgICAgaGFuZGxlSW5pdGlhbEV4dHJhY3Rpb24oKTtcbiAgICB9XG59XG4vLyBJbml0aWFsaXplIHRoZSBleHRlbnNpb25cbmluaXRpYWxpemUoKTtcbiJdLCJuYW1lcyI6W10sInNvdXJjZVJvb3QiOiIifQ==