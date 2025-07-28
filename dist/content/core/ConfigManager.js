"use strict";
// @ts-nocheck - Chrome extension content script using global objects
class ConfigManager {
    constructor(eventBus) {
        this.siteConfigs = {};
        this.eventBus = eventBus;
        this.config = this.getDefaultConfig();
    }
    /**
     * Get default configuration
     */
    getDefaultConfig() {
        return {
            tagsToIgnore: [],
            skipExtraction: true,
            hidingMethod: window.TopazContent.HIDING_METHODS.DISPLAY,
            showBlockCounter: true
        };
    }
    async setConfigFromUrl(url) {
        try {
            await this.loadConfig();
            let matchedConfig = null;
            let matchedSiteName = null;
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
                    }
                    catch (regexError) {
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
        }
        catch (error) {
            this.resetToDefaults();
            throw error;
        }
    }
    /**
     * Apply configuration
     */
    applyConfig(config) {
        if (!config || typeof config !== 'object') {
            return;
        }
        this.config = { ...this.config, ...config };
        this.eventBus.emit(window.TopazContent.EVENTS.CONFIG_UPDATED, this.config);
    }
    resetConfig() {
        const oldConfig = { ...this.config };
        this.config = this.getDefaultConfig();
        if (JSON.stringify(oldConfig) !== JSON.stringify(this.config)) {
            this.eventBus.emit(window.TopazContent.EVENTS.CONFIG_RESET, this.config);
        }
    }
    getConfig() {
        return { ...this.config };
    }
    /**
     * Get tags to ignore
     */
    getTagsToIgnore() {
        return [...this.config.tagsToIgnore];
    }
    /**
     * Get tags to collapse
     */
    getTagsToCollapse() {
        return Array.isArray(this.config.tagsToCollapse) ? [...this.config.tagsToCollapse] : [];
    }
    /**
     * Check if extraction should be skipped
     */
    shouldSkipExtraction() {
        const result = this.config.skipExtraction;
        return result;
    }
    /**
     * Get hiding method
     */
    getHidingMethod() {
        return this.config.hidingMethod;
    }
    /**
     * Check if block counter should be shown
     */
    getShowBlockCounter() {
        return this.config.showBlockCounter !== false;
    }
    /**
     * Update specific config property
     */
    updateConfigProperty(key, value) {
        if (key in this.config) {
            const oldValue = this.config[key];
            // @ts-ignore - Dynamic property assignment
            this.config[key] = value;
            if (oldValue !== value) {
                this.eventBus.emit(window.TopazContent.EVENTS.CONFIG_UPDATED, this.config);
            }
        }
    }
    destroy() {
        this.resetConfig();
    }
    async loadConfig() {
        try {
            const configUrl = chrome.runtime.getURL('content/config.json');
            const response = await fetch(configUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const config = await response.json();
            this.siteConfigs = config; // The config.json has site configs at root level
            return config;
        }
        catch (error) {
            this.siteConfigs = {};
            throw error;
        }
    }
    resetToDefaults() {
        this.resetConfig();
    }
}
// Make ConfigManager available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.ConfigManager = ConfigManager;
