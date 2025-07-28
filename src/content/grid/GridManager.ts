// @ts-nocheck - Chrome extension content script using global objects

interface GridChildObject {
  id: string;
  element: Element;
  text: string;
  isHidden?: boolean;
}

interface ElementWithId {
  id: string;
  element: HTMLElement;
}

interface HiddenElementInfo {
  id: string;
  text: string;
}

interface ChildSearchResult {
  grid: GridObject;
  child: GridChildObject;
}

interface GridStructure {
  timestamp: string;
  totalGrids: number;
  grids: GridData[];
}

interface GridInstruction {
  [gridId: string]: string[];
}

class GridManager {
  private grids: GridObject[];
  private gridIndex: number;
  private gridDetector: GridDetector;

  constructor() {
    this.grids = [];
    this.gridIndex = 0;
    this.gridDetector = new window.TopazContent.GridDetector();
  }

  setTagsToIgnore(tags: string[]): void {
    this.gridDetector.setTagsToIgnore(tags);
  }

  findAllGridContainers(): GridObject[] {
    const startTime = performance.now();
    const gridElements = this.gridDetector.findAllGridContainers();
    const endTime = performance.now();
    
    const newGrids: GridObject[] = [];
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
  
  private addGrid(gridElement: Element): GridObject | null {
    if (!gridElement || !gridElement.nodeType) {
      return null;
    }

    const existingGrid = this.grids.find(g => g.element === gridElement);
    if (existingGrid) {
      return existingGrid;
    }

    const gridId = `g${++this.gridIndex}`;
    const gridObject: GridObject = {
      id: gridId,
      element: gridElement,
      children: []
    };

    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);

    return gridObject;
  }

  updateGridChildren(gridObject: GridObject): boolean {
    if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
      return false;
    }

    const validChildren = this.gridDetector.getValidGridChildren(gridObject.element);

    if (!gridObject.children) {
      gridObject.children = [];
    }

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
        const childObject: GridChildObject = {
          id: childId,
          element: child,
          text: child.textContent || ''
        };
        gridObject.children.push(childObject);
      }
    });

    return true;
  }

  private getGridByElement(element: Element): GridObject | undefined {
    return this.grids.find(g => g.element === element);
  }

  getGridById(id: string): GridObject | undefined {
    return this.grids.find(g => g.id === id);
  }

  getAllGrids(): GridObject[] {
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
        gridText: grid.element.textContent || '',
        children: grid.children.map(child => ({
          id: child.id,
          text: child.text
        }))
      };
      gridStructure.grids.push(gridData);
    }

    return gridStructure;
  }

  getElementsToBlur(): ElementWithId[] {
    const elements: ElementWithId[] = [];
    
    for (const grid of this.grids) {
      for (const child of grid.children) {
        if (!child.isHidden && child.element && document.contains(child.element)) {
          elements.push({
            id: child.id,
            element: child.element as HTMLElement
          });
        }
      }
    }
    
    return elements;
  }

  getElementsToHide(gridInstructions: GridInstruction[]): ElementWithId[] {
    const elements: ElementWithId[] = [];
    
    for (const instructionObj of gridInstructions) {
      for (const [gridId, childIdsToHide] of Object.entries(instructionObj)) {
        const grid = this.getGridById(gridId);
        if (!grid) continue;

        for (const childId of childIdsToHide) {
          const child = grid.children.find(c => c.id === childId);
          if (child && child.element && document.contains(child.element)) {
            elements.push({
              id: child.id,
              element: child.element as HTMLElement
            });
            child.isHidden = true;
          }
        }
      }
    }
    
    return elements;
  }

  getHiddenElements(): HiddenElementInfo[] {
    const hiddenElements: HiddenElementInfo[] = [];

    for (const grid of this.grids) {
      const hiddenChildren = grid.children.filter(child => child.isHidden);
      hiddenElements.push(...hiddenChildren.map(child => ({
        id: child.id,
        text: child.text
      })));
    }

    return hiddenElements;
  }

  findChildById(elementId: string): ChildSearchResult | null {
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

// Make GridManager available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.GridManager = GridManager;
