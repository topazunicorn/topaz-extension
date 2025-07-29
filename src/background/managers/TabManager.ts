export class TabManager {
  constructor() {
    this.setupTabListeners();
  }

  private setupTabListeners(): void {
    chrome.tabs.onCreated.addListener(this.handleTabCreated.bind(this));
    chrome.tabs.onUpdated.addListener(this.handleTabUpdated.bind(this));
    chrome.tabs.onRemoved.addListener(this.handleTabRemoved.bind(this));
  }

  private handleTabCreated(tab: chrome.tabs.Tab): void {
    // Tab creation handled by manifest content script injection
  }

  private handleTabUpdated(
    tabId: number, 
    changeInfo: { url?: string; status?: string; }, 
    tab: chrome.tabs.Tab
  ): void {
    if (changeInfo.url) {
      // URL changed - notify content script to reset
      this.sendMessageToTab(tabId, { type: 'URL_CHANGED', url: changeInfo.url });
    }
  }

  private handleTabRemoved(tabId: number): void {
    // Cleanup any tab-specific data if needed
  }

  public async sendMessageToTab(tabId: number, message: any): Promise<any> {
    try {
      return await chrome.tabs.sendMessage(tabId, message);
    } catch (error) {
      // Tab might not have content script - ignore gracefully
      return null;
    }
  }

  public async sendMessageToAllTabs(message: any): Promise<void> {
    try {
      const tabs = await chrome.tabs.query({});
      const promises = tabs.map(tab => {
        if (tab.id) {
          return this.sendMessageToTab(tab.id, message);
        }
        return Promise.resolve(null);
      });
      await Promise.allSettled(promises);
    } catch (error) {
      console.error('Failed to broadcast message to tabs:', error);
    }
  }
}
