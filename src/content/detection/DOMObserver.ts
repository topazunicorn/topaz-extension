// src/content/detection/DOMObserver.ts

import { EventBus } from '../core/EventBus';
import { CONTENT_EVENTS } from '../../shared/constants';

// --- Type Definitions ---

// A plain object representation of a MutationRecord for safe, decoupled event emission.
export interface ClonedMutationRecord {
  type: MutationRecordType;
  target: Node;
  addedNodes: Node[];
  removedNodes: Node[];
}

// The data payload that will be emitted on the EventBus.
export interface MutationEventPayload {
  mutations: ClonedMutationRecord[];
  timestamp: number;
}

/**
 * Observes the DOM for changes, throttles them for performance,
 * and emits a single event with a batch of mutations.
 */
export class DOMObserver {
  private eventBus: EventBus;
  private observer: MutationObserver | null;
  private isObserving: boolean;
  private mutationsBuffer: MutationRecord[];
  private throttleTimeoutId: number | null;
  private readonly throttleDelay: number;

  /**
   * @param eventBus The EventBus instance to emit events on.
   * @param throttleDelay The delay in milliseconds to batch mutations. Defaults to 100ms.
   */
  constructor(eventBus: EventBus, throttleDelay: number = 100) {
    this.eventBus = eventBus;
    this.throttleDelay = throttleDelay;
    this.observer = null;
    this.isObserving = false;
    this.mutationsBuffer = [];
    this.throttleTimeoutId = null;

    this.handleMutations = this.handleMutations.bind(this);
    this.processMutations = this.processMutations.bind(this);
  }

  /**
   * Starts observing the document body for changes.
   */
  public start(): void {
    if (this.isObserving || typeof document === 'undefined' || !document.body) {
      return;
    }

    this.observer = new MutationObserver(this.handleMutations);
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    this.isObserving = true;
  }

  /**
   * Stops observing the DOM and clears any pending mutations.
   */
  public stop(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.throttleTimeoutId) {
      clearTimeout(this.throttleTimeoutId);
      this.throttleTimeoutId = null;
    }
    this.mutationsBuffer = [];
    this.isObserving = false;
  }

  private handleMutations(mutations: MutationRecord[]): void {
    this.mutationsBuffer.push(...mutations);
    if (!this.throttleTimeoutId) {
      this.throttleTimeoutId = window.setTimeout(this.processMutations, this.throttleDelay);
    }
  }

  private processMutations(): void {
    if (!this.isObserving || this.mutationsBuffer.length === 0) {
      this.throttleTimeoutId = null;
      return;
    }

    const payload: MutationEventPayload = {
      mutations: this.cloneMutationData(this.mutationsBuffer),
      timestamp: Date.now(),
    };
    
    this.mutationsBuffer = [];
    this.eventBus.emit(CONTENT_EVENTS.DOM_MUTATED, payload);
    this.throttleTimeoutId = null;
  }
  
  private cloneMutationData(mutations: MutationRecord[]): ClonedMutationRecord[] {
    return mutations.map(mutation => ({
      type: mutation.type,
      target: mutation.target,
      addedNodes: Array.from(mutation.addedNodes),
      removedNodes: Array.from(mutation.removedNodes),
    }));
  }
}