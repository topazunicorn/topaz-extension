import { GridStructure } from "./content.js";
export interface ApiRequest {
  gridStructure: GridStructure;
  url: string;
  whitelist: string[];
  blacklist: string[];
  visitorId: string;
}

export interface ApiResponse {
  success: boolean;
  data?: string[]; // Array of element IDs to hide
  error?: string;
}

// Error response from API server
export interface ApiErrorDetail {
  detail: string;
  status?: number;
}

// Generic API response wrapper for future endpoints
export interface BaseApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// Branded type for visitor ID to prevent mixing with regular strings
export type VisitorId = string & { __brand: 'VisitorId' };

// API endpoint paths
export enum ApiEndpoint {
  FETCH_DISTRACTING_CHUNKS = '/fetch_distracting_chunks',
  HEALTH_CHECK = '/health',
  FEEDBACK = '/feedback'
}

// Request configuration options
export interface RequestOptions {
  timeout?: number;
  retries?: number;
  headers?: Record<string, string>;
}

// Rate limiting information
export interface RateLimitInfo {
  remaining: number;
  resetTime: number;
  limit: number;
}

// API configuration
export interface ApiConfig {
  baseUrl: string;
  timeout: number;
  maxRetries: number;
  defaultHeaders: Record<string, string>;
}

// Request metadata for logging and debugging
export interface RequestMetadata {
  timestamp: number;
  endpoint: string;
  method: string;
  visitorId: VisitorId;
  requestId?: string;
}
