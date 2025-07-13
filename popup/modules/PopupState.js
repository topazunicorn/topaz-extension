import { RETRY_CONFIG, CHIP_STATES, LIST_TYPES } from './utils/constants.js';

export class PopupState {
  constructor() {
    // State variables
    this.isExtensionEnabled = true;
    this.siteStats = {
      siteName: "",
      totalBlocked: 0,
    };
    this.globalStats = {
      totalBlocked: 0,
    };
    this.currentHostname = "";
    this.blockedItems = [];
    this.whitelist = [];
    this.blacklist = [];
    this.activeTab = LIST_TYPES.WHITELIST;
    this.defaultWhitelist = [];
    this.defaultBlacklist = [];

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
  }

  // State getters
  getList(listType) {
    return listType === LIST_TYPES.WHITELIST ? this.whitelist : this.blacklist;
  }

  getOriginalList(listType) {
    return listType === LIST_TYPES.WHITELIST ? this.originalWhitelist : this.originalBlacklist;
  }

  getDefaultList(listType) {
    return listType === LIST_TYPES.WHITELIST ? this.defaultWhitelist : this.defaultBlacklist;
  }

  getChipStates(listType) {
    return this.chipStates[listType];
  }

  // State setters
  setList(listType, items) {
    if (listType === LIST_TYPES.WHITELIST) {
      this.whitelist = items;
    } else {
      this.blacklist = items;
    }
  }

  setOriginalList(listType, items) {
    if (listType === LIST_TYPES.WHITELIST) {
      this.originalWhitelist = items;
    } else {
      this.originalBlacklist = items;
    }
  }

  setDefaultList(listType, items) {
    if (listType === LIST_TYPES.WHITELIST) {
      this.defaultWhitelist = items;
    } else {
      this.defaultBlacklist = items;
    }
  }

  // State validation
  hasListsChanged() {
    try {
      // Create final lists excluding deleted items
      const finalWhitelist = this.whitelist.filter(item => {
        const state = this.chipStates[LIST_TYPES.WHITELIST].get(item);
        return state !== CHIP_STATES.DELETED;
      });

      const finalBlacklist = this.blacklist.filter(item => {
        const state = this.chipStates[LIST_TYPES.BLACKLIST].get(item);
        return state !== CHIP_STATES.DELETED;
      });

      // Compare with original lists
      const whitelistChanged = !this.arraysEqual(finalWhitelist.sort(), this.originalWhitelist.sort());
      const blacklistChanged = !this.arraysEqual(finalBlacklist.sort(), this.originalBlacklist.sort());

      return whitelistChanged || blacklistChanged;
    } catch (error) {
      console.error('❌ [POPUP] Error checking for changes:', error);
      // If we can't determine changes, assume there are changes to be safe
      return true;
    }
  }

  // Helper method to compare arrays
  arraysEqual(arr1, arr2) {
    if (arr1.length !== arr2.length) return false;
    for (let i = 0; i < arr1.length; i++) {
      if (arr1[i] !== arr2[i]) return false;
    }
    return true;
  }

  // Initialize chip states
  initializeChipStates() {
    this.chipStates[LIST_TYPES.WHITELIST].clear();
    this.chipStates[LIST_TYPES.BLACKLIST].clear();
    this.whitelist.forEach(item => this.chipStates[LIST_TYPES.WHITELIST].set(item, CHIP_STATES.ORIGINAL));
    this.blacklist.forEach(item => this.chipStates[LIST_TYPES.BLACKLIST].set(item, CHIP_STATES.ORIGINAL));
  }

  // Reset state to defaults
  resetToDefaults() {
    this.whitelist = [...this.defaultWhitelist];
    this.blacklist = [...this.defaultBlacklist];
    this.originalWhitelist = [...this.defaultWhitelist];
    this.originalBlacklist = [...this.defaultBlacklist];
    this.initializeChipStates();
  }

  // Clear current active list
  clearActiveList() {
    if (this.activeTab === LIST_TYPES.WHITELIST) {
      this.whitelist = [];
      this.chipStates[LIST_TYPES.WHITELIST].clear();
    } else {
      this.blacklist = [];
      this.chipStates[LIST_TYPES.BLACKLIST].clear();
    }
  }

  // Get final lists (excluding deleted items)
  getFinalLists() {
    const finalWhitelist = this.whitelist.filter(item => {
      const state = this.chipStates[LIST_TYPES.WHITELIST].get(item);
      return state !== CHIP_STATES.DELETED;
    });

    const finalBlacklist = this.blacklist.filter(item => {
      const state = this.chipStates[LIST_TYPES.BLACKLIST].get(item);
      return state !== CHIP_STATES.DELETED;
    });

    return { finalWhitelist, finalBlacklist };
  }
} 