import { LIST_TYPES, CHIP_STATES } from '../utils/constants.js';

export class ListManager {
  constructor(state, uiManager, storageManager) {
    this.state = state;
    this.uiManager = uiManager;
    this.storageManager = storageManager;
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
  }

  async resetToDefaults() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      const response = await this.storageManager.messageManager.sendMessageToBackground({
        type: "GET_TAGS_FOR_WEBSITE",
        url: currentUrl
      });

      if (response?.type === "GET_TAGS_FOR_WEBSITE") {
        this.state.setDefaultList(LIST_TYPES.WHITELIST, response.defaultWhitelist || []);
        this.state.setDefaultList(LIST_TYPES.BLACKLIST, response.defaultBlacklist || []);

        this.state.resetToDefaults();
        this.uiManager.updateChips();
      }
    } catch (error) {
      console.error('Failed to reset to defaults:', error);
    }
  }

  async clearCurrentList() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      let whitelistData, blacklistData;

      if (this.state.activeTab === LIST_TYPES.WHITELIST) {
        whitelistData = [];
        const { finalBlacklist } = this.state.getFinalLists();
        blacklistData = finalBlacklist;

        this.state.setList(LIST_TYPES.WHITELIST, []);
        this.state.getChipStates(LIST_TYPES.WHITELIST).clear();
      } else if (this.state.activeTab === LIST_TYPES.BLACKLIST) {
        blacklistData = [];
        const { finalWhitelist } = this.state.getFinalLists();
        whitelistData = finalWhitelist;
        
        this.state.setList(LIST_TYPES.BLACKLIST, []);
        this.state.getChipStates(LIST_TYPES.BLACKLIST).clear();
      }

      // Send message to background
      await this.storageManager.saveListsToStorageWithCustomData(whitelistData, blacklistData);

      // Update UI
      this.uiManager.updateChips();
      
      console.log(`✅ [LIST] ${this.state.activeTab} cleared successfully`);
    } catch (error) {
      console.error(`❌ [LIST] Failed to clear ${this.state.activeTab}:`, error);
    }
  }

  switchTab(tabName) {
    this.state.activeTab = tabName;
    this.uiManager.updateTabsUI();
  }

  handleAddItem() {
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
      this.removeFromList(item, listType);
    });

    this.uiManager.setResetConfirmHandler(() => {
      this.resetToDefaults();
      this.uiManager.hideResetConfirmation();
    });

    this.uiManager.setClearConfirmHandler(() => {
      this.clearCurrentList();
      this.uiManager.hideClearConfirmation();
    });
  }
} 