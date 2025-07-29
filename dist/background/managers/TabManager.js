export class TabManager {
    constructor() {
        this.setupTabListeners();
    }
    setupTabListeners() {
        chrome.tabs.onCreated.addListener(this.handleTabCreated.bind(this));
        chrome.tabs.onUpdated.addListener(this.handleTabUpdated.bind(this));
        chrome.tabs.onRemoved.addListener(this.handleTabRemoved.bind(this));
    }
    handleTabCreated(tab) {
        // Tab creation handled by manifest content script injection
    }
    handleTabUpdated(tabId, changeInfo, tab) {
        if (changeInfo.url) {
            // URL changed - notify content script to reset
            this.sendMessageToTab(tabId, { type: 'URL_CHANGED', url: changeInfo.url });
        }
    }
    handleTabRemoved(tabId) {
        // Cleanup any tab-specific data if needed
    }
    async sendMessageToTab(tabId, message) {
        try {
            return await chrome.tabs.sendMessage(tabId, message);
        }
        catch (error) {
            // Tab might not have content script - ignore gracefully
            return null;
        }
    }
    async sendMessageToAllTabs(message) {
        try {
            const tabs = await chrome.tabs.query({});
            const promises = tabs.map(tab => {
                if (tab.id) {
                    return this.sendMessageToTab(tab.id, message);
                }
                return Promise.resolve(null);
            });
            await Promise.allSettled(promises);
        }
        catch (error) {
            console.error('Failed to broadcast message to tabs:', error);
        }
    }
}
