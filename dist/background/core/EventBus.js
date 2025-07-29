export class EventBus {
    constructor() {
        this.events = new Map();
    }
    on(eventName, callback) {
        return () => { };
    }
    emit(eventName, data) { }
}
