
import BackgroundController from './core/BackgroundController.js';

// Create and initialize the background controller
const controller = new BackgroundController();

// Initialize the extension
controller.initialize().then(() => {
  console.log('[Background] Extension initialized successfully');
}).catch(error => {
  console.error('[Background] Failed to initialize extension:', error);
});

