import { POPUP_EVENTS } from '../../../../shared/constants.js';

/**
 * StateAccessor provides event-driven state access for components
 * Handles request/response pattern for state data
 */
export class StateAccessor {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.pendingRequests = new Map();
    this.requestTimeout = 5000; // 5 second timeout
    
    // Listen for state responses
    this.eventBus.on(POPUP_EVENTS.UI_STATE_RESPONSE, (data) => {
      this.handleResponse(data);
    });
  }
  
  /**
   * Generate unique request ID
   */
  generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Handle incoming state responses
   */
  handleResponse(data) {
    const { requestId, data: responseData } = data;
    console.log('[profile variable debug] StateAccessor.handleResponse for requestId:', requestId, 'data:', responseData);
    console.log('🔍 [STATE_ACCESSOR] handling response for requestId:', requestId, 'data:', responseData);
    
    if (this.pendingRequests.has(requestId)) {
      console.log('[profile variable debug] Found pending request for requestId:', requestId);
      const { resolve, timeout } = this.pendingRequests.get(requestId);
      clearTimeout(timeout);
      this.pendingRequests.delete(requestId);
      console.log('[profile variable debug] Resolving promise with data:', responseData);
      resolve(responseData);
    } else {
      console.log('[profile variable debug] No pending request found for requestId:', requestId);
    }
  }
  
  /**
   * Create a promise for a state request
   */
  createRequest(requestId) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new Error(`State request timeout: ${requestId}`));
      }, this.requestTimeout);
      
      this.pendingRequests.set(requestId, { resolve, timeout });
    });
  }
  
  /**
   * Get state value by key
   */
  async get(key = null) {
    console.log('[profile variable debug] StateAccessor.get called with key:', key);
    const requestId = this.generateRequestId();
    console.log('[profile variable debug] Generated requestId:', requestId);
    const promise = this.createRequest(requestId);
    
    console.log('[profile variable debug] Emitting UI_STATE_GET event with key:', key, 'requestId:', requestId);
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET, { key, requestId });
    
    const result = await promise;
    console.log('[profile variable debug] StateAccessor.get received result for key:', key, 'result:', result);
    return result;
  }
  
  /**
   * Get current view
   */
  async getCurrentView() {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_CURRENT_VIEW, { requestId });
    
    return promise;
  }
  
  /**
   * Get edit mode status
   */
  async getEditMode() {
    console.log('🔍 [STATE_ACCESSOR] requesting edit mode...');
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_EDIT_MODE, { requestId });
    
    const result = await promise;
    console.log('🔍 [STATE_ACCESSOR] edit mode result:', result);
    return result;
  }
  
  /**
   * Get active tab
   */
  async getActiveTab() {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_ACTIVE_TAB, { requestId });
    
    return promise;
  }
  
  /**
   * Get editing profile
   */
  async getEditingProfile() {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_EDITING_PROFILE, { requestId });
    
    return promise;
  }
  
  /**
   * Get temporary profile changes
   */
  async getTempProfileChanges() {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_TEMP_PROFILE_CHANGES, { requestId });
    
    return promise;
  }
  
  /**
   * Get power user mode
   */
  async getPowerUserMode() {
    console.log('🔍 [STATE_ACCESSOR] requesting power user mode...');
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_POWER_USER_MODE, { requestId });
    
    const result = await promise;
    console.log('🔍 [STATE_ACCESSOR] power user mode result:', result);
    return result;
  }
  
  /**
   * Get loading states
   */
  async getLoadingStates() {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_GET_LOADING_STATES, { requestId });
    
    return promise;
  }
  
  /**
   * Set state (shallow merge)
   */
  async set(updates) {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_SET, { updates, requestId });
    
    return promise;
  }
  
  /**
   * Merge state (deep merge)
   */
  async merge(updates) {
    const requestId = this.generateRequestId();
    const promise = this.createRequest(requestId);
    
    this.eventBus.emit(POPUP_EVENTS.UI_STATE_MERGE, { updates, requestId });
    
    return promise;
  }
  
  /**
   * Cleanup pending requests
   */
  cleanup() {
    for (const [requestId, { timeout }] of this.pendingRequests) {
      clearTimeout(timeout);
    }
    this.pendingRequests.clear();
  }
} 