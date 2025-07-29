import { EventBus } from "./EventBus.js";
import { StateManager } from "../managers/StateManager.js";
import { TabManager } from "../managers/TabManager.js";
import { MessageRouter } from "../managers/MessageRouter.js";
import { API } from "../api.js";
import { MESSAGE_TYPES } from "../../shared/constants.js";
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
    setupEventListeners() {
        this.eventBus.on('EXTENSION_TOGGLED', this.handleExtensionStateChange.bind(this));
    }
    registerMessageHandlers() {
        this.messageRouter.registerHandler(MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE, this.handleAnalyzeGridStructure.bind(this));
        this.messageRouter.registerHandler(MESSAGE_TYPES.EXTENSION_TOGGLED, this.handleExtensionToggled.bind(this));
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
        try {
            const { gridStructure } = message;
            const tabId = sender.tab?.id;
            const url = sender.tab?.url;
            if (!gridStructure || !tabId || !url) {
                return { success: false, error: "Missing required data" };
            }
            // Fire and forget - analyze in background
            this.analyzeGridStructure(gridStructure, url, tabId);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: "Analysis failed" };
        }
    }
    async handleGetSiteSettings(message) {
        return { success: false };
    }
    async handleUpdateCustomLists(message) {
        return { success: false };
    }
    async analyzeGridStructure(gridStructure, url, tabId) {
        try {
            const hostname = new URL(url).hostname.replace('www.', '');
            const profile = this.getActiveProfileForSite(hostname);
            if (!profile)
                return;
            const whitelist = [...profile.whitelistTags, ...profile.customWhitelist];
            const blacklist = [...profile.blacklistTags, ...profile.customBlacklist];
            const response = await this.api.fetchDistractingChunks(gridStructure, url, whitelist, blacklist);
            if (response.success && response.data) {
                // Send hide command back to content script
                await chrome.tabs.sendMessage(tabId, {
                    type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
                    elementIds: response.data
                });
            }
        }
        catch (error) {
            console.error('Grid analysis failed:', error);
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
        const messageType = data.enabled ? MESSAGE_TYPES.ENABLE : MESSAGE_TYPES.DISABLE;
        this.tabManager.sendMessageToAllTabs({ type: messageType });
    }
}
