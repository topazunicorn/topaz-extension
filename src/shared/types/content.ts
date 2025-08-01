import { HidingMethod } from './core';
import { GridInstruction } from './api';

// Grid-related types
export interface GridStructure {
  timestamp: string;
  totalGrids: number;
  grids: GridData[];
}

export interface GridData {
  id: string;
  totalChildren: number;
  gridTag: string;
  children: GridChildData[];
}

export interface GridChildData {
  id: string;
  text: string;
  image?: string | null;
}

export interface Grid {
  id: string;
  element: HTMLElement;
  children: GridChild[];
}

export interface GridChild {
  id: string;
  element: HTMLElement;
  text: string;
  isHidden?: boolean;
  image?: string | null;
}

// GridInstruction is imported from api types

// Element tracking types
export interface ElementToBlur {
  id: string;
  element: HTMLElement;
}

export interface ElementToHide {
  id: string;
  element: HTMLElement;
}

export interface ElementState {
  blurred?: boolean;
  blurId?: string;
  hidden?: boolean;
  flagged?: boolean;
  hidingMethod?: HidingMethod;
  elementId?: string;
}

export interface HiddenElement {
  id: string;
  element?: HTMLElement;
  text: string;
}

// Configuration types
export interface SiteConfig {
  urlPattern: string;
  tagsToIgnore: string[];
  tagsToCollapse?: string[];
  skipExtraction: boolean;
  hidingMethod: HidingMethod;
}

export interface ContentConfig {
  tagsToIgnore: string[];
  tagsToCollapse: string[];
  skipExtraction: boolean;
  hidingMethod: HidingMethod;
  showBlockCounter: boolean;
}

// Fingerprint types
export interface FingerprintResult {
  processed: number;
  stored: number;
  duplicates: number;
  skipped: number;
}

export interface AutoDeleteResult {
  shouldDelete: boolean;
  reason: string;
  matchedFingerprint?: string;
  distance?: number;
}

export interface FingerprintStats {
  totalFingerprints: number;
  deletedFingerprints: number;
  hammingThreshold: number;
  shingleSize: number;
  minTextLength: number;
}

// DOM Mutation types
export interface MutationData {
  type: MutationRecordType;
  target: Node;
  addedNodes: Node[];
  removedNodes: Node[];
  previousSibling: Node | null;
  nextSibling: Node | null;
  attributeName: string | null;
  attributeNamespace: string | null;
  oldValue: string | null;
}

export interface DOMEventData {
  mutations: MutationData[];
  timestamp: number;
}

// Analysis tracking
export interface AnalyzedElement {
  id: string;
  element: HTMLElement;
  wasHidden: boolean;
}

// Message payloads for content-specific messages
export interface AnalyzeGridStructureMessage {
  type: 'ANALYZE_GRID_STRUCTURE';
  gridStructure: GridStructure;
}

export interface HideGridChildrenMessage {
  type: 'HIDE_GRID_CHILDREN';
  gridInstructions: GridInstruction[];
  totalFlaggedCount?: number;
}

export interface EnableMessage {
  type: 'ENABLE';
  config?: ContentConfig;
}

export interface DisableMessage {
  type: 'DISABLE';
  revive?: boolean;
}

export interface ErrorMessage {
  type: 'ERROR';
  errorMessage: string;
  errorType?: string;
}

export interface UrlChangedMessage {
  type: 'URL_CHANGED';
  url: string;
}

export interface UnhideElementMessage {
  type: 'UNHIDE_ELEMENT';
  elementId: string;
}

export interface RestoreAllElementsMessage {
  type: 'RESTORE_ALL_ELEMENTS';
}

export interface GetHiddenElementsMessage {
  type: 'GET_HIDDEN_ELEMENTS';
}

export interface ContentBlockedMessage {
  type: 'CONTENT_BLOCKED';
  blockedCount: number;
  currentUrl: string;
}

export interface GridChildrenBlockedMessage {
  type: 'GRID_CHILDREN_BLOCKED';
  count: number;
  url: string;
}

// Response types for content script internal responses
export interface ContentMessageResponse {
  success: boolean;
  message?: string;
  timestamp?: string;
  url?: string;
  markedCount?: number;
  elementId?: string;
  hiddenElements?: HiddenElement[];
  count?: number;
  restoredCount?: number;
}