import { MESSAGE_TYPES } from '../utils/constants.js';

export class HeartbeatResponder {
  constructor(messageManager) {
    this.messageManager = messageManager;
    this.isActive = false;
  }

  /**
   * Initialize heartbeat responder
   */
  initialize() {
    if (this.isActive) {
      return;
    }

    this.isActive = true;

    // Listen for heartbeat messages from background
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === MESSAGE_TYPES.HEARTBEAT_PING) {
        this.handleHeartbeatPing(message, sender, sendResponse);
        return true; // Keep channel open for async response
      }
    });

    // Notify background that popup is opening
    this.notifyPopupOpened();
  }

  /**
   * Handle heartbeat ping from background
   */
  handleHeartbeatPing(message, sender, sendResponse) {
    // Respond immediately to prove popup is alive
    sendResponse({
      type: MESSAGE_TYPES.HEARTBEAT_PONG,
      timestamp: Date.now()
    });
  }

  /**
   * Notify background that popup has opened
   */
  async notifyPopupOpened() {
    try {
      // Get current tab to provide context
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentTab = tabs[0];

      // Send popup opened message to background
      await this.messageManager.sendMessageToBackground({
        type: 'POPUP_OPENED',
        tabId: currentTab?.id,
        url: currentTab?.url,
        timestamp: Date.now()
      });
    } catch (error) {
      console.warn('Failed to notify background of popup opening:', error);
    }
  }

  /**
   * Cleanup heartbeat responder
   */
  cleanup() {
    this.isActive = false;
    // Note: Chrome runtime message listeners are automatically cleaned up when popup closes
  }
}