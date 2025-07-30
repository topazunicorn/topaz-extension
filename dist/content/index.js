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
        this.currentlyAnalyzedIds = new Set();
        this.isEnabled = false;
        this.eventBus = new _EventBus__WEBPACK_IMPORTED_MODULE_0__.EventBus();
        this.configManager = new _ConfigManager__WEBPACK_IMPORTED_MODULE_1__.ConfigManager();
        this.gridDetector = new _detection_GridDetector__WEBPACK_IMPORTED_MODULE_2__.GridDetector();
        this.gridManager = new _detection_GridManager__WEBPACK_IMPORTED_MODULE_3__.GridManager(this.gridDetector);
        this.contentFingerprint = new _detection_ContentFingerprint__WEBPACK_IMPORTED_MODULE_4__.ContentFingerprint();
        this.domObserver = new _detection_DOMObserver__WEBPACK_IMPORTED_MODULE_5__.DOMObserver(this.eventBus);
        this.messageHandler = new _messaging_MessageHandler__WEBPACK_IMPORTED_MODULE_6__.MessageHandler();
        this.elementEffects = new _ui_ElementEffects__WEBPACK_IMPORTED_MODULE_7__.ElementEffects();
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
        this.gridDetector.setTagsToIgnore(tagsToIgnore);
        this.analyzeInitialPageContent();
        this.domObserver.start();
    }
    disable() {
        if (!this.isEnabled)
            return;
        this.isEnabled = false;
        console.log("Content script disabled. Stopping observers and restoring elements.");
        this.domObserver.stop();
        this.elementEffects.restoreAll();
    }
    setupMessageHandlers() {
        this.messageHandler.onToggleExtension = (data) => {
            data.enabled ? this.enable() : this.disable();
        };
        this.messageHandler.onHideGridChildren = (elementIdsToHide) => {
            if (!this.isEnabled)
                return;
            const hidingMethod = this.configManager.getHidingMethod();
            const hiddenCount = this.elementEffects.hideElementsByIds(elementIdsToHide, this.gridManager, hidingMethod);
            const allAnalyzedIds = Array.from(this.currentlyAnalyzedIds);
            const allowedElementIds = allAnalyzedIds.filter(id => !elementIdsToHide.includes(id));
            this.elementEffects.unblurElements(allowedElementIds);
            this.currentlyAnalyzedIds.clear();
            console.log(`Successfully hid ${hiddenCount} elements using method: ${hidingMethod}.`);
        };
    }
    setupEventListeners() {
        this.eventBus.on(_shared_constants__WEBPACK_IMPORTED_MODULE_8__.CONTENT_EVENTS.DOM_MUTATED, (payload) => {
            console.log('DOM Mutation detected. Analyzing new content...');
            this.runAnalysisPipeline();
        });
    }
    runAnalysisPipeline() {
        if (!this.isEnabled)
            return;
        this.gridManager.updateAndDiscoverGrids();
        const allTrackedGrids = this.gridManager.getAllTrackedGrids();
        if (allTrackedGrids.length === 0)
            return;
        const childrenToSend = [];
        for (const grid of allTrackedGrids) {
            for (const child of grid.children) {
                if (!child.element)
                    continue;
                const { isNew, fingerprint } = this.contentFingerprint.check(child.element);
                if (isNew) {
                    childrenToSend.push(child);
                    this.contentFingerprint.add(fingerprint);
                }
            }
        }
        if (childrenToSend.length === 0)
            return;
        console.log(`Blurring ${childrenToSend.length} new elements pending analysis.`);
        this.elementEffects.blurElements(childrenToSend);
        childrenToSend.forEach(child => this.currentlyAnalyzedIds.add(child.id));
        const gridsToPackageMap = new Map();
        for (const child of childrenToSend) {
            const gridId = child.id.split('c')[0];
            if (!gridsToPackageMap.has(gridId)) {
                const originalGrid = allTrackedGrids.find(g => g.id === gridId);
                if (originalGrid) {
                    gridsToPackageMap.set(gridId, { id: gridId, element: originalGrid.element, children: [] });
                }
            }
            gridsToPackageMap.get(gridId)?.children.push(child);
        }
        const gridsToPackage = Array.from(gridsToPackageMap.values());
        const finalStructure = this.gridManager.packageGridsForAnalysis(gridsToPackage);
        this.messageHandler.sendGridForAnalysis(finalStructure);
    }
    analyzeInitialPageContent() {
        console.log('Analyzing initial page content...');
        this.runAnalysisPipeline();
        console.log("Initial analysis complete. Observer is now active for future changes.");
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
    constructor(minTextLength = 10) {
        this.createShingles = (text, size) => {
            const words = text.split(' ');
            if (words.length < size)
                return [text];
            const shingles = [];
            for (let i = 0; i <= words.length - size; i++) {
                shingles.push(words.slice(i, i + size).join(' '));
            }
            return shingles;
        };
        this.hash64 = (str) => {
            const h1 = this.hash32(str, 0x9747b28c);
            const h2 = this.hash32(str, 0x7ed558cc);
            return (BigInt(h1) << 32n) | BigInt(h2);
        };
        this.hash32 = (str, seed = 0) => {
            let h = seed;
            for (let i = 0; i < str.length; i++) {
                h = Math.imul(h ^ str.charCodeAt(i), 2654435761);
            }
            return (h ^ h >>> 16) >>> 0;
        };
        this.seenFingerprints = new Set();
        this.deletedFingerprints = new Set();
        this.minTextLength = minTextLength;
    }
    /**
     * Checks if an element's content is new or has been seen before.
     * @param element The element to check.
     * @returns A FingerprintCheckResult.
     */
    check(element) {
        const text = (element.innerText || element.textContent || '').trim();
        if (text.length < this.minTextLength) {
            return { isNew: false, fingerprint: '' }; // Ignore short content
        }
        const fingerprint = this.generateSimhash(text);
        if (this.seenFingerprints.has(fingerprint)) {
            return { isNew: false, fingerprint };
        }
        return { isNew: true, fingerprint };
    }
    /**
     * Adds a fingerprint to the set of seen content.
     * @param fingerprint The fingerprint to add.
     */
    add(fingerprint) {
        if (fingerprint) {
            this.seenFingerprints.add(fingerprint);
        }
    }
    // --- Hashing and Fingerprinting Logic (simplified for brevity, but functional) ---
    generateSimhash(text) {
        const normalized = text.toLowerCase().replace(/\s+/g, ' ');
        const shingles = this.createShingles(normalized, 2);
        const bitCounts = new Array(64).fill(0);
        for (const shingle of shingles) {
            const hash = this.hash64(shingle);
            for (let i = 0; i < 64; i++) {
                bitCounts[i] += (hash >> BigInt(i)) & 1n ? 1 : -1;
            }
        }
        let fingerprint = 0n;
        for (let i = 0; i < 64; i++) {
            if (bitCounts[i] > 0) {
                fingerprint |= (1n << BigInt(i));
            }
        }
        return fingerprint.toString(16).padStart(16, '0');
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

/**
 * Observes the DOM for changes, throttles them for performance,
 * and emits a single event with a batch of mutations.
 */
class DOMObserver {
    /**
     * @param eventBus The EventBus instance to emit events on.
     * @param throttleDelay The delay in milliseconds to batch mutations. Defaults to 100ms.
     */
    constructor(eventBus, throttleDelay = 100) {
        this.eventBus = eventBus;
        this.throttleDelay = throttleDelay;
        this.observer = null;
        this.isObserving = false;
        this.mutationsBuffer = [];
        this.throttleTimeoutId = null;
        this.handleMutations = this.handleMutations.bind(this);
        this.processMutations = this.processMutations.bind(this);
    }
    /**
     * Starts observing the document body for changes.
     */
    start() {
        if (this.isObserving || typeof document === 'undefined' || !document.body) {
            return;
        }
        this.observer = new MutationObserver(this.handleMutations);
        this.observer.observe(document.body, {
            childList: true,
            subtree: true,
        });
        this.isObserving = true;
    }
    /**
     * Stops observing the DOM and clears any pending mutations.
     */
    stop() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        if (this.throttleTimeoutId) {
            clearTimeout(this.throttleTimeoutId);
            this.throttleTimeoutId = null;
        }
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
        return mutations.map(mutation => ({
            type: mutation.type,
            target: mutation.target,
            addedNodes: Array.from(mutation.addedNodes),
            removedNodes: Array.from(mutation.removedNodes),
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
// src/content/detection/GridManager.ts
class GridManager {
    constructor(gridDetector) {
        this.grids = [];
        this.gridIndex = 0;
        this.gridDetector = gridDetector;
    }
    /**
     * Scans the DOM for grid containers, updating existing ones with new children
     * and adding any newly discovered containers to the internal tracking list.
     */
    updateAndDiscoverGrids() {
        const gridElements = this.gridDetector.findAllGridContainers();
        for (const gridElement of gridElements) {
            const existingGrid = this.grids.find(g => g.element === gridElement);
            if (existingGrid) {
                this.updateGridChildren(existingGrid);
            }
            else {
                this.addGrid(gridElement);
            }
        }
    }
    /**
     * Returns the complete list of all grids currently being tracked by the manager.
     * @returns An array of all tracked GridObjects.
     */
    getAllTrackedGrids() {
        return this.grids;
    }
    /**
     * Packages a given set of grid objects into the standardized GridStructure format.
     * @returns A GridStructure object ready to be sent for analysis.
     */
    packageGridsForAnalysis(gridsToPackage) {
        const gridDataItems = gridsToPackage.map(grid => ({
            id: grid.id,
            children: grid.children.map(child => ({
                id: child.id,
                // The text is already cached on the child object.
                text: child.text || '',
            })),
        }));
        return { grids: gridDataItems };
    }
    /**
     * Finds and returns a specific child HTMLElement given its unique ID.
     * @param elementId The ID of the element to find.
     * @returns The HTMLElement if found, otherwise null.
     */
    getChildElementById(elementId) {
        for (const grid of this.grids) {
            const foundChild = grid.children.find(child => child.id === elementId);
            if (foundChild && foundChild.element) {
                return foundChild.element;
            }
        }
        return null;
    }
    addGrid(gridElement) {
        const gridId = `g${++this.gridIndex}`;
        const gridObject = {
            id: gridId,
            element: gridElement,
            children: []
        };
        this.updateGridChildren(gridObject);
        this.grids.push(gridObject);
    }
    updateGridChildren(grid) {
        const validChildrenElements = this.gridDetector.getValidGridChildren(grid.element);
        let maxChildIndex = grid.children.reduce((max, child) => {
            const match = child.id.match(/c(\d+)$/);
            return match ? Math.max(max, parseInt(match[1], 10)) : max;
        }, -1);
        for (const childElement of validChildrenElements) {
            const isAlreadyTracked = grid.children.some(c => c.element === childElement);
            if (!isAlreadyTracked) {
                maxChildIndex++;
                // Revert to the original GridChild type, which includes the 'text' property.
                const childObject = {
                    id: `${grid.id}c${maxChildIndex}`,
                    element: childElement,
                    text: childElement.innerText || '' // Cache the text at time of discovery
                };
                grid.children.push(childObject);
            }
        }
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
    /**
     * Sends the packaged grid structure to the background script for analysis.
     */
    async sendGridForAnalysis(gridStructure) {
        try {
            const response = await chrome.runtime.sendMessage({
                type: _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
                gridStructure,
            });
            return response;
        }
        catch (error) {
            // This can happen if the background script is not ready, which is normal on install/update.
            console.warn("Could not send grid for analysis. Background may not be ready.", error);
            return null;
        }
    }
    /**
     * Listens for incoming commands from the background script.
     */
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.HIDE_GRID_CHILDREN:
                    if (this.onHideGridChildren && Array.isArray(message.elementIds)) {
                        this.onHideGridChildren(message.elementIds);
                    }
                    break;
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.ENABLE:
                    if (this.onToggleExtension) {
                        this.onToggleExtension({ enabled: true });
                    }
                    break;
                case _shared_constants__WEBPACK_IMPORTED_MODULE_0__.MESSAGE_TYPES.DISABLE:
                    if (this.onToggleExtension) {
                        this.onToggleExtension({ enabled: false });
                    }
                    break;
            }
            // Return true to indicate you might send a response asynchronously (good practice)
            return true;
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
class ElementEffects {
    constructor() {
        this.BLUR_CSS_CLASS = 'topaz-element-blurred';
        this.METHOD_TO_CLASS = {
            display: 'topaz-hidden-display',
            height: 'topaz-hidden-height',
            highlighting: 'topaz-highlighted-element',
        };
        this.affectedElements = new Map();
    }
    blurElements(children) {
        for (const child of children) {
            if (child.element && !this.affectedElements.has(child.id)) {
                child.element.classList.add(this.BLUR_CSS_CLASS);
                this.affectedElements.set(child.id, { element: child.element, method: 'blur' });
            }
        }
    }
    unblurElements(elementIds) {
        for (const id of elementIds) {
            const state = this.affectedElements.get(id);
            if (state && state.method === 'blur') {
                state.element.classList.remove(this.BLUR_CSS_CLASS);
                this.affectedElements.delete(id);
            }
        }
    }
    hideElementsByIds(elementIds, gridManager, method) {
        let affectedCount = 0;
        const cssClass = this.METHOD_TO_CLASS[method];
        for (const id of elementIds) {
            const element = gridManager.getChildElementById(id);
            if (element) {
                element.classList.remove(this.BLUR_CSS_CLASS);
                element.classList.add(cssClass);
                this.affectedElements.set(id, { element, method });
                affectedCount++;
            }
        }
        return affectedCount;
    }
    restoreAll() {
        for (const [id, state] of this.affectedElements.entries()) {
            if (document.body.contains(state.element)) {
                const classToRemove = state.method === 'blur'
                    ? this.BLUR_CSS_CLASS
                    : this.METHOD_TO_CLASS[state.method];
                state.element.classList.remove(classToRemove);
            }
        }
        this.affectedElements.clear();
    }
    hideElementsBySelector(selectors, method) {
        if (!selectors || selectors.length === 0)
            return 0;
        let affectedCount = 0;
        const cssClass = this.METHOD_TO_CLASS[method];
        const uniqueElementsToHide = new Set();
        for (const selector of selectors) {
            try {
                document.querySelectorAll(selector).forEach(el => uniqueElementsToHide.add(el));
            }
            catch (e) {
                console.warn(`ElementEffects: Invalid selector: "${selector}"`);
            }
        }
        for (const element of uniqueElementsToHide) {
            let elementId = element.dataset.topazCollapseId;
            if (!elementId) {
                elementId = `topaz-collapse-${Math.random().toString(36).substr(2, 9)}`;
                element.dataset.topazCollapseId = elementId;
            }
            if (this.affectedElements.has(elementId))
                continue;
            element.classList.add(cssClass);
            this.affectedElements.set(elementId, { element, method });
            affectedCount++;
        }
        return affectedCount;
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QjtBQUMxQztBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBIiwic291cmNlcyI6WyJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvY29yZS9Db25maWdNYW5hZ2VyLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2NvcmUvRXZlbnRCdXMudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvY29yZS9FeHRlbnNpb25Db250cm9sbGVyLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2RldGVjdGlvbi9Db250ZW50RmluZ2VycHJpbnQudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvZGV0ZWN0aW9uL0RPTU9ic2VydmVyLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L2RldGVjdGlvbi9HcmlkRGV0ZWN0b3IudHMiLCJ3ZWJwYWNrOi8vLy4vc3JjL2NvbnRlbnQvZGV0ZWN0aW9uL0dyaWRNYW5hZ2VyLnRzIiwid2VicGFjazovLy8uL3NyYy9jb250ZW50L21lc3NhZ2luZy9NZXNzYWdlSGFuZGxlci50cyIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC91aS9FbGVtZW50RWZmZWN0cy50cyIsIndlYnBhY2s6Ly8vLi9zcmMvc2hhcmVkL2NvbnN0YW50cy50cyIsIndlYnBhY2s6Ly8vd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8vL3dlYnBhY2svcnVudGltZS9kZWZpbmUgcHJvcGVydHkgZ2V0dGVycyIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL2hhc093blByb3BlcnR5IHNob3J0aGFuZCIsIndlYnBhY2s6Ly8vd2VicGFjay9ydW50aW1lL21ha2UgbmFtZXNwYWNlIG9iamVjdCIsIndlYnBhY2s6Ly8vLi9zcmMvY29udGVudC9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBzcmMvY29udGVudC9jb3JlL0NvbmZpZ01hbmFnZXIudHNcbi8qKlxuICogTWFuYWdlcyBsb2FkaW5nIGFuZCBhcHBseWluZyBzaXRlLXNwZWNpZmljIGNvbmZpZ3VyYXRpb25zIGZyb20gYSBKU09OIGZpbGUuXG4gKiBJdCBkZXRlcm1pbmVzIHdoaWNoIHNldCBvZiBydWxlcyB0byBhcHBseSBiYXNlZCBvbiB0aGUgY3VycmVudCBwYWdlIFVSTC5cbiAqL1xuZXhwb3J0IGNsYXNzIENvbmZpZ01hbmFnZXIge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLmNvbmZpZ0RhdGEgPSBudWxsO1xuICAgICAgICB0aGlzLmFjdGl2ZUNvbmZpZyA9IG51bGw7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEFzeW5jaHJvbm91c2x5IGxvYWRzIHRoZSBjb25maWd1cmF0aW9uIGRhdGEgZnJvbSB0aGUgYnVuZGxlZCBjb25maWcuanNvbiBmaWxlLlxuICAgICAqIFRoaXMgc2hvdWxkIGJlIGNhbGxlZCBvbmNlIGR1cmluZyBpbml0aWFsaXphdGlvbi5cbiAgICAgKi9cbiAgICBhc3luYyBsb2FkQ29uZmlnKCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgICAgY29uc3QgY29uZmlnVXJsID0gY2hyb21lLnJ1bnRpbWUuZ2V0VVJMKCdjb250ZW50L2NvbmZpZy5qc29uJyk7XG4gICAgICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKGNvbmZpZ1VybCk7XG4gICAgICAgICAgICBpZiAoIXJlc3BvbnNlLm9rKSB7XG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBGYWlsZWQgdG8gZmV0Y2ggY29uZmlnLmpzb246ICR7cmVzcG9uc2Uuc3RhdHVzVGV4dH1gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuY29uZmlnRGF0YSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoXCJDb25maWdNYW5hZ2VyOiBGYWlsZWQgdG8gbG9hZCBjb25maWd1cmF0aW9uLlwiLCBlcnJvcik7XG4gICAgICAgICAgICB0aGlzLmNvbmZpZ0RhdGEgPSB7fTsgLy8gUHJldmVudCBmdXJ0aGVyIGVycm9yc1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFNldHMgdGhlIGFjdGl2ZSBjb25maWd1cmF0aW9uIGJhc2VkIG9uIHRoZSBwcm92aWRlZCBVUkwuXG4gICAgICogSXQgaXRlcmF0ZXMgdGhyb3VnaCB0aGUgbG9hZGVkIGNvbmZpZyBkYXRhIGFuZCBmaW5kcyB0aGUgZmlyc3QgcGF0dGVybiB0aGF0IG1hdGNoZXMuXG4gICAgICogQHBhcmFtIHVybCBUaGUgY3VycmVudCBwYWdlIFVSTC5cbiAgICAgKi9cbiAgICBzZXRBY3RpdmVDb25maWcodXJsKSB7XG4gICAgICAgIGlmICghdGhpcy5jb25maWdEYXRhKSB7XG4gICAgICAgICAgICBjb25zb2xlLndhcm4oXCJDb25maWdNYW5hZ2VyOiBDb25maWd1cmF0aW9uIG5vdCBsb2FkZWQsIGNhbm5vdCBzZXQgYWN0aXZlIGNvbmZpZy5cIik7XG4gICAgICAgICAgICB0aGlzLmFjdGl2ZUNvbmZpZyA9IG51bGw7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgLy8gRmluZCB0aGUgZmlyc3QgY29uZmlndXJhdGlvbiB3aG9zZSByZWdleCBwYXR0ZXJuIG1hdGNoZXMgdGhlIGN1cnJlbnQgVVJMLlxuICAgICAgICBmb3IgKGNvbnN0IGtleSBpbiB0aGlzLmNvbmZpZ0RhdGEpIHtcbiAgICAgICAgICAgIGNvbnN0IGNvbmZpZyA9IHRoaXMuY29uZmlnRGF0YVtrZXldO1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBwYXR0ZXJuID0gbmV3IFJlZ0V4cChjb25maWcudXJsUGF0dGVybik7XG4gICAgICAgICAgICAgICAgaWYgKHBhdHRlcm4udGVzdCh1cmwpKSB7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuYWN0aXZlQ29uZmlnID0gY29uZmlnO1xuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhgQ29uZmlnTWFuYWdlcjogQWN0aXZlIGNvbmZpZyBzZXQgdG8gXCIke2tleX1cIiBmb3IgVVJMOiAke3VybH1gKTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuOyAvLyBTdG9wIGFmdGVyIGZpbmRpbmcgdGhlIGZpcnN0IG1hdGNoXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBDb25maWdNYW5hZ2VyOiBJbnZhbGlkIHJlZ2V4IHBhdHRlcm4gZm9yIGNvbmZpZyBcIiR7a2V5fVwiYCwgZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgLy8gSWYgbm8gc3BlY2lmaWMgY29uZmlndXJhdGlvbiBtYXRjaGVkLCByZXNldCB0byBudWxsLlxuICAgICAgICB0aGlzLmFjdGl2ZUNvbmZpZyA9IG51bGw7XG4gICAgICAgIGNvbnNvbGUubG9nKGBDb25maWdNYW5hZ2VyOiBObyBzcGVjaWZpYyBjb25maWcgZm91bmQgZm9yIFVSTDogJHt1cmx9YCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdldHMgdGhlIGxpc3Qgb2YgQ1NTIHNlbGVjdG9ycyB0byBpZ25vcmUgZm9yIHRoZSBjdXJyZW50bHkgYWN0aXZlIGNvbmZpZ3VyYXRpb24uXG4gICAgICogQHJldHVybnMgQW4gYXJyYXkgb2Ygc3RyaW5ncywgb3IgYW4gZW1wdHkgYXJyYXkgaWYgbm8gY29uZmlnIGlzIGFjdGl2ZS5cbiAgICAgKi9cbiAgICBnZXRUYWdzVG9JZ25vcmUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFjdGl2ZUNvbmZpZyA/IHRoaXMuYWN0aXZlQ29uZmlnLnRhZ3NUb0lnbm9yZSA6IFtdO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBHZXRzIHRoZSBoaWRpbmcgbWV0aG9kICgnZGlzcGxheScsICdoZWlnaHQnLCBvciAnaGlnaGxpZ2h0aW5nJykgZm9yIHRoZSBhY3RpdmUgY29uZmlnLlxuICAgICAqIEByZXR1cm5zIFRoZSBoaWRpbmcgbWV0aG9kLCBvciAnZGlzcGxheScgYXMgYSBmYWxsYmFjay5cbiAgICAgKi9cbiAgICBnZXRIaWRpbmdNZXRob2QoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFjdGl2ZUNvbmZpZyA/IHRoaXMuYWN0aXZlQ29uZmlnLmhpZGluZ01ldGhvZCA6ICdkaXNwbGF5JztcbiAgICB9XG59XG4iLCIvLyBzcmMvY29udGVudC9jb3JlL0V2ZW50QnVzLnRzXG4vKipcbiAqIEEgc2ltcGxlLCBkZWNvdXBsZWQgY29tbXVuaWNhdGlvbiBtZWNoYW5pc20gZm9yIG1vZHVsZXMgV0lUSElOIHRoZSBjb250ZW50IHNjcmlwdC5cbiAqIFRoaXMgaXMgYSBzZXBhcmF0ZSBpbnN0YW5jZSBmcm9tIHRoZSBFdmVudEJ1cyBpbiB0aGUgYmFja2dyb3VuZCBzY3JpcHQuXG4gKi9cbmV4cG9ydCBjbGFzcyBFdmVudEJ1cyB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMuZXZlbnRzID0gbmV3IE1hcCgpO1xuICAgIH1cbiAgICBvbihldmVudE5hbWUsIGNhbGxiYWNrKSB7XG4gICAgICAgIGlmICghdGhpcy5ldmVudHMuaGFzKGV2ZW50TmFtZSkpIHtcbiAgICAgICAgICAgIHRoaXMuZXZlbnRzLnNldChldmVudE5hbWUsIG5ldyBTZXQoKSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY2FsbGJhY2tzID0gdGhpcy5ldmVudHMuZ2V0KGV2ZW50TmFtZSk7XG4gICAgICAgIGNhbGxiYWNrcy5hZGQoY2FsbGJhY2spO1xuICAgICAgICAvLyBSZXR1cm4gYW4gdW5zdWJzY3JpYmUgZnVuY3Rpb25cbiAgICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgICAgIGNhbGxiYWNrcy5kZWxldGUoY2FsbGJhY2spO1xuICAgICAgICAgICAgaWYgKGNhbGxiYWNrcy5zaXplID09PSAwKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5ldmVudHMuZGVsZXRlKGV2ZW50TmFtZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgfVxuICAgIGVtaXQoZXZlbnROYW1lLCBkYXRhKSB7XG4gICAgICAgIGNvbnN0IGNhbGxiYWNrcyA9IHRoaXMuZXZlbnRzLmdldChldmVudE5hbWUpO1xuICAgICAgICBpZiAoY2FsbGJhY2tzKSB7XG4gICAgICAgICAgICBjYWxsYmFja3MuZm9yRWFjaCgoY2FsbGJhY2spID0+IHtcbiAgICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgICAgICBjYWxsYmFjayhkYXRhKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoYEV2ZW50QnVzOiBFcnJvciBpbiBjYWxsYmFjayBmb3IgZXZlbnQgXCIke2V2ZW50TmFtZX1cImAsIGVycm9yKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L2NvcmUvRXh0ZW5zaW9uQ29udHJvbGxlci50c1xuaW1wb3J0IHsgRXZlbnRCdXMgfSBmcm9tICcuL0V2ZW50QnVzJztcbmltcG9ydCB7IENvbmZpZ01hbmFnZXIgfSBmcm9tICcuL0NvbmZpZ01hbmFnZXInO1xuaW1wb3J0IHsgR3JpZERldGVjdG9yIH0gZnJvbSAnLi4vZGV0ZWN0aW9uL0dyaWREZXRlY3Rvcic7XG5pbXBvcnQgeyBHcmlkTWFuYWdlciB9IGZyb20gJy4uL2RldGVjdGlvbi9HcmlkTWFuYWdlcic7XG5pbXBvcnQgeyBDb250ZW50RmluZ2VycHJpbnQgfSBmcm9tICcuLi9kZXRlY3Rpb24vQ29udGVudEZpbmdlcnByaW50JztcbmltcG9ydCB7IERPTU9ic2VydmVyIH0gZnJvbSAnLi4vZGV0ZWN0aW9uL0RPTU9ic2VydmVyJztcbmltcG9ydCB7IE1lc3NhZ2VIYW5kbGVyIH0gZnJvbSAnLi4vbWVzc2FnaW5nL01lc3NhZ2VIYW5kbGVyJztcbmltcG9ydCB7IEVsZW1lbnRFZmZlY3RzIH0gZnJvbSAnLi4vdWkvRWxlbWVudEVmZmVjdHMnO1xuaW1wb3J0IHsgQ09OVEVOVF9FVkVOVFMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbmV4cG9ydCBjbGFzcyBFeHRlbnNpb25Db250cm9sbGVyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5jdXJyZW50bHlBbmFseXplZElkcyA9IG5ldyBTZXQoKTtcbiAgICAgICAgdGhpcy5pc0VuYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IG5ldyBFdmVudEJ1cygpO1xuICAgICAgICB0aGlzLmNvbmZpZ01hbmFnZXIgPSBuZXcgQ29uZmlnTWFuYWdlcigpO1xuICAgICAgICB0aGlzLmdyaWREZXRlY3RvciA9IG5ldyBHcmlkRGV0ZWN0b3IoKTtcbiAgICAgICAgdGhpcy5ncmlkTWFuYWdlciA9IG5ldyBHcmlkTWFuYWdlcih0aGlzLmdyaWREZXRlY3Rvcik7XG4gICAgICAgIHRoaXMuY29udGVudEZpbmdlcnByaW50ID0gbmV3IENvbnRlbnRGaW5nZXJwcmludCgpO1xuICAgICAgICB0aGlzLmRvbU9ic2VydmVyID0gbmV3IERPTU9ic2VydmVyKHRoaXMuZXZlbnRCdXMpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyID0gbmV3IE1lc3NhZ2VIYW5kbGVyKCk7XG4gICAgICAgIHRoaXMuZWxlbWVudEVmZmVjdHMgPSBuZXcgRWxlbWVudEVmZmVjdHMoKTtcbiAgICAgICAgdGhpcy5zZXR1cEV2ZW50TGlzdGVuZXJzKCk7XG4gICAgICAgIHRoaXMuc2V0dXBNZXNzYWdlSGFuZGxlcnMoKTtcbiAgICB9XG4gICAgYXN5bmMgaW5pdGlhbGl6ZSgpIHtcbiAgICAgICAgYXdhaXQgdGhpcy5jb25maWdNYW5hZ2VyLmxvYWRDb25maWcoKTtcbiAgICAgICAgdGhpcy5jb25maWdNYW5hZ2VyLnNldEFjdGl2ZUNvbmZpZyh3aW5kb3cubG9jYXRpb24uaHJlZik7XG4gICAgICAgIHRoaXMuZW5hYmxlKCk7XG4gICAgfVxuICAgIGVuYWJsZSgpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNFbmFibGVkKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB0aGlzLmlzRW5hYmxlZCA9IHRydWU7XG4gICAgICAgIGNvbnNvbGUubG9nKFwiQ29udGVudCBzY3JpcHQgZW5hYmxlZCwgRE9NIGlzIHJlYWR5LlwiKTtcbiAgICAgICAgY29uc3QgdGFnc1RvSWdub3JlID0gdGhpcy5jb25maWdNYW5hZ2VyLmdldFRhZ3NUb0lnbm9yZSgpO1xuICAgICAgICB0aGlzLmdyaWREZXRlY3Rvci5zZXRUYWdzVG9JZ25vcmUodGFnc1RvSWdub3JlKTtcbiAgICAgICAgdGhpcy5hbmFseXplSW5pdGlhbFBhZ2VDb250ZW50KCk7XG4gICAgICAgIHRoaXMuZG9tT2JzZXJ2ZXIuc3RhcnQoKTtcbiAgICB9XG4gICAgZGlzYWJsZSgpIHtcbiAgICAgICAgaWYgKCF0aGlzLmlzRW5hYmxlZClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgdGhpcy5pc0VuYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgY29uc29sZS5sb2coXCJDb250ZW50IHNjcmlwdCBkaXNhYmxlZC4gU3RvcHBpbmcgb2JzZXJ2ZXJzIGFuZCByZXN0b3JpbmcgZWxlbWVudHMuXCIpO1xuICAgICAgICB0aGlzLmRvbU9ic2VydmVyLnN0b3AoKTtcbiAgICAgICAgdGhpcy5lbGVtZW50RWZmZWN0cy5yZXN0b3JlQWxsKCk7XG4gICAgfVxuICAgIHNldHVwTWVzc2FnZUhhbmRsZXJzKCkge1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLm9uVG9nZ2xlRXh0ZW5zaW9uID0gKGRhdGEpID0+IHtcbiAgICAgICAgICAgIGRhdGEuZW5hYmxlZCA/IHRoaXMuZW5hYmxlKCkgOiB0aGlzLmRpc2FibGUoKTtcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5tZXNzYWdlSGFuZGxlci5vbkhpZGVHcmlkQ2hpbGRyZW4gPSAoZWxlbWVudElkc1RvSGlkZSkgPT4ge1xuICAgICAgICAgICAgaWYgKCF0aGlzLmlzRW5hYmxlZClcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICBjb25zdCBoaWRpbmdNZXRob2QgPSB0aGlzLmNvbmZpZ01hbmFnZXIuZ2V0SGlkaW5nTWV0aG9kKCk7XG4gICAgICAgICAgICBjb25zdCBoaWRkZW5Db3VudCA9IHRoaXMuZWxlbWVudEVmZmVjdHMuaGlkZUVsZW1lbnRzQnlJZHMoZWxlbWVudElkc1RvSGlkZSwgdGhpcy5ncmlkTWFuYWdlciwgaGlkaW5nTWV0aG9kKTtcbiAgICAgICAgICAgIGNvbnN0IGFsbEFuYWx5emVkSWRzID0gQXJyYXkuZnJvbSh0aGlzLmN1cnJlbnRseUFuYWx5emVkSWRzKTtcbiAgICAgICAgICAgIGNvbnN0IGFsbG93ZWRFbGVtZW50SWRzID0gYWxsQW5hbHl6ZWRJZHMuZmlsdGVyKGlkID0+ICFlbGVtZW50SWRzVG9IaWRlLmluY2x1ZGVzKGlkKSk7XG4gICAgICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLnVuYmx1ckVsZW1lbnRzKGFsbG93ZWRFbGVtZW50SWRzKTtcbiAgICAgICAgICAgIHRoaXMuY3VycmVudGx5QW5hbHl6ZWRJZHMuY2xlYXIoKTtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGBTdWNjZXNzZnVsbHkgaGlkICR7aGlkZGVuQ291bnR9IGVsZW1lbnRzIHVzaW5nIG1ldGhvZDogJHtoaWRpbmdNZXRob2R9LmApO1xuICAgICAgICB9O1xuICAgIH1cbiAgICBzZXR1cEV2ZW50TGlzdGVuZXJzKCkge1xuICAgICAgICB0aGlzLmV2ZW50QnVzLm9uKENPTlRFTlRfRVZFTlRTLkRPTV9NVVRBVEVELCAocGF5bG9hZCkgPT4ge1xuICAgICAgICAgICAgY29uc29sZS5sb2coJ0RPTSBNdXRhdGlvbiBkZXRlY3RlZC4gQW5hbHl6aW5nIG5ldyBjb250ZW50Li4uJyk7XG4gICAgICAgICAgICB0aGlzLnJ1bkFuYWx5c2lzUGlwZWxpbmUoKTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIHJ1bkFuYWx5c2lzUGlwZWxpbmUoKSB7XG4gICAgICAgIGlmICghdGhpcy5pc0VuYWJsZWQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRoaXMuZ3JpZE1hbmFnZXIudXBkYXRlQW5kRGlzY292ZXJHcmlkcygpO1xuICAgICAgICBjb25zdCBhbGxUcmFja2VkR3JpZHMgPSB0aGlzLmdyaWRNYW5hZ2VyLmdldEFsbFRyYWNrZWRHcmlkcygpO1xuICAgICAgICBpZiAoYWxsVHJhY2tlZEdyaWRzLmxlbmd0aCA9PT0gMClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3QgY2hpbGRyZW5Ub1NlbmQgPSBbXTtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIGFsbFRyYWNrZWRHcmlkcykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBncmlkLmNoaWxkcmVuKSB7XG4gICAgICAgICAgICAgICAgaWYgKCFjaGlsZC5lbGVtZW50KVxuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICBjb25zdCB7IGlzTmV3LCBmaW5nZXJwcmludCB9ID0gdGhpcy5jb250ZW50RmluZ2VycHJpbnQuY2hlY2soY2hpbGQuZWxlbWVudCk7XG4gICAgICAgICAgICAgICAgaWYgKGlzTmV3KSB7XG4gICAgICAgICAgICAgICAgICAgIGNoaWxkcmVuVG9TZW5kLnB1c2goY2hpbGQpO1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmNvbnRlbnRGaW5nZXJwcmludC5hZGQoZmluZ2VycHJpbnQpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoY2hpbGRyZW5Ub1NlbmQubGVuZ3RoID09PSAwKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBjb25zb2xlLmxvZyhgQmx1cnJpbmcgJHtjaGlsZHJlblRvU2VuZC5sZW5ndGh9IG5ldyBlbGVtZW50cyBwZW5kaW5nIGFuYWx5c2lzLmApO1xuICAgICAgICB0aGlzLmVsZW1lbnRFZmZlY3RzLmJsdXJFbGVtZW50cyhjaGlsZHJlblRvU2VuZCk7XG4gICAgICAgIGNoaWxkcmVuVG9TZW5kLmZvckVhY2goY2hpbGQgPT4gdGhpcy5jdXJyZW50bHlBbmFseXplZElkcy5hZGQoY2hpbGQuaWQpKTtcbiAgICAgICAgY29uc3QgZ3JpZHNUb1BhY2thZ2VNYXAgPSBuZXcgTWFwKCk7XG4gICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgY2hpbGRyZW5Ub1NlbmQpIHtcbiAgICAgICAgICAgIGNvbnN0IGdyaWRJZCA9IGNoaWxkLmlkLnNwbGl0KCdjJylbMF07XG4gICAgICAgICAgICBpZiAoIWdyaWRzVG9QYWNrYWdlTWFwLmhhcyhncmlkSWQpKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgb3JpZ2luYWxHcmlkID0gYWxsVHJhY2tlZEdyaWRzLmZpbmQoZyA9PiBnLmlkID09PSBncmlkSWQpO1xuICAgICAgICAgICAgICAgIGlmIChvcmlnaW5hbEdyaWQpIHtcbiAgICAgICAgICAgICAgICAgICAgZ3JpZHNUb1BhY2thZ2VNYXAuc2V0KGdyaWRJZCwgeyBpZDogZ3JpZElkLCBlbGVtZW50OiBvcmlnaW5hbEdyaWQuZWxlbWVudCwgY2hpbGRyZW46IFtdIH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGdyaWRzVG9QYWNrYWdlTWFwLmdldChncmlkSWQpPy5jaGlsZHJlbi5wdXNoKGNoaWxkKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBncmlkc1RvUGFja2FnZSA9IEFycmF5LmZyb20oZ3JpZHNUb1BhY2thZ2VNYXAudmFsdWVzKCkpO1xuICAgICAgICBjb25zdCBmaW5hbFN0cnVjdHVyZSA9IHRoaXMuZ3JpZE1hbmFnZXIucGFja2FnZUdyaWRzRm9yQW5hbHlzaXMoZ3JpZHNUb1BhY2thZ2UpO1xuICAgICAgICB0aGlzLm1lc3NhZ2VIYW5kbGVyLnNlbmRHcmlkRm9yQW5hbHlzaXMoZmluYWxTdHJ1Y3R1cmUpO1xuICAgIH1cbiAgICBhbmFseXplSW5pdGlhbFBhZ2VDb250ZW50KCkge1xuICAgICAgICBjb25zb2xlLmxvZygnQW5hbHl6aW5nIGluaXRpYWwgcGFnZSBjb250ZW50Li4uJyk7XG4gICAgICAgIHRoaXMucnVuQW5hbHlzaXNQaXBlbGluZSgpO1xuICAgICAgICBjb25zb2xlLmxvZyhcIkluaXRpYWwgYW5hbHlzaXMgY29tcGxldGUuIE9ic2VydmVyIGlzIG5vdyBhY3RpdmUgZm9yIGZ1dHVyZSBjaGFuZ2VzLlwiKTtcbiAgICB9XG59XG4iLCIvLyBzcmMvY29udGVudC9kZXRlY3Rpb24vQ29udGVudEZpbmdlcnByaW50LnRzXG5leHBvcnQgY2xhc3MgQ29udGVudEZpbmdlcnByaW50IHtcbiAgICBjb25zdHJ1Y3RvcihtaW5UZXh0TGVuZ3RoID0gMTApIHtcbiAgICAgICAgdGhpcy5jcmVhdGVTaGluZ2xlcyA9ICh0ZXh0LCBzaXplKSA9PiB7XG4gICAgICAgICAgICBjb25zdCB3b3JkcyA9IHRleHQuc3BsaXQoJyAnKTtcbiAgICAgICAgICAgIGlmICh3b3Jkcy5sZW5ndGggPCBzaXplKVxuICAgICAgICAgICAgICAgIHJldHVybiBbdGV4dF07XG4gICAgICAgICAgICBjb25zdCBzaGluZ2xlcyA9IFtdO1xuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gd29yZHMubGVuZ3RoIC0gc2l6ZTsgaSsrKSB7XG4gICAgICAgICAgICAgICAgc2hpbmdsZXMucHVzaCh3b3Jkcy5zbGljZShpLCBpICsgc2l6ZSkuam9pbignICcpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiBzaGluZ2xlcztcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5oYXNoNjQgPSAoc3RyKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBoMSA9IHRoaXMuaGFzaDMyKHN0ciwgMHg5NzQ3YjI4Yyk7XG4gICAgICAgICAgICBjb25zdCBoMiA9IHRoaXMuaGFzaDMyKHN0ciwgMHg3ZWQ1NThjYyk7XG4gICAgICAgICAgICByZXR1cm4gKEJpZ0ludChoMSkgPDwgMzJuKSB8IEJpZ0ludChoMik7XG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuaGFzaDMyID0gKHN0ciwgc2VlZCA9IDApID0+IHtcbiAgICAgICAgICAgIGxldCBoID0gc2VlZDtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RyLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICAgICAgaCA9IE1hdGguaW11bChoIF4gc3RyLmNoYXJDb2RlQXQoaSksIDI2NTQ0MzU3NjEpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIChoIF4gaCA+Pj4gMTYpID4+PiAwO1xuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNlZW5GaW5nZXJwcmludHMgPSBuZXcgU2V0KCk7XG4gICAgICAgIHRoaXMuZGVsZXRlZEZpbmdlcnByaW50cyA9IG5ldyBTZXQoKTtcbiAgICAgICAgdGhpcy5taW5UZXh0TGVuZ3RoID0gbWluVGV4dExlbmd0aDtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQ2hlY2tzIGlmIGFuIGVsZW1lbnQncyBjb250ZW50IGlzIG5ldyBvciBoYXMgYmVlbiBzZWVuIGJlZm9yZS5cbiAgICAgKiBAcGFyYW0gZWxlbWVudCBUaGUgZWxlbWVudCB0byBjaGVjay5cbiAgICAgKiBAcmV0dXJucyBBIEZpbmdlcnByaW50Q2hlY2tSZXN1bHQuXG4gICAgICovXG4gICAgY2hlY2soZWxlbWVudCkge1xuICAgICAgICBjb25zdCB0ZXh0ID0gKGVsZW1lbnQuaW5uZXJUZXh0IHx8IGVsZW1lbnQudGV4dENvbnRlbnQgfHwgJycpLnRyaW0oKTtcbiAgICAgICAgaWYgKHRleHQubGVuZ3RoIDwgdGhpcy5taW5UZXh0TGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm4geyBpc05ldzogZmFsc2UsIGZpbmdlcnByaW50OiAnJyB9OyAvLyBJZ25vcmUgc2hvcnQgY29udGVudFxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGZpbmdlcnByaW50ID0gdGhpcy5nZW5lcmF0ZVNpbWhhc2godGV4dCk7XG4gICAgICAgIGlmICh0aGlzLnNlZW5GaW5nZXJwcmludHMuaGFzKGZpbmdlcnByaW50KSkge1xuICAgICAgICAgICAgcmV0dXJuIHsgaXNOZXc6IGZhbHNlLCBmaW5nZXJwcmludCB9O1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB7IGlzTmV3OiB0cnVlLCBmaW5nZXJwcmludCB9O1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBBZGRzIGEgZmluZ2VycHJpbnQgdG8gdGhlIHNldCBvZiBzZWVuIGNvbnRlbnQuXG4gICAgICogQHBhcmFtIGZpbmdlcnByaW50IFRoZSBmaW5nZXJwcmludCB0byBhZGQuXG4gICAgICovXG4gICAgYWRkKGZpbmdlcnByaW50KSB7XG4gICAgICAgIGlmIChmaW5nZXJwcmludCkge1xuICAgICAgICAgICAgdGhpcy5zZWVuRmluZ2VycHJpbnRzLmFkZChmaW5nZXJwcmludCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLy8gLS0tIEhhc2hpbmcgYW5kIEZpbmdlcnByaW50aW5nIExvZ2ljIChzaW1wbGlmaWVkIGZvciBicmV2aXR5LCBidXQgZnVuY3Rpb25hbCkgLS0tXG4gICAgZ2VuZXJhdGVTaW1oYXNoKHRleHQpIHtcbiAgICAgICAgY29uc3Qgbm9ybWFsaXplZCA9IHRleHQudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC9cXHMrL2csICcgJyk7XG4gICAgICAgIGNvbnN0IHNoaW5nbGVzID0gdGhpcy5jcmVhdGVTaGluZ2xlcyhub3JtYWxpemVkLCAyKTtcbiAgICAgICAgY29uc3QgYml0Q291bnRzID0gbmV3IEFycmF5KDY0KS5maWxsKDApO1xuICAgICAgICBmb3IgKGNvbnN0IHNoaW5nbGUgb2Ygc2hpbmdsZXMpIHtcbiAgICAgICAgICAgIGNvbnN0IGhhc2ggPSB0aGlzLmhhc2g2NChzaGluZ2xlKTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjQ7IGkrKykge1xuICAgICAgICAgICAgICAgIGJpdENvdW50c1tpXSArPSAoaGFzaCA+PiBCaWdJbnQoaSkpICYgMW4gPyAxIDogLTE7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgbGV0IGZpbmdlcnByaW50ID0gMG47XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjQ7IGkrKykge1xuICAgICAgICAgICAgaWYgKGJpdENvdW50c1tpXSA+IDApIHtcbiAgICAgICAgICAgICAgICBmaW5nZXJwcmludCB8PSAoMW4gPDwgQmlnSW50KGkpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZmluZ2VycHJpbnQudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDE2LCAnMCcpO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L2RldGVjdGlvbi9ET01PYnNlcnZlci50c1xuaW1wb3J0IHsgQ09OVEVOVF9FVkVOVFMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbi8qKlxuICogT2JzZXJ2ZXMgdGhlIERPTSBmb3IgY2hhbmdlcywgdGhyb3R0bGVzIHRoZW0gZm9yIHBlcmZvcm1hbmNlLFxuICogYW5kIGVtaXRzIGEgc2luZ2xlIGV2ZW50IHdpdGggYSBiYXRjaCBvZiBtdXRhdGlvbnMuXG4gKi9cbmV4cG9ydCBjbGFzcyBET01PYnNlcnZlciB7XG4gICAgLyoqXG4gICAgICogQHBhcmFtIGV2ZW50QnVzIFRoZSBFdmVudEJ1cyBpbnN0YW5jZSB0byBlbWl0IGV2ZW50cyBvbi5cbiAgICAgKiBAcGFyYW0gdGhyb3R0bGVEZWxheSBUaGUgZGVsYXkgaW4gbWlsbGlzZWNvbmRzIHRvIGJhdGNoIG11dGF0aW9ucy4gRGVmYXVsdHMgdG8gMTAwbXMuXG4gICAgICovXG4gICAgY29uc3RydWN0b3IoZXZlbnRCdXMsIHRocm90dGxlRGVsYXkgPSAxMDApIHtcbiAgICAgICAgdGhpcy5ldmVudEJ1cyA9IGV2ZW50QnVzO1xuICAgICAgICB0aGlzLnRocm90dGxlRGVsYXkgPSB0aHJvdHRsZURlbGF5O1xuICAgICAgICB0aGlzLm9ic2VydmVyID0gbnVsbDtcbiAgICAgICAgdGhpcy5pc09ic2VydmluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLm11dGF0aW9uc0J1ZmZlciA9IFtdO1xuICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICAgICAgdGhpcy5oYW5kbGVNdXRhdGlvbnMgPSB0aGlzLmhhbmRsZU11dGF0aW9ucy5iaW5kKHRoaXMpO1xuICAgICAgICB0aGlzLnByb2Nlc3NNdXRhdGlvbnMgPSB0aGlzLnByb2Nlc3NNdXRhdGlvbnMuYmluZCh0aGlzKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU3RhcnRzIG9ic2VydmluZyB0aGUgZG9jdW1lbnQgYm9keSBmb3IgY2hhbmdlcy5cbiAgICAgKi9cbiAgICBzdGFydCgpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNPYnNlcnZpbmcgfHwgdHlwZW9mIGRvY3VtZW50ID09PSAndW5kZWZpbmVkJyB8fCAhZG9jdW1lbnQuYm9keSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMub2JzZXJ2ZXIgPSBuZXcgTXV0YXRpb25PYnNlcnZlcih0aGlzLmhhbmRsZU11dGF0aW9ucyk7XG4gICAgICAgIHRoaXMub2JzZXJ2ZXIub2JzZXJ2ZShkb2N1bWVudC5ib2R5LCB7XG4gICAgICAgICAgICBjaGlsZExpc3Q6IHRydWUsXG4gICAgICAgICAgICBzdWJ0cmVlOiB0cnVlLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5pc09ic2VydmluZyA9IHRydWU7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFN0b3BzIG9ic2VydmluZyB0aGUgRE9NIGFuZCBjbGVhcnMgYW55IHBlbmRpbmcgbXV0YXRpb25zLlxuICAgICAqL1xuICAgIHN0b3AoKSB7XG4gICAgICAgIGlmICh0aGlzLm9ic2VydmVyKSB7XG4gICAgICAgICAgICB0aGlzLm9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIHRoaXMub2JzZXJ2ZXIgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnRocm90dGxlVGltZW91dElkKSB7XG4gICAgICAgICAgICBjbGVhclRpbWVvdXQodGhpcy50aHJvdHRsZVRpbWVvdXRJZCk7XG4gICAgICAgICAgICB0aGlzLnRocm90dGxlVGltZW91dElkID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm11dGF0aW9uc0J1ZmZlciA9IFtdO1xuICAgICAgICB0aGlzLmlzT2JzZXJ2aW5nID0gZmFsc2U7XG4gICAgfVxuICAgIGhhbmRsZU11dGF0aW9ucyhtdXRhdGlvbnMpIHtcbiAgICAgICAgdGhpcy5tdXRhdGlvbnNCdWZmZXIucHVzaCguLi5tdXRhdGlvbnMpO1xuICAgICAgICBpZiAoIXRoaXMudGhyb3R0bGVUaW1lb3V0SWQpIHtcbiAgICAgICAgICAgIHRoaXMudGhyb3R0bGVUaW1lb3V0SWQgPSB3aW5kb3cuc2V0VGltZW91dCh0aGlzLnByb2Nlc3NNdXRhdGlvbnMsIHRoaXMudGhyb3R0bGVEZWxheSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcHJvY2Vzc011dGF0aW9ucygpIHtcbiAgICAgICAgaWYgKCF0aGlzLmlzT2JzZXJ2aW5nIHx8IHRoaXMubXV0YXRpb25zQnVmZmVyLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgdGhpcy50aHJvdHRsZVRpbWVvdXRJZCA9IG51bGw7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcGF5bG9hZCA9IHtcbiAgICAgICAgICAgIG11dGF0aW9uczogdGhpcy5jbG9uZU11dGF0aW9uRGF0YSh0aGlzLm11dGF0aW9uc0J1ZmZlciksXG4gICAgICAgICAgICB0aW1lc3RhbXA6IERhdGUubm93KCksXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMubXV0YXRpb25zQnVmZmVyID0gW107XG4gICAgICAgIHRoaXMuZXZlbnRCdXMuZW1pdChDT05URU5UX0VWRU5UUy5ET01fTVVUQVRFRCwgcGF5bG9hZCk7XG4gICAgICAgIHRoaXMudGhyb3R0bGVUaW1lb3V0SWQgPSBudWxsO1xuICAgIH1cbiAgICBjbG9uZU11dGF0aW9uRGF0YShtdXRhdGlvbnMpIHtcbiAgICAgICAgcmV0dXJuIG11dGF0aW9ucy5tYXAobXV0YXRpb24gPT4gKHtcbiAgICAgICAgICAgIHR5cGU6IG11dGF0aW9uLnR5cGUsXG4gICAgICAgICAgICB0YXJnZXQ6IG11dGF0aW9uLnRhcmdldCxcbiAgICAgICAgICAgIGFkZGVkTm9kZXM6IEFycmF5LmZyb20obXV0YXRpb24uYWRkZWROb2RlcyksXG4gICAgICAgICAgICByZW1vdmVkTm9kZXM6IEFycmF5LmZyb20obXV0YXRpb24ucmVtb3ZlZE5vZGVzKSxcbiAgICAgICAgfSkpO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L2RldGVjdGlvbi9HcmlkRGV0ZWN0b3IudHNcbmltcG9ydCB7IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSwgU0lNUExFX0NPTlRFTlRfVEFHUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuZXhwb3J0IGNsYXNzIEdyaWREZXRlY3RvciB7XG4gICAgY29uc3RydWN0b3IoKSB7XG4gICAgICAgIHRoaXMudGFnc1RvSWdub3JlID0gW107XG4gICAgICAgIHRoaXMuc2lnbmF0dXJlQ2FjaGUgPSBuZXcgTWFwKCk7XG4gICAgICAgIHRoaXMuYW5jZXN0b3JDYWNoZSA9IG5ldyBNYXAoKTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2V0cyB0aGUgc2l0ZS1zcGVjaWZpYyBDU1Mgc2VsZWN0b3JzIHRvIGlnbm9yZSBkdXJpbmcgZGV0ZWN0aW9uLlxuICAgICAqIEBwYXJhbSB0YWdzIC0gQW4gYXJyYXkgb2YgQ1NTIHNlbGVjdG9ycy5cbiAgICAgKi9cbiAgICBzZXRUYWdzVG9JZ25vcmUodGFncykge1xuICAgICAgICB0aGlzLnRhZ3NUb0lnbm9yZSA9IHRhZ3MgfHwgW107XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFNjYW5zIHRoZSBlbnRpcmUgZG9jdW1lbnQgYm9keSB0byBmaW5kIGFsbCBwYXJlbnQgZWxlbWVudHMgdGhhdCBjb250YWluIGdyaWQtbGlrZSBjb250ZW50LlxuICAgICAqIEByZXR1cm5zIEFuIGFycmF5IG9mIHRoZSBjb250YWluZXIgSFRNTEVsZW1lbnRzLlxuICAgICAqL1xuICAgIGZpbmRBbGxHcmlkQ29udGFpbmVycygpIHtcbiAgICAgICAgdGhpcy5zaWduYXR1cmVDYWNoZS5jbGVhcigpO1xuICAgICAgICB0aGlzLmFuY2VzdG9yQ2FjaGUuY2xlYXIoKTtcbiAgICAgICAgY29uc3QgZm91bmRHcmlkcyA9IG5ldyBTZXQoKTtcbiAgICAgICAgY29uc3QgYWxsRWxlbWVudHMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCJib2R5ICpcIikpO1xuICAgICAgICBjb25zdCBhbGxTZWxlY3RvcnNUb0lnbm9yZSA9IFtcbiAgICAgICAgICAgIC4uLkhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSxcbiAgICAgICAgICAgIC4uLnRoaXMudGFnc1RvSWdub3JlXG4gICAgICAgIF07XG4gICAgICAgIGZvciAoY29uc3QgZWxlbWVudCBvZiBhbGxFbGVtZW50cykge1xuICAgICAgICAgICAgaWYgKHRoaXMubWF0Y2hlc0FueVNlbGVjdG9yKGVsZW1lbnQsIGFsbFNlbGVjdG9yc1RvSWdub3JlKSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgbGV0IGlzUHJvY2Vzc2VkID0gZmFsc2U7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGdyaWQgb2YgZm91bmRHcmlkcykge1xuICAgICAgICAgICAgICAgIGlmIChncmlkLmNvbnRhaW5zKGVsZW1lbnQpKSB7XG4gICAgICAgICAgICAgICAgICAgIGlzUHJvY2Vzc2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGlzUHJvY2Vzc2VkKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgZ3JpZENvbnRhaW5lciA9IHRoaXMuZmluZEdyaWRDb250YWluZXIoZWxlbWVudCk7XG4gICAgICAgICAgICBpZiAoZ3JpZENvbnRhaW5lciAmJlxuICAgICAgICAgICAgICAgICFmb3VuZEdyaWRzLmhhcyhncmlkQ29udGFpbmVyKSAmJlxuICAgICAgICAgICAgICAgIHRoaXMuaXNHcmlkVmFsaWQoZ3JpZENvbnRhaW5lcikgJiZcbiAgICAgICAgICAgICAgICAhdGhpcy5tYXRjaGVzQW55U2VsZWN0b3IoZ3JpZENvbnRhaW5lciwgYWxsU2VsZWN0b3JzVG9JZ25vcmUpKSB7XG4gICAgICAgICAgICAgICAgZm91bmRHcmlkcy5hZGQoZ3JpZENvbnRhaW5lcik7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIEFycmF5LmZyb20oZm91bmRHcmlkcyk7XG4gICAgfVxuICAgIGZpbmRHcmlkQ29udGFpbmVyKHN0YXJ0RWxlbWVudCkge1xuICAgICAgICBjb25zdCBjYXJkRWxlbWVudCA9IHRoaXMuZmluZENhcmRBbmNlc3RvcihzdGFydEVsZW1lbnQpO1xuICAgICAgICAvLyBBIGdyaWQgY29udGFpbmVyIGlzIHRoZSBkaXJlY3QgcGFyZW50IG9mIGEgcmVwZWF0aW5nIFwiY2FyZFwiIGVsZW1lbnQuXG4gICAgICAgIHJldHVybiBjYXJkRWxlbWVudCA/IGNhcmRFbGVtZW50LnBhcmVudEVsZW1lbnQgOiBudWxsO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBUcmF2ZXJzZXMgdXAgdGhlIERPTSB0cmVlIHRvIGZpbmQgdGhlIG1vc3QgbGlrZWx5IFwiY2FyZFwiIGFuY2VzdG9yIG9mIGEgZ2l2ZW4gZWxlbWVudC5cbiAgICAgKiBBIFwiY2FyZFwiIGlzIGEgc2VsZi1jb250YWluZWQsIHJlcGVhdGluZyB1bml0IG9mIGNvbnRlbnQgKGxpa2UgYSBUd2VldCBvciBhIHZpZGVvIHRodW1ibmFpbCBibG9jaykuXG4gICAgICovXG4gICAgZmluZENhcmRBbmNlc3RvcihhbmNob3JFbGVtZW50KSB7XG4gICAgICAgIGlmICh0aGlzLmFuY2VzdG9yQ2FjaGUuaGFzKGFuY2hvckVsZW1lbnQpKSB7XG4gICAgICAgICAgICByZXR1cm4gdGhpcy5hbmNlc3RvckNhY2hlLmdldChhbmNob3JFbGVtZW50KSB8fCBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGxldCBjdXJyZW50Tm9kZSA9IGFuY2hvckVsZW1lbnQ7XG4gICAgICAgIGxldCBiZXN0Q2FuZGlkYXRlID0gbnVsbDtcbiAgICAgICAgbGV0IGhpZ2hlc3RTY29yZSA9IDA7XG4gICAgICAgIGNvbnN0IE1BWF9ERVBUSCA9IDE1O1xuICAgICAgICBjb25zdCBNSU5fU0lNSUxBUl9JVEVNUyA9IDM7XG4gICAgICAgIGNvbnN0IHZpZXdwb3J0V2lkdGggPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xpZW50V2lkdGg7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTUFYX0RFUFRIICYmIGN1cnJlbnROb2RlICYmIGN1cnJlbnROb2RlLnBhcmVudEVsZW1lbnQ7IGkrKykge1xuICAgICAgICAgICAgY3VycmVudE5vZGUgPSBjdXJyZW50Tm9kZS5wYXJlbnRFbGVtZW50O1xuICAgICAgICAgICAgaWYgKGN1cnJlbnROb2RlLnRhZ05hbWUgPT09IFwiQk9EWVwiIHx8IGN1cnJlbnROb2RlLnRhZ05hbWUgPT09IFwiSFRNTFwiKVxuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgLy8gT3B0aW1pemF0aW9uOiBpZ25vcmUgZnVsbC13aWR0aCBjb250YWluZXJzLlxuICAgICAgICAgICAgaWYgKGN1cnJlbnROb2RlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLndpZHRoIC8gdmlld3BvcnRXaWR0aCA+IDAuOSlcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHBhcmVudCA9IGN1cnJlbnROb2RlLnBhcmVudEVsZW1lbnQ7XG4gICAgICAgICAgICBpZiAoIXBhcmVudClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIC8vIC0tLSBTY29yaW5nIExvZ2ljIC0tLVxuICAgICAgICAgICAgY29uc3Qgc2libGluZ3MgPSBBcnJheS5mcm9tKHBhcmVudC5jaGlsZHJlbik7XG4gICAgICAgICAgICBjb25zdCBvdXJTaWduYXR1cmUgPSB0aGlzLmdlbmVyYXRlRGVlcFNpZ25hdHVyZShjdXJyZW50Tm9kZSk7XG4gICAgICAgICAgICBjb25zdCBtYXRjaENvdW50ID0gc2libGluZ3MuZmlsdGVyKHMgPT4gdGhpcy5nZW5lcmF0ZURlZXBTaWduYXR1cmUocykgPT09IG91clNpZ25hdHVyZSkubGVuZ3RoO1xuICAgICAgICAgICAgaWYgKG1hdGNoQ291bnQgPCBNSU5fU0lNSUxBUl9JVEVNUylcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IENMVVNURVJfU0NPUkVfQ0FQID0gMTA7XG4gICAgICAgICAgICBjb25zdCBjbHVzdGVyU3RyZW5ndGhTY29yZSA9IE1hdGgubWluKG1hdGNoQ291bnQsIENMVVNURVJfU0NPUkVfQ0FQKSAvIENMVVNURVJfU0NPUkVfQ0FQO1xuICAgICAgICAgICAgY29uc3QgY2hpbGRyZW4gPSBBcnJheS5mcm9tKGN1cnJlbnROb2RlLmNoaWxkcmVuKTtcbiAgICAgICAgICAgIGxldCBjb250YWlubWVudFNjb3JlID0gMC41OyAvLyBEZWZhdWx0IHNjb3JlXG4gICAgICAgICAgICBpZiAoY2hpbGRyZW4ubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHNpbXBsZUNoaWxkcmVuQ291bnQgPSBjaGlsZHJlbi5maWx0ZXIoYyA9PiBTSU1QTEVfQ09OVEVOVF9UQUdTLmhhcyhjLnRhZ05hbWUpKS5sZW5ndGg7XG4gICAgICAgICAgICAgICAgY29uc3Qgc2ltcGxpY2l0eVJhdGlvID0gc2ltcGxlQ2hpbGRyZW5Db3VudCAvIGNoaWxkcmVuLmxlbmd0aDtcbiAgICAgICAgICAgICAgICBjb250YWlubWVudFNjb3JlID0gMSAtIHNpbXBsaWNpdHlSYXRpbztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvbnN0IGZpbmFsU2NvcmUgPSAoY2x1c3RlclN0cmVuZ3RoU2NvcmUgKiAwLjcpICsgKGNvbnRhaW5tZW50U2NvcmUgKiAwLjMpOyAvLyBXZWlnaHQgY2x1c3RlciBzY29yZSBtb3JlIGhlYXZpbHlcbiAgICAgICAgICAgIGlmIChmaW5hbFNjb3JlID4gaGlnaGVzdFNjb3JlKSB7XG4gICAgICAgICAgICAgICAgaGlnaGVzdFNjb3JlID0gZmluYWxTY29yZTtcbiAgICAgICAgICAgICAgICBiZXN0Q2FuZGlkYXRlID0gY3VycmVudE5vZGU7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hbmNlc3RvckNhY2hlLnNldChhbmNob3JFbGVtZW50LCBiZXN0Q2FuZGlkYXRlKTtcbiAgICAgICAgcmV0dXJuIGJlc3RDYW5kaWRhdGU7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEdlbmVyYXRlcyBhIHN0cnVjdHVyYWwgXCJmaW5nZXJwcmludFwiIG9mIGFuIGVsZW1lbnQgYW5kIGl0cyBjaGlsZHJlbiB1cCB0byBhIGNlcnRhaW4gZGVwdGguXG4gICAgICogVGhpcyBpcyB1c2VkIHRvIHF1aWNrbHkgY2hlY2sgaWYgdHdvIGVsZW1lbnRzIGFyZSBzdHJ1Y3R1cmFsbHkgc2ltaWxhci5cbiAgICAgKi9cbiAgICBnZW5lcmF0ZURlZXBTaWduYXR1cmUoZWwpIHtcbiAgICAgICAgaWYgKHRoaXMuc2lnbmF0dXJlQ2FjaGUuaGFzKGVsKSkge1xuICAgICAgICAgICAgcmV0dXJuIHRoaXMuc2lnbmF0dXJlQ2FjaGUuZ2V0KGVsKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBzaWduYXR1cmVQYXJ0cyA9IFtlbC50YWdOYW1lXTtcbiAgICAgICAgY29uc3QgTUFYX0RFUFRIID0gMztcbiAgICAgICAgY29uc3QgdHJhdmVyc2UgPSAobm9kZSwgZGVwdGgsIGNvdW50cykgPT4ge1xuICAgICAgICAgICAgaWYgKGRlcHRoID4gTUFYX0RFUFRIKVxuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2Ygbm9kZS5jaGlsZHJlbikge1xuICAgICAgICAgICAgICAgIGNvbnN0IGtleSA9IGBkJHtkZXB0aH1fJHtjaGlsZC50YWdOYW1lfWA7XG4gICAgICAgICAgICAgICAgY291bnRzW2tleV0gPSAoY291bnRzW2tleV0gfHwgMCkgKyAxO1xuICAgICAgICAgICAgICAgIHRyYXZlcnNlKGNoaWxkLCBkZXB0aCArIDEsIGNvdW50cyk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICAgIGNvbnN0IGNvdW50cyA9IHt9O1xuICAgICAgICB0cmF2ZXJzZShlbCwgMSwgY291bnRzKTtcbiAgICAgICAgY29uc3Qgc29ydGVkS2V5cyA9IE9iamVjdC5rZXlzKGNvdW50cykuc29ydCgpO1xuICAgICAgICBjb25zdCBzdHJ1Y3R1cmUgPSBzb3J0ZWRLZXlzLm1hcChrZXkgPT4gYCR7a2V5fToke2NvdW50c1trZXldfWApLmpvaW4oXCIsXCIpO1xuICAgICAgICBzaWduYXR1cmVQYXJ0cy5wdXNoKHN0cnVjdHVyZSk7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IHNpZ25hdHVyZVBhcnRzLmpvaW4oXCJ8XCIpO1xuICAgICAgICB0aGlzLnNpZ25hdHVyZUNhY2hlLnNldChlbCwgcmVzdWx0KTtcbiAgICAgICAgcmV0dXJuIHJlc3VsdDtcbiAgICB9XG4gICAgaXNHcmlkVmFsaWQoZ3JpZEVsZW1lbnQpIHtcbiAgICAgICAgaWYgKGdyaWRFbGVtZW50LmNoaWxkcmVuLmxlbmd0aCA8IDIpXG4gICAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIGNvbnN0IGNoaWxkcmVuV2l0aFRleHQgPSBBcnJheS5mcm9tKGdyaWRFbGVtZW50LmNoaWxkcmVuKS5maWx0ZXIoKGNoaWxkKSA9PiBjaGlsZC5pbm5lclRleHQgJiYgY2hpbGQuaW5uZXJUZXh0LnRyaW0oKS5sZW5ndGggPiAxMCk7XG4gICAgICAgIGNvbnN0IE1JTl9WQUxJRF9DSElMRFJFTiA9IDI7XG4gICAgICAgIHJldHVybiBjaGlsZHJlbldpdGhUZXh0Lmxlbmd0aCA+PSBNSU5fVkFMSURfQ0hJTERSRU47XG4gICAgfVxuICAgIGdldFZhbGlkR3JpZENoaWxkcmVuKGdyaWRFbGVtZW50KSB7XG4gICAgICAgIGlmICghZ3JpZEVsZW1lbnQgfHwgIWRvY3VtZW50LmNvbnRhaW5zKGdyaWRFbGVtZW50KSkge1xuICAgICAgICAgICAgcmV0dXJuIFtdO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGNoaWxkcmVuID0gQXJyYXkuZnJvbShncmlkRWxlbWVudC5jaGlsZHJlbik7XG4gICAgICAgIGNvbnN0IHZhbGlkQ2hpbGRyZW4gPSBbXTtcbiAgICAgICAgY29uc3QgYWxsU2VsZWN0b3JzVG9JZ25vcmUgPSBbXG4gICAgICAgICAgICAuLi5IQVJEQ09ERURfVEFHU19UT19JR05PUkUsXG4gICAgICAgICAgICAuLi50aGlzLnRhZ3NUb0lnbm9yZSxcbiAgICAgICAgXTtcbiAgICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBjaGlsZHJlbikge1xuICAgICAgICAgICAgLy8gRmlsdGVyIG91dCBjaGlsZHJlbiB0aGF0IG1hdGNoIGlnbm9yZSBzZWxlY3RvcnMgb3IgYXJlIG5vbi1IVE1MRWxlbWVudHMuXG4gICAgICAgICAgICBpZiAoIShjaGlsZCBpbnN0YW5jZW9mIEhUTUxFbGVtZW50KSB8fCB0aGlzLm1hdGNoZXNBbnlTZWxlY3RvcihjaGlsZCwgYWxsU2VsZWN0b3JzVG9JZ25vcmUpKSB7XG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB2YWxpZENoaWxkcmVuLnB1c2goY2hpbGQpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB2YWxpZENoaWxkcmVuO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBDaGVja3MgaWYgYW4gZWxlbWVudCBtYXRjaGVzIGFueSBvZiB0aGUgcHJvdmlkZWQgdGFnIG5hbWVzIG9yIENTUyBzZWxlY3RvcnMuXG4gICAgICovXG4gICAgbWF0Y2hlc0FueVNlbGVjdG9yKGVsZW1lbnQsIHNlbGVjdG9ycykge1xuICAgICAgICBmb3IgKGNvbnN0IHNlbGVjdG9yIG9mIHNlbGVjdG9ycykge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBpZiAoc2VsZWN0b3IgaW5zdGFuY2VvZiBTZXQpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNlbGVjdG9yLmhhcyhlbGVtZW50LnRhZ05hbWUpKVxuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGVsc2UgaWYgKHR5cGVvZiBzZWxlY3RvciA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGVsZW1lbnQubWF0Y2hlcyhzZWxlY3RvcikpXG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZSkge1xuICAgICAgICAgICAgICAgIC8vIElnbm9yZSBpbnZhbGlkIHNlbGVjdG9yc1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG59XG4iLCIvLyBzcmMvY29udGVudC9kZXRlY3Rpb24vR3JpZE1hbmFnZXIudHNcbmV4cG9ydCBjbGFzcyBHcmlkTWFuYWdlciB7XG4gICAgY29uc3RydWN0b3IoZ3JpZERldGVjdG9yKSB7XG4gICAgICAgIHRoaXMuZ3JpZHMgPSBbXTtcbiAgICAgICAgdGhpcy5ncmlkSW5kZXggPSAwO1xuICAgICAgICB0aGlzLmdyaWREZXRlY3RvciA9IGdyaWREZXRlY3RvcjtcbiAgICB9XG4gICAgLyoqXG4gICAgICogU2NhbnMgdGhlIERPTSBmb3IgZ3JpZCBjb250YWluZXJzLCB1cGRhdGluZyBleGlzdGluZyBvbmVzIHdpdGggbmV3IGNoaWxkcmVuXG4gICAgICogYW5kIGFkZGluZyBhbnkgbmV3bHkgZGlzY292ZXJlZCBjb250YWluZXJzIHRvIHRoZSBpbnRlcm5hbCB0cmFja2luZyBsaXN0LlxuICAgICAqL1xuICAgIHVwZGF0ZUFuZERpc2NvdmVyR3JpZHMoKSB7XG4gICAgICAgIGNvbnN0IGdyaWRFbGVtZW50cyA9IHRoaXMuZ3JpZERldGVjdG9yLmZpbmRBbGxHcmlkQ29udGFpbmVycygpO1xuICAgICAgICBmb3IgKGNvbnN0IGdyaWRFbGVtZW50IG9mIGdyaWRFbGVtZW50cykge1xuICAgICAgICAgICAgY29uc3QgZXhpc3RpbmdHcmlkID0gdGhpcy5ncmlkcy5maW5kKGcgPT4gZy5lbGVtZW50ID09PSBncmlkRWxlbWVudCk7XG4gICAgICAgICAgICBpZiAoZXhpc3RpbmdHcmlkKSB7XG4gICAgICAgICAgICAgICAgdGhpcy51cGRhdGVHcmlkQ2hpbGRyZW4oZXhpc3RpbmdHcmlkKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHRoaXMuYWRkR3JpZChncmlkRWxlbWVudCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogUmV0dXJucyB0aGUgY29tcGxldGUgbGlzdCBvZiBhbGwgZ3JpZHMgY3VycmVudGx5IGJlaW5nIHRyYWNrZWQgYnkgdGhlIG1hbmFnZXIuXG4gICAgICogQHJldHVybnMgQW4gYXJyYXkgb2YgYWxsIHRyYWNrZWQgR3JpZE9iamVjdHMuXG4gICAgICovXG4gICAgZ2V0QWxsVHJhY2tlZEdyaWRzKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5ncmlkcztcbiAgICB9XG4gICAgLyoqXG4gICAgICogUGFja2FnZXMgYSBnaXZlbiBzZXQgb2YgZ3JpZCBvYmplY3RzIGludG8gdGhlIHN0YW5kYXJkaXplZCBHcmlkU3RydWN0dXJlIGZvcm1hdC5cbiAgICAgKiBAcmV0dXJucyBBIEdyaWRTdHJ1Y3R1cmUgb2JqZWN0IHJlYWR5IHRvIGJlIHNlbnQgZm9yIGFuYWx5c2lzLlxuICAgICAqL1xuICAgIHBhY2thZ2VHcmlkc0ZvckFuYWx5c2lzKGdyaWRzVG9QYWNrYWdlKSB7XG4gICAgICAgIGNvbnN0IGdyaWREYXRhSXRlbXMgPSBncmlkc1RvUGFja2FnZS5tYXAoZ3JpZCA9PiAoe1xuICAgICAgICAgICAgaWQ6IGdyaWQuaWQsXG4gICAgICAgICAgICBjaGlsZHJlbjogZ3JpZC5jaGlsZHJlbi5tYXAoY2hpbGQgPT4gKHtcbiAgICAgICAgICAgICAgICBpZDogY2hpbGQuaWQsXG4gICAgICAgICAgICAgICAgLy8gVGhlIHRleHQgaXMgYWxyZWFkeSBjYWNoZWQgb24gdGhlIGNoaWxkIG9iamVjdC5cbiAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZC50ZXh0IHx8ICcnLFxuICAgICAgICAgICAgfSkpLFxuICAgICAgICB9KSk7XG4gICAgICAgIHJldHVybiB7IGdyaWRzOiBncmlkRGF0YUl0ZW1zIH07XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEZpbmRzIGFuZCByZXR1cm5zIGEgc3BlY2lmaWMgY2hpbGQgSFRNTEVsZW1lbnQgZ2l2ZW4gaXRzIHVuaXF1ZSBJRC5cbiAgICAgKiBAcGFyYW0gZWxlbWVudElkIFRoZSBJRCBvZiB0aGUgZWxlbWVudCB0byBmaW5kLlxuICAgICAqIEByZXR1cm5zIFRoZSBIVE1MRWxlbWVudCBpZiBmb3VuZCwgb3RoZXJ3aXNlIG51bGwuXG4gICAgICovXG4gICAgZ2V0Q2hpbGRFbGVtZW50QnlJZChlbGVtZW50SWQpIHtcbiAgICAgICAgZm9yIChjb25zdCBncmlkIG9mIHRoaXMuZ3JpZHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGZvdW5kQ2hpbGQgPSBncmlkLmNoaWxkcmVuLmZpbmQoY2hpbGQgPT4gY2hpbGQuaWQgPT09IGVsZW1lbnRJZCk7XG4gICAgICAgICAgICBpZiAoZm91bmRDaGlsZCAmJiBmb3VuZENoaWxkLmVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZm91bmRDaGlsZC5lbGVtZW50O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBhZGRHcmlkKGdyaWRFbGVtZW50KSB7XG4gICAgICAgIGNvbnN0IGdyaWRJZCA9IGBnJHsrK3RoaXMuZ3JpZEluZGV4fWA7XG4gICAgICAgIGNvbnN0IGdyaWRPYmplY3QgPSB7XG4gICAgICAgICAgICBpZDogZ3JpZElkLFxuICAgICAgICAgICAgZWxlbWVudDogZ3JpZEVsZW1lbnQsXG4gICAgICAgICAgICBjaGlsZHJlbjogW11cbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy51cGRhdGVHcmlkQ2hpbGRyZW4oZ3JpZE9iamVjdCk7XG4gICAgICAgIHRoaXMuZ3JpZHMucHVzaChncmlkT2JqZWN0KTtcbiAgICB9XG4gICAgdXBkYXRlR3JpZENoaWxkcmVuKGdyaWQpIHtcbiAgICAgICAgY29uc3QgdmFsaWRDaGlsZHJlbkVsZW1lbnRzID0gdGhpcy5ncmlkRGV0ZWN0b3IuZ2V0VmFsaWRHcmlkQ2hpbGRyZW4oZ3JpZC5lbGVtZW50KTtcbiAgICAgICAgbGV0IG1heENoaWxkSW5kZXggPSBncmlkLmNoaWxkcmVuLnJlZHVjZSgobWF4LCBjaGlsZCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgbWF0Y2ggPSBjaGlsZC5pZC5tYXRjaCgvYyhcXGQrKSQvKTtcbiAgICAgICAgICAgIHJldHVybiBtYXRjaCA/IE1hdGgubWF4KG1heCwgcGFyc2VJbnQobWF0Y2hbMV0sIDEwKSkgOiBtYXg7XG4gICAgICAgIH0sIC0xKTtcbiAgICAgICAgZm9yIChjb25zdCBjaGlsZEVsZW1lbnQgb2YgdmFsaWRDaGlsZHJlbkVsZW1lbnRzKSB7XG4gICAgICAgICAgICBjb25zdCBpc0FscmVhZHlUcmFja2VkID0gZ3JpZC5jaGlsZHJlbi5zb21lKGMgPT4gYy5lbGVtZW50ID09PSBjaGlsZEVsZW1lbnQpO1xuICAgICAgICAgICAgaWYgKCFpc0FscmVhZHlUcmFja2VkKSB7XG4gICAgICAgICAgICAgICAgbWF4Q2hpbGRJbmRleCsrO1xuICAgICAgICAgICAgICAgIC8vIFJldmVydCB0byB0aGUgb3JpZ2luYWwgR3JpZENoaWxkIHR5cGUsIHdoaWNoIGluY2x1ZGVzIHRoZSAndGV4dCcgcHJvcGVydHkuXG4gICAgICAgICAgICAgICAgY29uc3QgY2hpbGRPYmplY3QgPSB7XG4gICAgICAgICAgICAgICAgICAgIGlkOiBgJHtncmlkLmlkfWMke21heENoaWxkSW5kZXh9YCxcbiAgICAgICAgICAgICAgICAgICAgZWxlbWVudDogY2hpbGRFbGVtZW50LFxuICAgICAgICAgICAgICAgICAgICB0ZXh0OiBjaGlsZEVsZW1lbnQuaW5uZXJUZXh0IHx8ICcnIC8vIENhY2hlIHRoZSB0ZXh0IGF0IHRpbWUgb2YgZGlzY292ZXJ5XG4gICAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgICBncmlkLmNoaWxkcmVuLnB1c2goY2hpbGRPYmplY3QpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxufVxuIiwiLy8gc3JjL2NvbnRlbnQvbWVzc2FnaW5nL01lc3NhZ2VIYW5kbGVyLnRzXG5pbXBvcnQgeyBNRVNTQUdFX1RZUEVTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG4vKipcbiAqIEhhbmRsZXMgYWxsIG1lc3NhZ2UgY29tbXVuaWNhdGlvbiBmb3IgdGhlIGNvbnRlbnQgc2NyaXB0LFxuICogYm90aCBzZW5kaW5nIG1lc3NhZ2VzIHRvIHRoZSBiYWNrZ3JvdW5kIGFuZCByZWNlaXZpbmcgY29tbWFuZHMgZnJvbSBpdC5cbiAqL1xuZXhwb3J0IGNsYXNzIE1lc3NhZ2VIYW5kbGVyIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5zZXR1cE1lc3NhZ2VMaXN0ZW5lcigpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTZW5kcyB0aGUgcGFja2FnZWQgZ3JpZCBzdHJ1Y3R1cmUgdG8gdGhlIGJhY2tncm91bmQgc2NyaXB0IGZvciBhbmFseXNpcy5cbiAgICAgKi9cbiAgICBhc3luYyBzZW5kR3JpZEZvckFuYWx5c2lzKGdyaWRTdHJ1Y3R1cmUpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2Uoe1xuICAgICAgICAgICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuQU5BTFlaRV9HUklEX1NUUlVDVFVSRSxcbiAgICAgICAgICAgICAgICBncmlkU3RydWN0dXJlLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXR1cm4gcmVzcG9uc2U7XG4gICAgICAgIH1cbiAgICAgICAgY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICAvLyBUaGlzIGNhbiBoYXBwZW4gaWYgdGhlIGJhY2tncm91bmQgc2NyaXB0IGlzIG5vdCByZWFkeSwgd2hpY2ggaXMgbm9ybWFsIG9uIGluc3RhbGwvdXBkYXRlLlxuICAgICAgICAgICAgY29uc29sZS53YXJuKFwiQ291bGQgbm90IHNlbmQgZ3JpZCBmb3IgYW5hbHlzaXMuIEJhY2tncm91bmQgbWF5IG5vdCBiZSByZWFkeS5cIiwgZXJyb3IpO1xuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogTGlzdGVucyBmb3IgaW5jb21pbmcgY29tbWFuZHMgZnJvbSB0aGUgYmFja2dyb3VuZCBzY3JpcHQuXG4gICAgICovXG4gICAgc2V0dXBNZXNzYWdlTGlzdGVuZXIoKSB7XG4gICAgICAgIGNocm9tZS5ydW50aW1lLm9uTWVzc2FnZS5hZGRMaXN0ZW5lcigobWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpID0+IHtcbiAgICAgICAgICAgIHN3aXRjaCAobWVzc2FnZS50eXBlKSB7XG4gICAgICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLkhJREVfR1JJRF9DSElMRFJFTjpcbiAgICAgICAgICAgICAgICAgICAgaWYgKHRoaXMub25IaWRlR3JpZENoaWxkcmVuICYmIEFycmF5LmlzQXJyYXkobWVzc2FnZS5lbGVtZW50SWRzKSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5vbkhpZGVHcmlkQ2hpbGRyZW4obWVzc2FnZS5lbGVtZW50SWRzKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICBjYXNlIE1FU1NBR0VfVFlQRVMuRU5BQkxFOlxuICAgICAgICAgICAgICAgICAgICBpZiAodGhpcy5vblRvZ2dsZUV4dGVuc2lvbikge1xuICAgICAgICAgICAgICAgICAgICAgICAgdGhpcy5vblRvZ2dsZUV4dGVuc2lvbih7IGVuYWJsZWQ6IHRydWUgfSk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgY2FzZSBNRVNTQUdFX1RZUEVTLkRJU0FCTEU6XG4gICAgICAgICAgICAgICAgICAgIGlmICh0aGlzLm9uVG9nZ2xlRXh0ZW5zaW9uKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB0aGlzLm9uVG9nZ2xlRXh0ZW5zaW9uKHsgZW5hYmxlZDogZmFsc2UgfSk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICAvLyBSZXR1cm4gdHJ1ZSB0byBpbmRpY2F0ZSB5b3UgbWlnaHQgc2VuZCBhIHJlc3BvbnNlIGFzeW5jaHJvbm91c2x5IChnb29kIHByYWN0aWNlKVxuICAgICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH0pO1xuICAgIH1cbn1cbiIsIi8vIHNyYy9jb250ZW50L3VpL0VsZW1lbnRFZmZlY3RzLnRzXG5leHBvcnQgY2xhc3MgRWxlbWVudEVmZmVjdHMge1xuICAgIGNvbnN0cnVjdG9yKCkge1xuICAgICAgICB0aGlzLkJMVVJfQ1NTX0NMQVNTID0gJ3RvcGF6LWVsZW1lbnQtYmx1cnJlZCc7XG4gICAgICAgIHRoaXMuTUVUSE9EX1RPX0NMQVNTID0ge1xuICAgICAgICAgICAgZGlzcGxheTogJ3RvcGF6LWhpZGRlbi1kaXNwbGF5JyxcbiAgICAgICAgICAgIGhlaWdodDogJ3RvcGF6LWhpZGRlbi1oZWlnaHQnLFxuICAgICAgICAgICAgaGlnaGxpZ2h0aW5nOiAndG9wYXotaGlnaGxpZ2h0ZWQtZWxlbWVudCcsXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuYWZmZWN0ZWRFbGVtZW50cyA9IG5ldyBNYXAoKTtcbiAgICB9XG4gICAgYmx1ckVsZW1lbnRzKGNoaWxkcmVuKSB7XG4gICAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgY2hpbGRyZW4pIHtcbiAgICAgICAgICAgIGlmIChjaGlsZC5lbGVtZW50ICYmICF0aGlzLmFmZmVjdGVkRWxlbWVudHMuaGFzKGNoaWxkLmlkKSkge1xuICAgICAgICAgICAgICAgIGNoaWxkLmVsZW1lbnQuY2xhc3NMaXN0LmFkZCh0aGlzLkJMVVJfQ1NTX0NMQVNTKTtcbiAgICAgICAgICAgICAgICB0aGlzLmFmZmVjdGVkRWxlbWVudHMuc2V0KGNoaWxkLmlkLCB7IGVsZW1lbnQ6IGNoaWxkLmVsZW1lbnQsIG1ldGhvZDogJ2JsdXInIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIHVuYmx1ckVsZW1lbnRzKGVsZW1lbnRJZHMpIHtcbiAgICAgICAgZm9yIChjb25zdCBpZCBvZiBlbGVtZW50SWRzKSB7XG4gICAgICAgICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuYWZmZWN0ZWRFbGVtZW50cy5nZXQoaWQpO1xuICAgICAgICAgICAgaWYgKHN0YXRlICYmIHN0YXRlLm1ldGhvZCA9PT0gJ2JsdXInKSB7XG4gICAgICAgICAgICAgICAgc3RhdGUuZWxlbWVudC5jbGFzc0xpc3QucmVtb3ZlKHRoaXMuQkxVUl9DU1NfQ0xBU1MpO1xuICAgICAgICAgICAgICAgIHRoaXMuYWZmZWN0ZWRFbGVtZW50cy5kZWxldGUoaWQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIGhpZGVFbGVtZW50c0J5SWRzKGVsZW1lbnRJZHMsIGdyaWRNYW5hZ2VyLCBtZXRob2QpIHtcbiAgICAgICAgbGV0IGFmZmVjdGVkQ291bnQgPSAwO1xuICAgICAgICBjb25zdCBjc3NDbGFzcyA9IHRoaXMuTUVUSE9EX1RPX0NMQVNTW21ldGhvZF07XG4gICAgICAgIGZvciAoY29uc3QgaWQgb2YgZWxlbWVudElkcykge1xuICAgICAgICAgICAgY29uc3QgZWxlbWVudCA9IGdyaWRNYW5hZ2VyLmdldENoaWxkRWxlbWVudEJ5SWQoaWQpO1xuICAgICAgICAgICAgaWYgKGVsZW1lbnQpIHtcbiAgICAgICAgICAgICAgICBlbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUodGhpcy5CTFVSX0NTU19DTEFTUyk7XG4gICAgICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QuYWRkKGNzc0NsYXNzKTtcbiAgICAgICAgICAgICAgICB0aGlzLmFmZmVjdGVkRWxlbWVudHMuc2V0KGlkLCB7IGVsZW1lbnQsIG1ldGhvZCB9KTtcbiAgICAgICAgICAgICAgICBhZmZlY3RlZENvdW50Kys7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIGFmZmVjdGVkQ291bnQ7XG4gICAgfVxuICAgIHJlc3RvcmVBbGwoKSB7XG4gICAgICAgIGZvciAoY29uc3QgW2lkLCBzdGF0ZV0gb2YgdGhpcy5hZmZlY3RlZEVsZW1lbnRzLmVudHJpZXMoKSkge1xuICAgICAgICAgICAgaWYgKGRvY3VtZW50LmJvZHkuY29udGFpbnMoc3RhdGUuZWxlbWVudCkpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBjbGFzc1RvUmVtb3ZlID0gc3RhdGUubWV0aG9kID09PSAnYmx1cidcbiAgICAgICAgICAgICAgICAgICAgPyB0aGlzLkJMVVJfQ1NTX0NMQVNTXG4gICAgICAgICAgICAgICAgICAgIDogdGhpcy5NRVRIT0RfVE9fQ0xBU1Nbc3RhdGUubWV0aG9kXTtcbiAgICAgICAgICAgICAgICBzdGF0ZS5lbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoY2xhc3NUb1JlbW92ZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hZmZlY3RlZEVsZW1lbnRzLmNsZWFyKCk7XG4gICAgfVxuICAgIGhpZGVFbGVtZW50c0J5U2VsZWN0b3Ioc2VsZWN0b3JzLCBtZXRob2QpIHtcbiAgICAgICAgaWYgKCFzZWxlY3RvcnMgfHwgc2VsZWN0b3JzLmxlbmd0aCA9PT0gMClcbiAgICAgICAgICAgIHJldHVybiAwO1xuICAgICAgICBsZXQgYWZmZWN0ZWRDb3VudCA9IDA7XG4gICAgICAgIGNvbnN0IGNzc0NsYXNzID0gdGhpcy5NRVRIT0RfVE9fQ0xBU1NbbWV0aG9kXTtcbiAgICAgICAgY29uc3QgdW5pcXVlRWxlbWVudHNUb0hpZGUgPSBuZXcgU2V0KCk7XG4gICAgICAgIGZvciAoY29uc3Qgc2VsZWN0b3Igb2Ygc2VsZWN0b3JzKSB7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoc2VsZWN0b3IpLmZvckVhY2goZWwgPT4gdW5pcXVlRWxlbWVudHNUb0hpZGUuYWRkKGVsKSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjYXRjaCAoZSkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUud2FybihgRWxlbWVudEVmZmVjdHM6IEludmFsaWQgc2VsZWN0b3I6IFwiJHtzZWxlY3Rvcn1cImApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGZvciAoY29uc3QgZWxlbWVudCBvZiB1bmlxdWVFbGVtZW50c1RvSGlkZSkge1xuICAgICAgICAgICAgbGV0IGVsZW1lbnRJZCA9IGVsZW1lbnQuZGF0YXNldC50b3BhekNvbGxhcHNlSWQ7XG4gICAgICAgICAgICBpZiAoIWVsZW1lbnRJZCkge1xuICAgICAgICAgICAgICAgIGVsZW1lbnRJZCA9IGB0b3Bhei1jb2xsYXBzZS0ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnN1YnN0cigyLCA5KX1gO1xuICAgICAgICAgICAgICAgIGVsZW1lbnQuZGF0YXNldC50b3BhekNvbGxhcHNlSWQgPSBlbGVtZW50SWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAodGhpcy5hZmZlY3RlZEVsZW1lbnRzLmhhcyhlbGVtZW50SWQpKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgZWxlbWVudC5jbGFzc0xpc3QuYWRkKGNzc0NsYXNzKTtcbiAgICAgICAgICAgIHRoaXMuYWZmZWN0ZWRFbGVtZW50cy5zZXQoZWxlbWVudElkLCB7IGVsZW1lbnQsIG1ldGhvZCB9KTtcbiAgICAgICAgICAgIGFmZmVjdGVkQ291bnQrKztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gYWZmZWN0ZWRDb3VudDtcbiAgICB9XG59XG4iLCIvLyAtLS0gTWVzc2FnZSBUeXBlcyAtLS1cbmV4cG9ydCBjb25zdCBNRVNTQUdFX1RZUEVTID0ge1xuICAgIEVYVEVOU0lPTl9UT0dHTEVEOiBcIkVYVEVOU0lPTl9UT0dHTEVEXCIsXG4gICAgQU5BTFlaRV9HUklEX1NUUlVDVFVSRTogXCJBTkFMWVpFX0dSSURfU1RSVUNUVVJFXCIsXG4gICAgSElERV9HUklEX0NISUxEUkVOOiBcIkhJREVfR1JJRF9DSElMRFJFTlwiLFxuICAgIC8vIFRoZXNlIG1lc3NhZ2UgdHlwZXMgcmVmbGVjdCB0aGUgXCJTaW1wbGUgTW9kZVwiIGFic3RyYWN0aW9uXG4gICAgR0VUX1NJVEVfU0VUVElOR1M6IFwiR0VUX1NJVEVfU0VUVElOR1NcIixcbiAgICBVUERBVEVfQ1VTVE9NX0xJU1RTOiBcIlVQREFURV9DVVNUT01fTElTVFNcIixcbiAgICBESVNBQkxFOiBcIkRJU0FCTEVcIixcbiAgICBFTkFCTEU6IFwiRU5BQkxFXCIsXG59O1xuZXhwb3J0IGNvbnN0IENPTlRFTlRfRVZFTlRTID0ge1xuICAgIERPTV9NVVRBVEVEOiAnY29udGVudDpkb20tbXV0YXRlZCcsXG59O1xuLy8gLS0tIFN0b3JhZ2UgS2V5cyAtLS1cbmV4cG9ydCBjb25zdCBTVE9SQUdFX0tFWVMgPSB7XG4gICAgRVhURU5TSU9OX0VOQUJMRUQ6IFwidG9wYXpfZXh0ZW5zaW9uRW5hYmxlZFwiLFxuICAgIFBST0ZJTEVTOiBcInRvcGF6X3Byb2ZpbGVzXCIsIC8vIFdlIGtlZXAgc3RvcmluZyBwcm9maWxlc1xufTtcbi8vIC0tLSBEZWZhdWx0IFByb2ZpbGVzIC0tLVxuLy8gVGhpcyBjb25zdGFudCBiZWNvbWVzIHRoZSBibHVlcHJpbnQgZm9yIHRoZSBpbml0aWFsIHN0YXRlLlxuZXhwb3J0IGNvbnN0IERFRkFVTFRfUFJPRklMRVMgPSBbXG4gICAge1xuICAgICAgICBwcm9maWxlTmFtZTogXCJZb3VUdWJlIERlZmF1bHRcIixcbiAgICAgICAgaXNFbmFibGVkOiB0cnVlLFxuICAgICAgICBpc0RlZmF1bHQ6IHRydWUsXG4gICAgICAgIHdoaXRlbGlzdFRhZ3M6IFtdLFxuICAgICAgICBibGFja2xpc3RUYWdzOiBbXCJjbGlja2JhaXRcIiwgXCJzaG9ydHNcIiwgXCJ5b3V0dWJlIHNob3J0c1wiLCBcImRyYW1hXCIsIFwicHJhbmtzXCJdLFxuICAgICAgICBjdXN0b21XaGl0ZWxpc3Q6IFtdLFxuICAgICAgICBjdXN0b21CbGFja2xpc3Q6IFtdLFxuICAgICAgICBhbGxvd2VkV2Vic2l0ZXM6IFtcInlvdXR1YmUuY29tXCJdLFxuICAgIH0sXG4gICAgLy8gLi4uIG90aGVyIGRlZmF1bHQgcHJvZmlsZXMgZm9yIHR3aXR0ZXIsIGxpbmtlZGluLCBldGMuXG5dO1xuZXhwb3J0IGNvbnN0IEhBUkRDT0RFRF9UQUdTX1RPX0lHTk9SRSA9IG5ldyBTZXQoW1xuICAgIFwiU0NSSVBUXCIsIFwiU1RZTEVcIiwgXCJMSU5LXCIsIFwiTk9TQ1JJUFRcIiwgXCJNRVRBXCIsIFwiVElUTEVcIlxuXSk7XG5leHBvcnQgY29uc3QgU0lNUExFX0NPTlRFTlRfVEFHUyA9IG5ldyBTZXQoW1xuICAgIFwiUFwiLCBcIlNQQU5cIiwgXCJBXCIsIFwiTElcIiwgXCJIMVwiLCBcIkgyXCIsIFwiSDNcIiwgXCJINFwiLCBcIkg1XCIsIFwiSDZcIixcbiAgICBcIkVNXCIsIFwiU1RST05HXCIsIFwiSVwiLCBcIkJcIiwgXCJVXCIsIFwiU1VCXCIsIFwiU1VQXCIsIFwiQ09ERVwiLCBcIklNR1wiXG5dKTtcbiIsIi8vIFRoZSBtb2R1bGUgY2FjaGVcbnZhciBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX18gPSB7fTtcblxuLy8gVGhlIHJlcXVpcmUgZnVuY3Rpb25cbmZ1bmN0aW9uIF9fd2VicGFja19yZXF1aXJlX18obW9kdWxlSWQpIHtcblx0Ly8gQ2hlY2sgaWYgbW9kdWxlIGlzIGluIGNhY2hlXG5cdHZhciBjYWNoZWRNb2R1bGUgPSBfX3dlYnBhY2tfbW9kdWxlX2NhY2hlX19bbW9kdWxlSWRdO1xuXHRpZiAoY2FjaGVkTW9kdWxlICE9PSB1bmRlZmluZWQpIHtcblx0XHRyZXR1cm4gY2FjaGVkTW9kdWxlLmV4cG9ydHM7XG5cdH1cblx0Ly8gQ3JlYXRlIGEgbmV3IG1vZHVsZSAoYW5kIHB1dCBpdCBpbnRvIHRoZSBjYWNoZSlcblx0dmFyIG1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF0gPSB7XG5cdFx0Ly8gbm8gbW9kdWxlLmlkIG5lZWRlZFxuXHRcdC8vIG5vIG1vZHVsZS5sb2FkZWQgbmVlZGVkXG5cdFx0ZXhwb3J0czoge31cblx0fTtcblxuXHQvLyBFeGVjdXRlIHRoZSBtb2R1bGUgZnVuY3Rpb25cblx0X193ZWJwYWNrX21vZHVsZXNfX1ttb2R1bGVJZF0obW9kdWxlLCBtb2R1bGUuZXhwb3J0cywgX193ZWJwYWNrX3JlcXVpcmVfXyk7XG5cblx0Ly8gUmV0dXJuIHRoZSBleHBvcnRzIG9mIHRoZSBtb2R1bGVcblx0cmV0dXJuIG1vZHVsZS5leHBvcnRzO1xufVxuXG4iLCIvLyBkZWZpbmUgZ2V0dGVyIGZ1bmN0aW9ucyBmb3IgaGFybW9ueSBleHBvcnRzXG5fX3dlYnBhY2tfcmVxdWlyZV9fLmQgPSAoZXhwb3J0cywgZGVmaW5pdGlvbikgPT4ge1xuXHRmb3IodmFyIGtleSBpbiBkZWZpbml0aW9uKSB7XG5cdFx0aWYoX193ZWJwYWNrX3JlcXVpcmVfXy5vKGRlZmluaXRpb24sIGtleSkgJiYgIV9fd2VicGFja19yZXF1aXJlX18ubyhleHBvcnRzLCBrZXkpKSB7XG5cdFx0XHRPYmplY3QuZGVmaW5lUHJvcGVydHkoZXhwb3J0cywga2V5LCB7IGVudW1lcmFibGU6IHRydWUsIGdldDogZGVmaW5pdGlvbltrZXldIH0pO1xuXHRcdH1cblx0fVxufTsiLCJfX3dlYnBhY2tfcmVxdWlyZV9fLm8gPSAob2JqLCBwcm9wKSA9PiAoT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKG9iaiwgcHJvcCkpIiwiLy8gZGVmaW5lIF9fZXNNb2R1bGUgb24gZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5yID0gKGV4cG9ydHMpID0+IHtcblx0aWYodHlwZW9mIFN5bWJvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgU3ltYm9sLnRvU3RyaW5nVGFnKSB7XG5cdFx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIFN5bWJvbC50b1N0cmluZ1RhZywgeyB2YWx1ZTogJ01vZHVsZScgfSk7XG5cdH1cblx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsICdfX2VzTW9kdWxlJywgeyB2YWx1ZTogdHJ1ZSB9KTtcbn07IiwiLy8gc3JjL2NvbnRlbnQvaW5kZXgudHNcbmltcG9ydCB7IEV4dGVuc2lvbkNvbnRyb2xsZXIgfSBmcm9tIFwiLi9jb3JlL0V4dGVuc2lvbkNvbnRyb2xsZXJcIjtcbmNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgRXh0ZW5zaW9uQ29udHJvbGxlcigpO1xuLy8gVXNlIHRoZSBET01Db250ZW50TG9hZGVkIGV2ZW50IHRvIGtpY2sgb2ZmIHRoZSBmdWxsIGluaXRpYWxpemF0aW9uLFxuLy8gd2hpY2ggbm93IGluY2x1ZGVzIGxvYWRpbmcgdGhlIGNvbmZpZ3VyYXRpb24uXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IGNvbnRyb2xsZXIuaW5pdGlhbGl6ZSgpKTtcbn1cbmVsc2Uge1xuICAgIGNvbnRyb2xsZXIuaW5pdGlhbGl6ZSgpO1xufVxuIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9