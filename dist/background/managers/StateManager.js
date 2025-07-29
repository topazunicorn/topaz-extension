import { DEFAULT_PROFILES } from "../../shared/constants.js";
export class StateManager {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.state = {
            extensionEnabled: true,
            profiles: [],
        };
    }
    async initialize() {
        await this.loadState();
    }
    async loadState() {
        // TODO: Load from chrome.storage.local
        // For now, initialize with default profiles
        this.state.profiles = [...DEFAULT_PROFILES];
    }
    async saveState() {
        // TODO: Save to chrome.storage.local
    }
    getState() {
        return this.state;
    }
    async setExtensionEnabled(enabled) {
        this.state.extensionEnabled = enabled;
        await this.saveState();
        this.eventBus.emit('EXTENSION_TOGGLED', { enabled });
    }
    async getRulesForSite(hostname) {
        return { whitelist: [], blacklist: [] };
    }
    async updateCustomListsForSite(hostname, customWhitelist, customBlacklist) { }
}
