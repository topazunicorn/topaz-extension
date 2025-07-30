// src/content/ui/ElementEffects.ts

import { GridManager } from "../detection/GridManager";
import { HidingMethod } from "../../shared/types/config";
import { GridChild } from "../../shared/types/content"; // Reverted to import GridChild

type ElementId = string;

interface AffectedElementState {
  element: HTMLElement;
  method: HidingMethod | 'blur';
}

export class ElementEffects {
  private affectedElements: Map<ElementId, AffectedElementState>;
  
  private readonly BLUR_CSS_CLASS = 'topaz-element-blurred';
  private readonly METHOD_TO_CLASS: Record<HidingMethod, string> = {
    display: 'topaz-hidden-display',
    height: 'topaz-hidden-height',
    highlighting: 'topaz-highlighted-element',
  };

  constructor() {
    this.affectedElements = new Map();
  }

  public blurElements(children: GridChild[]): void { // Reverted to expect GridChild[]
    for (const child of children) {
      if (child.element && !this.affectedElements.has(child.id)) {
        child.element.classList.add(this.BLUR_CSS_CLASS);
        this.affectedElements.set(child.id, { element: child.element, method: 'blur' });
      }
    }
  }

  public unblurElements(elementIds: ElementId[]): void {
    for (const id of elementIds) {
      const state = this.affectedElements.get(id);
      if (state && state.method === 'blur') {
        state.element.classList.remove(this.BLUR_CSS_CLASS);
        this.affectedElements.delete(id);
      }
    }
  }

  public hideElementsByIds(elementIds: ElementId[], gridManager: GridManager, method: HidingMethod): number {
    let affectedCount = 0;
    const cssClass = this.METHOD_TO_CLASS[method];
    for (const id of elementIds) {
      const element = gridManager.getChildElementById(id);
      if (element) {
        element.classList.remove(this.BLUR_CSS_CLASS);
        element.classList.add(cssClass);
        this.affectedElements.set(id, { element, method });
        affectedCount++;
      }
    }
    return affectedCount;
  }
  
  public restoreAll(): void {
    for (const [id, state] of this.affectedElements.entries()) {
      if (document.body.contains(state.element)) {
        const classToRemove = state.method === 'blur'
            ? this.BLUR_CSS_CLASS
            : this.METHOD_TO_CLASS[state.method];
        state.element.classList.remove(classToRemove);
      }
    }
    this.affectedElements.clear();
  }

  public hideElementsBySelector(selectors: string[], method: HidingMethod): number {
    if (!selectors || selectors.length === 0) return 0;
    let affectedCount = 0;
    const cssClass = this.METHOD_TO_CLASS[method];
    const uniqueElementsToHide = new Set<HTMLElement>();
    for (const selector of selectors) {
      try {
        document.querySelectorAll<HTMLElement>(selector).forEach(el => uniqueElementsToHide.add(el));
      } catch (e) {
        console.warn(`ElementEffects: Invalid selector: "${selector}"`);
      }
    }
    for (const element of uniqueElementsToHide) {
      let elementId = element.dataset.topazCollapseId;
      if (!elementId) {
        elementId = `topaz-collapse-${Math.random().toString(36).substr(2, 9)}`;
        element.dataset.topazCollapseId = elementId;
      }
      if (this.affectedElements.has(elementId)) continue;
      element.classList.add(cssClass);
      this.affectedElements.set(elementId, { element, method });
      affectedCount++;
    }
    return affectedCount;
  }
}