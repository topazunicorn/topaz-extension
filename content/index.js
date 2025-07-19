function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function initialize() {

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
    console.timeEnd("🧠 TOPAZ INITIAL: Total Load Time");
    return;
  }

  loadCSS();

  const controller = new ExtensionController();

  window.__topazController = controller;

  async function handleInitialExtraction() {
    await controller.enable();
  }

  // Start when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      console.log("[blur timing debug] DOM content loaded event fired");
      console.time("[blur timing debug] DOM content loaded to blur completion");
      handleInitialExtraction();
    });
  } else {
    console.log("[blur timing debug] DOM content already ready, starting extraction");
    console.time("[blur timing debug] DOM content loaded to blur completion");
    handleInitialExtraction();
  }
}

// Initialize the extension
initialize();
