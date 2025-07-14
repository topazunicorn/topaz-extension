import PopupController from './core/PopupController.js';

// Create global popup controller instance
let popupController = null;
// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", async () => {
  try {
    // Create and initialize the popup controller
    popupController = new PopupController();
    await popupController.initialize();
    
    console.log('Popup initialized successfully with event-driven architecture');
  } catch (error) {
    console.error('Failed to initialize popup:', error);
  }
});
// Cleanup when popup is unloaded
window.addEventListener('unload', () => {
  if (popupController) {
    popupController.destroy();
  }
});
