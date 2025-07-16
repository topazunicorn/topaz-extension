import { MESSAGE_TYPES, POPUP_EVENTS } from '../../shared/constants.js';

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
   * Start the heartbeat responder and notify background of popup opening
   */
  async start() {
    this.initialize();
    await this.notifyPopupOpened();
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
      console.log('📡 [HEARTBEAT] Notifying background of popup opening');
      
      // Get current tab info
      const currentTab = await this.getCurrentTab();
      
      // Send heartbeat via centralized message system
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
        type: MESSAGE_TYPES.HEARTBEAT_PING,
        data: {
          type: 'POPUP_OPENED',
          tabId: currentTab?.id,
          url: currentTab?.url,
          timestamp: Date.now()
        }
      });

      this.eventBus.emit(POPUP_EVENTS.HEARTBEAT_SENT, {
        type: 'POPUP_OPENED',
        timestamp: Date.now()
      });
    } catch (error) {
      console.warn('Failed to notify background of popup opening:', error);
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_ERROR, {
        error,
        context: 'notifyPopupOpened'
      });
    }
  }

  /**
   * Get current active tab
   * @returns {Promise<Object>} Current tab info
   */
  async getCurrentTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      return tabs[0];
    } catch (error) {
      console.warn('Failed to get current tab:', error);
      return null;
    }
  }
  destroy() {
    this.isActive = false;
    this.eventBus.emit(POPUP_EVENTS.POPUP_CLOSING);
  }
}