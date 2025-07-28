"use strict";
/**
 * Background Communication API
 * Handles message passing between popup and background script
 * Provides typed interfaces for all background operations
 */
// Message types - will be loaded from shared constants
const POPUP_MESSAGE_TYPES = {
    // Grid analysis
    ANALYZE_GRID_STRUCTURE: 'ANALYZE_GRID_STRUCTURE',
    CHECK_ANALYSIS_REQUIRED: 'CHECK_ANALYSIS_REQUIRED',
    HIDE_GRID_CHILDREN: 'HIDE_GRID_CHILDREN',
    GRID_CHILDREN_BLOCKED: 'GRID_CHILDREN_BLOCKED',
    // Content blocking
    CONTENT_BLOCKED: 'CONTENT_BLOCKED',
    UNDO_BLOCK: 'UNDO_BLOCK',
    UNHIDE_ELEMENT: 'UNHIDE_ELEMENT',
    RESTORE_ALL_ELEMENTS: 'RESTORE_ALL_ELEMENTS',
    // Extension state
    EXTENSION_TOGGLED: 'EXTENSION_TOGGLED',
    GET_EXTENSION_STATE: 'GET_EXTENSION_STATE',
    ENABLE: 'ENABLE',
    DISABLE: 'DISABLE',
    URL_CHANGED: 'URL_CHANGED',
    // Error handling
    ERROR: 'ERROR',
    // Profile management
    GET_PROFILES: 'GET_PROFILES',
    SAVE_PROFILES: 'SAVE_PROFILES',
    IMPORT_PROFILES: 'IMPORT_PROFILES',
    EXPORT_PROFILES: 'EXPORT_PROFILES',
    ACCUMULATE_PROFILE_DATA: 'ACCUMULATE_PROFILE_DATA',
    // Stats
    GET_GLOBAL_STATS: 'GET_GLOBAL_STATS',
    UPDATE_GLOBAL_STATS: 'UPDATE_GLOBAL_STATS',
    GET_BLOCK_STATS: 'GET_BLOCK_STATS',
    // Heartbeat
    HEARTBEAT_PING: 'HEARTBEAT_PING',
    HEARTBEAT_PONG: 'HEARTBEAT_PONG',
    // Settings
    GET_USER_SETTINGS: 'GET_USER_SETTINGS',
    UPDATE_USER_SETTINGS: 'UPDATE_USER_SETTINGS',
    // Auth
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    GET_USER_INFO: 'GET_USER_INFO',
    // Feedback
    SEND_FEEDBACK: 'SEND_FEEDBACK'
};
// Simple message sending with timeout and retry
async function sendMessage(messageData, timeout = 5000, maxRetries = 3) {
    console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Starting message send, attempt 1/' + (maxRetries + 1));
    console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Message data:', messageData);
    console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Timeout:', timeout, 'ms, Max retries:', maxRetries);
    let lastError = new Error('Unknown error');
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Attempt', attempt + 1, 'of', maxRetries + 1);
        try {
            return await new Promise((resolve, reject) => {
                console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Creating timeout timer');
                const timer = setTimeout(() => {
                    console.error('[extension toggle debug] 📤 [POPUP-API] sendMessage: Message timeout after', timeout, 'ms');
                    reject(new Error('Message timeout'));
                }, timeout);
                console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Calling chrome.runtime.sendMessage');
                chrome.runtime.sendMessage(messageData, (response) => {
                    console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Received response from background:', response);
                    clearTimeout(timer);
                    if (chrome.runtime.lastError) {
                        console.error('[extension toggle debug] 📤 [POPUP-API] sendMessage: Chrome runtime error:', chrome.runtime.lastError.message);
                        reject(new Error(chrome.runtime.lastError.message));
                    }
                    else {
                        console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Success, resolving with response');
                        resolve(response);
                    }
                });
            });
        }
        catch (error) {
            lastError = error;
            console.error('[extension toggle debug] 📤 [POPUP-API] sendMessage: Attempt', attempt + 1, 'failed:', error);
            if (attempt < maxRetries) {
                const waitTime = Math.pow(2, attempt) * 500;
                console.log('[extension toggle debug] 📤 [POPUP-API] sendMessage: Waiting', waitTime, 'ms before retry');
                // Wait before retry with exponential backoff
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }
    }
    console.error('[extension toggle debug] 📤 [POPUP-API] sendMessage: All attempts failed, throwing last error:', lastError);
    throw lastError;
}
// API functions for specific operations
const backgroundAPI = {
    // Load user settings from background
    async loadUserSettings() {
        try {
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.GET_USER_SETTINGS
            });
            if (response?.success && response.settings) {
                return {
                    success: true,
                    settings: response.settings
                };
            }
            return { success: false, error: 'Failed to load settings' };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Save shared settings to background (popup-only settings managed locally)
    async saveSharedSettings(settings) {
        try {
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.UPDATE_USER_SETTINGS,
                settings
            });
            return {
                success: response?.success || false,
                error: response?.error
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Legacy method - filters settings to only send shared ones
    async saveUserSettings(settings) {
        const sharedSettings = {};
        if (settings.extensionEnabled !== undefined) {
            sharedSettings.extensionEnabled = settings.extensionEnabled;
        }
        if (settings.profiles !== undefined) {
            sharedSettings.profiles = settings.profiles;
        }
        if (settings.showBlockCounter !== undefined) {
            sharedSettings.showBlockCounter = settings.showBlockCounter;
        }
        return this.saveSharedSettings(sharedSettings);
    },
    // Toggle extension enabled/disabled
    async toggleExtension(enabled) {
        console.log('[extension toggle debug] 🔄 [POPUP-API] toggleExtension: Starting, enabled =', enabled);
        try {
            console.log('[extension toggle debug] 🔄 [POPUP-API] toggleExtension: Calling sendMessage');
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.EXTENSION_TOGGLED,
                enabled
            });
            console.log('[extension toggle debug] 🔄 [POPUP-API] toggleExtension: sendMessage completed, response:', response);
            const result = {
                success: response?.success || false,
                enabled: response?.enabled || false,
                error: response?.error
            };
            console.log('[extension toggle debug] 🔄 [POPUP-API] toggleExtension: Processed result:', result);
            return result;
        }
        catch (error) {
            console.error('[extension toggle debug] 🔄 [POPUP-API] toggleExtension: Exception caught:', error);
            const errorResult = { success: false, error: error.message };
            console.log('[extension toggle debug] 🔄 [POPUP-API] toggleExtension: Returning error result:', errorResult);
            return errorResult;
        }
    },
    // Get current extension state
    async getExtensionState() {
        try {
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.GET_EXTENSION_STATE
            });
            return {
                success: response?.success || false,
                enabled: response?.enabled || false,
                error: response?.error
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Background Communication Methods - Only handles persistence, no state management
    // Save profile data to background (called by state.ts)
    async saveProfiles(profiles) {
        try {
            const message = {
                type: POPUP_MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
                profiles: profiles
            };
            const response = await sendMessage(message);
            return {
                success: response?.success || false,
                error: response?.error
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Send heartbeat ping to background with significant changes flag
    async sendHeartbeat(hasSignificantChanges = false) {
        try {
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.HEARTBEAT_PING,
                hasSignificantChanges: hasSignificantChanges
            });
            return {
                success: response?.type === POPUP_MESSAGE_TYPES.HEARTBEAT_PONG,
                timestamp: response?.timestamp
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Notify background that popup is opened
    async notifyPopupOpened() {
        try {
            // Get current tab info
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            const response = await sendMessage({
                type: 'POPUP_OPENED',
                tabId: tab?.id,
                url: tab?.url
            });
            return {
                success: response?.success || false,
                message: response?.message
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Unhide specific element
    async unhideElement(elementData) {
        try {
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.UNHIDE_ELEMENT,
                ...elementData
            });
            return {
                success: response?.success || false,
                error: response?.error
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Restore all hidden elements
    async restoreAllElements() {
        try {
            const response = await sendMessage({
                type: POPUP_MESSAGE_TYPES.RESTORE_ALL_ELEMENTS
            });
            return {
                success: response?.success || false,
                error: response?.error
            };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    },
    // Block stats are now managed locally by popup - this method is deprecated
    async getBlockStats() {
        return {
            success: false,
            error: 'Block stats are now managed locally by popup state manager'
        };
    }
};
// Export for use in other files
// Add to window for global access in popup
// @ts-ignore - Global window assignment for Chrome extension popup
window.backgroundAPI = backgroundAPI;
