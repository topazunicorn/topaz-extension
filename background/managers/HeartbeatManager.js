import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES } from '../../shared/constants.js';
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
    this.eventBus.on(EVENTS.POPUP_OPENED, (data) => {
      this.startHeartbeatMonitoring(data.tabId);
    });

    this.eventBus.on(EVENTS.POPUP_CLOSED, () => {
      this.stopHeartbeatMonitoring();
    });
  }

  /**
   * Start heartbeat monitoring for the popup
   */
  startHeartbeatMonitoring(tabId = null) {
    console.log('[heartbeat debug] Starting heartbeat monitoring for popup', { tabId });
    
    if (this.isMonitoring) {
      console.log('[heartbeat debug] Heartbeat monitoring already active, stopping previous session');
      this.logger.warn('Heartbeat monitoring already active, stopping previous session');
      this.stopHeartbeatMonitoring();
    }

    this.isMonitoring = true;
    this.popupTabId = tabId;
    this.missedBeats = 0;

    console.log('[heartbeat debug] Heartbeat monitoring started', { 
      tabId, 
      timeout: this.HEARTBEAT_TIMEOUT, 
      maxMissedBeats: this.MAX_MISSED_BEATS 
    });
    this.logger.info('Starting heartbeat monitoring for popup');

    // Start monitoring for heartbeats (popup will send them)
    this.heartbeatTimeout = setTimeout(() => {
      this.handleMissedHeartbeat();
    }, this.HEARTBEAT_TIMEOUT);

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
      console.log('[heartbeat debug] Stop heartbeat monitoring called but not monitoring');
      return;
    }

    console.log('[heartbeat debug] Stopping heartbeat monitoring', { 
      tabId: this.popupTabId,
      missedBeats: this.missedBeats 
    });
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

    console.log('[heartbeat debug] Heartbeat monitoring stopped, emitting event', { tabId });

    // Emit event
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STOPPED, {
      tabId
    });
  }

  /**
   * Record heartbeat received from popup
   */
  recordHeartbeat() {
    if (!this.isMonitoring) {
      console.log('[heartbeat debug] Heartbeat received but not monitoring');
      return;
    }

    console.log('[heartbeat debug] Heartbeat received', { 
      previousMissedBeats: this.missedBeats,
      tabId: this.popupTabId 
    });

    // Reset missed beats counter
    this.missedBeats = 0;
    
    // Clear any existing timeout
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }

    // Set timeout for next expected heartbeat
    this.heartbeatTimeout = setTimeout(() => {
      this.handleMissedHeartbeat();
    }, this.HEARTBEAT_TIMEOUT);
  }

  /**
   * Handle missed heartbeat
   */
  handleMissedHeartbeat() {
    this.missedBeats++;
    
    console.log('[heartbeat debug] Missed heartbeat', { 
      missedBeats: this.missedBeats,
      maxMissedBeats: this.MAX_MISSED_BEATS,
      tabId: this.popupTabId
    });
    this.logger.debug(`Missed heartbeat ${this.missedBeats}/${this.MAX_MISSED_BEATS}`);

    if (this.missedBeats >= this.MAX_MISSED_BEATS) {
      console.log('[heartbeat debug] Max missed beats reached, popup considered closed');
      this.logger.info('Popup appears to be closed (missed heartbeats)');
      this.stopHeartbeatMonitoring();
    } else {
      console.log('[heartbeat debug] Scheduling next heartbeat timeout');
      // Set timeout for next expected heartbeat
      this.heartbeatTimeout = setTimeout(() => {
        this.handleMissedHeartbeat();
      }, this.HEARTBEAT_TIMEOUT);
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