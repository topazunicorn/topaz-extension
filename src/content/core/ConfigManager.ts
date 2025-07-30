// src/content/core/ConfigManager.ts

import { SiteConfig, ConfigData, HidingMethod } from '../../shared/types/config';

/**
 * Manages loading and applying site-specific configurations from a JSON file.
 * It determines which set of rules to apply based on the current page URL.
 */
export class ConfigManager {
  private configData: ConfigData | null = null;
  private activeConfig: SiteConfig | null = null;
  
  constructor() {}

  /**
   * Asynchronously loads the configuration data from the bundled config.json file.
   * This should be called once during initialization.
   */
  public async loadConfig(): Promise<void> {
    try {
      const configUrl = chrome.runtime.getURL('content/config.json');
      const response = await fetch(configUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch config.json: ${response.statusText}`);
      }
      this.configData = await response.json();
    } catch (error) {
      console.error("ConfigManager: Failed to load configuration.", error);
      this.configData = {}; // Prevent further errors
    }
  }

  /**
   * Sets the active configuration based on the provided URL.
   * It iterates through the loaded config data and finds the first pattern that matches.
   * @param url The current page URL.
   */
  public setActiveConfig(url: string): void {
    if (!this.configData) {
      console.warn("ConfigManager: Configuration not loaded, cannot set active config.");
      this.activeConfig = null;
      return;
    }
    
    // Find the first configuration whose regex pattern matches the current URL.
    for (const key in this.configData) {
      const config = this.configData[key];
      try {
        const pattern = new RegExp(config.urlPattern);
        if (pattern.test(url)) {
          this.activeConfig = config;
          console.log(`ConfigManager: Active config set to "${key}" for URL: ${url}`);
          return; // Stop after finding the first match
        }
      } catch (e) {
        console.error(`ConfigManager: Invalid regex pattern for config "${key}"`, e);
      }
    }
    
    // If no specific configuration matched, reset to null.
    this.activeConfig = null;
    console.log(`ConfigManager: No specific config found for URL: ${url}`);
  }

  /**
   * Gets the list of CSS selectors to ignore for the currently active configuration.
   * @returns An array of strings, or an empty array if no config is active.
   */
  public getTagsToIgnore(): string[] {
    return this.activeConfig ? this.activeConfig.tagsToIgnore : [];
  }

  /**
   * Gets the hiding method ('display', 'height', or 'highlighting') for the active config.
   * @returns The hiding method, or 'display' as a fallback.
   */
  public getHidingMethod(): HidingMethod {
    return this.activeConfig ? this.activeConfig.hidingMethod : 'display';
  }
}