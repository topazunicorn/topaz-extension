import { UIController } from './ui/UIController.js';
import { CentralizedState } from './states/CentralizedState.js';
import EventBus from './core/EventBus.js';

// Create global instances
let uiController = null;
let centralizedState = null;
let eventBus = null;

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", async () => {
  try {
    console.log('🚀 Initializing Topaz popup...');
    console.log('[main debugging] DOM loaded, checking for mainPage element:', document.getElementById('mainPage'));
    
    console.log('🔍 [POPUP] Creating EventBus...');
    eventBus = new EventBus();
    
    console.log('🔍 [POPUP] Creating CentralizedState...');
    centralizedState = new CentralizedState(eventBus);
    
    console.log('🔍 [POPUP] Creating UIController...');
    uiController = new UIController(eventBus, centralizedState);
    
    console.log('🔍 [POPUP] Initializing UIController...');
    await uiController.initialize();
    
    console.log('✅ Popup initialized successfully');
    
  } catch (error) {
    console.error('❌ Failed to initialize popup:', error);
  }
});

// Cleanup when popup is unloaded
window.addEventListener('unload', () => {
  if (uiController) {
    uiController.destroy();
  }
});
