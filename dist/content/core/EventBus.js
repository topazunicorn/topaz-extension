"use strict";
window.TopazContent = window.TopazContent || {};
window.TopazContent.EventBus = class EventBus {
    constructor() {
        this.events = new Map();
    }
    on(event, callback) {
        if (!this.events.has(event)) {
            this.events.set(event, new Set());
        }
        this.events.get(event).add(callback);
        return () => this.off(event, callback);
    }
    off(event, callback) {
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.delete(callback);
            if (callbacks.size === 0)
                this.events.delete(event);
        }
    }
    emit(event, ...args) {
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.forEach(cb => {
                try {
                    cb(...args);
                }
                catch (e) {
                    console.error(`Error in event handler for ${event}:`, e);
                }
            });
        }
    }
    destroy() {
        this.events.clear();
    }
};
