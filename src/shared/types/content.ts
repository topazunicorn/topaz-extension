export interface GridChild {
  id: string;
  text: string;
  element?: HTMLElement;
}
export interface GridData {
  id: string;
  children: GridChild[];
}
export interface GridStructure {
  grids: GridData[];
}
