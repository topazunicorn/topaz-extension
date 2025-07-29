import { GridStructure } from "./content.js";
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
