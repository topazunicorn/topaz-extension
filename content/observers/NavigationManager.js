/**
 * Manages SPA navigation detection
 */
class NavigationManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.navigationStartHandler = null;
    this.navigationSuccessHandler = null;
    this.navigationErrorHandler = null;
    this.isListening = false;
  }

  setupNavigationListeners() {
    if (!window.navigation) {
      return;
    }

    if (this.isListening) {
      return;
    }

    this.removeNavigationListeners();

    this.navigationStartHandler = (event) => {
      this.eventBus.emit(EVENTS.NAVIGATION_START, {
        url: event.destination?.url,
        navigationType: event.navigationType
      });
    };

    this.navigationSuccessHandler = (event) => {
      this.eventBus.emit(EVENTS.NAVIGATION_COMPLETE, {
        success: true
      });
    };

    this.navigationErrorHandler = (event) => {
      this.eventBus.emit(EVENTS.NAVIGATION_COMPLETE, {
        success: false,
        error: event.error
      });
    };

    // Add listeners
    window.navigation.addEventListener('navigate', this.navigationStartHandler);
    window.navigation.addEventListener('navigatesuccess', this.navigationSuccessHandler);
    window.navigation.addEventListener('navigateerror', this.navigationErrorHandler);

    this.isListening = true;
  }

  removeNavigationListeners() {
    if (!window.navigation) {
      return;
    }

    if (this.navigationStartHandler) {
      window.navigation.removeEventListener('navigate', this.navigationStartHandler);
      this.navigationStartHandler = null;
    }

    if (this.navigationSuccessHandler) {
      window.navigation.removeEventListener('navigatesuccess', this.navigationSuccessHandler);
      this.navigationSuccessHandler = null;
    }

    if (this.navigationErrorHandler) {
      window.navigation.removeEventListener('navigateerror', this.navigationErrorHandler);
      this.navigationErrorHandler = null;
    }

    this.isListening = false;
  }

  /**
   * Check if currently listening
   * @returns {boolean} Listening status
   */
  isCurrentlyListening() {
    return this.isListening;
  }

  destroy() {
    this.removeNavigationListeners();
    this.eventBus = null;
  }
} 