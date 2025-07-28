import { BACKGROUND_EVENTS as EVENTS } from '../../shared/constants.js';
class MessageRouter {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.handlers = new Map();
        this.setupMessageListener();
    }
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // Keep the message channel open for async responses
        });
    }
    registerHandler(messageType, handler) {
        if (this.handlers.has(messageType)) {
        }
        this.handlers.set(messageType, handler);
    }
    /**
     * Unregister a message handler
     */
    unregisterHandler(messageType) {
        if (this.handlers.delete(messageType)) {
        }
    }
    /**
     * Handle incoming messages
     */
    async handleMessage(message, sender, sendResponse) {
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
            // Send response
            const response = {
                success: true,
                ...result
            };
            if (messageType === 'EXTENSION_TOGGLED') {
                console.log('[extension toggle debug] MessageRouter: Handler completed, sending response:', response);
            }
            sendResponse(response);
        }
        catch (error) {
            if (messageType === 'EXTENSION_TOGGLED') {
                console.log('[extension toggle debug] MessageRouter: ERROR in handler:', error.message);
            }
            const errorResponse = {
                success: false,
                error: error.message || 'Internal error'
            };
            sendResponse(errorResponse);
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
                }
                else {
                    resolve(response);
                }
            });
        });
    }
    /**
     * Send a message to all tabs
     */
    async sendToAllTabs(message) {
        // @ts-ignore
        const tabs = await this.getAllTabs();
        // @ts-ignore
        const promises = tabs.map(tab => this.sendToTab(tab.id, message).catch(error => {
            return null;
        }));
        return Promise.allSettled(promises);
    }
    /**
     * Send a message to the active tab
     */
    async sendToActiveTab(message) {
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
    registerDefaultHandlers(handlers) {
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
