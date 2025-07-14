import { MESSAGE_TYPES, TIMEOUTS, LIST_TYPES } from '../utils/constants.js';

export class StorageManager {
  constructor(state, messageManager) {
    this.state = state;
    this.messageManager = messageManager;
  }

  async loadExtensionState() {
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      this.state.isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
    } catch (error) {
      console.error('Failed to load extension state:', error);
      this.state.isExtensionEnabled = true;
    }
  }

  async loadStatsFromStorage() {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Storage timeout')), TIMEOUTS.STORAGE_TIMEOUT)
      );

      const storagePromise = chrome.storage.local.get([
        "topazSiteStats",
        "topazGlobalStats",
      ]);

      const result = await Promise.race([storagePromise, timeoutPromise]);

      if (result.topazGlobalStats) {
        this.state.globalStats = { ...this.state.globalStats, ...result.topazGlobalStats };
      }
    } catch (error) {
      console.warn('Failed to load stats from storage:', error);
      // Use default values on error
    }
  }

  async getCurrentSiteStats() {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Tabs query timeout')), TIMEOUTS.TABS_QUERY_TIMEOUT)
      );

      const tabsPromise = chrome.tabs.query({ active: true, currentWindow: true });
      const tabs = await Promise.race([tabsPromise, timeoutPromise]);

      if (tabs[0]?.url) {
        const url = new URL(tabs[0].url);
        this.state.currentHostname = url.hostname.replace(/^www\./, "");

        const storageKey = `topaz_stats_${this.state.currentHostname}`;

        const storageTimeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Storage timeout')), 1000)
        );

        const storagePromise = chrome.storage.local.get([storageKey]);
        const result = await Promise.race([storagePromise, storageTimeoutPromise]);

        if (result[storageKey]) {
          this.state.siteStats.totalBlocked = result[storageKey].blockedToday || 0;
        }
      }
    } catch (error) {
      console.warn('Failed to load current site stats:', error);
      // Use default values on error
    }
  }



  async refreshStats() {
    try {
      // Load stats with timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Refresh stats timeout')), TIMEOUTS.REFRESH_STATS_TIMEOUT)
      );

      const refreshPromise = (async () => {
        await this.getCurrentSiteStats();

        const result = await chrome.storage.local.get(["topazGlobalStats"]);
        if (result.topazGlobalStats) {
          this.state.globalStats = { ...this.state.globalStats, ...result.topazGlobalStats };
        }
      })();

      await Promise.race([refreshPromise, timeoutPromise]);
    } catch (error) {
      console.warn('Failed to refresh stats:', error);
      // Continue with current values even if refresh failed
    }
  }
}  