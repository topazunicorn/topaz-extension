import { PopupState } from './modules/PopupState.js';
import { UIManager } from './modules/managers/UIManager.js';
import { EventHandler } from './modules/managers/EventHandler.js';
import { StorageManager } from './modules/managers/StorageManager.js';
import { StatsManager } from './modules/managers/StatsManager.js';
import { ListManager } from './modules/managers/ListManager.js';
import { MessageManager } from './modules/managers/MessageManager.js';
import { HeartbeatResponder } from './modules/managers/HeartbeatResponder.js';
import { ProfileManager } from './modules/managers/ProfileManager.js';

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
    this.heartbeatResponder = new HeartbeatResponder(this.messageManager);
    this.profileManager = new ProfileManager(this.state, this.uiManager, this.messageManager);
  }

  async initialize() {
    await this.uiManager.initializeUI();
    await this.eventHandler.initializeListeners();
    
    // Initialize profile manager
    this.profileManager.initialize();
    
    // Initialize heartbeat responder to start monitoring
    this.heartbeatResponder.initialize();
    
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
      // Load stats without blocking
      await this.statsManager.loadInitialStats();

      // Update UI with loaded state
      this.uiManager.updateStatsUI();
      this.uiManager.updateBlockedItemsUI();
      this.uiManager.updateWebsiteIndicator();
    } catch (error) {
      console.error('Error loading popup state:', error);
      // Set default values if loading fails
      this.uiManager.updateStatsUI();
      this.uiManager.updateBlockedItemsUI();
      this.uiManager.updateWebsiteIndicator();
    }
  }



}

// Create global popup controller instance
const popupController = new PopupController();

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  popupController.initialize();
});



// Expose refresh function for manual use
window.refreshBlockedItems = () => {
  popupController.messageManager.loadBlockedItemsFromContentScript();
};
