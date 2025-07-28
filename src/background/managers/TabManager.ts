import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES, CONFIG } from '../../shared/constants.js';
import type { TabInfo } from '../../shared/types/chrome.js';
import EventBus from '../core/EventBus.js';
import StateManager from './StateManager.js';

/**
 * TabManager - Manages tab operations and content script communication
 */
class TabManager {
  private eventBus: EventBus;
  private stateManager: StateManager;

  constructor(eventBus: EventBus, stateManager: StateManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdated(tabId, changeInfo, tab);
    });

    chrome.tabs.onCreated.addListener((tab) => {
      if (tab.url && this.stateManager.isAllowedWebsite(tab.url)) {
        this.enableTab(tab.id!, tab.url);
      }
    });

  }

  async handleTabUpdated(tabId: number, changeInfo: any, tab: chrome.tabs.Tab): Promise<void> {
    if (changeInfo.url) {
      try {
        await this.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.URL_CHANGED,
          url: changeInfo.url
        });
      } catch (error) {
      }
    }
  }

  handleTabRemoved(tabId: number): void {
    this.stateManager.removeTab(tabId);
    this.eventBus.emit(EVENTS.TAB_REMOVED, { tabId });
  }

  handleTabActivated(activeInfo: any) {
    this.eventBus.emit(EVENTS.TAB_ACTIVATED, activeInfo);
  }

  async enableTab(
    tabId: number,
    url: string | null = null,
    maxRetries = CONFIG.TAB_ENABLE_MAX_RETRIES,
    delay = CONFIG.TAB_ENABLE_RETRY_DELAY,
    attempt = 1
  ) {
    if (!this.stateManager.isExtensionEnabled()) {
      return;
    }

    try {
      await this.sendMessageToTab(tabId, {
        type: MESSAGE_TYPES.ENABLE,
        url: url // Send URL so content script can load its own config
      });
      
      this.eventBus.emit(EVENTS.TAB_READY, { tabId, url });
    } catch (error: any) {
      const isContentScriptNotReady = error?.message?.includes('Receiving end does not exist');
      
      if (isContentScriptNotReady && attempt < maxRetries) {
        setTimeout(() => {
          this.enableTab(tabId, url, maxRetries, delay, attempt + 1);
        }, delay);
      }
    }
  }

  /**
   * Send message to a specific tab
   */
  async sendMessageToTab(tabId: number, message: any) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response: any) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  async sendMessageToAllTabs(message: any) {
    // Only log for ENABLE/DISABLE messages to reduce noise
    if (message.type === 'ENABLE' || message.type === 'DISABLE') {
      console.log('[extension toggle debug] TabManager: sendMessageToAllTabs called with message:', message);
    }
    
    const tabs = await this.getAllTabs();
    const tabsArray = tabs as chrome.tabs.Tab[];
    
    if (message.type === 'ENABLE' || message.type === 'DISABLE') {
      console.log('[extension toggle debug] TabManager: Found', tabsArray.length, 'tabs to message');
    }
    
    const promises = tabsArray.map(tab => {
      return this.sendMessageToTab(tab.id!, message).catch((error: any) => {
        if (message.type === 'ENABLE' || message.type === 'DISABLE') {
          console.log('[extension toggle debug] TabManager: Failed to send to tab', tab.id, ':', error.message);
        }
        return null;
      });
    });
    
    const results = await Promise.allSettled(promises);
    
    if (message.type === 'ENABLE' || message.type === 'DISABLE') {
      const successCount = results.filter(r => r.status === 'fulfilled').length;
      console.log('[extension toggle debug] TabManager: Message sent to', successCount, 'of', tabsArray.length, 'tabs');
    }
    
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
  async createTab(url: string, options: any = {}) {
    return new Promise((resolve) => {
      chrome.tabs.create({ url, ...options }, (tab) => {
        resolve(tab);
      });
    });
  }

  /**
   * Update a tab
   */
  async updateTab(tabId: number, updateProperties: any) {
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
  async getTab(tabId: number) {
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
  async queryTabs(queryInfo: any) {
    return new Promise((resolve) => {
      chrome.tabs.query(queryInfo, (tabs) => {
        resolve(tabs);
      });
    });
  }
}

export default TabManager; 