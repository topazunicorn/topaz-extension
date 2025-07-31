import { EventBus } from './EventBus';
import { EVENTS, HIDING_METHODS } from '../../shared/constants';
import { SiteConfig, ContentConfig } from '../../shared/types/content';
import { HidingMethod } from '../../shared/types/core';

export class ConfigManager {
  private eventBus: EventBus;
  private config: ContentConfig;
  private siteConfigs: Record<string, SiteConfig> = {};

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.config = this.getDefaultConfig();
  }

  /**
   * Get default configuration
   */
  private getDefaultConfig(): ContentConfig {
    return {
      tagsToIgnore: [],
      tagsToCollapse: [],
      skipExtraction: true,
      hidingMethod: HIDING_METHODS.DISPLAY as HidingMethod,
      showBlockCounter: true
    };
  }

  async setConfigFromUrl(url: string): Promise<void> {
    try {
      await this.loadConfig();
      
      let matchedConfig: SiteConfig | null = null;
      let matchedSiteName: string | null = null;
      
      for (const [siteName, siteConfig] of Object.entries(this.siteConfigs)) {
        if (siteConfig.urlPattern) {
          try {
            const pattern = new RegExp(siteConfig.urlPattern);
            const matches = pattern.test(url);
            if (matches) {
              matchedConfig = siteConfig;
              matchedSiteName = siteName;
              break;
            }
          } catch (regexError) {
            // Invalid regex, skip this config
          }
        }
      }
      
      if (matchedConfig) {
        this.applyConfig(matchedConfig);
        return;
      }
      
      // No specific config found, use defaults
      this.resetToDefaults();
    } catch (error) {
      this.resetToDefaults();
      throw error;
    }
  }

  /**
   * Apply configuration
   */
  private applyConfig(config: Partial<SiteConfig>): void {
    if (!config || typeof config !== 'object') {
      return;
    }
    
    // Map SiteConfig to ContentConfig
    const contentConfig: Partial<ContentConfig> = {
      tagsToIgnore: config.tagsToIgnore,
      tagsToCollapse: config.tagsToCollapse,
      skipExtraction: config.skipExtraction,
      hidingMethod: config.hidingMethod,
    };
    
    this.config = { ...this.config, ...contentConfig };
    this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
  }

  resetConfig(): void {
    const oldConfig = { ...this.config };
    this.config = this.getDefaultConfig();
    
    if (JSON.stringify(oldConfig) !== JSON.stringify(this.config)) {
      this.eventBus.emit(EVENTS.CONFIG_RESET, this.config);
    }
  }

  getConfig(): ContentConfig {
    return { ...this.config };
  }

  /**
   * Get tags to ignore
   */
  getTagsToIgnore(): string[] {
    return [...this.config.tagsToIgnore];
  }

  /**
   * Get tags to collapse
   */
  getTagsToCollapse(): string[] {
    return Array.isArray(this.config.tagsToCollapse) ? [...this.config.tagsToCollapse] : [];
  }

  /**
   * Check if extraction should be skipped
   */
  shouldSkipExtraction(): boolean {
    return this.config.skipExtraction;
  }

  /**
   * Get hiding method
   */
  getHidingMethod(): HidingMethod {
    return this.config.hidingMethod;
  }

  /**
   * Check if block counter should be shown
   */
  getShowBlockCounter(): boolean {
    return this.config.showBlockCounter !== false;
  }

  /**
   * Update specific config property
   */
  updateConfigProperty<K extends keyof ContentConfig>(key: K, value: ContentConfig[K]): void {
    if (key in this.config) {
      const oldValue = this.config[key];
      this.config[key] = value;
      
      if (oldValue !== value) {
        this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
      }
    }
  }

  destroy(): void {
    this.resetConfig();
  }

  private async loadConfig(): Promise<Record<string, SiteConfig>> {
    try {
      const configUrl = chrome.runtime.getURL('content/config.json');
      const response = await fetch(configUrl);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const config = await response.json();
      this.siteConfigs = config;
      
      return config;
    } catch (error) {
      this.siteConfigs = {};
      throw error;
    }
  }

  private resetToDefaults(): void {
    this.resetConfig();
  }
}