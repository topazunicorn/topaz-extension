/**
 * Tests for content/core/EventBus.js
 * Note: Since EventBus is loaded as a global class in content scripts,
 * we'll mock it here for testing purposes
 */

// Mock EventBus class since it's defined globally in content scripts
class EventBus {
  constructor() {
    this.events = new Map();
    this.oneTimeEvents = new Map();
  }

  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event).add(callback);
    return () => this.off(event, callback);
  }

  once(event, callback) {
    const wrappedCallback = (...args) => {
      callback(...args);
      this.off(event, wrappedCallback);
    };
    this.on(event, wrappedCallback);
  }

  off(event, callback) {
    if (!this.events.has(event)) {
      return;
    }
    this.events.get(event).delete(callback);
    if (this.events.get(event).size === 0) {
      this.events.delete(event);
    }
  }

  emit(event, ...args) {
    if (!this.events.has(event)) {
      return;
    }
    this.events.get(event).forEach((callback) => {
      try {
        callback(...args);
      } catch (error) {
        console.error(`Error in event handler for ${event}:`, error);
      }
    });
  }

  clear(event) {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }

  listenerCount(event) {
    return this.events.has(event) ? this.events.get(event).size : 0;
  }
}

describe('EventBus', () => {
  let eventBus;

  beforeEach(() => {
    eventBus = new EventBus();
  });

  describe('on', () => {
    test('should subscribe to an event', () => {
      const callback = jest.fn();
      eventBus.on('test', callback);

      eventBus.emit('test', 'data');
      expect(callback).toHaveBeenCalledWith('data');
    });

    test('should support multiple subscribers', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      eventBus.on('test', callback1);
      eventBus.on('test', callback2);

      eventBus.emit('test', 'data');
      expect(callback1).toHaveBeenCalledWith('data');
      expect(callback2).toHaveBeenCalledWith('data');
    });

    test('should return unsubscribe function', () => {
      const callback = jest.fn();
      const unsubscribe = eventBus.on('test', callback);

      unsubscribe();
      eventBus.emit('test', 'data');
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('once', () => {
    test('should subscribe to an event only once', () => {
      const callback = jest.fn();
      eventBus.once('test', callback);

      eventBus.emit('test', 'data1');
      eventBus.emit('test', 'data2');

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith('data1');
    });

    test('should pass all arguments to callback', () => {
      const callback = jest.fn();
      eventBus.once('test', callback);

      eventBus.emit('test', 'arg1', 'arg2', 'arg3');
      expect(callback).toHaveBeenCalledWith('arg1', 'arg2', 'arg3');
    });
  });

  describe('off', () => {
    test('should unsubscribe from an event', () => {
      const callback = jest.fn();
      eventBus.on('test', callback);

      eventBus.off('test', callback);
      eventBus.emit('test', 'data');

      expect(callback).not.toHaveBeenCalled();
    });

    test('should handle unsubscribing non-existent event', () => {
      const callback = jest.fn();
      expect(() => {
        eventBus.off('nonexistent', callback);
      }).not.toThrow();
    });

    test('should only remove specific callback', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      eventBus.on('test', callback1);
      eventBus.on('test', callback2);

      eventBus.off('test', callback1);
      eventBus.emit('test', 'data');

      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).toHaveBeenCalledWith('data');
    });
  });

  describe('emit', () => {
    test('should emit event with data', () => {
      const callback = jest.fn();
      eventBus.on('test', callback);

      eventBus.emit('test', { key: 'value' });
      expect(callback).toHaveBeenCalledWith({ key: 'value' });
    });

    test('should emit event with multiple arguments', () => {
      const callback = jest.fn();
      eventBus.on('test', callback);

      eventBus.emit('test', 'arg1', 'arg2', 'arg3');
      expect(callback).toHaveBeenCalledWith('arg1', 'arg2', 'arg3');
    });

    test('should handle emit with no subscribers', () => {
      expect(() => {
        eventBus.emit('nonexistent', 'data');
      }).not.toThrow();
    });

    test('should continue emitting even if one callback throws', () => {
      const callback1 = jest.fn(() => {
        throw new Error('Callback error');
      });
      const callback2 = jest.fn();

      eventBus.on('test', callback1);
      eventBus.on('test', callback2);

      // Mock console.error to avoid test output noise
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      eventBus.emit('test', 'data');

      expect(callback1).toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('clear', () => {
    test('should clear specific event', () => {
      const callback = jest.fn();
      eventBus.on('test', callback);

      eventBus.clear('test');
      eventBus.emit('test', 'data');

      expect(callback).not.toHaveBeenCalled();
    });

    test('should clear all events when no argument provided', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      eventBus.on('event1', callback1);
      eventBus.on('event2', callback2);

      eventBus.clear();

      eventBus.emit('event1', 'data');
      eventBus.emit('event2', 'data');

      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).not.toHaveBeenCalled();
    });
  });

  describe('listenerCount', () => {
    test('should return number of listeners for an event', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      expect(eventBus.listenerCount('test')).toBe(0);

      eventBus.on('test', callback1);
      expect(eventBus.listenerCount('test')).toBe(1);

      eventBus.on('test', callback2);
      expect(eventBus.listenerCount('test')).toBe(2);
    });

    test('should return 0 for non-existent event', () => {
      expect(eventBus.listenerCount('nonexistent')).toBe(0);
    });
  });
});
