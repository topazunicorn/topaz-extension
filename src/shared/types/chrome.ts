/**
 * Chrome extension API types and browser-specific interfaces
 * Wraps and extends Chrome extension APIs with custom types
 */

export interface TabInfo {
  id: number;
  url?: string;
  active?: boolean;
  windowId?: number;
}

export interface ChromeStorageData {
  [key: string]: any;
}