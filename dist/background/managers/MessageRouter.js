export class MessageRouter {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.handlers = new Map();
        this.setupMessageListener();
    }
    registerHandler(messageType, handler) {
        this.handlers.set(messageType, handler);
    }
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // Keep channel open for async response
        });
    }
    async handleMessage(message, sender, sendResponse) {
        try {
            const handler = this.handlers.get(message.type);
            if (handler) {
                const response = await handler(message, sender);
                sendResponse(response);
            }
            else {
                sendResponse({ success: false, error: "Unknown message type" });
            }
        }
        catch (error) {
            sendResponse({ success: false, error: "Message handling failed" });
        }
    }
}
