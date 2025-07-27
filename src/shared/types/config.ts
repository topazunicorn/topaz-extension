/**
 * Configuration types for site-specific behavior
 * Handles platform-specific settings and content filtering rules
 */

export interface SiteConfig {
  urlPattern: string;
  tagsToIgnore: string[];
  tagsToCollapse?: string[];
  skipExtraction: boolean;
  hidingMethod: 'display' | 'height' | 'visibility';
}

export interface ConfigData {
  [siteName: string]: SiteConfig;
}