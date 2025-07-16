import { MESSAGE_TYPES } from '../utils/constants.js';

export class EventHandler {
  constructor(state, uiManager, storageManager, listManager, messageManager, statsManager) {
    this.state = state;
    this.uiManager = uiManager;
    this.storageManager = storageManager;
    this.listManager = listManager;
    this.messageManager = messageManager;
    this.statsManager = statsManager;
  }

  async initializeListeners() {
    // Toggle button
    this.state.elements.enableToggle?.addEventListener("click", (e) => this.handleToggleClick(e));

    // Customization toggle
    this.state.elements.customizationToggle?.addEventListener("click", () => this.handleCustomizationToggleClick());

    // Refresh button
    this.state.elements.refreshButton?.addEventListener("click", () => {
      this.messageManager.loadBlockedItemsFromContentScript();
    });

    // Tab buttons
    this.state.elements.whitelistTab?.addEventListener("click", () => this.listManager.switchTab("whitelist"));
    this.state.elements.blacklistTab?.addEventListener("click", () => this.listManager.switchTab("blacklist"));

    // Add item functionality
    this.state.elements.addItemInput?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.listManager.handleAddItem();
      }
    });

    // Submit button
    this.state.elements.submitButton?.addEventListener("click", () => this.listManager.handleAddItem());

    // Clear button
    this.state.elements.clearButton?.addEventListener("click", () => this.uiManager.showClearConfirmation());

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleBackgroundMessage(message, sender, sendResponse);
    });

    // Initialize UI callbacks for list management
    this.listManager.initializeUICallbacks();
  }

  async handleToggleClick(event) {
    const newState = !this.state.isExtensionEnabled;

    try {
      const success = await this.messageManager.toggleExtension(newState);
      if (success) {
        this.uiManager.updateToggleUI();
      }
    } catch (error) {
      console.error('Failed to toggle extension:', error);
    }
  }

  async handleCustomizationToggleClick() {
    // Toggle the customization state
    this.state.isCustomizationEnabled = !this.state.isCustomizationEnabled;
    
    // Update the UI immediately
    this.uiManager.updateCustomizationToggleUI();
    
    // Save the state to storage
    this.storageManager.saveCustomizationState();
    
    // Send message to background script
    try {
      const response = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.CUSTOMIZATION_TOGGLED,
        enabled: this.state.isCustomizationEnabled,
        timestamp: Date.now()
      });
      
      console.log('Customization toggled:', this.state.isCustomizationEnabled);
      console.log('Background response:', response);
      
      // Trigger re-extraction by sending accumulated changes
      console.log('🔄 [POPUP] Triggering re-extraction due to customization toggle');
      await this.listManager.sendAccumulatedChanges();
      
    } catch (error) {
      console.error('Failed to notify background of customization toggle:', error);
    }
  }

  handleBackgroundMessage(message, sender, sendResponse) {
    switch (message.type) {
      case MESSAGE_TYPES.CONTENT_BLOCKED:
      case MESSAGE_TYPES.STATS_UPDATE:
        this.statsManager.updateStatsFromMessage(message);
        break;
      default:
        // Handle other message types if needed
        this.messageManager.handleBackgroundMessage(message, sender, sendResponse);
        break;
    }
  }
} 