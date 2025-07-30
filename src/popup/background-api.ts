import { MessageResponse } from "../shared/types/messaging";
import { SiteSettings } from "../shared/types/core";
import { MESSAGE_TYPES } from "../shared/constants";

// The API provided to the popup is simple and abstracts away the profile complexity.
export class BackgroundAPI {
  constructor() {}
  public async getSiteSettings(hostname: string): Promise<SiteSettings> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.GET_SITE_SETTINGS,
        hostname
      });
      
      if (response.success && response.data) {
        return response.data;
      }
      
      // Return empty settings if failed
      return {
        defaultWhitelist: [],
        defaultBlacklist: [],
        customWhitelist: [],
        customBlacklist: [],
      };
    } catch (error) {
      return {
        defaultWhitelist: [],
        defaultBlacklist: [],
        customWhitelist: [],
        customBlacklist: [],
      };
    }
  }
  public async updateCustomLists(
    hostname: string,
    customWhitelist: string[],
    customBlacklist: string[],
  ): Promise<MessageResponse> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
        hostname,
        customWhitelist,
        customBlacklist
      });
      
      return response;
    } catch (error) {
      return { success: false, error: "Failed to communicate with background script" };
    }
  }
}
