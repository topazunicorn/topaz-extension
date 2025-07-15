import { RETRY_CONFIG, CHIP_STATES, LIST_TYPES, POPUP_EVENTS } from '../core/constants.js';

export class PopupState {
  constructor(eventBus) {
    this.eventBus = eventBus;
    // State variables
    this.isExtensionEnabled = true;
    this.whitelist = [];
    this.blacklist = [];
    this.activeTab = LIST_TYPES.WHITELIST;
    this.isPowerUserMode = false; // Default to simple mode


    // Track original lists and chip states
    this.originalWhitelist = [];
    this.originalBlacklist = [];
    this.chipStates = {
      [LIST_TYPES.WHITELIST]: new Map(), // item -> 'original', 'new', 'deleted'
      [LIST_TYPES.BLACKLIST]: new Map()
    };

    // DOM elements
    this.elements = {};

    // Retry configuration
    this.retryConfig = RETRY_CONFIG;
    
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for settings updates from UIManager
    this.eventBus.on(POPUP_EVENTS.STATE_UPDATE_SETTINGS, (data) => {
      if (data.hasOwnProperty('isPowerUserMode')) {
        this.setPowerUserMode(data.isPowerUserMode);
      }
    });
  }

  // State getters
  getList(listType) {
    return listType === LIST_TYPES.WHITELIST ? this.whitelist : this.blacklist;
  }

  getOriginalList(listType) {
    return listType === LIST_TYPES.WHITELIST ? this.originalWhitelist : this.originalBlacklist;
  }

  getChipStates(listType) {
    return this.chipStates[listType];
  }

  // State setters for list management
  setWhitelist(items) {
    this.whitelist = [...items];
    this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { activeTab: this.activeTab });
  }

  setBlacklist(items) {
    this.blacklist = [...items];
    this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { activeTab: this.activeTab });
  }

  setActiveTab(tab) {
    this.activeTab = tab;
    this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { activeTab: tab });
  }

  setExtensionEnabled(enabled) {
    this.isExtensionEnabled = enabled;
    this.eventBus.emit(POPUP_EVENTS.STATE_EXTENSION_ENABLED_CHANGED, { enabled });
  }

  setPowerUserMode(enabled) {
    this.isPowerUserMode = enabled;
    this.eventBus.emit(POPUP_EVENTS.STATE_SETTINGS_CHANGED, { isPowerUserMode: enabled });
  }





  // List management methods
  addToList(item, listType) {
    const list = this.getList(listType);
    if (!list.includes(item)) {
      list.push(item);
      this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { activeTab: this.activeTab });
    }
  }

  removeFromList(item, listType) {
    const list = this.getList(listType);
    const index = list.indexOf(item);
    if (index > -1) {
      list.splice(index, 1);
      this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { activeTab: this.activeTab });
    }
  }

  // Chip state management
  setChipState(item, listType, state) {
    this.chipStates[listType].set(item, state);
  }

  getChipState(item, listType) {
    return this.chipStates[listType].get(item) || CHIP_STATES.ORIGINAL;
  }

  // Backup original lists for comparison
  backupOriginalLists() {
    this.originalWhitelist = [...this.whitelist];
    this.originalBlacklist = [...this.blacklist];
  }

  // Reset lists to original state
  resetToOriginalLists() {
    this.whitelist = [...this.originalWhitelist];
    this.blacklist = [...this.originalBlacklist];
    this.chipStates[LIST_TYPES.WHITELIST].clear();
    this.chipStates[LIST_TYPES.BLACKLIST].clear();
    this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { activeTab: this.activeTab });
  }

  // Get changes for saving
  getChanges() {
    return {
      whitelist: this.whitelist,
      blacklist: this.blacklist,
      originalWhitelist: this.originalWhitelist,
      originalBlacklist: this.originalBlacklist
    };
  }

  // Check if there are unsaved changes
  hasUnsavedChanges() {
    const whitelistChanged = JSON.stringify(this.whitelist.sort()) !== JSON.stringify(this.originalWhitelist.sort());
    const blacklistChanged = JSON.stringify(this.blacklist.sort()) !== JSON.stringify(this.originalBlacklist.sort());
    return whitelistChanged || blacklistChanged;
  }
} 