type EventCallback<T = any> = (data: T) => void;
type UnsubscribeFunction = () => void;

export class EventBus {
  private events: Map<string, Set<EventCallback>>;

  constructor() {
    this.events = new Map();
  }

  public on<T = any>(
    eventName: string,
    callback: EventCallback<T>,
  ): UnsubscribeFunction {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }
    
    const callbacks = this.events.get(eventName)!;
    callbacks.add(callback);
    
    return () => {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        this.events.delete(eventName);
      }
    };
  }
  public emit<T = any>(eventName: string, data?: T): void {
    const callbacks = this.events.get(eventName);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }
}
