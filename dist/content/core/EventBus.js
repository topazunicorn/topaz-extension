"use strict";
// @ts-nocheck - Chrome extension content script using global objects
/**
 * EventBus provides a decoupled communication mechanism between modules
 * using the publish-subscribe pattern
 */
class EventBus {
    constructor() {
        this.events = new Map();
        this.oneTimeEvents = new Map();
    }
    /**
     * Subscribe to an event
     */
    on(event, callback) {
        if (!this.events.has(event)) {
            this.events.set(event, new Set());
        }
        this.events.get(event).add(callback);
        // Return unsubscribe function
        return () => this.off(event, callback);
    }
    /**
     * Subscribe to an event only once
     */
    once(event, callback) {
        const wrappedCallback = (...args) => {
            callback(...args);
            this.off(event, wrappedCallback);
        };
        this.on(event, wrappedCallback);
    }
    /**
     * Unsubscribe from an event
     */
    off(event, callback) {
        if (!this.events.has(event)) {
            return;
        }
        this.events.get(event).delete(callback);
        if (this.events.get(event).size === 0) {
            this.events.delete(event);
        }
    }
    /**
     * Emit an event
     */
    emit(event, ...args) {
        if (!this.events.has(event)) {
            return;
        }
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(...args);
                }
                catch (error) {
                    // Error handling removed
                }
            });
        }
    }
    /**
     * Remove all listeners for an event
     */
    removeAllListeners(event) {
        if (event) {
            this.events.delete(event);
        }
        else {
            this.events.clear();
        }
    }
    /**
     * Get listener count for an event
     */
    listenerCount(event) {
        return this.events.has(event) ? this.events.get(event).size : 0;
    }
    /**
     * Destroy the event bus
     */
    destroy() {
        this.events.clear();
        this.oneTimeEvents.clear();
    }
}
// Make EventBus available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.EventBus = EventBus;
