/**
 * EventBus provides a decoupled communication mechanism between modules
 * using the publish-subscribe pattern
 */

import type { ContentEventCallback as EventCallback, UnsubscribeFunction } from '../../shared/types/events.js';

class EventBus {
  private events: Map<string, Set<EventCallback>>;
  private oneTimeEvents: Map<string, Set<EventCallback>>;

  constructor() {
    this.events = new Map();
    this.oneTimeEvents = new Map();
  }

  /**
   * Subscribe to an event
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
   */
  once<T = any>(event: string, callback: EventCallback<T>): void {
    const wrappedCallback = (...args: T[]) => {
      callback(...args);
      this.off(event, wrappedCallback);
    };
    
    this.on(event, wrappedCallback);
  }

  /**
   * Unsubscribe from an event
   */
  off<T = any>(event: string, callback: EventCallback<T>): void {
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
   */
  emit<T = any>(event: string, ...args: T[]): void {
    
    if (!this.events.has(event)) {
      return;
    }
    
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          // Error handling removed
        }
      });
    }
  }

  /**
   * Remove all listeners for an event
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

// Event names used across the extension
export const EVENTS = {
  // Configuration events
  CONFIG_UPDATED: 'config:updated',
  CONFIG_RESET: 'config:reset',
  
  // Grid events
  GRIDS_DETECTED: 'grids:detected',
  GRIDS_UPDATED: 'grids:updated',
  GRID_CHILDREN_HIDDEN: 'grids:children-hidden',
  
  // DOM events
  DOM_MUTATED: 'dom:mutated',
  DOM_READY: 'dom:ready',
  
  // Navigation events
  NAVIGATION_START: 'navigation:start',
  NAVIGATION_COMPLETE: 'navigation:complete',
  
  // Extension state events
  EXTENSION_ENABLED: 'extension:enabled',
  EXTENSION_DISABLED: 'extension:disabled',
  
  // Analysis events
  ANALYSIS_REQUESTED: 'analysis:requested',
  ANALYSIS_COMPLETE: 'analysis:complete',
  
  // UI events
  NOTIFICATION_SHOW: 'notification:show',
  NOTIFICATION_UPDATE: 'notification:update',
  NOTIFICATION_HIDE: 'notification:hide',
  
  // Message events
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_SENT: 'message:sent'
} as const;

export type ContentEventType = typeof EVENTS[keyof typeof EVENTS];

export default EventBus; 