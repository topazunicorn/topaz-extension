// @ts-nocheck - Chrome extension content script using global objects

/**
 * Interface for element state tracking
 */
interface ElementStateData {
  blurred?: boolean;
  blurId?: string;
  hidden?: boolean;
  flagged?: boolean;
  hidingMethod?: HidingMethod;
  elementId?: string;
}

/**
 * Interface for hidden element information
 */
interface HiddenElementInfo {
  id: string;
  element: HTMLElement;
  text: string;
}

/**
 * Interface for elements to unhide (element is optional)
 */
interface ElementToUnhide {
  id: string;
  element?: HTMLElement;
}

/**
 * Handles all visual effects and DOM manipulations for elements
 */
class ElementEffects {
  private elementStates: WeakMap<HTMLElement, ElementStateData>;

  constructor() {
    // Use WeakMap to track element states without polluting DOM
    this.elementStates = new WeakMap<HTMLElement, ElementStateData>();
  }

  /**
   * Blur elements
   * @param elements - Elements to blur
   * @returns Number of successfully blurred elements
   */
  public blurElements(elements: ElementWithId[]): number {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element }) => {
      if (!element || !document.contains(element)) {
        return;
      }

      // Skip if element already has blur class
      if (element.classList.contains(window.TopazContent.CSS_CLASSES.BLURRED)) {
        return;
      }

      element.classList.add(window.TopazContent.CSS_CLASSES.BLURRED);
      element.setAttribute(window.TopazContent.DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""), id);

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
   * @param id - Element ID
   * @returns Success status
   */
  public removeBlurById(id: string): boolean {
    const element = document.querySelector(
      `[${window.TopazContent.DATA_ATTRIBUTES.BLUR_ID}="${id}"]`,
    ) as HTMLElement | null;
    
    if (!element) {
      return false;
    }

    element.classList.remove(window.TopazContent.CSS_CLASSES.BLURRED);
    element.removeAttribute(window.TopazContent.DATA_ATTRIBUTES.BLUR_ID.replace("data-", ""));

    // Update state
    const state = this.getElementState(element);
    delete state.blurred;
    delete state.blurId;
    this.setElementState(element, state);

    return true;
  }

  /**
   * Clear all blur effects
   * @returns Number of elements cleared
   */
  public clearAllBlurs(): number {
    // Try attribute selector first
    let blurredElements = document.querySelectorAll(
      `[${window.TopazContent.DATA_ATTRIBUTES.BLUR_ID}]`,
    ) as NodeListOf<HTMLElement>;

    // If no elements found with attribute, try class selector as fallback
    if (blurredElements.length === 0) {
      blurredElements = document.querySelectorAll(`.${window.TopazContent.CSS_CLASSES.BLURRED}`) as NodeListOf<HTMLElement>;
    }

    const count = blurredElements.length;

    blurredElements.forEach((element) => {
      element.classList.remove(window.TopazContent.CSS_CLASSES.BLURRED);
      element.removeAttribute(window.TopazContent.DATA_ATTRIBUTES.BLUR_ID);
    });

    return count;
  }

  /**
   * Hide elements using specified method
   * @param elements - Elements to hide
   * @param method - Hiding method (display, height, highlighting)
   * @returns Number of successfully hidden elements
   */
  public hideElements(elements: ElementWithId[], method: HidingMethod = window.TopazContent.HIDING_METHODS.DISPLAY): number {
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
        case window.TopazContent.HIDING_METHODS.HEIGHT:
          element.classList.add(window.TopazContent.CSS_CLASSES.COLLAPSED);
          element.setAttribute(
            window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", ""),
            window.TopazContent.ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = window.TopazContent.HIDING_METHODS.HEIGHT;
          break;

        case window.TopazContent.HIDING_METHODS.DISPLAY:
          element.style.display = "none";
          element.setAttribute(
            window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", ""),
            window.TopazContent.ELEMENT_STATES.HIDDEN,
          );
          state.hidden = true;
          state.hidingMethod = window.TopazContent.HIDING_METHODS.DISPLAY;
          break;

        case window.TopazContent.HIDING_METHODS.HIGHLIGHTING:
          element.style.outline = "3px solid #ff6b6b";
          element.style.outlineOffset = "2px";
          element.style.boxShadow = "0 0 10px rgba(255, 107, 107, 0.3)";
          element.setAttribute(
            window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", ""),
            window.TopazContent.ELEMENT_STATES.FLAGGED,
          );
          state.flagged = true;
          state.hidingMethod = window.TopazContent.HIDING_METHODS.HIGHLIGHTING;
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
   * @param selectors - Array of CSS selectors
   * @param method - Hiding method (display, height, highlighting)
   * @returns Number of successfully hidden elements
   */
  public hideElementsBySelectors(selectors: string[], method: HidingMethod = window.TopazContent.HIDING_METHODS.DISPLAY): number {
    if (!Array.isArray(selectors)) {
      return 0;
    }
    
    const elementsToHide: ElementWithId[] = [];
    
    selectors.forEach(selector => {
      const matchedElements = document.querySelectorAll(selector) as NodeListOf<HTMLElement>;
      matchedElements.forEach(element => {
        // Generate a unique ID if not already present
        let id = element.getAttribute('data-topaz-id');
        if (!id) {
          id = 'topaz-' + Math.random().toString(36).substr(2, 9);
          element.setAttribute('data-topaz-id', id);
        }
        elementsToHide.push({ id, element });
      });
    });

    return this.hideElements(elementsToHide, method);
  }

  /**
   * Unhide elements by ID
   * @param elements - Elements to unhide (element is optional)
   * @returns Number of successfully unhidden elements
   */
  public unhideElements(elements: ElementToUnhide[]): number {
    if (!Array.isArray(elements)) {
      return 0;
    }

    let successCount = 0;

    elements.forEach(({ id, element = null }) => {
      // Find element if not provided
      if (!element) {
        // Search by state attribute
        const hiddenElements = document.querySelectorAll(
          `[${window.TopazContent.DATA_ATTRIBUTES.STATE}]`,
        ) as NodeListOf<HTMLElement>;
        
        element = Array.from(hiddenElements).find((el) => {
          const state = this.getElementState(el);
          return state.elementId === id;
        }) || null;
      }

      if (!element || !document.contains(element)) {
        return;
      }

      // Restore element based on hiding method
      const state = this.getElementState(element);

      if (
        state.hidingMethod === window.TopazContent.HIDING_METHODS.HEIGHT ||
        element.classList.contains(window.TopazContent.CSS_CLASSES.COLLAPSED)
      ) {
        element.classList.remove(window.TopazContent.CSS_CLASSES.COLLAPSED);
      }

      if (
        state.hidingMethod === window.TopazContent.HIDING_METHODS.DISPLAY ||
        element.style.display === "none"
      ) {
        element.style.removeProperty("display");
      }

      if (state.hidingMethod === window.TopazContent.HIDING_METHODS.HIGHLIGHTING || state.flagged) {
        // Remove highlighting from individual element
        element.style.removeProperty("outline");
        element.style.removeProperty("outline-offset");
        element.style.removeProperty("box-shadow");
      }

      // Clear attributes
      element.removeAttribute(window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", ""));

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
   * @returns Hidden elements
   */
  public getHiddenElements(): HiddenElementInfo[] {
    const hiddenElements: HiddenElementInfo[] = [];
    const elements = document.querySelectorAll(
      `[${window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", "")}="${window.TopazContent.ELEMENT_STATES.HIDDEN}"]`,
    ) as NodeListOf<HTMLElement>;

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
   * Restore elements that were hidden by hideElements method
   * @param elements - Elements to restore (optional - if not provided, restores all hidden elements)
   * @returns Number of restored elements
   */
  public async restoreElements(elements: HTMLElement[] | null = null): Promise<number> {
    let elementsToRestore: HTMLElement[] = [];

    if (elements && Array.isArray(elements)) {
      elementsToRestore = elements;
    } else {
      const hiddenElements = document.querySelectorAll(
        `[${window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", "")}="${window.TopazContent.ELEMENT_STATES.HIDDEN}"]`,
      ) as NodeListOf<HTMLElement>;
      
      const flaggedElements = document.querySelectorAll(
        `[${window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", "")}="${window.TopazContent.ELEMENT_STATES.FLAGGED}"]`,
      ) as NodeListOf<HTMLElement>;
      
      elementsToRestore = [...Array.from(hiddenElements), ...Array.from(flaggedElements)];
      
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
      if (state.hidingMethod === window.TopazContent.HIDING_METHODS.HEIGHT || element.classList.contains(window.TopazContent.CSS_CLASSES.COLLAPSED)) {
        element.classList.remove(window.TopazContent.CSS_CLASSES.COLLAPSED);
        wasRestored = true;
      }

      if (state.hidingMethod === window.TopazContent.HIDING_METHODS.DISPLAY || element.style.display === "none") {
        element.style.removeProperty("display");
        wasRestored = true;
      }

      if (state.hidingMethod === window.TopazContent.HIDING_METHODS.HIGHLIGHTING || state.flagged) {
        // Remove highlighting from individual element
        element.style.removeProperty("outline");
        element.style.removeProperty("outline-offset");
        element.style.removeProperty("box-shadow");
        wasRestored = true;
      }

      // Clear state attributes
      if (element.hasAttribute(window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", ""))) {
        element.removeAttribute(window.TopazContent.DATA_ATTRIBUTES.STATE.replace("data-", ""));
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
   * @returns Number of restored elements
   */
  public async restoreAllElements(): Promise<number> {
    
    
    const restoredCount = await this.restoreElements();
    
    // Also clear all blurs
    const clearedBlursCount = this.clearAllBlurs();
    
    
    
    return restoredCount;
  }

  /**
   * Get element state from WeakMap
   * @param element - Element to get state for
   * @returns Element state
   */
  getElementState(element: HTMLElement): ElementStateData {
    return this.elementStates.get(element) || {};
  }

  /**
   * Set element state in WeakMap
   * @param element - Element to set state for
   * @param state - State object
   */
  private setElementState(element: HTMLElement, state: ElementStateData): void {
    this.elementStates.set(element, state);
  }

  /**
   * Destroy effects manager
   */
  public destroy(): void {
    this.restoreAllElements();
    this.elementStates = new WeakMap<HTMLElement, ElementStateData>();
  }
}

// Make ElementEffects available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.ElementEffects = ElementEffects;