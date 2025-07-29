/**
 * Handles all message passing between the content script and the background script.
 */
import { MESSAGE_TYPES } from '../../shared/constants.js';
class MessageHandler {
    constructor(controller) {
        this.controller = controller;
        this.setupMessageListener();
    }
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case MESSAGE_TYPES.ENABLE:
                    this.controller.enable();
                    sendResponse({ success: true });
                    break;
                case MESSAGE_TYPES.DISABLE:
                    this.controller.disable();
                    sendResponse({ success: true });
                    break;
                case MESSAGE_TYPES.HIDE_GRID_CHILDREN:
                    this.controller.hideGridChildren(message.gridInstructions);
                    sendResponse({ success: true });
                    break;
                case MESSAGE_TYPES.ERROR:
                    this.controller.showError(message.errorMessage);
                    sendResponse({ success: true });
                    break;
            }
            return true; // Keep message port open for async responses if needed.
        });
    }
    sendMessageToBackground(message) {
        return chrome.runtime.sendMessage(message);
    }
}
export default MessageHandler;
