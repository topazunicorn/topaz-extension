export class StateManager {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.state = {
            extensionEnabled: true,
            profiles: [],
        };
    }
    async initialize() { }
    async loadState() { }
    async saveState() { }
    async setExtensionEnabled(enabled) { }
    async getRulesForSite(hostname) {
        return { whitelist: [], blacklist: [] };
    }
    async updateCustomListsForSite(hostname, customWhitelist, customBlacklist) { }
}
