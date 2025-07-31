import { ExtensionController } from './core/ExtensionController';

function loadCSS(): void {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function isPageReady(): boolean {
  return document.visibilityState === 'visible' && 
         !document.hidden && 
         window.location.href !== 'chrome://newtab/' &&
         window.location.href !== 'about:blank';
}

function initialize(): void {
  const allowedWebsites = [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'x.com',
    'twitter.com',
    'linkedin.com',
    'reddit.com'
  ];

  function isAllowedWebsite(): boolean {
    const currentHostname = window.location.hostname.toLowerCase();
    const isAllowed = allowedWebsites.some(allowedSite => 
      currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite)
    );
    return isAllowed;
  }
  
  if (!isAllowedWebsite()) {
    return;
  }

  loadCSS();

  const controller = new ExtensionController();

  // Expose controller for debugging (optional)
  (window as any).__topazController = controller;

  async function handleInitialExtraction(): Promise<void> {
    if (isPageReady()) {
      await controller.enable();
      return;
    }
    
    document.addEventListener('visibilitychange', function onVisibilityChange() {
      if (isPageReady()) {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        controller.enable();
      }
    });
  }

  // Start when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      handleInitialExtraction();
    });
  } else {
    handleInitialExtraction();
  }
}

// Initialize the extension
initialize();