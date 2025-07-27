/**
 * Event system types for EventBus implementations
 * Handles type-safe event emission and subscription
 */

// Background script event callback (single data parameter)
export type EventCallback<T = any> = (data: T) => void;

// Content script event callback (multiple arguments)
export type ContentEventCallback<T = any> = (...args: T[]) => void;

// Unsubscribe function returned by event listeners
export type UnsubscribeFunction = () => void;