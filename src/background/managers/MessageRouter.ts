import { EventBus } from "../core/EventBus.js";
import { MessageHandler } from "../../shared/types/messaging.js";

export class MessageRouter {
  private eventBus: EventBus;
  private handlers: Map<string, MessageHandler>;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.handlers = new Map();
    this.setupMessageListener();
  }
  public registerHandler(messageType: string, handler: MessageHandler): void {
    this.handlers.set(messageType, handler);
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep channel open for async response
    });
  }

  private async handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: any) => void
  ): Promise<void> {
    try {
      const handler = this.handlers.get(message.type);
      if (handler) {
        const response = await handler(message, sender);
        sendResponse(response);
      } else {
        sendResponse({ success: false, error: "Unknown message type" });
      }
    } catch (error) {
      sendResponse({ success: false, error: "Message handling failed" });
    }
  }
}
