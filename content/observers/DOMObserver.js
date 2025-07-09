/**
 * A DOM mutation observer that uses requestIdleCallback for efficient,
 * non-blocking processing of DOM changes.
 */
class DOMObserver {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.observer = null;
    this.isObserving = false;
    this.idleCallbackId = null;
    this.mutationsBuffer = [];
    this.handleMutations = this.handleMutations.bind(this);
    this.processMutations = this.processMutations.bind(this);
  }
  

  startObserving() {
    if (this.isObserving) return true;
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
      console.error("DOMObserver failed to start:", error);
      return false;
    }
  }

  stopObserving() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    // Important: Cancel any pending idle callback to prevent it from running.
    if (this.idleCallbackId) {
      cancelIdleCallback(this.idleCallbackId);
      this.idleCallbackId = null;
    }
    
    this.mutationsBuffer = []; // Clear the buffer on stop.
    this.isObserving = false;
  }

  /**
   * Buffers mutations and schedules processing for when the browser is idle.
   */
  handleMutations(mutations) {
    this.mutationsBuffer.push(...mutations);
    
    // Schedule processing only if it's not already scheduled.
    if (!this.idleCallbackId) {
      this.idleCallbackId = requestIdleCallback(this.processMutations);
    }
  }

  cloneMutationData(mutations) {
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
   * Processes all buffered mutations during an idle period.
   */
  processMutations() {
    if (!this.isObserving || this.mutationsBuffer.length === 0) {
      this.idleCallbackId = null;
      return;
    }
    
    const clonedMutations = this.cloneMutationData(this.mutationsBuffer);
    this.mutationsBuffer = [];

    this.eventBus.emit(EVENTS.DOM_MUTATED, {
      mutations: clonedMutations,
      timestamp: Date.now()
    });
    
    this.idleCallbackId = null;
  }

  isCurrentlyObserving() {
    return this.isObserving;
  }

  pause() {
    if (this.observer && this.isObserving) {
      this.observer.disconnect();
    }
  }

  resume() {
    if (this.observer && this.isObserving && document.body) {
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: false
      });
    }
  }

  destroy() {
    this.stopObserving();
    this.eventBus = null;
  }
}