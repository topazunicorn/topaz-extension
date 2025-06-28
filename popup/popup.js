console.log("🚀 Topaz popup loaded");

// DOM elements
let enableToggle;
let toggleStatus;
let blockedCountEl;
let totalBlockedEl;
let lastActivityEl;

// State
let isExtensionEnabled = true;
let siteStats = {
  blockedOnSite: 0,
  lastActivity: null,
};
let globalStats = {
  totalBlocked: 0,
  lastActivity: null,
};
let currentHostname = "unknown";

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", async () => {
  console.log("🔧 Initializing Topaz popup...");

  // Get DOM elements
  enableToggle = document.getElementById("enableToggle");
  toggleStatus = document.getElementById("toggleStatus");
  blockedCountEl = document.getElementById("blockedCount");
  totalBlockedEl = document.getElementById("totalBlocked");
  lastActivityEl = document.getElementById("lastActivity");

  // Set the logo source using chrome.runtime.getURL
  const logoImg = document.querySelector(".logo");
  if (logoImg) {
    logoImg.src = chrome.runtime.getURL("topaz.svg");
  }

  // Set up event listeners
  setupEventListeners();

  // Load initial state and stats
  // Load extension state and stats
  await loadExtensionState();
  await loadStats();

  // Request fresh stats from background after a short delay to allow background to initialize
  setTimeout(async () => {
    await refreshStats();
  }, 100);

  // Update UI
  updateToggleUI();
  updateStatsUI();

  console.log("✅ Popup initialized");
  console.log("🔧 Current state - Extension enabled:", isExtensionEnabled);
  console.log("📊 Current site stats:", siteStats);
  console.log("📊 Current global stats:", globalStats);
});

// Set up event listeners
function setupEventListeners() {
  // Toggle button click handler
  enableToggle.addEventListener("click", handleToggleClick);

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("📨 Popup received message:", message);

    switch (message.type) {
      case "CONTENT_BLOCKED":
        console.log("🎉 CONTENT_BLOCKED message received:", message);
        // Real-time update when content is blocked
        if (message.siteStats) {
          console.log("📊 Updating site stats:", message.siteStats);
          siteStats = { ...siteStats, ...message.siteStats };
        }
        if (message.globalStats) {
          console.log("🌍 Updating global stats:", message.globalStats);
          globalStats = { ...globalStats, ...message.globalStats };
        }
        if (message.hostname) {
          console.log("🌐 Updating hostname:", message.hostname);
          currentHostname = message.hostname;
        }
        console.log("🎨 Calling updateStatsUI...");
        updateStatsUI();
        break;
    }
  });
}

// Handle toggle button clicks
async function handleToggleClick(event) {
  const isEnabled = !isExtensionEnabled;
  console.log(`🔄 Toggle changed to: ${isEnabled ? "enabled" : "disabled"}`);

  try {
    // Update local state
    isExtensionEnabled = isEnabled;

    // Save to storage
    await chrome.storage.local.set({ extensionEnabled: isEnabled });

    // Notify background script
    await sendMessageToBackground({
      type: "EXTENSION_TOGGLED",
      enabled: isEnabled,
    });

    // Update UI
    updateToggleUI();

    console.log(`✅ Extension ${isEnabled ? "enabled" : "disabled"}`);
  } catch (error) {
    console.error("💥 Error toggling extension:", error);

    // Revert toggle state on error
    isExtensionEnabled = !isEnabled;
    updateToggleUI();
  }
}

// Load extension state from storage
async function loadExtensionState() {
  try {
    const result = await chrome.storage.local.get(["extensionEnabled"]);
    isExtensionEnabled =
      result.extensionEnabled !== undefined ? result.extensionEnabled : true;
    console.log("📊 Loaded extension state:", isExtensionEnabled);
    console.log("📦 Raw storage result:", result);
  } catch (error) {
    console.error("💥 Error loading extension state:", error);
    isExtensionEnabled = true; // Default to enabled
  }
}

// Load stats from storage
async function loadStats() {
  try {
    const result = await chrome.storage.local.get(["topazGlobalStats"]);
    console.log("📦 Raw global stats from storage:", result.topazGlobalStats);

    if (result.topazGlobalStats) {
      globalStats = { ...globalStats, ...result.topazGlobalStats };
    } else {
      console.log("📦 No global stats found in storage, using defaults");
    }

    console.log("📊 Final loaded global stats:", globalStats);
  } catch (error) {
    console.error("💥 Error loading stats:", error);
  }
}

// Save stats to storage (not needed anymore - background handles this)
async function saveStats() {
  // Stats are now managed by background script
  console.log("📝 Stats are managed by background script");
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
  console.log("🎨 POPUP: Updating UI with site stats:", siteStats);
  console.log("🎨 POPUP: Updating UI with global stats:", globalStats);
  console.log("🎨 POPUP: Current hostname:", currentHostname);

  const currentSiteCount = parseInt(blockedCountEl.textContent) || 0;
  const currentTotalCount = parseInt(totalBlockedEl.textContent) || 0;

  console.log(
    "🔢 POPUP: Current displayed counts - Site:",
    currentSiteCount,
    "Total:",
    currentTotalCount,
  );
  console.log(
    "🔢 POPUP: New counts - Site:",
    siteStats.blockedOnSite,
    "Total:",
    globalStats.totalBlocked,
  );

  // Update numbers with animation
  animateNumber(blockedCountEl, currentSiteCount, siteStats.blockedOnSite);
  animateNumber(totalBlockedEl, currentTotalCount, globalStats.totalBlocked);

  // Update last activity
  updateLastActivity();

  console.log("🎨 POPUP: UI update complete");
}

// Animate number changes
function animateNumber(element, from, to) {
  if (from === to) return;

  const duration = 500;
  const steps = 20;
  const increment = (to - from) / steps;
  const stepDuration = duration / steps;

  let current = from;
  let step = 0;

  const timer = setInterval(() => {
    step++;
    current += increment;

    if (step >= steps) {
      element.textContent = formatNumber(to);
      clearInterval(timer);
    } else {
      element.textContent = formatNumber(Math.round(current));
    }
  }, stepDuration);
}

// Format numbers for display
function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

// Update last activity display
function updateLastActivity() {
  const lastActivity = siteStats.lastActivity || globalStats.lastActivity;

  if (!lastActivity) {
    lastActivityEl.textContent = "No activity yet";
    return;
  }

  try {
    const lastTime = new Date(lastActivity);
    const now = new Date();
    const diffMs = now - lastTime;

    if (diffMs < 60000) {
      // Less than 1 minute
      lastActivityEl.textContent = "Just now";
    } else if (diffMs < 3600000) {
      // Less than 1 hour
      const minutes = Math.floor(diffMs / 60000);
      lastActivityEl.textContent = `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
    } else if (diffMs < 86400000) {
      // Less than 1 day
      const hours = Math.floor(diffMs / 3600000);
      lastActivityEl.textContent = `${hours} hour${hours > 1 ? "s" : ""} ago`;
    } else {
      const days = Math.floor(diffMs / 86400000);
      lastActivityEl.textContent = `${days} day${days > 1 ? "s" : ""} ago`;
    }
  } catch (error) {
    console.error("💥 Error formatting last activity:", error);
    lastActivityEl.textContent = "Unknown";
  }
}

// Send message to background script
async function sendMessageToBackground(message) {
  try {
    console.log("📤 Sending message to background:", message);
    const response = await chrome.runtime.sendMessage(message);
    console.log("📥 Received response from background:", response);
    return response;
  } catch (error) {
    console.error("💥 Error sending message to background:", error);
    throw error;
  }
}

// Request fresh stats from background
async function refreshStats() {
  try {
    console.log("📡 POPUP: Requesting stats from background...");
    const response = await sendMessageToBackground({
      type: "GET_STATS",
    });

    console.log("📡 POPUP: Background response:", response);

    if (response && response.success) {
      if (response.siteStats) {
        console.log(
          "📊 Updating site stats from background:",
          response.siteStats,
        );
        siteStats = { ...siteStats, ...response.siteStats };
      }

      if (response.globalStats) {
        console.log(
          "📊 Updating global stats from background:",
          response.globalStats,
        );
        globalStats = { ...globalStats, ...response.globalStats };
      }

      if (response.hostname) {
        console.log("🌐 Current hostname:", response.hostname);
        currentHostname = response.hostname;
      }

      updateStatsUI();

      // Also update extension enabled state if provided
      if (response.enabled !== undefined) {
        console.log(
          "🔧 Updating extension state from background:",
          response.enabled,
        );
        isExtensionEnabled = response.enabled;
        updateToggleUI();
      }
    } else {
      console.log("⚠️ No valid response received from background");
    }
  } catch (error) {
    console.error("💥 Error refreshing stats:", error);
  }
}

// Update last activity time every minute
setInterval(updateLastActivity, 60000);

// Optional: Refresh stats periodically
setInterval(refreshStats, 30000); // Every 30 seconds
