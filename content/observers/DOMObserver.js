class DOMObserver {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.observer = null;
    this.isObserving = false;

    // Replaced debounce logic with properties for idle callback and buffering
    this.idleCallbackId = null;
    this.mutationsBuffer = [];

    this.handleMutations = this.handleMutations.bind(this);
    this.processMutations = this.processMutations.bind(this); // Bind this method too
  }

  startObserving() {
    if (this.isObserving) return true;
    try {
      this.observer = new MutationObserver(this.handleMutations);
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
      this.isObserving = true;
      return true;
    } catch (error) {
      console.error("DOMObserver: Failed to start observing.", error);
      return false;
    }
  }

  /**
   * Stops observing, clears any pending callbacks and empties the mutation buffer.
   */
  stopObserving() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    // Cancel any scheduled idle callback to prevent it from running
    if (this.idleCallbackId) {
      cancelIdleCallback(this.idleCallbackId);
      this.idleCallbackId = null;
    }
    
    this.mutationsBuffer = []; // Clear the buffer
    this.isObserving = false;
  }

  /**
   * Handles incoming mutations by adding them to a buffer and scheduling
   * processing for when the main thread is idle.
   * @param {MutationRecord[]} mutations - The mutations detected by the observer.
   */
  handleMutations(mutations) {
    // Add all new mutations to our buffer
    this.mutationsBuffer.push(...mutations);
    
    // If a callback isn't already scheduled, schedule one now
    if (!this.idleCallbackId) {
      this.idleCallbackId = requestIdleCallback(this.processMutations);
    }
  }

  /**
   * Clones the buffered mutation data to avoid holding references to live DOM nodes.
   * @param {MutationRecord[]} mutations - The array of mutations to clone.
   * @returns {object[]} Cloned mutation data.
   */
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
        characterData: true
      });
    }
  }

  /**
   * Destroys the observer and cleans up resources.
   */
  destroy() {
    this.stopObserving();
    this.eventBus = null;
  }
}