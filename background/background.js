// Create and initialize the background controller
// BackgroundController is loaded globally via manifest scripts
const controller = new BackgroundController();

// Initialize the extension
controller.initialize().then(() => {
  // All console.log statements removed
}).catch(error => {
  // All console.log statements removed
});
