function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function initialize() {
  try {
    console.log("[TOPAZ] Content script initializing");
    console.log("[TOPAZ] Document ready state:", document.readyState);
    console.log("[TOPAZ] Current URL:", window.location.href);
    
    const allowedWebsites = [
      'youtube.com',
      'www.youtube.com',
      'm.youtube.com',
      "x.com",
      "twitter.com",
      "linkedin.com",
      "reddit.com"
    ];
    function isAllowedWebsite() {
      const currentHostname = window.location.hostname.toLowerCase();
      const isAllowed = allowedWebsites.some(allowedSite => 
        currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite)
      );
      console.log("[TOPAZ] Website check:", { currentHostname, isAllowed });
      return isAllowed;
    }
    if (!isAllowedWebsite()) {
      console.log("[TOPAZ] Not an allowed website, exiting");
      return;
    }
    console.log("[TOPAZ] Website allowed, continuing...");
    
    try {
      loadCSS();
    } catch {}
    let controller;
    try {
      controller = new ExtensionController();
      console.log("[TOPAZ] Controller created");
    } catch (error) {
      console.error("[TOPAZ] Controller creation failed", error);
      return;
    }
    window.__topazController = controller;
    
    async function handleInitialExtraction() {
      console.log("[TOPAZ] handleInitialExtraction called");
      if (!controller) {
        console.error("[TOPAZ] No controller instance, aborting extraction");
        return;
      }
      try {
        console.log("[TOPAZ] Extraction started");
        await controller.enable();
        console.log("[TOPAZ] Extraction finished");
      } catch (error) {
        console.error("[TOPAZ] Extraction failed", error);
      }
    }
    
    function startExtraction() {
      console.log("[TOPAZ] startExtraction called");
      setTimeout(() => { 
        console.log("[TOPAZ] setTimeout callback executing");
        handleInitialExtraction(); 
      }, 50);
    }
    
    console.log("[TOPAZ] Setting up DOM ready handling...");
    if (document.readyState === "loading") {
      console.log("[TOPAZ] Document loading, adding DOMContentLoaded listener");
      document.addEventListener("DOMContentLoaded", startExtraction, { once: true });
    } else if (document.readyState === "interactive") {
      console.log("[TOPAZ] Document interactive, starting immediately");
      startExtraction();
    } else {
      console.log("[TOPAZ] Document already complete, starting immediately");
      startExtraction();
    }
    console.log("[TOPAZ] DOM ready handler set");
  } catch (error) {
    console.error("[TOPAZ] Fatal error in initialize", error);
  }
}

// Initialize the extension
initialize();
