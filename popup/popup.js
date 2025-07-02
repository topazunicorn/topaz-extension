// DOM elements
let enableToggle;
let toggleStatus;
let blockedCountEl;
let totalBlockedEl;
let lastActivityEl;

// State
let isExtensionEnabled = true;
let siteStats = {
  siteName: "",
  blockedToday: 0,
  blockedThisWeek: 0,
  lastActivity: null,
};
let globalStats = {
  totalBlocked: 0,
  sitesFiltered: 0,
  weeklyBlocked: 0,
};
let currentHostname = "";

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", async () => {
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
  await loadExtensionState();
  await loadStats();

  // Request fresh stats from background after a short delay to allow background to initialize
  setTimeout(async () => {
    await refreshStats();
  }, 100);

  // Update UI
  updateToggleUI();
  updateStatsUI();
});

// Set up event listeners
function setupEventListeners() {
  // Toggle button click handler
  enableToggle.addEventListener("click", handleToggleClick);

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
    }
  });
}

// Handle toggle button clicks
async function handleToggleClick(event) {
  const isEnabled = !isExtensionEnabled;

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
  } catch (error) {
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
  } catch (error) {
    isExtensionEnabled = true; // Default to enabled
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

  // Update last activity
  updateLastActivity();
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

// Update last activity display
function updateLastActivity() {
  if (!lastActivityEl) return;

  const lastActivity = siteStats.lastActivity || globalStats.lastActivity;

  if (lastActivity) {
    try {
    const now = new Date();
      const activityTime = new Date(lastActivity);
      const diffInMinutes = Math.floor((now - activityTime) / (1000 * 60));

      let timeString;
      if (diffInMinutes < 1) {
        timeString = "Just now";
      } else if (diffInMinutes < 60) {
        timeString = `${diffInMinutes}m ago`;
      } else {
        const hours = Math.floor(diffInMinutes / 60);
        if (hours < 24) {
          timeString = `${hours}h ago`;
    } else {
          const days = Math.floor(hours / 24);
          timeString = `${days}d ago`;
        }
    }

      lastActivityEl.textContent = timeString;
  } catch (error) {
    lastActivityEl.textContent = "Unknown";
    }
  } else {
    lastActivityEl.textContent = "No activity";
  }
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
    const response = await sendMessageToBackground({
      type: "GET_STATS",
    });

    if (response && response.siteStats) {
      siteStats = response.siteStats;
      }

    if (response && response.globalStats) {
      globalStats = response.globalStats;
      }

    if (response && response.hostname) {
        currentHostname = response.hostname;
      }

      updateStatsUI();
  } catch (error) {
    // Silent fail
  }
}
