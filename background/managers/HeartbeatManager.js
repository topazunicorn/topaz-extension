import { EVENTS, MESSAGE_TYPES } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * HeartbeatManager - Manages popup lifecycle detection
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
   * Stop heartbeat monitoring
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

    // Emit event
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STOPPED, {
      tabId
    });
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
      this.logger.info('Popup appears to be closed (missed heartbeats)');
      this.stopHeartbeatMonitoring();
    }
  }

  /**
   * Get current monitoring status
   */
  getStatus() {
    return {
      isMonitoring: this.isMonitoring,
      popupTabId: this.popupTabId,
      missedBeats: this.missedBeats
    };
  }
}

export default HeartbeatManager;