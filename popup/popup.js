// Configuration
const stagingWebsite = "34.170.30.132";

// DOM elements
let enableToggle;
let toggleStatus;
let blockedCountEl;
let totalBlockedEl;
let blockedItemsList;
let settingsIcon;
let settingsModal;
let closeSettingsButton;
let loginButton;

// State
let isExtensionEnabled = true;
let siteStats = {
  siteName: "",
  blockedToday: 0,
  blockedThisWeek: 0,
};
let globalStats = {
  totalBlocked: 0,
  sitesFiltered: 0,
  weeklyBlocked: 0,
};
let currentHostname = "";
let blockedItems = [];

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", async () => {
  // Get DOM elements
  enableToggle = document.getElementById("enableToggle");
  toggleStatus = document.getElementById("toggleStatus");
  blockedCountEl = document.getElementById("blockedCount");
  totalBlockedEl = document.getElementById("totalBlocked");
  blockedItemsList = document.getElementById("blockedItemsList");
  settingsIcon = document.getElementById("settingsIcon");
  settingsModal = document.getElementById("settingsModal");
  closeSettingsButton = document.getElementById("closeSettings");
  loginButton = document.getElementById("loginButton");
  const refreshButton = document.getElementById("refreshBlockedItems");

  // Set version number from manifest
  const versionNumberEl = document.getElementById("versionNumber");
  if (versionNumberEl) {
    const manifest = chrome.runtime.getManifest();
    versionNumberEl.textContent = `v${manifest.version}`;
  }

  // Set the logo source using chrome.runtime.getURL
  const logoImg = document.querySelector(".logo");
  if (logoImg) {
    logoImg.src = chrome.runtime.getURL("topaz.svg");
  }

  // Set up event listeners
  setupEventListeners();

  // Load initial state (for UI only) and stats
  await loadExtensionState(); // This now just sets a default UI state
  await loadStats();
  await getCurrentSiteStats();

  // Load initial auth state
  await loadInitialAuthState();

  // Request fresh stats from background after a short delay to allow background to initialize
  setTimeout(async () => {
    await refreshStats();
  }, 100);

  // Load blocked items directly from content script after a short delay to ensure content script is ready
  setTimeout(async () => {
    await loadBlockedItemsFromContentScript();
  }, 200);

  // Update UI
  updateToggleUI();
  updateStatsUI();
  updateBlockedItemsUI();
});

// Set up event listeners
function setupEventListeners() {
  // Toggle button click handler
  enableToggle.addEventListener("click", handleToggleClick);

  // Settings modal handlers
  if (settingsIcon) {
    settingsIcon.addEventListener("click", () => {
      console.log("⚙️ POPUP: Settings icon clicked");
      showSettingsModal();
    });
  }

  if (closeSettingsButton) {
    closeSettingsButton.addEventListener("click", () => {
      console.log("❌ POPUP: Close settings button clicked");
      hideSettingsModal();
    });
  }

  if (loginButton) {
    loginButton.addEventListener("click", () => {
      console.log("🔑 POPUP: Login button clicked");
      handleLoginClick();
    });
  }

  // Close settings modal when clicking outside
  if (settingsModal) {
    settingsModal.addEventListener("click", (e) => {
      if (e.target === settingsModal) {
        console.log("🌐 POPUP: Clicked outside settings modal");
        hideSettingsModal();
      }
    });
  }

  // Refresh button click handler
  const refreshButton = document.getElementById("refreshBlockedItems");
  if (refreshButton) {
    refreshButton.addEventListener("click", () => {
      console.log("🔄 POPUP: Refresh button clicked");
      loadBlockedItemsFromContentScript();
    });
  }

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case "CONTENT_BLOCKED":
        // Real-time update when content is blocked
        if (message.siteStats) {
          siteStats = { ...siteStats, ...message.siteStats };
        }
        if (message.globalStats) {
          globalStats = { ...globalStats, ...message.globalStats };
        }
        if (message.hostname) {
          currentHostname = message.hostname;
        }
        updateStatsUI();
        break;
      case "STATS_UPDATE":
        // Update stats when content is blocked
        if (message.blockedCount !== undefined) {
          siteStats.blockedToday = message.blockedCount;
        }
        if (message.totalBlocked !== undefined) {
          globalStats.totalBlocked = message.totalBlocked;
        }
        updateStatsUI();
        break;
    }
  });
}

// Handle toggle button clicks - send message to background to actually enable/disable
async function handleToggleClick(event) {
  // Calculate the intended new state (but don't set it yet)
  const newState = !isExtensionEnabled;

  // Log click for debugging
  console.log("🖱️ POPUP: Toggle button clicked - sending to background", {
    currentState: isExtensionEnabled ? "enabled" : "disabled",
    newState: newState ? "enabled" : "disabled",
  });

  try {
    // Send message to background script to actually enable/disable the extension
    const response = await sendMessageToBackground({
      type: "EXTENSION_TOGGLED",
      enabled: newState,
    });

    if (response && response.success) {
      console.log("✅ POPUP: Extension toggle successful:", response.message);
      // Only update the actual state after successful response
      isExtensionEnabled = newState;
      updateToggleUI();
    } else {
      console.log("❌ POPUP: Extension toggle failed:", response?.message || "No response");
      // Keep current state - no UI update needed since state didn't change
    }
  } catch (error) {
    console.error("❌ POPUP: Error toggling extension:", error);
    // Keep current state - no UI update needed since state didn't change
  }
}

// Load extension state from storage
async function loadExtensionState() {
  try {
    const result = await chrome.storage.local.get(['extensionEnabled']);
    isExtensionEnabled = result.extensionEnabled !== undefined ? result.extensionEnabled : true;
    console.log("🔧 POPUP: Extension state loaded from storage:", { enabled: isExtensionEnabled });
  } catch (error) {
    console.log("❌ POPUP: Error loading extension state:", error.message);
    isExtensionEnabled = true; // Default to enabled on error
  }
}

// Load stats from storage
async function loadStats() {
  try {
    const result = await chrome.storage.local.get([
      "topazSiteStats",
      "topazGlobalStats",
    ]);

    if (result.topazGlobalStats) {
      globalStats = { ...globalStats, ...result.topazGlobalStats };
    }
  } catch (error) {
    // Silent fail
  }
}

// Update toggle UI
function updateToggleUI() {
  // Update button classes and status text
  if (isExtensionEnabled) {
    enableToggle.className = "toggle-button enabled";
    toggleStatus.textContent = "enabled";
  } else {
    enableToggle.className = "toggle-button disabled";
    toggleStatus.textContent = "disabled";
  }
}

// Update stats UI
function updateStatsUI() {
  const currentSiteCount = parseInt(blockedCountEl.textContent) || 0;
  const currentTotalCount = parseInt(totalBlockedEl.textContent) || 0;

  // Update numbers with animation
  animateNumber(blockedCountEl, currentSiteCount, siteStats.blockedToday);
  animateNumber(totalBlockedEl, currentTotalCount, globalStats.totalBlocked);
}

// Animate number changes
function animateNumber(element, from, to) {
  if (from === to) return;

  const duration = 800; // Animation duration in ms
  const startTime = performance.now();
  const difference = to - from;

  function updateNumber(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Easing function for smooth animation
    const easedProgress = 1 - Math.pow(1 - progress, 3);

    const currentValue = Math.round(from + difference * easedProgress);
    element.textContent = formatNumber(currentValue);

    if (progress < 1) {
      requestAnimationFrame(updateNumber);
    } else {
      element.textContent = formatNumber(to);
    }
  }

  requestAnimationFrame(updateNumber);
}

// Format numbers with K/M suffixes
function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

// Get current site stats
async function getCurrentSiteStats() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs[0] && tabs[0].url) {
      const url = new URL(tabs[0].url);
      currentHostname = url.hostname.replace(/^www\./, "");

      // Load site-specific stats from storage
      const storageKey = `topaz_stats_${currentHostname}`;
      const result = await chrome.storage.local.get([storageKey]);

      if (result[storageKey]) {
        siteStats.blockedToday = result[storageKey].blockedToday || 0;
      }
    }
  } catch (error) {
    // Silent fail
  }
}

// Load blocked items directly from content script with retry logic
async function loadBlockedItemsFromContentScript(retryCount = 0) {
  console.log(
    `🔄 POPUP: Pulling hidden elements from content script (attempt ${retryCount + 1})`,
  );

  // Show loading state on first attempt
  if (retryCount === 0 && blockedItems.length === 0) {
    showBlockedItemsLoading();
  }

  try {
    // Get the current active tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs[0]) {
      console.log("❌ POPUP: No active tab found");
      blockedItems = [];
      updateBlockedItemsUI();
      return;
    }

    // Check if the tab has a valid URL (not chrome:// or other special pages)
    if (!tabs[0].url || !tabs[0].url.startsWith("http")) {
      console.log("❌ POPUP: Tab URL not supported for content scripts");
      blockedItems = [];
      updateBlockedItemsUI();
      return;
    }

    console.log(
      `📤 POPUP: Sending GET_HIDDEN_ELEMENTS request to tab ${tabs[0].id}`,
    );

    // Send message to content script to get hidden elements
    chrome.tabs.sendMessage(
      tabs[0].id,
      { type: "GET_HIDDEN_ELEMENTS" },
      (response) => {
        console.log("📨 POPUP: Raw response received:", response);
        console.log("📊 POPUP: Response type:", typeof response);
        console.log(
          "📋 POPUP: Response keys:",
          response ? Object.keys(response) : "null",
        );

        if (chrome.runtime.lastError) {
          console.log(
            "❌ POPUP: Error getting hidden elements:",
            chrome.runtime.lastError.message,
          );
          if (
            retryCount < 3 &&
            chrome.runtime.lastError.message.includes(
              "Receiving end does not exist",
            )
          ) {
            console.log(`🔁 POPUP: Retrying in 500ms...`);
            setTimeout(() => {
              loadBlockedItemsFromContentScript(retryCount + 1);
            }, 500);
            return;
          }

          blockedItems = [];
          updateBlockedItemsUI();
        } else if (response && response.success && response.hiddenElements) {
          console.log(
            `✅ POPUP: Successfully received ${response.hiddenElements.length} hidden elements`,
          );
          console.log(
            "📋 POPUP: Hidden elements array:",
            response.hiddenElements,
          );
          console.log(
            "🔍 POPUP: First hidden element:",
            response.hiddenElements[0],
          );

          blockedItems = response.hiddenElements.slice(-20); // Keep only last 20
          console.log(`📊 POPUP: blockedItems after assignment:`, blockedItems);
          console.log(`📊 POPUP: blockedItems length:`, blockedItems.length);

          updateBlockedItemsUI();
        } else {
          console.log(
            "⚠️ POPUP: No valid response from content script",
            response,
          );
          console.log("🔍 POPUP: Response details:", {
            hasResponse: !!response,
            hasSuccess: response ? response.success : "no response",
            hasHiddenElements: response
              ? !!response.hiddenElements
              : "no response",
            hiddenElementsLength:
              response && response.hiddenElements
                ? response.hiddenElements.length
                : "N/A",
          });

          blockedItems = [];
          updateBlockedItemsUI();
        }
      },
    );
  } catch (error) {
    console.log("❌ POPUP: Exception while loading blocked items:", error);
    blockedItems = [];
    updateBlockedItemsUI();
  }
}

// Handle undo button clicks
function handleUndoClick(itemId) {
  console.log(`🔄 POPUP: Undo clicked for item ID: ${itemId}`);

  // Send message to background to unhide the element
  console.log(`📤 POPUP: Sending UNDO_BLOCK message to background`);
  sendMessageToBackground({
    type: "UNDO_BLOCK",
    elementId: itemId,
  });

  console.log(`🗑️ POPUP: Removing item from blocked items list`);
  console.log(`📊 POPUP: Blocked items before removal:`, blockedItems.length);

  // Remove item from blocked items list
  blockedItems = blockedItems.filter((item) => item.id !== itemId);

  console.log(`📊 POPUP: Blocked items after removal:`, blockedItems.length);

  // Update UI
  updateBlockedItemsUI();

  // Also add a manual refresh button handler (if needed in future)
  window.refreshBlockedItems = () => {
    console.log("🔄 POPUP: Manual refresh requested");
    loadBlockedItemsFromContentScript();
  };
}

// Show loading state for blocked items
function showBlockedItemsLoading() {
  if (!blockedItemsList) return;
  blockedItemsList.innerHTML =
    '<div class="no-items-message">Loading blocked items...</div>';
}

// Update blocked items UI
function updateBlockedItemsUI() {
  console.log("🎨 POPUP: updateBlockedItemsUI called");
  console.log("📊 POPUP: blockedItems in UI update:", blockedItems);
  console.log(
    "📊 POPUP: blockedItems length in UI update:",
    blockedItems.length,
  );

  if (!blockedItemsList) {
    console.log("❌ POPUP: blockedItemsList element not found!");
    return;
  }

  if (blockedItems.length === 0) {
    console.log("📭 POPUP: No blocked items to display");
    blockedItemsList.innerHTML =
      '<div class="no-items-message">No items blocked yet</div>';
    return;
  }

  const itemsHTML = blockedItems
    .map((item) => {
      const itemText = typeof item === "string" ? item : item.text;
      const itemId = typeof item === "string" ? null : item.id;
      const truncatedText =
        itemText.length > 100 ? itemText.substring(0, 100) + "..." : itemText;

      return `
      <div class="blocked-item">
        <div class="blocked-item-text">${escapeHtml(truncatedText)}</div>
      </div>
    `;
    })
    .join("");

  blockedItemsList.innerHTML = itemsHTML;

  // Add event listeners to undo buttons with a small delay to ensure DOM is ready
  setTimeout(() => {
    const undoButtons = blockedItemsList.querySelectorAll(".undo-button");
    console.log(`🎯 POPUP: Found ${undoButtons.length} undo buttons`);
    undoButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        e.stopPropagation();
        const itemId = button.getAttribute("data-item-id");
        console.log(`🖱️ POPUP: Undo button clicked for item ID: ${itemId}`);
        if (itemId) {
          handleUndoClick(itemId);
        } else {
          console.log(`❌ POPUP: No item ID found on undo button`);
        }
      });
    });
  }, 50);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Send message to background script
async function sendMessageToBackground(message) {
  try {
    const response = await chrome.runtime.sendMessage(message);
    return response;
  } catch (error) {
    return null;
  }
}

// Refresh stats from background
async function refreshStats() {
  try {
    // Get current tab info and update site stats
    await getCurrentSiteStats();

    // Load global stats from storage
    const result = await chrome.storage.local.get(["topazGlobalStats"]);
    if (result.topazGlobalStats) {
      globalStats = { ...globalStats, ...result.topazGlobalStats };
    }

    updateStatsUI();
  } catch (error) {
    // Silent fail
  }
}

// Settings modal functions
function showSettingsModal() {
  if (settingsModal) {
    settingsModal.classList.remove("hidden");
  }
}

function hideSettingsModal() {
  if (settingsModal) {
    settingsModal.classList.add("hidden");
  }
}

async function handleLoginClick() {
  console.log("🔑 POPUP: Login button clicked");

  try {
    const authResponse = await sendMessageToBackground({
      type: "GET_AUTH_STATE",
    });

    if (authResponse.authState.isAuthenticated) {
      console.log("🔐 POPUP: User already authenticated");
      showUserMenu();
    } else {
      console.log("🔓 POPUP: User not authenticated - initiating login");
    }
  } catch (error) {
    console.error("❌ POPUP: Error in login flow:", error);
  }
}
// Update UI based on auth state
function updateAuthUI(authState) {
  if (loginButton) {
    if (authState.isAuthenticated) {
      loginButton.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
        Profile
      `;
      loginButton.classList.add("authenticated");
    } else {
      loginButton.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
          <polyline points="10,17 15,12 10,7"></polyline>
          <line x1="15" y1="12" x2="3" y2="12"></line>
        </svg>
        Login / Sign Up
      `;
      loginButton.classList.remove("authenticated");
    }
  }
}

// Show user menu for authenticated users
function showUserMenu() {
  const menu = document.createElement("div");
  menu.className = "user-menu";
  menu.innerHTML = `
    <div class="user-info">
      <strong>Authenticated User</strong>
    </div>
    <button id="logoutBtn" class="logout-button">Logout</button>
  `;

  // Add to body
  document.body.appendChild(menu);

  // Handle logout
  document.getElementById("logoutBtn")?.addEventListener("click", async () => {
    try {
      const response = await sendMessageToBackground({ type: "LOGOUT" });
      if (response.success) {
        console.log("✅ POPUP: Logout successful");
        updateAuthUI({ isAuthenticated: false, user: null });
        menu.remove();
      }
    } catch (error) {
      console.error("❌ POPUP: Logout error:", error);
    }
  });

  // Close menu when clicking outside
  menu.addEventListener("click", (e) => {
    if (e.target === menu) {
      menu.remove();
    }
  });
}

// Load initial auth state when popup opens
async function loadInitialAuthState() {
  try {
    const response = await sendMessageToBackground({
      type: "GET_AUTH_STATE",
    });

    if (response.success) {
      console.log("📦 POPUP: Initial auth state loaded:", response.authState);
      updateAuthUI(response.authState);
    }
  } catch (error) {
    console.error("❌ POPUP: Failed to load auth state:", error);
  }
}
