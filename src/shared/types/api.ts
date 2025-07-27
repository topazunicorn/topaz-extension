/**
 * API communication types for backend integration
 * Handles requests and responses to the Topaz backend service
 */

import type { GridStructure } from './content.js';

export interface ApiRequest {
  gridStructure: GridStructure;
  url: string;
  whitelistTags: string[];
  blacklistTags: string[];
}

export interface ApiResponse {
  success: boolean;
  data?: any[];
  error?: string;
}