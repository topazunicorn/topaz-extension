let extensionEnabled = true;

const API = {
  baseUrl: "http://localhost:8000", // Change this to your API base URL
  async fetchDistractingChunks(gridStructure, currentUrl) {
    const url = `${this.baseUrl}/fetch_chunks`;

    // DEBUG: Log request data
    console.log("🔤 API REQUEST - fetchDistractingChunks:", {
      url: url,
      currentUrl: currentUrl,
      totalGrids: gridStructure.totalGrids,
      totalChildren:
        gridStructure.grids?.reduce(
          (sum, grid) => sum + grid.totalChildren,
          0,
        ) || 0,
      gridStructure: gridStructure, // Log full grid structure for debugging
    });

    try {
      const requestBody = {
        gridStructure: gridStructure,
        currentUrl: currentUrl,
      };
      console.log("📤 Request body:", JSON.stringify(requestBody, null, 2));

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();

      return { success: true, data };
    } catch (error) {
      console.error("💥 Chunk fetching failed:", error);
      console.error("💥 Error details:", {
        message: error.message,
        stack: error.stack,
      });
      return { success: false, error: error.message };
    }
  },
};
// Site configuration
let siteConfigs = [];

// Load site configurations from config.json
async function loadSiteConfigs() {
  try {
    const response = await fetch(chrome.runtime.getURL("config.json"));
    siteConfigs = await response.json();
    console.log("📋 Site configurations loaded:", siteConfigs);
  } catch (error) {
    console.error("💥 Error loading site configurations:", error);
  }
}

// Find appropriate config for a given URL
function getConfigForUrl(url) {
  if (!url) return null;

  try {
    const cleanUrl = url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "");

    // Find config where the URL matches the regex pattern
    const config = siteConfigs.find((config) => {
      try {
        const regex = new RegExp(config.url);
        return regex.test(cleanUrl);
      } catch (regexError) {
        console.error(
          "💥 Invalid regex pattern in config:",
          config.url,
          regexError,
        );
        return false;
      }
    });

    console.log(`📋 Config for ${cleanUrl}:`, config);
    return config;
  } catch (error) {
    console.error("💥 Error finding config for URL:", url, error);
    return null;
  }
}

// Initialize configurations when background script starts
loadSiteConfigs();

// Track tab URLs to detect navigation
const tabUrls = new Map();

// Allowed websites for content filtering
const ALLOWED_WEBSITES = [
  "youtube.com",
  "twitter.com",
  "x.com", // Twitter's new domain
  "reddit.com",
  "linkedin.com",
  "tiktok.com",
  "instagram.com",
  "threads.net",
  "facebook.com",
];

// Check if URL is from an allowed website
function isAllowedWebsite(url) {
  if (!url) return false;

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    // Remove 'www.' prefix if present
    const cleanHostname = hostname.replace(/^www\./, "");

    return ALLOWED_WEBSITES.some((allowedSite) => {
      // Check if hostname matches exactly or is a subdomain
      return (
        cleanHostname === allowedSite ||
        cleanHostname.endsWith("." + allowedSite)
      );
    });
  } catch (error) {
    console.error("💥 Error parsing URL:", url, error);
    return false;
  }
}

// Function to trigger initial extraction with retry logic
function triggerInitialExtractionWithRetry(
  tabId,
  maxRetries = 9999,
  delay = 100,
) {
  let attempts = 0;

  function attemptExtraction() {
    attempts++;
    console.log(
      `🔄 Attempt ${attempts}/${maxRetries} to trigger initial extraction on tab ${tabId}`,
    );
    // First check if the tab still exists and is in a good state
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError) {
        console.log(`❌ Tab ${tabId} no longer exists or accessible`);
        return;
      }
      // Check if tab is fully loaded
      if (tab.status !== "complete") {
        console.log(`⏳ Tab ${tabId} status: ${tab.status}, waiting...`);
        if (attempts < maxRetries) {
          setTimeout(attemptExtraction, delay);
        } else {
          console.log(`⚠️ Max retries reached for tab ${tabId}, giving up`);
        }
        return;
      }

      // Check if website is allowed
      if (!isAllowedWebsite(tab.url)) {
        console.log(`🚫 Tab ${tabId} is not on an allowed website: ${tab.url}`);
        return;
      }

      // Tab is complete and on allowed website, send initialization message with config
      const config = getConfigForUrl(tab.url);

      // Send initialization message with bundled config
      chrome.tabs.sendMessage(
        tabId,
        {
          type: "Initialize",
          config: config,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            console.log(
              `💭 Content script not ready on tab ${tabId}, attempt ${attempts}/${maxRetries}`,
            );

            // If content script isn't ready yet, retry
            if (attempts < maxRetries) {
              setTimeout(attemptExtraction, delay);
            } else {
              console.log(
                `⚠️ Max retries reached for tab ${tabId}, content script never became ready`,
              );
            }
          } else {
            console.log(
              `✅ Initialization completed successfully on tab ${tabId} after ${attempts} attempts`,
            );
          }
        },
      );
    });
  }
  attemptExtraction();
}

// Function to reset state on tab
function resetTabState(tabId) {
  chrome.tabs.sendMessage(
    tabId,
    {
      type: "RESET_STATE",
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.log(
          `💭 Could not reset state on tab ${tabId} (tab may be closing)`,
        );
      } else {
        console.log(`✅ State reset successfully on tab ${tabId}`);
      }
    },
  );
}

// Listen for new tabs being created
chrome.tabs.onCreated.addListener((tab) => {
  console.log("🆕 New tab created:", tab.id);
  if (
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    if (isAllowedWebsite(tab.url)) {
      tabUrls.set(tab.id, tab.url);
      triggerInitialExtractionWithRetry(tab.id);
    } else {
      console.log(
        `🚫 New tab ${tab.id} is not on an allowed website: ${tab.url}`,
      );
    }
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    changeInfo.status === "complete" &&
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    console.log("🔄 Tab updated and loaded:", tabId, tab.url);

    if (!isAllowedWebsite(tab.url)) {
      console.log(
        `🚫 Tab ${tabId} updated but not on an allowed website: ${tab.url}`,
      );
      // Clean up tracking for non-allowed sites
      tabUrls.delete(tabId);
      return;
    }

    // Check if URL changed (navigation) or first time seeing this tab
    const previousUrl = tabUrls.get(tabId);
    if (!previousUrl) {
      // First time seeing this tab with an allowed URL
      console.log(
        "🆕 First time seeing tab with allowed URL, triggering initial extraction",
      );
      tabUrls.set(tabId, tab.url);
      triggerInitialExtractionWithRetry(tabId);
    } else if (previousUrl !== tab.url) {
      // URL changed to a different allowed site
      console.log(
        "🌐 URL changed from",
        previousUrl,
        "to",
        tab.url,
        "- resetting state and triggering initial extraction",
      );
      resetTabState(tabId);
      tabUrls.set(tabId, tab.url);
      setTimeout(() => {
        triggerInitialExtractionWithRetry(tabId);
      }, 1000);
    } else {
      // Same URL, just reloaded - still trigger extraction for fresh content
      console.log("🔄 Same URL reloaded, triggering initial extraction");
      resetTabState(tabId);
      setTimeout(() => {
        triggerInitialExtractionWithRetry(tabId);
      }, 1000);
    }
  }
});

// Function to process grid structure and handle content hiding
async function analyzeGridStructure(gridStructure, url, tabId) {
  // Check if extension is enabled
  if (!extensionEnabled) {
    console.log("🚫 Extension disabled, skipping analysis");
    return;
  }

  console.log("🔍 ANALYZE GRID STRUCTURE - Starting analysis:", {
    tabId: tabId,
    url: url,
    totalGrids: gridStructure.totalGrids,
    totalChildren: gridStructure.grids.reduce(
      (sum, grid) => sum + grid.totalChildren,
      0,
    ),
  });

  const result = await API.fetchDistractingChunks(gridStructure, url);

  console.log("📊 ANALYZE GRID STRUCTURE - API Result:", {
    success: result.success,
    hasData: !!result.data,
    gridInstructions: result.data || [],
    error: result.error,
  });

  if (result.success && result.data && Array.isArray(result.data)) {
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "HIDE_GRID_CHILDREN",
        gridInstructions: result.data,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.log(
            "💭 Could not send grid hide instructions to tab:",
            tabId,
          );
        } else {
          console.log("✅ Grid hide instructions sent successfully:", response);
        }
      },
    );
  } else if (result.success) {
    console.log("ℹ️ No distracting content to hide from this page");
  } else {
    console.error("❌ API processing failed:", result.error);
  }
}

// Event listener for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("📨 Message received:", message);
  console.log(
    "👤 From sender:",
    sender.tab ? `Tab ${sender.tab.id} (${sender.tab.url})` : "Extension",
  );

  switch (message.type) {
    case "ANALYZE_GRID_STRUCTURE":
      console.log(
        "🔍 Grid structure received for analysis from tab:",
        sender.tab?.id,
      );
      console.log("📊 Grid structure received:", {
        totalGrids: message.gridStructure?.totalGrids || 0,
        totalChildren:
          message.gridStructure?.grids?.reduce(
            (sum, grid) => sum + grid.totalChildren,
            0,
          ) || 0,
      });
      console.log("🌐 Current URL:", sender.tab?.url);

      // Call the analysis function with grid structure
      analyzeGridStructure(
        message.gridStructure,
        sender.tab?.url,
        sender.tab?.id,
      );

      sendResponse({
        success: true,
        message: "Grid structure sent for AI analysis",
        totalGrids: message.gridStructure?.totalGrids || 0,
      });
      break;

    case "EXTENSION_TOGGLED":
      console.log("🔄 Extension toggled:", message.enabled);
      extensionEnabled = message.enabled;
      // Save to storage
      chrome.storage.local.set({ extensionEnabled: extensionEnabled });
      sendResponse({
        success: true,
        message: `Extension ${extensionEnabled ? "enabled" : "disabled"}`,
        enabled: extensionEnabled,
      });
      break;

    default:
      sendResponse({ error: "Unknown message type" });
  }

  return true;
});
