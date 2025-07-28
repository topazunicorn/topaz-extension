import { BACKGROUND_EVENTS as EVENTS, MESSAGE_TYPES } from '../../shared/constants.js';
import EventBus from '../core/EventBus.js';
import StateManager from './StateManager.js';
import TabManager from './TabManager.js';

interface HeartbeatStatus {
  isMonitoring: boolean;
  popupTabId: number | null;
  missedBeats: number;
}

/**
 * HeartbeatManager - Manages popup lifecycle detection
 */
class HeartbeatManager {
  private eventBus: EventBus;
  private stateManager: StateManager;
  private tabManager: TabManager;
  
  // Heartbeat state
  private isMonitoring: boolean;
  private heartbeatInterval: number | null;
  private heartbeatTimeout: number | null;
  private popupTabId: number | null;
  
  // Configuration
  private readonly HEARTBEAT_INTERVAL: number;
  private readonly HEARTBEAT_TIMEOUT: number;
  private readonly MAX_MISSED_BEATS: number;
  private missedBeats: number;
  
  // Significant changes tracking
  private hasSignificantChanges: boolean;

  constructor(eventBus: EventBus, stateManager: StateManager, tabManager: TabManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.tabManager = tabManager;
    
    // Heartbeat state
    this.isMonitoring = false;
    this.heartbeatInterval = null;
    this.heartbeatTimeout = null;
    this.popupTabId = null;
    
    // Configuration
    this.HEARTBEAT_INTERVAL = 10; // 10ms
    this.HEARTBEAT_TIMEOUT = 50; // 100ms timeout for response
    this.MAX_MISSED_BEATS = 5; // Allow 3 missed beats before considering popup closed
    this.missedBeats = 0;
    
    // Initialize significant changes tracking
    this.hasSignificantChanges = false;
    
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventBus.on(EVENTS.POPUP_OPENED, (data: any) => {
      this.startHeartbeatMonitoring(data.tabId);
    });

    this.eventBus.on(EVENTS.POPUP_CLOSED, () => {
      this.stopHeartbeatMonitoring();
    });
  }

  /**
   * Start heartbeat monitoring for the popup
   */
  startHeartbeatMonitoring(tabId: number | null = null): void {
    if (this.isMonitoring) {
      this.stopHeartbeatMonitoring();
    }

    this.isMonitoring = true;
    this.popupTabId = tabId;
    this.missedBeats = 0;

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
  async stopHeartbeatMonitoring(): Promise<void> {
    if (!this.isMonitoring) {
      return;
    }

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
    const hadSignificantChanges = this.hasSignificantChanges;
    
    this.popupTabId = null;
    this.missedBeats = 0;
    this.hasSignificantChanges = false; // Reset for next popup session

    // Emit event with significant changes information
    this.eventBus.emit(EVENTS.HEARTBEAT_MONITORING_STOPPED, {
      tabId,
      hasSignificantChanges: hadSignificantChanges
    });
  }

  /**
   * Set significant changes flag (called from heartbeat handler)
   */
  setSignificantChanges(hasChanges: boolean): void {
    if (hasChanges !== this.hasSignificantChanges) {
      console.log('[HEARTBEAT] Significant changes flag updated:', hasChanges);
      this.hasSignificantChanges = hasChanges;
    }
  }
  
  /**
   * Get current significant changes status
   */
  getSignificantChanges(): boolean {
    return this.hasSignificantChanges;
  }

  /**
   * Record heartbeat received from popup
   */
  recordHeartbeat(): void {
    if (!this.isMonitoring) {
      return;
    }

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
  private handleMissedHeartbeat(): void {
    this.missedBeats++;

    if (this.missedBeats >= this.MAX_MISSED_BEATS) {
      // Start timing from missed heartbeat detection
      this.stopHeartbeatMonitoring();
    } else {
      // Set timeout for next expected heartbeat
      this.heartbeatTimeout = setTimeout(() => {
        this.handleMissedHeartbeat();
      }, this.HEARTBEAT_TIMEOUT);
    }
  }

  /**
   * Get current monitoring status
   */
  getStatus(): HeartbeatStatus {
    return {
      isMonitoring: this.isMonitoring,
      popupTabId: this.popupTabId,
      missedBeats: this.missedBeats
    };
  }
}

export default HeartbeatManager;
