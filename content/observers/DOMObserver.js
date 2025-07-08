class DOMObserver {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.observer = null;
    this.isObserving = false;
    this.debounceTimeout = null;
    this.debounceDelay = 300;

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
        characterData: true,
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

    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
      this.debounceTimeout = null;
    }

    this.isObserving = false;
  }

  /**
   * Handles incoming mutations by adding them to a buffer and scheduling
   * processing for when the main thread is idle.
   * @param {MutationRecord[]} mutations - The mutations detected by the observer.
   */
  handleMutations(mutations) {
    const isFirstMutation = !this.debounceTimeout;

    if (isFirstMutation) {
      console.log(
        "🧠 TOPAZ MUTATION: DOM mutations detected, starting debounce",
      );
      console.time("🧠 TOPAZ MUTATION: Debounce Wait Time");
    }

    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }

    const clonedMutations = this.cloneMutationData(mutations);
    this.debounceTimeout = setTimeout(() => {
      console.timeEnd("🧠 TOPAZ MUTATION: Debounce Wait Time");
      this.processMutations(clonedMutations);
    }, this.debounceDelay);
  }

  /**
   * Clones the buffered mutation data to avoid holding references to live DOM nodes.
   * @param {MutationRecord[]} mutations - The array of mutations to clone.
   * @returns {object[]} Cloned mutation data.
   */
  cloneMutationData(mutations) {
    return mutations.map((mutation) => ({
      type: mutation.type,
      target: mutation.target,
      addedNodes: Array.from(mutation.addedNodes),
      removedNodes: Array.from(mutation.removedNodes),
      previousSibling: mutation.previousSibling,
      nextSibling: mutation.nextSibling,
      attributeName: mutation.attributeName,
      attributeNamespace: mutation.attributeNamespace,
      oldValue: mutation.oldValue,
    }));
  }

  processMutations(mutations) {
    if (!this.isObserving) return;

    console.log("🧠 TOPAZ MUTATION: Processing mutations after debounce");
    console.time("🧠 TOPAZ MUTATION: Mutation Processing Time");

    this.eventBus.emit(EVENTS.DOM_MUTATED, {
      mutations,
      timestamp: Date.now(),
    });

    console.timeEnd("🧠 TOPAZ MUTATION: Mutation Processing Time");
    this.debounceTimeout = null;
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
        characterData: true,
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
