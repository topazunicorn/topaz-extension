import { MESSAGE_TYPES } from '../utils/constants.js';

export class MessageManager {
  constructor(state) {
    this.state = state;
  }

  async sendMessageToBackground(message) {
    console.log('🔍 [MESSAGE] sendMessageToBackground called');
    console.log('🔍 [MESSAGE] Message to send:', JSON.stringify(message, null, 2));

    try {
      const response = await chrome.runtime.sendMessage(message);
      console.log('🔍 [MESSAGE] Response received:', JSON.stringify(response, null, 2));
      return response;
    } catch (error) {
      console.error('❌ [MESSAGE] Error in sendMessageToBackground:', error);
      console.error('❌ [MESSAGE] Error stack:', error.stack);
      return null;
    }
  }

  async loadBlockedItemsFromContentScript(retryCount = 0) {
    if (retryCount === 0 && this.state.blockedItems.length === 0) {
      // Show loading state
      if (this.state.elements.blockedItemsList) {
        this.state.elements.blockedItemsList.innerHTML = '<div class="no-items-message">Loading blocked items...</div>';
      }
    }

    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.url?.startsWith("http")) {
        this.state.blockedItems = [];
        return;
      }

      chrome.tabs.sendMessage(
        tabs[0].id,
        { type: MESSAGE_TYPES.GET_HIDDEN_ELEMENTS },
        (response) => {
          if (chrome.runtime.lastError) {
            if (retryCount < this.state.retryConfig.maxRetries &&
                chrome.runtime.lastError.message.includes("Receiving end does not exist")) {
              setTimeout(() => {
                this.loadBlockedItemsFromContentScript(retryCount + 1);
              }, this.state.retryConfig.retryDelay);
              return;
            }

            this.state.blockedItems = [];
          } else if (response?.success && response.hiddenElements) {
            this.state.blockedItems = response.hiddenElements.slice(-20);
          } else {
            this.state.blockedItems = [];
          }
        }
      );
    } catch (error) {
      console.error('Error loading blocked items:', error);
      this.state.blockedItems = [];
    }
  }

  handleBackgroundMessage(message, sender, sendResponse) {
    switch (message.type) {
      case MESSAGE_TYPES.CONTENT_BLOCKED:
        if (message.siteStats) {
          this.state.siteStats = { ...this.state.siteStats, ...message.siteStats };
        }
        if (message.globalStats) {
          this.state.globalStats = { ...this.state.globalStats, ...message.globalStats };
        }
        if (message.hostname) {
          this.state.currentHostname = message.hostname;
        }
        break;
      case MESSAGE_TYPES.STATS_UPDATE:
        if (message.blockedCount !== undefined) {
          this.state.siteStats.totalBlocked = message.blockedCount;
        }
        if (message.totalBlocked !== undefined) {
          this.state.globalStats.totalBlocked = message.totalBlocked;
        }
        break;
    }
  }

  async toggleExtension(enabled) {
    try {
      const response = await this.sendMessageToBackground({
        type: MESSAGE_TYPES.EXTENSION_TOGGLED,
        enabled: enabled,
      });

      if (response?.success) {
        this.state.isExtensionEnabled = enabled;
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to toggle extension:', error);
      return false;
    }
  }
} 