import BackgroundController from './core/BackgroundController.js';

// Create and initialize the background controller
const controller = new BackgroundController();

// Initialize the extension
controller.initialize().then(() => {
  // All console.log statements removed
}).catch((error: Error) => {
  // All console.log statements removed
});
