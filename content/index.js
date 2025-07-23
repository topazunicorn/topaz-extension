function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function initialize() {
  try {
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
      return allowedWebsites.some(allowedSite => 
        currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite)
      );
    }
    if (!isAllowedWebsite()) {
      return;
    }
    
    try {
      loadCSS();
    } catch {}
    let controller;
    try {
      controller = new ExtensionController();
    } catch (error) {
      return;
    }
    window.__topazController = controller;
    
    async function handleInitialExtraction() {
      if (!controller) {
        return;
      }
      try {
        await controller.enable();
      } catch (error) {
        // Silent fail
      }
    }
    
    function startExtraction() {
      setTimeout(() => { 
        handleInitialExtraction(); 
      }, 50);
    }
    
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startExtraction, { once: true });
    } else if (document.readyState === "interactive") {
      startExtraction();
    } else {
      startExtraction();
    }
  } catch (error) {
    // Silent fail
  }
}

// Initialize the extension
initialize();
