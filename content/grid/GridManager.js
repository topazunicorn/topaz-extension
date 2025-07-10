/**
 * Manages grid state and coordinates grid operations
 */
class GridManager {
  constructor() {
    this.grids = [];
    this.gridIndex = 0;
    this.gridDetector = new GridDetector();
  }

  /**
   * Set tags to ignore
   * @param {Array<string>} tags - Tag names to ignore
   */
  setTagsToIgnore(tags) {
    this.gridDetector.setTagsToIgnore(tags);
  }

  /**
   * Find and register all grid containers
   * @returns {Array<Object>} New grids found
   */
  findAllGridContainers() {
    const gridElements = this.gridDetector.findAllGridContainers();
    const newGrids = [];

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
  
  /**
   * Add a new grid
   * @param {HTMLElement} gridElement - Grid element
   * @returns {Object|null} Grid object or null
   */
  addGrid(gridElement) {
    if (!gridElement || !gridElement.nodeType) {
      return null;
    }

    // Check if already exists
    const existingGrid = this.grids.find(g => g.element === gridElement);
    if (existingGrid) {
      return existingGrid;
    }

    const gridId = `g${++this.gridIndex}`;
    const gridObject = {
      id: gridId,
      element: gridElement,
      children: []
    };

    // Get initial children
    this.updateGridChildren(gridObject);
    this.grids.push(gridObject);

    return gridObject;
  }

  /**
   * Update children of a grid
   * @param {Object} gridObject - Grid object
   * @returns {boolean} Success status
   */
  updateGridChildren(gridObject) {
    if (!gridObject || !gridObject.element || !document.contains(gridObject.element)) {
      return false;
    }

    // Get current valid children from DOM
    const validChildren = this.gridDetector.getValidGridChildren(gridObject.element);

    // If no existing children, initialize
    if (!gridObject.children) {
      gridObject.children = [];
    }

    // Find max existing index for ID generation
    let maxIndex = -1;
    gridObject.children.forEach(child => {
      const indexMatch = child.id.match(/c(\d+)$/);
      if (indexMatch) {
        const index = parseInt(indexMatch[1]);
        if (index > maxIndex) maxIndex = index;
      }
    });
    let nextIndex = maxIndex + 1;

    // Add new children that aren't already tracked
    validChildren.forEach(child => {
      const isAlreadyTracked = gridObject.children.some(c => c.element === child);
      if (!isAlreadyTracked) {
        const childId = `${gridObject.id}c${nextIndex++}`;
        const childObject = {
          id: childId,
          element: child,
          text: child.innerText
        };
        // New children start with isHidden undefined/false
        gridObject.children.push(childObject);
      }
    });

    return true;
  }

  /**
   * Get grid by element
   * @param {HTMLElement} element - Grid element
   * @returns {Object|undefined} Grid object
   */
  getGridByElement(element) {
    return this.grids.find(g => g.element === element);
  }

  /**
   * Get grid by ID
   * @param {string} id - Grid ID
   * @returns {Object|undefined} Grid object
   */
  getGridById(id) {
    return this.grids.find(g => g.id === id);
  }

  /**
   * Get all grids
   * @returns {Array<Object>} All grids
   */
  getAllGrids() {
    return this.grids;
  }

  /**
   * Get grid structure as JSON
   * @returns {Object} Grid structure
   */
  getGridJSON() {
    const gridStructure = {
      timestamp: new Date().toISOString(),
      totalGrids: this.grids.length,
      grids: []
    };

    for (const grid of this.grids) {
      const gridData = {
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

  /**
   * Get elements to blur
   * @returns {Array<{id: string, element: HTMLElement}>} Elements to blur
   */
  getElementsToBlur() {
    const elements = [];
    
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

  /**
   * Get elements to hide based on instructions
   * @param {Array<Object>} gridInstructions - Instructions for hiding
   * @returns {Array<{id: string, element: HTMLElement}>} Elements to hide
   */
  getElementsToHide(gridInstructions) {
    const elements = [];
    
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
            // Mark as hidden in state
            child.isHidden = true;
          }
        }
      }
    }
    
    return elements;
  }

  /**
   * Get hidden elements
   * @returns {Array<{id: string, text: string}>} Hidden elements
   */
  getHiddenElements() {
    const hiddenElements = [];

    for (const grid of this.grids) {
      const hiddenChildren = grid.children.filter(child => child.isHidden);
      hiddenElements.push(...hiddenChildren.map(child => ({
        id: child.id,
        text: child.text
      })));
    }

    return hiddenElements;
  }

  /**
   * Find child element by ID
   * @param {string} elementId - Element ID
   * @returns {{grid: Object, child: Object}|null} Grid and child or null
   */
  findChildById(elementId) {
    for (const grid of this.grids) {
      const child = grid.children.find(c => c.id === elementId);
      if (child) {
        return { grid, child };
      }
    }
    return null;
  }

  /**
   * Reset all grids
   */
  reset() {
    this.grids = [];
    this.gridIndex = 0;
  }

  /**
   * Destroy grid manager
   */
  destroy() {
    this.reset();
  }
} 