class EventBus {
    constructor() {
        this.events = new Map();
        this.debug = false;
    }
    /**
     * Subscribe to an event
     */
    on(eventName, callback) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, new Set());
        }
        this.events.get(eventName).add(callback);
        if (this.debug) {
        }
        // Return unsubscribe function
        return () => {
            const callbacks = this.events.get(eventName);
            if (callbacks) {
                callbacks.delete(callback);
                if (callbacks.size === 0) {
                    this.events.delete(eventName);
                }
            }
        };
    }
    /**
     * Emit an event
     */
    emit(eventName, data) {
        if (this.debug) {
        }
        const callbacks = this.events.get(eventName);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(data);
                }
                catch (error) {
                }
            });
        }
    }
    /**
     * Subscribe to an event only once
     */
    once(eventName, callback) {
        const unsubscribe = this.on(eventName, (data) => {
            unsubscribe();
            callback(data);
        });
    }
    /**
     * Remove all listeners for an event
     */
    off(eventName) {
        this.events.delete(eventName);
    }
    /**
     * Remove all listeners
     */
    clear() {
        this.events.clear();
    }
    /**
     * Get all registered events
     */
    getEvents() {
        return Array.from(this.events.keys());
    }
    /**
     * Enable/disable debug logging
     */
    setDebug(enabled) {
        this.debug = enabled;
    }
}
// Export as ES module
export default EventBus;
