// DOM elements
let enableToggle;
let toggleStatus;
let blockedCountEl;
let totalBlockedEl;
let blockedItemsList;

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
  await getCurrentSiteStats();
  await loadBlockedItems();

  // Request fresh stats from background after a short delay to allow background to initialize
  setTimeout(async () => {
    await refreshStats();
  }, 100);

  // Update UI
  updateToggleUI();
  updateStatsUI();
  updateBlockedItemsUI();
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
      case "BLOCKED_ITEMS_UPDATE":
        // Update blocked items list
        if (message.blockedItems && Array.isArray(message.blockedItems)) {
          addBlockedItems(message.blockedItems);
        }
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

// Load blocked items from storage
async function loadBlockedItems() {
  try {
    if (!currentHostname) return;

    const storageKey = `topaz_blocked_items_${currentHostname}`;
    const result = await chrome.storage.local.get([storageKey]);

    if (result[storageKey]) {
      blockedItems = result[storageKey].slice(-20); // Keep only last 20 items
    }
  } catch (error) {
    // Silent fail
  }
}

// Add new blocked items
function addBlockedItems(newItems) {
  if (!Array.isArray(newItems) || newItems.length === 0) return;

  // Add new items to the beginning of the array
  blockedItems.unshift(...newItems);

  // Keep only the most recent 20 items
  blockedItems = blockedItems.slice(0, 20);

  // Update UI
  updateBlockedItemsUI();

  // Save to storage
  saveBlockedItems();
}

// Save blocked items to storage
async function saveBlockedItems() {
  try {
    if (!currentHostname) return;

    const storageKey = `topaz_blocked_items_${currentHostname}`;
    await chrome.storage.local.set({
      [storageKey]: blockedItems,
    });
  } catch (error) {
    // Silent fail
  }
}

// Update blocked items UI
function updateBlockedItemsUI() {
  if (!blockedItemsList) return;

  if (blockedItems.length === 0) {
    blockedItemsList.innerHTML =
      '<div class="no-items-message">No items blocked yet</div>';
    return;
  }

  const itemsHTML = blockedItems
    .map((item) => {
      const truncatedText =
        item.length > 100 ? item.substring(0, 100) + "..." : item;
      return `
      <div class="blocked-item">
        <div class="blocked-item-text">${escapeHtml(truncatedText)}</div>
      </div>
    `;
    })
    .join("");

  blockedItemsList.innerHTML = itemsHTML;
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
