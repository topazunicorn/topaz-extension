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
          text: child.innerText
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
        gridText: grid.element.innerText,
        children: grid.children.map(child => ({
          id: child.id,
          text: child.text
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