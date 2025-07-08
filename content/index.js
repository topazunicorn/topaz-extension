function loadCSS() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = chrome.runtime.getURL('content/content.css');
  document.head.appendChild(link);
}

function initialize() {
  loadCSS();
  
  const controller = new ExtensionController();
  
  window.__topazController = controller;
  
  async function handleInitialExtraction() {
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => handleInitialExtraction(), { once: true });
      return;
    }
    
    // Enable the extension
    await controller.enable();
  }
  
  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      handleInitialExtraction();
    });
  } else {
    handleInitialExtraction();
  }
}

// Initialize the extension
initialize(); 