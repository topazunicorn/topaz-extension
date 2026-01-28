import BackgroundController from './core/BackgroundController.js';

// Create and initialize the background controller
const controller = new BackgroundController();

// Initialize the extension
controller
  .initialize()
  .then(() => {
    // All console.log statements removed
  })
  .catch((_error) => {
    // All console.log statements removed
  });
