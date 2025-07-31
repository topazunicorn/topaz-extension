import { MessageResponse } from "../shared/types/messaging";
import { SiteSettings } from "../shared/types/core";
import { MESSAGE_TYPES } from "../shared/constants";

interface UserSettings {
  extensionEnabled: boolean;
  customizationToggle: boolean;
  showBlockCounter: boolean;
}

interface BlockStats {
  blockedToday: number;
  totalBlocked: number;
}

export class BackgroundAPI {
  private readonly TIMEOUT = 5000;
  private readonly MAX_RETRIES = 3;

  constructor() {}

  /**
   * Send a message to the background script with retry logic
   */
  private async sendMessage<T = any>(
    messageData: any,
    timeout: number = this.TIMEOUT,
    maxRetries: number = this.MAX_RETRIES
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await new Promise<T>((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error('Message timeout'));
          }, timeout);

          chrome.runtime.sendMessage(messageData, (response) => {
            clearTimeout(timer);

            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(response);
            }
          });
        });
      } catch (error) {
        lastError = error as Error;
        if (attempt < maxRetries) {
          // Wait before retry with exponential backoff
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 500));
        }
      }
    }

    throw lastError || new Error('Failed to send message');
  }

  /**
   * Get site settings for the specified hostname
   */
  public async getSiteSettings(hostname: string): Promise<SiteSettings> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.GET_SITE_SETTINGS,
        hostname
      });

      if (response.success && response.data) {
        return response.data as SiteSettings;
      }

      // Return empty settings if failed
      return {
        defaultWhitelist: [],
        defaultBlacklist: [],
        customWhitelist: [],
        customBlacklist: [],
      };
    } catch (error) {
      console.error('Failed to get site settings:', error);
      return {
        defaultWhitelist: [],
        defaultBlacklist: [],
        customWhitelist: [],
        customBlacklist: [],
      };
    }
  }

  /**
   * Update custom lists for a specific hostname
   */
  public async updateCustomLists(
    hostname: string,
    customWhitelist: string[],
    customBlacklist: string[]
  ): Promise<MessageResponse> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
        hostname,
        customWhitelist,
        customBlacklist
      });

      return response;
    } catch (error) {
      return { 
        success: false, 
        error: "Failed to communicate with background script" 
      };
    }
  }

  /**
   * Toggle extension enabled/disabled state
   */
  public async toggleExtension(enabled: boolean): Promise<MessageResponse> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.EXTENSION_TOGGLED,
        enabled
      });

      return response;
    } catch (error) {
      return { 
        success: false, 
        error: "Failed to toggle extension" 
      };
    }
  }

  /**
   * Get current extension state
   */
  public async getExtensionState(): Promise<{ enabled: boolean }> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.GET_EXTENSION_STATE
      });

      if (response.success && response.data) {
        return { enabled: response.data.enabled || false };
      }

      return { enabled: true }; // Default to enabled
    } catch (error) {
      return { enabled: true };
    }
  }

  /**
   * Load user settings from background
   */
  public async loadUserSettings(): Promise<UserSettings> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.GET_USER_SETTINGS
      });

      if (response.success && response.data) {
        const settings = response.data;
        return {
          extensionEnabled: settings.extensionEnabled !== undefined ? settings.extensionEnabled : true,
          customizationToggle: settings.customizationToggle !== undefined ? settings.customizationToggle : false,
          showBlockCounter: settings.showBlockCounter !== undefined ? settings.showBlockCounter : true
        };
      }

      // Default settings
      return {
        extensionEnabled: true,
        customizationToggle: false,
        showBlockCounter: true
      };
    } catch (error) {
      console.error('Failed to load user settings:', error);
      return {
        extensionEnabled: true,
        customizationToggle: false,
        showBlockCounter: true
      };
    }
  }

  /**
   * Save user settings to background
   */
  public async saveUserSettings(settings: Partial<UserSettings>): Promise<MessageResponse> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.UPDATE_USER_SETTINGS,
        settings
      });

      return response;
    } catch (error) {
      return { 
        success: false, 
        error: "Failed to save settings" 
      };
    }
  }

  /**
   * Get block statistics
   */
  public async getBlockStats(): Promise<BlockStats> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.GET_BLOCK_STATS
      });

      if (response.success && response.data?.globalBlockStats) {
        return {
          blockedToday: response.data.globalBlockStats.blockedToday || 0,
          totalBlocked: response.data.globalBlockStats.totalBlocked || 0
        };
      }

      return { blockedToday: 0, totalBlocked: 0 };
    } catch (error) {
      console.error('Failed to get block stats:', error);
      return { blockedToday: 0, totalBlocked: 0 };
    }
  }

  /**
   * Check if toast notifications are enabled
   */
  public async isToastEnabled(): Promise<boolean> {
    try {
      const response = await this.sendMessage<MessageResponse>({
        type: MESSAGE_TYPES.GET_TOAST_ENABLED
      });

      if (response.success && response.data) {
        return response.data.showBlockCounter || true;
      }

      return true;
    } catch (error) {
      return true;
    }
  }



  /**
   * Notify background that popup is opened
   */
  public async notifyPopupOpened(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      await this.sendMessage({
        type: MESSAGE_TYPES.POPUP_OPENED,
        tabId: tab?.id,
        url: tab?.url
      });
    } catch (error) {
      // Ignore errors for this non-critical operation
    }
  }
}

// Export singleton instance
export const backgroundAPI = new BackgroundAPI();