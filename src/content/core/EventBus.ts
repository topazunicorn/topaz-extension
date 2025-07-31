import { EVENTS } from '../../shared/constants';

type EventCallback<T = any> = (data: T) => void;
type UnsubscribeFunction = () => void;

/**
 * EventBus provides a decoupled communication mechanism between modules
 * using the publish-subscribe pattern
 */
export class EventBus {
  private events: Map<string, Set<EventCallback>>;
  private oneTimeEvents: Map<string, Set<EventCallback>>;

  constructor() {
    this.events = new Map();
    this.oneTimeEvents = new Map();
  }

  /**
   * Subscribe to an event
   * @param event - Event name
   * @param callback - Callback function
   * @returns Unsubscribe function
   */
  on<T = any>(event: string, callback: EventCallback<T>): UnsubscribeFunction {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event)!.add(callback);
    
    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Subscribe to an event only once
   * @param event - Event name
   * @param callback - Callback function
   */
  once<T = any>(event: string, callback: EventCallback<T>): void {
    const wrappedCallback: EventCallback<T> = (data: T) => {
      callback(data);
      this.off(event, wrappedCallback);
    };
    
    this.on(event, wrappedCallback);
  }

  /**
   * Unsubscribe from an event
   * @param event - Event name
   * @param callback - Callback function
   */
  off(event: string, callback: EventCallback): void {
    if (!this.events.has(event)) {
      return;
    }
    
    this.events.get(event)!.delete(callback);
    
    if (this.events.get(event)!.size === 0) {
      this.events.delete(event);
    }
  }

  /**
   * Emit an event
   * @param event - Event name
   * @param data - Data to pass to callbacks
   */
  emit<T = any>(event: string, data?: T): void {
    if (!this.events.has(event)) {
      return;
    }
    
    const callbacks = this.events.get(event)!;
    callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        // Silently handle errors to prevent one listener from breaking others
      }
    });
  }

  /**
   * Remove all listeners for an event
   * @param event - Event name (optional)
   */
  removeAllListeners(event?: string): void {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }

  /**
   * Get listener count for an event
   * @param event - Event name
   * @returns Number of listeners
   */
  listenerCount(event: string): number {
    return this.events.has(event) ? this.events.get(event)!.size : 0;
  }

  /**
   * Destroy the event bus
   */
  destroy(): void {
    this.events.clear();
    this.oneTimeEvents.clear();
  }
}

export { EVENTS };