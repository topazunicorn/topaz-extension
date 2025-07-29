import { toggleExtension } from './background-api.js';
import { renderUI } from './ui.js';
/**
 * Handles the click event for the global extension toggle.
 */
export async function handleToggleExtension(state) {
    const isEnabled = !state.isExtensionEnabled;
    state.isExtensionEnabled = isEnabled;
    // Optimistically update the UI to feel responsive.
    renderUI(state);
    const response = await toggleExtension(isEnabled);
    if (!response.success) {
        // If the API call fails, revert the state and UI.
        state.isExtensionEnabled = !isEnabled;
        renderUI(state);
        // Optionally, show an error notification to the user.
        alert("Failed to toggle extension state. Please try again.");
    }
}
