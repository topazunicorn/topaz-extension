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
// src/content/core/ConfigManager.ts
/**
 * Manages loading and applying site-specific configurations from a JSON file.
 * It determines which set of rules to apply based on the current page URL.
 */
class ConfigManager {
    constructor() {
        this.configData = null;
        this.activeConfig = null;
    }
    /**
     * Asynchronously loads the configuration data from the bundled config.json file.
     * This should be called once during initialization.
     */
    async loadConfig() {
        try {
            const configUrl = chrome.runtime.getURL('content/config.json');
            const response = await fetch(configUrl);
            if (!response.ok) {
                throw new Error(`Failed to fetch config.json: ${response.statusText}`);
            }
            this.configData = await response.json();
        }
        catch (error) {
            console.error("ConfigManager: Failed to load configuration.", error);
            this.configData = {}; // Prevent further errors
        }
    }
    /**
     * Sets the active configuration based on the provided URL.
     * It iterates through the loaded config data and finds the first pattern that matches.
     * @param url The current page URL.
     */
    setActiveConfig(url) {
        if (!this.configData) {
            console.warn("ConfigManager: Configuration not loaded, cannot set active config.");
            this.activeConfig = null;
            return;
        }
        // Find the first configuration whose regex pattern matches the current URL.
        for (const key in this.configData) {
            const config = this.configData[key];
            try {
                const pattern = new RegExp(config.urlPattern);
                if (pattern.test(url)) {
                    this.activeConfig = config;
                    console.log(`ConfigManager: Active config set to "${key}" for URL: ${url}`);
                    return; // Stop after finding the first match
                }
            }
            catch (e) {
                console.error(`ConfigManager: Invalid regex pattern for config "${key}"`, e);
            }
        }
        // If no specific configuration matched, reset to null.
        this.activeConfig = null;
        console.log(`ConfigManager: No specific config found for URL: ${url}`);
    }
    /**
     * Gets the list of CSS selectors to ignore for the currently active configuration.
     * @returns An array of strings, or an empty array if no config is active.
     */
    getTagsToIgnore() {
        return this.activeConfig ? this.activeConfig.tagsToIgnore : [];
    }
    /**
     * Gets the hiding method ('display', 'height', or 'highlighting') for the active config.
     * @returns The hiding method, or 'display' as a fallback.
     */
    getHidingMethod() {
        return this.activeConfig ? this.activeConfig.hidingMethod : 'display';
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
/* harmony export */   EventBus: () => (/* binding */ EventBus)
/* harmony export */ });
// src/content/core/EventBus.ts
/**
 * A simple, decoupled communication mechanism for modules WITHIN the content script.
 * This is a separate instance from the EventBus in the background script.
 */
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
        // Return an unsubscribe function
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
            callbacks.forEach((callback) => {
                try {
                    callback(data);
                }
                catch (error) {
                    console.error(`EventBus: Error in callback for event "${eventName}"`, error);
                }
            });
        }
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
/* harmony export */   ExtensionController: () => (/* binding */ ExtensionController)
/* harmony export */ });
/* harmony import */ var _EventBus__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./EventBus */ "./src/content/core/EventBus.ts");
/* harmony import */ var _ConfigManager__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! ./ConfigManager */ "./src/content/core/ConfigManager.ts");
/* harmony import */ var _detection_GridDetector__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! ../detection/GridDetector */ "./src/content/detection/GridDetector.ts");
/* harmony import */ var _detection_GridManager__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ../detection/GridManager */ "./src/content/detection/GridManager.ts");
/* harmony import */ var _detection_ContentFingerprint__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__(/*! ../detection/ContentFingerprint */ "./src/content/detection/ContentFingerprint.ts");
/* harmony import */ var _detection_DOMObserver__WEBPACK_IMPORTED_MODULE_5__ = __webpack_require__(/*! ../detection/DOMObserver */ "./src/content/detection/DOMObserver.ts");
/* harmony import */ var _messaging_MessageHandler__WEBPACK_IMPORTED_MODULE_6__ = __webpack_require__(/*! ../messaging/MessageHandler */ "./src/content/messaging/MessageHandler.ts");
/* harmony import */ var _ui_ElementEffects__WEBPACK_IMPORTED_MODULE_7__ = __webpack_require__(/*! ../ui/ElementEffects */ "./src/content/ui/ElementEffects.ts");
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_8__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");
// src/content/core/ExtensionController.ts









class ExtensionController {
    constructor() {
        this.isEnabled = false;
        this.analysisTimeout = null;
        this.eventBus = new _EventBus__WEBPACK_IMPORTED_MODULE_0__.EventBus();
        this.configManager = new _ConfigManager__WEBPACK_IMPORTED_MODULE_1__.ConfigManager();
        this.gridDetector = new _detection_GridDetector__WEBPACK_IMPORTED_MODULE_2__.GridDetector();
        this.gridManager = new _detection_GridManager__WEBPACK_IMPORTED_MODULE_3__.GridManager();
        this.domObserver = new _detection_DOMObserver__WEBPACK_IMPORTED_MODULE_5__.DOMObserver(this.eventBus);
        this.messageHandler = new _messaging_MessageHandler__WEBPACK_IMPORTED_MODULE_6__.MessageHandler();
        this.elementEffects = new _ui_ElementEffects__WEBPACK_IMPORTED_MODULE_7__.ElementEffects();
        this.contentFingerprint = new _detection_ContentFingerprint__WEBPACK_IMPORTED_MODULE_4__.ContentFingerprint();
        this.elementsAnalyzedInCurrentCycle = new Map();
        this.setupEventListeners();
        this.setupMessageHandlers();
    }
    async initialize() {
        await this.configManager.loadConfig();
        this.configManager.setActiveConfig(window.location.href);
        this.enable();
    }
    enable() {
        if (this.isEnabled)
            return;
        this.isEnabled = true;
        console.log("Content script enabled, DOM is ready.");
        const tagsToIgnore = this.configManager.getTagsToIgnore();
        this.gridManager.setTagsToIgnore(tagsToIgnore);
        // THE REFACTOR: The `enable` method now has a clear, sequential flow.
        // 1. Run the analysis on the content that exists right now.
        this.runAnalysisPipeline();
        // 2. ONLY THEN, start the observer to listen for future changes.
        this.domObserver.start();
    }
    disable() {
        if (!this.isEnabled)
            return;
        this.isEnabled = false;
        this.domObserver.stop();
        this.elementEffects.restoreAllElements();
        this.gridManager.reset();
        this.contentFingerprint.clear();
    }
    setupMessageHandlers() {
        this.messageHandler.onToggleExtension = (data) => data.enabled ? this.enable() : this.disable();
        this.messageHandler.onHideGridChildren = (elementIdsToHide) => this.handleHideGridChildren(elementIdsToHide);
        this.messageHandler.onUrlChanged = (url) => this.handleUrlChanged(url);
    }
    setupEventListeners() {
        // THE REFACTOR: The event listener's job is now incredibly simple:
        // When the DOM mutates, just run the analysis pipeline again.
        this.eventBus.on(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.CONTENT_EVENTS.DOM_MUTATED, (payload) => {
            this.runAnalysisPipeline();
        });
    }
    async handleUrlChanged(url) {
        if (this.analysisTimeout)
            clearTimeout(this.analysisTimeout);
        this.gridManager.reset();
        this.configManager.setActiveConfig(url);
        const tagsToIgnore = this.configManager.getTagsToIgnore();
        this.gridManager.setTagsToIgnore(tagsToIgnore);
    }
    /**
     * THE REFACTOR: The unified, agnostic pipeline. It has ONE job: analyze the
     * current state of the DOM against its memory and process what's new.
     * It no longer knows or cares if it's the "initial run".
     */
    runAnalysisPipeline() {
        if (!this.isEnabled)
            return;
        // The old `handleDOMMutation` logic is now the one true pipeline.
        const previousGrids = this.gridManager.getAllGrids().map(grid => ({
            id: grid.id,
            childrenData: new Map(grid.children.map(child => [child.id, child.text])),
        }));
        this.gridManager.findAllGridContainers();
        const currentGrids = this.gridManager.getAllGrids();
        const childrenToAnalyze = [];
        for (const grid of currentGrids) {
            // Find what's new or changed compared to the previous state.
            const previousGrid = previousGrids.find(p => p.id === grid.id);
            const candidates = !previousGrid
                ? grid.children // If the grid is new, all its children are candidates.
                : grid.children.filter(c => {
                    const previousText = previousGrid.childrenData.get(c.id);
                    // A child is a candidate if it's new OR its text has changed.
                    return previousText === undefined || previousText !== c.text;
                });
            // Process only the candidates.
            for (const child of candidates) {
                if (!child.element)
                    continue;
                // The check for `!checkFingerprintExists` handles both initial run (where cache is empty)
                // and subsequent runs correctly. The `isInitialRun` flag was redundant.
                if (!this.contentFingerprint.checkFingerprintExists(child.element)) {
                    childrenToAnalyze.push(child);
                }
            }
        }
        if (childrenToAnalyze.length > 0) {
            console.log(`Found ${childrenToAnalyze.length} new/changed items to analyze.`);
            this.elementEffects.blurElements(childrenToAnalyze);
            // We clear and track elements for every cycle to manage the un-blurring process.
            this.elementsAnalyzedInCurrentCycle.clear();
            for (const child of childrenToAnalyze) {
                if (!child.element)
                    continue;
                this.elementsAnalyzedInCurrentCycle.set(child.id, {
                    id: child.id,
                    element: child.element,
                    wasHidden: this.elementEffects.getElementState(child.element).hidden === true
                });
            }
            const gridsToPackage = this.packageChildrenIntoGrids(childrenToAnalyze, currentGrids);
            const finalStructure = this.gridManager.packageGridsForAnalysis(gridsToPackage);
            this.sendGridForAnalysis(finalStructure);
            this.contentFingerprint.storeFingerprints(childrenToAnalyze.map(c => c.element));
        }
    }
    async handleHideGridChildren(elementIdsToHide) {
        if (!this.isEnabled)
            return;
        if (this.analysisTimeout)
            clearTimeout(this.analysisTimeout);
        // Clear blurs from ALL elements analyzed in this cycle.
        this.elementEffects.clearAllBlurs();
        const elementsToHide = elementIdsToHide.map(id => {
            // This mapping logic can be simplified by delegating to the GridManager
            const allGrids = this.gridManager.getAllGrids();
            for (const grid of allGrids) {
                const child = grid.children.find(c => c.id === id);
                if (child && child.element)
                    return { id, element: child.element };
            }
            return null;
        }).filter(Boolean);
        if (elementsToHide.length > 0) {
            this.contentFingerprint.markFingerprintsAsDeleted(elementsToHide.map(e => e.element));
            const hidingMethod = this.configManager.getHidingMethod();
            this.elementEffects.hideElements(elementsToHide, hidingMethod);
        }
    }
    sendGridForAnalysis(gridStructure) {
        if (gridStructure.grids.length > 0) {
            this.messageHandler.sendGridForAnalysis(gridStructure);
            this.analysisTimeout = window.setTimeout(() => {
                if (this.isEnabled)
                    this.elementEffects.clearAllBlurs();
            }, 3000);
        }
    }
    packageChildrenIntoGrids(children, allGrids) {
        const gridsToPackageMap = new Map();
        for (const child of children) {
            const gridId = child.id.split('c')[0];
            if (!gridsToPackageMap.has(gridId)) {
                const originalGrid = allGrids.find(g => g.id === gridId);
                if (originalGrid) {
                    gridsToPackageMap.set(gridId, { id: gridId, element: originalGrid.element, children: [] });
                }
            }
            gridsToPackageMap.get(gridId)?.children.push(child);
        }
        return Array.from(gridsToPackageMap.values());
    }
}


/***/ }),

/***/ "./src/content/detection/ContentFingerprint.ts":
/*!*****************************************************!*\
  !*** ./src/content/detection/ContentFingerprint.ts ***!
  \*****************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   ContentFingerprint: () => (/* binding */ ContentFingerprint)
/* harmony export */ });
// src/content/detection/ContentFingerprint.ts
class ContentFingerprint {
    constructor(options = {}) {
        this.hammingThreshold = options.hammingThreshold || 15;
        this.shingleSize = options.shingleSize || 2;
        this.minTextLength = options.minTextLength || 10;
        this.fingerprints = new Set();
        this.deletedFingerprints = new Set();
    }
    storeFingerprints(elements) {
        for (const element of elements) {
            const text = this.extractText(element);
            if (text.length < this.minTextLength)
                continue;
            const fingerprint = this.generateSimhash(text);
            if (!this.findSimilarFingerprint(fingerprint)) {
                this.fingerprints.add(fingerprint);
            }
        }
    }
    checkFingerprintExists(element) {
        const text = this.extractText(element);
        if (text.length < this.minTextLength)
            return false;
        const fingerprint = this.generateSimhash(text);
        return !!this.findSimilarFingerprint(fingerprint);
    }
    checkForAutoDelete(element) {
        const text = this.extractText(element);
        if (text.length < this.minTextLength) {
            return { shouldDelete: false, reason: 'text_too_short' };
        }
        const fingerprint = this.generateSimhash(text);
        const deletedMatch = this.findSimilarDeletedFingerprint(fingerprint);
        if (deletedMatch) {
            return { shouldDelete: true, reason: 'similar_to_deleted' };
        }
        return { shouldDelete: false, reason: 'no_deleted_match' };
    }
    markFingerprintsAsDeleted(elements) {
        for (const element of elements) {
            const text = this.extractText(element);
            if (text.length < this.minTextLength)
                continue;
            const fingerprint = this.generateSimhash(text);
            if (!this.findSimilarDeletedFingerprint(fingerprint)) {
                this.deletedFingerprints.add(fingerprint);
            }
        }
    }
    clear() {
        this.fingerprints.clear();
        this.deletedFingerprints.clear();
    }
    findSimilarFingerprint(fingerprint) {
        for (const stored of this.fingerprints) {
            if (this.hammingDistance(fingerprint, stored) <= this.hammingThreshold) {
                return stored;
            }
        }
        return null;
    }
    findSimilarDeletedFingerprint(fingerprint) {
        for (const deleted of this.deletedFingerprints) {
            if (this.hammingDistance(fingerprint, deleted) <= this.hammingThreshold) {
                return deleted;
            }
        }
        return null;
    }
    hammingDistance(fp1, fp2) {
        const n1 = BigInt('0x' + fp1);
        const n2 = BigInt('0x' + fp2);
        let xor = n1 ^ n2;
        let count = 0;
        while (xor > 0n) {
            xor &= (xor - 1n);
            count++;
        }
        return count;
    }
    generateSimhash(text) {
        const normalizedText = this.normalizeText(text);
        const shingles = this.createShingles(normalizedText, this.shingleSize);
        const bitCounts = new Array(64).fill(0);
        for (const shingle of shingles) {
            const hash = this.hash64(shingle);
            for (let i = 0; i < 64; i++) {
                bitCounts[i] += (hash >> BigInt(i)) & 1n ? 1 : -1;
            }
        }
        let fingerprint = 0n;
        for (let i = 0; i < 64; i++) {
            if (bitCounts[i] > 0)
                fingerprint |= (1n << BigInt(i));
        }
        return fingerprint.toString(16).padStart(16, '0');
    }
    hash64(str) {
        const h1 = this.hash32(str, 0x9747b28c);
        const h2 = this.hash32(str, 0x7ed558cc);
        return (BigInt(h1) << 32n) | BigInt(h2);
    }
    hash32(str, seed = 0) {
        let h = seed;
        for (let i = 0; i < str.length; i++) {
            h = ((h << 5) - h) + str.charCodeAt(i);
            h |= 0;
        }
        return h;
    }
    normalizeText(text) {
        return text.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
    }
    createShingles(text, size) {
        const words = text.split(' ').filter(Boolean);
        if (words.length < size)
            return words.length > 0 ? [text] : [];
        const shingles = [];
        for (let i = 0; i <= words.length - size; i++) {
            shingles.push(words.slice(i, i + size).join(' '));
        }
        return shingles;
    }
    extractText(element) {
        return (element.innerText || element.textContent || '').trim();
    }
}


/***/ }),

/***/ "./src/content/detection/DOMObserver.ts":
/*!**********************************************!*\
  !*** ./src/content/detection/DOMObserver.ts ***!
  \**********************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   DOMObserver: () => (/* binding */ DOMObserver)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");
// src/content/detection/DOMObserver.ts

class DOMObserver {
    constructor(eventBus, throttleDelay = 50) {
        this.eventBus = eventBus;
        this.throttleDelay = throttleDelay;
        this.observer = null;
        this.isObserving = false;
        this.mutationsBuffer = [];
        this.throttleTimeoutId = null;
        this.handleMutations = this.handleMutations.bind(this);
        this.processMutations = this.processMutations.bind(this);
    }
    start() {
        if (this.isObserving || typeof document === 'undefined' || !document.body)
            return;
        this.observer = new MutationObserver(this.handleMutations);
        this.observer.observe(document.body, { childList: true, subtree: true });
        this.isObserving = true;
    }
    stop() {
        if (this.observer)
            this.observer.disconnect();
        if (this.throttleTimeoutId)
            clearTimeout(this.throttleTimeoutId);
        this.observer = null;
        this.throttleTimeoutId = null;
        this.mutationsBuffer = [];
        this.isObserving = false;
    }
    handleMutations(mutations) {
        this.mutationsBuffer.push(...mutations);
        if (!this.throttleTimeoutId) {
            this.throttleTimeoutId = window.setTimeout(this.processMutations, this.throttleDelay);
        }
    }
    processMutations() {
        if (!this.isObserving || this.mutationsBuffer.length === 0) {
            this.throttleTimeoutId = null;
            return;
        }
        const payload = {
            mutations: this.cloneMutationData(this.mutationsBuffer),
            timestamp: Date.now(),
        };
        this.mutationsBuffer = [];
        this.eventBus.emit(_shared_constants__WEBPACK_IMPORTED_MODULE_0__.CONTENT_EVENTS.DOM_MUTATED, payload);
        this.throttleTimeoutId = null;
    }
    cloneMutationData(mutations) {
        return mutations.map(m => ({
            type: m.type,
            target: m.target,
            addedNodes: Array.from(m.addedNodes),
            removedNodes: Array.from(m.removedNodes),
        }));
    }
}


/***/ }),

/***/ "./src/content/detection/GridDetector.ts":
/*!***********************************************!*\
  !*** ./src/content/detection/GridDetector.ts ***!
  \***********************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   GridDetector: () => (/* binding */ GridDetector)
/* harmony export */ });
/* harmony import */ var _shared_constants__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ../../shared/constants */ "./src/shared/constants.ts");
// src/content/detection/GridDetector.ts

class GridDetector {
    constructor() {
        this.tagsToIgnore = [];
        this.signatureCache = new Map();
        this.ancestorCache = new Map();
    }
    /**
     * Sets the site-specific CSS selectors to ignore during detection.
     * @param tags - An array of CSS selectors.
     */
    setTagsToIgnore(tags) {
        this.tagsToIgnore = tags || [];
    }
    /**
     * Scans the entire document body to find all parent elements that contain grid-like content.
     * @returns An array of the container HTMLElements.
     */
    findAllGridContainers() {
        this.signatureCache.clear();
        this.ancestorCache.clear();
        const foundGrids = new Set();
        const allElements = Array.from(document.querySelectorAll("body *"));
        const allSelectorsToIgnore = [
            ..._shared_constants__WEBPACK_IMPORTED_MODULE_0__.HARDCODED_TAGS_TO_IGNORE,
            ...this.tagsToIgnore
        ];
        for (const element of allElements) {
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
            const gridContainer = this.findGridContainer(element);
            if (gridContainer &&
                !foundGrids.has(gridContainer) &&
                this.isGridValid(gridContainer) &&
                !this.matchesAnySelector(gridContainer, allSelectorsToIgnore)) {
                foundGrids.add(gridContainer);
            }
        }
        return Array.from(foundGrids);
    }
    findGridContainer(startElement) {
        const cardElement = this.findCardAncestor(startElement);
        // A grid container is the direct parent of a repeating "card" element.
        return cardElement ? cardElement.parentElement : null;
    }
    /**
     * Traverses up the DOM tree to find the most likely "card" ancestor of a given element.
     * A "card" is a self-contained, repeating unit of content (like a Tweet or a video thumbnail block).
     */
    findCardAncestor(anchorElement) {
        if (this.ancestorCache.has(anchorElement)) {
            return this.ancestorCache.get(anchorElement) || null;
        }
        let currentNode = anchorElement;
        let bestCandidate = null;
        let highestScore = 0;
        const MAX_DEPTH = 15;
        const MIN_SIMILAR_ITEMS = 3;
        const viewportWidth = document.documentElement.clientWidth;
        for (let i = 0; i < MAX_DEPTH && currentNode && currentNode.parentElement; i++) {
            currentNode = currentNode.parentElement;
            if (currentNode.tagName === "BODY" || currentNode.tagName === "HTML")
                break;
            // Optimization: ignore full-width containers.
            if (currentNode.getBoundingClientRect().width / viewportWidth > 0.9)
                continue;
            const parent = currentNode.parentElement;
            if (!parent)
                continue;
            // --- Scoring Logic ---
            const siblings = Array.from(parent.children);
            const ourSignature = this.generateDeepSignature(currentNode);
            const matchCount = siblings.filter(s => this.generateDeepSignature(s) === ourSignature).length;
            if (matchCount < MIN_SIMILAR_ITEMS)
                continue;
            const CLUSTER_SCORE_CAP = 10;
            const clusterStrengthScore = Math.min(matchCount, CLUSTER_SCORE_CAP) / CLUSTER_SCORE_CAP;
            const children = Array.from(currentNode.children);
            let containmentScore = 0.5; // Default score
            if (children.length > 0) {
                const simpleChildrenCount = children.filter(c => _shared_constants__WEBPACK_IMPORTED_MODULE_0__.SIMPLE_CONTENT_TAGS.has(c.tagName)).length;
                const simplicityRatio = simpleChildrenCount / children.length;
                containmentScore = 1 - simplicityRatio;
            }
            const finalScore = (clusterStrengthScore * 0.7) + (containmentScore * 0.3); // Weight cluster score more heavily
            if (finalScore > highestScore) {
                highestScore = finalScore;
                bestCandidate = currentNode;
            }
        }
        this.ancestorCache.set(anchorElement, bestCandidate);
        return bestCandidate;
    }
    /**
     * Generates a structural "fingerprint" of an element and its children up to a certain depth.
     * This is used to quickly check if two elements are structurally similar.
     */
    generateDeepSignature(el) {
        if (this.signatureCache.has(el)) {
            return this.signatureCache.get(el);
        }
        const signatureParts = [el.tagName];
        const MAX_DEPTH = 3;
        const traverse = (node, depth, counts) => {
            if (depth > MAX_DEPTH)
                return;
            for (const child of node.children) {
                const key = `d${depth}_${child.tagName}`;
                counts[key] = (counts[key] || 0) + 1;
                traverse(child, depth + 1, counts);
            }
        };
        const counts = {};
        traverse(el, 1, counts);
        const sortedKeys = Object.keys(counts).sort();
        const structure = sortedKeys.map(key => `${key}:${counts[key]}`).join(",");
        signatureParts.push(structure);
        const result = signatureParts.join("|");
        this.signatureCache.set(el, result);
        return result;
    }
    isGridValid(gridElement) {
        if (gridElement.children.length < 2)
            return false;
        const childrenWithText = Array.from(gridElement.children).filter((child) => child.innerText && child.innerText.trim().length > 10);
        const MIN_VALID_CHILDREN = 2;
        return childrenWithText.length >= MIN_VALID_CHILDREN;
    }
    getValidGridChildren(gridElement) {
        if (!gridElement || !document.contains(gridElement)) {
            return [];
        }
        const children = Array.from(gridElement.children);
        const validChildren = [];
        const allSelectorsToIgnore = [
            ..._shared_constants__WEBPACK_IMPORTED_MODULE_0__.HARDCODED_TAGS_TO_IGNORE,
            ...this.tagsToIgnore,
        ];
        for (const child of children) {
            // Filter out children that match ignore selectors or are non-HTMLElements.
            if (!(child instanceof HTMLElement) || this.matchesAnySelector(child, allSelectorsToIgnore)) {
                continue;
            }
            validChildren.push(child);
        }
        return validChildren;
    }
    /**
     * Checks if an element matches any of the provided tag names or CSS selectors.
     */
    matchesAnySelector(element, selectors) {
        for (const selector of selectors) {
            try {
                if (selector instanceof Set) {
                    if (selector.has(element.tagName))
                        return true;
                }
                else if (typeof selector === 'string') {
                    if (element.matches(selector))
                        return true;
                }
            }
            catch (e) {
                // Ignore invalid selectors
            }
        }
        return false;
    }
}


/***/ }),

/***/ "./src/content/detection/GridManager.ts":
/*!**********************************************!*\
  !*** ./src/content/detection/GridManager.ts ***!
  \**********************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   GridManager: () => (/* binding */ GridManager)
/* harmony export */ });
/* harmony import */ var _GridDetector__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./GridDetector */ "./src/content/detection/GridDetector.ts");
// src/content/detection/GridManager.ts

class GridManager {
    constructor() {
        this.grids = [];
        this.gridIndex = 0;
        this.gridDetector = new _GridDetector__WEBPACK_IMPORTED_MODULE_0__.GridDetector();
    }
    setTagsToIgnore(tags) {
        this.gridDetector.setTagsToIgnore(tags);
    }
    findAllGridContainers() {
        const gridElements = this.gridDetector.findAllGridContainers();
        const newGrids = [];
        for (const gridElement of gridElements) {
            let existingGrid = this.grids.find(g => g.element === gridElement);
            if (existingGrid) {
                this.updateGridChildren(existingGrid);
            }
            else {
                const newGrid = this.addGrid(gridElement);
                if (newGrid)
                    newGrids.push(newGrid);
            }
        }
        return newGrids;
    }
    addGrid(gridElement) {
        const gridId = `g${++this.gridIndex}`;
        const gridObject = { id: gridId, element: gridElement, children: [] };
        this.updateGridChildren(gridObject);
        this.grids.push(gridObject);
        return gridObject;
    }
    updateGridChildren(grid) {
        const validChildren = this.gridDetector.getValidGridChildren(grid.element);
        let maxIndex = grid.children.reduce((max, child) => {
            const match = child.id.match(/c(\d+)$/);
            return match ? Math.max(max, parseInt(match[1], 10)) : max;
        }, -1);
        let nextIndex = maxIndex + 1;
        for (const childElement of validChildren) {
            if (!grid.children.some(c => c.element === childElement)) {
                const childId = `${grid.id}c${nextIndex++}`;
                const childObject = {
                    id: childId,
                    element: childElement,
                    text: childElement.innerText || '', // Caches text like the original
                };
                grid.children.push(childObject);
            }
        }
    }
    getAllGrids() {
        return this.grids;
    }
    getGridById(id) {
        return this.grids.find(g => g.id === id);
    }
    getElementsToBlur() {
        const elements = [];
        for (const grid of this.grids) {
            for (const child of grid.children) {
                // Use a type assertion here because isHidden is a runtime property we add.
                if (!child.isHidden && child.element && document.body.contains(child.element)) {
                    elements.push(child);
                }
            }
        }
        return elements;
    }
    getElementsToHide(gridInstructions) {
        const elements = [];
        for (const instruction of gridInstructions) {
            for (const [gridId, childIds] of Object.entries(instruction)) {
                const grid = this.getGridById(gridId);
                if (!grid)
                    continue;
                for (const childId of childIds) {
                    const child = grid.children.find(c => c.id === childId);
                    if (child && child.element) {
                        elements.push({ id: child.id, element: child.element });
                        child.isHidden = true; // Add runtime property
                    }
                }
            }
        }
        return elements;
    }
    packageGridsForAnalysis(gridsToPackage) {
        const gridDataItems = gridsToPackage.map(grid => ({
            id: grid.id,
            children: grid.children.map(child => ({
                id: child.id,
                text: child.text,
            })),
        }));
        return { grids: gridDataItems };
    }
    reset() {
        this.grids = [];
        this.gridIndex = 0;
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
// src/content/messaging/MessageHandler.ts

/**
 * Handles all message communication for the content script,
 * both sending messages to the background and receiving commands from it.
 */
class MessageHandler {
    constructor() {
        this.setupMessageListener();
    }
    async sendGridForAnalysis(gridStructure) {
        try {
            return await chrome.runtime.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
                gridStructure,
            });
        }
        catch (error) {
            console.warn("Could not send grid for analysis. Background may not be ready.", error);
            return null;
        }
    }
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.HIDE_GRID_CHILDREN:
                    if (this.onHideGridChildren && Array.isArray(message.elementIds)) {
                        this.onHideGridChildren(message.elementIds);
                    }
                    break;
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.ENABLE:
                    if (this.onToggleExtension)
                        this.onToggleExtension({ enabled: true });
                    break;
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.DISABLE:
                    if (this.onToggleExtension)
                        this.onToggleExtension({ enabled: false });
                    break;
                case 'URL_CHANGED': // Matches the type from TabManager
                    if (this.onUrlChanged && typeof message.url === 'string') {
                        this.onUrlChanged(message.url);
                    }
                    break;
            }
            return true; // Keep channel open for potential async responses
        });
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
// src/content/ui/ElementEffects.ts
const CSS_CLASSES = {
    BLURRED: 'topaz-element-blurred',
    COLLAPSED: 'topaz-collapsed-element'
};
const DATA_ATTRIBUTES = {
    BLUR_ID: "data-topaz-blur-id",
    STATE: "data-topaz-state"
};
const ELEMENT_STATES = {
    HIDDEN: "hidden",
    FLAGGED: "flagged"
};
class ElementEffects {
    constructor() {
        this.elementStates = new WeakMap();
    }
    blurElements(elements) {
        let successCount = 0;
        for (const { id, element } of elements) {
            if (!element || !document.body.contains(element) || element.classList.contains(CSS_CLASSES.BLURRED)) {
                continue;
            }
            element.classList.add(CSS_CLASSES.BLURRED);
            element.setAttribute(DATA_ATTRIBUTES.BLUR_ID, id);
            const state = this.getElementState(element);
            state.blurred = true;
            state.blurId = id;
            this.setElementState(element, state);
            successCount++;
        }
        return successCount;
    }
    clearAllBlurs() {
        const blurredElements = document.querySelectorAll(`.${CSS_CLASSES.BLURRED}`);
        blurredElements.forEach(element => {
            element.classList.remove(CSS_CLASSES.BLURRED);
            element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);
            // Also update WeakMap state
            const state = this.getElementState(element);
            delete state.blurred;
            delete state.blurId;
            this.setElementState(element, state);
        });
    }
    hideElements(elements, method) {
        let successCount = 0;
        for (const { id, element } of elements) {
            if (!element || !document.body.contains(element))
                continue;
            // Unblur first
            element.classList.remove(CSS_CLASSES.BLURRED);
            element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);
            const state = this.getElementState(element);
            state.hidden = true;
            state.hidingMethod = method;
            state.elementId = id;
            element.setAttribute(DATA_ATTRIBUTES.STATE, ELEMENT_STATES.HIDDEN);
            switch (method) {
                case 'height':
                    element.classList.add(CSS_CLASSES.COLLAPSED);
                    break;
                case 'display':
                    element.style.display = 'none';
                    break;
                case 'highlighting':
                    element.style.outline = "3px solid red";
                    state.flagged = true; // Highlighting was for flagging
                    element.setAttribute(DATA_ATTRIBUTES.STATE, ELEMENT_STATES.FLAGGED);
                    break;
            }
            this.setElementState(element, state);
            successCount++;
        }
        return successCount;
    }
    restoreAllElements() {
        const affectedElements = document.querySelectorAll(`[${DATA_ATTRIBUTES.STATE}]`);
        affectedElements.forEach(el => {
            const element = el;
            const state = this.getElementState(element);
            if (state.hidingMethod === 'height')
                element.classList.remove(CSS_CLASSES.COLLAPSED);
            if (state.hidingMethod === 'display')
                element.style.display = '';
            if (state.hidingMethod === 'highlighting')
                element.style.outline = '';
            element.removeAttribute(DATA_ATTRIBUTES.STATE);
            this.elementStates.delete(element);
        });
        this.clearAllBlurs();
    }
    getElementState(element) {
        // Ensure a new object is created if one doesn't exist
        if (!this.elementStates.has(element)) {
            this.elementStates.set(element, {});
        }
        return this.elementStates.get(element);
    }
    setElementState(element, state) {
        this.elementStates.set(element, state);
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
/*!******************************!*\
  !*** ./src/content/index.ts ***!
  \******************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var _core_ExtensionController__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./core/ExtensionController */ "./src/content/core/ExtensionController.ts");
// src/content/index.ts

const controller = new _core_ExtensionController__WEBPACK_IMPORTED_MODULE_0__.ExtensionController();
// Use the DOMContentLoaded event to kick off the full initialization,
// which now includes loading the configuration.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => controller.initialize());
}
else {
    controller.initialize();
}

})();

/******/ })()
;
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsK0RBQStELHNCQUFzQjtBQUNyRjtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsU0FBUztBQUNUO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSw4Q0FBOEM7QUFDOUM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FDdEdBO0FBQ087QUFDUDtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNPO0FBQ1A7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDTztBQUNQO0FBQ0E7QUFDQTs7Ozs7OztVQ3hDQTtVQUNBOztVQUVBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBO1VBQ0E7VUFDQTtVQUNBOztVQUVBO1VBQ0E7O1VBRUE7VUFDQTtVQUNBOzs7OztXQ3RCQTtXQUNBO1dBQ0E7V0FDQTtXQUNBLHlDQUF5Qyx3Q0FBd0M7V0FDakY7V0FDQTtXQUNBLEU7Ozs7O1dDUEEsd0Y7Ozs7O1dDQUE7V0FDQTtXQUNBO1dBQ0EsdURBQXVELGlCQUFpQjtXQUN4RTtXQUNBLGdEQUFnRCxhQUFhO1dBQzdELEU7Ozs7Ozs7Ozs7OztBQ05BO0FBQ2lFO0FBQ2pFLHVCQUF1QiwwRUFBbUI7QUFDMUM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQSIsInNvdXJjZXMiOlsid2VicGFjazovLy8uL3NyYy9jb250ZW50L2NvcmUvQ29uZmlnTWFuYWdlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9jb3JlL0V2ZW50QnVzLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2NvcmUvRXh0ZW5zaW9uQ29udHJvbGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9kZXRlY3Rpb24vQ29udGVudEZpbmdlcnByaW50LnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2RldGVjdGlvbi9ET01PYnNlcnZlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9kZXRlY3Rpb24vR3JpZERldGVjdG9yLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2RldGVjdGlvbi9HcmlkTWFuYWdlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9tZXNzYWdpbmcvTWVzc2FnZUhhbmRsZXIudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvdWkvRWxlbWVudEVmZmVjdHMudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svYm9vdHN0cmFwIiwid2VicGFjazovLy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gc3JjL2NvbnRlbnQvY29yZS9Db25maWdNYW5hZ2VyLnRzXG4vKipcbiAqIE1hbmFnZXMgbG9hZGluZyBhbmQgYXBwbHlpbmcgc2l0ZS1zcGVjaWZpYyBjb25maWd1cmF0aW9ucyBmcm9tIGEgSlNPTiBmaWxlLlxuICogSXQgZGV0ZXJtaW5lcyB3aGljaCBzZXQgb2YgcnVsZXMgdG8gYXBwbHkgYmFzZWQgb24gdGhlIGN1cnJlbnQgcGFnZSBVUkwuXG4gKi9cbmV4cG9ydCBjbGFzcyBDb25maWdNYW5hZ2VyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5jb25maWdEYXRhID0gbnVsbDtcbiAgICAgICAgdGhpcy5hY3RpdmVDb25maWcgPSBudWxsO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBBc3luY2hyb25vdXNseSBsb2FkcyB0aGUgY29uZmlndXJhdGlvbiBkYXRhIGZyb20gdGhlIGJ1bmRsZWQgY29uZmlnLmpzb24gZmlsZS5cbiAgICAgKiBUaGlzIHNob3VsZCBiZSBjYWxsZWQgb25jZSBkdXJpbmcgaW5pdGlhbGl6YXRpb24uXG4gICAgICovXG4gICAgYXN5bmMgbG9hZENvbmZpZygpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGNvbmZpZ1VybCA9IGNocm9tZS5ydW50aW1lLmdldFVSTCgnY29udGVudC9jb25maWcuanNvbicpO1xuICAgICAgICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaChjb25maWdVcmwpO1xuICAgICAgICAgICAgaWYgKCFyZXNwb25zZS5vaykge1xuICAgICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgRmFpbGVkIHRvIGZldGNoIGNvbmZpZy5qc29uOiAke3Jlc3BvbnNlLnN0YXR1c1RleHR9YCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLmNvbmZpZ0RhdGEgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKFwiQ29uZmlnTWFuYWdlcjogRmFpbGVkIHRvIGxvYWQgY29uZmlndXJhdGlvbi5cIiwgZXJyb3IpO1xuICAgICAgICAgICAgdGhpcy5jb25maWdEYXRhID0ge307IC8vIFByZXZlbnQgZnVydGhlciBlcnJvcnNcbiAgICAgICAgfVxuICAgIH1cbiAgICAvKipcbiAgICAgKiBTZXRzIHRoZSBhY3RpdmUgY29uZmlndXJhdGlvbiBiYXNlZCBvbiB0aGUgcHJvdmlkZWQgVVJMLlxuICAgICAqIEl0IGl0ZXJhdGVzIHRocm91Z2ggdGhlIGxvYWRlZCBjb25maWcgZGF0YSBhbmQgZmluZHMgdGhlIGZpcnN0IHBhdHRlcm4gdGhhdCBtYXRjaGVzLlxuICAgICAqIEBwYXJhbSB1cmwgVGhlIGN1cnJlbnQgcGFnZSBVUkwuXG4gICAgICovXG4gICAgc2V0QWN0aXZlQ29uZmlnKHVybCkge1xuICAgICAgICBpZiAoIXRoaXMuY29uZmlnRGF0YSkge1xuICAgICAgICAgICAgY29uc29sZS53YXJuKFwiQ29uZmlnTWFuYWdlcjogQ29uZmlndXJhdGlvbiBub3QgbG9hZGVkLCBjYW5ub3Qgc2V0IGFjdGl2ZSBjb25maWcuXCIpO1xuICAgICAgICAgICAgdGhpcy5hY3RpdmVDb25maWcgPSBudWxsO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIC8vIEZpbmQgdGhlIGZpcnN0IGNvbmZpZ3VyYXRpb24gd2hvc2UgcmVnZXggcGF0dGVybiBtYXRjaGVzIHRoZSBjdXJyZW50IFVSTC5cbiAgICAgICAgZm9yIChjb25zdCBrZXkgaW4gdGhpcy5jb25maWdEYXRhKSB7XG4gICAgICAgICAgICBjb25zdCBjb25maWcgPSB0aGlzLmNvbmZpZ0RhdGFba2V5XTtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgcGF0dGVybiA9IG5ldyBSZWdFeHAoY29uZmlnLnVybFBhdHRlcm4pO1xuICAgICAgICAgICAgICAgIGlmIChwYXR0ZXJuLnRlc3QodXJsKSkge1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmFjdGl2ZUNvbmZpZyA9IGNvbmZpZztcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5sb2coYENvbmZpZ01hbmFnZXI6IEFjdGl2ZSBjb25maWcgc2V0IHRvIFwiJHtrZXl9XCIgZm9yIFVSTDogJHt1cmx9YCk7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybjsgLy8gU3RvcCBhZnRlciBmaW5kaW5nIHRoZSBmaXJzdCBtYXRjaFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhdGNoIChlKSB7XG4gICAgICAgICAgICAgICAgY29uc29sZS5lcnJvcihgQ29uZmlnTWFuYWdlcjogSW52YWxpZCByZWdleCBwYXR0ZXJuIGZvciBjb25maWcgXCIke2tleX1cImAsIGUpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIC8vIElmIG5vIHNwZWNpZmljIGNvbmZpZ3VyYXRpb24gbWF0Y2hlZCwgcmVzZXQgdG8gbnVsbC5cbiAgICAgICAgdGhpcy5hY3RpdmVDb25maWcgPSBudWxsO1xuICAgICAgICBjb25zb2xlLmxvZyhgQ29uZmlnTWFuYWdlcjogTm8gc3BlY2lmaWMgY29uZmlnIGZvdW5kIGZvciBVUkw6ICR7dXJsfWApO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXRzIHRoZSBsaXN0IG9mIENTUyBzZWxlY3RvcnMgdG8gaWdub3JlIGZvciB0aGUgY3VycmVudGx5IGFjdGl2ZSBjb25maWd1cmF0aW9uLlxuICAgICAqIEByZXR1cm5zIEFuIGFycmF5IG9mIHN0cmluZ3MsIG9yIGFuIGVtcHR5IGFycmF5IGlmIG5vIGNvbmZpZyBpcyBhY3RpdmUuXG4gICAgICovXG4gICAgZ2V0VGFnc1RvSWdub3JlKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5hY3RpdmVDb25maWcgPyB0aGlzLmFjdGl2ZUNvbmZpZy50YWdzVG9JZ25vcmUgOiBbXTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2V0cyB0aGUgaGlkaW5nIG1ldGhvZCAoJ2Rpc3BsYXknLCAnaGVpZ2h0Jywgb3IgJ2hpZ2hsaWdodGluZycpIGZvciB0aGUgYWN0aXZlIGNvbmZpZy5cbiAgICAgKiBAcmV0dXJucyBUaGUgaGlkaW5nIG1ldGhvZCwgb3IgJ2Rpc3BsYXknIGFzIGEgZmFsbGJhY2suXG4gICAgICovXG4gICAgZ2V0SGlkaW5nTWV0aG9kKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5hY3RpdmVDb25maWcgPyB0aGlzLmFjdGl2ZUNvbmZpZy5oaWRpbmdNZXRob2QgOiAnZGlzcGxheSc7XG4gICAgfVxufVxuIiwiLy8gc3JjL2NvbnRlbnQvY29yZS9FdmVudEJ1cy50c1xuLyoqXG4gKiBBIHNpbXBsZSwgZGVjb3VwbGVkIGNvbW11bmljYXRpb24gbWVjaGFuaXNtIGZvciBtb2R1bGVzIFdJVEhJTiB0aGUgY29udGVudCBzY3JpcHQuXG4gKiBUaGlzIGlzIGEgc2VwYXJhdGUgaW5zdGFuY2UgZnJvbSB0aGUgRXZlbnRCdXMgaW4gdGhlIGJhY2tncm91bmQgc2NyaXB0LlxuICovXG5leHBvcnQgY2xhc3MgRXZlbnRCdXMge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmV2ZW50cyA9IG5ldyBNYXAoKTtcbiAgICB9XG4gICAgb24oZXZlbnROYW1lLCBjYWxsYmFjaykge1xuICAgICAgICBpZiAoIXRoaXMuZXZlbnRzLmhhcyhldmVudE5hbWUpKSB7XG4gICAgICAgICAgICB0aGlzLmV2ZW50cy5zZXQoZXZlbnROYW1lLCBuZXcgU2V0KCkpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudE5hbWUpO1xuICAgICAgICBjYWxsYmFja3MuYWRkKGNhbGxiYWNrKTtcbiAgICAgICAgLy8gUmV0dXJuIGFuIHVuc3Vic2NyaWJlIGZ1bmN0aW9uXG4gICAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgICAgICBjYWxsYmFja3MuZGVsZXRlKGNhbGxiYWNrKTtcbiAgICAgICAgICAgIGlmIChjYWxsYmFja3Muc2l6ZSA9PT0gMCkge1xuICAgICAgICAgICAgICAgIHRoaXMuZXZlbnRzLmRlbGV0ZShldmVudE5hbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9O1xuICAgIH1cbiAgICBlbWl0KGV2ZW50TmFtZSwgZGF0YSkge1xuICAgICAgICBjb25zdCBjYWxsYmFja3MgPSB0aGlzLmV2ZW50cy5nZXQoZXZlbnROYW1lKTtcbiAgICAgICAgaWYgKGNhbGxiYWNrcykge1xuICAgICAgICAgICAgY2FsbGJhY2tzLmZvckVhY2goKGNhbGxiYWNrKSA9PiB7XG4gICAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICAgICAgY2FsbGJhY2soZGF0YSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGNhdGNoIChlcnJvcikge1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBFdmVudEJ1czogRXJyb3IgaW4gY2FsbGJhY2sgZm9yIGV2ZW50IFwiJHtldmVudE5hbWV9XCJgLCBlcnJvcik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICB9XG59XG4iLCIvLyBzcmMvY29udGVudC9jb3JlL0V4dGVuc2lvbkNvbnRyb2xsZXIudHNcbmltcG9ydCB7IEV2ZW50QnVzIH0gZnJvbSAnLi9FdmVudEJ1cyc7XG5pbXBvcnQgeyBDb25maWdNYW5hZ2VyIH0gZnJvbSAnLi9Db25maWdNYW5hZ2VyJztcbmltcG9ydCB7IEdyaWREZXRlY3RvciB9IGZyb20gJy4uL2RldGVjdGlvbi9HcmlkRGV0ZWN0b3InO1xuaW1wb3J0IHsgR3JpZE1hbmFnZXIgfSBmcm9tICcuLi9kZXRlY3Rpb24vR3JpZE1hbmFnZXInO1xuaW1wb3J0IHsgQ29udGVudEZpbmdlcnByaW50IH0gZnJvbSAnLi4vZGV0ZWN0aW9uL0NvbnRlbnRGaW5nZXJwcmludCc7XG5pbXBvcnQgeyBET01PYnNlcnZlciB9IGZyb20gJy4uL2RldGVjdGlvbi9ET01PYnNlcnZlcic7XG5pbXBvcnQgeyBNZXNzYWdlSGFuZGxlciB9IGZyb20gJy4uL21lc3NhZ2luZy9NZXNzYWdlSGFuZGxlcic7XG5pbXBvcnQgeyBFbGVtZW50RWZmZWN0cyB9IGZyb20gJy4uL3VpL0VsZW1lbnRFZmZlY3RzJztcbmltcG9ydCB7IENPTlRFTlRfRVZFTlRTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5leHBvcnQgY2xhc3MgRXh0ZW5zaW9uQ29udHJvbGxlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuaXNFbmFibGVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuYW5hbHlzaXNUaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IG5ldyBFdmVudEJ1cygpO1xuICAgICAgICB0aGlzLmNvbmZpZ01hbmFnZXIgPSBuZXcgQ29uZmlnTWFuYWdlcigpO1xuICAgICAgICB0aGlzLmdyaWREZXRlY3RvciA9IG5ldyBHcmlkRGV0ZWN0b3IoKTtcbiAgICAgICAgdGhpcy5ncmlkTWFuYWdlciA9IG5ldyBHcmlkTWFuYWdlcigpO1xuICAgICAgICB0aGlzLmRvbU9ic2VydmVyID0gbmV3IERPTU9ic2VydmVyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyID0gbmV3IE1lc3NhZ2VIYW5kbGVyKCk7XG4gICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMgPSBuZXcgRWxlbWVudEVmZmVjdHMoKTtcbiAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQgPSBuZXcgQ29udGVudEZpbmdlcnByaW50KCk7XG4gICAgICAgIHRoaXMuZWxlbWVudHNBbmFseXplZEluQ3VycmVudEN5Y2xlID0gbmV3IE1hcCgpO1xuICAgICAgICB0aGlzLnNldHVwRXZlbnRMaXN0ZW5lcnMoKTtcbiAgICAgICAgdGhpcy5zZXR1cE1lc3NhZ2VIYW5kbGVycygpO1xuICAgIH1cbiAgICBhc3luYyBpbml0aWFsaXplKCkge1xuICAgICAgICBhd2FpdCB0aGlzLmNvbmZpZ01hbmFnZXIubG9hZENvbmZpZygpO1xuICAgICAgICB0aGlzLmNvbmZpZ01hbmFnZXIuc2V0QWN0aXZlQ29uZmlnKHdpbmRvdy5sb2NhdGlvbi5ocmVmKTtcbiAgICAgICAgdGhpcy5lbmFibGUoKTtcbiAgICB9XG4gICAgZW5hYmxlKCkge1xuICAgICAgICBpZiAodGhpcy5pc0VuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRoaXMuaXNFbmFibGVkID0gdHJ1ZTtcbiAgICAgICAgY29uc29sZS5sb2coXCJDb250ZW50IHNjcmlwdCBlbmFibGVkLCBET00gaXMgcmVhZHkuXCIpO1xuICAgICAgICBjb25zdCB0YWdzVG9JZ25vcmUgPSB0aGlzLmNvbmZpZ01hbmFnZXIuZ2V0VGFnc1RvSWdub3JlKCk7XG4gICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIuc2V0VGFnc1RvSWdub3JlKHRhZ3NUb0lnbm9yZSk7XG4gICAgICAgIC8vIFRIRSBSRUZBQ1RPUjogVGhlIGBlbmFibGVgIG1ldGhvZCBub3cgaGFzIGEgY2xlYXIsIHNlcXVlbnRpYWwgZmxvdy5cbiAgICAgICAgLy8gMS4gUnVuIHRoZSBhbmFseXNpcyBvbiB0aGUgY29udGVudCB0aGF0IGV4aXN0cyByaWdodCBub3cuXG4gICAgICAgIHRoaXMucnVuQW5hbHlzaXNQaXBlbGluZSgpO1xuICAgICAgICAvLyAyLiBPTkxZIFRIRU4sIHN0YXJ0IHRoZSBvYnNlcnZlciB0byBsaXN0ZW4gZm9yIGZ1dHVyZSBjaGFuZ2VzLlxuICAgICAgICB0aGlzLmRvbU9ic2VydmVyLnN0YXJ0KCk7XG4gICAgfVxuICAgIGRpc2FibGUoKSB7XG4gICAgICAgIGlmICghdGhpcy5pc0VuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRoaXMuaXNFbmFibGVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIuc3RvcCgpO1xuICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLnJlc3RvcmVBbGxFbGVtZW50cygpO1xuICAgICAgICB0aGlzLmdyaWRNYW5hZ2VyLnJlc2V0KCk7XG4gICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50LmNsZWFyKCk7XG4gICAgfVxuICAgIHNldHVwTWVzc2FnZUhhbmRsZXJzKCkge1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLm9uVG9nZ2xlRXh0ZW5zaW9uID0gKGRhdGEpID0+IGRhdGEuZW5hYmxlZCA/IHRoaXMuZW5hYmxlKCkgOiB0aGlzLmRpc2FibGUoKTtcbiAgICAgICAgdGhpcy5tZXNzYWdlSGFuZGxlci5vbkhpZGVHcmlkQ2hpbGRyZW4gPSAoZWxlbWVudElkc1RvSGlkZSkgPT4gdGhpcy5oYW5kbGVIaWRlR3JpZENoaWxkcmVuKGVsZW1lbnRJZHNUb0hpZGUpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLm9uVXJsQ2hhbmdlZCA9ICh1cmwpID0+IHRoaXMuaGFuZGxlVXJsQ2hhbmdlZCh1cmwpO1xuICAgIH1cbiAgICBzZXR1cEV2ZW50TGlzdGVuZXJzKCkge1xuICAgICAgICAvLyBUSEUgUkVGQUNUT1I6IFRoZSBldmVudCBsaXN0ZW5lcidzIGpvYiBpcyBub3cgaW5jcmVkaWJseSBzaW1wbGU6XG4gICAgICAgIC8vIFdoZW4gdGhlIERPTSBtdXRhdGVzLCBqdXN0IHJ1biB0aGUgYW5hbHlzaXMgcGlwZWxpbmUgYWdhaW4uXG4gICAgICAgIHRoaXMuZXZlbnRCdXMub24oQ09OVEVOVF9FVkVOVFMuRE9NX01VVEFURUQsIChwYXlsb2FkKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnJ1bkFuYWx5c2lzUGlwZWxpbmUoKTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZVVybENoYW5nZWQodXJsKSB7XG4gICAgICAgIGlmICh0aGlzLmFuYWx5c2lzVGltZW91dClcbiAgICAgICAgICAgIGNsZWFyVGltZW91dCh0aGlzLmFuYWx5c2lzVGltZW91dCk7XG4gICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIucmVzZXQoKTtcbiAgICAgICAgdGhpcy5jb25maWdNYW5hZ2VyLnNldEFjdGl2ZUNvbmZpZyh1cmwpO1xuICAgICAgICBjb25zdCB0YWdzVG9JZ25vcmUgPSB0aGlzLmNvbmZpZ01hbmFnZXIuZ2V0VGFnc1RvSWdub3JlKCk7XG4gICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIuc2V0VGFnc1RvSWdub3JlKHRhZ3NUb0lnbm9yZSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFRIRSBSRUZBQ1RPUjogVGhlIHVuaWZpZWQsIGFnbm9zdGljIHBpcGVsaW5lLiBJdCBoYXMgT05FIGpvYjogYW5hbHl6ZSB0aGVcbiAgICAgKiBjdXJyZW50IHN0YXRlIG9mIHRoZSBET00gYWdhaW5zdCBpdHMgbWVtb3J5IGFuZCBwcm9jZXNzIHdoYXQncyBuZXcuXG4gICAgICogSXQgbm8gbG9uZ2VyIGtub3dzIG9yIGNhcmVzIGlmIGl0J3MgdGhlIFwiaW5pdGlhbCBydW5cIi5cbiAgICAgKi9cbiAgICBydW5BbmFseXNpc1BpcGVsaW5lKCkge1xuICAgICAgICBpZiAoIXRoaXMuaXNFbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAvLyBUaGUgb2xkIGBoYW5kbGVET01NdXRhdGlvbmAgbG9naWMgaXMgbm93IHRoZSBvbmUgdHJ1ZSBwaXBlbGluZS5cbiAgICAgICAgY29uc3QgcHJldmlvdXNHcmlkcyA9IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0QWxsR3JpZHMoKS5tYXAoZ3JpZCA9PiAoe1xuICAgICAgICAgICAgaWQ6IGdyaWQuaWQsXG4gICAgICAgICAgICBjaGlsZHJlbkRhdGE6IG5ldyBNYXAoZ3JpZC5jaGlsZHJlbi5tYXAoY2hpbGQgPT4gW2NoaWxkLmlkLCBjaGlsZC50ZXh0XSkpLFxuICAgICAgICB9KSk7XG4gICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIuZmluZEFsbEdyaWRDb250YWluZXJzKCk7XG4gICAgICAgIGNvbnN0IGN1cnJlbnRHcmlkcyA9IHRoaXMuZ3JpZE1hbmFnZXIuZ2V0QWxsR3JpZHMoKTtcbiAgICAgICAgY29uc3QgY2hpbGRyZW5Ub0FuYWx5emUgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIGN1cnJlbnRHcmlkcykge1xuICAgICAgICAgICAgLy8gRmluZCB3aGF0J3MgbmV3IG9yIGNoYW5nZWQgY29tcGFyZWQgdG8gdGhlIHByZXZpb3VzIHN0YXRlLlxuICAgICAgICAgICAgY29uc3QgcHJldmlvdXNHcmlkID0gcHJldmlvdXNHcmlkcy5maW5kKHAgPT4gcC5pZCA9PT0gZ3JpZC5pZCk7XG4gICAgICAgICAgICBjb25zdCBjYW5kaWRhdGVzID0gIXByZXZpb3VzR3JpZFxuICAgICAgICAgICAgICAgID8gZ3JpZC5jaGlsZHJlbiAvLyBJZiB0aGUgZ3JpZCBpcyBuZXcsIGFsbCBpdHMgY2hpbGRyZW4gYXJlIGNhbmRpZGF0ZXMuXG4gICAgICAgICAgICAgICAgOiBncmlkLmNoaWxkcmVuLmZpbHRlcihjID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgcHJldmlvdXNUZXh0ID0gcHJldmlvdXNHcmlkLmNoaWxkcmVuRGF0YS5nZXQoYy5pZCk7XG4gICAgICAgICAgICAgICAgICAgIC8vIEEgY2hpbGQgaXMgYSBjYW5kaWRhdGUgaWYgaXQncyBuZXcgT1IgaXRzIHRleHQgaGFzIGNoYW5nZWQuXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBwcmV2aW91c1RleHQgPT09IHVuZGVmaW5lZCB8fCBwcmV2aW91c1RleHQgIT09IGMudGV4dDtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIC8vIFByb2Nlc3Mgb25seSB0aGUgY2FuZGlkYXRlcy5cbiAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgY2FuZGlkYXRlcykge1xuICAgICAgICAgICAgICAgIGlmICghY2hpbGQuZWxlbWVudClcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgLy8gVGhlIGNoZWNrIGZvciBgIWNoZWNrRmluZ2VycHJpbnRFeGlzdHNgIGhhbmRsZXMgYm90aCBpbml0aWFsIHJ1biAod2hlcmUgY2FjaGUgaXMgZW1wdHkpXG4gICAgICAgICAgICAgICAgLy8gYW5kIHN1YnNlcXVlbnQgcnVucyBjb3JyZWN0bHkuIFRoZSBgaXNJbml0aWFsUnVuYCBmbGFnIHdhcyByZWR1bmRhbnQuXG4gICAgICAgICAgICAgICAgaWYgKCF0aGlzLmNvbnRlbnRGaW5nZXJwcmludC5jaGVja0ZpbmdlcnByaW50RXhpc3RzKGNoaWxkLmVsZW1lbnQpKSB7XG4gICAgICAgICAgICAgICAgICAgIGNoaWxkcmVuVG9BbmFseXplLnB1c2goY2hpbGQpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoY2hpbGRyZW5Ub0FuYWx5emUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgY29uc29sZS5sb2coYEZvdW5kICR7Y2hpbGRyZW5Ub0FuYWx5emUubGVuZ3RofSBuZXcvY2hhbmdlZCBpdGVtcyB0byBhbmFseXplLmApO1xuICAgICAgICAgICAgdGhpcy5lbGVtZW50RWZmZWN0cy5ibHVyRWxlbWVudHMoY2hpbGRyZW5Ub0FuYWx5emUpO1xuICAgICAgICAgICAgLy8gV2UgY2xlYXIgYW5kIHRyYWNrIGVsZW1lbnRzIGZvciBldmVyeSBjeWNsZSB0byBtYW5hZ2UgdGhlIHVuLWJsdXJyaW5nIHByb2Nlc3MuXG4gICAgICAgICAgICB0aGlzLmVsZW1lbnRzQW5hbHl6ZWRJbkN1cnJlbnRDeWNsZS5jbGVhcigpO1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBjaGlsZHJlblRvQW5hbHl6ZSkge1xuICAgICAgICAgICAgICAgIGlmICghY2hpbGQuZWxlbWVudClcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgdGhpcy5lbGVtZW50c0FuYWx5emVkSW5DdXJyZW50Q3ljbGUuc2V0KGNoaWxkLmlkLCB7XG4gICAgICAgICAgICAgICAgICAgIGlkOiBjaGlsZC5pZCxcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudDogY2hpbGQuZWxlbWVudCxcbiAgICAgICAgICAgICAgICAgICAgd2FzSGlkZGVuOiB0aGlzLmVsZW1lbnRFZmZlY3RzLmdldEVsZW1lbnRTdGF0ZShjaGlsZC5lbGVtZW50KS5oaWRkZW4gPT09IHRydWVcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGdyaWRzVG9QYWNrYWdlID0gdGhpcy5wYWNrYWdlQ2hpbGRyZW5JbnRvR3JpZHMoY2hpbGRyZW5Ub0FuYWx5emUsIGN1cnJlbnRHcmlkcyk7XG4gICAgICAgICAgICBjb25zdCBmaW5hbFN0cnVjdHVyZSA9IHRoaXMuZ3JpZE1hbmFnZXIucGFja2FnZUdyaWRzRm9yQW5hbHlzaXMoZ3JpZHNUb1BhY2thZ2UpO1xuICAgICAgICAgICAgdGhpcy5zZW5kR3JpZEZvckFuYWx5c2lzKGZpbmFsU3RydWN0dXJlKTtcbiAgICAgICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50LnN0b3JlRmluZ2VycHJpbnRzKGNoaWxkcmVuVG9BbmFseXplLm1hcChjID0+IGMuZWxlbWVudCkpO1xuICAgICAgICB9XG4gICAgfVxuICAgIGFzeW5jIGhhbmRsZUhpZGVHcmlkQ2hpbGRyZW4oZWxlbWVudElkc1RvSGlkZSkge1xuICAgICAgICBpZiAoIXRoaXMuaXNFbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBpZiAodGhpcy5hbmFseXNpc1RpbWVvdXQpXG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy5hbmFseXNpc1RpbWVvdXQpO1xuICAgICAgICAvLyBDbGVhciBibHVycyBmcm9tIEFMTCBlbGVtZW50cyBhbmFseXplZCBpbiB0aGlzIGN5Y2xlLlxuICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLmNsZWFyQWxsQmx1cnMoKTtcbiAgICAgICAgY29uc3QgZWxlbWVudHNUb0hpZGUgPSBlbGVtZW50SWRzVG9IaWRlLm1hcChpZCA9PiB7XG4gICAgICAgICAgICAvLyBUaGlzIG1hcHBpbmcgbG9naWMgY2FuIGJlIHNpbXBsaWZpZWQgYnkgZGVsZWdhdGluZyB0byB0aGUgR3JpZE1hbmFnZXJcbiAgICAgICAgICAgIGNvbnN0IGFsbEdyaWRzID0gdGhpcy5ncmlkTWFuYWdlci5nZXRBbGxHcmlkcygpO1xuICAgICAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIGFsbEdyaWRzKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGQgPSBncmlkLmNoaWxkcmVuLmZpbmQoYyA9PiBjLmlkID09PSBpZCk7XG4gICAgICAgICAgICAgICAgaWYgKGNoaWxkICYmIGNoaWxkLmVsZW1lbnQpXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB7IGlkLCBlbGVtZW50OiBjaGlsZC5lbGVtZW50IH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfSkuZmlsdGVyKEJvb2xlYW4pO1xuICAgICAgICBpZiAoZWxlbWVudHNUb0hpZGUubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgdGhpcy5jb250ZW50RmluZ2VycHJpbnQubWFya0ZpbmdlcnByaW50c0FzRGVsZXRlZChlbGVtZW50c1RvSGlkZS5tYXAoZSA9PiBlLmVsZW1lbnQpKTtcbiAgICAgICAgICAgIGNvbnN0IGhpZGluZ01ldGhvZCA9IHRoaXMuY29uZmlnTWFuYWdlci5nZXRIaWRpbmdNZXRob2QoKTtcbiAgICAgICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMuaGlkZUVsZW1lbnRzKGVsZW1lbnRzVG9IaWRlLCBoaWRpbmdNZXRob2QpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHNlbmRHcmlkRm9yQW5hbHlzaXMoZ3JpZFN0cnVjdHVyZSkge1xuICAgICAgICBpZiAoZ3JpZFN0cnVjdHVyZS5ncmlkcy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLnNlbmRHcmlkRm9yQW5hbHlzaXMoZ3JpZFN0cnVjdHVyZSk7XG4gICAgICAgICAgICB0aGlzLmFuYWx5c2lzVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICBpZiAodGhpcy5pc0VuYWJsZWQpXG4gICAgICAgICAgICAgICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMuY2xlYXJBbGxCbHVycygpO1xuICAgICAgICAgICAgfSwgMzAwMCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcGFja2FnZUNoaWxkcmVuSW50b0dyaWRzKGNoaWxkcmVuLCBhbGxHcmlkcykge1xuICAgICAgICBjb25zdCBncmlkc1RvUGFja2FnZU1hcCA9IG5ldyBNYXAoKTtcbiAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBjaGlsZHJlbikge1xuICAgICAgICAgICAgY29uc3QgZ3JpZElkID0gY2hpbGQuaWQuc3BsaXQoJ2MnKVswXTtcbiAgICAgICAgICAgIGlmICghZ3JpZHNUb1BhY2thZ2VNYXAuaGFzKGdyaWRJZCkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBvcmlnaW5hbEdyaWQgPSBhbGxHcmlkcy5maW5kKGcgPT4gZy5pZCA9PT0gZ3JpZElkKTtcbiAgICAgICAgICAgICAgICBpZiAob3JpZ2luYWxHcmlkKSB7XG4gICAgICAgICAgICAgICAgICAgIGdyaWRzVG9QYWNrYWdlTWFwLnNldChncmlkSWQsIHsgaWQ6IGdyaWRJZCwgZWxlbWVudDogb3JpZ2luYWxHcmlkLmVsZW1lbnQsIGNoaWxkcmVuOiBbXSB9KTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBncmlkc1RvUGFja2FnZU1hcC5nZXQoZ3JpZElkKT8uY2hpbGRyZW4ucHVzaChjaGlsZCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIEFycmF5LmZyb20oZ3JpZHNUb1BhY2thZ2VNYXAudmFsdWVzKCkpO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L2RldGVjdGlvbi9Db250ZW50RmluZ2VycHJpbnQudHNcbmV4cG9ydCBjbGFzcyBDb250ZW50RmluZ2VycHJpbnQge1xuICAgIGNvbnN0cnVjdG9yKG9wdGlvbnMgPSB7fSkge1xuICAgICAgICB0aGlzLmhhbW1pbmdUaHJlc2hvbGQgPSBvcHRpb25zLmhhbW1pbmdUaHJlc2hvbGQgfHwgMTU7XG4gICAgICAgIHRoaXMuc2hpbmdsZVNpemUgPSBvcHRpb25zLnNoaW5nbGVTaXplIHx8IDI7XG4gICAgICAgIHRoaXMubWluVGV4dExlbmd0aCA9IG9wdGlvbnMubWluVGV4dExlbmd0aCB8fCAxMDtcbiAgICAgICAgdGhpcy5maW5nZXJwcmludHMgPSBuZXcgU2V0KCk7XG4gICAgICAgIHRoaXMuZGVsZXRlZEZpbmdlcnByaW50cyA9IG5ldyBTZXQoKTtcbiAgICB9XG4gICAgc3RvcmVGaW5nZXJwcmludHMoZWxlbWVudHMpIHtcbiAgICAgICAgZm9yIChjb25zdCBlbGVtZW50IG9mIGVsZW1lbnRzKSB7XG4gICAgICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgICAgIGlmICh0ZXh0Lmxlbmd0aCA8IHRoaXMubWluVGV4dExlbmd0aClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IGZpbmdlcnByaW50ID0gdGhpcy5nZW5lcmF0ZVNpbWhhc2godGV4dCk7XG4gICAgICAgICAgICBpZiAoIXRoaXMuZmluZFNpbWlsYXJGaW5nZXJwcmludChmaW5nZXJwcmludCkpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmZpbmdlcnByaW50cy5hZGQoZmluZ2VycHJpbnQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIGNoZWNrRmluZ2VycHJpbnRFeGlzdHMoZWxlbWVudCkge1xuICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKVxuICAgICAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgICBjb25zdCBmaW5nZXJwcmludCA9IHRoaXMuZ2VuZXJhdGVTaW1oYXNoKHRleHQpO1xuICAgICAgICByZXR1cm4gISF0aGlzLmZpbmRTaW1pbGFyRmluZ2VycHJpbnQoZmluZ2VycHJpbnQpO1xuICAgIH1cbiAgICBjaGVja0ZvckF1dG9EZWxldGUoZWxlbWVudCkge1xuICAgICAgICBjb25zdCB0ZXh0ID0gdGhpcy5leHRyYWN0VGV4dChlbGVtZW50KTtcbiAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm4geyBzaG91bGREZWxldGU6IGZhbHNlLCByZWFzb246ICd0ZXh0X3Rvb19zaG9ydCcgfTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBmaW5nZXJwcmludCA9IHRoaXMuZ2VuZXJhdGVTaW1oYXNoKHRleHQpO1xuICAgICAgICBjb25zdCBkZWxldGVkTWF0Y2ggPSB0aGlzLmZpbmRTaW1pbGFyRGVsZXRlZEZpbmdlcnByaW50KGZpbmdlcnByaW50KTtcbiAgICAgICAgaWYgKGRlbGV0ZWRNYXRjaCkge1xuICAgICAgICAgICAgcmV0dXJuIHsgc2hvdWxkRGVsZXRlOiB0cnVlLCByZWFzb246ICdzaW1pbGFyX3RvX2RlbGV0ZWQnIH07XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHsgc2hvdWxkRGVsZXRlOiBmYWxzZSwgcmVhc29uOiAnbm9fZGVsZXRlZF9tYXRjaCcgfTtcbiAgICB9XG4gICAgbWFya0ZpbmdlcnByaW50c0FzRGVsZXRlZChlbGVtZW50cykge1xuICAgICAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgZWxlbWVudHMpIHtcbiAgICAgICAgICAgIGNvbnN0IHRleHQgPSB0aGlzLmV4dHJhY3RUZXh0KGVsZW1lbnQpO1xuICAgICAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgZmluZ2VycHJpbnQgPSB0aGlzLmdlbmVyYXRlU2ltaGFzaCh0ZXh0KTtcbiAgICAgICAgICAgIGlmICghdGhpcy5maW5kU2ltaWxhckRlbGV0ZWRGaW5nZXJwcmludChmaW5nZXJwcmludCkpIHtcbiAgICAgICAgICAgICAgICB0aGlzLmRlbGV0ZWRGaW5nZXJwcmludHMuYWRkKGZpbmdlcnByaW50KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICBjbGVhcigpIHtcbiAgICAgICAgdGhpcy5maW5nZXJwcmludHMuY2xlYXIoKTtcbiAgICAgICAgdGhpcy5kZWxldGVkRmluZ2VycHJpbnRzLmNsZWFyKCk7XG4gICAgfVxuICAgIGZpbmRTaW1pbGFyRmluZ2VycHJpbnQoZmluZ2VycHJpbnQpIHtcbiAgICAgICAgZm9yIChjb25zdCBzdG9yZWQgb2YgdGhpcy5maW5nZXJwcmludHMpIHtcbiAgICAgICAgICAgIGlmICh0aGlzLmhhbW1pbmdEaXN0YW5jZShmaW5nZXJwcmludCwgc3RvcmVkKSA8PSB0aGlzLmhhbW1pbmdUaHJlc2hvbGQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gc3RvcmVkO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBmaW5kU2ltaWxhckRlbGV0ZWRGaW5nZXJwcmludChmaW5nZXJwcmludCkge1xuICAgICAgICBmb3IgKGNvbnN0IGRlbGV0ZWQgb2YgdGhpcy5kZWxldGVkRmluZ2VycHJpbnRzKSB7XG4gICAgICAgICAgICBpZiAodGhpcy5oYW1taW5nRGlzdGFuY2UoZmluZ2VycHJpbnQsIGRlbGV0ZWQpIDw9IHRoaXMuaGFtbWluZ1RocmVzaG9sZCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBkZWxldGVkO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBoYW1taW5nRGlzdGFuY2UoZnAxLCBmcDIpIHtcbiAgICAgICAgY29uc3QgbjEgPSBCaWdJbnQoJzB4JyArIGZwMSk7XG4gICAgICAgIGNvbnN0IG4yID0gQmlnSW50KCcweCcgKyBmcDIpO1xuICAgICAgICBsZXQgeG9yID0gbjEgXiBuMjtcbiAgICAgICAgbGV0IGNvdW50ID0gMDtcbiAgICAgICAgd2hpbGUgKHhvciA+IDBuKSB7XG4gICAgICAgICAgICB4b3IgJj0gKHhvciAtIDFuKTtcbiAgICAgICAgICAgIGNvdW50Kys7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGNvdW50O1xuICAgIH1cbiAgICBnZW5lcmF0ZVNpbWhhc2godGV4dCkge1xuICAgICAgICBjb25zdCBub3JtYWxpemVkVGV4dCA9IHRoaXMubm9ybWFsaXplVGV4dCh0ZXh0KTtcbiAgICAgICAgY29uc3Qgc2hpbmdsZXMgPSB0aGlzLmNyZWF0ZVNoaW5nbGVzKG5vcm1hbGl6ZWRUZXh0LCB0aGlzLnNoaW5nbGVTaXplKTtcbiAgICAgICAgY29uc3QgYml0Q291bnRzID0gbmV3IEFycmF5KDY0KS5maWxsKDApO1xuICAgICAgICBmb3IgKGNvbnN0IHNoaW5nbGUgb2Ygc2hpbmdsZXMpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhc2ggPSB0aGlzLmhhc2g2NChzaGluZ2xlKTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjQ7IGkrKykge1xuICAgICAgICAgICAgICAgIGJpdENvdW50c1tpXSArPSAoaGFzaCA+PiBCaWdJbnQoaSkpICYgMW4gPyAxIDogLTE7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgbGV0IGZpbmdlcnByaW50ID0gMG47XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjQ7IGkrKykge1xuICAgICAgICAgICAgaWYgKGJpdENvdW50c1tpXSA+IDApXG4gICAgICAgICAgICAgICAgZmluZ2VycHJpbnQgfD0gKDFuIDw8IEJpZ0ludChpKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZpbmdlcnByaW50LnRvU3RyaW5nKDE2KS5wYWRTdGFydCgxNiwgJzAnKTtcbiAgICB9XG4gICAgaGFzaDY0KHN0cikge1xuICAgICAgICBjb25zdCBoMSA9IHRoaXMuaGFzaDMyKHN0ciwgMHg5NzQ3YjI4Yyk7XG4gICAgICAgIGNvbnN0IGgyID0gdGhpcy5oYXNoMzIoc3RyLCAweDdlZDU1OGNjKTtcbiAgICAgICAgcmV0dXJuIChCaWdJbnQoaDEpIDw8IDMybikgfCBCaWdJbnQoaDIpO1xuICAgIH1cbiAgICBoYXNoMzIoc3RyLCBzZWVkID0gMCkge1xuICAgICAgICBsZXQgaCA9IHNlZWQ7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RyLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBoID0gKChoIDw8IDUpIC0gaCkgKyBzdHIuY2hhckNvZGVBdChpKTtcbiAgICAgICAgICAgIGggfD0gMDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gaDtcbiAgICB9XG4gICAgbm9ybWFsaXplVGV4dCh0ZXh0KSB7XG4gICAgICAgIHJldHVybiB0ZXh0LnRvTG93ZXJDYXNlKCkucmVwbGFjZSgvW15cXHdcXHNdL2csICcnKS5yZXBsYWNlKC9cXHMrL2csICcgJykudHJpbSgpO1xuICAgIH1cbiAgICBjcmVhdGVTaGluZ2xlcyh0ZXh0LCBzaXplKSB7XG4gICAgICAgIGNvbnN0IHdvcmRzID0gdGV4dC5zcGxpdCgnICcpLmZpbHRlcihCb29sZWFuKTtcbiAgICAgICAgaWYgKHdvcmRzLmxlbmd0aCA8IHNpemUpXG4gICAgICAgICAgICByZXR1cm4gd29yZHMubGVuZ3RoID4gMCA/IFt0ZXh0XSA6IFtdO1xuICAgICAgICBjb25zdCBzaGluZ2xlcyA9IFtdO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB3b3Jkcy5sZW5ndGggLSBzaXplOyBpKyspIHtcbiAgICAgICAgICAgIHNoaW5nbGVzLnB1c2god29yZHMuc2xpY2UoaSwgaSArIHNpemUpLmpvaW4oJyAnKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHNoaW5nbGVzO1xuICAgIH1cbiAgICBleHRyYWN0VGV4dChlbGVtZW50KSB7XG4gICAgICAgIHJldHVybiAoZWxlbWVudC5pbm5lclRleHQgfHwgZWxlbWVudC50ZXh0Q29udGVudCB8fCAnJykudHJpbSgpO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L2RldGVjdGlvbi9ET01PYnNlcnZlci50c1xuaW1wb3J0IHsgQ09OVEVOVF9FVkVOVFMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbmV4cG9ydCBjbGFzcyBET01PYnNlcnZlciB7XG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMsIHRocm90dGxlRGVsYXkgPSA1MCkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzID0gZXZlbnRCdXM7XG4gICAgICAgIHRoaXMudGhyb3R0bGVEZWxheSA9IHRocm90dGxlRGVsYXk7XG4gICAgICAgIHRoaXMub2JzZXJ2ZXIgPSBudWxsO1xuICAgICAgICB0aGlzLmlzT2JzZXJ2aW5nID0gZmFsc2U7XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyID0gW107XG4gICAgICAgIHRoaXMudGhyb3R0bGVUaW1lb3V0SWQgPSBudWxsO1xuICAgICAgICB0aGlzLmhhbmRsZU11dGF0aW9ucyA9IHRoaXMuaGFuZGxlTXV0YXRpb25zLmJpbmQodGhpcyk7XG4gICAgICAgIHRoaXMucHJvY2Vzc011dGF0aW9ucyA9IHRoaXMucHJvY2Vzc011dGF0aW9ucy5iaW5kKHRoaXMpO1xuICAgIH1cbiAgICBzdGFydCgpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNPYnNlcnZpbmcgfHwgdHlwZW9mIGRvY3VtZW50ID09PSAndW5kZWZpbmVkJyB8fCAhZG9jdW1lbnQuYm9keSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgdGhpcy5vYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKHRoaXMuaGFuZGxlTXV0YXRpb25zKTtcbiAgICAgICAgdGhpcy5vYnNlcnZlci5vYnNlcnZlKGRvY3VtZW50LmJvZHksIHsgY2hpbGRMaXN0OiB0cnVlLCBzdWJ0cmVlOiB0cnVlIH0pO1xuICAgICAgICB0aGlzLmlzT2JzZXJ2aW5nID0gdHJ1ZTtcbiAgICB9XG4gICAgc3RvcCgpIHtcbiAgICAgICAgaWYgKHRoaXMub2JzZXJ2ZXIpXG4gICAgICAgICAgICB0aGlzLm9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgaWYgKHRoaXMudGhyb3R0bGVUaW1lb3V0SWQpXG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy50aHJvdHRsZVRpbWVvdXRJZCk7XG4gICAgICAgIHRoaXMub2JzZXJ2ZXIgPSBudWxsO1xuICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICAgICAgdGhpcy5tdXRhdGlvbnNCdWZmZXIgPSBbXTtcbiAgICAgICAgdGhpcy5pc09ic2VydmluZyA9IGZhbHNlO1xuICAgIH1cbiAgICBoYW5kbGVNdXRhdGlvbnMobXV0YXRpb25zKSB7XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyLnB1c2goLi4ubXV0YXRpb25zKTtcbiAgICAgICAgaWYgKCF0aGlzLnRocm90dGxlVGltZW91dElkKSB7XG4gICAgICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gd2luZG93LnNldFRpbWVvdXQodGhpcy5wcm9jZXNzTXV0YXRpb25zLCB0aGlzLnRocm90dGxlRGVsYXkpO1xuICAgICAgICB9XG4gICAgfVxuICAgIHByb2Nlc3NNdXRhdGlvbnMoKSB7XG4gICAgICAgIGlmICghdGhpcy5pc09ic2VydmluZyB8fCB0aGlzLm11dGF0aW9uc0J1ZmZlci5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIHRoaXMudGhyb3R0bGVUaW1lb3V0SWQgPSBudWxsO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHBheWxvYWQgPSB7XG4gICAgICAgICAgICBtdXRhdGlvbnM6IHRoaXMuY2xvbmVNdXRhdGlvbkRhdGEodGhpcy5tdXRhdGlvbnNCdWZmZXIpLFxuICAgICAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLm11dGF0aW9uc0J1ZmZlciA9IFtdO1xuICAgICAgICB0aGlzLmV2ZW50QnVzLmVtaXQoQ09OVEVOVF9FVkVOVFMuRE9NX01VVEFURUQsIHBheWxvYWQpO1xuICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICB9XG4gICAgY2xvbmVNdXRhdGlvbkRhdGEobXV0YXRpb25zKSB7XG4gICAgICAgIHJldHVybiBtdXRhdGlvbnMubWFwKG0gPT4gKHtcbiAgICAgICAgICAgIHR5cGU6IG0udHlwZSxcbiAgICAgICAgICAgIHRhcmdldDogbS50YXJnZXQsXG4gICAgICAgICAgICBhZGRlZE5vZGVzOiBBcnJheS5mcm9tKG0uYWRkZWROb2RlcyksXG4gICAgICAgICAgICByZW1vdmVkTm9kZXM6IEFycmF5LmZyb20obS5yZW1vdmVkTm9kZXMpLFxuICAgICAgICB9KSk7XG4gICAgfVxufVxuIiwiLy8gc3JjL2NvbnRlbnQvZGV0ZWN0aW9uL0dyaWREZXRlY3Rvci50c1xuaW1wb3J0IHsgSEFSRENPREVEX1RBR1NfVE9fSUdOT1JFLCBTSU1QTEVfQ09OVEVOVF9UQUdTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5leHBvcnQgY2xhc3MgR3JpZERldGVjdG9yIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy50YWdzVG9JZ25vcmUgPSBbXTtcbiAgICAgICAgdGhpcy5zaWduYXR1cmVDYWNoZSA9IG5ldyBNYXAoKTtcbiAgICAgICAgdGhpcy5hbmNlc3RvckNhY2hlID0gbmV3IE1hcCgpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTZXRzIHRoZSBzaXRlLXNwZWNpZmljIENTUyBzZWxlY3RvcnMgdG8gaWdub3JlIGR1cmluZyBkZXRlY3Rpb24uXG4gICAgICogQHBhcmFtIHRhZ3MgLSBBbiBhcnJheSBvZiBDU1Mgc2VsZWN0b3JzLlxuICAgICAqL1xuICAgIHNldFRhZ3NUb0lnbm9yZSh0YWdzKSB7XG4gICAgICAgIHRoaXMudGFnc1RvSWdub3JlID0gdGFncyB8fCBbXTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2NhbnMgdGhlIGVudGlyZSBkb2N1bWVudCBib2R5IHRvIGZpbmQgYWxsIHBhcmVudCBlbGVtZW50cyB0aGF0IGNvbnRhaW4gZ3JpZC1saWtlIGNvbnRlbnQuXG4gICAgICogQHJldHVybnMgQW4gYXJyYXkgb2YgdGhlIGNvbnRhaW5lciBIVE1MRWxlbWVudHMuXG4gICAgICovXG4gICAgZmluZEFsbEdyaWRDb250YWluZXJzKCkge1xuICAgICAgICB0aGlzLnNpZ25hdHVyZUNhY2hlLmNsZWFyKCk7XG4gICAgICAgIHRoaXMuYW5jZXN0b3JDYWNoZS5jbGVhcigpO1xuICAgICAgICBjb25zdCBmb3VuZEdyaWRzID0gbmV3IFNldCgpO1xuICAgICAgICBjb25zdCBhbGxFbGVtZW50cyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChcImJvZHkgKlwiKSk7XG4gICAgICAgIGNvbnN0IGFsbFNlbGVjdG9yc1RvSWdub3JlID0gW1xuICAgICAgICAgICAgLi4uSEFSRENPREVEX1RBR1NfVE9fSUdOT1JFLFxuICAgICAgICAgICAgLi4udGhpcy50YWdzVG9JZ25vcmVcbiAgICAgICAgXTtcbiAgICAgICAgZm9yIChjb25zdCBlbGVtZW50IG9mIGFsbEVsZW1lbnRzKSB7XG4gICAgICAgICAgICBpZiAodGhpcy5tYXRjaGVzQW55U2VsZWN0b3IoZWxlbWVudCwgYWxsU2VsZWN0b3JzVG9JZ25vcmUpKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBsZXQgaXNQcm9jZXNzZWQgPSBmYWxzZTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgZ3JpZCBvZiBmb3VuZEdyaWRzKSB7XG4gICAgICAgICAgICAgICAgaWYgKGdyaWQuY29udGFpbnMoZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICAgICAgaXNQcm9jZXNzZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoaXNQcm9jZXNzZWQpXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBncmlkQ29udGFpbmVyID0gdGhpcy5maW5kR3JpZENvbnRhaW5lcihlbGVtZW50KTtcbiAgICAgICAgICAgIGlmIChncmlkQ29udGFpbmVyICYmXG4gICAgICAgICAgICAgICAgIWZvdW5kR3JpZHMuaGFzKGdyaWRDb250YWluZXIpICYmXG4gICAgICAgICAgICAgICAgdGhpcy5pc0dyaWRWYWxpZChncmlkQ29udGFpbmVyKSAmJlxuICAgICAgICAgICAgICAgICF0aGlzLm1hdGNoZXNBbnlTZWxlY3RvcihncmlkQ29udGFpbmVyLCBhbGxTZWxlY3RvcnNUb0lnbm9yZSkpIHtcbiAgICAgICAgICAgICAgICBmb3VuZEdyaWRzLmFkZChncmlkQ29udGFpbmVyKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gQXJyYXkuZnJvbShmb3VuZEdyaWRzKTtcbiAgICB9XG4gICAgZmluZEdyaWRDb250YWluZXIoc3RhcnRFbGVtZW50KSB7XG4gICAgICAgIGNvbnN0IGNhcmRFbGVtZW50ID0gdGhpcy5maW5kQ2FyZEFuY2VzdG9yKHN0YXJ0RWxlbWVudCk7XG4gICAgICAgIC8vIEEgZ3JpZCBjb250YWluZXIgaXMgdGhlIGRpcmVjdCBwYXJlbnQgb2YgYSByZXBlYXRpbmcgXCJjYXJkXCIgZWxlbWVudC5cbiAgICAgICAgcmV0dXJuIGNhcmRFbGVtZW50ID8gY2FyZEVsZW1lbnQucGFyZW50RWxlbWVudCA6IG51bGw7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFRyYXZlcnNlcyB1cCB0aGUgRE9NIHRyZWUgdG8gZmluZCB0aGUgbW9zdCBsaWtlbHkgXCJjYXJkXCIgYW5jZXN0b3Igb2YgYSBnaXZlbiBlbGVtZW50LlxuICAgICAqIEEgXCJjYXJkXCIgaXMgYSBzZWxmLWNvbnRhaW5lZCwgcmVwZWF0aW5nIHVuaXQgb2YgY29udGVudCAobGlrZSBhIFR3ZWV0IG9yIGEgdmlkZW8gdGh1bWJuYWlsIGJsb2NrKS5cbiAgICAgKi9cbiAgICBmaW5kQ2FyZEFuY2VzdG9yKGFuY2hvckVsZW1lbnQpIHtcbiAgICAgICAgaWYgKHRoaXMuYW5jZXN0b3JDYWNoZS5oYXMoYW5jaG9yRWxlbWVudCkpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmFuY2VzdG9yQ2FjaGUuZ2V0KGFuY2hvckVsZW1lbnQpIHx8IG51bGw7XG4gICAgICAgIH1cbiAgICAgICAgbGV0IGN1cnJlbnROb2RlID0gYW5jaG9yRWxlbWVudDtcbiAgICAgICAgbGV0IGJlc3RDYW5kaWRhdGUgPSBudWxsO1xuICAgICAgICBsZXQgaGlnaGVzdFNjb3JlID0gMDtcbiAgICAgICAgY29uc3QgTUFYX0RFUFRIID0gMTU7XG4gICAgICAgIGNvbnN0IE1JTl9TSU1JTEFSX0lURU1TID0gMztcbiAgICAgICAgY29uc3Qgdmlld3BvcnRXaWR0aCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5jbGllbnRXaWR0aDtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfREVQVEggJiYgY3VycmVudE5vZGUgJiYgY3VycmVudE5vZGUucGFyZW50RWxlbWVudDsgaSsrKSB7XG4gICAgICAgICAgICBjdXJyZW50Tm9kZSA9IGN1cnJlbnROb2RlLnBhcmVudEVsZW1lbnQ7XG4gICAgICAgICAgICBpZiAoY3VycmVudE5vZGUudGFnTmFtZSA9PT0gXCJCT0RZXCIgfHwgY3VycmVudE5vZGUudGFnTmFtZSA9PT0gXCJIVE1MXCIpXG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAvLyBPcHRpbWl6YXRpb246IGlnbm9yZSBmdWxsLXdpZHRoIGNvbnRhaW5lcnMuXG4gICAgICAgICAgICBpZiAoY3VycmVudE5vZGUuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGggLyB2aWV3cG9ydFdpZHRoID4gMC45KVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgcGFyZW50ID0gY3VycmVudE5vZGUucGFyZW50RWxlbWVudDtcbiAgICAgICAgICAgIGlmICghcGFyZW50KVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgLy8gLS0tIFNjb3JpbmcgTG9naWMgLS0tXG4gICAgICAgICAgICBjb25zdCBzaWJsaW5ncyA9IEFycmF5LmZyb20ocGFyZW50LmNoaWxkcmVuKTtcbiAgICAgICAgICAgIGNvbnN0IG91clNpZ25hdHVyZSA9IHRoaXMuZ2VuZXJhdGVEZWVwU2lnbmF0dXJlKGN1cnJlbnROb2RlKTtcbiAgICAgICAgICAgIGNvbnN0IG1hdGNoQ291bnQgPSBzaWJsaW5ncy5maWx0ZXIocyA9PiB0aGlzLmdlbmVyYXRlRGVlcFNpZ25hdHVyZShzKSA9PT0gb3VyU2lnbmF0dXJlKS5sZW5ndGg7XG4gICAgICAgICAgICBpZiAobWF0Y2hDb3VudCA8IE1JTl9TSU1JTEFSX0lURU1TKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgQ0xVU1RFUl9TQ09SRV9DQVAgPSAxMDtcbiAgICAgICAgICAgIGNvbnN0IGNsdXN0ZXJTdHJlbmd0aFNjb3JlID0gTWF0aC5taW4obWF0Y2hDb3VudCwgQ0xVU1RFUl9TQ09SRV9DQVApIC8gQ0xVU1RFUl9TQ09SRV9DQVA7XG4gICAgICAgICAgICBjb25zdCBjaGlsZHJlbiA9IEFycmF5LmZyb20oY3VycmVudE5vZGUuY2hpbGRyZW4pO1xuICAgICAgICAgICAgbGV0IGNvbnRhaW5tZW50U2NvcmUgPSAwLjU7IC8vIERlZmF1bHQgc2NvcmVcbiAgICAgICAgICAgIGlmIChjaGlsZHJlbi5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgc2ltcGxlQ2hpbGRyZW5Db3VudCA9IGNoaWxkcmVuLmZpbHRlcihjID0+IFNJTVBMRV9DT05URU5UX1RBR1MuaGFzKGMudGFnTmFtZSkpLmxlbmd0aDtcbiAgICAgICAgICAgICAgICBjb25zdCBzaW1wbGljaXR5UmF0aW8gPSBzaW1wbGVDaGlsZHJlbkNvdW50IC8gY2hpbGRyZW4ubGVuZ3RoO1xuICAgICAgICAgICAgICAgIGNvbnRhaW5tZW50U2NvcmUgPSAxIC0gc2ltcGxpY2l0eVJhdGlvO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgZmluYWxTY29yZSA9IChjbHVzdGVyU3RyZW5ndGhTY29yZSAqIDAuNykgKyAoY29udGFpbm1lbnRTY29yZSAqIDAuMyk7IC8vIFdlaWdodCBjbHVzdGVyIHNjb3JlIG1vcmUgaGVhdmlseVxuICAgICAgICAgICAgaWYgKGZpbmFsU2NvcmUgPiBoaWdoZXN0U2NvcmUpIHtcbiAgICAgICAgICAgICAgICBoaWdoZXN0U2NvcmUgPSBmaW5hbFNjb3JlO1xuICAgICAgICAgICAgICAgIGJlc3RDYW5kaWRhdGUgPSBjdXJyZW50Tm9kZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLmFuY2VzdG9yQ2FjaGUuc2V0KGFuY2hvckVsZW1lbnQsIGJlc3RDYW5kaWRhdGUpO1xuICAgICAgICByZXR1cm4gYmVzdENhbmRpZGF0ZTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogR2VuZXJhdGVzIGEgc3RydWN0dXJhbCBcImZpbmdlcnByaW50XCIgb2YgYW4gZWxlbWVudCBhbmQgaXRzIGNoaWxkcmVuIHVwIHRvIGEgY2VydGFpbiBkZXB0aC5cbiAgICAgKiBUaGlzIGlzIHVzZWQgdG8gcXVpY2tseSBjaGVjayBpZiB0d28gZWxlbWVudHMgYXJlIHN0cnVjdHVyYWxseSBzaW1pbGFyLlxuICAgICAqL1xuICAgIGdlbmVyYXRlRGVlcFNpZ25hdHVyZShlbCkge1xuICAgICAgICBpZiAodGhpcy5zaWduYXR1cmVDYWNoZS5oYXMoZWwpKSB7XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5zaWduYXR1cmVDYWNoZS5nZXQoZWwpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHNpZ25hdHVyZVBhcnRzID0gW2VsLnRhZ05hbWVdO1xuICAgICAgICBjb25zdCBNQVhfREVQVEggPSAzO1xuICAgICAgICBjb25zdCB0cmF2ZXJzZSA9IChub2RlLCBkZXB0aCwgY291bnRzKSA9PiB7XG4gICAgICAgICAgICBpZiAoZGVwdGggPiBNQVhfREVQVEgpXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBub2RlLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qga2V5ID0gYGQke2RlcHRofV8ke2NoaWxkLnRhZ05hbWV9YDtcbiAgICAgICAgICAgICAgICBjb3VudHNba2V5XSA9IChjb3VudHNba2V5XSB8fCAwKSArIDE7XG4gICAgICAgICAgICAgICAgdHJhdmVyc2UoY2hpbGQsIGRlcHRoICsgMSwgY291bnRzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgY291bnRzID0ge307XG4gICAgICAgIHRyYXZlcnNlKGVsLCAxLCBjb3VudHMpO1xuICAgICAgICBjb25zdCBzb3J0ZWRLZXlzID0gT2JqZWN0LmtleXMoY291bnRzKS5zb3J0KCk7XG4gICAgICAgIGNvbnN0IHN0cnVjdHVyZSA9IHNvcnRlZEtleXMubWFwKGtleSA9PiBgJHtrZXl9OiR7Y291bnRzW2tleV19YCkuam9pbihcIixcIik7XG4gICAgICAgIHNpZ25hdHVyZVBhcnRzLnB1c2goc3RydWN0dXJlKTtcbiAgICAgICAgY29uc3QgcmVzdWx0ID0gc2lnbmF0dXJlUGFydHMuam9pbihcInxcIik7XG4gICAgICAgIHRoaXMuc2lnbmF0dXJlQ2FjaGUuc2V0KGVsLCByZXN1bHQpO1xuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cbiAgICBpc0dyaWRWYWxpZChncmlkRWxlbWVudCkge1xuICAgICAgICBpZiAoZ3JpZEVsZW1lbnQuY2hpbGRyZW4ubGVuZ3RoIDwgMilcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgY29uc3QgY2hpbGRyZW5XaXRoVGV4dCA9IEFycmF5LmZyb20oZ3JpZEVsZW1lbnQuY2hpbGRyZW4pLmZpbHRlcigoY2hpbGQpID0+IGNoaWxkLmlubmVyVGV4dCAmJiBjaGlsZC5pbm5lclRleHQudHJpbSgpLmxlbmd0aCA+IDEwKTtcbiAgICAgICAgY29uc3QgTUlOX1ZBTElEX0NISUxEUkVOID0gMjtcbiAgICAgICAgcmV0dXJuIGNoaWxkcmVuV2l0aFRleHQubGVuZ3RoID49IE1JTl9WQUxJRF9DSElMRFJFTjtcbiAgICB9XG4gICAgZ2V0VmFsaWRHcmlkQ2hpbGRyZW4oZ3JpZEVsZW1lbnQpIHtcbiAgICAgICAgaWYgKCFncmlkRWxlbWVudCB8fCAhZG9jdW1lbnQuY29udGFpbnMoZ3JpZEVsZW1lbnQpKSB7XG4gICAgICAgICAgICByZXR1cm4gW107XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2hpbGRyZW4gPSBBcnJheS5mcm9tKGdyaWRFbGVtZW50LmNoaWxkcmVuKTtcbiAgICAgICAgY29uc3QgdmFsaWRDaGlsZHJlbiA9IFtdO1xuICAgICAgICBjb25zdCBhbGxTZWxlY3RvcnNUb0lnbm9yZSA9IFtcbiAgICAgICAgICAgIC4uLkhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSxcbiAgICAgICAgICAgIC4uLnRoaXMudGFnc1RvSWdub3JlLFxuICAgICAgICBdO1xuICAgICAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIGNoaWxkcmVuKSB7XG4gICAgICAgICAgICAvLyBGaWx0ZXIgb3V0IGNoaWxkcmVuIHRoYXQgbWF0Y2ggaWdub3JlIHNlbGVjdG9ycyBvciBhcmUgbm9uLUhUTUxFbGVtZW50cy5cbiAgICAgICAgICAgIGlmICghKGNoaWxkIGluc3RhbmNlb2YgSFRNTEVsZW1lbnQpIHx8IHRoaXMubWF0Y2hlc0FueVNlbGVjdG9yKGNoaWxkLCBhbGxTZWxlY3RvcnNUb0lnbm9yZSkpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHZhbGlkQ2hpbGRyZW4ucHVzaChjaGlsZCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHZhbGlkQ2hpbGRyZW47XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENoZWNrcyBpZiBhbiBlbGVtZW50IG1hdGNoZXMgYW55IG9mIHRoZSBwcm92aWRlZCB0YWcgbmFtZXMgb3IgQ1NTIHNlbGVjdG9ycy5cbiAgICAgKi9cbiAgICBtYXRjaGVzQW55U2VsZWN0b3IoZWxlbWVudCwgc2VsZWN0b3JzKSB7XG4gICAgICAgIGZvciAoY29uc3Qgc2VsZWN0b3Igb2Ygc2VsZWN0b3JzKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGlmIChzZWxlY3RvciBpbnN0YW5jZW9mIFNldCkge1xuICAgICAgICAgICAgICAgICAgICBpZiAoc2VsZWN0b3IuaGFzKGVsZW1lbnQudGFnTmFtZSkpXG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZWxzZSBpZiAodHlwZW9mIHNlbGVjdG9yID09PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgICAgICAgICBpZiAoZWxlbWVudC5tYXRjaGVzKHNlbGVjdG9yKSlcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNhdGNoIChlKSB7XG4gICAgICAgICAgICAgICAgLy8gSWdub3JlIGludmFsaWQgc2VsZWN0b3JzXG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L2RldGVjdGlvbi9HcmlkTWFuYWdlci50c1xuaW1wb3J0IHsgR3JpZERldGVjdG9yIH0gZnJvbSBcIi4vR3JpZERldGVjdG9yXCI7XG5leHBvcnQgY2xhc3MgR3JpZE1hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmdyaWRzID0gW107XG4gICAgICAgIHRoaXMuZ3JpZEluZGV4ID0gMDtcbiAgICAgICAgdGhpcy5ncmlkRGV0ZWN0b3IgPSBuZXcgR3JpZERldGVjdG9yKCk7XG4gICAgfVxuICAgIHNldFRhZ3NUb0lnbm9yZSh0YWdzKSB7XG4gICAgICAgIHRoaXMuZ3JpZERldGVjdG9yLnNldFRhZ3NUb0lnbm9yZSh0YWdzKTtcbiAgICB9XG4gICAgZmluZEFsbEdyaWRDb250YWluZXJzKCkge1xuICAgICAgICBjb25zdCBncmlkRWxlbWVudHMgPSB0aGlzLmdyaWREZXRlY3Rvci5maW5kQWxsR3JpZENvbnRhaW5lcnMoKTtcbiAgICAgICAgY29uc3QgbmV3R3JpZHMgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkRWxlbWVudCBvZiBncmlkRWxlbWVudHMpIHtcbiAgICAgICAgICAgIGxldCBleGlzdGluZ0dyaWQgPSB0aGlzLmdyaWRzLmZpbmQoZyA9PiBnLmVsZW1lbnQgPT09IGdyaWRFbGVtZW50KTtcbiAgICAgICAgICAgIGlmIChleGlzdGluZ0dyaWQpIHtcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZUdyaWRDaGlsZHJlbihleGlzdGluZ0dyaWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgY29uc3QgbmV3R3JpZCA9IHRoaXMuYWRkR3JpZChncmlkRWxlbWVudCk7XG4gICAgICAgICAgICAgICAgaWYgKG5ld0dyaWQpXG4gICAgICAgICAgICAgICAgICAgIG5ld0dyaWRzLnB1c2gobmV3R3JpZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG5ld0dyaWRzO1xuICAgIH1cbiAgICBhZGRHcmlkKGdyaWRFbGVtZW50KSB7XG4gICAgICAgIGNvbnN0IGdyaWRJZCA9IGBnJHsrK3RoaXMuZ3JpZEluZGV4fWA7XG4gICAgICAgIGNvbnN0IGdyaWRPYmplY3QgPSB7IGlkOiBncmlkSWQsIGVsZW1lbnQ6IGdyaWRFbGVtZW50LCBjaGlsZHJlbjogW10gfTtcbiAgICAgICAgdGhpcy51cGRhdGVHcmlkQ2hpbGRyZW4oZ3JpZE9iamVjdCk7XG4gICAgICAgIHRoaXMuZ3JpZHMucHVzaChncmlkT2JqZWN0KTtcbiAgICAgICAgcmV0dXJuIGdyaWRPYmplY3Q7XG4gICAgfVxuICAgIHVwZGF0ZUdyaWRDaGlsZHJlbihncmlkKSB7XG4gICAgICAgIGNvbnN0IHZhbGlkQ2hpbGRyZW4gPSB0aGlzLmdyaWREZXRlY3Rvci5nZXRWYWxpZEdyaWRDaGlsZHJlbihncmlkLmVsZW1lbnQpO1xuICAgICAgICBsZXQgbWF4SW5kZXggPSBncmlkLmNoaWxkcmVuLnJlZHVjZSgobWF4LCBjaGlsZCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgbWF0Y2ggPSBjaGlsZC5pZC5tYXRjaCgvYyhcXGQrKSQvKTtcbiAgICAgICAgICAgIHJldHVybiBtYXRjaCA/IE1hdGgubWF4KG1heCwgcGFyc2VJbnQobWF0Y2hbMV0sIDEwKSkgOiBtYXg7XG4gICAgICAgIH0sIC0xKTtcbiAgICAgICAgbGV0IG5leHRJbmRleCA9IG1heEluZGV4ICsgMTtcbiAgICAgICAgZm9yIChjb25zdCBjaGlsZEVsZW1lbnQgb2YgdmFsaWRDaGlsZHJlbikge1xuICAgICAgICAgICAgaWYgKCFncmlkLmNoaWxkcmVuLnNvbWUoYyA9PiBjLmVsZW1lbnQgPT09IGNoaWxkRWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBjaGlsZElkID0gYCR7Z3JpZC5pZH1jJHtuZXh0SW5kZXgrK31gO1xuICAgICAgICAgICAgICAgIGNvbnN0IGNoaWxkT2JqZWN0ID0ge1xuICAgICAgICAgICAgICAgICAgICBpZDogY2hpbGRJZCxcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudDogY2hpbGRFbGVtZW50LFxuICAgICAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZEVsZW1lbnQuaW5uZXJUZXh0IHx8ICcnLCAvLyBDYWNoZXMgdGV4dCBsaWtlIHRoZSBvcmlnaW5hbFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgICAgZ3JpZC5jaGlsZHJlbi5wdXNoKGNoaWxkT2JqZWN0KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICBnZXRBbGxHcmlkcygpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZ3JpZHM7XG4gICAgfVxuICAgIGdldEdyaWRCeUlkKGlkKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmdyaWRzLmZpbmQoZyA9PiBnLmlkID09PSBpZCk7XG4gICAgfVxuICAgIGdldEVsZW1lbnRzVG9CbHVyKCkge1xuICAgICAgICBjb25zdCBlbGVtZW50cyA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgdGhpcy5ncmlkcykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBncmlkLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgLy8gVXNlIGEgdHlwZSBhc3NlcnRpb24gaGVyZSBiZWNhdXNlIGlzSGlkZGVuIGlzIGEgcnVudGltZSBwcm9wZXJ0eSB3ZSBhZGQuXG4gICAgICAgICAgICAgICAgaWYgKCFjaGlsZC5pc0hpZGRlbiAmJiBjaGlsZC5lbGVtZW50ICYmIGRvY3VtZW50LmJvZHkuY29udGFpbnMoY2hpbGQuZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudHMucHVzaChjaGlsZCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBlbGVtZW50cztcbiAgICB9XG4gICAgZ2V0RWxlbWVudHNUb0hpZGUoZ3JpZEluc3RydWN0aW9ucykge1xuICAgICAgICBjb25zdCBlbGVtZW50cyA9IFtdO1xuICAgICAgICBmb3IgKGNvbnN0IGluc3RydWN0aW9uIG9mIGdyaWRJbnN0cnVjdGlvbnMpIHtcbiAgICAgICAgICAgIGZvciAoY29uc3QgW2dyaWRJZCwgY2hpbGRJZHNdIG9mIE9iamVjdC5lbnRyaWVzKGluc3RydWN0aW9uKSkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGdyaWQgPSB0aGlzLmdldEdyaWRCeUlkKGdyaWRJZCk7XG4gICAgICAgICAgICAgICAgaWYgKCFncmlkKVxuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICBmb3IgKGNvbnN0IGNoaWxkSWQgb2YgY2hpbGRJZHMpIHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY2hpbGQgPSBncmlkLmNoaWxkcmVuLmZpbmQoYyA9PiBjLmlkID09PSBjaGlsZElkKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGNoaWxkICYmIGNoaWxkLmVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGVsZW1lbnRzLnB1c2goeyBpZDogY2hpbGQuaWQsIGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnQgfSk7XG4gICAgICAgICAgICAgICAgICAgICAgICBjaGlsZC5pc0hpZGRlbiA9IHRydWU7IC8vIEFkZCBydW50aW1lIHByb3BlcnR5XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGVsZW1lbnRzO1xuICAgIH1cbiAgICBwYWNrYWdlR3JpZHNGb3JBbmFseXNpcyhncmlkc1RvUGFja2FnZSkge1xuICAgICAgICBjb25zdCBncmlkRGF0YUl0ZW1zID0gZ3JpZHNUb1BhY2thZ2UubWFwKGdyaWQgPT4gKHtcbiAgICAgICAgICAgIGlkOiBncmlkLmlkLFxuICAgICAgICAgICAgY2hpbGRyZW46IGdyaWQuY2hpbGRyZW4ubWFwKGNoaWxkID0+ICh7XG4gICAgICAgICAgICAgICAgaWQ6IGNoaWxkLmlkLFxuICAgICAgICAgICAgICAgIHRleHQ6IGNoaWxkLnRleHQsXG4gICAgICAgICAgICB9KSksXG4gICAgICAgIH0pKTtcbiAgICAgICAgcmV0dXJuIHsgZ3JpZHM6IGdyaWREYXRhSXRlbXMgfTtcbiAgICB9XG4gICAgcmVzZXQoKSB7XG4gICAgICAgIHRoaXMuZ3JpZHMgPSBbXTtcbiAgICAgICAgdGhpcy5ncmlkSW5kZXggPSAwO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L21lc3NhZ2luZy9NZXNzYWdlSGFuZGxlci50c1xuaW1wb3J0IHsgTUVTU0FHRV9UWVBFUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuLyoqXG4gKiBIYW5kbGVzIGFsbCBtZXNzYWdlIGNvbW11bmljYXRpb24gZm9yIHRoZSBjb250ZW50IHNjcmlwdCxcbiAqIGJvdGggc2VuZGluZyBtZXNzYWdlcyB0byB0aGUgYmFja2dyb3VuZCBhbmQgcmVjZWl2aW5nIGNvbW1hbmRzIGZyb20gaXQuXG4gKi9cbmV4cG9ydCBjbGFzcyBNZXNzYWdlSGFuZGxlciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuc2V0dXBNZXNzYWdlTGlzdGVuZXIoKTtcbiAgICB9XG4gICAgYXN5bmMgc2VuZEdyaWRGb3JBbmFseXNpcyhncmlkU3RydWN0dXJlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICByZXR1cm4gYXdhaXQgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuQU5BTFlaRV9HUklEX1NUUlVDVFVSRSxcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oXCJDb3VsZCBub3Qgc2VuZCBncmlkIGZvciBhbmFseXNpcy4gQmFja2dyb3VuZCBtYXkgbm90IGJlIHJlYWR5LlwiLCBlcnJvcik7XG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgfVxuICAgIH1cbiAgICBzZXR1cE1lc3NhZ2VMaXN0ZW5lcigpIHtcbiAgICAgICAgY2hyb21lLnJ1bnRpbWUub25NZXNzYWdlLmFkZExpc3RlbmVyKChtZXNzYWdlLCBzZW5kZXIsIHNlbmRSZXNwb25zZSkgPT4ge1xuICAgICAgICAgICAgc3dpdGNoIChtZXNzYWdlLnR5cGUpIHtcbiAgICAgICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuSElERV9HUklEX0NISUxEUkVOOlxuICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5vbkhpZGVHcmlkQ2hpbGRyZW4gJiYgQXJyYXkuaXNBcnJheShtZXNzYWdlLmVsZW1lbnRJZHMpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLm9uSGlkZUdyaWRDaGlsZHJlbihtZXNzYWdlLmVsZW1lbnRJZHMpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5FTkFCTEU6XG4gICAgICAgICAgICAgICAgICAgIGlmICh0aGlzLm9uVG9nZ2xlRXh0ZW5zaW9uKVxuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5vblRvZ2dsZUV4dGVuc2lvbih7IGVuYWJsZWQ6IHRydWUgfSk7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5ESVNBQkxFOlxuICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5vblRvZ2dsZUV4dGVuc2lvbilcbiAgICAgICAgICAgICAgICAgICAgICAgIHRoaXMub25Ub2dnbGVFeHRlbnNpb24oeyBlbmFibGVkOiBmYWxzZSB9KTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSAnVVJMX0NIQU5HRUQnOiAvLyBNYXRjaGVzIHRoZSB0eXBlIGZyb20gVGFiTWFuYWdlclxuICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5vblVybENoYW5nZWQgJiYgdHlwZW9mIG1lc3NhZ2UudXJsID09PSAnc3RyaW5nJykge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5vblVybENoYW5nZWQobWVzc2FnZS51cmwpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIHRydWU7IC8vIEtlZXAgY2hhbm5lbCBvcGVuIGZvciBwb3RlbnRpYWwgYXN5bmMgcmVzcG9uc2VzXG4gICAgICAgIH0pO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L3VpL0VsZW1lbnRFZmZlY3RzLnRzXG5jb25zdCBDU1NfQ0xBU1NFUyA9IHtcbiAgICBCTFVSUkVEOiAndG9wYXotZWxlbWVudC1ibHVycmVkJyxcbiAgICBDT0xMQVBTRUQ6ICd0b3Bhei1jb2xsYXBzZWQtZWxlbWVudCdcbn07XG5jb25zdCBEQVRBX0FUVFJJQlVURVMgPSB7XG4gICAgQkxVUl9JRDogXCJkYXRhLXRvcGF6LWJsdXItaWRcIixcbiAgICBTVEFURTogXCJkYXRhLXRvcGF6LXN0YXRlXCJcbn07XG5jb25zdCBFTEVNRU5UX1NUQVRFUyA9IHtcbiAgICBISURERU46IFwiaGlkZGVuXCIsXG4gICAgRkxBR0dFRDogXCJmbGFnZ2VkXCJcbn07XG5leHBvcnQgY2xhc3MgRWxlbWVudEVmZmVjdHMge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmVsZW1lbnRTdGF0ZXMgPSBuZXcgV2Vha01hcCgpO1xuICAgIH1cbiAgICBibHVyRWxlbWVudHMoZWxlbWVudHMpIHtcbiAgICAgICAgbGV0IHN1Y2Nlc3NDb3VudCA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgeyBpZCwgZWxlbWVudCB9IG9mIGVsZW1lbnRzKSB7XG4gICAgICAgICAgICBpZiAoIWVsZW1lbnQgfHwgIWRvY3VtZW50LmJvZHkuY29udGFpbnMoZWxlbWVudCkgfHwgZWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoQ1NTX0NMQVNTRVMuQkxVUlJFRCkpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsZW1lbnQuY2xhc3NMaXN0LmFkZChDU1NfQ0xBU1NFUy5CTFVSUkVEKTtcbiAgICAgICAgICAgIGVsZW1lbnQuc2V0QXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5CTFVSX0lELCBpZCk7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpO1xuICAgICAgICAgICAgc3RhdGUuYmx1cnJlZCA9IHRydWU7XG4gICAgICAgICAgICBzdGF0ZS5ibHVySWQgPSBpZDtcbiAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgICAgIHN1Y2Nlc3NDb3VudCsrO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBzdWNjZXNzQ291bnQ7XG4gICAgfVxuICAgIGNsZWFyQWxsQmx1cnMoKSB7XG4gICAgICAgIGNvbnN0IGJsdXJyZWRFbGVtZW50cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoYC4ke0NTU19DTEFTU0VTLkJMVVJSRUR9YCk7XG4gICAgICAgIGJsdXJyZWRFbGVtZW50cy5mb3JFYWNoKGVsZW1lbnQgPT4ge1xuICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLkJMVVJSRUQpO1xuICAgICAgICAgICAgZWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLkJMVVJfSUQpO1xuICAgICAgICAgICAgLy8gQWxzbyB1cGRhdGUgV2Vha01hcCBzdGF0ZVxuICAgICAgICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLmdldEVsZW1lbnRTdGF0ZShlbGVtZW50KTtcbiAgICAgICAgICAgIGRlbGV0ZSBzdGF0ZS5ibHVycmVkO1xuICAgICAgICAgICAgZGVsZXRlIHN0YXRlLmJsdXJJZDtcbiAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGhpZGVFbGVtZW50cyhlbGVtZW50cywgbWV0aG9kKSB7XG4gICAgICAgIGxldCBzdWNjZXNzQ291bnQgPSAwO1xuICAgICAgICBmb3IgKGNvbnN0IHsgaWQsIGVsZW1lbnQgfSBvZiBlbGVtZW50cykge1xuICAgICAgICAgICAgaWYgKCFlbGVtZW50IHx8ICFkb2N1bWVudC5ib2R5LmNvbnRhaW5zKGVsZW1lbnQpKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgLy8gVW5ibHVyIGZpcnN0XG4gICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoQ1NTX0NMQVNTRVMuQkxVUlJFRCk7XG4gICAgICAgICAgICBlbGVtZW50LnJlbW92ZUF0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuQkxVUl9JRCk7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpO1xuICAgICAgICAgICAgc3RhdGUuaGlkZGVuID0gdHJ1ZTtcbiAgICAgICAgICAgIHN0YXRlLmhpZGluZ01ldGhvZCA9IG1ldGhvZDtcbiAgICAgICAgICAgIHN0YXRlLmVsZW1lbnRJZCA9IGlkO1xuICAgICAgICAgICAgZWxlbWVudC5zZXRBdHRyaWJ1dGUoREFUQV9BVFRSSUJVVEVTLlNUQVRFLCBFTEVNRU5UX1NUQVRFUy5ISURERU4pO1xuICAgICAgICAgICAgc3dpdGNoIChtZXRob2QpIHtcbiAgICAgICAgICAgICAgICBjYXNlICdoZWlnaHQnOlxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5hZGQoQ1NTX0NMQVNTRVMuQ09MTEFQU0VEKTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSAnZGlzcGxheSc6XG4gICAgICAgICAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSAnaGlnaGxpZ2h0aW5nJzpcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5vdXRsaW5lID0gXCIzcHggc29saWQgcmVkXCI7XG4gICAgICAgICAgICAgICAgICAgIHN0YXRlLmZsYWdnZWQgPSB0cnVlOyAvLyBIaWdobGlnaHRpbmcgd2FzIGZvciBmbGFnZ2luZ1xuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LnNldEF0dHJpYnV0ZShEQVRBX0FUVFJJQlVURVMuU1RBVEUsIEVMRU1FTlRfU1RBVEVTLkZMQUdHRUQpO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuc2V0RWxlbWVudFN0YXRlKGVsZW1lbnQsIHN0YXRlKTtcbiAgICAgICAgICAgIHN1Y2Nlc3NDb3VudCsrO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBzdWNjZXNzQ291bnQ7XG4gICAgfVxuICAgIHJlc3RvcmVBbGxFbGVtZW50cygpIHtcbiAgICAgICAgY29uc3QgYWZmZWN0ZWRFbGVtZW50cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoYFske0RBVEFfQVRUUklCVVRFUy5TVEFURX1dYCk7XG4gICAgICAgIGFmZmVjdGVkRWxlbWVudHMuZm9yRWFjaChlbCA9PiB7XG4gICAgICAgICAgICBjb25zdCBlbGVtZW50ID0gZWw7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZ2V0RWxlbWVudFN0YXRlKGVsZW1lbnQpO1xuICAgICAgICAgICAgaWYgKHN0YXRlLmhpZGluZ01ldGhvZCA9PT0gJ2hlaWdodCcpXG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKENTU19DTEFTU0VTLkNPTExBUFNFRCk7XG4gICAgICAgICAgICBpZiAoc3RhdGUuaGlkaW5nTWV0aG9kID09PSAnZGlzcGxheScpXG4gICAgICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5kaXNwbGF5ID0gJyc7XG4gICAgICAgICAgICBpZiAoc3RhdGUuaGlkaW5nTWV0aG9kID09PSAnaGlnaGxpZ2h0aW5nJylcbiAgICAgICAgICAgICAgICBlbGVtZW50LnN0eWxlLm91dGxpbmUgPSAnJztcbiAgICAgICAgICAgIGVsZW1lbnQucmVtb3ZlQXR0cmlidXRlKERBVEFfQVRUUklCVVRFUy5TVEFURSk7XG4gICAgICAgICAgICB0aGlzLmVsZW1lbnRTdGF0ZXMuZGVsZXRlKGVsZW1lbnQpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5jbGVhckFsbEJsdXJzKCk7XG4gICAgfVxuICAgIGdldEVsZW1lbnRTdGF0ZShlbGVtZW50KSB7XG4gICAgICAgIC8vIEVuc3VyZSBhIG5ldyBvYmplY3QgaXMgY3JlYXRlZCBpZiBvbmUgZG9lc24ndCBleGlzdFxuICAgICAgICBpZiAoIXRoaXMuZWxlbWVudFN0YXRlcy5oYXMoZWxlbWVudCkpIHtcbiAgICAgICAgICAgIHRoaXMuZWxlbWVudFN0YXRlcy5zZXQoZWxlbWVudCwge30pO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLmVsZW1lbnRTdGF0ZXMuZ2V0KGVsZW1lbnQpO1xuICAgIH1cbiAgICBzZXRFbGVtZW50U3RhdGUoZWxlbWVudCwgc3RhdGUpIHtcbiAgICAgICAgdGhpcy5lbGVtZW50U3RhdGVzLnNldChlbGVtZW50LCBzdGF0ZSk7XG4gICAgfVxufVxuIiwiLy8gLS0tIE1lc3NhZ2UgVHlwZXMgLS0tXG5leHBvcnQgY29uc3QgTUVTU0FHRV9UWVBFUyA9IHtcbiAgICBFWFRFTlNJT05fVE9HR0xFRDogXCJFWFRFTlNJT05fVE9HR0xFRFwiLFxuICAgIEFOQUxZWkVfR1JJRF9TVFJVQ1RVUkU6IFwiQU5BTFlaRV9HUklEX1NUUlVDVFVSRVwiLFxuICAgIEhJREVfR1JJRF9DSElMRFJFTjogXCJISURFX0dSSURfQ0hJTERSRU5cIixcbiAgICAvLyBUaGVzZSBtZXNzYWdlIHR5cGVzIHJlZmxlY3QgdGhlIFwiU2ltcGxlIE1vZGVcIiBhYnN0cmFjdGlvblxuICAgIEdFVF9TSVRFX1NFVFRJTkdTOiBcIkdFVF9TSVRFX1NFVFRJTkdTXCIsXG4gICAgVVBEQVRFX0NVU1RPTV9MSVNUUzogXCJVUERBVEVfQ1VTVE9NX0xJU1RTXCIsXG4gICAgRElTQUJMRTogXCJESVNBQkxFXCIsXG4gICAgRU5BQkxFOiBcIkVOQUJMRVwiLFxufTtcbmV4cG9ydCBjb25zdCBDT05URU5UX0VWRU5UUyA9IHtcbiAgICBET01fTVVUQVRFRDogJ2NvbnRlbnQ6ZG9tLW11dGF0ZWQnLFxufTtcbi8vIC0tLSBTdG9yYWdlIEtleXMgLS0tXG5leHBvcnQgY29uc3QgU1RPUkFHRV9LRVlTID0ge1xuICAgIEVYVEVOU0lPTl9FTkFCTEVEOiBcInRvcGF6X2V4dGVuc2lvbkVuYWJsZWRcIixcbiAgICBQUk9GSUxFUzogXCJ0b3Bhel9wcm9maWxlc1wiLCAvLyBXZSBrZWVwIHN0b3JpbmcgcHJvZmlsZXNcbn07XG4vLyAtLS0gRGVmYXVsdCBQcm9maWxlcyAtLS1cbi8vIFRoaXMgY29uc3RhbnQgYmVjb21lcyB0aGUgYmx1ZXByaW50IGZvciB0aGUgaW5pdGlhbCBzdGF0ZS5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1BST0ZJTEVTID0gW1xuICAgIHtcbiAgICAgICAgcHJvZmlsZU5hbWU6IFwiWW91VHViZSBEZWZhdWx0XCIsXG4gICAgICAgIGlzRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgaXNEZWZhdWx0OiB0cnVlLFxuICAgICAgICB3aGl0ZWxpc3RUYWdzOiBbXSxcbiAgICAgICAgYmxhY2tsaXN0VGFnczogW1wiY2xpY2tiYWl0XCIsIFwic2hvcnRzXCIsIFwieW91dHViZSBzaG9ydHNcIiwgXCJkcmFtYVwiLCBcInByYW5rc1wiXSxcbiAgICAgICAgY3VzdG9tV2hpdGVsaXN0OiBbXSxcbiAgICAgICAgY3VzdG9tQmxhY2tsaXN0OiBbXSxcbiAgICAgICAgYWxsb3dlZFdlYnNpdGVzOiBbXCJ5b3V0dWJlLmNvbVwiXSxcbiAgICB9LFxuICAgIC8vIC4uLiBvdGhlciBkZWZhdWx0IHByb2ZpbGVzIGZvciB0d2l0dGVyLCBsaW5rZWRpbiwgZXRjLlxuXTtcbmV4cG9ydCBjb25zdCBIQVJEQ09ERURfVEFHU19UT19JR05PUkUgPSBuZXcgU2V0KFtcbiAgICBcIlNDUklQVFwiLCBcIlNUWUxFXCIsIFwiTElOS1wiLCBcIk5PU0NSSVBUXCIsIFwiTUVUQVwiLCBcIlRJVExFXCJcbl0pO1xuZXhwb3J0IGNvbnN0IFNJTVBMRV9DT05URU5UX1RBR1MgPSBuZXcgU2V0KFtcbiAgICBcIlBcIiwgXCJTUEFOXCIsIFwiQVwiLCBcIkxJXCIsIFwiSDFcIiwgXCJIMlwiLCBcIkgzXCIsIFwiSDRcIiwgXCJINVwiLCBcIkg2XCIsXG4gICAgXCJFTVwiLCBcIlNUUk9OR1wiLCBcIklcIiwgXCJCXCIsIFwiVVwiLCBcIlNVQlwiLCBcIlNVUFwiLCBcIkNPREVcIiwgXCJJTUdcIlxuXSk7XG4iLCIvLyBUaGUgbW9kdWxlIGNhY2hlXG52YXIgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fID0ge307XG5cbi8vIFRoZSByZXF1aXJlIGZ1bmN0aW9uXG5mdW5jdGlvbiBfX3dlYnBhY2tfcmVxdWlyZV9fKG1vZHVsZUlkKSB7XG5cdC8vIENoZWNrIGlmIG1vZHVsZSBpcyBpbiBjYWNoZVxuXHR2YXIgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdHZhciBtb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdID0ge1xuXHRcdC8vIG5vIG1vZHVsZS5pZCBuZWVkZWRcblx0XHQvLyBubyBtb2R1bGUubG9hZGVkIG5lZWRlZFxuXHRcdGV4cG9ydHM6IHt9XG5cdH07XG5cblx0Ly8gRXhlY3V0ZSB0aGUgbW9kdWxlIGZ1bmN0aW9uXG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZGVmaW5lIGdldHRlciBmdW5jdGlvbnMgZm9yIGhhcm1vbnkgZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5kID0gKGV4cG9ydHMsIGRlZmluaXRpb24pID0+IHtcblx0Zm9yKHZhciBrZXkgaW4gZGVmaW5pdGlvbikge1xuXHRcdGlmKF9fd2VicGFja19yZXF1aXJlX18ubyhkZWZpbml0aW9uLCBrZXkpICYmICFfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZXhwb3J0cywga2V5KSkge1xuXHRcdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIGtleSwgeyBlbnVtZXJhYmxlOiB0cnVlLCBnZXQ6IGRlZmluaXRpb25ba2V5XSB9KTtcblx0XHR9XG5cdH1cbn07IiwiX193ZWJwYWNrX3JlcXVpcmVfXy5vID0gKG9iaiwgcHJvcCkgPT4gKE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChvYmosIHByb3ApKSIsIi8vIGRlZmluZSBfX2VzTW9kdWxlIG9uIGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uciA9IChleHBvcnRzKSA9PiB7XG5cdGlmKHR5cGVvZiBTeW1ib2wgIT09ICd1bmRlZmluZWQnICYmIFN5bWJvbC50b1N0cmluZ1RhZykge1xuXHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBTeW1ib2wudG9TdHJpbmdUYWcsIHsgdmFsdWU6ICdNb2R1bGUnIH0pO1xuXHR9XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsIi8vIHNyYy9jb250ZW50L2luZGV4LnRzXG5pbXBvcnQgeyBFeHRlbnNpb25Db250cm9sbGVyIH0gZnJvbSBcIi4vY29yZS9FeHRlbnNpb25Db250cm9sbGVyXCI7XG5jb25zdCBjb250cm9sbGVyID0gbmV3IEV4dGVuc2lvbkNvbnRyb2xsZXIoKTtcbi8vIFVzZSB0aGUgRE9NQ29udGVudExvYWRlZCBldmVudCB0byBraWNrIG9mZiB0aGUgZnVsbCBpbml0aWFsaXphdGlvbixcbi8vIHdoaWNoIG5vdyBpbmNsdWRlcyBsb2FkaW5nIHRoZSBjb25maWd1cmF0aW9uLlxuaWYgKGRvY3VtZW50LnJlYWR5U3RhdGUgPT09ICdsb2FkaW5nJykge1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiBjb250cm9sbGVyLmluaXRpYWxpemUoKSk7XG59XG5lbHNlIHtcbiAgICBjb250cm9sbGVyLmluaXRpYWxpemUoKTtcbn1cbiJdLCJuYW1lcyI6W10sInNvdXJjZVJvb3QiOiIifQ==