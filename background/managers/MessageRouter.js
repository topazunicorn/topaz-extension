// Constants and logger are now globally available from previous scripts

class MessageRouter {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.logger = createLogger('MessageRouter');
    this.handlers = new Map();
    
    this.setupMessageListener();
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep the message channel open for async responses
    });
    
    this.logger.info('Message listener setup');
  }
  
  registerHandler(messageType, handler) {
    if (this.handlers.has(messageType)) {
      this.logger.warn(`Handler already registered for ${messageType}, overwriting`);
    }
    
    this.handlers.set(messageType, handler);
    this.logger.debug(`Handler registered for ${messageType}`);
  }

  /**
   * Unregister a message handler
   */
  unregisterHandler(messageType) {
    if (this.handlers.delete(messageType)) {
      this.logger.debug(`Handler unregistered for ${messageType}`);
    }
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(message, sender, sendResponse) {
    const messageType = message.type;
    
    if (!messageType) {
      this.logger.warn('Received message without type', message);
      sendResponse({
        success: false,
        error: 'Message type is required'
      });
      return;
    }

    this.logger.debug(`Received message: ${messageType}`, {
      from: sender.tab?.id || 'extension',
      url: sender.tab?.url
    });

    // Emit message received event
    this.eventBus.emit(EVENTS.MESSAGE_RECEIVED, {
      message,
      sender,
      messageType
    });

    // Find and execute handler
    const handler = this.handlers.get(messageType);
    
    if (!handler) {
      this.logger.warn(`No handler registered for message type: ${messageType}`);
      sendResponse({
        success: false,
        error: `Unknown message type: ${messageType}`
      });
      return;
    }

    try {
      // Execute handler
      const result = await handler(message, sender);
      
      // Send response
      sendResponse({
        success: true,
        ...result
      });
    } catch (error) {
      this.logger.error(`Error handling message ${messageType}`, error);
      sendResponse({
        success: false,
        error: error.message || 'Internal error'
      });
    }
  }

  /**
   * Send a message to a specific tab
   */
  async sendToTab(tabId, message) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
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
  async sendToAllTabs(message) {
    const tabs = await this.getAllTabs();
    const promises = tabs.map(tab => 
      this.sendToTab(tab.id, message).catch(error => {
        this.logger.debug(`Failed to send message to tab ${tab.id}`, error);
        return null;
      })
    );
    
    return Promise.allSettled(promises);
  }

  /**
   * Send a message to the active tab
   */
  async sendToActiveTab(message) {
    const tabs = await this.getActiveTabs();
    if (tabs.length === 0) {
      throw new Error('No active tab found');
    }
    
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
  registerDefaultHandlers(handlers) {
    Object.entries(handlers).forEach(([messageType, handler]) => {
      this.registerHandler(messageType, handler);
    });
    
    this.logger.info(`Registered ${Object.keys(handlers).length} default handlers`);
  }

  /**
   * Get registered handler types
   */
  getRegisteredTypes() {
    return Array.from(this.handlers.keys());
  }
}

// Make MessageRouter globally available for Firefox compatibility
window.MessageRouter = MessageRouter;