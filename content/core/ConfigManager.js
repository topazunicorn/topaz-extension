class ConfigManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.config = this.getDefaultConfig();
  }

  /**
   * Get default configuration
   * @returns {Object} Default config
   */
  getDefaultConfig() {
    return {
      tagsToIgnore: [],
      tagsToCollapse: [],
      command: null,
      skipExtraction: false,
      hidingMethod: HIDING_METHODS.DISPLAY
    };
  }

  /**
   * Set configuration from URL - loads the correct config from config.json based on URL patterns
   * @param {string} url - URL to match against patterns and apply config for
   * @returns {Promise<boolean>} Success status
   */
  async setConfigFromUrl(url) {
    try {
      console.log('🧠 TOPAZ ConfigManager 🔍 Processing URL for config:', url);
      
      await this.loadConfig();
      
      console.log('🧠 TOPAZ ConfigManager 📋 Available site configs:', Object.keys(this.siteConfigs));
      
      // Try to match URL against each site config's regex pattern
      let matchedConfig = null;
      let matchedSiteName = null;
      
      for (const [siteName, siteConfig] of Object.entries(this.siteConfigs)) {
        if (siteConfig.urlPattern) {
          try {
            const pattern = new RegExp(siteConfig.urlPattern);
            if (pattern.test(url)) {
              console.log('🧠 TOPAZ ConfigManager ✅ URL matches pattern for', siteName);
              console.log('🧠 TOPAZ ConfigManager 🔍 Pattern:', siteConfig.urlPattern);
              matchedConfig = siteConfig;
              matchedSiteName = siteName;
              break;
            } else {
              console.log('🧠 TOPAZ ConfigManager ❌ URL does not match pattern for', siteName, ':', siteConfig.urlPattern);
            }
          } catch (regexError) {
            console.error('🧠 TOPAZ ConfigManager ⚠️ Invalid regex pattern for', siteName, ':', siteConfig.urlPattern, regexError);
          }
        } else {
          console.log('🧠 TOPAZ ConfigManager ⚠️ No urlPattern found for', siteName);
        }
      }
      
      if (matchedConfig) {
        console.log('🧠 TOPAZ ConfigManager ✅ Site config found for', matchedSiteName, ':', matchedConfig);
        this.applyConfig(matchedConfig);
        console.log('🧠 TOPAZ ConfigManager 🔧 Applied config:', this.config);
        return;
      }
      
      console.log('🧠 TOPAZ ConfigManager ⚠️ No matching URL pattern found for:', url);
      
      // No specific config found, use defaults
      this.resetToDefaults();
      console.log('🧠 TOPAZ ConfigManager 🔧 Reset to default config:', this.config);
    } catch (error) {
      console.error('🧠 TOPAZ ConfigManager ❌ Error loading config for URL:', url, error);
      this.resetToDefaults();
      console.log('🧠 TOPAZ ConfigManager 🔧 Fallback to default config:', this.config);
      throw error;
    }
  }

  /**
   * Apply configuration
   * @param {Object} config - Configuration object
   * @returns {boolean} Success status
   */
  applyConfig(config) {
    if (!config || typeof config !== 'object') {
      return;
    }
    
    this.config = { ...this.config, ...config };
    this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
  }

  resetConfig() {
    const oldConfig = { ...this.config };
    this.config = this.getDefaultConfig();
    
    if (JSON.stringify(oldConfig) !== JSON.stringify(this.config)) {
      this.eventBus.emit(EVENTS.CONFIG_RESET, this.config);
    }
  }

  /**
   * Get current configuration
   * @returns {Object} Current config
   */
  getConfig() {
    return { ...this.config };
  }

  /**
   * Get tags to ignore
   * @returns {Array<string>} Tags to ignore
   */
  getTagsToIgnore() {
    return [...this.config.tagsToIgnore];
  }
  /**
   * Get command
   * @returns {string|null} Command
   */
  getCommand() {
    return this.config.command;
  }

  /**
   * Check if extraction should be skipped
   * @returns {boolean} Skip extraction flag
   */
  shouldSkipExtraction() {
    return this.config.skipExtraction;
  }

  /**
   * Get hiding method
   * @returns {string} Hiding method
   */
  getHidingMethod() {
    return this.config.hidingMethod;
  }

  /**
   * Update specific config property
   * @param {string} key - Config key
   * @param {any} value - Config value
   */
  updateConfigProperty(key, value) {
    if (key in this.config) {
      const oldValue = this.config[key];
      this.config[key] = value;
      
      if (oldValue !== value) {
        this.eventBus.emit(EVENTS.CONFIG_UPDATED, this.config);
      }
    }
  }

  /**
   * Destroy config manager
   */
  destroy() {
    this.resetConfig();
  }

  async loadConfig() {
    try {
      const response = await fetch(chrome.runtime.getURL('content/config.json'));
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const config = await response.json();
      this.siteConfigs = config; // The config.json has site configs at root level
      
      return config;
    } catch (error) {
      this.siteConfigs = {};
      throw error;
    }
  }

  resetToDefaults() {
    this.resetConfig();
  }
} 