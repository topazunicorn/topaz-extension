/**************************************
 * POPUP STATE MANAGEMENT
 * Centralized state management class for popup
 **************************************/

class PopupState {
  constructor() {
    // Configuration
    this.stagingWebsite = "preview.topazblock.com";
    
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
    this.authState = {
      isAuthenticated: false,
      user: null
    };
    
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
    await this.initializeState();
    await this.initializeListeners();
    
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
      blockedCountEl: document.getElementById("blockedCount"),
      totalBlockedEl: document.getElementById("totalBlocked"),
      blockedItemsList: document.getElementById("blockedItemsList"),
            settingsIcon: document.getElementById("settingsIcon"),
      profileOverlay: document.getElementById("profileOverlay"),
      backButton: document.getElementById("backButton"),
      refreshButton: document.getElementById("refreshBlockedItems"),
      versionNumber: document.getElementById("versionNumber"),
      logo: document.querySelector(".logo"),
      // Profile elements
      profileLoadingView: document.getElementById("profileLoadingView"),
      loggedOutView: document.getElementById("loggedOutView"),
      loggedInView: document.getElementById("loggedInView"),
      mainLoginButton: document.getElementById("mainLoginButton"),
      mainLogoutButton: document.getElementById("mainLogoutButton"),
      userName: document.getElementById("userName"),
      userEmail: document.getElementById("userEmail")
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
  }

  // Initialize state from storage and background
  async initializeState() {
    try {
      // Load all state data in parallel
      await Promise.all([
        this.loadExtensionState(),
        this.loadStatsFromStorage(),
        this.getCurrentSiteStats(),
        this.checkAuthState()
      ]);
      
      // Update UI with loaded state
      this.updateToggleUI();
      this.updateStatsUI();
      this.updateBlockedItemsUI();
      
      console.log("🔧 POPUP: All state initialized successfully");
    } catch (error) {
      console.error("❌ POPUP: Error initializing state:", error);
    }
  }

  // Initialize all event listeners
  async initializeListeners() {
    // Toggle button
    this.elements.enableToggle?.addEventListener("click", (e) => this.handleToggleClick(e));

    // Profile overlay
    this.elements.settingsIcon?.addEventListener("click", () => this.showProfileOverlay());
    this.elements.backButton?.addEventListener("click", () => this.hideProfileOverlay());

    // Main login button (profile page)
    this.elements.mainLoginButton?.addEventListener("click", () => this.handleLoginClick());

    // Main logout button (profile page)
    this.elements.mainLogoutButton?.addEventListener("click", () => this.handleLogout());

    // Refresh button
    this.elements.refreshButton?.addEventListener("click", () => {
      console.log("🔄 POPUP: Refresh button clicked");
      this.loadBlockedItemsFromContentScript();
    });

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
      console.log("🔧 POPUP: Extension state loaded:", { enabled: this.isExtensionEnabled });
    } catch (error) {
      console.log("❌ POPUP: Error loading extension state:", error.message);
      this.isExtensionEnabled = true;
    }
  }

  // Load stats from storage
  async loadStatsFromStorage() {
    try {
      const result = await chrome.storage.local.get([
        "topazSiteStats",
        "topazGlobalStats",
      ]);

      if (result.topazGlobalStats) {
        this.globalStats = { ...this.globalStats, ...result.topazGlobalStats };
      }
    } catch (error) {
      console.log("❌ POPUP: Error loading stats:", error);
    }
  }

  // Get current site stats
  async getCurrentSiteStats() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]?.url) {
        const url = new URL(tabs[0].url);
        this.currentHostname = url.hostname.replace(/^www\./, "");

        const storageKey = `topaz_stats_${this.currentHostname}`;
        const result = await chrome.storage.local.get([storageKey]);

        if (result[storageKey]) {
          this.siteStats.totalBlocked = result[storageKey].blockedToday || 0;
        }
      }
    } catch (error) {
      console.log("❌ POPUP: Error getting current site stats:", error);
    }
  }

  // Check current auth state - returns true/false based on background auth state
  async checkAuthState() {
    try {
      const response = await this.sendMessageToBackground({
        type: "GET_AUTH_STATE",
      });

      if (response?.success && response.authState) {
        this.authState = response.authState;
        
        if (this.authState.isAuthenticated) {
          console.log("📦 POPUP: User is authenticated", {
            hasUser: !!this.authState.user
          });
          // Update UI immediately with user data
          this.updateAuthUI();
          
          // Also trigger a server check to ensure auth is still valid
          this.verifyAuthWithServer();
          
          return true;
        } else {
          console.log("📦 POPUP: User is not authenticated");
          // Update UI for unauthenticated state
          this.updateAuthUI();
          return false;
        }
      }
      
      return false;
    } catch (error) {
      console.error("❌ POPUP: Failed to check auth state:", error);
      return false;
    }
  }

  // Verify authentication with server (runs in background)
  async verifyAuthWithServer() {
    try {
      // Re-check auth state which will also verify with server
      const response = await this.sendMessageToBackground({
        type: "GET_AUTH_STATE",
      });

      if (response?.success) {
        console.log("✅ POPUP: Auth verification complete");
        // Update auth state if it changed
        if (response.authState) {
          const stateChanged = this.authState.isAuthenticated !== response.authState.isAuthenticated ||
                             JSON.stringify(this.authState.user) !== JSON.stringify(response.authState.user);
          
          if (stateChanged) {
            console.log("🔄 POPUP: Auth state changed after server verification");
            this.authState = response.authState;
            this.updateAuthUI();
          }
        }
      }
    } catch (error) {
      console.error("❌ POPUP: Failed to verify auth with server:", error);
    }
  }


  // Refresh stats from background
  async refreshStats() {
    try {
      await this.getCurrentSiteStats();
      
      const result = await chrome.storage.local.get(["topazGlobalStats"]);
      if (result.topazGlobalStats) {
        this.globalStats = { ...this.globalStats, ...result.topazGlobalStats };
      }

      this.updateStatsUI();
    } catch (error) {
      console.log("❌ POPUP: Error refreshing stats:", error);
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
      case "AUTH_STATE_CHANGE":
        console.log("🔄 POPUP: Received auth state change", {
          isAuthenticated: message.isAuthenticated,
          hasUser: !!message.user
        });
        this.authState = {
          isAuthenticated: message.isAuthenticated,
          user: message.user
        };
        this.updateAuthUI();
        this.updateStatsUI();
        break;
    }
  }

  // Handle toggle button clicks
  async handleToggleClick(event) {
    const newState = !this.isExtensionEnabled;

    console.log("🖱️ POPUP: Toggle button clicked - sending to background", {
      currentState: this.isExtensionEnabled ? "enabled" : "disabled",
      newState: newState ? "enabled" : "disabled",
    });

    try {
      const response = await this.sendMessageToBackground({
        type: "EXTENSION_TOGGLED",
        enabled: newState,
      });

      if (response?.success) {
        console.log("✅ POPUP: Extension toggle successful:", response.message);
        this.isExtensionEnabled = newState;
        this.updateToggleUI();
      } else {
        console.log("❌ POPUP: Extension toggle failed:", response?.message || "No response");
      }
    } catch (error) {
      console.error("❌ POPUP: Error toggling extension:", error);
    }
  }

  // Handle login button clicks
  async handleLoginClick() {
    console.log("🔑 POPUP: Login button clicked");
    try {
      const isAuthenticated = await this.checkAuthState();
      if (isAuthenticated) {
        console.log("🔐 POPUP: User already authenticated");
        // UI automatically updated by checkAuthState()
      } else {
        console.log("🔓 POPUP: User not authenticated - sending login message to background");
        
        // Send login message to background script
        const response = await this.sendMessageToBackground({ type: "LOGIN" });
        
        if (response?.success) {
          console.log("✅ POPUP: Login initiated successfully");
        } else {
          console.log("❌ POPUP: Login initiation failed:", response?.error || "Unknown error");
        }
        
        // Hide the profile overlay and close the popup
        this.hideProfileOverlay();
        setTimeout(() => window.close(), 300); // Give time for the animation
      }
    } catch (error) {
      console.error("❌ POPUP: Error in login flow:", error);
    }
  }
  
  // Handle logout button clicks
  async handleLogout() {
    console.log("🔓 POPUP: Logout button clicked");

    try {
      const response = await this.sendMessageToBackground({ type: "LOGOUT" });
      if (response?.success) {
        console.log("✅ POPUP: Logout successful");
        this.authState = { isAuthenticated: false, user: null };
        this.updateAuthUI();
      } else {
        console.log("❌ POPUP: Logout failed:", response?.error || "Unknown error");
      }
    } catch (error) {
      console.error("❌ POPUP: Logout error:", error);
    }
  }
  // Load blocked items from content script with retry logic
  async loadBlockedItemsFromContentScript(retryCount = 0) {
    console.log(`🔄 POPUP: Pulling hidden elements from content script (attempt ${retryCount + 1})`);

    if (retryCount === 0 && this.blockedItems.length === 0) {
      this.showBlockedItemsLoading();
    }

    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.url?.startsWith("http")) {
        console.log("❌ POPUP: Tab URL not supported for content scripts");
        this.blockedItems = [];
        this.updateBlockedItemsUI();
        return;
      }

      chrome.tabs.sendMessage(
        tabs[0].id,
        { type: "GET_HIDDEN_ELEMENTS" },
        (response) => {
          if (chrome.runtime.lastError) {
            console.log("❌ POPUP: Error getting hidden elements:", chrome.runtime.lastError.message);
            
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
            console.log(`✅ POPUP: Successfully received ${response.hiddenElements.length} hidden elements`);
            this.blockedItems = response.hiddenElements.slice(-20); // Keep only last 20
            this.updateBlockedItemsUI();
          } else {
            console.log("⚠️ POPUP: No valid response from content script", response);
            this.blockedItems = [];
            this.updateBlockedItemsUI();
          }
        }
      );
    } catch (error) {
      console.log("❌ POPUP: Exception while loading blocked items:", error);
      this.blockedItems = [];
      this.updateBlockedItemsUI();
    }
  }

  // Update all UI elements
  updateAllUI() {
    this.updateToggleUI();
    this.updateStatsUI();
    this.updateBlockedItemsUI();
    this.updateAuthUI();
  }

  // Update toggle UI
  updateToggleUI() {
    if (!this.elements.enableToggle || !this.elements.toggleStatus) return;

    if (this.isExtensionEnabled) {
      this.elements.enableToggle.className = "toggle-button enabled";
      this.elements.toggleStatus.textContent = "enabled";
    } else {
      this.elements.enableToggle.className = "toggle-button disabled";
      this.elements.toggleStatus.textContent = "disabled";
    }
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

  // Show only one profile view at a time
  showProfileView(viewType) {
    // Hide all views first
    if (this.elements.profileLoadingView) {
      this.elements.profileLoadingView.classList.add("hidden");
    }
    if (this.elements.loggedOutView) {
      this.elements.loggedOutView.classList.add("hidden");
    }
    if (this.elements.loggedInView) {
      this.elements.loggedInView.classList.add("hidden");
    }

    // Show the requested view
    switch (viewType) {
      case 'loading':
        if (this.elements.profileLoadingView) {
          this.elements.profileLoadingView.classList.remove("hidden");
        }
        break;
      case 'logged-out':
        if (this.elements.loggedOutView) {
          this.elements.loggedOutView.classList.remove("hidden");
        }
        break;
      case 'logged-in':
        if (this.elements.loggedInView) {
          this.elements.loggedInView.classList.remove("hidden");
        }
        break;
    }
  }

  // Update auth UI
  updateAuthUI() {
    // Update profile page view (only if overlay is visible)
    if (this.elements.profileOverlay && this.elements.profileOverlay.classList.contains("visible")) {
      if (this.authState.isAuthenticated) {
        // Show logged in view
        this.showProfileView('logged-in');
        
        // Update user info
        if (this.authState.user) {
          if (this.elements.userName) {
            this.elements.userName.textContent = this.authState.user.name || this.authState.user.email || "User";
          }
          if (this.elements.userEmail) {
            this.elements.userEmail.textContent = this.authState.user.email || "";
          }
        }
      } else {
        // Show logged out view
        this.showProfileView('logged-out');
      }
    }
  }

  // Show loading state for blocked items
  showBlockedItemsLoading() {
    if (this.elements.blockedItemsList) {
      this.elements.blockedItemsList.innerHTML = '<div class="no-items-message">Loading blocked items...</div>';
    }
  }

  // Show profile overlay
  showProfileOverlay() {
    if (this.elements.profileOverlay) {
      this.elements.profileOverlay.classList.remove("hidden");
      this.elements.profileOverlay.classList.add("visible");
      // Show loading view initially, then check auth state
      this.showProfileView('loading');
      this.checkAuthState();
    }
  }

  // Hide profile overlay
  hideProfileOverlay() {
    if (this.elements.profileOverlay) {
      this.elements.profileOverlay.classList.remove("visible");
      this.elements.profileOverlay.classList.add("hidden");
    }
  }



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
    try {
      const response = await chrome.runtime.sendMessage(message);
      return response;
    } catch (error) {
      console.error("❌ POPUP: Error sending message to background:", error);
      return null;
    }
  }
}

// Create global popup state instance
const popupState = new PopupState();

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  popupState.initialize();
});

// Expose refresh function for manual use
window.refreshBlockedItems = () => {
  console.log("🔄 POPUP: Manual refresh requested");
  popupState.loadBlockedItemsFromContentScript();
};

