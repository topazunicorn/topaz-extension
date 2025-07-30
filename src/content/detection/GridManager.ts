// src/content/detection/GridManager.ts

import { GridChild, GridData, GridStructure } from "../../shared/types/content";
import { GridDetector } from "./GridDetector";

// Represents a grid container and its tracked children in memory.
interface GridObject {
  id: string;
  element: HTMLElement;
  children: GridChild[];
}

export class GridManager {
  private grids: GridObject[];
  private gridIndex: number;
  private gridDetector: GridDetector;

  constructor(gridDetector: GridDetector) {
    this.grids = [];
    this.gridIndex = 0;
    this.gridDetector = gridDetector;
  }

  /**
   * Scans the DOM for grid containers, updating existing ones with new children
   * and adding any newly discovered containers to the internal tracking list.
   */
  public updateAndDiscoverGrids(): void {
    const gridElements = this.gridDetector.findAllGridContainers();
    for (const gridElement of gridElements) {
      const existingGrid = this.grids.find(g => g.element === gridElement);
      if (existingGrid) {
        this.updateGridChildren(existingGrid);
      } else {
        this.addGrid(gridElement);
      }
    }
  }

  /**
   * Returns the complete list of all grids currently being tracked by the manager.
   * @returns An array of all tracked GridObjects.
   */
  public getAllTrackedGrids(): GridObject[] {
    return this.grids;
  }

  /**
   * Packages a given set of grid objects into the standardized GridStructure format.
   * @returns A GridStructure object ready to be sent for analysis.
   */
  public packageGridsForAnalysis(gridsToPackage: GridObject[]): GridStructure {
    const gridDataItems: GridData[] = gridsToPackage.map(grid => ({
      id: grid.id,
      children: grid.children.map(child => ({
        id: child.id,
        // The text is already cached on the child object.
        text: child.text || '',
      })),
    }));
    return { grids: gridDataItems };
  }
  
  /**
   * Finds and returns a specific child HTMLElement given its unique ID.
   * @param elementId The ID of the element to find.
   * @returns The HTMLElement if found, otherwise null.
   */
  public getChildElementById(elementId: string): HTMLElement | null {
    for (const grid of this.grids) {
      const foundChild = grid.children.find(child => child.id === elementId);
      if (foundChild && foundChild.element) {
        return foundChild.element;
      }
    }
    return null;
  }

  private addGrid(gridElement: HTMLElement): void {
    const gridId = `g${++this.gridIndex}`;
    const gridObject: GridObject = {
      id: gridId,
      element: gridElement,
      children: []
    };
    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);
  }

  private updateGridChildren(grid: GridObject): void {
    const validChildrenElements = this.gridDetector.getValidGridChildren(grid.element);
    let maxChildIndex = grid.children.reduce((max, child) => {
        const match = child.id.match(/c(\d+)$/);
        return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, -1);

    for (const childElement of validChildrenElements) {
      const isAlreadyTracked = grid.children.some(c => c.element === childElement);
      if (!isAlreadyTracked) {
        maxChildIndex++;
        // Revert to the original GridChild type, which includes the 'text' property.
        const childObject: GridChild = {
          id: `${grid.id}c${maxChildIndex}`,
          element: childElement,
          text: childElement.innerText || '' // Cache the text at time of discovery
        };
        grid.children.push(childObject);
      }
    }
  }
}