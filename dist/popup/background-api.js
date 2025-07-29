// The API provided to the popup is simple and abstracts away the profile complexity.
export class BackgroundAPI {
    constructor() { }
    async getSiteSettings(hostname) {
        return {
            defaultWhitelist: [],
            defaultBlacklist: [],
            customWhitelist: [],
            customBlacklist: [],
        };
    }
    async updateCustomLists(hostname, customWhitelist, customBlacklist) {
        return { success: false };
    }
}
