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
      skipExtraction: true,
      hidingMethod: HIDING_METHODS.DISPLAY,
      showBlockCounter: true
    };
  }

  async setConfigFromUrl(url) {
    console.log("🔍 [TOPAZ CONFIG] =================================");
    console.log("🔍 [TOPAZ CONFIG] ConfigManager.setConfigFromUrl called");
    console.log("🔍 [TOPAZ CONFIG] URL:", url);
    console.log("🔍 [TOPAZ CONFIG] Timestamp:", new Date().toISOString());
    console.log("🔍 [TOPAZ CONFIG] =================================");
    
    try {
      console.log("🔍 [TOPAZ CONFIG] Loading config from config.json...");
      await this.loadConfig();
      console.log("🔍 [TOPAZ CONFIG] ✅ Config loaded successfully");
      console.log("🔍 [TOPAZ CONFIG] Available site configs:", Object.keys(this.siteConfigs));
      console.log("🔍 [TOPAZ CONFIG] Site configs detail:", this.siteConfigs);
      
      let matchedConfig = null;
      let matchedSiteName = null;
      
      console.log("🔍 [TOPAZ CONFIG] Starting URL pattern matching...");
      for (const [siteName, siteConfig] of Object.entries(this.siteConfigs)) {
        console.log("🔍 [TOPAZ CONFIG] -----------------------------------");
        console.log("🔍 [TOPAZ CONFIG] Checking site:", siteName);
        console.log("🔍 [TOPAZ CONFIG] Site config:", siteConfig);
        console.log("🔍 [TOPAZ CONFIG] URL pattern:", siteConfig.urlPattern);
        
        if (siteConfig.urlPattern) {
          try {
            const pattern = new RegExp(siteConfig.urlPattern);
            console.log("🔍 [TOPAZ CONFIG] Created regex pattern:", pattern);
            const matches = pattern.test(url);
            console.log("🔍 [TOPAZ CONFIG] Pattern test result for", siteName, ":", matches);
            console.log("🔍 [TOPAZ CONFIG] URL being tested:", url);
            
            if (matches) {
              matchedConfig = siteConfig;
              matchedSiteName = siteName;
              console.log("🔍 [TOPAZ CONFIG] ✅ Found matching config for site:", siteName);
              console.log("🔍 [TOPAZ CONFIG] Matched config:", matchedConfig);
              break;
            }
          } catch (regexError) {
            console.error('🔍 [TOPAZ CONFIG] ❌ Invalid regex pattern for', siteName, ':', siteConfig.urlPattern, regexError);
          }
        } else {
          console.warn("🔍 [TOPAZ CONFIG] ⚠️ No URL pattern defined for site:", siteName);
        }
      }
      
      if (matchedConfig) {
        console.log("🔍 [TOPAZ CONFIG] ✅ Applying matched config for site:", matchedSiteName);
        console.log("🔍 [TOPAZ CONFIG] Config to apply:", JSON.stringify(matchedConfig, null, 2));
        this.applyConfig(matchedConfig);
        console.log("🔍 [TOPAZ CONFIG] ✅ Config applied successfully");
        console.log("🔍 [TOPAZ CONFIG] Current config after applying:", this.getConfig());
        return;
      }
      
      // No specific config found, use defaults
      console.log("🔍 [TOPAZ CONFIG] ⚠️ No matching config found for URL:", url);
      console.log("🔍 [TOPAZ CONFIG] Using default configuration");
      this.resetToDefaults();
      console.log("🔍 [TOPAZ CONFIG] Default config:", this.getConfig());
    } catch (error) {
      console.error('🔍 [TOPAZ CONFIG] ❌ Error loading config for URL:', url, error);
      console.error('🔍 [TOPAZ CONFIG] Error stack:', error.stack);
      console.log("🔍 [TOPAZ CONFIG] Falling back to default configuration");
      this.resetToDefaults();
      console.log("🔍 [TOPAZ CONFIG] Default config after error:", this.getConfig());
      // Don't throw - let initialization continue with defaults
    }
    
    console.log("🔍 [TOPAZ CONFIG] =================================");
    console.log("🔍 [TOPAZ CONFIG] setConfigFromUrl completed");
    console.log("🔍 [TOPAZ CONFIG] Final config:", this.getConfig());
    console.log("🔍 [TOPAZ CONFIG] =================================");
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
    console.log("🔍 [TOPAZ DEBUG] ConfigManager.resetConfig called");
    const oldConfig = { ...this.config };
    this.config = this.getDefaultConfig();
    console.log("🔍 [TOPAZ DEBUG] Config reset to defaults:", this.config);
    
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
    return Array.isArray(this.config.tagsToCollapse) ? [...this.config.tagsToCollapse] : [];
  }


  /**
   * Check if extraction should be skipped
   * @returns {boolean} Skip extraction flag
   */
  shouldSkipExtraction() {
    const result = this.config.skipExtraction;
    console.log("🔍 [TOPAZ DEBUG] shouldSkipExtraction called, result:", result, "current config:", this.config);
    return result;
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
    console.log("🔍 [TOPAZ CONFIG] =================================");
    console.log("🔍 [TOPAZ CONFIG] ConfigManager.loadConfig called");
    console.log("🔍 [TOPAZ CONFIG] Attempting to load config.json");
    console.log("🔍 [TOPAZ CONFIG] =================================");
    
    try {
      console.log("🔍 [TOPAZ CONFIG] Resolving config URL...");
      const configUrl = chrome.runtime.getURL('content/config.json');
      console.log("🔍 [TOPAZ CONFIG] ✅ Config URL resolved to:", configUrl);
      
      console.log("🔍 [TOPAZ CONFIG] Fetching config file...");
      const response = await fetch(configUrl);
      console.log("🔍 [TOPAZ CONFIG] Fetch response received:");
      console.log("🔍 [TOPAZ CONFIG] - Status:", response.status);
      console.log("🔍 [TOPAZ CONFIG] - Status Text:", response.statusText);
      console.log("🔍 [TOPAZ CONFIG] - OK:", response.ok);
      console.log("🔍 [TOPAZ CONFIG] - Headers:", response.headers);
      
      if (!response.ok) {
        console.error("🔍 [TOPAZ CONFIG] ❌ Config fetch failed with status:", response.status);
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      console.log("🔍 [TOPAZ CONFIG] Parsing JSON response...");
      const config = await response.json();
      console.log("🔍 [TOPAZ CONFIG] ✅ Config JSON parsed successfully");
      console.log("🔍 [TOPAZ CONFIG] Site configs found:", Object.keys(config).length);
      console.log("🔍 [TOPAZ CONFIG] Site config keys:", Object.keys(config));
      console.log("🔍 [TOPAZ CONFIG] Full config data:", JSON.stringify(config, null, 2));
      
      this.siteConfigs = config; // The config.json has site configs at root level
      console.log("🔍 [TOPAZ CONFIG] ✅ Config loaded and stored successfully");
      
      return config;
    } catch (error) {
      console.error("🔍 [TOPAZ CONFIG] ❌ Config loading failed:", error.message);
      console.error("🔍 [TOPAZ CONFIG] Error details:", error);
      console.error("🔍 [TOPAZ CONFIG] Error stack:", error.stack);
      
      console.log("🔍 [TOPAZ CONFIG] Setting empty site configs due to error");
      this.siteConfigs = {};
      
      // Don't throw - return empty config to continue with defaults
      console.log("🔍 [TOPAZ CONFIG] Returning empty config to continue with defaults");
      return {};
    }
  }

  resetToDefaults() {
    console.log("🔍 [TOPAZ DEBUG] ConfigManager.resetToDefaults called");
    this.resetConfig();
  }
} 