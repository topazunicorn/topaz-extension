/**
 * Simple DOM mutation observer with basic debouncing
 */
class DOMObserver {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.observer = null;
    this.isObserving = false;
    this.debounceTimeout = null;
    this.debounceDelay = 300;

    this.handleMutations = this.handleMutations.bind(this);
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
      return false;
    }
  }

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
   * Destroy observer
   */
  destroy() {
    this.stopObserving();
    this.eventBus = null;
  }
}
