// --- Message Types ---
export const MESSAGE_TYPES = {
    EXTENSION_TOGGLED: "EXTENSION_TOGGLED",
    ANALYZE_GRID_STRUCTURE: "ANALYZE_GRID_STRUCTURE",
    HIDE_GRID_CHILDREN: "HIDE_GRID_CHILDREN",
    // These message types reflect the "Simple Mode" abstraction
    GET_SITE_SETTINGS: "GET_SITE_SETTINGS",
    UPDATE_CUSTOM_LISTS: "UPDATE_CUSTOM_LISTS",
    DISABLE: "DISABLE",
    ENABLE: "ENABLE",
};
// --- Storage Keys ---
export const STORAGE_KEYS = {
    EXTENSION_ENABLED: "topaz_extensionEnabled",
    PROFILES: "topaz_profiles", // We keep storing profiles
};
// --- Default Profiles ---
// This constant becomes the blueprint for the initial state.
export const DEFAULT_PROFILES = [
    {
        profileName: "YouTube Default",
        isEnabled: true,
        isDefault: true,
        whitelistTags: [],
        blacklistTags: ["clickbait", "shorts", "youtube shorts", "drama", "pranks"],
        customWhitelist: [],
        customBlacklist: [],
        allowedWebsites: ["youtube.com"],
    },
    // ... other default profiles for twitter, linkedin, etc.
];
