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
    return () => {};
  }
  public emit<T = any>(eventName: string, data?: T): void {}
}
