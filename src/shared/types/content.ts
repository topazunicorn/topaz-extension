/**
 * Content analysis and grid detection types
 * Used for social media content filtering and manipulation
 */

export interface GridChild {
  id: string;
  text: string;
  element?: HTMLElement;
}

export interface GridData {
  id: string;
  totalChildren: number;
  gridText: string;
  children: GridChild[];
}

export interface GridStructure {
  timestamp: string;
  totalGrids: number;
  grids: GridData[];
}