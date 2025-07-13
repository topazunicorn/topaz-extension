/**************************************
 * POPUP STATE MANAGEMENT
 * Centralized state management class for popup
 **************************************/

class PopupState {
  constructor() {
    // this.stagingWebsite = "preview.topazblock.com";
    // State variablesww
    this.isExtensionEnabled = true;
    // COMMENTED OUT: Auth functionality disabled
    // this.isDisabledDueToAuth = false;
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
    this.activeTab = "whitelist";
    this.defaultWhitelist = [];
    this.defaultBlacklist = [];

    // Track original lists and chip states
    this.originalWhitelist = [];
    this.originalBlacklist = [];
    this.chipStates = {
      whitelist: new Map(), // item -> 'original', 'new', 'deleted'
      blacklist: new Map()
    };
    // this.authState = {
    //   isAuthenticated: false,
    //   user: null
    // };
    // DOM elements
    this.elements = {};

    // Retry configuration
    this.retryConfig = {
      maxRetries: 3,
      retryDelay: 500,
      contentScriptTimeout: 200
    };
  }

  // Main initialization - calls the 3 core initialization functions
  async initialize() {
    await this.initializeUI();
    await this.initializeListeners();
    // Load critical state (extension enabled/disabled) first
    await this.loadExtensionState();

    // COMMENTED OUT: Auth functionality disabled - extension works without authentication
    // const isAuthenticated = await this.checkAuthState();
    // if (!isAuthenticated) {
    //   await this.disableExtensionDueToAuth();
    // }

    this.updateToggleUI();

    // Load other state asynchronously without blocking UI
    this.initializeStateAsync();

    // Load data with delays for content script readiness
    setTimeout(() => this.refreshStats(), 100);
    setTimeout(() => this.loadBlockedItemsFromContentScript(), this.retryConfig.contentScriptTimeout);
  }

  // Initialize UI elements and setup initial display
  async initializeUI() {
    // Get all DOM elements
    this.elements = {
      enableToggle: document.getElementById("enableToggle"),
      toggleStatus: document.getElementById("toggleStatus"),
      // COMMENTED OUT: Auth functionality disabled
      // loginTip: document.getElementById("loginTip"),
      // tipLoginButton: document.getElementById("tipLoginButton"),
      blockedCountEl: document.getElementById("blockedCount"),
      totalBlockedEl: document.getElementById("totalBlocked"),
      blockedItemsList: document.getElementById("blockedItemsList"),
      // COMMENTED OUT: Auth functionality disabled
      // settingsIcon: document.getElementById("settingsIcon"),
      // profileOverlay: document.getElementById("profileOverlay"),
      // backButton: document.getElementById("backButton"),
      refreshButton: document.getElementById("refreshBlockedItems"),
      versionNumber: document.getElementById("versionNumber"),
      logo: document.querySelector(".logo"),
      // Tab elements
      whitelistTab: document.getElementById("whitelistTab"),
      blacklistTab: document.getElementById("blacklistTab"),
      whitelistContent: document.getElementById("whitelistContent"),
      blacklistContent: document.getElementById("blacklistContent"),
      whitelistChips: document.getElementById("whitelistChips"),
      blacklistChips: document.getElementById("blacklistChips"),
      addItemInput: document.getElementById("addItemInput"),
      resetButton: document.getElementById("resetButton"),
      clearButton: document.getElementById("clearButton"),

      // COMMENTED OUT: Auth functionality disabled
      // Profile elements
      // profileLoadingView: document.getElementById("profileLoadingView"),
      // loggedOutView: document.getElementById("loggedOutView"),
      // loggedInView: document.getElementById("loggedInView"),
      // mainLoginButton: document.getElementById("mainLoginButton"),
      // mainLogoutButton: document.getElementById("mainLogoutButton"),
      // userName: document.getElementById("userName"),
      // userEmail: document.getElementById("userEmail")
    };

    // Set version number from manifest
    if (this.elements.versionNumber) {
      const manifest = chrome.runtime.getManifest();
      this.elements.versionNumber.textContent = `v${manifest.version}`;
    }

    // Set logo source
    if (this.elements.logo) {
      this.elements.logo.src = chrome.runtime.getURL("topaz.svg");
    }

    // Set initial UI state
    this.updateToggleUI();
    this.updateTabsUI();
  }

  // Initialize state from storage and background
  async initializeState() {
    try {
      // Load all state data in parallel
        await Promise.all([
          this.loadExtensionState(),
          this.loadStatsFromStorage(),
          this.getCurrentSiteStats(),
          this.loadListsFromStorage()
          // COMMENTED OUT: Auth functionality disabled
          // this.checkAuthState()
        ]);

      // Update UI with loaded state
      this.updateToggleUI();
      this.updateStatsUI();
      this.updateBlockedItemsUI();
      this.updateTabsUI();
    } catch (error) {
      // ... existing code ...
    }
  }

  // Initialize state asynchronously without blocking UI
  async initializeStateAsync() {
    try {
      // Load stats and auth state in parallel without blocking
      Promise.all([
        this.loadStatsFromStorage(),
        this.getCurrentSiteStats(),
        this.loadListsFromStorage()
        // COMMENTED OUT: Auth functionality disabled
        // this.checkAuthState()
      ]).then(() => {
        // Update UI with loaded state
        this.updateStatsUI();
        this.updateBlockedItemsUI();
        this.updateTabsUI();
      }).catch(error => {
        console.error('Error loading popup state:', error);
        // Set default values if loading fails
        this.updateStatsUI();
        this.updateBlockedItemsUI();
        this.updateTabsUI();
      });
    } catch (error) {
      console.error('Error initializing popup state:', error);
      // Set default values if initialization fails
      this.updateStatsUI();
      this.updateBlockedItemsUI();
      this.updateTabsUI();
    }
  }

  // Initialize all event listeners
  async initializeListeners() {
    // Toggle button
    this.elements.enableToggle?.addEventListener("click", (e) => this.handleToggleClick(e));

    // COMMENTED OUT: Auth functionality disabled
    // Profile overlay
    // this.elements.settingsIcon?.addEventListener("click", () => this.showProfileOverlay());
    // this.elements.backButton?.addEventListener("click", () => this.hideProfileOverlay());

    // Main login button (profile page)
    // this.elements.mainLoginButton?.addEventListener("click", () => this.handleLoginClick());

    // Tip login button (in login tip)
    // this.elements.tipLoginButton?.addEventListener("click", () => this.handleLoginClick());

    // Main logout button (profile page)
    // this.elements.mainLogoutButton?.addEventListener("click", () => this.handleLogout());

    // Refresh button
    this.elements.refreshButton?.addEventListener("click", () => {
      this.loadBlockedItemsFromContentScript();
    });

    // Tab buttons
    this.elements.whitelistTab?.addEventListener("click", () => this.switchTab("whitelist"));
    this.elements.blacklistTab?.addEventListener("click", () => this.switchTab("blacklist"));

    // Add item functionality
    this.elements.addItemInput?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.handleAddItem();
      }
    });

    // Reset button
    this.elements.resetButton?.addEventListener("click", () => this.showResetConfirmation());

    // Clear button
    this.elements.clearButton?.addEventListener("click", () => this.showClearConfirmation());

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleBackgroundMessage(message, sender, sendResponse);
    });
  }

  // Load extension state from storage
  async loadExtensionState() {
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      this.isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
    } catch (error) {
      this.isExtensionEnabled = true;
    }
  }

  // Load lists from storage
  async loadListsFromStorage() {
    console.log('🔍 [POPUP] loadListsFromStorage called');

    try {
      // Get current URL
      console.log('🔍 [POPUP] Getting current tab');
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('🔍 [POPUP] Active tabs:', tabs);

      const currentUrl = tabs[0]?.url || '';
      console.log('🔍 [POPUP] Current URL:', currentUrl);

      const message = {
        type: "GET_TAGS_FOR_WEBSITE",
        url: currentUrl
      };


      const response = await this.sendMessageToBackground(message);


      if (response?.type === "GET_TAGS_FOR_WEBSITE") {
        console.log('✅ [POPUP] Valid response received');

        // Update defaults from backend
        this.defaultWhitelist = response.defaultWhitelist || [];
        this.defaultBlacklist = response.defaultBlacklist || [];

        console.log('🔍 [POPUP] Default whitelist:', this.defaultWhitelist);
        console.log('🔍 [POPUP] Default blacklist:', this.defaultBlacklist);

        // Set current lists - if either is empty, load the default versions
        let finalWhitelist = response.whitelist || [];
        let finalBlacklist = response.blacklist || [];

        if (finalWhitelist.length === 0) {
          console.log('🔍 [POPUP] Whitelist is empty, loading default whitelist');
          finalWhitelist = [...this.defaultWhitelist];
        }

        if (finalBlacklist.length === 0) {
          console.log('🔍 [POPUP] Blacklist is empty, loading default blacklist');
          finalBlacklist = [...this.defaultBlacklist];
        }

        this.whitelist = finalWhitelist;
        this.blacklist = finalBlacklist;

        // Store original lists for comparison
        this.originalWhitelist = [...this.whitelist];
        this.originalBlacklist = [...this.blacklist];

        // Initialize chip states as 'original'
        this.chipStates.whitelist.clear();
        this.chipStates.blacklist.clear();
        this.whitelist.forEach(item => this.chipStates.whitelist.set(item, 'original'));
        this.blacklist.forEach(item => this.chipStates.blacklist.set(item, 'original'));

        console.log('🔍 [POPUP] Final whitelist after defaults check:', this.whitelist);
        console.log('🔍 [POPUP] Final blacklist after defaults check:', this.blacklist);

      } else {
        console.error('❌ [POPUP] Invalid response type or missing response');
        console.error('❌ [POPUP] Expected type: GET_TAGS_FOR_WEBSITE, got:', response?.type);

        // Fallback to empty arrays if message fails
        this.whitelist = [];
        this.blacklist = [];
        this.originalWhitelist = [];
        this.originalBlacklist = [];
        this.chipStates.whitelist.clear();
        this.chipStates.blacklist.clear();
      }
    } catch (error) {
      console.error('❌ [POPUP] Error in loadListsFromStorage:', error);
      console.error('❌ [POPUP] Error stack:', error.stack);

      console.warn('Failed to load lists from background:', error);
      this.whitelist = [];
      this.blacklist = [];
    }
  }

  // Save lists to storage
  async saveListsToStorage() {
    try {
      // Get current URL
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      // Create final lists excluding deleted items
      const finalWhitelist = this.whitelist.filter(item => {
        const state = this.chipStates.whitelist.get(item);
        return state !== 'deleted';
      });

      const finalBlacklist = this.blacklist.filter(item => {
        const state = this.chipStates.blacklist.get(item);
        return state !== 'deleted';
      });

      await this.sendMessageToBackground({
        type: "SAVE_WEBSITE_TAGS",
        url: currentUrl,
        whitelist: finalWhitelist,
        blacklist: finalBlacklist,
        defaultWhitelist: this.defaultWhitelist,
        defaultBlacklist: this.defaultBlacklist
      });
    } catch (error) {
      console.error('Failed to save lists to storage:', error);
    }
  }

  // COMMENTED OUT: Auth functionality disabled
  // Disable extension due to authentication requirement
  // async disableExtensionDueToAuth() {
  //   try {
  //     this.isDisabledDueToAuth = true;
  //
  //     // Send disable message to background
  //     const response = await this.sendMessageToBackground({
  //       type: "EXTENSION_TOGGLED",
  //       enabled: false,
  //     });

  //     if (response?.success) {
  //       this.isExtensionEnabled = false;
  //     }
  //   } catch (error) {
  //     console.error('Failed to disable extension due to auth:', error);
  //   }
  // }

  // Enable extension after successful authentication
  // async enableExtensionAfterAuth() {
  //   try {
  //     this.isDisabledDueToAuth = false;
  //
  //     // Send enable message to background
  //     const response = await this.sendMessageToBackground({
  //       type: "EXTENSION_TOGGLED",
  //       enabled: true,
  //     });

  //     if (response?.success) {
  //       this.isExtensionEnabled = true;
  //       this.updateToggleUI();
  //     }
  //   } catch (error) {
  //     console.error('Failed to enable extension after auth:', error);
  //   }
  // }

  // Load stats from storage
  async loadStatsFromStorage() {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Storage timeout')), 2000)
      );

      const storagePromise = chrome.storage.local.get([
        "topazSiteStats",
        "topazGlobalStats",
      ]);

      const result = await Promise.race([storagePromise, timeoutPromise]);

      if (result.topazGlobalStats) {
        this.globalStats = { ...this.globalStats, ...result.topazGlobalStats };
      }
    } catch (error) {
      console.warn('Failed to load stats from storage:', error);
      // Use default values on error
    }
  }

  // Get current site stats
  async getCurrentSiteStats() {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Tabs query timeout')), 2000)
      );

      const tabsPromise = chrome.tabs.query({ active: true, currentWindow: true });
      const tabs = await Promise.race([tabsPromise, timeoutPromise]);

      if (tabs[0]?.url) {
        const url = new URL(tabs[0].url);
        this.currentHostname = url.hostname.replace(/^www\./, "");

        const storageKey = `topaz_stats_${this.currentHostname}`;

        const storageTimeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Storage timeout')), 1000)
        );

        const storagePromise = chrome.storage.local.get([storageKey]);
        const result = await Promise.race([storagePromise, storageTimeoutPromise]);

        if (result[storageKey]) {
          this.siteStats.totalBlocked = result[storageKey].blockedToday || 0;
        }
      }
    } catch (error) {
      console.warn('Failed to load current site stats:', error);
      // Use default values on error
    }
  }

  // COMMENTED OUT: Auth functionality disabled
  // Check current auth state - returns true/false based on background auth state
  // async checkAuthState() {
  //   try {
  //     // Add timeout to prevent hanging
  //     const timeoutPromise = new Promise((_, reject) =>
  //       setTimeout(() => reject(new Error('Auth state timeout')), 2000)
  //     );
  //
  //     const authPromise = this.sendMessageToBackground({
  //       type: "GET_AUTH_STATE",
  //     });
  //
  //     const response = await Promise.race([authPromise, timeoutPromise]);

  //     if (response?.success && response.authState) {
  //       this.authState = response.authState;
  //
  //       if (this.authState.isAuthenticated) {
  //         this.updateAuthUI();
  //         this.verifyAuthWithServer();
  //         return true;
  //       } else {
  //         this.updateAuthUI();
  //         return false;
  //       }
  //     }
  //
  //     return false;
  //   } catch (error) {
  //     console.warn('Failed to check auth state:', error);
  //     this.authState = { isAuthenticated: false, user: null };
  //     this.updateAuthUI();
  //     return false;
  //   }
  // }

  // Verify authentication with server (runs in background)
  // async verifyAuthWithServer() {
  //   try {
  //     const response = await this.sendMessageToBackground({
  //       type: "GET_AUTH_STATE",
  //     });

  //     if (response?.success) {
  //       if (response.authState) {
  //         const stateChanged = this.authState.isAuthenticated !== response.authState.isAuthenticated ||
  //                            JSON.stringify(this.authState.user) !== JSON.stringify(response.authState.user);
  //
  //         if (stateChanged) {
  //           this.authState = response.authState;
  //           this.updateAuthUI();
  //         }
  //       }
  //     }
  //   } catch (error) {
  //     // ... existing code ...
  //   }
  // }

  // Refresh stats from background
  async refreshStats() {
    try {
      // Load stats with timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Refresh stats timeout')), 3000)
      );

      const refreshPromise = (async () => {
        await this.getCurrentSiteStats();

        const result = await chrome.storage.local.get(["topazGlobalStats"]);
        if (result.topazGlobalStats) {
          this.globalStats = { ...this.globalStats, ...result.topazGlobalStats };
        }
      })();

      await Promise.race([refreshPromise, timeoutPromise]);
      this.updateStatsUI();
    } catch (error) {
      console.warn('Failed to refresh stats:', error);
      // Update UI with current values even if refresh failed
      this.updateStatsUI();
    }
  }

  // Handle messages from background script
  handleBackgroundMessage(message, sender, sendResponse) {
    switch (message.type) {
      case "CONTENT_BLOCKED":
        if (message.siteStats) {
          this.siteStats = { ...this.siteStats, ...message.siteStats };
        }
        if (message.globalStats) {
          this.globalStats = { ...this.globalStats, ...message.globalStats };
        }
        if (message.hostname) {
          this.currentHostname = message.hostname;
        }
        this.updateStatsUI();
        break;
      case "STATS_UPDATE":
        if (message.blockedCount !== undefined) {
          this.siteStats.totalBlocked = message.blockedCount;
        }
        if (message.totalBlocked !== undefined) {
          this.globalStats.totalBlocked = message.totalBlocked;
        }
        this.updateStatsUI();
        break;

      // COMMENTED OUT: Auth functionality disabled
      // case "AUTH_STATE_CHANGE":
      //   this.authState = {
      //     isAuthenticated: message.isAuthenticated,
      //     user: message.user
      //   };
      //
      //   // If user logged in and extension was disabled due to auth, re-enable it
      //   if (message.isAuthenticated && this.isDisabledDueToAuth) {
      //     this.enableExtensionAfterAuth();
      //   }
      //
      //   this.updateAuthUI();
      //   this.updateStatsUI();
      //   break;
    }
  }

  // Handle toggle button clicks
  async handleToggleClick(event) {
    const newState = !this.isExtensionEnabled;

    try {
      const response = await this.sendMessageToBackground({
        type: "EXTENSION_TOGGLED",
        enabled: newState,
      });

      if (response?.success) {
        this.isExtensionEnabled = newState;
        this.updateToggleUI();
      }
    } catch (error) {
      // ... existing code ...
    }
  }

  // COMMENTED OUT: Auth functionality disabled
  // Handle login button clicks
  // async handleLoginClick() {
  //   try {
  //     const isAuthenticated = await this.checkAuthState();
  //     if (isAuthenticated) {
  //       // ... existing code ...
  //     } else {
  //       const response = await this.sendMessageToBackground({ type: "LOGIN" });
  //
  //       this.hideProfileOverlay();
  //       setTimeout(() => window.close(), 300);
  //     }
  //   } catch (error) {
  //     // ... existing code ...
  //   }
  // }

  // Handle logout button clicks
  // async handleLogout() {
  //   try {
  //     const response = await this.sendMessageToBackground({ type: "LOGOUT" });
  //     if (response?.success) {
  //       this.authState = { isAuthenticated: false, user: null };
  //       this.updateAuthUI();
  //     }
  //   } catch (error) {
  //     // ... existing code ...
  //   }
  // }

  // Load blocked items from content script with retry logic
  async loadBlockedItemsFromContentScript(retryCount = 0) {
    if (retryCount === 0 && this.blockedItems.length === 0) {
      this.showBlockedItemsLoading();
    }

    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.url?.startsWith("http")) {
        this.blockedItems = [];
        this.updateBlockedItemsUI();
        return;
      }

      chrome.tabs.sendMessage(
        tabs[0].id,
        { type: "GET_HIDDEN_ELEMENTS" },
        (response) => {
          if (chrome.runtime.lastError) {
            if (retryCount < this.retryConfig.maxRetries &&
                chrome.runtime.lastError.message.includes("Receiving end does not exist")) {
              setTimeout(() => {
                this.loadBlockedItemsFromContentScript(retryCount + 1);
              }, this.retryConfig.retryDelay);
              return;
            }

            this.blockedItems = [];
            this.updateBlockedItemsUI();
          } else if (response?.success && response.hiddenElements) {
            this.blockedItems = response.hiddenElements.slice(-20);
            this.updateBlockedItemsUI();
          } else {
            this.blockedItems = [];
            this.updateBlockedItemsUI();
          }
        }
      );
    } catch (error) {
      this.blockedItems = [];
      this.updateBlockedItemsUI();
    }
  }

  // Update all UI elements
  updateAllUI() {
    this.updateToggleUI();
    this.updateStatsUI();
    this.updateBlockedItemsUI();
    this.updateTabsUI();
    // COMMENTED OUT: Auth functionality disabled
    // this.updateAuthUI();
  }

  // Update toggle UI
  updateToggleUI() {
    if (!this.elements.enableToggle || !this.elements.toggleStatus) return;

    // COMMENTED OUT: Auth functionality disabled
    // if (this.isDisabledDueToAuth) {
    //   // Hide toggle button and show login tip
    //   this.elements.enableToggle.style.display = "none";
    //   if (this.elements.loginTip) {
    //     this.elements.loginTip.classList.remove("hidden");
    //   }
    // } else {
      // Show toggle button and hide login tip
      this.elements.enableToggle.style.display = "block";
      // if (this.elements.loginTip) {
      //   this.elements.loginTip.classList.add("hidden");
      // }

      if (this.isExtensionEnabled) {
        this.elements.enableToggle.className = "toggle-button enabled";
        this.elements.toggleStatus.textContent = "enabled";
      } else {
        this.elements.enableToggle.className = "toggle-button disabled";
        this.elements.toggleStatus.textContent = "disabled";
      }
    // }
  }

  // Update stats UI
  updateStatsUI() {
    // Update stats in main popup
    if (this.elements.blockedCountEl && this.elements.totalBlockedEl) {
      const currentSiteCount = parseInt(this.elements.blockedCountEl.textContent) || 0;
      const currentTotalCount = parseInt(this.elements.totalBlockedEl.textContent) || 0;

      this.animateNumber(this.elements.blockedCountEl, currentSiteCount, this.siteStats.totalBlocked);
      this.animateNumber(this.elements.totalBlockedEl, currentTotalCount, this.globalStats.totalBlocked);
    }
  }

  // Update blocked items UI
  updateBlockedItemsUI() {
    if (!this.elements.blockedItemsList) return;

    if (this.blockedItems.length === 0) {
      this.elements.blockedItemsList.innerHTML = '<div class="no-items-message">No items blocked yet</div>';
      return;
    }

    const itemsHTML = this.blockedItems
      .map((item) => {
        const itemText = typeof item === "string" ? item : item.text;
        const itemId = typeof item === "string" ? null : item.id;
        const truncatedText = itemText.length > 100 ? itemText.substring(0, 100) + "..." : itemText;

        return `
          <div class="blocked-item">
            <div class="blocked-item-text">${this.escapeHtml(truncatedText)}</div>
          </div>
        `;
      })
      .join("");

    this.elements.blockedItemsList.innerHTML = itemsHTML;

    // Add event listeners to undo buttons
    setTimeout(() => {
      const undoButtons = this.elements.blockedItemsList.querySelectorAll(".undo-button");
      undoButtons.forEach((button) => {
        button.addEventListener("click", (e) => {
          e.stopPropagation();
          const itemId = button.getAttribute("data-item-id");
          if (itemId) {
            this.handleUndoClick(itemId);
          }
        });
      });
    }, 50);
  }

  // Update tabs UI
  updateTabsUI() {
    // Update tab button states
    if (this.elements.whitelistTab && this.elements.blacklistTab) {
      this.elements.whitelistTab.classList.toggle("active", this.activeTab === "whitelist");
      this.elements.blacklistTab.classList.toggle("active", this.activeTab === "blacklist");
    }

    // Update tab content visibility
    if (this.elements.whitelistContent && this.elements.blacklistContent) {
      this.elements.whitelistContent.classList.toggle("active", this.activeTab === "whitelist");
      this.elements.blacklistContent.classList.toggle("active", this.activeTab === "blacklist");
    }

    // Update chips
    this.updateChips();

    // Update input placeholder
    if (this.elements.addItemInput) {
      this.elements.addItemInput.placeholder = `Add to ${this.activeTab}...`;
    }
  }

  // Update chips display
  updateChips() {
    const whitelistContainer = this.elements.whitelistChips;
    const blacklistContainer = this.elements.blacklistChips;

    if (whitelistContainer) {
      if (this.whitelist.length === 0) {
        whitelistContainer.innerHTML = '<div class="empty-list-message">No whitelist items</div>';
      } else {
        whitelistContainer.innerHTML = this.whitelist.map(item => this.createChipHTML(item, "whitelist")).join("");
        this.addChipEventListeners(whitelistContainer, "whitelist");
      }
    }

    if (blacklistContainer) {
      if (this.blacklist.length === 0) {
        blacklistContainer.innerHTML = '<div class="empty-list-message">No blacklist items</div>';
      } else {
        blacklistContainer.innerHTML = this.blacklist.map(item => this.createChipHTML(item, "blacklist")).join("");
        this.addChipEventListeners(blacklistContainer, "blacklist");
      }
    }
  }

  // Create chip HTML
  createChipHTML(item, listType) {
    const stateMap = this.chipStates[listType];
    const state = stateMap.get(item) || 'original';
    const stateClass = state !== 'original' ? ` ${state}` : '';

    return `
      <div class="chip${stateClass}" data-item="${this.escapeHtml(item)}" data-list="${listType}" data-state="${state}">
        <span class="chip-text" title="${this.escapeHtml(item)}">${this.escapeHtml(item)}</span>
      </div>
    `;
  }

  // Add event listeners to chips
  addChipEventListeners(container, listType) {
    const chips = container.querySelectorAll(".chip");
    chips.forEach(chip => {
      const state = chip.getAttribute("data-state");

      // Only add click listeners to non-deleted chips
      if (state !== 'deleted') {
        chip.addEventListener("click", (e) => {
          e.stopPropagation();
          const item = chip.getAttribute("data-item");
          this.removeFromList(item, listType);
        });
      }
    });
  }

  // Switch between tabs
  switchTab(tabName) {
    this.activeTab = tabName;
    this.updateTabsUI();
  }

  // Handle adding new item
  handleAddItem() {
    const input = this.elements.addItemInput;
    if (!input) return;

    const value = input.value.trim();
    if (value) {
      this.addToList(value, this.activeTab);
      input.value = "";
    }
  }

  // Add item to list
  addToList(item, listType) {
    const list = listType === "whitelist" ? this.whitelist : this.blacklist;
    const originalList = listType === "whitelist" ? this.originalWhitelist : this.originalBlacklist;
    const stateMap = this.chipStates[listType];

    if (!list.includes(item)) {
      list.push(item);
<<<<<<< HEAD

      // Determine if this item was originally in the list
      if (originalList.includes(item)) {
        // Item was deleted and now being re-added, restore to original
        stateMap.set(item, 'original');
      } else {
        // Truly new item
        stateMap.set(item, 'new');
      }

=======
      //this.saveListsToStorage();
>>>>>>> refs/remotes/origin/develop
      this.updateChips();
    }
  }

  // Show reset confirmation popup
  showResetConfirmation() {
    // Create confirmation popup if it doesn't exist
    if (!document.getElementById('confirmationOverlay')) {
      const overlay = document.createElement('div');
      overlay.id = 'confirmationOverlay';
      overlay.className = 'confirmation-overlay';
      overlay.innerHTML = `
        <div class="confirmation-popup">
          <div class="confirmation-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <h3 class="confirmation-title">Reset Lists?</h3>
          <p class="confirmation-message">This will replace your current whitelist and blacklist with the default items. This action cannot be undone.</p>
          <div class="confirmation-buttons">
            <button id="confirmCancel" class="confirmation-button cancel">Cancel</button>
            <button id="confirmReset" class="confirmation-button confirm">Reset</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      // Add event listeners
      document.getElementById('confirmCancel').addEventListener('click', () => this.hideResetConfirmation());
      document.getElementById('confirmReset').addEventListener('click', () => this.resetToDefaults());

      // Close on overlay click
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          this.hideResetConfirmation();
        }
      });
    }

    // Show the popup
    const overlay = document.getElementById('confirmationOverlay');
    overlay.classList.add('visible');
  }

  // Hide reset confirmation popup
  hideResetConfirmation() {
    const overlay = document.getElementById('confirmationOverlay');
    if (overlay) {
      overlay.classList.remove('visible');
    }
  }

  // Reset lists to defaults
  async resetToDefaults() {
    try {
      // Get current URL and fresh defaults from backend
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0]?.url || '';

      const response = await this.sendMessageToBackground({
        type: "GET_TAGS_FOR_WEBSITE",
        url: currentUrl
      });

      if (response?.type === "GET_TAGS_FOR_WEBSITE") {
        // Update defaults from backend
        this.defaultWhitelist = response.defaultWhitelist || [];
        this.defaultBlacklist = response.defaultBlacklist || [];

        // Reset to defaults
        this.whitelist = [...this.defaultWhitelist];
        this.blacklist = [...this.defaultBlacklist];
<<<<<<< HEAD

        // Reset original lists
        this.originalWhitelist = [...this.defaultWhitelist];
        this.originalBlacklist = [...this.defaultBlacklist];

        // Reset chip states to 'original'
        this.chipStates.whitelist.clear();
        this.chipStates.blacklist.clear();
        this.whitelist.forEach(item => this.chipStates.whitelist.set(item, 'original'));
        this.blacklist.forEach(item => this.chipStates.blacklist.set(item, 'original'));

=======
        
        // Save the reset lists
        //await this.saveListsToStorage();
>>>>>>> refs/remotes/origin/develop
        this.updateChips();
      }
    } catch (error) {
      console.error('Failed to reset to defaults:', error);
    }
    this.hideResetConfirmation();
  }
  // Remove item from list (visual deletion only for original items)
  removeFromList(item, listType) {
    const stateMap = this.chipStates[listType];
    const currentState = stateMap.get(item);

    if (currentState === 'new') {
      // If it's a new item, actually remove it completely
      if (listType === "whitelist") {
        this.whitelist = this.whitelist.filter(i => i !== item);
      } else {
        this.blacklist = this.blacklist.filter(i => i !== item);
      }
      stateMap.delete(item);
    } else {
      // If it's an original item, just mark as deleted (don't remove from array)
      stateMap.set(item, 'deleted');
    }
<<<<<<< HEAD

=======
    
    //this.saveListsToStorage();
>>>>>>> refs/remotes/origin/develop
    this.updateChips();
  }

  // COMMENTED OUT: Auth functionality disabled
  // Show only one profile view at a time
  // showProfileView(viewType) {
  //   // Hide all views first
  //   if (this.elements.profileLoadingView) {
  //     this.elements.profileLoadingView.classList.add("hidden");
  //   }
  //   if (this.elements.loggedOutView) {
  //     this.elements.loggedOutView.classList.add("hidden");
  //   }
  //   if (this.elements.loggedInView) {
  //     this.elements.loggedInView.classList.add("hidden");
  //   }

  //   // Show the requested view
  //   switch (viewType) {
  //     case 'loading':
  //       if (this.elements.profileLoadingView) {
  //         this.elements.profileLoadingView.classList.remove("hidden");
  //       }
  //       break;
  //     case 'logged-out':
  //       if (this.elements.loggedOutView) {
  //         this.elements.loggedOutView.classList.remove("hidden");
  //       }
  //       break;
  //     case 'logged-in':
  //       if (this.elements.loggedInView) {
  //         this.elements.loggedInView.classList.remove("hidden");
  //       }
  //       break;
  //   }
  // }

  // Update auth UI
  // updateAuthUI() {
  //   // Update profile page view (only if overlay is visible)
  //   if (this.elements.profileOverlay && this.elements.profileOverlay.classList.contains("visible")) {
  //     if (this.authState.isAuthenticated) {
  //       // Show logged in view
  //       this.showProfileView('logged-in');
  //
  //       // Update user info
  //       if (this.authState.user) {
  //         if (this.elements.userName) {
  //           this.elements.userName.textContent = this.authState.user.name || this.authState.user.email || "User";
  //         }
  //         if (this.elements.userEmail) {
  //           this.elements.userEmail.textContent = this.authState.user.email || "";
  //         }
  //       }
  //     } else {
  //       // Show logged out view
  //       this.showProfileView('logged-out');
  //     }
  //   }
  // }

  // Show loading state for blocked items
  showBlockedItemsLoading() {
    if (this.elements.blockedItemsList) {
      this.elements.blockedItemsList.innerHTML = '<div class="no-items-message">Loading blocked items...</div>';
    }
  }

  // COMMENTED OUT: Auth functionality disabled
  // Show profile overlay
  // showProfileOverlay() {
  //   if (this.elements.profileOverlay) {
  //     this.elements.profileOverlay.classList.remove("hidden");
  //     this.elements.profileOverlay.classList.add("visible");
  //     // Show loading view initially, then check auth state
  //     this.showProfileView('loading');
  //     this.checkAuthState();
  //   }
  // }

  // Hide profile overlay
  // hideProfileOverlay() {
  //   if (this.elements.profileOverlay) {
  //     this.elements.profileOverlay.classList.remove("visible");
  //     this.elements.profileOverlay.classList.add("hidden");
  //   }
  // }

  // Utility methods
  animateNumber(element, from, to) {
    if (from === to) return;

    const duration = 800;
    const startTime = performance.now();
    const difference = to - from;

    const updateNumber = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentValue = Math.round(from + difference * easedProgress);

      element.textContent = this.formatNumber(currentValue);

      if (progress < 1) {
        requestAnimationFrame(updateNumber);
      } else {
        element.textContent = this.formatNumber(to);
      }
    };

    requestAnimationFrame(updateNumber);
  }

  formatNumber(num) {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + "M";
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + "K";
    }
    return num.toString();
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  async sendMessageToBackground(message) {
    console.log('🔍 [POPUP] sendMessageToBackground called');
    console.log('🔍 [POPUP] Message to send:', JSON.stringify(message, null, 2));

    try {
      const response = await chrome.runtime.sendMessage(message);
      console.log('🔍 [POPUP] Response received:', JSON.stringify(response, null, 2));
      return response;
    } catch (error) {
      console.error('❌ [POPUP] Error in sendMessageToBackground:', error);
      console.error('❌ [POPUP] Error stack:', error.stack);
      return null;
    }
  }

  // Teardown function - always save list state when popup closes
  async teardown() {
    try {
      await this.saveListsToStorage();
      console.log('Popup teardown complete - lists saved');
    } catch (error) {
      console.error('Error during popup teardown:', error);
    }
  }
}

// Create global popup state instance
const popupState = new PopupState();

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  popupState.initialize();
});

// Add teardown listeners for popup close
window.addEventListener('beforeunload', () => {
  popupState.teardown();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    popupState.teardown();
  }
});

// Expose refresh function for manual use
window.refreshBlockedItems = () => {
  popupState.loadBlockedItemsFromContentScript();
};
