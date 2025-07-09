/**
 * MutationProcessor - Processes DOM mutations and generates grid analysis data
 */
class MutationProcessor {
  constructor(gridManager, elementEffects) {
    this.gridManager = gridManager;
    this.elementEffects = elementEffects;
  }

  /**
   * Process grid mutations and return analysis data
   * @returns {Object} Processing result with grid structure and change status
   */
  processGridMutations() {
    console.time("🧠 TOPAZ MUTATION: Grid Algorithm");

    // Capture previous state
    const previousGrids = this.captureGridState();

    // Find new grids
    const newGrids = this.gridManager.findAllGridContainers();
    console.timeEnd("🧠 TOPAZ MUTATION: Grid Algorithm");

    const currentGrids = this.gridManager.getAllGrids();
    const gridStructure = [];

    // Process completely new grids
    const newGridData = this.processNewGrids(newGrids);
    gridStructure.push(...newGridData);

    // Process existing grids with changes (new children only, not text changes)
    const changedGridData = this.processChangedGrids(previousGrids, currentGrids);
    gridStructure.push(...changedGridData);

    // Create analysis data if there are changes
    const analysisData = this.createAnalysisData(gridStructure);

    return {
      gridStructure: analysisData,
      hasChanges: gridStructure.length > 0,
    };
  }

  /**
   * Capture current state of all grids
   * @returns {Array} Array of grid state snapshots
   */
  captureGridState() {
    return this.gridManager.getAllGrids().map((grid) => ({
      id: grid.id,
      element: grid.element,
      childrenData: new Map(
        grid.children.map((child) => [child.id, child.text]),
      ),
    }));
  }

  /**
   * Process completely new grids
   * @param {Array} newGrids - Array of new grid objects
   * @returns {Array} Array of grid data for analysis
   */
  processNewGrids(newGrids) {
    const gridData = [];

    for (const grid of newGrids) {
      // Apply blur effect to new grid children
      this.elementEffects.blurElements(grid.children);

      // Add to analysis data
      gridData.push({
        id: grid.id,
        gridText: grid.element.innerText,
        children: grid.children.map((child) => ({
          id: child.id,
          text: child.text,
        })),
      });
    }

    return gridData;
  }

  /**
   * Process existing grids for changes
   * @param {Array} previousGrids - Previous grid state
   * @param {Array} currentGrids - Current grid state
   * @returns {Array} Array of changed grid data for analysis
   */
  processChangedGrids(previousGrids, currentGrids) {
    const changedGridData = [];

    for (const previousGrid of previousGrids) {
      const currentGrid = currentGrids.find((g) => g.id === previousGrid.id);
      if (!currentGrid) continue;

      // Update grid children
      this.gridManager.updateGridChildren(currentGrid);

      // Find new and changed children (only new children, text changes disabled)
      const childrenToAnalyze = this.findChangedChildren(
        previousGrid.childrenData,
        currentGrid.children
      );

      if (childrenToAnalyze.length > 0) {
        // Apply blur effect to changed children
        this.elementEffects.blurElements(childrenToAnalyze);

        // Add to analysis data
        changedGridData.push({
          id: currentGrid.id,
          gridText: currentGrid.element.innerText,
          children: childrenToAnalyze.map((child) => ({
            id: child.id,
            text: child.text,
          })),
        });
      }
    }

    return changedGridData;
  }

  /**
   * Find new and changed children in a grid
   * @param {Map} previousChildrenData - Previous children data map
   * @param {Array} currentChildren - Current children array
   * @returns {Array} Array of children that need analysis
   */
  findChangedChildren(previousChildrenData, currentChildren) {
    const newChildren = currentChildren.filter(
      (child) => !previousChildrenData.has(child.id)
    );

    // TEMPORARILY DISABLED: Change detection for existing children
    // const changedChildren = currentChildren.filter(
    //   (child) =>
    //     previousChildrenData.has(child.id) &&
    //     previousChildrenData.get(child.id) !== child.text
    // );

    // return [...newChildren, ...changedChildren];
    return newChildren;
  }

  /**
   * Create analysis data structure
   * @param {Array} gridStructure - Array of grid data
   * @returns {Object|null} Analysis data or null if no changes
   */
  createAnalysisData(gridStructure) {
    if (gridStructure.length === 0) {
      return null;
    }

    return {
      timestamp: new Date().toISOString(),
      totalGrids: gridStructure.length,
      grids: gridStructure,
    };
  }

  /**
   * Get processing statistics
   * @returns {Object} Processing statistics
   */
  getProcessingStats() {
    return {
      totalGrids: this.gridManager.getAllGrids().length,
      timestamp: new Date().toISOString(),
    };
  }
}
