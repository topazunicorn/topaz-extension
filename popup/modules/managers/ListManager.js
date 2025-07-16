import { LIST_TYPES, CHIP_STATES, MESSAGE_TYPES } from '../utils/constants.js';

export class ListManager {
  constructor(state, uiManager, storageManager) {
    this.state = state;
    this.uiManager = uiManager;
    this.storageManager = storageManager;
  }

  /**
   * Send current list changes to background for accumulation
   */
  async sendAccumulatedChanges() {
    try {
      // Get final lists excluding deleted items
      const { finalWhitelist, finalBlacklist } = this.state.getFinalLists();

      // Get current URL
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      if (!currentUrl) {
        console.warn('No current URL found, skipping accumulation');
        return;
      }

      // Send accumulated changes to background
      const response = await this.storageManager.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.ACCUMULATE_WEBSITE_TAGS,
        url: currentUrl,
        whitelist: finalWhitelist,
        blacklist: finalBlacklist
      });

      if (response && !response.success) {
        console.error('Failed to accumulate changes:', response.error);
      }
    } catch (error) {
      console.error('Error sending accumulated changes:', error);
    }
  }

  addToList(item, listType) {
    const list = this.state.getList(listType);
    const originalList = this.state.getOriginalList(listType);
    const stateMap = this.state.getChipStates(listType);
    if (!list.includes(item)) {
      list.push(item);
      if (originalList.includes(item)) {
        stateMap.set(item, CHIP_STATES.ORIGINAL);
      } else {
        stateMap.set(item, CHIP_STATES.NEW);
      }
      this.uiManager.updateChips();
      
      // Send changes immediately for accumulation
      this.sendAccumulatedChanges();
    }
  }

  removeFromList(item, listType) {
    const stateMap = this.state.getChipStates(listType);
    const currentState = stateMap.get(item);

    if (currentState === CHIP_STATES.NEW) {
      const list = this.state.getList(listType);
      const filteredList = list.filter(i => i !== item);
      this.state.setList(listType, filteredList);
      stateMap.delete(item);
    } else {
      stateMap.set(item, CHIP_STATES.DELETED);
    }
    this.uiManager.updateChips();
    
    // Send changes immediately for accumulation
    this.sendAccumulatedChanges();
  }



  clearCurrentList() {
    try {
      if (this.state.activeTab === LIST_TYPES.WHITELIST) {
        this.state.setList(LIST_TYPES.WHITELIST, []);
        this.state.getChipStates(LIST_TYPES.WHITELIST).clear();
      } else if (this.state.activeTab === LIST_TYPES.BLACKLIST) {
        this.state.setList(LIST_TYPES.BLACKLIST, []);
        this.state.getChipStates(LIST_TYPES.BLACKLIST).clear();
      }

      // Update UI and send changes immediately for accumulation
      this.uiManager.updateChips();
      this.sendAccumulatedChanges();
      
      console.log(`✅ [LIST] ${this.state.activeTab} cleared successfully (accumulated for save)`);
    } catch (error) {
      console.error(`❌ [LIST] Failed to clear ${this.state.activeTab}:`, error);
    }
  }

  switchTab(tabName) {
    // Don't allow tab switching if customization is disabled
    if (!this.state.isCustomizationEnabled) return;
    
    this.state.activeTab = tabName;
    this.uiManager.updateTabsUI();
  }

  handleAddItem() {
    // Don't allow adding items if customization is disabled
    if (!this.state.isCustomizationEnabled) return;
    
    const input = this.state.elements.addItemInput;
    if (!input) return;

    const value = input.value.trim();
    if (value) {
      this.addToList(value, this.state.activeTab);
      input.value = "";
    }
  }

  // Initialize event handlers for UI callbacks
  initializeUICallbacks() {
    this.uiManager.setChipClickHandler((item, listType) => {
      // Don't allow removing items if customization is disabled
      if (!this.state.isCustomizationEnabled) return;
      this.removeFromList(item, listType);
    });

    this.uiManager.setClearConfirmHandler(() => {
      // Don't allow clearing if customization is disabled
      if (!this.state.isCustomizationEnabled) return;
      this.clearCurrentList();
      this.uiManager.hideClearConfirmation();
    });
  }
} 