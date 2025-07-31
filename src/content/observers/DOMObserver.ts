import { EventBus } from '../core/EventBus';
import { EVENTS } from '../../shared/constants';
import { MutationData, DOMEventData } from '../../shared/types/content';

interface DOMObserverOptions {
  throttleDelay?: number;
}

export class DOMObserver {
  private eventBus: EventBus;
  private throttleDelay: number;
  private observer: MutationObserver | null = null;
  private isObserving: boolean = false;
  private mutationsBuffer: MutationRecord[] = [];
  private throttleTimeoutId: number | null = null;
  private tagsToIgnore: string[] = [];

  constructor(eventBus: EventBus, options: DOMObserverOptions = {}) {
    this.eventBus = eventBus;
    this.throttleDelay = options.throttleDelay || 50; // Default delay in ms

    // Bind methods
    this.handleMutations = this.handleMutations.bind(this);
    this.processMutations = this.processMutations.bind(this);
  }

  startObserving(): boolean {
    if (this.isObserving) return true;
    if (!document.body) {
      return false;
    }

    try {
      this.observer = new MutationObserver(this.handleMutations);
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: false
      });
      this.isObserving = true;
      return true;
    } catch (error) {
      return false;
    }
  }

  stopObserving(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    // Important: Cancel any pending timeout to prevent it from running after stop
    if (this.throttleTimeoutId) {
      clearTimeout(this.throttleTimeoutId);
      this.throttleTimeoutId = null;
    }
    
    this.mutationsBuffer = []; // Clear the buffer on stop
    this.isObserving = false;
  }

  /**
   * Buffers mutations and schedules a single processing call using a timer
   */
  private handleMutations(mutations: MutationRecord[]): void {
    this.mutationsBuffer.push(...mutations);
    
    // Schedule processing only if a timer isn't already pending
    // This is the core of the throttling mechanism
    if (!this.throttleTimeoutId) {
      this.throttleTimeoutId = window.setTimeout(this.processMutations, this.throttleDelay);
    }
  }

  private cloneMutationData(mutations: MutationRecord[]): MutationData[] {
    return mutations.map(mutation => ({
      type: mutation.type,
      target: mutation.target,
      addedNodes: Array.from(mutation.addedNodes),
      removedNodes: Array.from(mutation.removedNodes),
      previousSibling: mutation.previousSibling,
      nextSibling: mutation.nextSibling,
      attributeName: mutation.attributeName,
      attributeNamespace: mutation.attributeNamespace,
      oldValue: mutation.oldValue
    }));
  }

  /**
   * Called by setTimeout to process the entire batch of accumulated mutations
   */
  private processMutations(): void {
    // If observing has been stopped or the buffer is empty, just reset and exit
    if (!this.isObserving || this.mutationsBuffer.length === 0) {
      this.throttleTimeoutId = null;
      return;
    }

    const clonedMutations = this.cloneMutationData(this.mutationsBuffer);
    this.mutationsBuffer = []; // Clear the buffer for the next cycle

    // Emit the mutations event
    const eventData: DOMEventData = {
      mutations: clonedMutations,
      timestamp: Date.now()
    };
    
    this.eventBus.emit(EVENTS.DOM_MUTATED, eventData);
    
    // CRITICAL: Reset the timeout ID so the next mutation can schedule a new call
    this.throttleTimeoutId = null;
  }

  isCurrentlyObserving(): boolean {
    return this.isObserving;
  }

  pause(): void {
    if (this.observer && this.isObserving) {
      this.observer.disconnect();
    }
  }

  resume(): void {
    if (this.observer && this.isObserving && document.body) {
      // Re-attaches the observer with the same configuration
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: false
      });
    }
  }

  setTagsToIgnore(tags: string[]): void {
    this.tagsToIgnore = tags || [];
  }

  destroy(): void {
    this.stopObserving();
  }
}