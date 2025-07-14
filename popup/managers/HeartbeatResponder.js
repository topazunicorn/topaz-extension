import { MESSAGE_TYPES, POPUP_EVENTS } from '../core/constants.js';

export class HeartbeatResponder {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.isActive = false;
  }

  initialize() {
    if (this.isActive) {
      return;
    }
    this.isActive = true;
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === MESSAGE_TYPES.HEARTBEAT_PING) {
        this.handleHeartbeatPing(message, sender, sendResponse);
        return true; // Keep channel open for async response
      }
    });
    
    // Emit popup active event
    this.eventBus.emit(POPUP_EVENTS.POPUP_ACTIVE);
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
    
    // Emit heartbeat received event
    this.eventBus.emit(POPUP_EVENTS.HEARTBEAT_RECEIVED, {
      message,
      sender,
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

      // Send popup opened message to background via event
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SENT, {
        message: {
          type: 'POPUP_OPENED',
          tabId: currentTab?.id,
          url: currentTab?.url,
          timestamp: Date.now()
        }
      });
      
      // Actually send the message
      await chrome.runtime.sendMessage({
        type: 'POPUP_OPENED',
        tabId: currentTab?.id,
        url: currentTab?.url,
        timestamp: Date.now()
      });
      
      // Emit heartbeat sent event
      this.eventBus.emit(POPUP_EVENTS.HEARTBEAT_SENT, {
        type: 'POPUP_OPENED',
        timestamp: Date.now()
      });
    } catch (error) {
      console.warn('Failed to notify background of popup opening:', error);
      
      // Emit error event
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_ERROR, {
        error: 'Failed to notify popup opening',
        details: error
      });
    }
  }

  /**
   * Cleanup heartbeat responder
   */
  destroy() {
    this.isActive = false;
    // Note: Chrome runtime message listeners are automatically cleaned up when popup closes
    
    // Emit popup closing event
    this.eventBus.emit(POPUP_EVENTS.POPUP_CLOSING);
  }
}