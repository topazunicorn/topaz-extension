// src/content/detection/DOMObserver.ts

import { EventBus } from '../core/EventBus';
import { CONTENT_EVENTS } from '../../shared/constants';

export interface ClonedMutationRecord {
  type: MutationRecordType;
  target: Node;
  addedNodes: Node[];
  removedNodes: Node[];
}

export interface MutationEventPayload {
  mutations: ClonedMutationRecord[];
  timestamp: number;
}

export class DOMObserver {
  private eventBus: EventBus;
  private observer: MutationObserver | null;
  private isObserving: boolean;
  private mutationsBuffer: MutationRecord[];
  private throttleTimeoutId: number | null;
  private readonly throttleDelay: number;

  constructor(eventBus: EventBus, throttleDelay: number = 50) {
    this.eventBus = eventBus;
    this.throttleDelay = throttleDelay;
    this.observer = null;
    this.isObserving = false;
    this.mutationsBuffer = [];
    this.throttleTimeoutId = null;
    this.handleMutations = this.handleMutations.bind(this);
    this.processMutations = this.processMutations.bind(this);
  }

  public start(): void {
    if (this.isObserving || typeof document === 'undefined' || !document.body) return;
    this.observer = new MutationObserver(this.handleMutations);
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.isObserving = true;
  }

  public stop(): void {
    if (this.observer) this.observer.disconnect();
    if (this.throttleTimeoutId) clearTimeout(this.throttleTimeoutId);
    this.observer = null;
    this.throttleTimeoutId = null;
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
    return mutations.map(m => ({
      type: m.type,
      target: m.target,
      addedNodes: Array.from(m.addedNodes),
      removedNodes: Array.from(m.removedNodes),
    }));
  }
}