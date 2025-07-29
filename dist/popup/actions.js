import { updateCustomLists } from './background-api.js';
import { renderUI } from './ui.js';
/**
 * Adds a tag to the specified list, updates the background, and re-renders the UI.
 */
export function addTag(tag, listType, state) {
    if (state.isLoading || !state.siteSettings || typeof state.siteSettings === 'string')
        return;
    const list = listType === 'whitelist' ? state.siteSettings.customWhitelist : state.siteSettings.customBlacklist;
    // Prevent duplicate tags.
    if (!list.includes(tag)) {
        list.push(tag);
        // After modifying the local state, persist it to the background.
        persistChanges(state);
    }
}
/**
 * Removes a tag from the specified list, updates the background, and re-renders the UI.
 */
export function removeTag(tag, listType, state) {
    if (state.isLoading || !state.siteSettings || typeof state.siteSettings === 'string')
        return;
    const list = listType === 'whitelist' ? state.siteSettings.customWhitelist : state.siteSettings.customBlacklist;
    const index = list.indexOf(tag);
    if (index > -1) {
        list.splice(index, 1);
        // After modifying the local state, persist it to the background.
        persistChanges(state);
    }
}
/**
 * Persists the current custom lists to the background script.
 * This is a central function to avoid race conditions.
 */
async function persistChanges(state) {
    if (!state.hostname || !state.siteSettings || typeof state.siteSettings === 'string')
        return;
    // Immediately re-render the UI for a snappy user experience.
    renderUI(state);
    // Send the update to the background.
    await updateCustomLists(state.hostname, state.siteSettings.customWhitelist, state.siteSettings.customBlacklist);
    // Note: We don't need to handle the response here unless we want to show an error/success state.
    // The background is the source of truth, and the popup state is ephemeral.
}
