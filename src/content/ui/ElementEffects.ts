// src/content/ui/ElementEffects.ts

import { GridChild } from "../../shared/types/content";
import { HidingMethod } from "../../shared/types/config";

const CSS_CLASSES = {
  BLURRED: 'topaz-element-blurred',
  COLLAPSED: 'topaz-collapsed-element'
};
const DATA_ATTRIBUTES = {
  BLUR_ID: "data-topaz-blur-id",
  STATE: "data-topaz-state"
};
const ELEMENT_STATES = {
  HIDDEN: "hidden",
  FLAGGED: "flagged"
};

interface ElementState {
  blurred?: boolean;
  blurId?: string;
  hidden?: boolean;
  hidingMethod?: HidingMethod;
  elementId?: string;
  flagged?: boolean; // Added for completeness from original
}

export class ElementEffects {
  private elementStates: WeakMap<HTMLElement, ElementState>;

  constructor() {
    this.elementStates = new WeakMap();
  }

  public blurElements(elements: GridChild[]): number {
    let successCount = 0;
    for (const { id, element } of elements) {
      if (!element || !document.body.contains(element) || element.classList.contains(CSS_CLASSES.BLURRED)) {
        continue;
      }
      element.classList.add(CSS_CLASSES.BLURRED);
      element.setAttribute(DATA_ATTRIBUTES.BLUR_ID, id);

      const state = this.getElementState(element);
      state.blurred = true;
      state.blurId = id;
      this.setElementState(element, state);
      successCount++;
    }
    return successCount;
  }
  
  public clearAllBlurs(): void {
    const blurredElements = document.querySelectorAll(`.${CSS_CLASSES.BLURRED}`);
    blurredElements.forEach(element => {
      element.classList.remove(CSS_CLASSES.BLURRED);
      element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);
      // Also update WeakMap state
      const state = this.getElementState(element as HTMLElement);
      delete state.blurred;
      delete state.blurId;
      this.setElementState(element as HTMLElement, state);
    });
  }

  public hideElements(elements: { id: string, element: HTMLElement }[], method: HidingMethod): number {
    let successCount = 0;
    for (const { id, element } of elements) {
      if (!element || !document.body.contains(element)) continue;
      
      // Unblur first
      element.classList.remove(CSS_CLASSES.BLURRED);
      element.removeAttribute(DATA_ATTRIBUTES.BLUR_ID);

      const state = this.getElementState(element);
      state.hidden = true;
      state.hidingMethod = method;
      state.elementId = id;
      element.setAttribute(DATA_ATTRIBUTES.STATE, ELEMENT_STATES.HIDDEN);

      switch (method) {
        case 'height':
          element.classList.add(CSS_CLASSES.COLLAPSED);
          break;
        case 'display':
          element.style.display = 'none';
          break;
        case 'highlighting':
          element.style.outline = "3px solid red";
          state.flagged = true; // Highlighting was for flagging
          element.setAttribute(DATA_ATTRIBUTES.STATE, ELEMENT_STATES.FLAGGED);
          break;
      }
      this.setElementState(element, state);
      successCount++;
    }
    return successCount;
  }
  
  public restoreAllElements(): void {
    const affectedElements = document.querySelectorAll(`[${DATA_ATTRIBUTES.STATE}]`);
    affectedElements.forEach(el => {
      const element = el as HTMLElement;
      const state = this.getElementState(element);
      
      if (state.hidingMethod === 'height') element.classList.remove(CSS_CLASSES.COLLAPSED);
      if (state.hidingMethod === 'display') element.style.display = '';
      if (state.hidingMethod === 'highlighting') element.style.outline = '';
      
      element.removeAttribute(DATA_ATTRIBUTES.STATE);
      this.elementStates.delete(element);
    });
    this.clearAllBlurs();
  }

  public getElementState(element: HTMLElement): ElementState {
    // Ensure a new object is created if one doesn't exist
    if (!this.elementStates.has(element)) {
      this.elementStates.set(element, {});
    }
    return this.elementStates.get(element)!;
  }
  
  private setElementState(element: HTMLElement, state: ElementState): void {
    this.elementStates.set(element, state);
  }
}