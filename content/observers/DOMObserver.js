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
        characterData: true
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
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }
    
    const clonedMutations = this.cloneMutationData(mutations);
    this.debounceTimeout = setTimeout(() => {
      this.processMutations(clonedMutations);
    }, this.debounceDelay);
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

  processMutations(mutations) {
    if (!this.isObserving) return;
    
    this.eventBus.emit(EVENTS.DOM_MUTATED, {
      mutations,
      timestamp: Date.now()
    });
    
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
        characterData: true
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