import { GridDetector } from './GridDetector';
import { Grid, GridChild, GridStructure, GridData, ElementToBlur, ElementToHide, HiddenElement } from '../../shared/types/content';
import { GridInstruction } from '../../shared/types/api';

export class GridManager {
  private grids: Grid[] = [];
  private gridIndex: number = 0;
  private gridDetector: GridDetector;

  constructor() {
    this.gridDetector = new GridDetector();
  }

  /**
   * Finds the best CSS selector for a given DOM element, prioritizing data-* and aria-* attributes.
   * @param {Element} element The DOM element for which to find a selector.
   * @returns {string} The best CSS selector for the element.
   */
  public getBestAccessibilitySelector(element: Element): string {
    if (!(element instanceof Element)) {
      throw new Error('Invalid input: The provided input is not a DOM element.');
    }

    const ACCESSIBILITY_ATTRS = [
      'data-',
      'aria-',
      'role',
      'alt',
      'title',
      'for'
    ];

    /**
     * Checks if a given selector uniquely identifies an element in the document.
     * @param {string} selector The CSS selector to test.
     * @returns {boolean} True if the selector is unique, otherwise false.
     */
    const isUnique = (selector: string): boolean => {
      try {
        return document.querySelectorAll(selector).length === 1;
      } catch (e) {
        return false;
      }
    };

    /**
     * Escapes special characters in a string for use in a CSS selector value.
     * @param {string} value The string to escape.
     * @returns {string} The escaped string.
     */
    const escapeCssValue = (value: string): string => {
      return CSS.escape(value);
    };


    // 1. Prefer a unique ID
    if ((element as HTMLElement).id) {
      const idSelector = `#${escapeCssValue((element as HTMLElement).id)}`;
      if (isUnique(idSelector)) {
        return idSelector;
      }
    }

    const tagName = element.tagName.toLowerCase();
    const attributes = Array.from(element.attributes);

    const preferredAttributes = attributes.filter(attr => {
      return ACCESSIBILITY_ATTRS.some(prefix => attr.name.startsWith(prefix));
    });

    // 2. Try a single preferred attribute
    for (const attr of preferredAttributes) {
      const attrSelector = `[${attr.name}="${escapeCssValue(attr.value)}"]`;
      if (isUnique(`${tagName}${attrSelector}`)) {
        return `${tagName}${attrSelector}`;
      }
    }

    // 3. Try a combination of preferred attributes
    if (preferredAttributes.length > 1) {
      const combinedAttrs = preferredAttributes.map(attr => `[${attr.name}="${escapeCssValue(attr.value)}"]`).join('');
      const combinedSelector = tagName + combinedAttrs;
      if (isUnique(combinedSelector)) {
        return combinedSelector;
      }
    }


    // 4. Traverse up the DOM tree
    let selector = '';
    let currentElement: Element | null = element;

    while (currentElement && currentElement.nodeType === Node.ELEMENT_NODE) {
      let elementSelector = currentElement.tagName.toLowerCase();
      const currentPreferredAttributes = Array.from(currentElement.attributes).filter(attr => {
          return ACCESSIBILITY_ATTRS.some(prefix => attr.name.startsWith(prefix));
      });

      if ((currentElement as HTMLElement).id) {
          elementSelector = `#${escapeCssValue((currentElement as HTMLElement).id)}`;
      } else if (currentPreferredAttributes.length > 0) {
          elementSelector += currentPreferredAttributes.map(attr => `[${attr.name}="${escapeCssValue(attr.value)}"]`).join('');
      } else {
          let sibling: Element | null = currentElement;
          let nth = 1;
          while ((sibling = sibling.previousElementSibling)) {
              if (sibling.tagName === currentElement.tagName) {
                  nth++;
              }
          }
          if (nth > 1) {
              elementSelector += `:nth-of-type(${nth})`;
          }
      }
      
      selector = selector ? `${elementSelector} > ${selector}` : elementSelector;

      if (isUnique(selector)) {
          return selector;
      }
      currentElement = currentElement.parentElement;
    }

    // 5. Fallback to a basic tag and nth-of-type selector
    let fallbackSelector = tagName;
    let sibling: Element | null = element;
    let nth = 1;
    while ((sibling = sibling.previousElementSibling)) {
      if (sibling.tagName === element.tagName) {
          nth++;
      }
    }
    if (nth > 1) {
      fallbackSelector += `:nth-of-type(${nth})`;
    }
    
    if (isUnique(fallbackSelector)){
        return fallbackSelector;
    }
    
    // Return the most specific selector found, even if not unique
    return selector;
  }

  setTagsToIgnore(tags: string[]): void {
    this.gridDetector.setTagsToIgnore(tags);
  }

  findAllGridContainers(): Grid[] {
    const startTime = performance.now();
    const gridElements = this.gridDetector.findAllGridContainers();
    const endTime = performance.now();
    
    const newGrids: Grid[] = [];
    for (const gridElement of gridElements) {
      let existingGrid = this.getGridByElement(gridElement);
      if (existingGrid) {
        this.updateGridChildren(existingGrid);
      } else {
        const newGrid = this.addGrid(gridElement);
        if (newGrid) {
          newGrids.push(newGrid);
        }
      }
    }
    return newGrids;
  }
  
  private addGrid(gridElement: HTMLElement): Grid | null {
    if (!gridElement || !gridElement.nodeType) {
      return null;
    }

    const existingGrid = this.grids.find(g => g.element === gridElement);
    if (existingGrid) {
      return existingGrid;
    }

    const gridId = `g${++this.gridIndex}`;
    const gridObject: Grid = {
      id: gridId,
      element: gridElement,
      children: []
    };

    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);

    return gridObject;
  }

  updateGridChildren(gridObject: Grid): boolean {
    if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
      return false;
    }

    const validChildren = this.gridDetector.getValidGridChildren(gridObject.element);

    if (!gridObject.children) {
      gridObject.children = [];
    }

    // Find the highest index among existing children
    let maxIndex = -1;
    gridObject.children.forEach(child => {
      const indexMatch = child.id.match(/c(\d+)$/);
      if (indexMatch) {
        const index = parseInt(indexMatch[1]);
        if (index > maxIndex) maxIndex = index;
      }
    });
    let nextIndex = maxIndex + 1;
  
    validChildren.forEach(child => {
      const isAlreadyTracked = gridObject.children.some(c => c.element === child);
      if (!isAlreadyTracked) {
        const childId = `${gridObject.id}c${nextIndex++}`;
        const childObject: GridChild = {
          id: childId,
          element: child,
          text: child.innerText,
          image: (child as any).image || null
        };
        gridObject.children.push(childObject);
      }
    });

    return true;
  }

  getGridByElement(element: HTMLElement): Grid | undefined {
    return this.grids.find(g => g.element === element);
  }

  getGridById(id: string): Grid | undefined {
    return this.grids.find(g => g.id === id);
  }

  getAllGrids(): Grid[] {
    return this.grids;
  }

  getGridJSON(): GridStructure {
    const gridStructure: GridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: this.grids.length,
      grids: []
    };

    for (const grid of this.grids) {
      const gridData: GridData = {
        id: grid.id,
        totalChildren: grid.children.length,
        gridTag: this.getBestAccessibilitySelector(grid.element),
        children: grid.children.map(child => ({
          id: child.id,
          text: child.text,
          image: child.image
        }))
      };
      gridStructure.grids.push(gridData);
    }

    return gridStructure;
  }

  getElementsToBlur(): ElementToBlur[] {
    const elements: ElementToBlur[] = [];
    
    for (const grid of this.grids) {
      for (const child of grid.children) {
        if (!child.isHidden && child.element && document.contains(child.element)) {
          elements.push({
            id: child.id,
            element: child.element
          });
        }
      }
    }
    
    return elements;
  }

  getElementsToHide(gridInstructions: GridInstruction[]): ElementToHide[] {
    const elements: ElementToHide[] = [];
    
    for (const instructionObj of gridInstructions) {
      for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
        const grid = this.getGridById(gridId);
        if (!grid) continue;

        for (const childId of childIdsToHide) {
          const child = grid.children.find(c => c.id === childId);
          if (child && child.element && document.contains(child.element)) {
            elements.push({
              id: child.id,
              element: child.element
            });
            child.isHidden = true;
          }
        }
      }
    }
    
    return elements;
  }

  getHiddenElements(): HiddenElement[] {
    const hiddenElements: HiddenElement[] = [];

    for (const grid of this.grids) {
      const hiddenChildren = grid.children.filter(child => child.isHidden);
      hiddenElements.push(...hiddenChildren.map(child => ({
        id: child.id,
        text: child.text
      })));
    }

    return hiddenElements;
  }

  findChildById(elementId: string): { grid: Grid; child: GridChild } | null {
    for (const grid of this.grids) {
      const child = grid.children.find(c => c.id === elementId);
      if (child) {
        return { grid, child };
      }
    }
    return null;
  }

  reset(): void {
    this.grids = [];
    this.gridIndex = 0;
  }

  destroy(): void {
    this.reset();
  }
}