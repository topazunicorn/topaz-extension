import type { EventCallback, UnsubscribeFunction } from '../../shared/types/events.js';

class EventBus {
  private events: Map<string, Set<EventCallback>>;
  private debug: boolean;

  constructor() {
    this.events = new Map();
    this.debug = false;
  }

  /**
   * Subscribe to an event
   */
  on<T = any>(eventName: string, callback: EventCallback<T>): UnsubscribeFunction {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }
    
    this.events.get(eventName)!.add(callback);
    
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
  emit<T = any>(eventName: string, data?: T): void {
    if (this.debug) {
    }
    
    const callbacks = this.events.get(eventName);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
        }
      });
    }
  }

  /**
   * Subscribe to an event only once
   */
  once<T = any>(eventName: string, callback: EventCallback<T>): void {
    const unsubscribe = this.on(eventName, (data) => {
      unsubscribe();
      callback(data);
    });
  }

  /**
   * Remove all listeners for an event
   */
  off(eventName: string): void {
    this.events.delete(eventName);
  }

  /**
   * Remove all listeners
   */
  clear(): void {
    this.events.clear();
  }

  /**
   * Get all registered events
   */
  getEvents(): string[] {
    return Array.from(this.events.keys());
  }

  /**
   * Enable/disable debug logging
   */
  setDebug(enabled: boolean): void {
    this.debug = enabled;
  }
}

// Export as ES module
export default EventBus; 