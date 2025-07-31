// src/content/detection/GridManager.ts

import { GridChild, GridData, GridStructure } from "../../shared/types/content";
import { GridDetector } from "./GridDetector";

interface GridObject {
  id: string;
  element: HTMLElement;
  children: GridChild[];
}

export class GridManager {
  private grids: GridObject[];
  private gridIndex: number;
  private gridDetector: GridDetector;

  constructor() {
    this.grids = [];
    this.gridIndex = 0;
    this.gridDetector = new GridDetector();
  }

  public setTagsToIgnore(tags: string[]): void {
    this.gridDetector.setTagsToIgnore(tags);
  }

  public findAllGridContainers(): GridObject[] {
    const gridElements = this.gridDetector.findAllGridContainers();
    const newGrids: GridObject[] = [];
    for (const gridElement of gridElements) {
      let existingGrid = this.grids.find(g => g.element === gridElement);
      if (existingGrid) {
        this.updateGridChildren(existingGrid);
      } else {
        const newGrid = this.addGrid(gridElement);
        if (newGrid) newGrids.push(newGrid);
      }
    }
    return newGrids;
  }

  private addGrid(gridElement: HTMLElement): GridObject {
    const gridId = `g${++this.gridIndex}`;
    const gridObject: GridObject = { id: gridId, element: gridElement, children: [] };
    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);
    return gridObject;
  }

  public updateGridChildren(grid: GridObject): void {
    const validChildren = this.gridDetector.getValidGridChildren(grid.element);
    let maxIndex = grid.children.reduce((max, child) => {
      const match = child.id.match(/c(\d+)$/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, -1);
    let nextIndex = maxIndex + 1;

    for (const childElement of validChildren) {
      if (!grid.children.some(c => c.element === childElement)) {
        const childId = `${grid.id}c${nextIndex++}`;
        const childObject: GridChild = {
          id: childId,
          element: childElement,
          text: childElement.innerText || '', // Caches text like the original
        };
        grid.children.push(childObject);
      }
    }
  }
  
  public getAllGrids(): GridObject[] {
    return this.grids;
  }

  public getGridById(id: string): GridObject | undefined {
    return this.grids.find(g => g.id === id);
  }

  public getElementsToBlur(): GridChild[] {
    const elements: GridChild[] = [];
    for (const grid of this.grids) {
      for (const child of grid.children) {
        // Use a type assertion here because isHidden is a runtime property we add.
        if (!(child as any).isHidden && child.element && document.body.contains(child.element)) {
          elements.push(child);
        }
      }
    }
    return elements;
  }

  public getElementsToHide(gridInstructions: any[]): {id: string, element: HTMLElement}[] {
    const elements: {id: string, element: HTMLElement}[] = [];
    for (const instruction of gridInstructions) {
      for (const [gridId, childIds] of Object.entries(instruction)) {
        const grid = this.getGridById(gridId as string);
        if (!grid) continue;
        for (const childId of childIds as string[]) {
          const child = grid.children.find(c => c.id === childId);
          if (child && child.element) {
            elements.push({ id: child.id, element: child.element });
            (child as any).isHidden = true; // Add runtime property
          }
        }
      }
    }
    return elements;
  }

  public packageGridsForAnalysis(gridsToPackage: GridObject[]): GridStructure {
    const gridDataItems: GridData[] = gridsToPackage.map(grid => ({
      id: grid.id,
      children: grid.children.map(child => ({
        id: child.id,
        text: child.text,
      })),
    }));
    return { grids: gridDataItems };
  }

  public reset(): void {
    this.grids = [];
    this.gridIndex = 0;
  }
}