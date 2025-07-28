"use strict";
// @ts-nocheck - Chrome extension content script using global objects
const ALLOWED_WEBSITES = [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'x.com',
    'twitter.com',
    'linkedin.com',
    'reddit.com'
];
/**
 * Load the CSS file for the content script
 */
function loadCSS() {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.type = 'text/css';
    link.href = chrome.runtime.getURL('content/content.css');
    document.head.appendChild(link);
}
/**
 * Check if the page is ready for extension initialization
 * Ensures page is visible and not a special browser page
 */
function isPageReady() {
    return document.visibilityState === 'visible' &&
        !document.hidden &&
        window.location.href !== 'chrome://newtab/' &&
        window.location.href !== 'about:blank';
}
/**
 * Check if current website is in the allowed list
 * Supports both exact matches and subdomain matches
 */
function isAllowedWebsite() {
    const currentHostname = window.location.hostname.toLowerCase();
    const isAllowed = ALLOWED_WEBSITES.some((allowedSite) => currentHostname === allowedSite || currentHostname.endsWith('.' + allowedSite));
    return isAllowed;
}
/**
 * Handle initial content extraction when page is ready
 * Sets up visibility change listeners for delayed page loading
 */
async function handleInitialExtraction(controller) {
    if (isPageReady()) {
        await controller.enable();
        return;
    }
    const onVisibilityChange = () => {
        if (isPageReady()) {
            document.removeEventListener('visibilitychange', onVisibilityChange);
            controller.enable();
        }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
}
/**
 * Initialize the Topaz extension on supported websites
 * Main entry point for content script execution
 */
function initialize() {
    if (!isAllowedWebsite()) {
        return;
    }
    loadCSS();
    const controller = new window.TopazContent.ExtensionController();
    // Add controller to global window object for debugging and external access
    window.__topazController = controller;
    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            handleInitialExtraction(controller);
        });
    }
    else {
        handleInitialExtraction(controller);
    }
}
// Initialize the extension
initialize();
