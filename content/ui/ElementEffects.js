/**
 * Handles all visual effects and DOM manipulations for elements
 */
class ElementEffects {
  constructor() {
    // Use WeakMap to track element states without polluting DOM
    this.elementStates = new WeakMap();
  }

  /**
   * Blur elements
   * @param {Array<{id: string, element: HTMLElement}>} elements - Elements to blur
   * @returns {number} Number of successfully blurred elements
   */
  blurElements(elements) {
    if (!Array.isArray(elements)) {
      return 0;
    }
    console.log("blurring elements");

    let successCount = 0;

    elements.forEach(({ id, element }) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Skip if element already has blur class
      if (element.classList.contains(CSS_CLASSES.BLURRED)) {
        return;
      }

      element.classList.add(CSS_CLASSES.BLURRED);
      element.setAttribute(DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""), id);

      // Update state in WeakMap
      const state = this.getElementState(element);
      state.blurred = true;
      state.blurId = id;
      this.setElementState(element, state);

      successCount++;
    });

    return successCount;
  }

  /**
   * Remove blur from element by ID
   * @param {string} id - Element ID
   * @returns {boolean} Success status
   */
  removeBlurById(id) {
    const element = document.querySelector(
      `[${DATA_ATTRIBUTES.BLUR_ID}="${id}"]`,
    );
    if (!element) {
      return false;
    }

    element.classList.remove(CSS_CLASSES.BLURRED);
    element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""));

    // Update state
    const state = this.getElementState(element);
    delete state.blurred;
    delete state.blurId;
    this.setElementState(element, state);

    return true;
  }

  /**
   * Clear all blur effects
   * @returns {number} Number of elements cleared
   */
  clearAllBlurs() {
    console.log("Clearing all blur effects");
    // Try attribute selector first
    let blurredElements = document.querySelectorAll(
      `[${DATA_ATTRIBUTES.BLUR_ID}]`,
    );

    // If no elements found with attribute, try class selector as fallback
    if (blurredElements.length === 0) {
      blurredElements = document.querySelectorAll(`.${CSS_CLASSES.BLURRED}`);
    }

    const count = blurredElements.length;

    blurredElements.forEach((element) => {
      element.classList.remove(CSS_CLASSES.BLURRED);
      element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);
    });

    return count;
  }

  /**
   * Hide elements using specified method
   * @param {Array<{id: string, element: HTMLElement}>} elements - Elements to hide
   * @param {string} method - Hiding method (display, height, highlighting)
   * @returns {number} Number of successfully hidden elements
   */
  hideElements(elements, method = HIDING_METHODS.DISPLAY) {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element }) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Remove any blur effect first
      this.removeBlurById(id);

      const state = this.getElementState(element);

      switch (method) {
        case HIDING_METHODS.HEIGHT:
          element.classList.add(CSS_CLASSES.COLLAPSED);
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = HIDING_METHODS.HEIGHT;
          break;

        case HIDING_METHODS.DISPLAY:
          element.style.display = "none";
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = HIDING_METHODS.DISPLAY;
          break;

        case HIDING_METHODS.HIGHLIGHTING:
          // Grid container is the direct parent of the card element
          const gridContainer = element.parentElement;
          if (gridContainer) {
            gridContainer.style.border = "3px dotted #ff6b6b";
            gridContainer.style.borderRadius = "8px";
            gridContainer.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
            gridContainer.setAttribute("data-topaz-grid-highlighted", "true");
          }
          // Also highlight the individual element
          element.style.border = "3px solid #ff6b6b";
          element.style.borderRadius = "8px";
          element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.FLAGGED,
          );
          state.flagged = true;
          state.hidingMethod = HIDING_METHODS.HIGHLIGHTING;
          break;

        default:
          return;
      }

      state.elementId = id;
      this.setElementState(element, state);
      successCount++;
    });

    return successCount;
  }

  /**
   * Unhide elements by ID
   * @param {Array<{id: string, element?: HTMLElement}>} elements - Elements to unhide (element is optional)
   * @returns {number} Number of successfully unhidden elements
   */
  unhideElements(elements) {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element = null }) => {
      // Find element if not provided
      if (!element) {
        // Search by state attribute
        const hiddenElements = document.querySelectorAll(
          `[${DATA_ATTRIBUTES.STATE}]`,
        );
        element = Array.from(hiddenElements).find((el) => {
          const state = this.getElementState(el);
          return state.elementId === id;
        });
      }

      if (!element || !document.contains(element)) {
        return;
      }

      // Restore element based on hiding method
      const state = this.getElementState(element);

      if (
        state.hidingMethod === HIDING_METHODS.HEIGHT ||
        element.classList.contains(CSS_CLASSES.COLLAPSED)
      ) {
        element.classList.remove(CSS_CLASSES.COLLAPSED);
      }

      if (
        state.hidingMethod === HIDING_METHODS.DISPLAY ||
        element.style.display === "none"
      ) {
        element.style.removeProperty("display");
      }

      if (state.hidingMethod === HIDING_METHODS.HIGHLIGHTING || state.flagged) {
        // Remove highlighting from grid container
        const gridContainer = element.parentElement;
        if (gridContainer && document.contains(gridContainer)) {
          gridContainer.style.removeProperty("border");
          gridContainer.style.removeProperty("border-radius");
          gridContainer.style.removeProperty("box-shadow");
          gridContainer.removeAttribute("data-topaz-grid-highlighted");
        }
        // Remove highlighting from individual element
        element.style.removeProperty("border");
        element.style.removeProperty("border-radius");
        element.style.removeProperty("box-shadow");
      }

      // Clear attributes
      element.removeAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""));

      // Clear state
      delete state.hidden;
      delete state.flagged;
      delete state.hidingMethod;
      this.setElementState(element, state);

      successCount++;
    });

    return successCount;
  }

  /**
   * Get all hidden elements
   * @returns {Array<{id: string, element: HTMLElement, text: string}>} Hidden elements
   */
  getHiddenElements() {
    const hiddenElements = [];
    const elements = document.querySelectorAll(
      `[${DATA_ATTRIBUTES.STATE}="${ELEMENT_STATES.HIDDEN}"]`,
    );

    elements.forEach((element) => {
      const state = this.getElementState(element);
      if (state.hidden && state.elementId) {
        hiddenElements.push({
          id: state.elementId,
          element: element,
          text: element.innerText || "",
        });
      }
    });

    return hiddenElements;
  }

  /**
   * Restore elements to their original state
   * @param {Array<HTMLElement>} elements - Elements to restore (optional - if not provided, restores all)
   * @returns {number} Number of restored elements
   */
  restoreElements(elements = null) {
    let elementsToRestore = [];

    if (elements && Array.isArray(elements)) {
      elementsToRestore = elements;
    } else {
      // Find all elements with state attributes
      const stateElements = document.querySelectorAll(
        `[${DATA_ATTRIBUTES.STATE}]`,
      );
      const collapsedElements = document.querySelectorAll(
        `.${CSS_CLASSES.COLLAPSED}`,
      );
      elementsToRestore = [...stateElements, ...collapsedElements];
    }

    let restoredCount = 0;

    elementsToRestore.forEach((element) => {
      if (!element || !document.contains(element)) {
        return;
      }

      let wasRestored = false;

      // Remove classes
      if (element.classList.contains(CSS_CLASSES.COLLAPSED)) {
        element.classList.remove(CSS_CLASSES.COLLAPSED);
        wasRestored = true;
      }

      // Remove inline styles
      if (element.style.display === "none") {
        element.style.removeProperty("display");
        wasRestored = true;
      }

      // Remove highlighting
      if (
        element.style.border ||
        element.style.borderRadius ||
        element.style.boxShadow
      ) {
        element.style.removeProperty("border");
        element.style.removeProperty("border-radius");
        element.style.removeProperty("box-shadow");
        wasRestored = true;
      }

      // Remove attributes
      if (element.hasAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""))) {
        element.removeAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""));
        wasRestored = true;
      }

      // Clear state
      this.elementStates.delete(element);

      if (wasRestored) {
        restoredCount++;
      }
    });

    // Clear all grid highlights if restoring all elements
    if (!elements) {
      const highlightedGrids = document.querySelectorAll(
        "[data-topaz-grid-highlighted]",
      );
      highlightedGrids.forEach((grid) => {
        grid.style.removeProperty("border");
        grid.style.removeProperty("border-radius");
        grid.style.removeProperty("box-shadow");
        grid.removeAttribute("data-topaz-grid-highlighted");
      });
      this.clearAllBlurs();
    }

    return restoredCount;
  }

  /**
   * Restore all hidden elements (convenience method)
   * @returns {number} Number of restored elements
   */
  restoreAllElements() {
    return this.restoreElements();
  }

  /**
   * Get element state from WeakMap
   * @param {HTMLElement} element - Element to get state for
   * @returns {Object} Element state
   */
  getElementState(element) {
    return this.elementStates.get(element) || {};
  }

  /**
   * Set element state in WeakMap
   * @param {HTMLElement} element - Element to set state for
   * @param {Object} state - State object
   */
  setElementState(element, state) {
    this.elementStates.set(element, state);
  }

  /**
   * Destroy effects manager
   */
  destroy() {
    this.restoreAllElements();
    this.elementStates = new WeakMap();
  }
}
