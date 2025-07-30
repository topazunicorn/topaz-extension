// src/content/core/EventBus.ts

// The signature for a function that handles an event.
type EventCallback<T = any> = (data: T) => void;

// A function that unsubscribes the listener.
type UnsubscribeFunction = () => void;

/**
 * A simple, decoupled communication mechanism for modules WITHIN the content script.
 * This is a separate instance from the EventBus in the background script.
 */
export class EventBus {
  private events: Map<string, Set<EventCallback<any>>>;

  constructor() {
    this.events = new Map();
  }

  public on<T = any>(eventName: string, callback: EventCallback<T>): UnsubscribeFunction {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }
    const callbacks = this.events.get(eventName)!;
    callbacks.add(callback);

    // Return an unsubscribe function
    return () => {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        this.events.delete(eventName);
      }
    };
  }

  public emit<T = any>(eventName: string, data: T): void {
    const callbacks = this.events.get(eventName);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`EventBus: Error in callback for event "${eventName}"`, error);
        }
      });
    }
  }
}