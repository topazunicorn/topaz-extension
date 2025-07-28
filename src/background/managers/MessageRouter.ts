import { MESSAGE_TYPES, BACKGROUND_EVENTS as EVENTS } from '../../shared/constants.js';
import type { MessageResponse, MessageHandler } from '../../shared/types/messaging.js';
import EventBus from '../core/EventBus.js';

class MessageRouter {
  private eventBus: EventBus;
  private handlers: Map<string, MessageHandler>;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.handlers = new Map();
    
    this.setupMessageListener();
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep the message channel open for async responses
    });
  }
  
  registerHandler(messageType: string, handler: MessageHandler): void {
    if (this.handlers.has(messageType)) {
    }
    
    this.handlers.set(messageType, handler);
  }

  /**
   * Unregister a message handler
   */
  unregisterHandler(messageType: string): void {
    if (this.handlers.delete(messageType)) {
    }
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response: any) => void): Promise<void> {
    const messageType = message.type;
    
    // Only log extension toggle messages to reduce noise
    if (messageType === 'EXTENSION_TOGGLED') {
      console.log('[extension toggle debug] MessageRouter: Received EXTENSION_TOGGLED message:', message);
    }
    
    if (!messageType) {
      if (messageType === 'EXTENSION_TOGGLED') {
        console.log('[extension toggle debug] MessageRouter: ERROR - No message type provided');
      }
      sendResponse({
        success: false,
        error: 'Message type is required'
      });
      return;
    }

    // Emit message received event
    this.eventBus.emit(EVENTS.MESSAGE_RECEIVED, {
      message,
      sender,
      messageType
    });

    // Find and execute handler
    const handler = this.handlers.get(messageType);
    
    if (!handler) {
      if (messageType === 'EXTENSION_TOGGLED') {
        console.log('[extension toggle debug] MessageRouter: ERROR - No handler for EXTENSION_TOGGLED');
      }
      sendResponse({
        success: false,
        error: `Unknown message type: ${messageType}`
      });
      return;
    }

    try {
      if (messageType === 'EXTENSION_TOGGLED') {
        console.log('[extension toggle debug] MessageRouter: Calling EXTENSION_TOGGLED handler');
      }
      
      // Execute handler
      const result = await handler(message, sender);
      
      // Send response - use result as-is (handlers should set success)
      const response = result;
      
      if (messageType === 'EXTENSION_TOGGLED') {
        console.log('[extension toggle debug] MessageRouter: Handler completed, sending response:', response);
      }
      
      sendResponse(response);
    } catch (error) {
      if (messageType === 'EXTENSION_TOGGLED') {
        console.log('[extension toggle debug] MessageRouter: ERROR in handler:', (error as any)?.message);
      }
      
      const errorResponse = {
        success: false,
        error: (error as any)?.message || 'Internal error'
      };
      
      sendResponse(errorResponse);
    }
  }

  /**
   * Send a message to a specific tab
   */
  async sendToTab(tabId: number, message: any) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response: any) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Send a message to all tabs
   */
  async sendToAllTabs(message: any) {
    // @ts-ignore
    const tabs = await this.getAllTabs();
    // @ts-ignore
    const promises = tabs.map(tab => 
      this.sendToTab(tab.id, message).catch(error => {
        return null;
      })
    );
    
    return Promise.allSettled(promises);
  }

  /**
   * Send a message to the active tab
   */
  async sendToActiveTab(message: any) {
    // @ts-ignore
    const tabs = await this.getActiveTabs();
    // @ts-ignore
    if (tabs.length === 0) {
      throw new Error('No active tab found');
    }
    
    // @ts-ignore
    return this.sendToTab(tabs[0].id, message);
  }

  /**
   * Get all tabs
   */
  async getAllTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Get active tabs
   */
  async getActiveTabs() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Register all default handlers
   */
  registerDefaultHandlers(handlers: Record<string, MessageHandler>) {
    Object.entries(handlers).forEach(([messageType, handler]) => {
      this.registerHandler(messageType, handler);
    });
  }

  /**
   * Get registered handler types
   */
  getRegisteredTypes() {
    return Array.from(this.handlers.keys());
  }
}

export default MessageRouter; 