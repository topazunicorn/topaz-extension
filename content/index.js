function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function initialize() {
  console.time("🧠 TOPAZ INITIAL: Total Load Time");
  console.log(
    "🧠 TOPAZ INITIAL: Script started, readyState:",
    document.readyState,
  );

  // Array of allowed websites
  const allowedWebsites = [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com'
  ];

  // Check if current URL matches any allowed website
  function isAllowedWebsite() {
    const currentHostname = window.location.hostname.toLowerCase();
    return allowedWebsites.some(allowedSite => 
      currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite)
    );
  }

  // If not on an allowed website, exit early
  if (!isAllowedWebsite()) {
    console.log(
      "🧠 TOPAZ INITIAL: Not on allowed website, extension disabled",
      { 
        currentUrl: window.location.href,
        allowedWebsites: allowedWebsites 
      }
    );
    console.timeEnd("🧠 TOPAZ INITIAL: Total Load Time");
    return;
  }

  console.log(
    "🧠 TOPAZ INITIAL: On allowed website, proceeding with initialization",
    { currentUrl: window.location.href }
  );

  loadCSS();

  const controller = new ExtensionController();

  window.__topazController = controller;

  async function handleInitialExtraction() {
    if (document.readyState !== "complete") {
      console.log("🧠 TOPAZ INITIAL: Waiting for page complete load...");
      window.addEventListener(
        "load",
        () => {
          console.log("🧠 TOPAZ INITIAL: Page fully loaded");
          handleInitialExtraction();
        },
        { once: true },
      );
      return;
    }

    console.time("🧠 TOPAZ INITIAL: Controller Enable Time");
    console.log("🧠 TOPAZ INITIAL: Starting controller.enable()");

    // Enable the extension
    await controller.enable();

    console.timeEnd("🧠 TOPAZ INITIAL: Controller Enable Time");
    console.timeEnd("🧠 TOPAZ INITIAL: Total Load Time");
  }

  // Start when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      console.log("🧠 TOPAZ INITIAL: DOM ready, starting extraction");
      handleInitialExtraction();
    });
  } else {
    console.log("🧠 TOPAZ INITIAL: DOM already ready, starting extraction");
    handleInitialExtraction();
  }
}

// Initialize the extension
initialize();
