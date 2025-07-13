import { PopupState } from './modules/PopupState.js';
import { UIManager } from './modules/managers/UIManager.js';
import { EventHandler } from './modules/managers/EventHandler.js';
import { StorageManager } from './modules/managers/StorageManager.js';
import { StatsManager } from './modules/managers/StatsManager.js';
import { ListManager } from './modules/managers/ListManager.js';
import { MessageManager } from './modules/managers/MessageManager.js';

class PopupController {
  constructor() {
    this.state = new PopupState();
    this.messageManager = new MessageManager(this.state);
    this.uiManager = new UIManager(this.state);
    this.storageManager = new StorageManager(this.state, this.messageManager);
    this.statsManager = new StatsManager(this.state, this.uiManager, this.storageManager);
    this.listManager = new ListManager(this.state, this.uiManager, this.storageManager);
    this.eventHandler = new EventHandler(
      this.state,
      this.uiManager,
      this.storageManager,
      this.listManager,
      this.messageManager,
      this.statsManager
    );
  }

  async initialize() {
    await this.uiManager.initializeUI();
    await this.eventHandler.initializeListeners();
    
    // Load critical state (extension enabled/disabled) first
    await this.storageManager.loadExtensionState();
    this.uiManager.updateToggleUI();

    // Load other state asynchronously without blocking UI
    this.initializeStateAsync();

    // Load data with delays for content script readiness
    setTimeout(() => this.statsManager.refreshStats(), 100);
    setTimeout(() => this.messageManager.loadBlockedItemsFromContentScript(), this.state.retryConfig.contentScriptTimeout);
  }

  async initializeStateAsync() {
    try {
      // Load stats and lists in parallel without blocking
      await Promise.all([
        this.statsManager.loadInitialStats(),
        this.storageManager.loadListsFromStorage()
      ]);

      // Update UI with loaded state
      this.uiManager.updateStatsUI();
      this.uiManager.updateBlockedItemsUI();
      this.uiManager.updateTabsUI();
      this.uiManager.updateWebsiteIndicator();
    } catch (error) {
      console.error('Error loading popup state:', error);
      // Set default values if loading fails
      this.uiManager.updateStatsUI();
      this.uiManager.updateBlockedItemsUI();
      this.uiManager.updateTabsUI();
      this.uiManager.updateWebsiteIndicator();
    }
  }

  async teardown() {
    try {
      if (this.state.hasListsChanged()) {
        console.log('✅ [POPUP] Changes detected, saving lists during teardown');
        await this.storageManager.saveListsToStorage();
        console.log('✅ [POPUP] Popup teardown complete - lists saved');
      } else {
        console.log('ℹ️ [POPUP] No changes detected, skipping save during teardown');
      }
    } catch (error) {
      console.error('❌ [POPUP] Error during popup teardown:', error);
    }
  }
}

// Create global popup controller instance
const popupController = new PopupController();

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  popupController.initialize();
});

// Add teardown listeners for popup close
window.addEventListener('beforeunload', () => {
  popupController.teardown();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    popupController.teardown();
  }
});

// Expose refresh function for manual use
window.refreshBlockedItems = () => {
  popupController.messageManager.loadBlockedItemsFromContentScript();
};
