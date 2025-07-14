import { MESSAGE_TYPES, POPUP_EVENTS } from '../core/constants.js';

export class MessageManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    
    // State for retry logic
    this.state = {
      retryConfig: {
        maxRetries: 3,
        retryDelay: 500
      }
    };
  }
  /**
   * Send message to background script
   * @param {Object} message - Message to send
   * @returns {Promise} Response from background
   */
  async sendMessageToBackground(message) {
    try {
      const messageType = message.type || 'UNKNOWN';
      console.log(`📤 [${messageType}] sendMessageToBackground called with:`, message);
      const response = await chrome.runtime.sendMessage(message);
      console.log(`📥 [${messageType}] sendMessageToBackground response:`, response);
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SENT, { message });
      return response;
    } catch (error) {
      const messageType = message.type || 'UNKNOWN';
      console.error(`💥 [${messageType}] sendMessageToBackground error:`, error);
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_ERROR, { error, message });
      throw error;
    }
  }

  /**
   * Toggle extension on/off
   * @param {boolean} enabled - Whether extension should be enabled
   * @returns {Object} { success: boolean, enabled: boolean }
   */
  async toggleExtension(enabled) {
    try {
      const response = await this.sendMessageToBackground({
        type: MESSAGE_TYPES.EXTENSION_TOGGLED,
        enabled: enabled
      });

      if (response?.success) {
        return {
          success: true,
          enabled: response.enabled
        };
      } else {
        return {
          success: false,
          enabled: enabled,
          error: 'Failed to toggle extension'
        };
      }
    } catch (error) {
      return {
        success: false,
        enabled: enabled,
        error
      };
    }
  }

  /**
   * Load extension state from background
   * @returns {Object} { success: boolean, enabled: boolean }
   */
  async loadExtensionState() {
    try {
      console.log('🔄 [EXTENSION_STATE] MessageManager.loadExtensionState() called');
      const response = await this.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_EXTENSION_STATE
      });

      if (response?.success) {
        console.log('✅ [EXTENSION_STATE] Extension state loaded successfully:', response.enabled);
        return {
          success: true,
          enabled: response.enabled
        };
      } else {
        console.warn('❌ [EXTENSION_STATE] Failed to load extension state, defaulting to enabled');
        return {
          success: false,
          enabled: true // Default to enabled
        };
      }
    } catch (error) {
      console.error('💥 [EXTENSION_STATE] Exception in loadExtensionState:', error);
      return {
        success: false,
        enabled: true, // Default to enabled
        error
      };
    }
  }

  /**
   * Load profiles from background
   * @returns {Object} { success: boolean, profiles: Array, activeProfiles: Array }
   */
  async loadProfilesFromBackground() {
    try {
      console.log('🔄 [PROFILES] MessageManager.loadProfilesFromBackground() called');
      
      // Emit loading start
      console.log('📡 [PROFILES] Emitting UI_LOADING_START event');
      this.eventBus.emit(POPUP_EVENTS.UI_LOADING_START, { target: 'profiles' });
      
      const messageToSend = {
        type: MESSAGE_TYPES.GET_PROFILE_DATA
      };
      console.log('📤 [PROFILES] Sending message to background:', messageToSend);
      const response = await this.sendMessageToBackground(messageToSend);
      console.log('📥 [PROFILES] Received response from background:', response);
      console.log('📋 [PROFILES] Response structure analysis:', {
        hasResponse: !!response,
        responseKeys: response ? Object.keys(response) : 'none',
        hasData: !!response?.data,
        dataKeys: response?.data ? Object.keys(response.data) : 'none',
        hasProfiles: !!response?.profiles,
        hasDataProfiles: !!response?.data?.profiles
      });
      
      console.log('📡 [PROFILES] Emitting UI_LOADING_END event');
      this.eventBus.emit(POPUP_EVENTS.UI_LOADING_END, { target: 'profiles' });

      // Check for profiles in response.data.profiles (actual structure) or response.profiles (fallback)
      const profiles = response?.data?.profiles || response?.profiles;
      
      if (response?.success && profiles) {
        console.log('✅ [PROFILES] Response successful, processing profiles...');
        console.log('📋 [PROFILES] Raw profiles from background:', profiles);
        
        const activeProfiles = profiles
          .filter(profile => profile.isEnabled)
          .map(profile => profile.profileName);
        
        console.log('🔍 [PROFILES] Filtered active profiles:', activeProfiles);
        
        const result = {  
          success: true,
          profiles: profiles,
          activeProfiles: activeProfiles
        };
        console.log('📦 [PROFILES] Final result object:', result);
        return result;
      } else {
        console.warn('❌ [PROFILES] Response failed or no profiles found');
        console.log('📋 [PROFILES] Response details:', {
          hasResponse: !!response,
          responseSuccess: response?.success,
          hasProfiles: !!response?.profiles,
          hasDataProfiles: !!response?.data?.profiles,
          profilesType: typeof response?.profiles,
          dataProfilesType: typeof response?.data?.profiles,
          profilesLength: response?.profiles?.length,
          dataProfilesLength: response?.data?.profiles?.length
        });
        
        const result = {
          success: false,
          profiles: [],
          activeProfiles: []
        };
        
        console.log('📦 [PROFILES] Returning failed result:', result);
        return result;
      }
    } catch (error) {
      console.error('💥 [PROFILES] Exception in loadProfilesFromBackground:', error);
      
      // Emit loading end
      console.log('📡 [PROFILES] Emitting UI_LOADING_END event (error case)');
      this.eventBus.emit(POPUP_EVENTS.UI_LOADING_END, { target: 'profiles' });
      
      const result = {
        success: false,
        profiles: [],
        activeProfiles: [],
        error
      };
      
      console.log('📦 [PROFILES] Returning error result:', result);
      return result;
    }
  }



  /**
   * Save profile toggle state to background
   * @param {Array} activeProfiles - Array of active profile names
   * @returns {Object} { success: boolean }
   */
  async saveProfileToggleToBackground(activeProfiles) {
    try {
      const response = await this.sendMessageToBackground({
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        activeProfiles: activeProfiles
      });

      if (response?.success) {
        return {
          success: true
        };
      } else {
        return {
          success: false,
          error: 'Failed to save profile toggle'
        };
      }
    } catch (error) {
      return {
        success: false,
        error
      };
    }
  }

  /**
   * Send unhide element message to content script
   * @param {Object} element - Element data to unhide
   * @returns {Object} { success: boolean }
   */
  async unhideElement(element) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.url?.startsWith("http")) {
        return { success: false, error: 'Not on a valid web page' };
      }

      return new Promise((resolve) => {
        chrome.tabs.sendMessage(
          tabs[0].id,
          { 
            type: MESSAGE_TYPES.UNHIDE_ELEMENT,
            element: element
          },
          (response) => {
            if (chrome.runtime.lastError) {
              resolve({
                success: false,
                error: chrome.runtime.lastError.message
              });
            } else if (response?.success) {
              resolve({
                success: true
              });
            } else {
              resolve({
                success: false,
                error: 'Failed to unhide element'
              });
            }
          }
        );
      });
    } catch (error) {
      return {
        success: false,
        error
      };
    }
  }

  /**
   * Send restore all elements message to content script
   * @returns {Object} { success: boolean }
   */
  async restoreAllElements() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.url?.startsWith("http")) {
        return { success: false, error: 'Not on a valid web page' };
      }

      return new Promise((resolve) => {
        chrome.tabs.sendMessage(
          tabs[0].id,
          { type: MESSAGE_TYPES.RESTORE_ALL_ELEMENTS },
          (response) => {
            if (chrome.runtime.lastError) {
              resolve({
                success: false,
                error: chrome.runtime.lastError.message
              });
            } else if (response?.success) {
              resolve({
                success: true
              });
            } else {
              resolve({
                success: false,
                error: 'Failed to restore all elements'
              });
            }
          }
        );
      });
    } catch (error) {
      return {
        success: false,
        error
      };
    }
  }
} 