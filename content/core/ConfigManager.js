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
      skipExtraction: true,
      hidingMethod: HIDING_METHODS.DISPLAY,
      showBlockCounter: true
    };
  }

  async setConfigFromUrl(url) {
    try {
      console.log('🔧 CONFIG: Loading config for URL:', url);
      await this.loadConfig();
      let matchedConfig = null;
      let matchedSiteName = null;
      
      console.log('🔧 CONFIG: Available site configs:', Object.keys(this.siteConfigs));
      
      for (const [siteName, siteConfig] of Object.entries(this.siteConfigs)) {
        if (siteConfig.urlPattern) {
          try {
            const pattern = new RegExp(siteConfig.urlPattern);
            console.log(`🔧 CONFIG: Testing ${siteName} pattern "${siteConfig.urlPattern}" against URL`);
            if (pattern.test(url)) {
              matchedConfig = siteConfig;
              matchedSiteName = siteName;
              console.log(`✅ CONFIG: Matched config "${siteName}" with skipExtraction: ${siteConfig.skipExtraction}`);
              break;
            } else {
              console.log(`❌ CONFIG: No match for ${siteName}`);
            }
          } catch (regexError) {
            console.error('Invalid regex pattern for', siteName, ':', siteConfig.urlPattern, regexError);
          }
        }
      }
      
      if (matchedConfig) {
        console.log('🔧 CONFIG: Applying matched config:', matchedSiteName, matchedConfig);
        this.applyConfig(matchedConfig);
        return;
      }
      
      // No specific config found, use defaults
      console.log('🔧 CONFIG: No config matched, using defaults');
      this.resetToDefaults();
    } catch (error) {
      console.error('Error loading config for URL:', url, error);
      this.resetToDefaults();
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
   * Get tags to collapse
   * @returns {Array<string>} Tags to collapse
   */
  getTagsToCollapse() {
    return [...this.config.tagsToCollapse];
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
   * Check if block counter should be shown
   * @returns {boolean} Show block counter flag
   */
  getShowBlockCounter() {
    return this.config.showBlockCounter !== false;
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