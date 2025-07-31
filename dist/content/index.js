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
                        text: child.text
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
                    text: child.innerText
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
                    text: child.text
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EseUJBQXlCO0FBQ3pCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCLGlCQUFpQjtBQUNqQjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSx5QkFBeUI7QUFDekI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHFCQUFxQjtBQUNyQixpQkFBaUI7QUFDakI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EseUJBQXlCO0FBQ3pCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FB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O0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBOzs7Ozs7Ozs7Ozs7Ozs7O0FDcFM4RDtBQUM5RDtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHVEQUF1RCwwREFBVztBQUNsRTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLCtDQUErQywwREFBVztBQUMxRDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLCtDQUErQywwREFBVztBQUMxRCxrREFBa0QsMERBQVc7QUFDN0Q7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxpQ0FBaUMsMERBQVc7QUFDNUM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLDhDQUE4QyxzREFBTywyQkFBMkIsc0RBQU87QUFDdkY7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSx5Q0FBeUMsMERBQVc7QUFDcEQ7QUFDQTtBQUNBO0FBQ0Esc0NBQXNDLDBEQUFXO0FBQ2pEO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxpQkFBaUI7QUFDakI7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxTQUFTLEVBQUUsc0RBQU87QUFDbEI7QUFDQTtBQUNBLHdEQUF3RCwwREFBVztBQUNuRSxzREFBc0QsMERBQVc7QUFDakU7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHdEQUF3RCwwREFBVztBQUNuRSxzREFBc0QsMERBQVc7QUFDakU7QUFDQTtBQUNBO0FBQ0EsdURBQXVELDBEQUFXO0FBQ2xFO0FBQ0EsU0FBUyxFQUFFLHNEQUFPO0FBQ2xCO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHVEQUF1RCwwREFBVztBQUNsRTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQSxTQUFTLEVBQUUsc0RBQU8sNEJBQTRCO0FBQzlDO0FBQ0E7QUFDQTtBQUNBO0FBQ0Esb0NBQW9DLDBEQUFXLGVBQWUsRUFBRSwwREFBVyxvQkFBb0I7QUFDL0Y7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLHNEQUFzRCwwREFBVywwQkFBMEI7QUFDM0Y7QUFDQTtBQUNBLDRCQUE0QiwwREFBVztBQUN2QztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FDN1FBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDs7Ozs7OztVQ3RLQTtVQUNBOztVQUVBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBOztVQUVBO1VBQ0E7O1VBRUE7VUFDQTtVQUNBOzs7OztXQ3RCQTtXQUNBO1dBQ0E7V0FDQTtXQUNBLHlDQUF5Qyx3Q0FBd0M7V0FDakY7V0FDQTtXQUNBLEU7Ozs7O1dDUEEsd0Y7Ozs7O1dDQUE7V0FDQTtXQUNBO1dBQ0EsdURBQXVELGlCQUFpQjtXQUN4RTtXQUNBLGdEQUFnRCxhQUFhO1dBQzdELEU7Ozs7Ozs7Ozs7OztBQ05pRTtBQUNqRTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsMkJBQTJCLDBFQUFtQjtBQUM5QztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSxTQUFTO0FBQ1Q7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLFNBQVM7QUFDVDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSIsInNvdXJjZXMiOlsid2VicGFjazovLy8uL3NyYy9jb250ZW50L2NvcmUvQ29uZmlnTWFuYWdlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9jb3JlL0V2ZW50QnVzLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2NvcmUvRXh0ZW5zaW9uQ29udHJvbGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9ncmlkL0NvbnRlbnRGaW5nZXJwcmludC50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9ncmlkL0dyaWREZXRlY3Rvci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9ncmlkL0dyaWRNYW5hZ2VyLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L21lc3NhZ2luZy9NZXNzYWdlSGFuZGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9vYnNlcnZlcnMvRE9NT2JzZXJ2ZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvdWkvRWxlbWVudEVmZmVjdHMudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvdWkvTm90aWZpY2F0aW9uTWFuYWdlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvc2hhcmVkL2NvbnN0YW50cy50cyIsIndlYnBhY2s6Ly8vd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9kZWZpbmUgcHJvcGVydHkgZ2V0dGVycyIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL2hhc093blByb3BlcnR5IHNob3J0aGFuZCIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL21ha2UgbmFtZXNwYWNlIG9iamVjdCIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBFVkVOVFMsIEhJRElOR19NRVRIT0RTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5leHBvcnQgY2xhc3MgQ29uZmlnTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMpIHtcbiAgICAgICAgdGhpcy5zaXRlQ29uZmlncyA9IHt9O1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gZXZlbnRCdXM7XG4gICAgICAgIHRoaXMuY29uZmlnID0gdGhpcy5nZXREZWZhdWx0Q29uZmlnKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBkZWZhdWx0IGNvbmZpZ3VyYXRpb25cbiAgICAgKi9cbiAgICBnZXREZWZhdWx0Q29uZmlnKCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgdGFnc1RvSWdub3JlOiBbXSxcbiAgICAgICAgICAgIHRhZ3NUb0NvbGxhcHNlOiBbXSxcbiAgICAgICAgICAgIHNraXBFeHRyYWN0aW9uOiB0cnVlLFxuICAgICAgICAgICAgaGlkaW5nTWV0aG9kOiBISURJTkdfTUVUSE9EUy5ESVNQTEFZLFxuICAgICAgICAgICAgc2hvd0Jsb2NrQ291bnRlcjogdHJ1ZVxuICAgICAgICB9O1xuICAgIH1cbiAgICBhc3luYyBzZXRDb25maWdGcm9tVXJsKHVybCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgYXdhaXQgdGhpcy5sb2FkQ29uZmlnKCk7XG4gICAgICAgICAgICBsZXQgbWF0Y2hlZENvbmZpZyA9IG51bGw7XG4gICAgICAgICAgICBsZXQgbWF0Y2hlZFNpdGVOYW1lID0gbnVsbDtcbiAgICAgICAgICAgIGZvciAoY29uc3QgW3NpdGVOYW1lLCBzaXRlQ29uZmlnXSBvZiBPYmplY3QuZW50cmllcyh0aGlzLnNpdGVDb25maWdzKSkge1xuICAgICAgICAgICAgICAgIGlmIChzaXRlQ29uZmlnLnVybFBhdHRlcm4pIHtcbiAgICAgICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IHBhdHRlcm4gPSBuZXcgUmVnRXhwKHNpdGVDb25maWcudXJsUGF0dGVybik7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBtYXRjaGVzID0gcGF0dGVybi50ZXN0KHVybCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAobWF0Y2hlcykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIG1hdGNoZWRDb25maWcgPSBzaXRlQ29uZmlnO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIG1hdGNoZWRTaXRlTmFtZSA9IHNpdGVOYW1lO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGNhdGNoIChyZWdleEVycm9yKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBJbnZhbGlkIHJlZ2V4LCBza2lwIHRoaXMgY29uZmlnXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAobWF0Y2hlZENvbmZpZykge1xuICAgICAgICAgICAgICAgIHRoaXMuYXBwbHlDb25maWcobWF0Y2hlZENvbmZpZyk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gTm8gc3BlY2lmaWMgY29uZmlnIGZvdW5kLCB1c2UgZGVmYXVsdHNcbiAgICAgICAgICAgIHRoaXMucmVzZXRUb0RlZmF1bHRzKCk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICB0aGlzLnJlc2V0VG9EZWZhdWx0cygpO1xuICAgICAgICAgICAgdGhyb3cgZXJyb3I7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogQXBwbHkgY29uZmlndXJhdGlvblxuICAgICAqL1xuICAgIGFwcGx5Q29uZmlnKGNvbmZpZykge1xuICAgICAgICBpZiAoIWNvbmZpZyB8fCB0eXBlb2YgY29uZmlnICE9PSAnb2JqZWN0Jykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIE1hcCBTaXRlQ29uZmlnIHRvIENvbnRlbnRDb25maWdcbiAgICAgICAgY29uc3QgY29udGVudENvbmZpZyA9IHtcbiAgICAgICAgICAgIHRhZ3NUb0lnbm9yZTogY29uZmlnLnRhZ3NUb0lnbm9yZSxcbiAgICAgICAgICAgIHRhZ3NUb0NvbGxhcHNlOiBjb25maWcudGFnc1RvQ29sbGFwc2UsXG4gICAgICAgICAgICBza2lwRXh0cmFjdGlvbjogY29uZmlnLnNraXBFeHRyYWN0aW9uLFxuICAgICAgICAgICAgaGlkaW5nTWV0aG9kOiBjb25maWcuaGlkaW5nTWV0aG9kLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmNvbmZpZyA9IHsgLi4udGhpcy5jb25maWcsIC4uLmNvbnRlbnRDb25maWcgfTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5DT05GSUdfVVBEQVRFRCwgdGhpcy5jb25maWcpO1xuICAgIH1cbiAgICByZXNldENvbmZpZygpIHtcbiAgICAgICAgY29uc3Qgb2xkQ29uZmlnID0geyAuLi50aGlzLmNvbmZpZyB9O1xuICAgICAgICB0aGlzLmNvbmZpZyA9IHRoaXMuZ2V0RGVmYXVsdENvbmZpZygpO1xuICAgICAgICBpZiAoSlNPTi5zdHJpbmdpZnkob2xkQ29uZmlnKSAhPT0gSlNPTi5zdHJpbmdpZnkodGhpcy5jb25maWcpKSB7XG4gICAgICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoRVZFTlRTLkNPTkZJR19SRVNFVCwgdGhpcy5jb25maWcpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGdldENvbmZpZygpIHtcbiAgICAgICAgcmV0dXJuIHsgLi4udGhpcy5jb25maWcgfTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IHRhZ3MgdG8gaWdub3JlXG4gICAgICovXG4gICAgZ2V0VGFnc1RvSWdub3JlKCkge1xuICAgICAgICByZXR1cm4gWy4uLnRoaXMuY29uZmlnLnRhZ3NUb0lnbm9yZV07XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCB0YWdzIHRvIGNvbGxhcHNlXG4gICAgICovXG4gICAgZ2V0VGFnc1RvQ29sbGFwc2UoKSB7XG4gICAgICAgIHJldHVybiBBcnJheS5pc0FycmF5KHRoaXMuY29uZmlnLnRhZ3NUb0NvbGxhcHNlKSA/IFsuLi50aGlzLmNvbmZpZy50YWdzVG9Db2xsYXBzZV0gOiBbXTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgZXh0cmFjdGlvbiBzaG91bGQgYmUgc2tpcHBlZFxuICAgICAqL1xuICAgIHNob3VsZFNraXBFeHRyYWN0aW9uKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5jb25maWcuc2tpcEV4dHJhY3Rpb247XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBoaWRpbmcgbWV0aG9kXG4gICAgICovXG4gICAgZ2V0SGlkaW5nTWV0aG9kKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5jb25maWcuaGlkaW5nTWV0aG9kO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBibG9jayBjb3VudGVyIHNob3VsZCBiZSBzaG93blxuICAgICAqL1xuICAgIGdldFNob3dCbG9ja0NvdW50ZXIoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmNvbmZpZy5zaG93QmxvY2tDb3VudGVyICE9PSBmYWxzZTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogVXBkYXRlIHNwZWNpZmljIGNvbmZpZyBwcm9wZXJ0eVxuICAgICAqL1xuICAgIHVwZGF0ZUNvbmZpZ1Byb3BlcnR5KGtleSwgdmFsdWUpIHtcbiAgICAgICAgaWYgKGtleSBpbiB0aGlzLmNvbmZpZykge1xuICAgICAgICAgICAgY29uc3Qgb2xkVmFsdWUgPSB0aGlzLmNvbmZpZ1trZXldO1xuICAgICAgICAgICAgdGhpcy5jb25maWdba2V5XSA9IHZhbHVlO1xuICAgICAgICAgICAgaWYgKG9sZFZhbHVlICE9PSB2YWx1ZSkge1xuICAgICAgICAgICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuQ09ORklHX1VQREFURUQsIHRoaXMuY29uZmlnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICBkZXN0cm95KCkge1xuICAgICAgICB0aGlzLnJlc2V0Q29uZmlnKCk7XG4gICAgfVxuICAgIGFzeW5jIGxvYWRDb25maWcoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBjb25maWdVcmwgPSBjaHJvbWUucnVudGltZS5nZXRVUkwoJ2NvbnRlbnQvY29uZmlnLmpzb24nKTtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goY29uZmlnVXJsKTtcbiAgICAgICAgICAgIGlmICghcmVzcG9uc2Uub2spIHtcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgZXJyb3IhIHN0YXR1czogJHtyZXNwb25zZS5zdGF0dXN9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBjb25maWcgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gICAgICAgICAgICB0aGlzLnNpdGVDb25maWdzID0gY29uZmlnO1xuICAgICAgICAgICAgcmV0dXJuIGNvbmZpZztcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHRoaXMuc2l0ZUNvbmZpZ3MgPSB7fTtcbiAgICAgICAgICAgIHRocm93IGVycm9yO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJlc2V0VG9EZWZhdWx0cygpIHtcbiAgICAgICAgdGhpcy5yZXNldENvbmZpZygpO1xuICAgIH1cbn1cbiIsImltcG9ydCB7IEVWRU5UUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuLyoqXG4gKiBFdmVudEJ1cyBwcm92aWRlcyBhIGRlY291cGxlZCBjb21tdW5pY2F0aW9uIG1lY2hhbmlzbSBiZXR3ZWVuIG1vZHVsZXNcbiAqIHVzaW5nIHRoZSBwdWJsaXNoLXN1YnNjcmliZSBwYXR0ZXJuXG4gKi9cbmV4cG9ydCBjbGFzcyBFdmVudEJ1cyB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRzID0gbmV3IE1hcCgpO1xuICAgICAgICB0aGlzLm9uZVRpbWVFdmVudHMgPSBuZXcgTWFwKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFN1YnNjcmliZSB0byBhbiBldmVudFxuICAgICAqIEBwYXJhbSBldmVudCAtIEV2ZW50IG5hbWVcbiAgICAgKiBAcGFyYW0gY2FsbGJhY2sgLSBDYWxsYmFjayBmdW5jdGlvblxuICAgICAqIEByZXR1cm5zIFVuc3Vic2NyaWJlIGZ1bmN0aW9uXG4gICAgICovXG4gICAgb24oZXZlbnQsIGNhbGxiYWNrKSB7XG4gICAgICAgIGlmICghdGhpcy5ldmVudHMuaGFzKGV2ZW50KSkge1xuICAgICAgICAgICAgdGhpcy5ldmVudHMuc2V0KGV2ZW50LCBuZXcgU2V0KCkpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZXZlbnRzLmdldChldmVudCkuYWRkKGNhbGxiYWNrKTtcbiAgICAgICAgLy8gUmV0dXJuIHVuc3Vic2NyaWJlIGZ1bmN0aW9uXG4gICAgICAgIHJldHVybiAoKSA9PiB0aGlzLm9mZihldmVudCwgY2FsbGJhY2spO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTdWJzY3JpYmUgdG8gYW4gZXZlbnQgb25seSBvbmNlXG4gICAgICogQHBhcmFtIGV2ZW50IC0gRXZlbnQgbmFtZVxuICAgICAqIEBwYXJhbSBjYWxsYmFjayAtIENhbGxiYWNrIGZ1bmN0aW9uXG4gICAgICovXG4gICAgb25jZShldmVudCwgY2FsbGJhY2spIHtcbiAgICAgICAgY29uc3Qgd3JhcHBlZENhbGxiYWNrID0gKGRhdGEpID0+IHtcbiAgICAgICAgICAgIGNhbGxiYWNrKGRhdGEpO1xuICAgICAgICAgICAgdGhpcy5vZmYoZXZlbnQsIHdyYXBwZWRDYWxsYmFjayk7XG4gICAgICAgIH07XG4gICAgICAgIHRoaXMub24oZXZlbnQsIHdyYXBwZWRDYWxsYmFjayk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFVuc3Vic2NyaWJlIGZyb20gYW4gZXZlbnRcbiAgICAgKiBAcGFyYW0gZXZlbnQgLSBFdmVudCBuYW1lXG4gICAgICogQHBhcmFtIGNhbGxiYWNrIC0gQ2FsbGJhY2sgZnVuY3Rpb25cbiAgICAgKi9cbiAgICBvZmYoZXZlbnQsIGNhbGxiYWNrKSB7XG4gICAgICAgIGlmICghdGhpcy5ldmVudHMuaGFzKGV2ZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZXZlbnRzLmdldChldmVudCkuZGVsZXRlKGNhbGxiYWNrKTtcbiAgICAgICAgaWYgKHRoaXMuZXZlbnRzLmdldChldmVudCkuc2l6ZSA9PT0gMCkge1xuICAgICAgICAgICAgdGhpcy5ldmVudHMuZGVsZXRlKGV2ZW50KTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBFbWl0IGFuIGV2ZW50XG4gICAgICogQHBhcmFtIGV2ZW50IC0gRXZlbnQgbmFtZVxuICAgICAqIEBwYXJhbSBkYXRhIC0gRGF0YSB0byBwYXNzIHRvIGNhbGxiYWNrc1xuICAgICAqL1xuICAgIGVtaXQoZXZlbnQsIGRhdGEpIHtcbiAgICAgICAgaWYgKCF0aGlzLmV2ZW50cy5oYXMoZXZlbnQpKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2FsbGJhY2tzID0gdGhpcy5ldmVudHMuZ2V0KGV2ZW50KTtcbiAgICAgICAgY2FsbGJhY2tzLmZvckVhY2goY2FsbGJhY2sgPT4ge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjYWxsYmFjayhkYXRhKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgIC8vIFNpbGVudGx5IGhhbmRsZSBlcnJvcnMgdG8gcHJldmVudCBvbmUgbGlzdGVuZXIgZnJvbSBicmVha2luZyBvdGhlcnNcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzIGZvciBhbiBldmVudFxuICAgICAqIEBwYXJhbSBldmVudCAtIEV2ZW50IG5hbWUgKG9wdGlvbmFsKVxuICAgICAqL1xuICAgIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICAgICAgICBpZiAoZXZlbnQpIHtcbiAgICAgICAgICAgIHRoaXMuZXZlbnRzLmRlbGV0ZShldmVudCk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmV2ZW50cy5jbGVhcigpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldCBsaXN0ZW5lciBjb3VudCBmb3IgYW4gZXZlbnRcbiAgICAgKiBAcGFyYW0gZXZlbnQgLSBFdmVudCBuYW1lXG4gICAgICogQHJldHVybnMgTnVtYmVyIG9mIGxpc3RlbmVyc1xuICAgICAqL1xuICAgIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZXZlbnRzLmhhcyhldmVudCkgPyB0aGlzLmV2ZW50cy5nZXQoZXZlbnQpLnNpemUgOiAwO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBEZXN0cm95IHRoZSBldmVudCBidXNcbiAgICAgKi9cbiAgICBkZXN0cm95KCkge1xuICAgICAgICB0aGlzLmV2ZW50cy5jbGVhcigpO1xuICAgICAgICB0aGlzLm9uZVRpbWVFdmVudHMuY2xlYXIoKTtcbiAgICB9XG59XG5leHBvcnQgeyBFVkVOVFMgfTtcbiIsImltcG9ydCB7IEV2ZW50QnVzIH0gZnJvbSAnLi9FdmVudEJ1cyc7XG5pbXBvcnQgeyBDb25maWdNYW5hZ2VyIH0gZnJvbSAnLi9Db25maWdNYW5hZ2VyJztcbmltcG9ydCB7IEdyaWRNYW5hZ2VyIH0gZnJvbSAnLi4vZ3JpZC9HcmlkTWFuYWdlcic7XG5pbXBvcnQgeyBDb250ZW50RmluZ2VycHJpbnQgfSBmcm9tICcuLi9ncmlkL0NvbnRlbnRGaW5nZXJwcmludCc7XG5pbXBvcnQgeyBET01PYnNlcnZlciB9IGZyb20gJy4uL29ic2VydmVycy9ET01PYnNlcnZlcic7XG5pbXBvcnQgeyBNZXNzYWdlSGFuZGxlciB9IGZyb20gJy4uL21lc3NhZ2luZy9NZXNzYWdlSGFuZGxlcic7XG5pbXBvcnQgeyBOb3RpZmljYXRpb25NYW5hZ2VyIH0gZnJvbSAnLi4vdWkvTm90aWZpY2F0aW9uTWFuYWdlcic7XG5pbXBvcnQgeyBFbGVtZW50RWZmZWN0cyB9IGZyb20gJy4uL3VpL0VsZW1lbnRFZmZlY3RzJztcbmltcG9ydCB7IE1FU1NBR0VfVFlQRVMsIEVWRU5UUywgVElNSU5HUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuZXhwb3J0IGNsYXNzIEV4dGVuc2lvbkNvbnRyb2xsZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmlzRGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5hbmFseXNpc1RpbWVvdXQgPSBudWxsO1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gbmV3IEV2ZW50QnVzKCk7XG4gICAgICAgIHRoaXMuY29uZmlnTWFuYWdlciA9IG5ldyBDb25maWdNYW5hZ2VyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyID0gbmV3IEdyaWRNYW5hZ2VyKCk7XG4gICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIgPSBuZXcgRE9NT2JzZXJ2ZXIodGhpcy5ldmVudEJ1cyk7XG4gICAgICAgIHRoaXMubWVzc2FnZUhhbmRsZXIgPSBuZXcgTWVzc2FnZUhhbmRsZXIodGhpcy5ldmVudEJ1cyk7XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uTWFuYWdlciA9IG5ldyBOb3RpZmljYXRpb25NYW5hZ2VyKCk7XG4gICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMgPSBuZXcgRWxlbWVudEVmZmVjdHMoKTtcbiAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQgPSBuZXcgQ29udGVudEZpbmdlcnByaW50KCk7XG4gICAgICAgIHRoaXMuZWxlbWVudHNBbmFseXplZEluQ3VycmVudEN5Y2xlID0gbmV3IE1hcCgpO1xuICAgICAgICB0aGlzLnNldHVwRXZlbnRMaXN0ZW5lcnMoKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlSGFuZGxlci5zZXR1cE1lc3NhZ2VMaXN0ZW5lcigpO1xuICAgIH1cbiAgICBzZXR1cEV2ZW50TGlzdGVuZXJzKCkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLm9uKEVWRU5UUy5ET01fTVVUQVRFRCwgYXN5bmMgKGRhdGEpID0+IHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuaGFuZGxlRE9NTXV0YXRpb24oZGF0YSk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLm9uKFwibWVzc2FnZTpkaXNhYmxlXCIsICh7IHJldml2ZSwgc2VuZFJlc3BvbnNlIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlRGlzYWJsZShyZXZpdmUsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLm9uKFwibWVzc2FnZTplbmFibGVcIiwgKHsgY29uZmlnLCBzZW5kUmVzcG9uc2UgfSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVFbmFibGUoY29uZmlnLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6aGlkZS1ncmlkLWNoaWxkcmVuXCIsICh7IGdyaWRJbnN0cnVjdGlvbnMsIHRvdGFsRmxhZ2dlZENvdW50LCBzZW5kUmVzcG9uc2UgfSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVIaWRlR3JpZENoaWxkcmVuKGdyaWRJbnN0cnVjdGlvbnMsIHRvdGFsRmxhZ2dlZENvdW50LCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6c3RvcC1vYnNlcnZpbmdcIiwgKHsgc2VuZFJlc3BvbnNlIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlU3RvcE9ic2VydmluZyhzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6dW5oaWRlLWVsZW1lbnRcIiwgKHsgZWxlbWVudElkLCBzZW5kUmVzcG9uc2UgfSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVVbmhpZGVFbGVtZW50KGVsZW1lbnRJZCwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oXCJtZXNzYWdlOnJlc3RvcmUtYWxsLWVsZW1lbnRzXCIsICh7IHNlbmRSZXNwb25zZSB9KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZVJlc3RvcmVBbGxFbGVtZW50cyhzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6Z2V0LWhpZGRlbi1lbGVtZW50c1wiLCAoeyBzZW5kUmVzcG9uc2UgfSkgPT4ge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVHZXRIaWRkZW5FbGVtZW50cyhzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6dXJsLWNoYW5nZWRcIiwgKHsgdXJsIH0pID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlVXJsQ2hhbmdlZCh1cmwpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihcIm1lc3NhZ2U6ZXJyb3JcIiwgKHsgZXJyb3JNZXNzYWdlLCBlcnJvclR5cGUsIHNlbmRSZXNwb25zZSB9KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZUVycm9yKGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5vbihFVkVOVFMuQ09ORklHX1VQREFURUQsIChjb25maWcpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlQ29uZmlnVXBkYXRlKGNvbmZpZyk7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBoYW5kbGVDb25maWdVcGRhdGUoY29uZmlnKSB7XG4gICAgICAgIGlmICghY29uZmlnKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNvbmZpZy50YWdzVG9JZ25vcmUpIHtcbiAgICAgICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIuc2V0VGFnc1RvSWdub3JlKGNvbmZpZy50YWdzVG9JZ25vcmUpO1xuICAgICAgICAgICAgdGhpcy5kb21PYnNlcnZlci5zZXRUYWdzVG9JZ25vcmU/Lihjb25maWcudGFnc1RvSWdub3JlKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY29uZmlnLnNob3dCbG9ja0NvdW50ZXIgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25NYW5hZ2VyLnNldEVuYWJsZWQoY29uZmlnLnNob3dCbG9ja0NvdW50ZXIpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIHRvYXN0IG5vdGlmaWNhdGlvbnMgYXJlIGVuYWJsZWQgYnkgcXVlcnlpbmcgYmFja2dyb3VuZFxuICAgICAqL1xuICAgIGFzeW5jIGlzVG9hc3RFbmFibGVkKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLm1lc3NhZ2VIYW5kbGVyLnNlbmRNZXNzYWdlVG9CYWNrZ3JvdW5kKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9UT0FTVF9FTkFCTEVEXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIGlmIChyZXNwb25zZS5zdWNjZXNzICYmIHJlc3BvbnNlLmRhdGEgJiYgJ3Nob3dCbG9ja0NvdW50ZXInIGluIHJlc3BvbnNlLmRhdGEpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzcG9uc2UuZGF0YS5zaG93QmxvY2tDb3VudGVyO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7IC8vIERlZmF1bHQgdG8gZW5hYmxlZCBpZiB3ZSBjYW4ndCBnZXQgdGhlIHNldHRpbmdcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHJldHVybiB0cnVlOyAvLyBEZWZhdWx0IHRvIGVuYWJsZWQgaWYgdGhlcmUncyBhbiBlcnJvclxuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGVuYWJsZSgpIHtcbiAgICAgICAgLy8gRG9uJ3QgZW5hYmxlIGlmIHBhZ2UgaXMgbm90IHJlYWR5IChwcmVmZXRjaGVkIG9yIGhpZGRlbilcbiAgICAgICAgaWYgKCF0aGlzLmlzUGFnZVJlYWR5KCkpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFsnZXh0ZW5zaW9uRW5hYmxlZCddKTtcbiAgICAgICAgICAgIGNvbnN0IGlzRXh0ZW5zaW9uRW5hYmxlZCA9IHJlc3VsdC5leHRlbnNpb25FbmFibGVkICE9PSB1bmRlZmluZWQgPyByZXN1bHQuZXh0ZW5zaW9uRW5hYmxlZCA6IHRydWU7XG4gICAgICAgICAgICBpZiAoIWlzRXh0ZW5zaW9uRW5hYmxlZCkge1xuICAgICAgICAgICAgICAgIHRoaXMuaXNEaXNhYmxlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgLy8gQ29udGludWUgaWYgc3RvcmFnZSBjaGVjayBmYWlsc1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuaXNEaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgICAvLyBDbGVhciBhbnkgZXhpc3RpbmcgYmx1cnMgYmVmb3JlIHJlLWFuYWx5emluZ1xuICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLmNsZWFyQWxsQmx1cnMoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5jb25maWdNYW5hZ2VyLnNldENvbmZpZ0Zyb21Vcmwod2luZG93LmxvY2F0aW9uLmhyZWYpO1xuICAgICAgICAvLyBBdXRvLWNsaWNrIFZpZGVvcyBmaWx0ZXIgb24gWW91VHViZSBzZWFyY2ggcmVzdWx0c1xuICAgICAgICBhd2FpdCB0aGlzLmF1dG9DbGlja1lvdVR1YmVWaWRlb3NGaWx0ZXIoKTtcbiAgICAgICAgY29uc3Qgc2hvdWxkU2tpcCA9IHRoaXMuY29uZmlnTWFuYWdlci5zaG91bGRTa2lwRXh0cmFjdGlvbigpO1xuICAgICAgICBpZiAoIXNob3VsZFNraXApIHtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMucGVyZm9ybUluaXRpYWxFeHRyYWN0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5FWFRFTlNJT05fRU5BQkxFRCk7XG4gICAgfVxuICAgIGFzeW5jIGRpc2FibGUocmV2aXZlID0gdHJ1ZSkge1xuICAgICAgICB0aGlzLmlzRGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmRvbU9ic2VydmVyLnN0b3BPYnNlcnZpbmcoKTtcbiAgICAgICAgdGhpcy5jbGVhckFuYWx5c2lzVGltZW91dCgpO1xuICAgICAgICBpZiAocmV2aXZlKSB7XG4gICAgICAgICAgICBhd2FpdCB0aGlzLmVsZW1lbnRFZmZlY3RzLnJlc3RvcmVBbGxFbGVtZW50cygpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIucmVzZXQoKTtcbiAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5ub3RpZmljYXRpb25NYW5hZ2VyLmhpZGUoKTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5FWFRFTlNJT05fRElTQUJMRUQpO1xuICAgIH1cbiAgICBhc3luYyBhdXRvQ2xpY2tZb3VUdWJlVmlkZW9zRmlsdGVyKCkge1xuICAgICAgICAvLyBPbmx5IHJ1biBvbiBZb3VUdWJlIHNlYXJjaCByZXN1bHRzIHBhZ2VzXG4gICAgICAgIGlmICghd2luZG93LmxvY2F0aW9uLmhyZWYuaW5jbHVkZXMoJ3lvdXR1YmUuY29tL3Jlc3VsdHMnKSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIFJldHJ5IGxvZ2ljIGluIGNhc2UgZmlsdGVycyBoYXZlbid0IGxvYWRlZFxuICAgICAgICBjb25zdCBtYXhSZXRyaWVzID0gNTtcbiAgICAgICAgY29uc3QgcmV0cnlEZWxheSA9IDUwMDtcbiAgICAgICAgZm9yIChsZXQgYXR0ZW1wdCA9IDA7IGF0dGVtcHQgPCBtYXhSZXRyaWVzOyBhdHRlbXB0KyspIHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgLy8gV2FpdCBiZWZvcmUgZWFjaCBhdHRlbXB0XG4gICAgICAgICAgICAgICAgaWYgKGF0dGVtcHQgPiAwKSB7XG4gICAgICAgICAgICAgICAgICAgIGF3YWl0IG5ldyBQcm9taXNlKHJlc29sdmUgPT4gc2V0VGltZW91dChyZXNvbHZlLCByZXRyeURlbGF5KSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIC8vIEZpbmQgYWxsIGNoaXAgcmVuZGVyZXJzIHdpdGggbW9yZSBzcGVjaWZpYyBzZWxlY3RvcnNcbiAgICAgICAgICAgICAgICBjb25zdCBjaGlwcyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ3l0LWNoaXAtY2xvdWQtY2hpcC1yZW5kZXJlcltjaGlwLXN0eWxlPVwiU1RZTEVfSE9NRV9GSUxURVJcIl0nKTtcbiAgICAgICAgICAgICAgICBpZiAoY2hpcHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlOyAvLyBSZXRyeSBpZiBubyBjaGlwcyBmb3VuZCB5ZXRcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZm9yIChjb25zdCBjaGlwIG9mIGNoaXBzKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIExvb2sgZm9yIHRoZSBjaGlwIHNoYXBlIGJ1dHRvbiB0ZXh0IG1vcmUgc3BlY2lmaWNhbGx5XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGJ1dHRvblRleHQgPSBjaGlwLnF1ZXJ5U2VsZWN0b3IoJ2NoaXAtc2hhcGUgYnV0dG9uIC55dENoaXBTaGFwZUNoaXAnKT8udGV4dENvbnRlbnQ/LnRyaW0oKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGJ1dHRvblRleHQgPT09ICdWaWRlb3MnKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBDaGVjayBpZiBpdCdzIG5vdCBhbHJlYWR5IHNlbGVjdGVkXG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBpc1NlbGVjdGVkID0gY2hpcC5oYXNBdHRyaWJ1dGUoJ3NlbGVjdGVkJykgfHxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjaGlwLmNsYXNzTGlzdC5jb250YWlucygnaXJvbi1zZWxlY3RlZCcpIHx8XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY2hpcC5xdWVyeVNlbGVjdG9yKCdidXR0b25bYXJpYS1zZWxlY3RlZD1cInRydWVcIl0nKSAhPT0gbnVsbDtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmICghaXNTZWxlY3RlZCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIEZpbmQgdGhlIGJ1dHRvbiBhbmQgY2xpY2sgaXRcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBidXR0b24gPSBjaGlwLnF1ZXJ5U2VsZWN0b3IoJ2NoaXAtc2hhcGUgYnV0dG9uJykgfHwgY2hpcC5xdWVyeVNlbGVjdG9yKCdidXR0b24nKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAoYnV0dG9uKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGJ1dHRvbi5jbGljaygpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnQXV0by1jbGlja2VkIFZpZGVvcyBmaWx0ZXIgb24gWW91VHViZSBzZWFyY2gnKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuOyAvLyBTdWNjZXNzLCBleGl0IGZ1bmN0aW9uXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLy8gQWxyZWFkeSBzZWxlY3RlZCwgbm90aGluZyB0byBkb1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAvLyBJZiB3ZSBnb3QgaGVyZSwgVmlkZW9zIGZpbHRlciB3YXNuJ3QgZm91bmQsIGNvbnRpbnVlIHJldHJ5aW5nXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgICAgICAvLyBTaWxlbnRseSBmYWlsIG9uIGVycm9ycyBhbmQgcmV0cnlcbiAgICAgICAgICAgICAgICBpZiAoYXR0ZW1wdCA9PT0gbWF4UmV0cmllcyAtIDEpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5kZWJ1ZygnRmFpbGVkIHRvIGF1dG8tY2xpY2sgVmlkZW9zIGZpbHRlciBhZnRlciByZXRyaWVzOicsIGVycm9yKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXN5bmMgcGVyZm9ybUluaXRpYWxFeHRyYWN0aW9uKCkge1xuICAgICAgICAvLyBDbGVhciB0cmFja2luZyBvZiBhbmFseXplZCBlbGVtZW50cyBmb3IgbmV3IGN5Y2xlXG4gICAgICAgIHRoaXMuZWxlbWVudHNBbmFseXplZEluQ3VycmVudEN5Y2xlLmNsZWFyKCk7XG4gICAgICAgIGNvbnN0IGFuYWx5c2lzUmVxdWlyZWQgPSBhd2FpdCB0aGlzLmNoZWNrQW5hbHlzaXNSZXF1aXJlZCgpO1xuICAgICAgICBpZiAoIWFuYWx5c2lzUmVxdWlyZWQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLmZpbmRBbGxHcmlkQ29udGFpbmVycygpO1xuICAgICAgICBjb25zdCBlbGVtZW50c1RvQmx1ciA9IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0RWxlbWVudHNUb0JsdXIoKTtcbiAgICAgICAgY29uc3QgYmx1cnJlZENvdW50ID0gdGhpcy5lbGVtZW50RWZmZWN0cy5ibHVyRWxlbWVudHMoZWxlbWVudHNUb0JsdXIpO1xuICAgICAgICBjb25zdCBhbGxHcmlkcyA9IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0QWxsR3JpZHMoKTtcbiAgICAgICAgY29uc3QgZ3JpZFN0cnVjdHVyZSA9IHtcbiAgICAgICAgICAgIHRpbWVzdGFtcDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgdG90YWxHcmlkczogMCxcbiAgICAgICAgICAgIGdyaWRzOiBbXVxuICAgICAgICB9O1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgYWxsR3JpZHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGNoaWxkcmVuVG9BbmFseXplID0gW107XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIGdyaWQuY2hpbGRyZW4pIHtcbiAgICAgICAgICAgICAgICBjb25zdCBhdXRvRGVsZXRlUmVzdWx0ID0gdGhpcy5jb250ZW50RmluZ2VycHJpbnQuY2hlY2tGb3JBdXRvRGVsZXRlKGNoaWxkLmVsZW1lbnQpO1xuICAgICAgICAgICAgICAgIGlmIChhdXRvRGVsZXRlUmVzdWx0LnNob3VsZERlbGV0ZSkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoaWRpbmdNZXRob2QgPSB0aGlzLmNvbmZpZ01hbmFnZXIuZ2V0SGlkaW5nTWV0aG9kKCk7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhpZGRlbkNvdW50ID0gdGhpcy5lbGVtZW50RWZmZWN0cy5oaWRlRWxlbWVudHMoW3tcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZDogY2hpbGQuaWQsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZWxlbWVudDogY2hpbGQuZWxlbWVudFxuICAgICAgICAgICAgICAgICAgICAgICAgfV0sIGhpZGluZ01ldGhvZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAvLyBJbmNsdWRlIEFMTCBncmlkIGNoaWxkcmVuIHJlZ2FyZGxlc3Mgb2YgZmluZ2VycHJpbnQgc3RhdHVzIGZvciByZS1hbmFseXNpc1xuICAgICAgICAgICAgICAgICAgICBjaGlsZHJlblRvQW5hbHl6ZS5wdXNoKGNoaWxkKTtcbiAgICAgICAgICAgICAgICAgICAgLy8gVHJhY2sgdGhhdCB0aGlzIGVsZW1lbnQgd2FzIHNlbnQgZm9yIGFuYWx5c2lzXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGVsZW1lbnRTdGF0ZSA9IHRoaXMuZWxlbWVudEVmZmVjdHMuZ2V0RWxlbWVudFN0YXRlKGNoaWxkLmVsZW1lbnQpO1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmVsZW1lbnRzQW5hbHl6ZWRJbkN1cnJlbnRDeWNsZS5zZXQoY2hpbGQuaWQsIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnQsXG4gICAgICAgICAgICAgICAgICAgICAgICB3YXNIaWRkZW46IGVsZW1lbnRTdGF0ZS5oaWRkZW4gPT09IHRydWVcbiAgICAgICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGNoaWxkcmVuVG9BbmFseXplLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlLmdyaWRzLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICBpZDogZ3JpZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgdG90YWxDaGlsZHJlbjogY2hpbGRyZW5Ub0FuYWx5emUubGVuZ3RoLFxuICAgICAgICAgICAgICAgICAgICBncmlkVGFnOiB0aGlzLmdyaWRNYW5hZ2VyLmdldEJlc3RBY2Nlc3NpYmlsaXR5U2VsZWN0b3IoZ3JpZC5lbGVtZW50KSxcbiAgICAgICAgICAgICAgICAgICAgY2hpbGRyZW46IGNoaWxkcmVuVG9BbmFseXplLm1hcChjaGlsZCA9PiAoe1xuICAgICAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICAgICAgdGV4dDogY2hpbGQudGV4dFxuICAgICAgICAgICAgICAgICAgICB9KSlcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBncmlkU3RydWN0dXJlLnRvdGFsR3JpZHMgPSBncmlkU3RydWN0dXJlLmdyaWRzLmxlbmd0aDtcbiAgICAgICAgaWYgKGdyaWRTdHJ1Y3R1cmUudG90YWxHcmlkcyA+IDApIHtcbiAgICAgICAgICAgIHRoaXMuc2VuZEdyaWRTdHJ1Y3R1cmVGb3JBbmFseXNpcyhncmlkU3RydWN0dXJlKTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgZ3JpZERhdGEgb2YgZ3JpZFN0cnVjdHVyZS5ncmlkcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IGdyaWQgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEdyaWRCeUlkKGdyaWREYXRhLmlkKTtcbiAgICAgICAgICAgICAgICBpZiAoZ3JpZCkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBlbGVtZW50c1RvU3RvcmUgPSBbXTtcbiAgICAgICAgICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZERhdGEgb2YgZ3JpZERhdGEuY2hpbGRyZW4pIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkID0gZ3JpZC5jaGlsZHJlbi5maW5kKGMgPT4gYy5pZCA9PT0gY2hpbGREYXRhLmlkKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChjaGlsZCAmJiBjaGlsZC5lbGVtZW50KSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZWxlbWVudHNUb1N0b3JlLnB1c2goY2hpbGQuZWxlbWVudCk7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgaWYgKGVsZW1lbnRzVG9TdG9yZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLmNvbnRlbnRGaW5nZXJwcmludC5zdG9yZUZpbmdlcnByaW50cyhlbGVtZW50c1RvU3RvcmUpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIuc3RhcnRPYnNlcnZpbmcoKTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlVXJsQ2hhbmdlZCh1cmwpIHtcbiAgICAgICAgdGhpcy5jbGVhckFuYWx5c2lzVGltZW91dCgpO1xuICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLnJlc2V0KCk7XG4gICAgICAgIGF3YWl0IHRoaXMuY29uZmlnTWFuYWdlci5zZXRDb25maWdGcm9tVXJsKHVybCk7XG4gICAgICAgIC8vIEF1dG8tY2xpY2sgVmlkZW9zIGZpbHRlciBvbiBZb3VUdWJlIHNlYXJjaCByZXN1bHRzXG4gICAgICAgIGF3YWl0IHRoaXMuYXV0b0NsaWNrWW91VHViZVZpZGVvc0ZpbHRlcigpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVET01NdXRhdGlvbihkYXRhKSB7XG4gICAgICAgIGlmICh0aGlzLmlzRGlzYWJsZWQpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5jb25maWdNYW5hZ2VyLnNob3VsZFNraXBFeHRyYWN0aW9uKCkpIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICAvLyBDaGVjayBpZiBhbmFseXNpcyBpcyByZXF1aXJlZCBiZWZvcmUgZG9pbmcgYW55IHdvcmtcbiAgICAgICAgY29uc3QgYW5hbHlzaXNSZXF1aXJlZCA9IGF3YWl0IHRoaXMuY2hlY2tBbmFseXNpc1JlcXVpcmVkKCk7XG4gICAgICAgIGlmICghYW5hbHlzaXNSZXF1aXJlZCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHByZXZpb3VzR3JpZHMgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEFsbEdyaWRzKCkubWFwKChncmlkKSA9PiAoe1xuICAgICAgICAgICAgaWQ6IGdyaWQuaWQsXG4gICAgICAgICAgICBlbGVtZW50OiBncmlkLmVsZW1lbnQsXG4gICAgICAgICAgICBjaGlsZHJlbkRhdGE6IG5ldyBNYXAoZ3JpZC5jaGlsZHJlbi5tYXAoKGNoaWxkKSA9PiBbY2hpbGQuaWQsIGNoaWxkLnRleHRdKSksXG4gICAgICAgIH0pKTtcbiAgICAgICAgY29uc3QgbmV3R3JpZHMgPSB0aGlzLmdyaWRNYW5hZ2VyLmZpbmRBbGxHcmlkQ29udGFpbmVycygpO1xuICAgICAgICBjb25zdCBjdXJyZW50R3JpZHMgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEFsbEdyaWRzKCk7XG4gICAgICAgIGNvbnN0IGdyaWRTdHJ1Y3R1cmUgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIG5ld0dyaWRzKSB7XG4gICAgICAgICAgICBjb25zdCBjaGlsZHJlblRvQW5hbHl6ZSA9IFtdO1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBncmlkLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYXV0b0RlbGV0ZVJlc3VsdCA9IHRoaXMuY29udGVudEZpbmdlcnByaW50LmNoZWNrRm9yQXV0b0RlbGV0ZShjaGlsZC5lbGVtZW50KTtcbiAgICAgICAgICAgICAgICBpZiAoYXV0b0RlbGV0ZVJlc3VsdC5zaG91bGREZWxldGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGlkaW5nTWV0aG9kID0gdGhpcy5jb25maWdNYW5hZ2VyLmdldEhpZGluZ01ldGhvZCgpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoaWRkZW5Db3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuaGlkZUVsZW1lbnRzKFt7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnRcbiAgICAgICAgICAgICAgICAgICAgICAgIH1dLCBoaWRpbmdNZXRob2QpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBlbHNlIGlmICghdGhpcy5jb250ZW50RmluZ2VycHJpbnQuY2hlY2tGaW5nZXJwcmludEV4aXN0cyhjaGlsZC5lbGVtZW50KSkge1xuICAgICAgICAgICAgICAgICAgICBjaGlsZHJlblRvQW5hbHl6ZS5wdXNoKGNoaWxkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY2hpbGRyZW5Ub0FuYWx5emUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMuYmx1ckVsZW1lbnRzKGNoaWxkcmVuVG9BbmFseXplKTtcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICBpZDogZ3JpZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgdG90YWxDaGlsZHJlbjogZ3JpZC5jaGlsZHJlbi5sZW5ndGgsXG4gICAgICAgICAgICAgICAgICAgIGdyaWRUYWc6IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0QmVzdEFjY2Vzc2liaWxpdHlTZWxlY3RvcihncmlkLmVsZW1lbnQpLFxuICAgICAgICAgICAgICAgICAgICBjaGlsZHJlbjogY2hpbGRyZW5Ub0FuYWx5emUubWFwKChjaGlsZCkgPT4gKHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRleHQ6IGNoaWxkLnRleHQsXG4gICAgICAgICAgICAgICAgICAgIH0pKSxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBmb3IgKGNvbnN0IHByZXZpb3VzR3JpZCBvZiBwcmV2aW91c0dyaWRzKSB7XG4gICAgICAgICAgICBjb25zdCBjdXJyZW50R3JpZCA9IGN1cnJlbnRHcmlkcy5maW5kKChnKSA9PiBnLmlkID09PSBwcmV2aW91c0dyaWQuaWQpO1xuICAgICAgICAgICAgaWYgKCFjdXJyZW50R3JpZClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIudXBkYXRlR3JpZENoaWxkcmVuKGN1cnJlbnRHcmlkKTtcbiAgICAgICAgICAgIGNvbnN0IG5ld0NoaWxkcmVuID0gY3VycmVudEdyaWQuY2hpbGRyZW4uZmlsdGVyKChjaGlsZCkgPT4gIXByZXZpb3VzR3JpZC5jaGlsZHJlbkRhdGEuaGFzKGNoaWxkLmlkKSk7XG4gICAgICAgICAgICBjb25zdCBjaGFuZ2VkQ2hpbGRyZW4gPSBjdXJyZW50R3JpZC5jaGlsZHJlbi5maWx0ZXIoKGNoaWxkKSA9PiBwcmV2aW91c0dyaWQuY2hpbGRyZW5EYXRhLmhhcyhjaGlsZC5pZCkgJiZcbiAgICAgICAgICAgICAgICBwcmV2aW91c0dyaWQuY2hpbGRyZW5EYXRhLmdldChjaGlsZC5pZCkgIT09IGNoaWxkLnRleHQpO1xuICAgICAgICAgICAgY29uc3QgY2hpbGRyZW5Ub0FuYWx5emUgPSBbXTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgWy4uLm5ld0NoaWxkcmVuLCAuLi5jaGFuZ2VkQ2hpbGRyZW5dKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYXV0b0RlbGV0ZVJlc3VsdCA9IHRoaXMuY29udGVudEZpbmdlcnByaW50LmNoZWNrRm9yQXV0b0RlbGV0ZShjaGlsZC5lbGVtZW50KTtcbiAgICAgICAgICAgICAgICBpZiAoYXV0b0RlbGV0ZVJlc3VsdC5zaG91bGREZWxldGUpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGlkaW5nTWV0aG9kID0gdGhpcy5jb25maWdNYW5hZ2VyLmdldEhpZGluZ01ldGhvZCgpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoaWRkZW5Db3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuaGlkZUVsZW1lbnRzKFt7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnRcbiAgICAgICAgICAgICAgICAgICAgICAgIH1dLCBoaWRpbmdNZXRob2QpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBlbHNlIGlmICghdGhpcy5jb250ZW50RmluZ2VycHJpbnQuY2hlY2tGaW5nZXJwcmludEV4aXN0cyhjaGlsZC5lbGVtZW50KSkge1xuICAgICAgICAgICAgICAgICAgICBjaGlsZHJlblRvQW5hbHl6ZS5wdXNoKGNoaWxkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY2hpbGRyZW5Ub0FuYWx5emUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMuYmx1ckVsZW1lbnRzKGNoaWxkcmVuVG9BbmFseXplKTtcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICBpZDogY3VycmVudEdyaWQuaWQsXG4gICAgICAgICAgICAgICAgICAgIHRvdGFsQ2hpbGRyZW46IGN1cnJlbnRHcmlkLmNoaWxkcmVuLmxlbmd0aCxcbiAgICAgICAgICAgICAgICAgICAgZ3JpZFRhZzogdGhpcy5ncmlkTWFuYWdlci5nZXRCZXN0QWNjZXNzaWJpbGl0eVNlbGVjdG9yKGN1cnJlbnRHcmlkLmVsZW1lbnQpLFxuICAgICAgICAgICAgICAgICAgICBjaGlsZHJlbjogY2hpbGRyZW5Ub0FuYWx5emUubWFwKChjaGlsZCkgPT4gKHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgICAgIHRleHQ6IGNoaWxkLnRleHQsXG4gICAgICAgICAgICAgICAgICAgIH0pKSxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoZ3JpZFN0cnVjdHVyZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICBjb25zdCBhbmFseXNpc0RhdGEgPSB7XG4gICAgICAgICAgICAgICAgdGltZXN0YW1wOiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICAgICAgICAgICAgdG90YWxHcmlkczogZ3JpZFN0cnVjdHVyZS5sZW5ndGgsXG4gICAgICAgICAgICAgICAgZ3JpZHM6IGdyaWRTdHJ1Y3R1cmUsXG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgdGhpcy5zZW5kR3JpZFN0cnVjdHVyZUZvckFuYWx5c2lzKGFuYWx5c2lzRGF0YSk7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgZ3JpZFN0cnVjdHVyZSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGdyaWRPYmogPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEdyaWRCeUlkKGdyaWQuaWQpO1xuICAgICAgICAgICAgICAgIGlmIChncmlkT2JqKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGVsZW1lbnRzVG9TdG9yZSA9IFtdO1xuICAgICAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkRGF0YSBvZiBncmlkLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBjaGlsZCA9IGdyaWRPYmouY2hpbGRyZW4uZmluZChjID0+IGMuaWQgPT09IGNoaWxkRGF0YS5pZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoY2hpbGQgJiYgY2hpbGQuZWxlbWVudCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnRzVG9TdG9yZS5wdXNoKGNoaWxkLmVsZW1lbnQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGlmIChlbGVtZW50c1RvU3RvcmUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQuc3RvcmVGaW5nZXJwcmludHMoZWxlbWVudHNUb1N0b3JlKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBwYWdlIGlzIHJlYWR5IGZvciBhbmFseXNpcyAobm90IHByZWZldGNoZWQpXG4gICAgICovXG4gICAgaXNQYWdlUmVhZHkoKSB7XG4gICAgICAgIHJldHVybiBkb2N1bWVudC52aXNpYmlsaXR5U3RhdGUgPT09ICd2aXNpYmxlJyAmJlxuICAgICAgICAgICAgIWRvY3VtZW50LmhpZGRlbiAmJlxuICAgICAgICAgICAgd2luZG93LmxvY2F0aW9uLmhyZWYgIT09ICdjaHJvbWU6Ly9uZXd0YWIvJyAmJlxuICAgICAgICAgICAgd2luZG93LmxvY2F0aW9uLmhyZWYgIT09ICdhYm91dDpibGFuayc7XG4gICAgfVxuICAgIGFzeW5jIGNoZWNrQW5hbHlzaXNSZXF1aXJlZCgpIHtcbiAgICAgICAgLy8gRG9uJ3QgYW5hbHl6ZSBpZiB3ZSdyZSBvbiBhIHByZWZldGNoZWQvaGlkZGVuIHBhZ2VcbiAgICAgICAgaWYgKCF0aGlzLmlzUGFnZVJlYWR5KCkpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCB0aGlzLm1lc3NhZ2VIYW5kbGVyLnNlbmRNZXNzYWdlVG9CYWNrZ3JvdW5kKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkNIRUNLX0FOQUxZU0lTX1JFUVVJUkVELFxuICAgICAgICAgICAgICAgIGdyaWRTdHJ1Y3R1cmU6IG51bGwsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHJldHVybiByZXNwb25zZS5kYXRhPy5hbmFseXNpc1JlcXVpcmVkIHx8IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgLy8gSWYgY2hlY2sgZmFpbHMsIGFzc3VtZSBhbmFseXNpcyBpcyByZXF1aXJlZCBhbmQgY29udGludWVcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIHNlbmRHcmlkU3RydWN0dXJlRm9yQW5hbHlzaXMoZ3JpZFN0cnVjdHVyZSkge1xuICAgICAgICBpZiAodGhpcy5pc0Rpc2FibGVkIHx8ICFncmlkU3RydWN0dXJlIHx8IGdyaWRTdHJ1Y3R1cmUudG90YWxHcmlkcyA9PT0gMCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuY2xlYXJBbmFseXNpc1RpbWVvdXQoKTtcbiAgICAgICAgYXdhaXQgdGhpcy5hdXRvQ29sbGFwc2VFbGVtZW50cygpO1xuICAgICAgICB0aGlzLmFuYWx5c2lzVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIGlmICghdGhpcy5pc0Rpc2FibGVkKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5lbGVtZW50RWZmZWN0cy5jbGVhckFsbEJsdXJzKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmFuYWx5c2lzVGltZW91dCA9IG51bGw7XG4gICAgICAgIH0sIFRJTUlOR1MuQU5BTFlTSVNfVElNRU9VVCk7XG4gICAgICAgIHRoaXMubWVzc2FnZUhhbmRsZXJcbiAgICAgICAgICAgIC5zZW5kTWVzc2FnZVRvQmFja2dyb3VuZCh7XG4gICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkFOQUxZWkVfR1JJRF9TVFJVQ1RVUkUsXG4gICAgICAgICAgICBncmlkU3RydWN0dXJlOiBncmlkU3RydWN0dXJlLFxuICAgICAgICB9KVxuICAgICAgICAgICAgLmNhdGNoKCgpID0+IHsgfSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuQU5BTFlTSVNfUkVRVUVTVEVELCBncmlkU3RydWN0dXJlKTtcbiAgICB9XG4gICAgYXN5bmMgYXV0b0NvbGxhcHNlRWxlbWVudHMoKSB7XG4gICAgICAgIGNvbnN0IHRhZ3NUb0NvbGxhcHNlID0gdGhpcy5jb25maWdNYW5hZ2VyLmdldFRhZ3NUb0NvbGxhcHNlKCk7XG4gICAgICAgIGlmICghdGFnc1RvQ29sbGFwc2UgfHwgdGFnc1RvQ29sbGFwc2UubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaGlkaW5nTWV0aG9kID0gdGhpcy5jb25maWdNYW5hZ2VyLmdldEhpZGluZ01ldGhvZCgpO1xuICAgICAgICBjb25zdCBoaWRkZW5Db3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuaGlkZUVsZW1lbnRzQnlTZWxlY3RvcnModGFnc1RvQ29sbGFwc2UsIGhpZGluZ01ldGhvZCk7XG4gICAgfVxuICAgIGNsZWFyQW5hbHlzaXNUaW1lb3V0KCkge1xuICAgICAgICBpZiAodGhpcy5hbmFseXNpc1RpbWVvdXQpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLmFuYWx5c2lzVGltZW91dCk7XG4gICAgICAgICAgICB0aGlzLmFuYWx5c2lzVGltZW91dCA9IG51bGw7XG4gICAgICAgIH1cbiAgICB9XG4gICAgaGFuZGxlRGlzYWJsZShyZXZpdmUsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmRpc2FibGUocmV2aXZlKTtcbiAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJFeHRlbnNpb24gZGlzYWJsZWQgYW5kIGFsbCBmdW5jdGlvbmFsaXR5IHN0b3BwZWRcIikpO1xuICAgIH1cbiAgICBhc3luYyBoYW5kbGVFbmFibGUoY29uZmlnLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5lbmFibGUoKTtcbiAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJFeHRlbnNpb24gZW5hYmxlZCBhbmQgZnVuY3Rpb25hbGl0eSByZXN0b3JlZFwiKSk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUhpZGVHcmlkQ2hpbGRyZW4oZ3JpZEluc3RydWN0aW9ucywgdG90YWxGbGFnZ2VkQ291bnQsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICBpZiAodGhpcy5pc0Rpc2FibGVkKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZShmYWxzZSwgXCJFeHRlbnNpb24gaXMgZGlzYWJsZWRcIiwge1xuICAgICAgICAgICAgICAgIG1hcmtlZENvdW50OiAwLFxuICAgICAgICAgICAgfSkpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuY2xlYXJBbmFseXNpc1RpbWVvdXQoKTtcbiAgICAgICAgaWYgKCFncmlkSW5zdHJ1Y3Rpb25zIHx8ICFBcnJheS5pc0FycmF5KGdyaWRJbnN0cnVjdGlvbnMpKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZSh0cnVlLCBcIk5vIGdyaWQgaW5zdHJ1Y3Rpb25zIHByb3ZpZGVkXCIsIHsgbWFya2VkQ291bnQ6IDAgfSkpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNsZWFyZWRDb3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuY2xlYXJBbGxCbHVycygpO1xuICAgICAgICBjb25zdCBlbGVtZW50c1RvSGlkZSA9IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0RWxlbWVudHNUb0hpZGUoZ3JpZEluc3RydWN0aW9ucyk7XG4gICAgICAgIC8vIENyZWF0ZSBhIHNldCBvZiBlbGVtZW50IElEcyB0aGF0IHNob3VsZCBiZSBoaWRkZW4gYmFzZWQgb24gbmV3IGluc3RydWN0aW9uc1xuICAgICAgICBjb25zdCBlbGVtZW50c1RvSGlkZUlkcyA9IG5ldyBTZXQoZWxlbWVudHNUb0hpZGUubWFwKGVsID0+IGVsLmlkKSk7XG4gICAgICAgIC8vIEZpbmQgZWxlbWVudHMgdGhhdCB3ZXJlIGFuYWx5emVkIGluIHRoaXMgY3ljbGUsIHdlcmUgcHJldmlvdXNseSBoaWRkZW4sIFxuICAgICAgICAvLyBidXQgYXJlIE5PVCBpbiB0aGUgbmV3IGhpZGUgaW5zdHJ1Y3Rpb25zIChzaG91bGQgYmUgdW5oaWRkZW4pXG4gICAgICAgIGNvbnN0IGVsZW1lbnRzVG9VbmhpZGUgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBbZWxlbWVudElkLCBhbmFseXplZEVsZW1lbnRdIG9mIHRoaXMuZWxlbWVudHNBbmFseXplZEluQ3VycmVudEN5Y2xlKSB7XG4gICAgICAgICAgICBpZiAoYW5hbHl6ZWRFbGVtZW50Lndhc0hpZGRlbiAmJiAhZWxlbWVudHNUb0hpZGVJZHMuaGFzKGVsZW1lbnRJZCkpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50c1RvVW5oaWRlLnB1c2goYW5hbHl6ZWRFbGVtZW50LmVsZW1lbnQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIFVuaGlkZSBlbGVtZW50cyB0aGF0IHdlcmUgYW5hbHl6ZWQgYnV0IG5vIGxvbmdlciBtYXRjaCB0aGUgZmlsdGVyIGNyaXRlcmlhXG4gICAgICAgIGlmIChlbGVtZW50c1RvVW5oaWRlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIGNvbnN0IHVuaGlkZGVuQ291bnQgPSBhd2FpdCB0aGlzLmVsZW1lbnRFZmZlY3RzLnJlc3RvcmVFbGVtZW50cyhlbGVtZW50c1RvVW5oaWRlKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZWxlbWVudHNUb0hpZGUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgY29uc3QgZGVsZXRpb25SZXN1bHRzID0gdGhpcy5jb250ZW50RmluZ2VycHJpbnQubWFya0ZpbmdlcnByaW50c0FzRGVsZXRlZChlbGVtZW50c1RvSGlkZS5tYXAoZWwgPT4gZWwuZWxlbWVudCkpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGhpZGluZ01ldGhvZCA9IHRoaXMuY29uZmlnTWFuYWdlci5nZXRIaWRpbmdNZXRob2QoKTtcbiAgICAgICAgY29uc3QgbWFya2VkQ291bnQgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLmhpZGVFbGVtZW50cyhlbGVtZW50c1RvSGlkZSwgaGlkaW5nTWV0aG9kKTtcbiAgICAgICAgLy8gVXNlIHRoZSB0b3RhbCBmbGFnZ2VkIGNvdW50IGZyb20gYmFja2dyb3VuZCBpZiBwcm92aWRlZCwgb3RoZXJ3aXNlIHVzZSBtYXJrZWRDb3VudFxuICAgICAgICBjb25zdCBkaXNwbGF5Q291bnQgPSB0b3RhbEZsYWdnZWRDb3VudCAhPT0gdW5kZWZpbmVkID8gdG90YWxGbGFnZ2VkQ291bnQgOiBtYXJrZWRDb3VudDtcbiAgICAgICAgaWYgKGRpc3BsYXlDb3VudCA+IDApIHtcbiAgICAgICAgICAgIGNvbnN0IHRvYXN0RW5hYmxlZCA9IGF3YWl0IHRoaXMuaXNUb2FzdEVuYWJsZWQoKTtcbiAgICAgICAgICAgIGlmICh0b2FzdEVuYWJsZWQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbk1hbmFnZXIuaW5jcmVtZW50QmxvY2tlZENvdW50KGRpc3BsYXlDb3VudCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLnNlbmRNZXNzYWdlVG9CYWNrZ3JvdW5kKHtcbiAgICAgICAgICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdSSURfQ0hJTERSRU5fQkxPQ0tFRCxcbiAgICAgICAgICAgICAgICBjb3VudDogZGlzcGxheUNvdW50LFxuICAgICAgICAgICAgICAgIHVybDogd2luZG93LmxvY2F0aW9uLmhyZWZcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgdGhpcy5tZXNzYWdlSGFuZGxlci5zZW5kTWVzc2FnZVRvQmFja2dyb3VuZCh7XG4gICAgICAgICAgICAgICAgdHlwZTogTUVTU0FHRV9UWVBFUy5DT05URU5UX0JMT0NLRUQsXG4gICAgICAgICAgICAgICAgYmxvY2tlZENvdW50OiBkaXNwbGF5Q291bnQsXG4gICAgICAgICAgICAgICAgY3VycmVudFVybDogd2luZG93LmxvY2F0aW9uLmhyZWYsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZSh0cnVlLCBcIkdyaWQgY2hpbGRyZW4gaGlkZGVuXCIsIHtcbiAgICAgICAgICAgIG1hcmtlZENvdW50LFxuICAgICAgICB9KSk7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuR1JJRF9DSElMRFJFTl9ISURERU4sIHsgbWFya2VkQ291bnQgfSk7XG4gICAgfVxuICAgIGhhbmRsZVN0b3BPYnNlcnZpbmcoc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIuc3RvcE9ic2VydmluZygpO1xuICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZSh0cnVlLCBcIk9ic2VydmVyIHN0b3BwZWRcIikpO1xuICAgIH1cbiAgICBoYW5kbGVVbmhpZGVFbGVtZW50KGVsZW1lbnRJZCwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIGlmICh0aGlzLmlzRGlzYWJsZWQpIHtcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKGZhbHNlLCBcIkV4dGVuc2lvbiBpcyBkaXNhYmxlZFwiKSk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFlbGVtZW50SWQpIHtcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKGZhbHNlLCBcIk1pc3NpbmcgZWxlbWVudCBJRFwiKSk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcmVzdWx0ID0gdGhpcy5ncmlkTWFuYWdlci5maW5kQ2hpbGRCeUlkKGVsZW1lbnRJZCk7XG4gICAgICAgIGxldCBzdWNjZXNzID0gZmFsc2U7XG4gICAgICAgIGlmIChyZXN1bHQpIHtcbiAgICAgICAgICAgIGNvbnN0IHVuaGlkZGVuQ291bnQgPSB0aGlzLmVsZW1lbnRFZmZlY3RzLnVuaGlkZUVsZW1lbnRzKFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICAgIGlkOiBlbGVtZW50SWQsXG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IHJlc3VsdC5jaGlsZC5lbGVtZW50LFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdKTtcbiAgICAgICAgICAgIHN1Y2Nlc3MgPSB1bmhpZGRlbkNvdW50ID4gMDtcbiAgICAgICAgICAgIGlmIChzdWNjZXNzKSB7XG4gICAgICAgICAgICAgICAgcmVzdWx0LmNoaWxkLmlzSGlkZGVuID0gZmFsc2U7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICBjb25zdCB1bmhpZGRlbkNvdW50ID0gdGhpcy5lbGVtZW50RWZmZWN0cy51bmhpZGVFbGVtZW50cyhbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICBpZDogZWxlbWVudElkLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdKTtcbiAgICAgICAgICAgIHN1Y2Nlc3MgPSB1bmhpZGRlbkNvdW50ID4gMDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBtZXNzYWdlID0gc3VjY2VzcyA/IFwiRWxlbWVudCB1bmhpZGRlblwiIDogXCJFbGVtZW50IG5vdCBmb3VuZFwiO1xuICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZShzdWNjZXNzLCBtZXNzYWdlLCB7IGVsZW1lbnRJZCB9KSk7XG4gICAgfVxuICAgIGhhbmRsZUdldEhpZGRlbkVsZW1lbnRzKHNlbmRSZXNwb25zZSkge1xuICAgICAgICBjb25zdCBoaWRkZW5FbGVtZW50cyA9IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0SGlkZGVuRWxlbWVudHMoKTtcbiAgICAgICAgaWYgKCFBcnJheS5pc0FycmF5KGhpZGRlbkVsZW1lbnRzKSkge1xuICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UoZmFsc2UsIFwiSW52YWxpZCBoaWRkZW4gZWxlbWVudHMgZGF0YVwiKSk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMubWVzc2FnZUhhbmRsZXIuY3JlYXRlUmVzcG9uc2UodHJ1ZSwgXCJIaWRkZW4gZWxlbWVudHMgcmV0cmlldmVkXCIsIHtcbiAgICAgICAgICAgIGhpZGRlbkVsZW1lbnRzOiBoaWRkZW5FbGVtZW50cyxcbiAgICAgICAgICAgIGNvdW50OiBoaWRkZW5FbGVtZW50cy5sZW5ndGgsXG4gICAgICAgIH0pKTtcbiAgICB9XG4gICAgYXN5bmMgaGFuZGxlUmVzdG9yZUFsbEVsZW1lbnRzKHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgcmVzdG9yZWRDb3VudCA9IGF3YWl0IHRoaXMuZWxlbWVudEVmZmVjdHMucmVzdG9yZUFsbEVsZW1lbnRzKCk7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZSh0cnVlLCBcIkFsbCBlbGVtZW50cyByZXN0b3JlZFwiLCB7XG4gICAgICAgICAgICAgICAgcmVzdG9yZWRDb3VudDogcmVzdG9yZWRDb3VudCxcbiAgICAgICAgICAgIH0pKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZSh0aGlzLm1lc3NhZ2VIYW5kbGVyLmNyZWF0ZVJlc3BvbnNlKGZhbHNlLCBgRXJyb3IgcmVzdG9yaW5nIGVsZW1lbnRzOiAke2Vycm9yLm1lc3NhZ2V9YCkpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGhhbmRsZUVycm9yKGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgLy8gU2hvdyBlcnJvciBub3RpZmljYXRpb24gdXNpbmcgdGhlIG5vdGlmaWNhdGlvbiBtYW5hZ2VyXG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uTWFuYWdlci5zaG93RXJyb3IoZXJyb3JNZXNzYWdlLCBlcnJvclR5cGUpO1xuICAgICAgICBpZiAoc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgICAgICBzZW5kUmVzcG9uc2UodGhpcy5tZXNzYWdlSGFuZGxlci5jcmVhdGVSZXNwb25zZSh0cnVlLCBcIkVycm9yIG5vdGlmaWNhdGlvbiBkaXNwbGF5ZWRcIikpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGRlc3Ryb3koKSB7XG4gICAgICAgIHRoaXMuZGlzYWJsZSgpO1xuICAgICAgICB0aGlzLmNvbmZpZ01hbmFnZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5kb21PYnNlcnZlci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMubWVzc2FnZUhhbmRsZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbk1hbmFnZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5kZXN0cm95KCk7XG4gICAgfVxufVxuZXhwb3J0IGRlZmF1bHQgRXh0ZW5zaW9uQ29udHJvbGxlcjtcbiIsImV4cG9ydCBjbGFzcyBDb250ZW50RmluZ2VycHJpbnQge1xuICAgIGNvbnN0cnVjdG9yKG9wdGlvbnMgPSB7fSkge1xuICAgICAgICAvLyBDb25maWd1cmF0aW9uXG4gICAgICAgIHRoaXMuaGFtbWluZ1RocmVzaG9sZCA9IG9wdGlvbnMuaGFtbWluZ1RocmVzaG9sZCB8fCAxNTsgLy8gTWF4IGJpdCBkaWZmZXJlbmNlcyBmb3Igc2ltaWxhcml0eVxuICAgICAgICB0aGlzLnNoaW5nbGVTaXplID0gb3B0aW9ucy5zaGluZ2xlU2l6ZSB8fCAyOyAvLyBXb3JkcyBwZXIgc2hpbmdsZVxuICAgICAgICB0aGlzLm1pblRleHRMZW5ndGggPSBvcHRpb25zLm1pblRleHRMZW5ndGggfHwgMTA7IC8vIE1pbmltdW0gdGV4dCBsZW5ndGggdG8gcHJvY2Vzc1xuICAgICAgICB0aGlzLmZpbmdlcnByaW50cyA9IG5ldyBTZXQoKTsgLy8gU3RvcmVzIDY0LWJpdCBmaW5nZXJwcmludHMgYXMgc3RyaW5nXG4gICAgICAgIHRoaXMuZGVsZXRlZEZpbmdlcnByaW50cyA9IG5ldyBTZXQoKTsgLy8gU3RvcmVzIGZpbmdlcnByaW50cyBvZiBjb250ZW50IG1hcmtlZCBmb3IgZGVsZXRpb25cbiAgICB9XG4gICAgLyoqXG4gICAgICogU3RvcmUgZmluZ2VycHJpbnRzIGZvciBtdWx0aXBsZSBlbGVtZW50c1xuICAgICAqL1xuICAgIHN0b3JlRmluZ2VycHJpbnRzKGVsZW1lbnRzKSB7XG4gICAgICAgIGNvbnN0IHJlc3VsdHMgPSB7XG4gICAgICAgICAgICBwcm9jZXNzZWQ6IDAsXG4gICAgICAgICAgICBzdG9yZWQ6IDAsXG4gICAgICAgICAgICBkdXBsaWNhdGVzOiAwLFxuICAgICAgICAgICAgc2tpcHBlZDogMFxuICAgICAgICB9O1xuICAgICAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgZWxlbWVudHMpIHtcbiAgICAgICAgICAgIGNvbnN0IHRleHQgPSB0aGlzLmV4dHJhY3RUZXh0KGVsZW1lbnQpO1xuICAgICAgICAgICAgLy8gU2tpcCBpZiB0ZXh0IGlzIHRvbyBzaG9ydFxuICAgICAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKSB7XG4gICAgICAgICAgICAgICAgcmVzdWx0cy5za2lwcGVkKys7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBmaW5nZXJwcmludCA9IHRoaXMuZ2VuZXJhdGVTaW1oYXNoKHRleHQpO1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgc2ltaWxhciBmaW5nZXJwcmludCBleGlzdHNcbiAgICAgICAgICAgIGNvbnN0IGV4aXN0cyA9IHRoaXMuZmluZFNpbWlsYXJGaW5nZXJwcmludChmaW5nZXJwcmludCk7XG4gICAgICAgICAgICBpZiAoIWV4aXN0cykge1xuICAgICAgICAgICAgICAgIHRoaXMuZmluZ2VycHJpbnRzLmFkZChmaW5nZXJwcmludCk7XG4gICAgICAgICAgICAgICAgcmVzdWx0cy5zdG9yZWQrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHJlc3VsdHMuZHVwbGljYXRlcysrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmVzdWx0cy5wcm9jZXNzZWQrKztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gcmVzdWx0cztcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYW4gZWxlbWVudCdzIGZpbmdlcnByaW50IChvciBzaW1pbGFyKSBhbHJlYWR5IGV4aXN0c1xuICAgICAqL1xuICAgIGNoZWNrRmluZ2VycHJpbnRFeGlzdHMoZWxlbWVudCkge1xuICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgLy8gU2tpcCBpZiB0ZXh0IGlzIHRvbyBzaG9ydFxuICAgICAgICBpZiAodGV4dC5sZW5ndGggPCB0aGlzLm1pblRleHRMZW5ndGgpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBmaW5nZXJwcmludCA9IHRoaXMuZ2VuZXJhdGVTaW1oYXNoKHRleHQpO1xuICAgICAgICBjb25zdCBzaW1pbGFyRmluZ2VycHJpbnQgPSB0aGlzLmZpbmRTaW1pbGFyRmluZ2VycHJpbnQoZmluZ2VycHJpbnQpO1xuICAgICAgICByZXR1cm4gISFzaW1pbGFyRmluZ2VycHJpbnQ7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdlbmVyYXRlIFNpbWhhc2ggZmluZ2VycHJpbnQgZnJvbSB0ZXh0XG4gICAgICovXG4gICAgZ2VuZXJhdGVTaW1oYXNoKHRleHQpIHtcbiAgICAgICAgY29uc3Qgbm9ybWFsaXplZFRleHQgPSB0aGlzLm5vcm1hbGl6ZVRleHQodGV4dCk7XG4gICAgICAgIGNvbnN0IHNoaW5nbGVzID0gdGhpcy5jcmVhdGVTaGluZ2xlcyhub3JtYWxpemVkVGV4dCwgdGhpcy5zaGluZ2xlU2l6ZSk7XG4gICAgICAgIC8vIEluaXRpYWxpemUgYml0IGNvdW50ZXJzIGZvciA2NCBwb3NpdGlvbnNcbiAgICAgICAgY29uc3QgYml0Q291bnRzID0gbmV3IEFycmF5KDY0KS5maWxsKDApO1xuICAgICAgICAvLyBQcm9jZXNzIGVhY2ggc2hpbmdsZVxuICAgICAgICBmb3IgKGNvbnN0IHNoaW5nbGUgb2Ygc2hpbmdsZXMpIHtcbiAgICAgICAgICAgIC8vIEdldCA2NC1iaXQgaGFzaCBmb3IgdGhpcyBzaGluZ2xlXG4gICAgICAgICAgICBjb25zdCBoYXNoID0gdGhpcy5oYXNoNjQoc2hpbmdsZSk7XG4gICAgICAgICAgICAvLyBWb3RlIG9uIGVhY2ggYml0IHBvc2l0aW9uXG4gICAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY0OyBpKyspIHtcbiAgICAgICAgICAgICAgICBjb25zdCBiaXQgPSAoaGFzaCA+PiBCaWdJbnQoaSkpICYgMW47XG4gICAgICAgICAgICAgICAgYml0Q291bnRzW2ldICs9IGJpdCA9PT0gMW4gPyAxIDogLTE7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gQnVpbGQgZmluYWwgZmluZ2VycHJpbnQgYmFzZWQgb24gdm90ZXNcbiAgICAgICAgbGV0IGZpbmdlcnByaW50ID0gMG47XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjQ7IGkrKykge1xuICAgICAgICAgICAgaWYgKGJpdENvdW50c1tpXSA+IDApIHtcbiAgICAgICAgICAgICAgICBmaW5nZXJwcmludCB8PSAoMW4gPDwgQmlnSW50KGkpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyBSZXR1cm4gYXMgaGV4IHN0cmluZyBmb3Igc3RvcmFnZVxuICAgICAgICByZXR1cm4gZmluZ2VycHJpbnQudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDE2LCAnMCcpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBOb3JtYWxpemUgdGV4dCBmb3IgY29uc2lzdGVudCBwcm9jZXNzaW5nXG4gICAgICovXG4gICAgbm9ybWFsaXplVGV4dCh0ZXh0KSB7XG4gICAgICAgIHJldHVybiB0ZXh0XG4gICAgICAgICAgICAudG9Mb3dlckNhc2UoKSAvLyBDb252ZXJ0IHRvIGxvd2VyY2FzZVxuICAgICAgICAgICAgLnJlcGxhY2UoL1xccysvZywgJyAnKSAvLyBDb2xsYXBzZSBhbGwgd2hpdGVzcGFjZSB0byBzaW5nbGUgc3BhY2VzXG4gICAgICAgICAgICAucmVwbGFjZSgvW15cXHdcXHNdL2csICcnKSAvLyBSZW1vdmUgcHVuY3R1YXRpb24sIGtlZXAgYWxwaGFudW1lcmljICsgc3BhY2VzXG4gICAgICAgICAgICAudHJpbSgpIC8vIFJlbW92ZSBsZWFkaW5nL3RyYWlsaW5nIHNwYWNlc1xuICAgICAgICAgICAgLnJlcGxhY2UoL1xcZCsvZywgJ05VTScpOyAvLyBSZXBsYWNlIG51bWJlcnMgd2l0aCB0b2tlblxuICAgIH1cbiAgICAvKipcbiAgICAgKiBDcmVhdGUgc2hpbmdsZXMgKG4tZ3JhbXMpIGZyb20gdGV4dFxuICAgICAqL1xuICAgIGNyZWF0ZVNoaW5nbGVzKHRleHQsIHNpemUpIHtcbiAgICAgICAgY29uc3Qgd29yZHMgPSB0ZXh0LnNwbGl0KCcgJykuZmlsdGVyKHdvcmQgPT4gd29yZC5sZW5ndGggPiAwKTtcbiAgICAgICAgaWYgKHdvcmRzLmxlbmd0aCA8IHNpemUpIHtcbiAgICAgICAgICAgIHJldHVybiBbdGV4dF07IC8vIFJldHVybiB3aG9sZSB0ZXh0IGlmIHRvbyBzaG9ydFxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHNoaW5nbGVzID0gW107XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHdvcmRzLmxlbmd0aCAtIHNpemU7IGkrKykge1xuICAgICAgICAgICAgc2hpbmdsZXMucHVzaCh3b3Jkcy5zbGljZShpLCBpICsgc2l6ZSkuam9pbignICcpKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gc2hpbmdsZXM7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENhbGN1bGF0ZSBIYW1taW5nIGRpc3RhbmNlIGJldHdlZW4gdHdvIGZpbmdlcnByaW50c1xuICAgICAqL1xuICAgIGhhbW1pbmdEaXN0YW5jZShmcDEsIGZwMikge1xuICAgICAgICAvLyBDb252ZXJ0IGhleCBzdHJpbmdzIHRvIEJpZ0ludFxuICAgICAgICBjb25zdCBuMSA9IEJpZ0ludCgnMHgnICsgZnAxKTtcbiAgICAgICAgY29uc3QgbjIgPSBCaWdJbnQoJzB4JyArIGZwMik7XG4gICAgICAgIC8vIFhPUiB0byBmaW5kIGRpZmZlcmluZyBiaXRzXG4gICAgICAgIGxldCB4b3IgPSBuMSBeIG4yO1xuICAgICAgICAvLyBDb3VudCBzZXQgYml0cyAoQnJpYW4gS2VybmlnaGFuJ3MgYWxnb3JpdGhtKVxuICAgICAgICBsZXQgY291bnQgPSAwO1xuICAgICAgICB3aGlsZSAoeG9yICE9PSAwbikge1xuICAgICAgICAgICAgeG9yICY9IHhvciAtIDFuO1xuICAgICAgICAgICAgY291bnQrKztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gY291bnQ7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEZpbmQgaWYgYSBzaW1pbGFyIGZpbmdlcnByaW50IGV4aXN0cyBpbiBzdG9yYWdlXG4gICAgICovXG4gICAgZmluZFNpbWlsYXJGaW5nZXJwcmludChmaW5nZXJwcmludCkge1xuICAgICAgICBmb3IgKGNvbnN0IHN0b3JlZCBvZiB0aGlzLmZpbmdlcnByaW50cykge1xuICAgICAgICAgICAgY29uc3QgZGlzdGFuY2UgPSB0aGlzLmhhbW1pbmdEaXN0YW5jZShmaW5nZXJwcmludCwgc3RvcmVkKTtcbiAgICAgICAgICAgIGlmIChkaXN0YW5jZSA8PSB0aGlzLmhhbW1pbmdUaHJlc2hvbGQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gc3RvcmVkO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZW5lcmF0ZSA2NC1iaXQgaGFzaCBmcm9tIHN0cmluZ1xuICAgICAqL1xuICAgIGhhc2g2NChzdHIpIHtcbiAgICAgICAgLy8gVXNlIHR3byBkaWZmZXJlbnQgMzItYml0IGhhc2hlcyB0byBjcmVhdGUgNjQtYml0IGhhc2hcbiAgICAgICAgY29uc3QgaDEgPSB0aGlzLmhhc2gzMihzdHIsIDB4OTc0N2IyOGMpO1xuICAgICAgICBjb25zdCBoMiA9IHRoaXMuaGFzaDMyKHN0ciwgMHg3ZWQ1NThjYyk7XG4gICAgICAgIC8vIENvbWJpbmUgaW50byA2NC1iaXQgdmFsdWVcbiAgICAgICAgcmV0dXJuIChCaWdJbnQoaDEpIDw8IDMybikgfCBCaWdJbnQoaDIpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTaW1wbGUgMzItYml0IGhhc2ggZnVuY3Rpb24gKG11cm11ci1pbnNwaXJlZClcbiAgICAgKi9cbiAgICBoYXNoMzIoc3RyLCBzZWVkID0gMCkge1xuICAgICAgICBsZXQgaGFzaCA9IHNlZWQ7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RyLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCBjaGFyID0gc3RyLmNoYXJDb2RlQXQoaSk7XG4gICAgICAgICAgICBoYXNoID0gKChoYXNoIDw8IDUpIC0gaGFzaCkgKyBjaGFyO1xuICAgICAgICAgICAgaGFzaCA9IGhhc2ggJiBoYXNoOyAvLyBDb252ZXJ0IHRvIDMyLWJpdCBpbnRlZ2VyXG4gICAgICAgIH1cbiAgICAgICAgLy8gRmluYWwgbWl4aW5nXG4gICAgICAgIGhhc2ggXj0gaGFzaCA+Pj4gMTY7XG4gICAgICAgIGhhc2ggPSBNYXRoLmltdWwoaGFzaCwgMHg4NWViY2E2Yik7XG4gICAgICAgIGhhc2ggXj0gaGFzaCA+Pj4gMTM7XG4gICAgICAgIGhhc2ggPSBNYXRoLmltdWwoaGFzaCwgMHhjMmIyYWUzNSk7XG4gICAgICAgIGhhc2ggXj0gaGFzaCA+Pj4gMTY7XG4gICAgICAgIHJldHVybiBoYXNoID4+PiAwOyAvLyBFbnN1cmUgdW5zaWduZWQgMzItYml0XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEV4dHJhY3QgdGV4dCBmcm9tIGVsZW1lbnRcbiAgICAgKi9cbiAgICBleHRyYWN0VGV4dChlbGVtZW50KSB7XG4gICAgICAgIHJldHVybiAoZWxlbWVudC5pbm5lclRleHQgfHwgZWxlbWVudC50ZXh0Q29udGVudCB8fCAnJykudHJpbSgpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDbGVhciBhbGwgc3RvcmVkIGZpbmdlcnByaW50c1xuICAgICAqL1xuICAgIGNsZWFyKCkge1xuICAgICAgICB0aGlzLmZpbmdlcnByaW50cy5jbGVhcigpO1xuICAgICAgICB0aGlzLmRlbGV0ZWRGaW5nZXJwcmludHMuY2xlYXIoKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IHN0YXRpc3RpY3MgYWJvdXQgc3RvcmVkIGZpbmdlcnByaW50c1xuICAgICAqL1xuICAgIGdldFN0YXRzKCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgdG90YWxGaW5nZXJwcmludHM6IHRoaXMuZmluZ2VycHJpbnRzLnNpemUsXG4gICAgICAgICAgICBkZWxldGVkRmluZ2VycHJpbnRzOiB0aGlzLmRlbGV0ZWRGaW5nZXJwcmludHMuc2l6ZSxcbiAgICAgICAgICAgIGhhbW1pbmdUaHJlc2hvbGQ6IHRoaXMuaGFtbWluZ1RocmVzaG9sZCxcbiAgICAgICAgICAgIHNoaW5nbGVTaXplOiB0aGlzLnNoaW5nbGVTaXplLFxuICAgICAgICAgICAgbWluVGV4dExlbmd0aDogdGhpcy5taW5UZXh0TGVuZ3RoXG4gICAgICAgIH07XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFNldCBIYW1taW5nIGRpc3RhbmNlIHRocmVzaG9sZFxuICAgICAqL1xuICAgIHNldEhhbW1pbmdUaHJlc2hvbGQodGhyZXNob2xkKSB7XG4gICAgICAgIHRoaXMuaGFtbWluZ1RocmVzaG9sZCA9IHRocmVzaG9sZDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgY29udGVudCBzaG91bGQgYmUgYXV0b21hdGljYWxseSBkZWxldGVkIGJhc2VkIG9uIHByZXZpb3VzIEFJIGRlY2lzaW9uc1xuICAgICAqL1xuICAgIGNoZWNrRm9yQXV0b0RlbGV0ZShlbGVtZW50KSB7XG4gICAgICAgIGNvbnN0IHRleHQgPSB0aGlzLmV4dHJhY3RUZXh0KGVsZW1lbnQpO1xuICAgICAgICAvLyBTa2lwIGlmIHRleHQgaXMgdG9vIHNob3J0XG4gICAgICAgIGlmICh0ZXh0Lmxlbmd0aCA8IHRoaXMubWluVGV4dExlbmd0aCkge1xuICAgICAgICAgICAgcmV0dXJuIHsgc2hvdWxkRGVsZXRlOiBmYWxzZSwgcmVhc29uOiAndGV4dF90b29fc2hvcnQnIH07XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgZmluZ2VycHJpbnQgPSB0aGlzLmdlbmVyYXRlU2ltaGFzaCh0ZXh0KTtcbiAgICAgICAgLy8gQ2hlY2sgaWYgc2ltaWxhciBkZWxldGVkIGZpbmdlcnByaW50IGV4aXN0c1xuICAgICAgICBjb25zdCBkZWxldGVkTWF0Y2ggPSB0aGlzLmZpbmRTaW1pbGFyRGVsZXRlZEZpbmdlcnByaW50KGZpbmdlcnByaW50KTtcbiAgICAgICAgaWYgKGRlbGV0ZWRNYXRjaCkge1xuICAgICAgICAgICAgY29uc3QgZGlzdGFuY2UgPSB0aGlzLmhhbW1pbmdEaXN0YW5jZShmaW5nZXJwcmludCwgZGVsZXRlZE1hdGNoKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc2hvdWxkRGVsZXRlOiB0cnVlLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogJ3NpbWlsYXJfdG9fZGVsZXRlZCcsXG4gICAgICAgICAgICAgICAgbWF0Y2hlZEZpbmdlcnByaW50OiBkZWxldGVkTWF0Y2gsXG4gICAgICAgICAgICAgICAgZGlzdGFuY2U6IGRpc3RhbmNlXG4gICAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHsgc2hvdWxkRGVsZXRlOiBmYWxzZSwgcmVhc29uOiAnbm9fZGVsZXRlZF9tYXRjaCcgfTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBNYXJrIGZpbmdlcnByaW50cyBhcyBkZWxldGVkIGJhc2VkIG9uIGVsZW1lbnRzIHRoYXQgd2VyZSBoaWRkZW4gYnkgQUlcbiAgICAgKi9cbiAgICBtYXJrRmluZ2VycHJpbnRzQXNEZWxldGVkKGVsZW1lbnRzKSB7XG4gICAgICAgIGNvbnN0IHJlc3VsdHMgPSB7XG4gICAgICAgICAgICBwcm9jZXNzZWQ6IDAsXG4gICAgICAgICAgICBzdG9yZWQ6IDAsXG4gICAgICAgICAgICBkdXBsaWNhdGVzOiAwLFxuICAgICAgICAgICAgc2tpcHBlZDogMFxuICAgICAgICB9O1xuICAgICAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgZWxlbWVudHMpIHtcbiAgICAgICAgICAgIGNvbnN0IHRleHQgPSB0aGlzLmV4dHJhY3RUZXh0KGVsZW1lbnQpO1xuICAgICAgICAgICAgLy8gU2tpcCBpZiB0ZXh0IGlzIHRvbyBzaG9ydFxuICAgICAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKSB7XG4gICAgICAgICAgICAgICAgcmVzdWx0cy5za2lwcGVkKys7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb25zdCBmaW5nZXJwcmludCA9IHRoaXMuZ2VuZXJhdGVTaW1oYXNoKHRleHQpO1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgYWxyZWFkeSBtYXJrZWQgYXMgZGVsZXRlZFxuICAgICAgICAgICAgY29uc3QgYWxyZWFkeURlbGV0ZWQgPSB0aGlzLmZpbmRTaW1pbGFyRGVsZXRlZEZpbmdlcnByaW50KGZpbmdlcnByaW50KTtcbiAgICAgICAgICAgIGlmICghYWxyZWFkeURlbGV0ZWQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmRlbGV0ZWRGaW5nZXJwcmludHMuYWRkKGZpbmdlcnByaW50KTtcbiAgICAgICAgICAgICAgICByZXN1bHRzLnN0b3JlZCsrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgcmVzdWx0cy5kdXBsaWNhdGVzKys7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXN1bHRzLnByb2Nlc3NlZCsrO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiByZXN1bHRzO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBGaW5kIGlmIGEgc2ltaWxhciBkZWxldGVkIGZpbmdlcnByaW50IGV4aXN0c1xuICAgICAqL1xuICAgIGZpbmRTaW1pbGFyRGVsZXRlZEZpbmdlcnByaW50KGZpbmdlcnByaW50KSB7XG4gICAgICAgIGZvciAoY29uc3QgZGVsZXRlZEZpbmdlcnByaW50IG9mIHRoaXMuZGVsZXRlZEZpbmdlcnByaW50cykge1xuICAgICAgICAgICAgY29uc3QgZGlzdGFuY2UgPSB0aGlzLmhhbW1pbmdEaXN0YW5jZShmaW5nZXJwcmludCwgZGVsZXRlZEZpbmdlcnByaW50KTtcbiAgICAgICAgICAgIGlmIChkaXN0YW5jZSA8PSB0aGlzLmhhbW1pbmdUaHJlc2hvbGQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZGVsZXRlZEZpbmdlcnByaW50O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbn1cbiIsImltcG9ydCB7IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSwgU0lNUExFX0NPTlRFTlRfVEFHUywgR1JJRF9WQUxJREFUSU9OIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5leHBvcnQgY2xhc3MgR3JpZERldGVjdG9yIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy50YWdzVG9JZ25vcmUgPSBbXTtcbiAgICAgICAgdGhpcy5zaWduYXR1cmVDYWNoZSA9IG5ldyBNYXAoKTtcbiAgICAgICAgdGhpcy5hbmNlc3RvckNhY2hlID0gbmV3IE1hcCgpO1xuICAgIH1cbiAgICBzZXRUYWdzVG9JZ25vcmUodGFncykge1xuICAgICAgICB0aGlzLnRhZ3NUb0lnbm9yZSA9IHRhZ3MgfHwgW107XG4gICAgfVxuICAgIGZpbmRBbGxHcmlkQ29udGFpbmVycygpIHtcbiAgICAgICAgLy8gQ2xlYXIgY2FjaGVzIGF0IHRoZSBzdGFydCBvZiBlYWNoIHJ1biB0byBlbnN1cmUgZGF0YSBpcyBub3Qgc3RhbGVcbiAgICAgICAgdGhpcy5zaWduYXR1cmVDYWNoZS5jbGVhcigpO1xuICAgICAgICB0aGlzLmFuY2VzdG9yQ2FjaGUuY2xlYXIoKTtcbiAgICAgICAgY29uc3QgZm91bmRHcmlkcyA9IG5ldyBTZXQoKTtcbiAgICAgICAgY29uc3QgYWxsRWxlbWVudHMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCJib2R5ICpcIikpO1xuICAgICAgICAvLyBNZXJnZSBoYXJkY29kZWQgdGFncyB3aXRoIHVzZXItZGVmaW5lZCBzZWxlY3RvcnNcbiAgICAgICAgY29uc3QgYWxsU2VsZWN0b3JzVG9JZ25vcmUgPSBbXG4gICAgICAgICAgICAuLi5BcnJheS5mcm9tKEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSksXG4gICAgICAgICAgICAuLi50aGlzLnRhZ3NUb0lnbm9yZVxuICAgICAgICBdO1xuICAgICAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgYWxsRWxlbWVudHMpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIGVsZW1lbnQgbWF0Y2hlcyBhbnkgQ1NTIHNlbGVjdG9yIHRvIGlnbm9yZVxuICAgICAgICAgICAgaWYgKHRoaXMubWF0Y2hlc0FueVNlbGVjdG9yKGVsZW1lbnQsIGFsbFNlbGVjdG9yc1RvSWdub3JlKSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgbGV0IGlzUHJvY2Vzc2VkID0gZmFsc2U7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgZm91bmRHcmlkcykge1xuICAgICAgICAgICAgICAgIGlmIChncmlkLmNvbnRhaW5zKGVsZW1lbnQpKSB7XG4gICAgICAgICAgICAgICAgICAgIGlzUHJvY2Vzc2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGlzUHJvY2Vzc2VkKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgLy8gRmluZCwgdmFsaWRhdGUsIGFuZCBhZGQgdGhlIGdyaWRcbiAgICAgICAgICAgIGNvbnN0IGdyaWRDb250YWluZXIgPSB0aGlzLmZpbmRHcmlkQ29udGFpbmVyKGVsZW1lbnQpO1xuICAgICAgICAgICAgaWYgKGdyaWRDb250YWluZXIgJiZcbiAgICAgICAgICAgICAgICAhZm91bmRHcmlkcy5oYXMoZ3JpZENvbnRhaW5lcikgJiZcbiAgICAgICAgICAgICAgICB0aGlzLmlzR3JpZFZhbGlkKGdyaWRDb250YWluZXIpKSB7XG4gICAgICAgICAgICAgICAgLy8gQ2hlY2sgaWYgZ3JpZCBjb250YWluZXIgbWF0Y2hlcyBhbnkgQ1NTIHNlbGVjdG9yIHRvIGlnbm9yZVxuICAgICAgICAgICAgICAgIGlmICh0aGlzLm1hdGNoZXNBbnlTZWxlY3RvcihncmlkQ29udGFpbmVyLCBhbGxTZWxlY3RvcnNUb0lnbm9yZSkpIHtcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGZvdW5kR3JpZHMuYWRkKGdyaWRDb250YWluZXIpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGdyaWRzQXJyYXkgPSBBcnJheS5mcm9tKGZvdW5kR3JpZHMpO1xuICAgICAgICByZXR1cm4gZ3JpZHNBcnJheTtcbiAgICB9XG4gICAgZmluZEdyaWRDb250YWluZXIoc3RhcnRFbGVtZW50KSB7XG4gICAgICAgIGNvbnN0IGNhcmRFbGVtZW50ID0gdGhpcy5maW5kQ2FyZEFuY2VzdG9yKHN0YXJ0RWxlbWVudCk7XG4gICAgICAgIHJldHVybiBjYXJkRWxlbWVudCAmJiBjYXJkRWxlbWVudC5wYXJlbnRFbGVtZW50XG4gICAgICAgICAgICA/IGNhcmRFbGVtZW50LnBhcmVudEVsZW1lbnRcbiAgICAgICAgICAgIDogbnVsbDtcbiAgICB9XG4gICAgZmluZENhcmRBbmNlc3RvcihhbmNob3JFbGVtZW50KSB7XG4gICAgICAgIGlmICh0aGlzLmFuY2VzdG9yQ2FjaGUuaGFzKGFuY2hvckVsZW1lbnQpKSB7XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5hbmNlc3RvckNhY2hlLmdldChhbmNob3JFbGVtZW50KTtcbiAgICAgICAgfVxuICAgICAgICBsZXQgY3VycmVudE5vZGUgPSBhbmNob3JFbGVtZW50O1xuICAgICAgICBsZXQgYmVzdENhbmRpZGF0ZSA9IG51bGw7XG4gICAgICAgIGxldCBoaWdoZXN0U2NvcmUgPSAwO1xuICAgICAgICBjb25zdCBtYXhEZXB0aCA9IEdSSURfVkFMSURBVElPTi5NQVhfQ0FSRF9ERVBUSDtcbiAgICAgICAgY29uc3Qgdmlld3BvcnRXaWR0aCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5jbGllbnRXaWR0aDtcbiAgICAgICAgY29uc3QgTUlOX1NJTUlMQVJfSVRFTVMgPSBHUklEX1ZBTElEQVRJT04uTUlOX1NJTUlMQVJfSVRFTVM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbWF4RGVwdGggJiYgY3VycmVudE5vZGUgJiYgY3VycmVudE5vZGUucGFyZW50RWxlbWVudDsgaSsrKSB7XG4gICAgICAgICAgICBjdXJyZW50Tm9kZSA9IGN1cnJlbnROb2RlLnBhcmVudEVsZW1lbnQ7XG4gICAgICAgICAgICBpZiAoY3VycmVudE5vZGUudGFnTmFtZSA9PT0gXCJCT0RZXCIgfHwgY3VycmVudE5vZGUudGFnTmFtZSA9PT0gXCJIVE1MXCIpXG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjb25zdCBlbGVtZW50V2lkdGggPSBjdXJyZW50Tm9kZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS53aWR0aDtcbiAgICAgICAgICAgIGlmIChlbGVtZW50V2lkdGggLyB2aWV3cG9ydFdpZHRoID4gR1JJRF9WQUxJREFUSU9OLlZJRVdQT1JUX1dJRFRIX1RIUkVTSE9MRClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHBhcmVudCA9IGN1cnJlbnROb2RlLnBhcmVudEVsZW1lbnQ7XG4gICAgICAgICAgICBpZiAoIXBhcmVudClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIC8vIC0tLSBTY29yaW5nIExvZ2ljIC0tLVxuICAgICAgICAgICAgLy8gMS4gQ2x1c3RlciBTY29yZTogSG93IG1hbnkgc2libGluZ3MgaGF2ZSB0aGUgc2FtZSBzdHJ1Y3R1cmU/XG4gICAgICAgICAgICBjb25zdCBzaWJsaW5ncyA9IEFycmF5LmZyb20ocGFyZW50LmNoaWxkcmVuKTtcbiAgICAgICAgICAgIGNvbnN0IG91clNpZ25hdHVyZSA9IHRoaXMuZ2VuZXJhdGVEZWVwU2lnbmF0dXJlKGN1cnJlbnROb2RlKTtcbiAgICAgICAgICAgIGNvbnN0IG1hdGNoQ291bnQgPSBzaWJsaW5ncy5maWx0ZXIoKHMpID0+IHRoaXMuZ2VuZXJhdGVEZWVwU2lnbmF0dXJlKHMpID09PSBvdXJTaWduYXR1cmUpLmxlbmd0aDtcbiAgICAgICAgICAgIGlmIChtYXRjaENvdW50IDwgTUlOX1NJTUlMQVJfSVRFTVMpXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBDTFVTVEVSX1NDT1JFX0NBUCA9IEdSSURfVkFMSURBVElPTi5DTFVTVEVSX1NDT1JFX0NBUDtcbiAgICAgICAgICAgIGNvbnN0IGNsdXN0ZXJTdHJlbmd0aFNjb3JlID0gTWF0aC5taW4obWF0Y2hDb3VudCwgQ0xVU1RFUl9TQ09SRV9DQVApIC8gQ0xVU1RFUl9TQ09SRV9DQVA7XG4gICAgICAgICAgICAvLyAyLiBDb250YWlubWVudCBTY29yZTogRG9lcyB0aGlzIGVsZW1lbnQgbG9vayBsaWtlIGEgY29udGFpbmVyP1xuICAgICAgICAgICAgY29uc3QgY2hpbGRyZW4gPSBBcnJheS5mcm9tKGN1cnJlbnROb2RlLmNoaWxkcmVuKTtcbiAgICAgICAgICAgIGxldCBjb250YWlubWVudFNjb3JlID0gMC41OyAvLyBEZWZhdWx0IHNjb3JlXG4gICAgICAgICAgICBpZiAoY2hpbGRyZW4ubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHNpbXBsZUNoaWxkcmVuQ291bnQgPSBjaGlsZHJlbi5maWx0ZXIoKGMpID0+IFNJTVBMRV9DT05URU5UX1RBR1MuaGFzKGMudGFnTmFtZSkpLmxlbmd0aDtcbiAgICAgICAgICAgICAgICBjb25zdCBzaW1wbGljaXR5UmF0aW8gPSBzaW1wbGVDaGlsZHJlbkNvdW50IC8gY2hpbGRyZW4ubGVuZ3RoO1xuICAgICAgICAgICAgICAgIGNvbnRhaW5tZW50U2NvcmUgPSAxIC0gc2ltcGxpY2l0eVJhdGlvO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gQ29tYmluZSBzY29yZXMgKGNsdXN0ZXIgc3RyZW5ndGggaXMgbW9yZSBpbXBvcnRhbnQpXG4gICAgICAgICAgICBjb25zdCBmaW5hbFNjb3JlID0gY2x1c3RlclN0cmVuZ3RoU2NvcmUgKiAwLjYgKyBjb250YWlubWVudFNjb3JlICogMC40O1xuICAgICAgICAgICAgaWYgKGZpbmFsU2NvcmUgPiBoaWdoZXN0U2NvcmUpIHtcbiAgICAgICAgICAgICAgICBoaWdoZXN0U2NvcmUgPSBmaW5hbFNjb3JlO1xuICAgICAgICAgICAgICAgIGJlc3RDYW5kaWRhdGUgPSBjdXJyZW50Tm9kZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLmFuY2VzdG9yQ2FjaGUuc2V0KGFuY2hvckVsZW1lbnQsIGJlc3RDYW5kaWRhdGUpO1xuICAgICAgICByZXR1cm4gYmVzdENhbmRpZGF0ZTtcbiAgICB9XG4gICAgZ2VuZXJhdGVEZWVwU2lnbmF0dXJlKGVsKSB7XG4gICAgICAgIGlmICghZWwpXG4gICAgICAgICAgICByZXR1cm4gXCJcIjtcbiAgICAgICAgaWYgKHRoaXMuc2lnbmF0dXJlQ2FjaGUuaGFzKGVsKSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuc2lnbmF0dXJlQ2FjaGUuZ2V0KGVsKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBzaWduYXR1cmVQYXJ0cyA9IFtlbC50YWdOYW1lXTtcbiAgICAgICAgY29uc3QgbWF4RGVwdGggPSAzO1xuICAgICAgICBmdW5jdGlvbiB0cmF2ZXJzZShub2RlLCBkZXB0aCwgY291bnRzKSB7XG4gICAgICAgICAgICBpZiAoZGVwdGggPiBtYXhEZXB0aClcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIEFycmF5LmZyb20obm9kZS5jaGlsZHJlbikpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBrZXkgPSBgZCR7ZGVwdGh9XyR7Y2hpbGQudGFnTmFtZX1gO1xuICAgICAgICAgICAgICAgIGNvdW50c1trZXldID0gKGNvdW50c1trZXldIHx8IDApICsgMTtcbiAgICAgICAgICAgICAgICB0cmF2ZXJzZShjaGlsZCwgZGVwdGggKyAxLCBjb3VudHMpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNvdW50cyA9IHt9O1xuICAgICAgICB0cmF2ZXJzZShlbCwgMSwgY291bnRzKTtcbiAgICAgICAgY29uc3Qgc29ydGVkS2V5cyA9IE9iamVjdC5rZXlzKGNvdW50cykuc29ydCgpO1xuICAgICAgICBjb25zdCBzdHJ1Y3R1cmUgPSBzb3J0ZWRLZXlzLm1hcCgoa2V5KSA9PiBgJHtrZXl9OiR7Y291bnRzW2tleV19YCkuam9pbihcIixcIik7XG4gICAgICAgIHNpZ25hdHVyZVBhcnRzLnB1c2goc3RydWN0dXJlKTtcbiAgICAgICAgY29uc3QgcmVzdWx0ID0gc2lnbmF0dXJlUGFydHMuam9pbihcInxcIik7XG4gICAgICAgIHRoaXMuc2lnbmF0dXJlQ2FjaGUuc2V0KGVsLCByZXN1bHQpO1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cbiAgICBpc0dyaWRWYWxpZChncmlkRWxlbWVudCkge1xuICAgICAgICBpZiAoIWdyaWRFbGVtZW50IHx8IGdyaWRFbGVtZW50LmNoaWxkcmVuLmxlbmd0aCA8IEdSSURfVkFMSURBVElPTi5NSU5fQ0hJTERSRU4pXG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIC8vIE1lcmdlIGhhcmRjb2RlZCB0YWdzIHdpdGggdXNlci1kZWZpbmVkIHNlbGVjdG9yc1xuICAgICAgICBjb25zdCBhbGxTZWxlY3RvcnNUb0lnbm9yZSA9IFtcbiAgICAgICAgICAgIC4uLkFycmF5LmZyb20oSEFSRENPREVEX1RBR1NfVE9fSUdOT1JFKSxcbiAgICAgICAgICAgIC4uLnRoaXMudGFnc1RvSWdub3JlXG4gICAgICAgIF07XG4gICAgICAgIC8vIENoZWNrIGlmIGdyaWQgZWxlbWVudCBtYXRjaGVzIGFueSBDU1Mgc2VsZWN0b3IgdG8gaWdub3JlXG4gICAgICAgIGlmICh0aGlzLm1hdGNoZXNBbnlTZWxlY3RvcihncmlkRWxlbWVudCwgYWxsU2VsZWN0b3JzVG9JZ25vcmUpKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2hpbGRyZW5XaXRoVGV4dCA9IEFycmF5LmZyb20oZ3JpZEVsZW1lbnQuY2hpbGRyZW4pLmZpbHRlcigoY2hpbGQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVsZW1lbnQgPSBjaGlsZDtcbiAgICAgICAgICAgIHJldHVybiBlbGVtZW50LmlubmVyVGV4dCAmJiBlbGVtZW50LmlubmVyVGV4dC50cmltKCkubGVuZ3RoID4gR1JJRF9WQUxJREFUSU9OLk1JTl9URVhUX0xFTkdUSDtcbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnN0IE1JTl9WQUxJRF9DSElMRFJFTiA9IEdSSURfVkFMSURBVElPTi5NSU5fQ0hJTERSRU47XG4gICAgICAgIHJldHVybiBjaGlsZHJlbldpdGhUZXh0Lmxlbmd0aCA+PSBNSU5fVkFMSURfQ0hJTERSRU47XG4gICAgfVxuICAgIGdldFZhbGlkR3JpZENoaWxkcmVuKGdyaWRFbGVtZW50KSB7XG4gICAgICAgIGlmICghZ3JpZEVsZW1lbnQgfHwgIWRvY3VtZW50LmNvbnRhaW5zKGdyaWRFbGVtZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNoaWxkcmVuID0gQXJyYXkuZnJvbShncmlkRWxlbWVudC5jaGlsZHJlbik7XG4gICAgICAgIC8vIE1lcmdlIGhhcmRjb2RlZCB0YWdzIHdpdGggdXNlci1kZWZpbmVkIHNlbGVjdG9yc1xuICAgICAgICBjb25zdCBhbGxTZWxlY3RvcnNUb0lnbm9yZSA9IFtcbiAgICAgICAgICAgIC4uLkFycmF5LmZyb20oSEFSRENPREVEX1RBR1NfVE9fSUdOT1JFKSxcbiAgICAgICAgICAgIC4uLnRoaXMudGFnc1RvSWdub3JlXG4gICAgICAgIF07XG4gICAgICAgIGNvbnN0IHZhbGlkQ2hpbGRyZW4gPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjaGlsZHJlbi5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgY2hpbGQgPSBjaGlsZHJlbltpXTtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIGNoaWxkIG1hdGNoZXMgYW55IENTUyBzZWxlY3RvciB0byBpZ25vcmVcbiAgICAgICAgICAgIGlmICh0aGlzLm1hdGNoZXNBbnlTZWxlY3RvcihjaGlsZCwgYWxsU2VsZWN0b3JzVG9JZ25vcmUpKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB2YWxpZENoaWxkcmVuLnB1c2goY2hpbGQpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB2YWxpZENoaWxkcmVuO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiBhbiBlbGVtZW50IG1hdGNoZXMgYW55IG9mIHRoZSBwcm92aWRlZCBDU1Mgc2VsZWN0b3JzXG4gICAgICovXG4gICAgbWF0Y2hlc0FueVNlbGVjdG9yKGVsZW1lbnQsIHNlbGVjdG9ycykge1xuICAgICAgICBpZiAoIWVsZW1lbnQgfHwgIXNlbGVjdG9ycyB8fCBzZWxlY3RvcnMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChjb25zdCBzZWxlY3RvciBvZiBzZWxlY3RvcnMpIHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgaWYgKGVsZW1lbnQubWF0Y2hlcyhzZWxlY3RvcikpIHtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgICAgICAvLyBJbnZhbGlkIHNlbGVjdG9yLCBza2lwIGl0XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbn1cbiIsImltcG9ydCB7IEdyaWREZXRlY3RvciB9IGZyb20gJy4vR3JpZERldGVjdG9yJztcbmV4cG9ydCBjbGFzcyBHcmlkTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuZ3JpZHMgPSBbXTtcbiAgICAgICAgdGhpcy5ncmlkSW5kZXggPSAwO1xuICAgICAgICB0aGlzLmdyaWREZXRlY3RvciA9IG5ldyBHcmlkRGV0ZWN0b3IoKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogRmluZHMgdGhlIGJlc3QgQ1NTIHNlbGVjdG9yIGZvciBhIGdpdmVuIERPTSBlbGVtZW50LCBwcmlvcml0aXppbmcgZGF0YS0qIGFuZCBhcmlhLSogYXR0cmlidXRlcy5cbiAgICAgKiBAcGFyYW0ge0VsZW1lbnR9IGVsZW1lbnQgVGhlIERPTSBlbGVtZW50IGZvciB3aGljaCB0byBmaW5kIGEgc2VsZWN0b3IuXG4gICAgICogQHJldHVybnMge3N0cmluZ30gVGhlIGJlc3QgQ1NTIHNlbGVjdG9yIGZvciB0aGUgZWxlbWVudC5cbiAgICAgKi9cbiAgICBnZXRCZXN0QWNjZXNzaWJpbGl0eVNlbGVjdG9yKGVsZW1lbnQpIHtcbiAgICAgICAgaWYgKCEoZWxlbWVudCBpbnN0YW5jZW9mIEVsZW1lbnQpKSB7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ0ludmFsaWQgaW5wdXQ6IFRoZSBwcm92aWRlZCBpbnB1dCBpcyBub3QgYSBET00gZWxlbWVudC4nKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBBQ0NFU1NJQklMSVRZX0FUVFJTID0gW1xuICAgICAgICAgICAgJ2RhdGEtJyxcbiAgICAgICAgICAgICdhcmlhLScsXG4gICAgICAgICAgICAncm9sZScsXG4gICAgICAgICAgICAnYWx0JyxcbiAgICAgICAgICAgICd0aXRsZScsXG4gICAgICAgICAgICAnZm9yJ1xuICAgICAgICBdO1xuICAgICAgICAvKipcbiAgICAgICAgICogQ2hlY2tzIGlmIGEgZ2l2ZW4gc2VsZWN0b3IgdW5pcXVlbHkgaWRlbnRpZmllcyBhbiBlbGVtZW50IGluIHRoZSBkb2N1bWVudC5cbiAgICAgICAgICogQHBhcmFtIHtzdHJpbmd9IHNlbGVjdG9yIFRoZSBDU1Mgc2VsZWN0b3IgdG8gdGVzdC5cbiAgICAgICAgICogQHJldHVybnMge2Jvb2xlYW59IFRydWUgaWYgdGhlIHNlbGVjdG9yIGlzIHVuaXF1ZSwgb3RoZXJ3aXNlIGZhbHNlLlxuICAgICAgICAgKi9cbiAgICAgICAgY29uc3QgaXNVbmlxdWUgPSAoc2VsZWN0b3IpID0+IHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoc2VsZWN0b3IpLmxlbmd0aCA9PT0gMTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhdGNoIChlKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuICAgICAgICAvKipcbiAgICAgICAgICogRXNjYXBlcyBzcGVjaWFsIGNoYXJhY3RlcnMgaW4gYSBzdHJpbmcgZm9yIHVzZSBpbiBhIENTUyBzZWxlY3RvciB2YWx1ZS5cbiAgICAgICAgICogQHBhcmFtIHtzdHJpbmd9IHZhbHVlIFRoZSBzdHJpbmcgdG8gZXNjYXBlLlxuICAgICAgICAgKiBAcmV0dXJucyB7c3RyaW5nfSBUaGUgZXNjYXBlZCBzdHJpbmcuXG4gICAgICAgICAqL1xuICAgICAgICBjb25zdCBlc2NhcGVDc3NWYWx1ZSA9ICh2YWx1ZSkgPT4ge1xuICAgICAgICAgICAgcmV0dXJuIENTUy5lc2NhcGUodmFsdWUpO1xuICAgICAgICB9O1xuICAgICAgICAvLyAxLiBQcmVmZXIgYSB1bmlxdWUgSURcbiAgICAgICAgaWYgKGVsZW1lbnQuaWQpIHtcbiAgICAgICAgICAgIGNvbnN0IGlkU2VsZWN0b3IgPSBgIyR7ZXNjYXBlQ3NzVmFsdWUoZWxlbWVudC5pZCl9YDtcbiAgICAgICAgICAgIGlmIChpc1VuaXF1ZShpZFNlbGVjdG9yKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBpZFNlbGVjdG9yO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHRhZ05hbWUgPSBlbGVtZW50LnRhZ05hbWUudG9Mb3dlckNhc2UoKTtcbiAgICAgICAgY29uc3QgYXR0cmlidXRlcyA9IEFycmF5LmZyb20oZWxlbWVudC5hdHRyaWJ1dGVzKTtcbiAgICAgICAgY29uc3QgcHJlZmVycmVkQXR0cmlidXRlcyA9IGF0dHJpYnV0ZXMuZmlsdGVyKGF0dHIgPT4ge1xuICAgICAgICAgICAgcmV0dXJuIEFDQ0VTU0lCSUxJVFlfQVRUUlMuc29tZShwcmVmaXggPT4gYXR0ci5uYW1lLnN0YXJ0c1dpdGgocHJlZml4KSk7XG4gICAgICAgIH0pO1xuICAgICAgICAvLyAyLiBUcnkgYSBzaW5nbGUgcHJlZmVycmVkIGF0dHJpYnV0ZVxuICAgICAgICBmb3IgKGNvbnN0IGF0dHIgb2YgcHJlZmVycmVkQXR0cmlidXRlcykge1xuICAgICAgICAgICAgY29uc3QgYXR0clNlbGVjdG9yID0gYFske2F0dHIubmFtZX09XCIke2VzY2FwZUNzc1ZhbHVlKGF0dHIudmFsdWUpfVwiXWA7XG4gICAgICAgICAgICBpZiAoaXNVbmlxdWUoYCR7dGFnTmFtZX0ke2F0dHJTZWxlY3Rvcn1gKSkge1xuICAgICAgICAgICAgICAgIHJldHVybiBgJHt0YWdOYW1lfSR7YXR0clNlbGVjdG9yfWA7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gMy4gVHJ5IGEgY29tYmluYXRpb24gb2YgcHJlZmVycmVkIGF0dHJpYnV0ZXNcbiAgICAgICAgaWYgKHByZWZlcnJlZEF0dHJpYnV0ZXMubGVuZ3RoID4gMSkge1xuICAgICAgICAgICAgY29uc3QgY29tYmluZWRBdHRycyA9IHByZWZlcnJlZEF0dHJpYnV0ZXMubWFwKGF0dHIgPT4gYFske2F0dHIubmFtZX09XCIke2VzY2FwZUNzc1ZhbHVlKGF0dHIudmFsdWUpfVwiXWApLmpvaW4oJycpO1xuICAgICAgICAgICAgY29uc3QgY29tYmluZWRTZWxlY3RvciA9IHRhZ05hbWUgKyBjb21iaW5lZEF0dHJzO1xuICAgICAgICAgICAgaWYgKGlzVW5pcXVlKGNvbWJpbmVkU2VsZWN0b3IpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGNvbWJpbmVkU2VsZWN0b3I7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gNC4gVHJhdmVyc2UgdXAgdGhlIERPTSB0cmVlXG4gICAgICAgIGxldCBzZWxlY3RvciA9ICcnO1xuICAgICAgICBsZXQgY3VycmVudEVsZW1lbnQgPSBlbGVtZW50O1xuICAgICAgICB3aGlsZSAoY3VycmVudEVsZW1lbnQgJiYgY3VycmVudEVsZW1lbnQubm9kZVR5cGUgPT09IE5vZGUuRUxFTUVOVF9OT0RFKSB7XG4gICAgICAgICAgICBsZXQgZWxlbWVudFNlbGVjdG9yID0gY3VycmVudEVsZW1lbnQudGFnTmFtZS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICAgICAgY29uc3QgY3VycmVudFByZWZlcnJlZEF0dHJpYnV0ZXMgPSBBcnJheS5mcm9tKGN1cnJlbnRFbGVtZW50LmF0dHJpYnV0ZXMpLmZpbHRlcihhdHRyID0+IHtcbiAgICAgICAgICAgICAgICByZXR1cm4gQUNDRVNTSUJJTElUWV9BVFRSUy5zb21lKHByZWZpeCA9PiBhdHRyLm5hbWUuc3RhcnRzV2l0aChwcmVmaXgpKTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgaWYgKGN1cnJlbnRFbGVtZW50LmlkKSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudFNlbGVjdG9yID0gYCMke2VzY2FwZUNzc1ZhbHVlKGN1cnJlbnRFbGVtZW50LmlkKX1gO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAoY3VycmVudFByZWZlcnJlZEF0dHJpYnV0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnRTZWxlY3RvciArPSBjdXJyZW50UHJlZmVycmVkQXR0cmlidXRlcy5tYXAoYXR0ciA9PiBgWyR7YXR0ci5uYW1lfT1cIiR7ZXNjYXBlQ3NzVmFsdWUoYXR0ci52YWx1ZSl9XCJdYCkuam9pbignJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICBsZXQgc2libGluZyA9IGN1cnJlbnRFbGVtZW50O1xuICAgICAgICAgICAgICAgIGxldCBudGggPSAxO1xuICAgICAgICAgICAgICAgIHdoaWxlICgoc2libGluZyA9IHNpYmxpbmcucHJldmlvdXNFbGVtZW50U2libGluZykpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNpYmxpbmcudGFnTmFtZSA9PT0gY3VycmVudEVsZW1lbnQudGFnTmFtZSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgbnRoKys7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgaWYgKG50aCA+IDEpIHtcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudFNlbGVjdG9yICs9IGA6bnRoLW9mLXR5cGUoJHtudGh9KWA7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc2VsZWN0b3IgPSBzZWxlY3RvciA/IGAke2VsZW1lbnRTZWxlY3Rvcn0gPiAke3NlbGVjdG9yfWAgOiBlbGVtZW50U2VsZWN0b3I7XG4gICAgICAgICAgICBpZiAoaXNVbmlxdWUoc2VsZWN0b3IpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHNlbGVjdG9yO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY3VycmVudEVsZW1lbnQgPSBjdXJyZW50RWxlbWVudC5wYXJlbnRFbGVtZW50O1xuICAgICAgICB9XG4gICAgICAgIC8vIDUuIEZhbGxiYWNrIHRvIGEgYmFzaWMgdGFnIGFuZCBudGgtb2YtdHlwZSBzZWxlY3RvclxuICAgICAgICBsZXQgZmFsbGJhY2tTZWxlY3RvciA9IHRhZ05hbWU7XG4gICAgICAgIGxldCBzaWJsaW5nID0gZWxlbWVudDtcbiAgICAgICAgbGV0IG50aCA9IDE7XG4gICAgICAgIHdoaWxlICgoc2libGluZyA9IHNpYmxpbmcucHJldmlvdXNFbGVtZW50U2libGluZykpIHtcbiAgICAgICAgICAgIGlmIChzaWJsaW5nLnRhZ05hbWUgPT09IGVsZW1lbnQudGFnTmFtZSkge1xuICAgICAgICAgICAgICAgIG50aCsrO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChudGggPiAxKSB7XG4gICAgICAgICAgICBmYWxsYmFja1NlbGVjdG9yICs9IGA6bnRoLW9mLXR5cGUoJHtudGh9KWA7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGlzVW5pcXVlKGZhbGxiYWNrU2VsZWN0b3IpKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsbGJhY2tTZWxlY3RvcjtcbiAgICAgICAgfVxuICAgICAgICAvLyBSZXR1cm4gdGhlIG1vc3Qgc3BlY2lmaWMgc2VsZWN0b3IgZm91bmQsIGV2ZW4gaWYgbm90IHVuaXF1ZVxuICAgICAgICByZXR1cm4gc2VsZWN0b3I7XG4gICAgfVxuICAgIHNldFRhZ3NUb0lnbm9yZSh0YWdzKSB7XG4gICAgICAgIHRoaXMuZ3JpZERldGVjdG9yLnNldFRhZ3NUb0lnbm9yZSh0YWdzKTtcbiAgICB9XG4gICAgZmluZEFsbEdyaWRDb250YWluZXJzKCkge1xuICAgICAgICBjb25zdCBzdGFydFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgICAgY29uc3QgZ3JpZEVsZW1lbnRzID0gdGhpcy5ncmlkRGV0ZWN0b3IuZmluZEFsbEdyaWRDb250YWluZXJzKCk7XG4gICAgICAgIGNvbnN0IGVuZFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgICAgY29uc3QgbmV3R3JpZHMgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkRWxlbWVudCBvZiBncmlkRWxlbWVudHMpIHtcbiAgICAgICAgICAgIGxldCBleGlzdGluZ0dyaWQgPSB0aGlzLmdldEdyaWRCeUVsZW1lbnQoZ3JpZEVsZW1lbnQpO1xuICAgICAgICAgICAgaWYgKGV4aXN0aW5nR3JpZCkge1xuICAgICAgICAgICAgICAgIHRoaXMudXBkYXRlR3JpZENoaWxkcmVuKGV4aXN0aW5nR3JpZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zdCBuZXdHcmlkID0gdGhpcy5hZGRHcmlkKGdyaWRFbGVtZW50KTtcbiAgICAgICAgICAgICAgICBpZiAobmV3R3JpZCkge1xuICAgICAgICAgICAgICAgICAgICBuZXdHcmlkcy5wdXNoKG5ld0dyaWQpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbmV3R3JpZHM7XG4gICAgfVxuICAgIGFkZEdyaWQoZ3JpZEVsZW1lbnQpIHtcbiAgICAgICAgaWYgKCFncmlkRWxlbWVudCB8fCAhZ3JpZEVsZW1lbnQubm9kZVR5cGUpIHtcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGV4aXN0aW5nR3JpZCA9IHRoaXMuZ3JpZHMuZmluZChnID0+IGcuZWxlbWVudCA9PT0gZ3JpZEVsZW1lbnQpO1xuICAgICAgICBpZiAoZXhpc3RpbmdHcmlkKSB7XG4gICAgICAgICAgICByZXR1cm4gZXhpc3RpbmdHcmlkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGdyaWRJZCA9IGBnJHsrK3RoaXMuZ3JpZEluZGV4fWA7XG4gICAgICAgIGNvbnN0IGdyaWRPYmplY3QgPSB7XG4gICAgICAgICAgICBpZDogZ3JpZElkLFxuICAgICAgICAgICAgZWxlbWVudDogZ3JpZEVsZW1lbnQsXG4gICAgICAgICAgICBjaGlsZHJlbjogW11cbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy51cGRhdGVHcmlkQ2hpbGRyZW4oZ3JpZE9iamVjdCk7XG4gICAgICAgIHRoaXMuZ3JpZHMucHVzaChncmlkT2JqZWN0KTtcbiAgICAgICAgcmV0dXJuIGdyaWRPYmplY3Q7XG4gICAgfVxuICAgIHVwZGF0ZUdyaWRDaGlsZHJlbihncmlkT2JqZWN0KSB7XG4gICAgICAgIGlmICghZ3JpZE9iamVjdCB8fCAhZ3JpZE9iamVjdC5lbGVtZW50IHx8ICFkb2N1bWVudC5jb250YWlucyhncmlkT2JqZWN0LmVsZW1lbnQpKSB7XG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdmFsaWRDaGlsZHJlbiA9IHRoaXMuZ3JpZERldGVjdG9yLmdldFZhbGlkR3JpZENoaWxkcmVuKGdyaWRPYmplY3QuZWxlbWVudCk7XG4gICAgICAgIGlmICghZ3JpZE9iamVjdC5jaGlsZHJlbikge1xuICAgICAgICAgICAgZ3JpZE9iamVjdC5jaGlsZHJlbiA9IFtdO1xuICAgICAgICB9XG4gICAgICAgIC8vIEZpbmQgdGhlIGhpZ2hlc3QgaW5kZXggYW1vbmcgZXhpc3RpbmcgY2hpbGRyZW5cbiAgICAgICAgbGV0IG1heEluZGV4ID0gLTE7XG4gICAgICAgIGdyaWRPYmplY3QuY2hpbGRyZW4uZm9yRWFjaChjaGlsZCA9PiB7XG4gICAgICAgICAgICBjb25zdCBpbmRleE1hdGNoID0gY2hpbGQuaWQubWF0Y2goL2MoXFxkKykkLyk7XG4gICAgICAgICAgICBpZiAoaW5kZXhNYXRjaCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gcGFyc2VJbnQoaW5kZXhNYXRjaFsxXSk7XG4gICAgICAgICAgICAgICAgaWYgKGluZGV4ID4gbWF4SW5kZXgpXG4gICAgICAgICAgICAgICAgICAgIG1heEluZGV4ID0gaW5kZXg7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICBsZXQgbmV4dEluZGV4ID0gbWF4SW5kZXggKyAxO1xuICAgICAgICB2YWxpZENoaWxkcmVuLmZvckVhY2goY2hpbGQgPT4ge1xuICAgICAgICAgICAgY29uc3QgaXNBbHJlYWR5VHJhY2tlZCA9IGdyaWRPYmplY3QuY2hpbGRyZW4uc29tZShjID0+IGMuZWxlbWVudCA9PT0gY2hpbGQpO1xuICAgICAgICAgICAgaWYgKCFpc0FscmVhZHlUcmFja2VkKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGRJZCA9IGAke2dyaWRPYmplY3QuaWR9YyR7bmV4dEluZGV4Kyt9YDtcbiAgICAgICAgICAgICAgICBjb25zdCBjaGlsZE9iamVjdCA9IHtcbiAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkSWQsXG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLFxuICAgICAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZC5pbm5lclRleHRcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIGdyaWRPYmplY3QuY2hpbGRyZW4ucHVzaChjaGlsZE9iamVjdCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgZ2V0R3JpZEJ5RWxlbWVudChlbGVtZW50KSB7XG4gICAgICAgIHJldHVybiB0aGlzLmdyaWRzLmZpbmQoZyA9PiBnLmVsZW1lbnQgPT09IGVsZW1lbnQpO1xuICAgIH1cbiAgICBnZXRHcmlkQnlJZChpZCkge1xuICAgICAgICByZXR1cm4gdGhpcy5ncmlkcy5maW5kKGcgPT4gZy5pZCA9PT0gaWQpO1xuICAgIH1cbiAgICBnZXRBbGxHcmlkcygpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZ3JpZHM7XG4gICAgfVxuICAgIGdldEdyaWRKU09OKCkge1xuICAgICAgICBjb25zdCBncmlkU3RydWN0dXJlID0ge1xuICAgICAgICAgICAgdGltZXN0YW1wOiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICAgICAgICB0b3RhbEdyaWRzOiB0aGlzLmdyaWRzLmxlbmd0aCxcbiAgICAgICAgICAgIGdyaWRzOiBbXVxuICAgICAgICB9O1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgdGhpcy5ncmlkcykge1xuICAgICAgICAgICAgY29uc3QgZ3JpZERhdGEgPSB7XG4gICAgICAgICAgICAgICAgaWQ6IGdyaWQuaWQsXG4gICAgICAgICAgICAgICAgdG90YWxDaGlsZHJlbjogZ3JpZC5jaGlsZHJlbi5sZW5ndGgsXG4gICAgICAgICAgICAgICAgZ3JpZFRhZzogdGhpcy5nZXRCZXN0QWNjZXNzaWJpbGl0eVNlbGVjdG9yKGdyaWQuZWxlbWVudCksXG4gICAgICAgICAgICAgICAgY2hpbGRyZW46IGdyaWQuY2hpbGRyZW4ubWFwKGNoaWxkID0+ICh7XG4gICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgdGV4dDogY2hpbGQudGV4dFxuICAgICAgICAgICAgICAgIH0pKVxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIGdyaWRTdHJ1Y3R1cmUuZ3JpZHMucHVzaChncmlkRGF0YSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGdyaWRTdHJ1Y3R1cmU7XG4gICAgfVxuICAgIGdldEVsZW1lbnRzVG9CbHVyKCkge1xuICAgICAgICBjb25zdCBlbGVtZW50cyA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgdGhpcy5ncmlkcykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBncmlkLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgaWYgKCFjaGlsZC5pc0hpZGRlbiAmJiBjaGlsZC5lbGVtZW50ICYmIGRvY3VtZW50LmNvbnRhaW5zKGNoaWxkLmVsZW1lbnQpKSB7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnRzLnB1c2goe1xuICAgICAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICAgICAgZWxlbWVudDogY2hpbGQuZWxlbWVudFxuICAgICAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGVsZW1lbnRzO1xuICAgIH1cbiAgICBnZXRFbGVtZW50c1RvSGlkZShncmlkSW5zdHJ1Y3Rpb25zKSB7XG4gICAgICAgIGNvbnN0IGVsZW1lbnRzID0gW107XG4gICAgICAgIGZvciAoY29uc3QgaW5zdHJ1Y3Rpb25PYmogb2YgZ3JpZEluc3RydWN0aW9ucykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBbZ3JpZElkLCBjaGlsZElkc1RvSGlkZV0gb2YgT2JqZWN0LmVudHJpZXMoaW5zdHJ1Y3Rpb25PYmopKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgZ3JpZCA9IHRoaXMuZ2V0R3JpZEJ5SWQoZ3JpZElkKTtcbiAgICAgICAgICAgICAgICBpZiAoIWdyaWQpXG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGRJZCBvZiBjaGlsZElkc1RvSGlkZSkge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjaGlsZCA9IGdyaWQuY2hpbGRyZW4uZmluZChjID0+IGMuaWQgPT09IGNoaWxkSWQpO1xuICAgICAgICAgICAgICAgICAgICBpZiAoY2hpbGQgJiYgY2hpbGQuZWxlbWVudCAmJiBkb2N1bWVudC5jb250YWlucyhjaGlsZC5lbGVtZW50KSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgZWxlbWVudHMucHVzaCh7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnRcbiAgICAgICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgICAgICAgICAgY2hpbGQuaXNIaWRkZW4gPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBlbGVtZW50cztcbiAgICB9XG4gICAgZ2V0SGlkZGVuRWxlbWVudHMoKSB7XG4gICAgICAgIGNvbnN0IGhpZGRlbkVsZW1lbnRzID0gW107XG4gICAgICAgIGZvciAoY29uc3QgZ3JpZCBvZiB0aGlzLmdyaWRzKSB7XG4gICAgICAgICAgICBjb25zdCBoaWRkZW5DaGlsZHJlbiA9IGdyaWQuY2hpbGRyZW4uZmlsdGVyKGNoaWxkID0+IGNoaWxkLmlzSGlkZGVuKTtcbiAgICAgICAgICAgIGhpZGRlbkVsZW1lbnRzLnB1c2goLi4uaGlkZGVuQ2hpbGRyZW4ubWFwKGNoaWxkID0+ICh7XG4gICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgIHRleHQ6IGNoaWxkLnRleHRcbiAgICAgICAgICAgIH0pKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGhpZGRlbkVsZW1lbnRzO1xuICAgIH1cbiAgICBmaW5kQ2hpbGRCeUlkKGVsZW1lbnRJZCkge1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgdGhpcy5ncmlkcykge1xuICAgICAgICAgICAgY29uc3QgY2hpbGQgPSBncmlkLmNoaWxkcmVuLmZpbmQoYyA9PiBjLmlkID09PSBlbGVtZW50SWQpO1xuICAgICAgICAgICAgaWYgKGNoaWxkKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgZ3JpZCwgY2hpbGQgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgcmVzZXQoKSB7XG4gICAgICAgIHRoaXMuZ3JpZHMgPSBbXTtcbiAgICAgICAgdGhpcy5ncmlkSW5kZXggPSAwO1xuICAgIH1cbiAgICBkZXN0cm95KCkge1xuICAgICAgICB0aGlzLnJlc2V0KCk7XG4gICAgfVxufVxuIiwiaW1wb3J0IHsgTUVTU0FHRV9UWVBFUywgRVZFTlRTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG4vKipcbiAqIEhhbmRsZXMgQ2hyb21lIGV4dGVuc2lvbiBtZXNzYWdpbmdcbiAqL1xuZXhwb3J0IGNsYXNzIE1lc3NhZ2VIYW5kbGVyIHtcbiAgICBjb25zdHJ1Y3RvcihldmVudEJ1cykge1xuICAgICAgICB0aGlzLm1lc3NhZ2VMaXN0ZW5lclNldHVwID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMgPSBldmVudEJ1cztcbiAgICAgICAgLy8gQmluZCBtZXRob2RzXG4gICAgICAgIHRoaXMuaGFuZGxlTWVzc2FnZSA9IHRoaXMuaGFuZGxlTWVzc2FnZS5iaW5kKHRoaXMpO1xuICAgIH1cbiAgICBzZXR1cE1lc3NhZ2VMaXN0ZW5lcigpIHtcbiAgICAgICAgaWYgKHRoaXMubWVzc2FnZUxpc3RlbmVyU2V0dXApIHtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjaHJvbWUucnVudGltZS5vbk1lc3NhZ2UuYWRkTGlzdGVuZXIodGhpcy5oYW5kbGVNZXNzYWdlKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlTGlzdGVuZXJTZXR1cCA9IHRydWU7XG4gICAgfVxuICAgIGhhbmRsZU1lc3NhZ2UobWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgc3dpdGNoIChtZXNzYWdlLnR5cGUpIHtcbiAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5ESVNBQkxFOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlRGlzYWJsZShtZXNzYWdlLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLkVOQUJMRTpcbiAgICAgICAgICAgICAgICB0aGlzLmhhbmRsZUVuYWJsZShtZXNzYWdlLCBzZW5kUmVzcG9uc2UpO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLkVSUk9SOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlRXJyb3IobWVzc2FnZSwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5ISURFX0dSSURfQ0hJTERSRU46XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVIaWRlR3JpZENoaWxkcmVuKG1lc3NhZ2UsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuU1RPUF9PQlNFUlZJTkc6XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVTdG9wT2JzZXJ2aW5nKHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuVU5ISURFX0VMRU1FTlQ6XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVVbmhpZGVFbGVtZW50KG1lc3NhZ2UsIHNlbmRSZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuUkVTVE9SRV9BTExfRUxFTUVOVFM6XG4gICAgICAgICAgICAgICAgdGhpcy5oYW5kbGVSZXN0b3JlQWxsRWxlbWVudHMoc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5HRVRfSElEREVOX0VMRU1FTlRTOlxuICAgICAgICAgICAgICAgIHRoaXMuaGFuZGxlR2V0SGlkZGVuRWxlbWVudHMoc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5VUkxfQ0hBTkdFRDpcbiAgICAgICAgICAgICAgICB0aGlzLmhhbmRsZVVybENoYW5nZWQobWVzc2FnZSwgc2VuZFJlc3BvbnNlKTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgc2VuZFJlc3BvbnNlKHRoaXMuY3JlYXRlUmVzcG9uc2UoZmFsc2UsIGBVbmtub3duIG1lc3NhZ2UgdHlwZTogJHttZXNzYWdlLnR5cGV9YCkpO1xuICAgICAgICB9XG4gICAgICAgIC8vIEtlZXAgY2hhbm5lbCBvcGVuIGZvciBhc3luYyByZXNwb25zZXNcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBESVNBQkxFIG1lc3NhZ2VcbiAgICAgKi9cbiAgICBoYW5kbGVEaXNhYmxlKG1lc3NhZ2UsIHNlbmRSZXNwb25zZSkge1xuICAgICAgICBjb25zdCByZXZpdmUgPSBtZXNzYWdlLnJldml2ZSAhPT0gdW5kZWZpbmVkID8gbWVzc2FnZS5yZXZpdmUgOiB0cnVlO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ21lc3NhZ2U6ZGlzYWJsZScsIHsgcmV2aXZlLCBzZW5kUmVzcG9uc2UgfSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBFTkFCTEUgbWVzc2FnZVxuICAgICAqL1xuICAgIGhhbmRsZUVuYWJsZShtZXNzYWdlLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdtZXNzYWdlOmVuYWJsZScsIHtcbiAgICAgICAgICAgIGNvbmZpZzogbWVzc2FnZS5jb25maWcsXG4gICAgICAgICAgICBzZW5kUmVzcG9uc2VcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBFUlJPUiBtZXNzYWdlXG4gICAgICovXG4gICAgaGFuZGxlRXJyb3IobWVzc2FnZSwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTplcnJvcicsIHtcbiAgICAgICAgICAgIGVycm9yTWVzc2FnZTogbWVzc2FnZS5lcnJvck1lc3NhZ2UsXG4gICAgICAgICAgICBlcnJvclR5cGU6IG1lc3NhZ2UuZXJyb3JUeXBlIHx8ICdnZW5lcmFsJyxcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogSGFuZGxlIEhJREVfR1JJRF9DSElMRFJFTiBtZXNzYWdlXG4gICAgICovXG4gICAgaGFuZGxlSGlkZUdyaWRDaGlsZHJlbihtZXNzYWdlLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdtZXNzYWdlOmhpZGUtZ3JpZC1jaGlsZHJlbicsIHtcbiAgICAgICAgICAgIGdyaWRJbnN0cnVjdGlvbnM6IG1lc3NhZ2UuZ3JpZEluc3RydWN0aW9ucyxcbiAgICAgICAgICAgIHRvdGFsRmxhZ2dlZENvdW50OiBtZXNzYWdlLnRvdGFsRmxhZ2dlZENvdW50LFxuICAgICAgICAgICAgc2VuZFJlc3BvbnNlXG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBoYW5kbGVTdG9wT2JzZXJ2aW5nKHNlbmRSZXNwb25zZSkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ21lc3NhZ2U6c3RvcC1vYnNlcnZpbmcnLCB7IHNlbmRSZXNwb25zZSB9KTtcbiAgICB9XG4gICAgaGFuZGxlVW5oaWRlRWxlbWVudChtZXNzYWdlLCBzZW5kUmVzcG9uc2UpIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdtZXNzYWdlOnVuaGlkZS1lbGVtZW50Jywge1xuICAgICAgICAgICAgZWxlbWVudElkOiBtZXNzYWdlLmVsZW1lbnRJZCxcbiAgICAgICAgICAgIHNlbmRSZXNwb25zZVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogSGFuZGxlIFJFU1RPUkVfQUxMX0VMRU1FTlRTIG1lc3NhZ2VcbiAgICAgKi9cbiAgICBoYW5kbGVSZXN0b3JlQWxsRWxlbWVudHMoc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTpyZXN0b3JlLWFsbC1lbGVtZW50cycsIHsgc2VuZFJlc3BvbnNlIH0pO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgR0VUX0hJRERFTl9FTEVNRU5UUyBtZXNzYWdlXG4gICAgICovXG4gICAgaGFuZGxlR2V0SGlkZGVuRWxlbWVudHMoc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTpnZXQtaGlkZGVuLWVsZW1lbnRzJywgeyBzZW5kUmVzcG9uc2UgfSk7XG4gICAgfVxuICAgIGhhbmRsZVVybENoYW5nZWQobWVzc2FnZSwgc2VuZFJlc3BvbnNlKSB7XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdCgnbWVzc2FnZTp1cmwtY2hhbmdlZCcsIHtcbiAgICAgICAgICAgIHVybDogbWVzc2FnZS51cmwsXG4gICAgICAgICAgICBzZW5kUmVzcG9uc2VcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGFzeW5jIHNlbmRNZXNzYWdlVG9CYWNrZ3JvdW5kKG1lc3NhZ2UpIHtcbiAgICAgICAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgICAgIGlmICghY2hyb21lLnJ1bnRpbWUgfHwgIWNocm9tZS5ydW50aW1lLnNlbmRNZXNzYWdlKSB7XG4gICAgICAgICAgICAgICAgcmVqZWN0KG5ldyBFcnJvcignQ2hyb21lIHJ1bnRpbWUgbm90IGF2YWlsYWJsZScpKTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjaHJvbWUucnVudGltZS5zZW5kTWVzc2FnZShtZXNzYWdlLCAocmVzcG9uc2UpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAoY2hyb21lLnJ1bnRpbWUubGFzdEVycm9yKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlamVjdChjaHJvbWUucnVudGltZS5sYXN0RXJyb3IpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgcmVzb2x2ZShyZXNwb25zZSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBFbWl0IG1lc3NhZ2Ugc2VudCBldmVudFxuICAgICAgICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KEVWRU5UUy5NRVNTQUdFX1NFTlQsIHsgbWVzc2FnZSB9KTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGNyZWF0ZVJlc3BvbnNlKHN1Y2Nlc3MsIG1lc3NhZ2UgPSAnJywgZXh0cmFEYXRhID0ge30pIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN1Y2Nlc3MsXG4gICAgICAgICAgICBtZXNzYWdlLFxuICAgICAgICAgICAgdGltZXN0YW1wOiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICAgICAgICB1cmw6IHdpbmRvdy5sb2NhdGlvbi5ocmVmLFxuICAgICAgICAgICAgLi4uZXh0cmFEYXRhXG4gICAgICAgIH07XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFJlbW92ZSBtZXNzYWdlIGxpc3RlbmVyXG4gICAgICovXG4gICAgcmVtb3ZlTWVzc2FnZUxpc3RlbmVyKCkge1xuICAgICAgICBpZiAodGhpcy5tZXNzYWdlTGlzdGVuZXJTZXR1cCkge1xuICAgICAgICAgICAgY2hyb21lLnJ1bnRpbWUub25NZXNzYWdlLnJlbW92ZUxpc3RlbmVyKHRoaXMuaGFuZGxlTWVzc2FnZSk7XG4gICAgICAgICAgICB0aGlzLm1lc3NhZ2VMaXN0ZW5lclNldHVwID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogRGVzdHJveSBtZXNzYWdlIGhhbmRsZXJcbiAgICAgKi9cbiAgICBkZXN0cm95KCkge1xuICAgICAgICB0aGlzLnJlbW92ZU1lc3NhZ2VMaXN0ZW5lcigpO1xuICAgIH1cbn1cbiIsImltcG9ydCB7IEVWRU5UUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuZXhwb3J0IGNsYXNzIERPTU9ic2VydmVyIHtcbiAgICBjb25zdHJ1Y3RvcihldmVudEJ1cywgb3B0aW9ucyA9IHt9KSB7XG4gICAgICAgIHRoaXMub2JzZXJ2ZXIgPSBudWxsO1xuICAgICAgICB0aGlzLmlzT2JzZXJ2aW5nID0gZmFsc2U7XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyID0gW107XG4gICAgICAgIHRoaXMudGhyb3R0bGVUaW1lb3V0SWQgPSBudWxsO1xuICAgICAgICB0aGlzLnRhZ3NUb0lnbm9yZSA9IFtdO1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gZXZlbnRCdXM7XG4gICAgICAgIHRoaXMudGhyb3R0bGVEZWxheSA9IG9wdGlvbnMudGhyb3R0bGVEZWxheSB8fCA1MDsgLy8gRGVmYXVsdCBkZWxheSBpbiBtc1xuICAgICAgICAvLyBCaW5kIG1ldGhvZHNcbiAgICAgICAgdGhpcy5oYW5kbGVNdXRhdGlvbnMgPSB0aGlzLmhhbmRsZU11dGF0aW9ucy5iaW5kKHRoaXMpO1xuICAgICAgICB0aGlzLnByb2Nlc3NNdXRhdGlvbnMgPSB0aGlzLnByb2Nlc3NNdXRhdGlvbnMuYmluZCh0aGlzKTtcbiAgICB9XG4gICAgc3RhcnRPYnNlcnZpbmcoKSB7XG4gICAgICAgIGlmICh0aGlzLmlzT2JzZXJ2aW5nKVxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIGlmICghZG9jdW1lbnQuYm9keSkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICB0aGlzLm9ic2VydmVyID0gbmV3IE11dGF0aW9uT2JzZXJ2ZXIodGhpcy5oYW5kbGVNdXRhdGlvbnMpO1xuICAgICAgICAgICAgdGhpcy5vYnNlcnZlci5vYnNlcnZlKGRvY3VtZW50LmJvZHksIHtcbiAgICAgICAgICAgICAgICBjaGlsZExpc3Q6IHRydWUsXG4gICAgICAgICAgICAgICAgc3VidHJlZTogdHJ1ZSxcbiAgICAgICAgICAgICAgICBjaGFyYWN0ZXJEYXRhOiBmYWxzZVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB0aGlzLmlzT2JzZXJ2aW5nID0gdHJ1ZTtcbiAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgfVxuICAgIHN0b3BPYnNlcnZpbmcoKSB7XG4gICAgICAgIGlmICh0aGlzLm9ic2VydmVyKSB7XG4gICAgICAgICAgICB0aGlzLm9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIHRoaXMub2JzZXJ2ZXIgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIC8vIEltcG9ydGFudDogQ2FuY2VsIGFueSBwZW5kaW5nIHRpbWVvdXQgdG8gcHJldmVudCBpdCBmcm9tIHJ1bm5pbmcgYWZ0ZXIgc3RvcFxuICAgICAgICBpZiAodGhpcy50aHJvdHRsZVRpbWVvdXRJZCkge1xuICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHRoaXMudGhyb3R0bGVUaW1lb3V0SWQpO1xuICAgICAgICAgICAgdGhpcy50aHJvdHRsZVRpbWVvdXRJZCA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5tdXRhdGlvbnNCdWZmZXIgPSBbXTsgLy8gQ2xlYXIgdGhlIGJ1ZmZlciBvbiBzdG9wXG4gICAgICAgIHRoaXMuaXNPYnNlcnZpbmcgPSBmYWxzZTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQnVmZmVycyBtdXRhdGlvbnMgYW5kIHNjaGVkdWxlcyBhIHNpbmdsZSBwcm9jZXNzaW5nIGNhbGwgdXNpbmcgYSB0aW1lclxuICAgICAqL1xuICAgIGhhbmRsZU11dGF0aW9ucyhtdXRhdGlvbnMpIHtcbiAgICAgICAgdGhpcy5tdXRhdGlvbnNCdWZmZXIucHVzaCguLi5tdXRhdGlvbnMpO1xuICAgICAgICAvLyBTY2hlZHVsZSBwcm9jZXNzaW5nIG9ubHkgaWYgYSB0aW1lciBpc24ndCBhbHJlYWR5IHBlbmRpbmdcbiAgICAgICAgLy8gVGhpcyBpcyB0aGUgY29yZSBvZiB0aGUgdGhyb3R0bGluZyBtZWNoYW5pc21cbiAgICAgICAgaWYgKCF0aGlzLnRocm90dGxlVGltZW91dElkKSB7XG4gICAgICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gd2luZG93LnNldFRpbWVvdXQodGhpcy5wcm9jZXNzTXV0YXRpb25zLCB0aGlzLnRocm90dGxlRGVsYXkpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGNsb25lTXV0YXRpb25EYXRhKG11dGF0aW9ucykge1xuICAgICAgICByZXR1cm4gbXV0YXRpb25zLm1hcChtdXRhdGlvbiA9PiAoe1xuICAgICAgICAgICAgdHlwZTogbXV0YXRpb24udHlwZSxcbiAgICAgICAgICAgIHRhcmdldDogbXV0YXRpb24udGFyZ2V0LFxuICAgICAgICAgICAgYWRkZWROb2RlczogQXJyYXkuZnJvbShtdXRhdGlvbi5hZGRlZE5vZGVzKSxcbiAgICAgICAgICAgIHJlbW92ZWROb2RlczogQXJyYXkuZnJvbShtdXRhdGlvbi5yZW1vdmVkTm9kZXMpLFxuICAgICAgICAgICAgcHJldmlvdXNTaWJsaW5nOiBtdXRhdGlvbi5wcmV2aW91c1NpYmxpbmcsXG4gICAgICAgICAgICBuZXh0U2libGluZzogbXV0YXRpb24ubmV4dFNpYmxpbmcsXG4gICAgICAgICAgICBhdHRyaWJ1dGVOYW1lOiBtdXRhdGlvbi5hdHRyaWJ1dGVOYW1lLFxuICAgICAgICAgICAgYXR0cmlidXRlTmFtZXNwYWNlOiBtdXRhdGlvbi5hdHRyaWJ1dGVOYW1lc3BhY2UsXG4gICAgICAgICAgICBvbGRWYWx1ZTogbXV0YXRpb24ub2xkVmFsdWVcbiAgICAgICAgfSkpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDYWxsZWQgYnkgc2V0VGltZW91dCB0byBwcm9jZXNzIHRoZSBlbnRpcmUgYmF0Y2ggb2YgYWNjdW11bGF0ZWQgbXV0YXRpb25zXG4gICAgICovXG4gICAgcHJvY2Vzc011dGF0aW9ucygpIHtcbiAgICAgICAgLy8gSWYgb2JzZXJ2aW5nIGhhcyBiZWVuIHN0b3BwZWQgb3IgdGhlIGJ1ZmZlciBpcyBlbXB0eSwganVzdCByZXNldCBhbmQgZXhpdFxuICAgICAgICBpZiAoIXRoaXMuaXNPYnNlcnZpbmcgfHwgdGhpcy5tdXRhdGlvbnNCdWZmZXIubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBjbG9uZWRNdXRhdGlvbnMgPSB0aGlzLmNsb25lTXV0YXRpb25EYXRhKHRoaXMubXV0YXRpb25zQnVmZmVyKTtcbiAgICAgICAgdGhpcy5tdXRhdGlvbnNCdWZmZXIgPSBbXTsgLy8gQ2xlYXIgdGhlIGJ1ZmZlciBmb3IgdGhlIG5leHQgY3ljbGVcbiAgICAgICAgLy8gRW1pdCB0aGUgbXV0YXRpb25zIGV2ZW50XG4gICAgICAgIGNvbnN0IGV2ZW50RGF0YSA9IHtcbiAgICAgICAgICAgIG11dGF0aW9uczogY2xvbmVkTXV0YXRpb25zLFxuICAgICAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChFVkVOVFMuRE9NX01VVEFURUQsIGV2ZW50RGF0YSk7XG4gICAgICAgIC8vIENSSVRJQ0FMOiBSZXNldCB0aGUgdGltZW91dCBJRCBzbyB0aGUgbmV4dCBtdXRhdGlvbiBjYW4gc2NoZWR1bGUgYSBuZXcgY2FsbFxuICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICB9XG4gICAgaXNDdXJyZW50bHlPYnNlcnZpbmcoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmlzT2JzZXJ2aW5nO1xuICAgIH1cbiAgICBwYXVzZSgpIHtcbiAgICAgICAgaWYgKHRoaXMub2JzZXJ2ZXIgJiYgdGhpcy5pc09ic2VydmluZykge1xuICAgICAgICAgICAgdGhpcy5vYnNlcnZlci5kaXNjb25uZWN0KCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmVzdW1lKCkge1xuICAgICAgICBpZiAodGhpcy5vYnNlcnZlciAmJiB0aGlzLmlzT2JzZXJ2aW5nICYmIGRvY3VtZW50LmJvZHkpIHtcbiAgICAgICAgICAgIC8vIFJlLWF0dGFjaGVzIHRoZSBvYnNlcnZlciB3aXRoIHRoZSBzYW1lIGNvbmZpZ3VyYXRpb25cbiAgICAgICAgICAgIHRoaXMub2JzZXJ2ZXIub2JzZXJ2ZShkb2N1bWVudC5ib2R5LCB7XG4gICAgICAgICAgICAgICAgY2hpbGRMaXN0OiB0cnVlLFxuICAgICAgICAgICAgICAgIHN1YnRyZWU6IHRydWUsXG4gICAgICAgICAgICAgICAgY2hhcmFjdGVyRGF0YTogZmFsc2VcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNldFRhZ3NUb0lnbm9yZSh0YWdzKSB7XG4gICAgICAgIHRoaXMudGFnc1RvSWdub3JlID0gdGFncyB8fCBbXTtcbiAgICB9XG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5zdG9wT2JzZXJ2aW5nKCk7XG4gICAgfVxufVxuIiwiaW1wb3J0IHsgQ1NTX0NMQVNTRVMsIERBVEFfQVRUUklCVVRFUywgRUxFTUVOVF9TVEFURVMsIEhJRElOR19NRVRIT0RTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG4vKipcbiAqIEhhbmRsZXMgYWxsIHZpc3VhbCBlZmZlY3RzIGFuZCBET00gbWFuaXB1bGF0aW9ucyBmb3IgZWxlbWVudHNcbiAqL1xuZXhwb3J0IGNsYXNzIEVsZW1lbnRFZmZlY3RzIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgLy8gVXNlIFdlYWtNYXAgdG8gdHJhY2sgZWxlbWVudCBzdGF0ZXMgd2l0aG91dCBwb2xsdXRpbmcgRE9NXG4gICAgICAgIHRoaXMuZWxlbWVudFN0YXRlcyA9IG5ldyBXZWFrTWFwKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEJsdXIgZWxlbWVudHNcbiAgICAgKi9cbiAgICBibHVyRWxlbWVudHMoZWxlbWVudHMpIHtcbiAgICAgICAgaWYgKCFBcnJheS5pc0FycmF5KGVsZW1lbnRzKSkge1xuICAgICAgICAgICAgcmV0dXJuIDA7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IHN1Y2Nlc3NDb3VudCA9IDA7XG4gICAgICAgIGVsZW1lbnRzLmZvckVhY2goKHsgaWQsIGVsZW1lbnQgfSkgPT4ge1xuICAgICAgICAgICAgaWYgKCFlbGVtZW50IHx8ICFkb2N1bWVudC5jb250YWlucyhlbGVtZW50KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIFNraXAgaWYgZWxlbWVudCBhbHJlYWR5IGhhcyBibHVyIGNsYXNzXG4gICAgICAgICAgICBpZiAoZWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoQ1NTX0NMQVNTRVMuQkxVUlJFRCkpIHtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5hZGQoQ1NTX0NMQVNTRVMuQkxVUlJFRCk7XG4gICAgICAgICAgICBlbGVtZW50LnNldEF0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuQkxVUl9JRC5yZXBsYWNlKFwiZGF0YS1cIiwgXCJcIiksIGlkKTtcbiAgICAgICAgICAgIC8vIFVwZGF0ZSBzdGF0ZSBpbiBXZWFrTWFwXG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpO1xuICAgICAgICAgICAgc3RhdGUuYmx1cnJlZCA9IHRydWU7XG4gICAgICAgICAgICBzdGF0ZS5ibHVySWQgPSBpZDtcbiAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgICAgIHN1Y2Nlc3NDb3VudCsrO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHN1Y2Nlc3NDb3VudDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogUmVtb3ZlIGJsdXIgZnJvbSBlbGVtZW50IGJ5IElEXG4gICAgICovXG4gICAgcmVtb3ZlQmx1ckJ5SWQoaWQpIHtcbiAgICAgICAgY29uc3QgZWxlbWVudCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoYFske0RBVEFfQVRUUklCVVRFUy5CTFVSX0lEfT1cIiR7aWR9XCJdYCk7XG4gICAgICAgIGlmICghZWxlbWVudCkge1xuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIGVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZShDU1NfQ0xBU1NFUy5CTFVSUkVEKTtcbiAgICAgICAgZWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLkJMVVJfSUQucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpKTtcbiAgICAgICAgLy8gVXBkYXRlIHN0YXRlXG4gICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5nZXRFbGVtZW50U3RhdGUoZWxlbWVudCk7XG4gICAgICAgIGRlbGV0ZSBzdGF0ZS5ibHVycmVkO1xuICAgICAgICBkZWxldGUgc3RhdGUuYmx1cklkO1xuICAgICAgICB0aGlzLnNldEVsZW1lbnRTdGF0ZShlbGVtZW50LCBzdGF0ZSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDbGVhciBhbGwgYmx1ciBlZmZlY3RzXG4gICAgICovXG4gICAgY2xlYXJBbGxCbHVycygpIHtcbiAgICAgICAgLy8gVHJ5IGF0dHJpYnV0ZSBzZWxlY3RvciBmaXJzdFxuICAgICAgICBsZXQgYmx1cnJlZEVsZW1lbnRzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChgWyR7REFUQV9BVFRSSUJVVEVTLkJMVVJfSUR9XWApO1xuICAgICAgICAvLyBJZiBubyBlbGVtZW50cyBmb3VuZCB3aXRoIGF0dHJpYnV0ZSwgdHJ5IGNsYXNzIHNlbGVjdG9yIGFzIGZhbGxiYWNrXG4gICAgICAgIGlmIChibHVycmVkRWxlbWVudHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICBibHVycmVkRWxlbWVudHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKGAuJHtDU1NfQ0xBU1NFUy5CTFVSUkVEfWApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNvdW50ID0gYmx1cnJlZEVsZW1lbnRzLmxlbmd0aDtcbiAgICAgICAgYmx1cnJlZEVsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGh0bWxFbGVtZW50ID0gZWxlbWVudDtcbiAgICAgICAgICAgIGh0bWxFbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoQ1NTX0NMQVNTRVMuQkxVUlJFRCk7XG4gICAgICAgICAgICBodG1sRWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLkJMVVJfSUQpO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIGNvdW50O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBIaWRlIGVsZW1lbnRzIHVzaW5nIHNwZWNpZmllZCBtZXRob2RcbiAgICAgKi9cbiAgICBoaWRlRWxlbWVudHMoZWxlbWVudHMsIG1ldGhvZCA9IEhJRElOR19NRVRIT0RTLkRJU1BMQVkpIHtcbiAgICAgICAgaWYgKCFBcnJheS5pc0FycmF5KGVsZW1lbnRzKSkge1xuICAgICAgICAgICAgcmV0dXJuIDA7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IHN1Y2Nlc3NDb3VudCA9IDA7XG4gICAgICAgIGVsZW1lbnRzLmZvckVhY2goKHsgaWQsIGVsZW1lbnQgfSkgPT4ge1xuICAgICAgICAgICAgaWYgKCFlbGVtZW50IHx8ICFkb2N1bWVudC5jb250YWlucyhlbGVtZW50KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIFJlbW92ZSBhbnkgYmx1ciBlZmZlY3QgZmlyc3RcbiAgICAgICAgICAgIHRoaXMucmVtb3ZlQmx1ckJ5SWQoaWQpO1xuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLmdldEVsZW1lbnRTdGF0ZShlbGVtZW50KTtcbiAgICAgICAgICAgIHN3aXRjaCAobWV0aG9kKSB7XG4gICAgICAgICAgICAgICAgY2FzZSBISURJTkdfTUVUSE9EUy5IRUlHSFQ6XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuY2xhc3NMaXN0LmFkZChDU1NfQ0xBU1NFUy5DT0xMQVBTRUQpO1xuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnNldEF0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpLCBFTEVNRU5UX1NUQVRFUy5ISURERU4pO1xuICAgICAgICAgICAgICAgICAgICBzdGF0ZS5oaWRkZW4gPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICBzdGF0ZS5oaWRpbmdNZXRob2QgPSBISURJTkdfTUVUSE9EUy5IRUlHSFQ7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgSElESU5HX01FVEhPRFMuRElTUExBWTpcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5kaXNwbGF5ID0gXCJub25lXCI7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc2V0QXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5TVEFURS5yZXBsYWNlKFwiZGF0YS1cIiwgXCJcIiksIEVMRU1FTlRfU1RBVEVTLkhJRERFTik7XG4gICAgICAgICAgICAgICAgICAgIHN0YXRlLmhpZGRlbiA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIHN0YXRlLmhpZGluZ01ldGhvZCA9IEhJRElOR19NRVRIT0RTLkRJU1BMQVk7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgSElESU5HX01FVEhPRFMuSElHSExJR0hUSU5HOlxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLm91dGxpbmUgPSBcIjNweCBzb2xpZCAjZmY2YjZiXCI7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUub3V0bGluZU9mZnNldCA9IFwiMnB4XCI7XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUuYm94U2hhZG93ID0gXCIwIDAgMTBweCByZ2JhKDI1NSwgMTA3LCAxMDcsIDAuMylcIjtcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5zZXRBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLlNUQVRFLnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKSwgRUxFTUVOVF9TVEFURVMuRkxBR0dFRCk7XG4gICAgICAgICAgICAgICAgICAgIHN0YXRlLmZsYWdnZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICBzdGF0ZS5oaWRpbmdNZXRob2QgPSBISURJTkdfTUVUSE9EUy5ISUdITElHSFRJTkc7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHN0YXRlLmVsZW1lbnRJZCA9IGlkO1xuICAgICAgICAgICAgdGhpcy5zZXRFbGVtZW50U3RhdGUoZWxlbWVudCwgc3RhdGUpO1xuICAgICAgICAgICAgc3VjY2Vzc0NvdW50Kys7XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gc3VjY2Vzc0NvdW50O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBIaWRlIGVsZW1lbnRzIG1hdGNoaW5nIHRoZSBnaXZlbiBDU1Mgc2VsZWN0b3JzIHVzaW5nIHNwZWNpZmllZCBtZXRob2RcbiAgICAgKi9cbiAgICBoaWRlRWxlbWVudHNCeVNlbGVjdG9ycyhzZWxlY3RvcnMsIG1ldGhvZCA9IEhJRElOR19NRVRIT0RTLkRJU1BMQVkpIHtcbiAgICAgICAgaWYgKCFBcnJheS5pc0FycmF5KHNlbGVjdG9ycykpIHtcbiAgICAgICAgICAgIHJldHVybiAwO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGVsZW1lbnRzVG9IaWRlID0gW107XG4gICAgICAgIHNlbGVjdG9ycy5mb3JFYWNoKHNlbGVjdG9yID0+IHtcbiAgICAgICAgICAgIGNvbnN0IG1hdGNoZWRFbGVtZW50cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoc2VsZWN0b3IpO1xuICAgICAgICAgICAgbWF0Y2hlZEVsZW1lbnRzLmZvckVhY2goZWxlbWVudCA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgaHRtbEVsZW1lbnQgPSBlbGVtZW50O1xuICAgICAgICAgICAgICAgIC8vIEdlbmVyYXRlIGEgdW5pcXVlIElEIGlmIG5vdCBhbHJlYWR5IHByZXNlbnRcbiAgICAgICAgICAgICAgICBsZXQgaWQgPSBodG1sRWxlbWVudC5nZXRBdHRyaWJ1dGUoJ2RhdGEtdG9wYXotaWQnKTtcbiAgICAgICAgICAgICAgICBpZiAoIWlkKSB7XG4gICAgICAgICAgICAgICAgICAgIGlkID0gJ3RvcGF6LScgKyBNYXRoLnJhbmRvbSgpLnRvU3RyaW5nKDM2KS5zdWJzdHIoMiwgOSk7XG4gICAgICAgICAgICAgICAgICAgIGh0bWxFbGVtZW50LnNldEF0dHJpYnV0ZSgnZGF0YS10b3Bhei1pZCcsIGlkKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZWxlbWVudHNUb0hpZGUucHVzaCh7IGlkLCBlbGVtZW50OiBodG1sRWxlbWVudCB9KTtcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHRoaXMuaGlkZUVsZW1lbnRzKGVsZW1lbnRzVG9IaWRlLCBtZXRob2QpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBVbmhpZGUgZWxlbWVudHMgYnkgSURcbiAgICAgKi9cbiAgICB1bmhpZGVFbGVtZW50cyhlbGVtZW50cykge1xuICAgICAgICBpZiAoIUFycmF5LmlzQXJyYXkoZWxlbWVudHMpKSB7XG4gICAgICAgICAgICByZXR1cm4gMDtcbiAgICAgICAgfVxuICAgICAgICBsZXQgc3VjY2Vzc0NvdW50ID0gMDtcbiAgICAgICAgZWxlbWVudHMuZm9yRWFjaCgoeyBpZCwgZWxlbWVudCA9IG51bGwgfSkgPT4ge1xuICAgICAgICAgICAgLy8gRmluZCBlbGVtZW50IGlmIG5vdCBwcm92aWRlZFxuICAgICAgICAgICAgaWYgKCFlbGVtZW50KSB7XG4gICAgICAgICAgICAgICAgLy8gU2VhcmNoIGJ5IHN0YXRlIGF0dHJpYnV0ZVxuICAgICAgICAgICAgICAgIGNvbnN0IGhpZGRlbkVsZW1lbnRzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChgWyR7REFUQV9BVFRSSUJVVEVTLlNUQVRFfV1gKTtcbiAgICAgICAgICAgICAgICBlbGVtZW50ID0gQXJyYXkuZnJvbShoaWRkZW5FbGVtZW50cykuZmluZCgoZWwpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaHRtbEVsID0gZWw7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5nZXRFbGVtZW50U3RhdGUoaHRtbEVsKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHN0YXRlLmVsZW1lbnRJZCA9PT0gaWQ7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoIWVsZW1lbnQgfHwgIWRvY3VtZW50LmNvbnRhaW5zKGVsZW1lbnQpKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gUmVzdG9yZSBlbGVtZW50IGJhc2VkIG9uIGhpZGluZyBtZXRob2RcbiAgICAgICAgICAgIGNvbnN0IHN0YXRlID0gdGhpcy5nZXRFbGVtZW50U3RhdGUoZWxlbWVudCk7XG4gICAgICAgICAgICBpZiAoc3RhdGUuaGlkaW5nTWV0aG9kID09PSBISURJTkdfTUVUSE9EUy5IRUlHSFQgfHxcbiAgICAgICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5jb250YWlucyhDU1NfQ0xBU1NFUy5DT0xMQVBTRUQpKSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLkNPTExBUFNFRCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoc3RhdGUuaGlkaW5nTWV0aG9kID09PSBISURJTkdfTUVUSE9EUy5ESVNQTEFZIHx8XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5kaXNwbGF5ID09PSBcIm5vbmVcIikge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJkaXNwbGF5XCIpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGluZ01ldGhvZCA9PT0gSElESU5HX01FVEhPRFMuSElHSExJR0hUSU5HIHx8IHN0YXRlLmZsYWdnZWQpIHtcbiAgICAgICAgICAgICAgICAvLyBSZW1vdmUgaGlnaGxpZ2h0aW5nIGZyb20gaW5kaXZpZHVhbCBlbGVtZW50XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcIm91dGxpbmVcIik7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcIm91dGxpbmUtb2Zmc2V0XCIpO1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJib3gtc2hhZG93XCIpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgLy8gQ2xlYXIgYXR0cmlidXRlc1xuICAgICAgICAgICAgZWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLlNUQVRFLnJlcGxhY2UoXCJkYXRhLVwiLCBcIlwiKSk7XG4gICAgICAgICAgICAvLyBDbGVhciBzdGF0ZVxuICAgICAgICAgICAgZGVsZXRlIHN0YXRlLmhpZGRlbjtcbiAgICAgICAgICAgIGRlbGV0ZSBzdGF0ZS5mbGFnZ2VkO1xuICAgICAgICAgICAgZGVsZXRlIHN0YXRlLmhpZGluZ01ldGhvZDtcbiAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgICAgIHN1Y2Nlc3NDb3VudCsrO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHN1Y2Nlc3NDb3VudDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IGFsbCBoaWRkZW4gZWxlbWVudHNcbiAgICAgKi9cbiAgICBnZXRIaWRkZW5FbGVtZW50cygpIHtcbiAgICAgICAgY29uc3QgaGlkZGVuRWxlbWVudHMgPSBbXTtcbiAgICAgICAgY29uc3QgZWxlbWVudHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKGBbJHtEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpfT1cIiR7RUxFTUVOVF9TVEFURVMuSElEREVOfVwiXWApO1xuICAgICAgICBlbGVtZW50cy5mb3JFYWNoKChlbGVtZW50KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBodG1sRWxlbWVudCA9IGVsZW1lbnQ7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGh0bWxFbGVtZW50KTtcbiAgICAgICAgICAgIGlmIChzdGF0ZS5oaWRkZW4gJiYgc3RhdGUuZWxlbWVudElkKSB7XG4gICAgICAgICAgICAgICAgaGlkZGVuRWxlbWVudHMucHVzaCh7XG4gICAgICAgICAgICAgICAgICAgIGlkOiBzdGF0ZS5lbGVtZW50SWQsXG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQ6IGh0bWxFbGVtZW50LFxuICAgICAgICAgICAgICAgICAgICB0ZXh0OiBodG1sRWxlbWVudC5pbm5lclRleHQgfHwgXCJcIixcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiBoaWRkZW5FbGVtZW50cztcbiAgICB9XG4gICAgLyoqXG4gICAgICogUmVzdG9yZSBlbGVtZW50cyB0aGF0IHdlcmUgaGlkZGVuIGJ5IGhpZGVFbGVtZW50cyBtZXRob2RcbiAgICAgKi9cbiAgICBhc3luYyByZXN0b3JlRWxlbWVudHMoZWxlbWVudHMgPSBudWxsKSB7XG4gICAgICAgIGxldCBlbGVtZW50c1RvUmVzdG9yZSA9IFtdO1xuICAgICAgICBpZiAoZWxlbWVudHMgJiYgQXJyYXkuaXNBcnJheShlbGVtZW50cykpIHtcbiAgICAgICAgICAgIGVsZW1lbnRzVG9SZXN0b3JlID0gZWxlbWVudHM7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICBjb25zdCBoaWRkZW5FbGVtZW50cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoYFske0RBVEFfQVRUUklCVVRFUy5TVEFURS5yZXBsYWNlKFwiZGF0YS1cIiwgXCJcIil9PVwiJHtFTEVNRU5UX1NUQVRFUy5ISURERU59XCJdYCk7XG4gICAgICAgICAgICBjb25zdCBmbGFnZ2VkRWxlbWVudHMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKGBbJHtEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpfT1cIiR7RUxFTUVOVF9TVEFURVMuRkxBR0dFRH1cIl1gKTtcbiAgICAgICAgICAgIGVsZW1lbnRzVG9SZXN0b3JlID0gWy4uLkFycmF5LmZyb20oaGlkZGVuRWxlbWVudHMpLCAuLi5BcnJheS5mcm9tKGZsYWdnZWRFbGVtZW50cyldO1xuICAgICAgICB9XG4gICAgICAgIGxldCByZXN0b3JlZENvdW50ID0gMDtcbiAgICAgICAgZWxlbWVudHNUb1Jlc3RvcmUuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgICAgICAgaWYgKCFlbGVtZW50IHx8ICFkb2N1bWVudC5jb250YWlucyhlbGVtZW50KSkge1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIEdldCB0aGUgZWxlbWVudCdzIHN0YXRlIHRvIGRldGVybWluZSBob3cgaXQgd2FzIGhpZGRlblxuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLmdldEVsZW1lbnRTdGF0ZShlbGVtZW50KTtcbiAgICAgICAgICAgIGxldCB3YXNSZXN0b3JlZCA9IGZhbHNlO1xuICAgICAgICAgICAgLy8gUmVzdG9yZSBiYXNlZCBvbiBoaWRpbmcgbWV0aG9kIHVzZWRcbiAgICAgICAgICAgIGlmIChzdGF0ZS5oaWRpbmdNZXRob2QgPT09IEhJRElOR19NRVRIT0RTLkhFSUdIVCB8fCBlbGVtZW50LmNsYXNzTGlzdC5jb250YWlucyhDU1NfQ0xBU1NFUy5DT0xMQVBTRUQpKSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLkNPTExBUFNFRCk7XG4gICAgICAgICAgICAgICAgd2FzUmVzdG9yZWQgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGluZ01ldGhvZCA9PT0gSElESU5HX01FVEhPRFMuRElTUExBWSB8fCBlbGVtZW50LnN0eWxlLmRpc3BsYXkgPT09IFwibm9uZVwiKSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcImRpc3BsYXlcIik7XG4gICAgICAgICAgICAgICAgd2FzUmVzdG9yZWQgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGluZ01ldGhvZCA9PT0gSElESU5HX01FVEhPRFMuSElHSExJR0hUSU5HIHx8IHN0YXRlLmZsYWdnZWQpIHtcbiAgICAgICAgICAgICAgICAvLyBSZW1vdmUgaGlnaGxpZ2h0aW5nIGZyb20gaW5kaXZpZHVhbCBlbGVtZW50XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcIm91dGxpbmVcIik7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcIm91dGxpbmUtb2Zmc2V0XCIpO1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJib3gtc2hhZG93XCIpO1xuICAgICAgICAgICAgICAgIHdhc1Jlc3RvcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIENsZWFyIHN0YXRlIGF0dHJpYnV0ZXNcbiAgICAgICAgICAgIGlmIChlbGVtZW50Lmhhc0F0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuU1RBVEUucmVwbGFjZShcImRhdGEtXCIsIFwiXCIpKSkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnQucmVtb3ZlQXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5TVEFURS5yZXBsYWNlKFwiZGF0YS1cIiwgXCJcIikpO1xuICAgICAgICAgICAgICAgIHdhc1Jlc3RvcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIC8vIENsZWFyIHN0YXRlIGZyb20gV2Vha01hcFxuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGRlbiB8fCBzdGF0ZS5mbGFnZ2VkKSB7XG4gICAgICAgICAgICAgICAgZGVsZXRlIHN0YXRlLmhpZGRlbjtcbiAgICAgICAgICAgICAgICBkZWxldGUgc3RhdGUuZmxhZ2dlZDtcbiAgICAgICAgICAgICAgICBkZWxldGUgc3RhdGUuaGlkaW5nTWV0aG9kO1xuICAgICAgICAgICAgICAgIGRlbGV0ZSBzdGF0ZS5lbGVtZW50SWQ7XG4gICAgICAgICAgICAgICAgdGhpcy5zZXRFbGVtZW50U3RhdGUoZWxlbWVudCwgc3RhdGUpO1xuICAgICAgICAgICAgICAgIHdhc1Jlc3RvcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh3YXNSZXN0b3JlZCkge1xuICAgICAgICAgICAgICAgIHJlc3RvcmVkQ291bnQrKztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybiByZXN0b3JlZENvdW50O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBSZXN0b3JlIGFsbCBlbGVtZW50cyB0aGF0IHdlcmUgaGlkZGVuIGJ5IGhpZGVFbGVtZW50cyBtZXRob2QgKGNvbnZlbmllbmNlIG1ldGhvZClcbiAgICAgKi9cbiAgICBhc3luYyByZXN0b3JlQWxsRWxlbWVudHMoKSB7XG4gICAgICAgIGNvbnN0IHJlc3RvcmVkQ291bnQgPSBhd2FpdCB0aGlzLnJlc3RvcmVFbGVtZW50cygpO1xuICAgICAgICAvLyBBbHNvIGNsZWFyIGFsbCBibHVyc1xuICAgICAgICBjb25zdCBjbGVhcmVkQmx1cnNDb3VudCA9IHRoaXMuY2xlYXJBbGxCbHVycygpO1xuICAgICAgICByZXR1cm4gcmVzdG9yZWRDb3VudDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0IGVsZW1lbnQgc3RhdGUgZnJvbSBXZWFrTWFwXG4gICAgICovXG4gICAgZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZWxlbWVudFN0YXRlcy5nZXQoZWxlbWVudCkgfHwge307XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFNldCBlbGVtZW50IHN0YXRlIGluIFdlYWtNYXBcbiAgICAgKi9cbiAgICBzZXRFbGVtZW50U3RhdGUoZWxlbWVudCwgc3RhdGUpIHtcbiAgICAgICAgdGhpcy5lbGVtZW50U3RhdGVzLnNldChlbGVtZW50LCBzdGF0ZSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIERlc3Ryb3kgZWZmZWN0cyBtYW5hZ2VyXG4gICAgICovXG4gICAgZGVzdHJveSgpIHtcbiAgICAgICAgdGhpcy5yZXN0b3JlQWxsRWxlbWVudHMoKTtcbiAgICAgICAgdGhpcy5lbGVtZW50U3RhdGVzID0gbmV3IFdlYWtNYXAoKTtcbiAgICB9XG59XG4iLCJpbXBvcnQgeyBDU1NfQ0xBU1NFUywgVElNSU5HUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuLyoqXG4gKiBNYW5hZ2VzIHRvYXN0IG5vdGlmaWNhdGlvbnMgZm9yIGJsb2NrZWQgY29udGVudFxuICovXG5leHBvcnQgY2xhc3MgTm90aWZpY2F0aW9uTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCA9IG51bGw7XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uVGltZW91dCA9IG51bGw7XG4gICAgICAgIHRoaXMuZmFkZVRpbWVvdXQgPSBudWxsO1xuICAgICAgICB0aGlzLmJsb2NrZWRDb3VudCA9IDA7XG4gICAgICAgIHRoaXMuY291bnRlckFuaW1hdGlvbkZyYW1lID0gbnVsbDtcbiAgICAgICAgdGhpcy5lbmFibGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5sYXN0QW5pbWF0aW9uVGFyZ2V0ID0gMDtcbiAgICB9XG4gICAgc2hvdyhjb3VudCwgc3RhcnRWYWx1ZSA9IG51bGwpIHtcbiAgICAgICAgaWYgKCF0aGlzLmVuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgJiYgZG9jdW1lbnQuY29udGFpbnModGhpcy5ub3RpZmljYXRpb25FbGVtZW50KSkge1xuICAgICAgICAgICAgdGhpcy51cGRhdGUoY291bnQpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCA9IHRoaXMuY3JlYXRlTm90aWZpY2F0aW9uRWxlbWVudCgpO1xuICAgICAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCk7XG4gICAgICAgIC8vIFRyaWdnZXIgYW5pbWF0aW9uIGFmdGVyIERPTSBpbnNlcnRpb25cbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICBpZiAodGhpcy5ub3RpZmljYXRpb25FbGVtZW50KSB7XG4gICAgICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LmNsYXNzTGlzdC5hZGQoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX1ZJU0lCTEUpO1xuICAgICAgICAgICAgICAgIGNvbnN0IGNvdW50ZXJFbGVtZW50ID0gdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LnF1ZXJ5U2VsZWN0b3IoJy50b3Bhei1ub3RpZmljYXRpb24tY291bnRlcicpO1xuICAgICAgICAgICAgICAgIGlmIChjb3VudGVyRWxlbWVudCkge1xuICAgICAgICAgICAgICAgICAgICAvLyBFbnN1cmUgdmFsdWVzIGFyZSB2YWxpZCBhbmQgbm9uLW5lZ2F0aXZlXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGFuaW1hdGVGcm9tID0gTWF0aC5tYXgoMCwgc3RhcnRWYWx1ZSAhPT0gbnVsbCA/IHN0YXJ0VmFsdWUgOiAwKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgYW5pbWF0ZVRvID0gTWF0aC5tYXgoMCwgdGhpcy5ibG9ja2VkQ291bnQpO1xuICAgICAgICAgICAgICAgICAgICAvLyBJbml0aWFsaXplIGxhc3RBbmltYXRpb25UYXJnZXQgZm9yIG5ldyBub3RpZmljYXRpb25cbiAgICAgICAgICAgICAgICAgICAgdGhpcy5sYXN0QW5pbWF0aW9uVGFyZ2V0ID0gYW5pbWF0ZUZyb207XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuYW5pbWF0ZUNvdW50ZXIoY291bnRlckVsZW1lbnQsIGFuaW1hdGVGcm9tLCBhbmltYXRlVG8pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfSwgMTApO1xuICAgICAgICB0aGlzLnJlc2V0Tm90aWZpY2F0aW9uVGltZW91dCgpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBVcGRhdGUgbm90aWZpY2F0aW9uIHdpdGggYWRkaXRpb25hbCBibG9ja2VkIGNvdW50XG4gICAgICovXG4gICAgdXBkYXRlKGFkZGl0aW9uYWxDb3VudCkge1xuICAgICAgICBpZiAoIXRoaXMubm90aWZpY2F0aW9uRWxlbWVudClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3QgY291bnRlckVsZW1lbnQgPSB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQucXVlcnlTZWxlY3RvcignLnRvcGF6LW5vdGlmaWNhdGlvbi1jb3VudGVyJyk7XG4gICAgICAgIGlmIChjb3VudGVyRWxlbWVudCkge1xuICAgICAgICAgICAgLy8gVXNlIHRoZSBsYXN0IGFuaW1hdGlvbiB0YXJnZXQgYXMgdGhlIHN0YXJ0aW5nIHBvaW50LCBub3QgdGhlIERPTSB2YWx1ZVxuICAgICAgICAgICAgLy8gVGhpcyBlbnN1cmVzIHdlIHN0YXJ0IGZyb20gdGhlIGNvcnJlY3QgdmFsdWUgZXZlbiBpZiBhbmltYXRpb24gaXMgaW4gcHJvZ3Jlc3NcbiAgICAgICAgICAgIGNvbnN0IGN1cnJlbnRWYWx1ZSA9IHRoaXMubGFzdEFuaW1hdGlvblRhcmdldDtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldFZhbHVlID0gTWF0aC5tYXgoMCwgdGhpcy5ibG9ja2VkQ291bnQpO1xuICAgICAgICAgICAgdGhpcy5hbmltYXRlQ291bnRlcihjb3VudGVyRWxlbWVudCwgY3VycmVudFZhbHVlLCB0YXJnZXRWYWx1ZSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LmNsYXNzTGlzdC5hZGQoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX1ZJU0lCTEUpO1xuICAgICAgICB0aGlzLnJlc2V0Tm90aWZpY2F0aW9uVGltZW91dCgpO1xuICAgICAgICB0aGlzLnJlc2V0RmFkZVRpbWVvdXQoKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogSGlkZSB0aGUgbm90aWZpY2F0aW9uXG4gICAgICovXG4gICAgaGlkZSgpIHtcbiAgICAgICAgaWYgKCF0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIC8vIENhbmNlbCBhbnkgb25nb2luZyBhbmltYXRpb24gaW1tZWRpYXRlbHlcbiAgICAgICAgaWYgKHRoaXMuY291bnRlckFuaW1hdGlvbkZyYW1lKSB7XG4gICAgICAgICAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSk7XG4gICAgICAgICAgICB0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgLy8gUmVzZXQgYW5pbWF0aW9uIHRyYWNraW5nXG4gICAgICAgIHRoaXMubGFzdEFuaW1hdGlvblRhcmdldCA9IDA7XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9ISURJTkcpO1xuICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZShDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fVklTSUJMRSk7XG4gICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCAmJiB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQucGFyZW50Tm9kZSkge1xuICAgICAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5wYXJlbnROb2RlLnJlbW92ZUNoaWxkKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgPSBudWxsO1xuICAgICAgICB9LCA1MDApO1xuICAgICAgICB0aGlzLmNsZWFyVGltZW91dHMoKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogVXBkYXRlIGJsb2NrZWQgY291bnQgYW5kIHNob3cgbm90aWZpY2F0aW9uXG4gICAgICovXG4gICAgaW5jcmVtZW50QmxvY2tlZENvdW50KGRlbHRhKSB7XG4gICAgICAgIC8vIFZhbGlkYXRlIGRlbHRhIGlzIGEgcG9zaXRpdmUgaW50ZWdlclxuICAgICAgICBjb25zdCB2YWxpZERlbHRhID0gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihkZWx0YSkgfHwgMCk7XG4gICAgICAgIGlmICh2YWxpZERlbHRhID09PSAwKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBjb25zdCBvbGRDb3VudCA9IHRoaXMuYmxvY2tlZENvdW50O1xuICAgICAgICB0aGlzLmJsb2NrZWRDb3VudCA9IE1hdGgubWF4KDAsIHRoaXMuYmxvY2tlZENvdW50ICsgdmFsaWREZWx0YSk7XG4gICAgICAgIGlmICh0aGlzLmVuYWJsZWQpIHtcbiAgICAgICAgICAgIHRoaXMuc2hvdyh2YWxpZERlbHRhLCBvbGRDb3VudCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogQ3JlYXRlIG5vdGlmaWNhdGlvbiBET00gZWxlbWVudFxuICAgICAqL1xuICAgIGNyZWF0ZU5vdGlmaWNhdGlvbkVsZW1lbnQoKSB7XG4gICAgICAgIGNvbnN0IG5vdGlmaWNhdGlvbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBub3RpZmljYXRpb24uY2xhc3NOYW1lID0gQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OO1xuICAgICAgICBub3RpZmljYXRpb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhpZGUoKSk7XG4gICAgICAgIG5vdGlmaWNhdGlvbi5hZGRFdmVudExpc3RlbmVyKCdtb3VzZW92ZXInLCAoKSA9PiB0aGlzLmhpZGUoKSk7XG4gICAgICAgIGNvbnN0IGNvbnRlbnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgY29udGVudC5jbGFzc05hbWUgPSAndG9wYXotbm90aWZpY2F0aW9uLWNvbnRlbnQnO1xuICAgICAgICBjb25zdCB0aXRsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICB0aXRsZS5jbGFzc05hbWUgPSAndG9wYXotbm90aWZpY2F0aW9uLXRpdGxlJztcbiAgICAgICAgdGl0bGUuaW5uZXJIVE1MID0gJzxzcGFuIGNsYXNzPVwidG9wYXotbm90aWZpY2F0aW9uLWNvdW50ZXJcIj4wPC9zcGFuPiBpdGVtcyByZW1vdmVkJztcbiAgICAgICAgY29udGVudC5hcHBlbmRDaGlsZCh0aXRsZSk7XG4gICAgICAgIG5vdGlmaWNhdGlvbi5hcHBlbmRDaGlsZChjb250ZW50KTtcbiAgICAgICAgcmV0dXJuIG5vdGlmaWNhdGlvbjtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQW5pbWF0ZSBjb3VudGVyIGZyb20gc3RhcnQgdG8gZW5kIHZhbHVlXG4gICAgICovXG4gICAgYW5pbWF0ZUNvdW50ZXIoZWxlbWVudCwgc3RhcnRWYWx1ZSwgZW5kVmFsdWUpIHtcbiAgICAgICAgaWYgKHRoaXMuY291bnRlckFuaW1hdGlvbkZyYW1lKSB7XG4gICAgICAgICAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSk7XG4gICAgICAgICAgICB0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgLy8gVHJhY2sgdGhlIHRhcmdldCB2YWx1ZSBmb3IgZnV0dXJlIGFuaW1hdGlvbnNcbiAgICAgICAgdGhpcy5sYXN0QW5pbWF0aW9uVGFyZ2V0ID0gZW5kVmFsdWU7XG4gICAgICAgIGlmIChzdGFydFZhbHVlID09PSBlbmRWYWx1ZSkge1xuICAgICAgICAgICAgZWxlbWVudC50ZXh0Q29udGVudCA9IGVuZFZhbHVlLnRvU3RyaW5nKCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgaW5jcmVtZW50U2l6ZSA9IE1hdGguYWJzKGVuZFZhbHVlIC0gc3RhcnRWYWx1ZSk7XG4gICAgICAgIGNvbnN0IGR1cmF0aW9uID0gaW5jcmVtZW50U2l6ZSA8PSAzID8gVElNSU5HUy5DT1VOVEVSX0FOSU1BVElPTl9TSE9SVCA6IFRJTUlOR1MuQ09VTlRFUl9BTklNQVRJT05fTE9ORztcbiAgICAgICAgY29uc3Qgc3RhcnRUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICAgIGNvbnN0IHVwZGF0ZUNvdW50ZXIgPSAoY3VycmVudFRpbWUpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVsYXBzZWQgPSBjdXJyZW50VGltZSAtIHN0YXJ0VGltZTtcbiAgICAgICAgICAgIGNvbnN0IHByb2dyZXNzID0gTWF0aC5taW4oZWxhcHNlZCAvIGR1cmF0aW9uLCAxKTtcbiAgICAgICAgICAgIGNvbnN0IGVhc2VkUHJvZ3Jlc3MgPSBpbmNyZW1lbnRTaXplIDw9IDNcbiAgICAgICAgICAgICAgICA/IDEgLSBNYXRoLnBvdygxIC0gcHJvZ3Jlc3MsIDIpXG4gICAgICAgICAgICAgICAgOiAxIC0gTWF0aC5wb3coMSAtIHByb2dyZXNzLCAzKTtcbiAgICAgICAgICAgIGNvbnN0IHByZXZWYWx1ZSA9IHBhcnNlSW50KGVsZW1lbnQudGV4dENvbnRlbnQgfHwgJzAnKSB8fCAwO1xuICAgICAgICAgICAgY29uc3QgY3VycmVudFZhbHVlID0gTWF0aC5yb3VuZChzdGFydFZhbHVlICsgKGVuZFZhbHVlIC0gc3RhcnRWYWx1ZSkgKiBlYXNlZFByb2dyZXNzKTtcbiAgICAgICAgICAgIGlmIChjdXJyZW50VmFsdWUgIT09IHByZXZWYWx1ZSAmJiBjdXJyZW50VmFsdWUgIT09IHN0YXJ0VmFsdWUpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0NPVU5URVJfUE9QKTtcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLnRyYW5zZm9ybSA9ICdzY2FsZSgxLjQpJztcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLmNvbG9yID0gJyNmZmI3NGQnO1xuICAgICAgICAgICAgICAgIHZvaWQgZWxlbWVudC5vZmZzZXRXaWR0aDtcbiAgICAgICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5hZGQoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0NPVU5URVJfUE9QKTtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGVsZW1lbnQgJiYgZG9jdW1lbnQuY29udGFpbnMoZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUudHJhbnNmb3JtID0gJyc7XG4gICAgICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLmNvbG9yID0gJyc7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9LCA2MDApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxlbWVudC50ZXh0Q29udGVudCA9IGN1cnJlbnRWYWx1ZS50b1N0cmluZygpO1xuICAgICAgICAgICAgaWYgKHByb2dyZXNzIDwgMSkge1xuICAgICAgICAgICAgICAgIHRoaXMuY291bnRlckFuaW1hdGlvbkZyYW1lID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHVwZGF0ZUNvdW50ZXIpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgZWxlbWVudC50ZXh0Q29udGVudCA9IGVuZFZhbHVlLnRvU3RyaW5nKCk7XG4gICAgICAgICAgICAgICAgdGhpcy5jb3VudGVyQW5pbWF0aW9uRnJhbWUgPSBudWxsO1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmNvdW50ZXJBbmltYXRpb25GcmFtZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh1cGRhdGVDb3VudGVyKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogUmVzZXQgbm90aWZpY2F0aW9uIGRpc3BsYXkgdGltZW91dFxuICAgICAqL1xuICAgIHJlc2V0Tm90aWZpY2F0aW9uVGltZW91dCgpIHtcbiAgICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9uVGltZW91dCkge1xuICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHRoaXMubm90aWZpY2F0aW9uVGltZW91dCk7XG4gICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGlkZSgpO1xuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIGNvdW50ZXIgYWZ0ZXIgYXV0by1oaWRlIHNvIG5leHQgbm90aWZpY2F0aW9uIHN0YXJ0cyBmcmVzaFxuICAgICAgICAgICAgdGhpcy5ibG9ja2VkQ291bnQgPSAwO1xuICAgICAgICAgICAgdGhpcy5sYXN0QW5pbWF0aW9uVGFyZ2V0ID0gMDtcbiAgICAgICAgfSwgVElNSU5HUy5OT1RJRklDQVRJT05fRElTUExBWSk7XG4gICAgICAgIHRoaXMucmVzZXRGYWRlVGltZW91dCgpO1xuICAgICAgICBpZiAodGhpcy5ub3RpZmljYXRpb25FbGVtZW50ICYmXG4gICAgICAgICAgICB0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQuY2xhc3NMaXN0LmNvbnRhaW5zKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9GQURFRCkpIHtcbiAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9GQURFRCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogUmVzZXQgZmFkZSB0aW1lb3V0XG4gICAgICovXG4gICAgcmVzZXRGYWRlVGltZW91dCgpIHtcbiAgICAgICAgaWYgKHRoaXMuZmFkZVRpbWVvdXQpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLmZhZGVUaW1lb3V0KTtcbiAgICAgICAgICAgIHRoaXMuZmFkZVRpbWVvdXQgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQgJiZcbiAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0ZBREVEKSkge1xuICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25FbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0ZBREVEKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmZhZGVUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCkge1xuICAgICAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9GQURFRCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH0sIFRJTUlOR1MuTk9USUZJQ0FUSU9OX0ZBREUpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTaG93IGVycm9yIG5vdGlmaWNhdGlvbiB3aXRoIG1lc3NhZ2VcbiAgICAgKi9cbiAgICBzaG93RXJyb3IoZXJyb3JNZXNzYWdlLCBlcnJvclR5cGUgPSAnZ2VuZXJhbCcpIHtcbiAgICAgICAgaWYgKCF0aGlzLmVuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIC8vIEhpZGUgYW55IGV4aXN0aW5nIG5vdGlmaWNhdGlvbiBmaXJzdFxuICAgICAgICB0aGlzLmhpZGUoKTtcbiAgICAgICAgLy8gQ3JlYXRlIGVycm9yIG5vdGlmaWNhdGlvbiBlbGVtZW50XG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCA9IHRoaXMuY3JlYXRlRXJyb3JOb3RpZmljYXRpb25FbGVtZW50KGVycm9yTWVzc2FnZSwgZXJyb3JUeXBlKTtcbiAgICAgICAgZG9jdW1lbnQuYm9keS5hcHBlbmRDaGlsZCh0aGlzLm5vdGlmaWNhdGlvbkVsZW1lbnQpO1xuICAgICAgICAvLyBUcmlnZ2VyIGFuaW1hdGlvbiBhZnRlciBET00gaW5zZXJ0aW9uXG4gICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMubm90aWZpY2F0aW9uRWxlbWVudCkge1xuICAgICAgICAgICAgICAgIHRoaXMubm90aWZpY2F0aW9uRWxlbWVudC5jbGFzc0xpc3QuYWRkKENTU19DTEFTU0VTLk5PVElGSUNBVElPTl9WSVNJQkxFKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfSwgMTApO1xuICAgICAgICAvLyBTZXQgbG9uZ2VyIHRpbWVvdXQgZm9yIGVycm9yIG1lc3NhZ2VzXG4gICAgICAgIHRoaXMubm90aWZpY2F0aW9uVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGlkZSgpO1xuICAgICAgICB9LCBUSU1JTkdTLk5PVElGSUNBVElPTl9ESVNQTEFZICogMik7IC8vIERvdWJsZSB0aGUgbm9ybWFsIGRpc3BsYXkgdGltZSBmb3IgZXJyb3JzXG4gICAgICAgIHRoaXMucmVzZXRGYWRlVGltZW91dCgpO1xuICAgIH1cbiAgICBjcmVhdGVFcnJvck5vdGlmaWNhdGlvbkVsZW1lbnQoZXJyb3JNZXNzYWdlLCBlcnJvclR5cGUpIHtcbiAgICAgICAgY29uc3Qgbm90aWZpY2F0aW9uID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIG5vdGlmaWNhdGlvbi5jbGFzc05hbWUgPSBgJHtDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT059ICR7Q1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0VSUk9SfWA7XG4gICAgICAgIG5vdGlmaWNhdGlvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGlkZSgpKTtcbiAgICAgICAgbm90aWZpY2F0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlb3ZlcicsICgpID0+IHRoaXMuaGlkZSgpKTtcbiAgICAgICAgY29uc3QgY29udGVudCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBjb250ZW50LmNsYXNzTmFtZSA9ICd0b3Bhei1ub3RpZmljYXRpb24tY29udGVudCc7XG4gICAgICAgIGNvbnN0IHRpdGxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIHRpdGxlLmNsYXNzTmFtZSA9IGB0b3Bhei1ub3RpZmljYXRpb24tdGl0bGUgJHtDU1NfQ0xBU1NFUy5OT1RJRklDQVRJT05fRVJST1JfVElUTEV9YDtcbiAgICAgICAgdGl0bGUudGV4dENvbnRlbnQgPSAnVG9wYXogRXJyb3InO1xuICAgICAgICBjb25zdCBtZXNzYWdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIG1lc3NhZ2UuY2xhc3NOYW1lID0gQ1NTX0NMQVNTRVMuTk9USUZJQ0FUSU9OX0VSUk9SX01FU1NBR0U7XG4gICAgICAgIG1lc3NhZ2UudGV4dENvbnRlbnQgPSBlcnJvck1lc3NhZ2U7XG4gICAgICAgIGNvbnRlbnQuYXBwZW5kQ2hpbGQodGl0bGUpO1xuICAgICAgICBjb250ZW50LmFwcGVuZENoaWxkKG1lc3NhZ2UpO1xuICAgICAgICBub3RpZmljYXRpb24uYXBwZW5kQ2hpbGQoY29udGVudCk7XG4gICAgICAgIHJldHVybiBub3RpZmljYXRpb247XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENsZWFyIGFsbCB0aW1lb3V0c1xuICAgICAqL1xuICAgIGNsZWFyVGltZW91dHMoKSB7XG4gICAgICAgIGlmICh0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQpIHtcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLm5vdGlmaWNhdGlvblRpbWVvdXQpO1xuICAgICAgICAgICAgdGhpcy5ub3RpZmljYXRpb25UaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5mYWRlVGltZW91dCkge1xuICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHRoaXMuZmFkZVRpbWVvdXQpO1xuICAgICAgICAgICAgdGhpcy5mYWRlVGltZW91dCA9IG51bGw7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogU2V0IHdoZXRoZXIgbm90aWZpY2F0aW9ucyBhcmUgZW5hYmxlZFxuICAgICAqL1xuICAgIHNldEVuYWJsZWQoZW5hYmxlZCkge1xuICAgICAgICB0aGlzLmVuYWJsZWQgPSBlbmFibGVkO1xuICAgICAgICBpZiAoIWVuYWJsZWQpIHtcbiAgICAgICAgICAgIHRoaXMuaGlkZSgpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIERlc3Ryb3kgbm90aWZpY2F0aW9uIG1hbmFnZXJcbiAgICAgKi9cbiAgICBkZXN0cm95KCkge1xuICAgICAgICB0aGlzLmhpZGUoKTtcbiAgICAgICAgdGhpcy5jbGVhclRpbWVvdXRzKCk7XG4gICAgfVxufVxuIiwiLy8gLS0tIE1lc3NhZ2UgVHlwZXMgLS0tXG5leHBvcnQgY29uc3QgTUVTU0FHRV9UWVBFUyA9IHtcbiAgICAvLyBDb3JlIGV4dGVuc2lvbiBjb250cm9sXG4gICAgRVhURU5TSU9OX1RPR0dMRUQ6IFwiRVhURU5TSU9OX1RPR0dMRURcIixcbiAgICBESVNBQkxFOiBcIkRJU0FCTEVcIixcbiAgICBFTkFCTEU6IFwiRU5BQkxFXCIsXG4gICAgLy8gR3JpZCBhbmFseXNpcyBmbG93XG4gICAgQU5BTFlaRV9HUklEX1NUUlVDVFVSRTogXCJBTkFMWVpFX0dSSURfU1RSVUNUVVJFXCIsXG4gICAgQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRUQ6IFwiQ0hFQ0tfQU5BTFlTSVNfUkVRVUlSRURcIixcbiAgICBISURFX0dSSURfQ0hJTERSRU46IFwiSElERV9HUklEX0NISUxEUkVOXCIsXG4gICAgLy8gQ29udGVudCBtYW5hZ2VtZW50XG4gICAgQ09OVEVOVF9CTE9DS0VEOiBcIkNPTlRFTlRfQkxPQ0tFRFwiLFxuICAgIEdSSURfQ0hJTERSRU5fQkxPQ0tFRDogXCJHUklEX0NISUxEUkVOX0JMT0NLRURcIixcbiAgICBTVE9QX09CU0VSVklORzogXCJTVE9QX09CU0VSVklOR1wiLFxuICAgIFVOSElERV9FTEVNRU5UOiBcIlVOSElERV9FTEVNRU5UXCIsXG4gICAgUkVTVE9SRV9BTExfRUxFTUVOVFM6IFwiUkVTVE9SRV9BTExfRUxFTUVOVFNcIixcbiAgICBHRVRfSElEREVOX0VMRU1FTlRTOiBcIkdFVF9ISURERU5fRUxFTUVOVFNcIixcbiAgICAvLyBTZXR0aW5ncyBtYW5hZ2VtZW50IChTaW1wbGUgTW9kZSBVSSlcbiAgICBHRVRfU0lURV9TRVRUSU5HUzogXCJHRVRfU0lURV9TRVRUSU5HU1wiLFxuICAgIFVQREFURV9DVVNUT01fTElTVFM6IFwiVVBEQVRFX0NVU1RPTV9MSVNUU1wiLFxuICAgIEdFVF9DT05GSUc6IFwiR0VUX0NPTkZJR1wiLFxuICAgIEdFVF9UT0FTVF9FTkFCTEVEOiBcIkdFVF9UT0FTVF9FTkFCTEVEXCIsXG4gICAgR0VUX1VTRVJfU0VUVElOR1M6IFwiR0VUX1VTRVJfU0VUVElOR1NcIixcbiAgICBVUERBVEVfVVNFUl9TRVRUSU5HUzogXCJVUERBVEVfVVNFUl9TRVRUSU5HU1wiLFxuICAgIEdFVF9FWFRFTlNJT05fU1RBVEU6IFwiR0VUX0VYVEVOU0lPTl9TVEFURVwiLFxuICAgIEdFVF9CTE9DS19TVEFUUzogXCJHRVRfQkxPQ0tfU1RBVFNcIixcbiAgICAvLyBOYXZpZ2F0aW9uXG4gICAgVVJMX0NIQU5HRUQ6IFwiVVJMX0NIQU5HRURcIixcbiAgICAvLyBDb21tdW5pY2F0aW9uXG4gICAgUE9QVVBfT1BFTkVEOiBcIlBPUFVQX09QRU5FRFwiLFxuICAgIC8vIEVycm9yIGhhbmRsaW5nXG4gICAgRVJST1I6IFwiRVJST1JcIixcbn07XG4vLyAtLS0gSW50ZXJuYWwgRXZlbnQgQnVzIEV2ZW50cyAtLS1cbmV4cG9ydCBjb25zdCBFVkVOVFMgPSB7XG4gICAgLy8gQ29uZmlndXJhdGlvbiBldmVudHNcbiAgICBDT05GSUdfVVBEQVRFRDogJ2NvbmZpZzp1cGRhdGVkJyxcbiAgICBDT05GSUdfUkVTRVQ6ICdjb25maWc6cmVzZXQnLFxuICAgIC8vIEdyaWQgZXZlbnRzXG4gICAgR1JJRFNfREVURUNURUQ6ICdncmlkczpkZXRlY3RlZCcsXG4gICAgR1JJRFNfVVBEQVRFRDogJ2dyaWRzOnVwZGF0ZWQnLFxuICAgIEdSSURfQ0hJTERSRU5fSElEREVOOiAnZ3JpZHM6Y2hpbGRyZW4taGlkZGVuJyxcbiAgICAvLyBET00gZXZlbnRzXG4gICAgRE9NX01VVEFURUQ6ICdkb206bXV0YXRlZCcsXG4gICAgRE9NX1JFQURZOiAnZG9tOnJlYWR5JyxcbiAgICAvLyBOYXZpZ2F0aW9uIGV2ZW50c1xuICAgIE5BVklHQVRJT05fU1RBUlQ6ICduYXZpZ2F0aW9uOnN0YXJ0JyxcbiAgICBOQVZJR0FUSU9OX0NPTVBMRVRFOiAnbmF2aWdhdGlvbjpjb21wbGV0ZScsXG4gICAgLy8gRXh0ZW5zaW9uIHN0YXRlIGV2ZW50c1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiAnZXh0ZW5zaW9uOmVuYWJsZWQnLFxuICAgIEVYVEVOU0lPTl9ESVNBQkxFRDogJ2V4dGVuc2lvbjpkaXNhYmxlZCcsXG4gICAgLy8gQW5hbHlzaXMgZXZlbnRzXG4gICAgQU5BTFlTSVNfUkVRVUVTVEVEOiAnYW5hbHlzaXM6cmVxdWVzdGVkJyxcbiAgICBBTkFMWVNJU19DT01QTEVURTogJ2FuYWx5c2lzOmNvbXBsZXRlJyxcbiAgICAvLyBVSSBldmVudHNcbiAgICBOT1RJRklDQVRJT05fU0hPVzogJ25vdGlmaWNhdGlvbjpzaG93JyxcbiAgICBOT1RJRklDQVRJT05fVVBEQVRFOiAnbm90aWZpY2F0aW9uOnVwZGF0ZScsXG4gICAgTk9USUZJQ0FUSU9OX0hJREU6ICdub3RpZmljYXRpb246aGlkZScsXG4gICAgLy8gTWVzc2FnZSBldmVudHNcbiAgICBNRVNTQUdFX1JFQ0VJVkVEOiAnbWVzc2FnZTpyZWNlaXZlZCcsXG4gICAgTUVTU0FHRV9TRU5UOiAnbWVzc2FnZTpzZW50JyxcbiAgICAvLyBCYWNrZ3JvdW5kLXNwZWNpZmljIGV2ZW50c1xuICAgIFNUQVRFX0NIQU5HRUQ6ICdzdGF0ZTpjaGFuZ2VkJyxcbn07XG4vLyAtLS0gVUkgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IEhJRElOR19NRVRIT0RTID0ge1xuICAgIERJU1BMQVk6IFwiZGlzcGxheVwiLFxuICAgIEhFSUdIVDogXCJoZWlnaHRcIixcbiAgICBISUdITElHSFRJTkc6IFwiaGlnaGxpZ2h0aW5nXCJcbn07XG5leHBvcnQgY29uc3QgQ1NTX0NMQVNTRVMgPSB7XG4gICAgQkxVUlJFRDogXCJ0b3Bhei1lbGVtZW50LWJsdXJyZWRcIixcbiAgICBDT0xMQVBTRUQ6IFwidG9wYXotY29sbGFwc2VkLWVsZW1lbnRcIixcbiAgICBISURJTkdfQU5JTUFUSU9OOiBcInRvcGF6LWhpZGluZy1hbmltYXRpb25cIixcbiAgICBJTlNUQU5UX0hJREU6IFwidG9wYXotaW5zdGFudC1oaWRlXCIsXG4gICAgTk9USUZJQ0FUSU9OOiBcInRvcGF6LW5vdGlmaWNhdGlvblwiLFxuICAgIE5PVElGSUNBVElPTl9WSVNJQkxFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi12aXNpYmxlXCIsXG4gICAgTk9USUZJQ0FUSU9OX0hJRElORzogXCJ0b3Bhei1ub3RpZmljYXRpb24taGlkaW5nXCIsXG4gICAgTk9USUZJQ0FUSU9OX0ZBREVEOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1mYWRlZFwiLFxuICAgIE5PVElGSUNBVElPTl9DT1VOVEVSX1BPUDogXCJ0b3Bhei1ub3RpZmljYXRpb24tY291bnRlci1wb3BcIixcbiAgICBOT1RJRklDQVRJT05fRVJST1I6IFwidG9wYXotbm90aWZpY2F0aW9uLWVycm9yXCIsXG4gICAgTk9USUZJQ0FUSU9OX0VSUk9SX1RJVExFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci10aXRsZVwiLFxuICAgIE5PVElGSUNBVElPTl9FUlJPUl9NRVNTQUdFOiBcInRvcGF6LW5vdGlmaWNhdGlvbi1lcnJvci1tZXNzYWdlXCJcbn07XG5leHBvcnQgY29uc3QgREFUQV9BVFRSSUJVVEVTID0ge1xuICAgIEJMVVJfSUQ6IFwiZGF0YS10b3Bhei1ibHVyLWlkXCIsXG4gICAgU1RBVEU6IFwiZGF0YS10b3Bhei1zdGF0ZVwiXG59O1xuZXhwb3J0IGNvbnN0IEVMRU1FTlRfU1RBVEVTID0ge1xuICAgIEhJRERFTjogXCJoaWRkZW5cIixcbiAgICBGTEFHR0VEOiBcImZsYWdnZWRcIlxufTtcbi8vIC0tLSBUaW1pbmcgQ29uc3RhbnRzIC0tLVxuZXhwb3J0IGNvbnN0IFRJTUlOR1MgPSB7XG4gICAgTVVUQVRJT05fREVCT1VOQ0U6IDUwMCxcbiAgICBBTkFMWVNJU19USU1FT1VUOiAzMDAwLFxuICAgIE5PVElGSUNBVElPTl9ESVNQTEFZOiA1MDAwLFxuICAgIE5PVElGSUNBVElPTl9GQURFOiAyNTAwLFxuICAgIENPVU5URVJfQU5JTUFUSU9OX1NIT1JUOiA0MDAsXG4gICAgQ09VTlRFUl9BTklNQVRJT05fTE9ORzogODAwXG59O1xuLy8gLS0tIEdyaWQgRGV0ZWN0aW9uIENvbnN0YW50cyAtLS1cbmV4cG9ydCBjb25zdCBHUklEX1ZBTElEQVRJT04gPSB7XG4gICAgTUlOX0NISUxEUkVOOiAyLFxuICAgIE1JTl9URVhUX0xFTkdUSDogMTAsXG4gICAgTUlOX1NJTUlMQVJfSVRFTVM6IDMsXG4gICAgTUFYX0NBUkRfREVQVEg6IDE1LFxuICAgIENMVVNURVJfU0NPUkVfQ0FQOiAxMCxcbiAgICBWSUVXUE9SVF9XSURUSF9USFJFU0hPTEQ6IDAuOVxufTtcbi8vIC0tLSBET00gRWxlbWVudHMgdG8gSWdub3JlIC0tLVxuZXhwb3J0IGNvbnN0IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSA9IG5ldyBTZXQoW1xuICAgIFwiU0NSSVBUXCIsIFwiU1RZTEVcIiwgXCJMSU5LXCIsIFwiTk9TQ1JJUFRcIiwgXCJNRVRBXCIsIFwiVElUTEVcIlxuXSk7XG5leHBvcnQgY29uc3QgU0lNUExFX0NPTlRFTlRfVEFHUyA9IG5ldyBTZXQoW1xuICAgIFwiUFwiLCBcIlNQQU5cIiwgXCJBXCIsIFwiTElcIiwgXCJIMVwiLCBcIkgyXCIsIFwiSDNcIiwgXCJINFwiLCBcIkg1XCIsIFwiSDZcIixcbiAgICBcIkVNXCIsIFwiU1RST05HXCIsIFwiSVwiLCBcIkJcIiwgXCJVXCIsIFwiU1VCXCIsIFwiU1VQXCIsIFwiQ09ERVwiLCBcIklNR1wiXG5dKTtcbi8vIC0tLSBTdG9yYWdlIEtleXMgLS0tXG5leHBvcnQgY29uc3QgU1RPUkFHRV9LRVlTID0ge1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiBcInRvcGF6X2V4dGVuc2lvbkVuYWJsZWRcIixcbiAgICBQUk9GSUxFUzogXCJ0b3Bhel9wcm9maWxlc1wiLFxuICAgIFZFUlNJT046IFwidG9wYXpfdmVyc2lvblwiLFxufTtcbi8vIC0tLSBEZWZhdWx0IFByb2ZpbGVzIC0tLVxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUFJPRklMRVMgPSBbXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJZb3VUdWJlIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJjbGlja2JhaXRcIiwgXCJzaG9ydHNcIiwgXCJ5b3V0dWJlIHNob3J0c1wiLCBcImRyYW1hXCIsIFwicHJhbmtzXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInlvdXR1YmUuY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJUd2l0dGVyIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJwb2xpdGljc1wiLCBcImRyYW1hXCIsIFwib3V0cmFnZVwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ0d2l0dGVyLmNvbVwiLCBcInguY29tXCJdLFxuICAgIH0sXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJMaW5rZWRJbiBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiaW5mbHVlbmNlclwiLCBcInRob3VnaHQgbGVhZGVyXCIsIFwiaHVtYmxlIGJyYWdcIiwgXCJzZWxmLXByb21vdGlvblwiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJsaW5rZWRpbi5jb21cIl0sXG4gICAgfSxcbiAgICB7XG4gICAgICAgIHByb2ZpbGVOYW1lOiBcIlJlZGRpdCBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiZHJhbWFcIiwgXCJyYW50XCIsIFwidW5wb3B1bGFyIG9waW5pb25cIiwgXCJuc2Z3XCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInJlZGRpdC5jb21cIl0sXG4gICAgfSxcbl07XG4iLCIvLyBUaGUgbW9kdWxlIGNhY2hlXG52YXIgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fID0ge307XG5cbi8vIFRoZSByZXF1aXJlIGZ1bmN0aW9uXG5mdW5jdGlvbiBfX3dlYnBhY2tfcmVxdWlyZV9fKG1vZHVsZUlkKSB7XG5cdC8vIENoZWNrIGlmIG1vZHVsZSBpcyBpbiBjYWNoZVxuXHR2YXIgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdHZhciBtb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdID0ge1xuXHRcdC8vIG5vIG1vZHVsZS5pZCBuZWVkZWRcblx0XHQvLyBubyBtb2R1bGUubG9hZGVkIG5lZWRlZFxuXHRcdGV4cG9ydHM6IHt9XG5cdH07XG5cblx0Ly8gRXhlY3V0ZSB0aGUgbW9kdWxlIGZ1bmN0aW9uXG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIGdldHRlciBmdW5jdGlvbnMgZm9yIGhhcm1vbnkgZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5kID0gKGV4cG9ydHMsIGRlZmluaXRpb24pID0+IHtcblx0Zm9yKHZhciBrZXkgaW4gZGVmaW5pdGlvbikge1xuXHRcdGlmKF9fd2VicGFja19yZXF1aXJlX18ubyhkZWZpbml0aW9uLCBrZXkpICYmICFfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZXhwb3J0cywga2V5KSkge1xuXHRcdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIGtleSwgeyBlbnVtZXJhYmxlOiB0cnVlLCBnZXQ6IGRlZmluaXRpb25ba2V5XSB9KTtcblx0XHR9XG5cdH1cbn07IiwiX193ZWJwYWNrX3JlcXVpcmVfXy5vID0gKG9iaiwgcHJvcCkgPT4gKE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvYmosIHByb3ApKSIsIi8vIGRlZmluZSBfX2VzTW9kdWxlIG9uIGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uciA9IChleHBvcnRzKSA9PiB7XG5cdGlmKHR5cGVvZiBTeW1ib2wgIT09ICd1bmRlZmluZWQnICYmIFN5bWJvbC50b1N0cmluZ1RhZykge1xuXHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBTeW1ib2wudG9TdHJpbmdUYWcsIHsgdmFsdWU6ICdNb2R1bGUnIH0pO1xuXHR9XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsImltcG9ydCB7IEV4dGVuc2lvbkNvbnRyb2xsZXIgfSBmcm9tICcuL2NvcmUvRXh0ZW5zaW9uQ29udHJvbGxlcic7XG5mdW5jdGlvbiBsb2FkQ1NTKCkge1xuICAgIGNvbnN0IGxpbmsgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KFwibGlua1wiKTtcbiAgICBsaW5rLnJlbCA9IFwic3R5bGVzaGVldFwiO1xuICAgIGxpbmsudHlwZSA9IFwidGV4dC9jc3NcIjtcbiAgICBsaW5rLmhyZWYgPSBjaHJvbWUucnVudGltZS5nZXRVUkwoXCJjb250ZW50L2NvbnRlbnQuY3NzXCIpO1xuICAgIGRvY3VtZW50LmhlYWQuYXBwZW5kQ2hpbGQobGluayk7XG59XG5mdW5jdGlvbiBpc1BhZ2VSZWFkeSgpIHtcbiAgICByZXR1cm4gZG9jdW1lbnQudmlzaWJpbGl0eVN0YXRlID09PSAndmlzaWJsZScgJiZcbiAgICAgICAgIWRvY3VtZW50LmhpZGRlbiAmJlxuICAgICAgICB3aW5kb3cubG9jYXRpb24uaHJlZiAhPT0gJ2Nocm9tZTovL25ld3RhYi8nICYmXG4gICAgICAgIHdpbmRvdy5sb2NhdGlvbi5ocmVmICE9PSAnYWJvdXQ6YmxhbmsnO1xufVxuZnVuY3Rpb24gaW5pdGlhbGl6ZSgpIHtcbiAgICBjb25zdCBhbGxvd2VkV2Vic2l0ZXMgPSBbXG4gICAgICAgICd5b3V0dWJlLmNvbScsXG4gICAgICAgICd3d3cueW91dHViZS5jb20nLFxuICAgICAgICAnbS55b3V0dWJlLmNvbScsXG4gICAgICAgICd4LmNvbScsXG4gICAgICAgICd0d2l0dGVyLmNvbScsXG4gICAgICAgICdsaW5rZWRpbi5jb20nLFxuICAgICAgICAncmVkZGl0LmNvbSdcbiAgICBdO1xuICAgIGZ1bmN0aW9uIGlzQWxsb3dlZFdlYnNpdGUoKSB7XG4gICAgICAgIGNvbnN0IGN1cnJlbnRIb3N0bmFtZSA9IHdpbmRvdy5sb2NhdGlvbi5ob3N0bmFtZS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICBjb25zdCBpc0FsbG93ZWQgPSBhbGxvd2VkV2Vic2l0ZXMuc29tZShhbGxvd2VkU2l0ZSA9PiBjdXJyZW50SG9zdG5hbWUgPT09IGFsbG93ZWRTaXRlIHx8IGN1cnJlbnRIb3N0bmFtZS5lbmRzV2l0aCgnLicgKyBhbGxvd2VkU2l0ZSkpO1xuICAgICAgICByZXR1cm4gaXNBbGxvd2VkO1xuICAgIH1cbiAgICBpZiAoIWlzQWxsb3dlZFdlYnNpdGUoKSkge1xuICAgICAgICByZXR1cm47XG4gICAgfVxuICAgIGxvYWRDU1MoKTtcbiAgICBjb25zdCBjb250cm9sbGVyID0gbmV3IEV4dGVuc2lvbkNvbnRyb2xsZXIoKTtcbiAgICAvLyBFeHBvc2UgY29udHJvbGxlciBmb3IgZGVidWdnaW5nIChvcHRpb25hbClcbiAgICB3aW5kb3cuX190b3BhekNvbnRyb2xsZXIgPSBjb250cm9sbGVyO1xuICAgIGFzeW5jIGZ1bmN0aW9uIGhhbmRsZUluaXRpYWxFeHRyYWN0aW9uKCkge1xuICAgICAgICBpZiAoaXNQYWdlUmVhZHkoKSkge1xuICAgICAgICAgICAgYXdhaXQgY29udHJvbGxlci5lbmFibGUoKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd2aXNpYmlsaXR5Y2hhbmdlJywgZnVuY3Rpb24gb25WaXNpYmlsaXR5Q2hhbmdlKCkge1xuICAgICAgICAgICAgaWYgKGlzUGFnZVJlYWR5KCkpIHtcbiAgICAgICAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd2aXNpYmlsaXR5Y2hhbmdlJywgb25WaXNpYmlsaXR5Q2hhbmdlKTtcbiAgICAgICAgICAgICAgICBjb250cm9sbGVyLmVuYWJsZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICB9XG4gICAgLy8gU3RhcnQgd2hlbiBET00gaXMgcmVhZHlcbiAgICBpZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gXCJsb2FkaW5nXCIpIHtcbiAgICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcihcIkRPTUNvbnRlbnRMb2FkZWRcIiwgKCkgPT4ge1xuICAgICAgICAgICAgaGFuZGxlSW5pdGlhbEV4dHJhY3Rpb24oKTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICBoYW5kbGVJbml0aWFsRXh0cmFjdGlvbigpO1xuICAgIH1cbn1cbi8vIEluaXRpYWxpemUgdGhlIGV4dGVuc2lvblxuaW5pdGlhbGl6ZSgpO1xuIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9