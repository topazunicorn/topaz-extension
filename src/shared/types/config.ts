// src/shared/types/config.ts

// Defines the possible methods for hiding an element.
export type HidingMethod = 'display' | 'height' | 'highlighting';

// Represents the configuration for a specific URL pattern.
export interface SiteConfig {
  urlPattern: string;
  tagsToIgnore: string[];
  tagsToCollapse?: string[]; // Optional
  skipExtraction: boolean;
  hidingMethod: HidingMethod;
}

// Represents the entire structure of the config.json file.
export type ConfigData = Record<string, SiteConfig>;