import { EVENTS, MESSAGE_TYPES } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * HeartbeatManager - Manages popup lifecycle detection and accumulated changes
 */
class HeartbeatManager {
  constructor(eventBus, stateManager, tabManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.tabManager = tabManager;
    this.logger = createLogger('HeartbeatManager');
    
    // Heartbeat state
    this.isMonitoring = false;
    this.heartbeatInterval = null;
    this.heartbeatTimeout = null;
    this.popupTabId = null;
    
    // Accumulated changes
    this.accumulatedChanges = new Map(); // website -> { whitelist, blacklist }
    this.hasChanges = false;
    
    // Configuration
    this.HEARTBEAT_INTERVAL = 100; // 100ms
    this.HEARTBEAT_TIMEOUT = 300; // 300ms timeout for response
    this.MAX_MISSED_BEATS = 3; // Allow 3 missed beats before considering popup closed
    this.missedBeats = 0;
    
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for popup open events
    this.eventBus.on(EVENTS.POPUP_OPENED, (data) => {
      this.startHeartbeatMonitoring(data.tabId);
    });

    // Listen for popup close events (backup)
    this.eventBus.on(EVENTS.POPUP_CLOSED, () => {
      this.stopHeartbeatMonitoring();
    });
  }

  /**
   * Start heartbeat monitoring for the popup
   */
  startHeartbeatMonitoring(tabId = null) {
    if (this.isMonitoring) {
      this.logger.warn('Heartbeat monitoring already active, stopping previous session');
      this.stopHeartbeatMonitoring();
    }

    this.isMonitoring = true;
    this.popupTabId = tabId;
    this.missedBeats = 0;
    this.accumulatedChanges.clear();
    this.hasChanges = false;

    this.logger.info('Starting heartbeat monitoring for popup');

    // Start sending heartbeats
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, this.HEARTBEAT_INTERVAL);

    // Emit event
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STARTED, {
      tabId: this.popupTabId
    });
  }

  /**
   * Stop heartbeat monitoring and apply accumulated changes
   */
  async stopHeartbeatMonitoring() {
    if (!this.isMonitoring) {
      return;
    }

    this.logger.info('Stopping heartbeat monitoring');

    // Clear intervals and timeouts
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }

    this.isMonitoring = false;
    const tabId = this.popupTabId;
    this.popupTabId = null;
    this.missedBeats = 0;

    // Apply accumulated changes atomically
    await this.applyAccumulatedChanges();

    // Emit event
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STOPPED, {
      tabId,
      changesApplied: this.hasChanges
    });

    // Reset state
    this.accumulatedChanges.clear();
    this.hasChanges = false;
  }

  /**
   * Send heartbeat to popup
   */
  async sendHeartbeat() {
    if (!this.isMonitoring) {
      return;
    }

    try {
      // Send heartbeat message to popup
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.HEARTBEAT_PING
      });

      if (response && response.type === MESSAGE_TYPES.HEARTBEAT_PONG) {
        // Popup is alive, reset missed beats counter
        this.missedBeats = 0;
        
        // Clear any existing timeout
        if (this.heartbeatTimeout) {
          clearTimeout(this.heartbeatTimeout);
          this.heartbeatTimeout = null;
        }
      } else {
        this.handleMissedHeartbeat();
      }
    } catch (error) {
      // Popup likely closed or not responding
      this.handleMissedHeartbeat();
    }

    // Set timeout for this heartbeat
    this.heartbeatTimeout = setTimeout(() => {
      this.handleMissedHeartbeat();
    }, this.HEARTBEAT_TIMEOUT);
  }

  /**
   * Handle missed heartbeat
   */
  handleMissedHeartbeat() {
    this.missedBeats++;
    
    this.logger.debug(`Missed heartbeat ${this.missedBeats}/${this.MAX_MISSED_BEATS}`);

    if (this.missedBeats >= this.MAX_MISSED_BEATS) {
      this.logger.info('Popup appears to be closed (missed heartbeats), applying changes');
      this.stopHeartbeatMonitoring();
    }
  }

  /**
   * Accumulate website tag changes without applying them
   */
  accumulateWebsiteTagChanges(website, tags) {
    if (!website || !tags) {
      this.logger.warn('Invalid website or tags provided for accumulation');
      return;
    }

    // Store the latest changes for this website
    this.accumulatedChanges.set(website, {
      whitelist: Array.isArray(tags.whitelist) ? [...tags.whitelist] : [],
      blacklist: Array.isArray(tags.blacklist) ? [...tags.blacklist] : []
    });

    this.hasChanges = true;

    this.logger.debug(`Accumulated changes for ${website}`, {
      whitelistCount: tags.whitelist?.length || 0,
      blacklistCount: tags.blacklist?.length || 0,
      totalWebsites: this.accumulatedChanges.size
    });

    // Emit event
    this.eventBus.emit(EVENTS.CHANGES_ACCUMULATED, {
      website,
      totalWebsites: this.accumulatedChanges.size
    });
  }

  /**
   * Apply all accumulated changes atomically
   */
  async applyAccumulatedChanges() {
    if (!this.hasChanges || this.accumulatedChanges.size === 0) {
      this.logger.debug('No accumulated changes to apply');
      return;
    }

    this.logger.info(`Applying accumulated changes for ${this.accumulatedChanges.size} websites`);

    const appliedChanges = [];
    const errors = [];

    // Apply changes for each website
    for (const [website, tags] of this.accumulatedChanges) {
      try {
        // Save to state manager
        await this.stateManager.setWebsiteTags(website, tags);
        
        appliedChanges.push({
          website,
          whitelistCount: tags.whitelist.length,
          blacklistCount: tags.blacklist.length
        });

        this.logger.info(`Applied changes for ${website}`, {
          whitelist: tags.whitelist.length,
          blacklist: tags.blacklist.length
        });

        // Refresh tabs for this website if extension is enabled
        if (this.stateManager.isExtensionEnabled()) {
          await this.refreshTabsForWebsite(website);
        }

      } catch (error) {
        this.logger.error(`Failed to apply changes for ${website}`, error);
        errors.push({ website, error: error.message });
      }
    }

    // Emit completion event
    this.eventBus.emit(EVENTS.ACCUMULATED_CHANGES_APPLIED, {
      appliedCount: appliedChanges.length,
      errorCount: errors.length,
      changes: appliedChanges,
      errors
    });

    this.logger.info('Accumulated changes application complete', {
      successful: appliedChanges.length,
      failed: errors.length
    });
  }

  /**
   * Refresh tabs for a specific website
   */
  async refreshTabsForWebsite(website) {
    try {
      const allTabs = await this.tabManager.getAllTabs();
      
      const matchingTabs = allTabs.filter(tab => {
        if (!tab.url) return false;
        
        try {
          const tabHostname = new URL(tab.url).hostname.toLowerCase();
          const cleanTabHostname = tabHostname.replace(/^www\./, '');
          return cleanTabHostname === website;
        } catch (error) {
          return false;
        }
      });

      if (matchingTabs.length === 0) {
        return;
      }

      // Send disable then enable messages
      for (const tab of matchingTabs) {
        try {
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.DISABLE
          });
          
          // Small delay
          await new Promise(resolve => setTimeout(resolve, 50));
          
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.ENABLE
          });
        } catch (error) {
          this.logger.debug(`Failed to refresh tab ${tab.id}`, error);
        }
      }

      this.logger.info(`Refreshed ${matchingTabs.length} tabs for ${website}`);
    } catch (error) {
      this.logger.error(`Failed to refresh tabs for ${website}`, error);
    }
  }

  /**
   * Get current monitoring status
   */
  getStatus() {
    return {
      isMonitoring: this.isMonitoring,
      popupTabId: this.popupTabId,
      missedBeats: this.missedBeats,
      hasChanges: this.hasChanges,
      accumulatedWebsites: this.accumulatedChanges.size,
      websites: Array.from(this.accumulatedChanges.keys())
    };
  }

  /**
   * Force apply accumulated changes (for manual testing)
   */
  async forceApplyChanges() {
    this.logger.info('Force applying accumulated changes');
    await this.applyAccumulatedChanges();
  }

  /**
   * Clear accumulated changes without applying them
   */
  clearAccumulatedChanges() {
    this.logger.info('Clearing accumulated changes without applying');
    this.accumulatedChanges.clear();
    this.hasChanges = false;
  }
}

export default HeartbeatManager;