import { CSS_CLASSES, DATA_ATTRIBUTES, ELEMENT_STATES, HIDING_METHODS } from '../../shared/constants';
import { ElementState, ElementToHide, HiddenElement, ElementToBlur } from '../../shared/types/content';
import { HidingMethod } from '../../shared/types/core';

/**
 * Handles all visual effects and DOM manipulations for elements
 */
export class ElementEffects {
  private elementStates: WeakMap<HTMLElement, ElementState>;

  constructor() {
    // Use WeakMap to track element states without polluting DOM
    this.elementStates = new WeakMap();
  }

  /**
   * Blur elements
   */
  blurElements(elements: ElementToBlur[]): number {
    if (!Array.isArray(elements)) {
      return 0;
    }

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
   */
  removeBlurById(id: string): boolean {
    const element = document.querySelector(
      `[${DATA_ATTRIBUTES.BLUR_ID}="${id}"]`,
    ) as HTMLElement | null;
    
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
   */
  clearAllBlurs(): number {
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
      const htmlElement = element as HTMLElement;
      htmlElement.classList.remove(CSS_CLASSES.BLURRED);
      htmlElement.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);
    });

    return count;
  }

  /**
   * Hide elements using specified method
   */
  hideElements(elements: ElementToHide[], method: HidingMethod = HIDING_METHODS.DISPLAY as HidingMethod): number {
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
          state.hidingMethod = HIDING_METHODS.HEIGHT as HidingMethod;
          break;

        case HIDING_METHODS.DISPLAY:
          element.style.display = "none";
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = HIDING_METHODS.DISPLAY as HidingMethod;
          break;

        case HIDING_METHODS.HIGHLIGHTING:
          element.style.outline = "3px solid #ff6b6b";
          element.style.outlineOffset = "2px";
          element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
          element.setAttribute(
            DATA_ATTRIBUTES.STATE.replace("data-", ""),
            ELEMENT_STATES.FLAGGED,
          );
          state.flagged = true;
          state.hidingMethod = HIDING_METHODS.HIGHLIGHTING as HidingMethod;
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
   * Hide elements matching the given CSS selectors using specified method
   */
  hideElementsBySelectors(selectors: string[], method: HidingMethod = HIDING_METHODS.DISPLAY as HidingMethod): number {
    if (!Array.isArray(selectors)) {
      return 0;
    }
    
    const elementsToHide: ElementToHide[] = [];
    
    selectors.forEach(selector => {
      const matchedElements = document.querySelectorAll(selector);
      matchedElements.forEach(element => {
        const htmlElement = element as HTMLElement;
        // Generate a unique ID if not already present
        let id = htmlElement.getAttribute('data-topaz-id');
        if (!id) {
          id = 'topaz-' + Math.random().toString(36).substr(2, 9);
          htmlElement.setAttribute('data-topaz-id', id);
        }
        elementsToHide.push({ id, element: htmlElement });
      });
    });

    return this.hideElements(elementsToHide, method);
  }

  /**
   * Unhide elements by ID
   */
  unhideElements(elements: Array<{ id: string; element?: HTMLElement }>): number {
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
          const htmlEl = el as HTMLElement;
          const state = this.getElementState(htmlEl);
          return state.elementId === id;
        }) as HTMLElement | null;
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
        // Remove highlighting from individual element
        element.style.removeProperty("outline");
        element.style.removeProperty("outline-offset");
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
   */
  getHiddenElements(): HiddenElement[] {
    const hiddenElements: HiddenElement[] = [];
    const elements = document.querySelectorAll(
      `[${DATA_ATTRIBUTES.STATE.replace("data-", "")}="${ELEMENT_STATES.HIDDEN}"]`,
    );

    elements.forEach((element) => {
      const htmlElement = element as HTMLElement;
      const state = this.getElementState(htmlElement);
      if (state.hidden && state.elementId) {
        hiddenElements.push({
          id: state.elementId,
          element: htmlElement,
          text: htmlElement.innerText || "",
        });
      }
    });
    return hiddenElements;
  }

  /**
   * Restore elements that were hidden by hideElements method
   */
  async restoreElements(elements: HTMLElement[] | null = null): Promise<number> {
    let elementsToRestore: HTMLElement[] = [];

    if (elements && Array.isArray(elements)) {
      elementsToRestore = elements;
    } else {
      const hiddenElements = document.querySelectorAll(
        `[${DATA_ATTRIBUTES.STATE.replace("data-", "")}="${ELEMENT_STATES.HIDDEN}"]`,
      );
      const flaggedElements = document.querySelectorAll(
        `[${DATA_ATTRIBUTES.STATE.replace("data-", "")}="${ELEMENT_STATES.FLAGGED}"]`,
      );
      
      elementsToRestore = [...Array.from(hiddenElements), ...Array.from(flaggedElements)] as HTMLElement[];
    }

    let restoredCount = 0;

    elementsToRestore.forEach((element) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Get the element's state to determine how it was hidden
      const state = this.getElementState(element);
      let wasRestored = false;

      // Restore based on hiding method used
      if (state.hidingMethod === HIDING_METHODS.HEIGHT || element.classList.contains(CSS_CLASSES.COLLAPSED)) {
        element.classList.remove(CSS_CLASSES.COLLAPSED);
        wasRestored = true;
      }

      if (state.hidingMethod === HIDING_METHODS.DISPLAY || element.style.display === "none") {
        element.style.removeProperty("display");
        wasRestored = true;
      }

      if (state.hidingMethod === HIDING_METHODS.HIGHLIGHTING || state.flagged) {
        // Remove highlighting from individual element
        element.style.removeProperty("outline");
        element.style.removeProperty("outline-offset");
        element.style.removeProperty("box-shadow");
        wasRestored = true;
      }

      // Clear state attributes
      if (element.hasAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""))) {
        element.removeAttribute(DATA_ATTRIBUTES.STATE.replace("data-", ""));
        wasRestored = true;
      }

      // Clear state from WeakMap
      if (state.hidden || state.flagged) {
        delete state.hidden;
        delete state.flagged;
        delete state.hidingMethod;
        delete state.elementId;
        this.setElementState(element, state);
        wasRestored = true;
      }

      if (wasRestored) {
        restoredCount++;
      }
    });

    return restoredCount;
  }

  /**
   * Restore all elements that were hidden by hideElements method (convenience method)
   */
  async restoreAllElements(): Promise<number> {
    const restoredCount = await this.restoreElements();
    
    // Also clear all blurs
    const clearedBlursCount = this.clearAllBlurs();
    
    return restoredCount;
  }

  /**
   * Get element state from WeakMap
   */
  getElementState(element: HTMLElement): ElementState {
    return this.elementStates.get(element) || {};
  }

  /**
   * Set element state in WeakMap
   */
  private setElementState(element: HTMLElement, state: ElementState): void {
    this.elementStates.set(element, state);
  }

  /**
   * Destroy effects manager
   */
  destroy(): void {
    this.restoreAllElements();
    this.elementStates = new WeakMap();
  }
}