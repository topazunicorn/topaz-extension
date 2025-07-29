export class MessageRouter {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.handlers = new Map();
    }
    registerHandler(messageType, handler) { }
}
