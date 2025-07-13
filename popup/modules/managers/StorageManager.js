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

  async loadListsFromStorage() {
    console.log('🔍 [STORAGE] loadListsFromStorage called');

    try {
      // Get current URL
      console.log('🔍 [STORAGE] Getting current tab');
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('🔍 [STORAGE] Active tabs:', tabs);

      const currentUrl = tabs[0]?.url || '';
      console.log('🔍 [STORAGE] Current URL:', currentUrl);

      const message = {
        type: MESSAGE_TYPES.GET_TAGS_FOR_WEBSITE,
        url: currentUrl
      };

      const response = await this.messageManager.sendMessageToBackground(message);

      if (response?.type === MESSAGE_TYPES.GET_TAGS_FOR_WEBSITE) {
        console.log('✅ [STORAGE] Valid response received');

        // Update defaults from backend
        this.state.setDefaultList(LIST_TYPES.WHITELIST, response.defaultWhitelist || []);
        this.state.setDefaultList(LIST_TYPES.BLACKLIST, response.defaultBlacklist || []);

        console.log('🔍 [STORAGE] Default whitelist:', this.state.defaultWhitelist);
        console.log('🔍 [STORAGE] Default blacklist:', this.state.defaultBlacklist);

        // Set current lists - if either is empty, load the default versions
        let finalWhitelist = response.whitelist || [];
        let finalBlacklist = response.blacklist || [];

        if (finalWhitelist.length === 0) {
          console.log('🔍 [STORAGE] Whitelist is empty, loading default whitelist');
          finalWhitelist = [...this.state.defaultWhitelist];
        }

        if (finalBlacklist.length === 0) {
          console.log('🔍 [STORAGE] Blacklist is empty, loading default blacklist');
          finalBlacklist = [...this.state.defaultBlacklist];
        }

        this.state.setList(LIST_TYPES.WHITELIST, finalWhitelist);
        this.state.setList(LIST_TYPES.BLACKLIST, finalBlacklist);

        // Store original lists for comparison
        this.state.setOriginalList(LIST_TYPES.WHITELIST, [...finalWhitelist]);
        this.state.setOriginalList(LIST_TYPES.BLACKLIST, [...finalBlacklist]);

        // Initialize chip states as 'original'
        this.state.initializeChipStates();

        console.log('🔍 [STORAGE] Final whitelist after defaults check:', this.state.whitelist);
        console.log('🔍 [STORAGE] Final blacklist after defaults check:', this.state.blacklist);

      } else {
        console.error('❌ [STORAGE] Invalid response type or missing response');
        console.error('❌ [STORAGE] Expected type: GET_TAGS_FOR_WEBSITE, got:', response?.type);

        // Fallback to empty arrays if message fails
        this.state.setList(LIST_TYPES.WHITELIST, []);
        this.state.setList(LIST_TYPES.BLACKLIST, []);
        this.state.setOriginalList(LIST_TYPES.WHITELIST, []);
        this.state.setOriginalList(LIST_TYPES.BLACKLIST, []);
        this.state.initializeChipStates();
      }
    } catch (error) {
      console.error('❌ [STORAGE] Error in loadListsFromStorage:', error);
      console.error('❌ [STORAGE] Error stack:', error.stack);

      console.warn('Failed to load lists from background:', error);
      this.state.setList(LIST_TYPES.WHITELIST, []);
      this.state.setList(LIST_TYPES.BLACKLIST, []);
    }
  }

  async saveListsToStorage() {
    try {
      // Get current URL
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      // Get final lists excluding deleted items
      const { finalWhitelist, finalBlacklist } = this.state.getFinalLists();

      await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.SAVE_WEBSITE_TAGS,
        url: currentUrl,
        whitelist: finalWhitelist,
        blacklist: finalBlacklist,
        defaultWhitelist: this.state.defaultWhitelist,
        defaultBlacklist: this.state.defaultBlacklist
      });
    } catch (error) {
      console.error('Failed to save lists to storage:', error);
    }
  }

  async saveListsToStorageWithCustomData(whitelistData, blacklistData) {
    try {
      // Get current URL
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      // Prepare the message with custom data
      const messageData = {
        type: MESSAGE_TYPES.SAVE_WEBSITE_TAGS,
        url: currentUrl,
        whitelist: whitelistData,
        blacklist: blacklistData,
        defaultWhitelist: this.state.defaultWhitelist,
        defaultBlacklist: this.state.defaultBlacklist
      };

      // Send message to background
      await this.messageManager.sendMessageToBackground(messageData);
      
      console.log(`✅ [STORAGE] Lists saved successfully`);
    } catch (error) {
      console.error(`❌ [STORAGE] Failed to save lists:`, error);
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