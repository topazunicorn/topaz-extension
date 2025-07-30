// src/content/index.ts

import { ExtensionController } from "./core/ExtensionController";

const controller = new ExtensionController();

// Use the DOMContentLoaded event to kick off the full initialization,
// which now includes loading the configuration.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => controller.initialize());
} else {
  controller.initialize();
}