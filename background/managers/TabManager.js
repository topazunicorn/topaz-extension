import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES, CONFIG } from '../../shared/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * TabManager - Manages tab operations and content script communication
 */
class TabManager {
  constructor(eventBus, stateManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.logger = createLogger('TabManager');
    this.setupEventListeners();
  }

  /**
   * Setup Chrome tab event listeners
   */
  setupEventListeners() {
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdated(tabId, changeInfo, tab);
    });

    this.logger.info('Tab event listeners setup');
  }

  /**
   * Handle tab update events
   */
  async handleTabUpdated(tabId, changeInfo, tab) {
    if (changeInfo.url) {
      try {
        await this.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.URL_CHANGED,
          url: changeInfo.url
        });
        this.logger.info(`URL changed message sent to tab ${tabId}: ${changeInfo.url}`);
      } catch (error) {
        this.logger.debug(`Failed to send URL change message to tab ${tabId}`, error);
      }
    }
  }

  /**
   * Handle tab removal
   */
  handleTabRemoved(tabId) {
    this.stateManager.removeTab(tabId);
    this.eventBus.emit(EVENTS.TAB_REMOVED, { tabId });
    this.logger.debug(`Tab ${tabId} removed`);
  }

  handleTabActivated(activeInfo) {
    this.eventBus.emit(EVENTS.TAB_ACTIVATED, activeInfo);
    this.logger.debug(`Tab ${activeInfo.tabId} activated`);
  }

  async enableTab(
    tabId,
    url = null,
    maxRetries = CONFIG.TAB_ENABLE_MAX_RETRIES,
    delay = CONFIG.TAB_ENABLE_RETRY_DELAY,
    attempt = 1
  ) {
    if (!this.stateManager.isExtensionEnabled()) {
      this.logger.debug(`Extension disabled, skipping tab ${tabId}`);
      return;
    }

    try {
      await this.sendMessageToTab(tabId, {
        type: MESSAGE_TYPES.ENABLE,
        url: url // Send URL so content script can load its own config
      });
      
      this.eventBus.emit(EVENTS.TAB_READY, { tabId, url });
      this.logger.info(`Tab ${tabId} enabled successfully`);
    } catch (error) {
      const isContentScriptNotReady = error.message?.includes('Receiving end does not exist');
      
      if (isContentScriptNotReady && attempt < maxRetries) {
        this.logger.debug(`Retry ${attempt}/${maxRetries} for tab ${tabId}`);
        
        setTimeout(() => {
          this.enableTab(tabId, url, maxRetries, delay, attempt + 1);
        }, delay);
      } else {
        this.logger.error(`Failed to enable tab ${tabId} after ${attempt} attempts`, error);
      }
    }
  }

  /**
   * Send message to a specific tab
   */
  async sendMessageToTab(tabId, message) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Send message to all tabs
   */
  async sendMessageToAllTabs(message) {
    const tabs = await this.getAllTabs();
    const promises = tabs.map(tab => 
      this.sendMessageToTab(tab.id, message).catch(error => {
        this.logger.debug(`Failed to send message to tab ${tab.id}`, error);
        return null;
      })
    );
    
    const results = await Promise.allSettled(promises);
    const successCount = results.filter(r => r.status === 'fulfilled').length;
    
    this.logger.info(`Message sent to ${successCount}/${tabs.length} tabs`);
    return results;
  }

  /**
   * Get all tabs
   */
  async getAllTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Get active tab in current window
   */
  async getActiveTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0] || null);
      });
    });
  }

  /**
   * Create a new tab
   */
  async createTab(url, options = {}) {
    return new Promise((resolve) => {
      chrome.tabs.create({ url, ...options }, (tab) => {
        resolve(tab);
      });
    });
  }

  /**
   * Update a tab
   */
  async updateTab(tabId, updateProperties) {
    return new Promise((resolve, reject) => {
      chrome.tabs.update(tabId, updateProperties, (tab) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(tab);
        }
      });
    });
  }

  /**
   * Get tab by ID
   */
  async getTab(tabId) {
    return new Promise((resolve, reject) => {
      chrome.tabs.get(tabId, (tab) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(tab);
        }
      });
    });
  }

  /**
   * Query tabs
   */
  async queryTabs(queryInfo) {
    return new Promise((resolve) => {
      chrome.tabs.query(queryInfo, (tabs) => {
        resolve(tabs);
      });
    });
  }
}

export default TabManager; 