import EventBus from './EventBus.js';
import { HIDING_METHODS, EVENTS } from '../utils/constants.js';
import type { SiteConfig, ConfigData } from '../../shared/types/config.js';

interface DefaultConfig {
  tagsToIgnore: string[];
  skipExtraction: boolean;
  hidingMethod: string;
  showBlockCounter: boolean;
  tagsToCollapse?: string[];
}

class ConfigManager {
  private eventBus: EventBus;
  private config: DefaultConfig;
  private siteConfigs: Record<string, SiteConfig> = {};

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.config = this.getDefaultConfig();
  }

  /**
   * Get default configuration
   */
  private getDefaultConfig(): DefaultConfig {
    return {
      tagsToIgnore: [],
      skipExtraction: true,
      hidingMethod: HIDING_METHODS.DISPLAY,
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
            // Invalid regex pattern, continue to next config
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
  private applyConfig(config: Partial<DefaultConfig>): void {
    if (!config || typeof config !== 'object') {
      return;
    }
    
    this.config = { ...this.config, ...config };
    this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
  }

  resetConfig(): void {
    const oldConfig = { ...this.config };
    this.config = this.getDefaultConfig();
    
    if (JSON.stringify(oldConfig) !== JSON.stringify(this.config)) {
      this.eventBus.emit(EVENTS.CONFIG_RESET, this.config);
    }
  }

  getConfig(): DefaultConfig {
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
    const result = this.config.skipExtraction;
    return result;
  }

  /**
   * Get hiding method
   */
  getHidingMethod(): string {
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
  updateConfigProperty(key: keyof DefaultConfig, value: any): void {
    if (key in this.config) {
      const oldValue = this.config[key];
      // @ts-ignore - Dynamic property assignment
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
      
      const config: Record<string, SiteConfig> = await response.json();
      
      this.siteConfigs = config; // The config.json has site configs at root level
      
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

export default ConfigManager;
