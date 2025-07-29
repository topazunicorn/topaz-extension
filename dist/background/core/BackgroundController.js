import { EventBus } from "./EventBus.js";
import { StateManager } from "../managers/StateManager.js";
import { TabManager } from "../managers/TabManager.js";
import { MessageRouter } from "../managers/MessageRouter.js";
import { API } from "../api.js";
export class BackgroundController {
    constructor() {
        this.eventBus = new EventBus();
        this.api = new API();
        this.stateManager = new StateManager(this.eventBus);
        this.tabManager = new TabManager();
        this.messageRouter = new MessageRouter(this.eventBus);
        this.registerMessageHandlers();
        this.setupEventListeners();
    }
    async initialize() {
        await this.stateManager.initialize();
    }
    setupEventListeners() { }
    registerMessageHandlers() { }
    // --- Message Handlers ---
    async handleExtensionToggled(message) {
        return { success: false };
    }
    async handleAnalyzeGridStructure(message, sender) {
        return { success: false };
    }
    async handleGetSiteSettings(message) {
        return { success: false };
    }
    async handleUpdateCustomLists(message) {
        return { success: false };
    }
    async analyzeGridStructure(gridStructure, url, tabId) { }
}
