import { MessageResponse } from "../shared/types/messaging.js";
import { SiteSettings } from "../shared/types/core.js";

// The API provided to the popup is simple and abstracts away the profile complexity.
export class BackgroundAPI {
  constructor() {}
  public async getSiteSettings(hostname: string): Promise<SiteSettings> {
    return {
      defaultWhitelist: [],
      defaultBlacklist: [],
      customWhitelist: [],
      customBlacklist: [],
    };
  }
  public async updateCustomLists(
    hostname: string,
    customWhitelist: string[],
    customBlacklist: string[],
  ): Promise<MessageResponse> {
    return { success: false };
  }
}
