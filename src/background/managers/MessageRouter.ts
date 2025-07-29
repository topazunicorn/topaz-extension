import { EventBus } from "../core/EventBus.js";
import { MessageHandler } from "../../shared/types/messaging.js";

export class MessageRouter {
  private eventBus: EventBus;
  private handlers: Map<string, MessageHandler>;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.handlers = new Map();
  }
  public registerHandler(messageType: string, handler: MessageHandler): void {}
}
