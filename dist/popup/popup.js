"use strict";
async function initializePopup() {
    try {
        // Check if all required modules are available
        if (!window.ui) {
            throw new Error('UI module not loaded');
        }
        if (!window.appState) {
            throw new Error('AppState module not loaded');
        }
        if (!window.backgroundAPI) {
            throw new Error('BackgroundAPI module not loaded');
        }
        window.ui.cacheElements();
        setVersionNumber();
        setupEventListeners();
        setupMessageListeners();
        await loadInitialData();
        await notifyPopupOpened();
        startHeartbeatSystem();
        window.ui.renderCurrentView();
    }
    catch (error) {
        showError('Failed to initialize popup: ' + error.message);
    }
}
async function loadInitialData() {
    try {
        const result = await window.backgroundAPI.loadUserSettings();
        if (result.success && result.settings) {
            const settings = result.settings;
            // If not in power mode, auto-enable the appropriate default profile
            if (!settings.isPowerUserMode && settings.profiles) {
                await autoEnableProfileForCurrentSite(settings.profiles);
            }
            // Fetch block stats for the current site
            const stats = await loadBlockStats();
            window.appState.updateState({
                isExtensionEnabled: settings.extensionEnabled ?? true,
                isPowerUserMode: settings.isPowerUserMode ?? false,
                isCustomizationEnabled: settings.customizationToggle ?? false,
                showBlockCounter: settings.showBlockCounter ?? true,
                profiles: settings.profiles || [],
                blockedCount: stats.blockedCount,
                totalBlocked: stats.totalBlocked
            });
        }
        else {
        }
    }
    catch (error) {
        showError('Failed to load settings: ' + error.message);
    }
}
// Helper function to load global block stats
async function loadBlockStats() {
    let blockedCount = 0;
    let totalBlocked = 0;
    try {
        const statsResult = await window.backgroundAPI.getBlockStats();
        if (statsResult.success && statsResult.globalBlockStats) {
            blockedCount = statsResult.globalBlockStats.blockedToday || 0;
            totalBlocked = statsResult.globalBlockStats.totalBlocked || 0;
        }
    }
    catch (error) {
    }
    return { blockedCount, totalBlocked };
}
// Set up all event listeners
function setupEventListeners() {
    const enableToggle = document.getElementById('enableToggle');
    if (enableToggle) {
        enableToggle.addEventListener('click', handleExtensionToggle);
    }
    else {
    }
    const settingsButton = document.getElementById('settingsButton');
    if (settingsButton) {
        settingsButton.addEventListener('click', (e) => {
            handleSettingsOpen();
        });
    }
    else {
    }
    // Settings page event listeners
    const settingsBackButton = document.getElementById('settingsBackButton');
    if (settingsBackButton) {
        settingsBackButton.addEventListener('click', handleSettingsBack);
    }
    // Settings toggle event listeners
    const settingsPowerUserModeToggle = document.getElementById('settingsPowerUserModeToggle');
    if (settingsPowerUserModeToggle) {
        settingsPowerUserModeToggle.addEventListener('change', handlePowerUserModeToggle);
    }
    const settingsBlockCounterToggle = document.getElementById('settingsBlockCounterToggle');
    if (settingsBlockCounterToggle) {
        settingsBlockCounterToggle.addEventListener('change', handleBlockCounterToggle);
    }
    // Feedback textbox event listener
    const feedbackTextbox = document.getElementById('feedbackTextbox');
    if (feedbackTextbox) {
        feedbackTextbox.addEventListener('input', handleFeedbackTextChange);
        // Initialize button state
        initializeFeedbackButton();
    }
    // Feedback send button event listener
    const feedbackSendButton = document.getElementById('feedbackSendButton');
    if (feedbackSendButton) {
        feedbackSendButton.addEventListener('click', handleFeedbackSend);
    }
    const editProfilesButton = document.getElementById('editProfilesButton');
    if (editProfilesButton) {
        editProfilesButton.addEventListener('click', handleEditProfilesClick);
    }
    const editBackButton = document.getElementById('editBackButton');
    if (editBackButton) {
        editBackButton.addEventListener('click', handleEditBack);
    }
    const editSaveButton = document.getElementById('editSaveButton');
    if (editSaveButton) {
        editSaveButton.addEventListener('click', handleEditSave);
    }
    const editDeleteButton = document.getElementById('editDeleteButton');
    if (editDeleteButton) {
        editDeleteButton.addEventListener('click', handleEditDelete);
    }
    // Edit form inputs
    const editPageTitle = document.getElementById('editPageTitle');
    if (editPageTitle) {
        editPageTitle.addEventListener('input', handleProfileNameChange);
    }
    const editProfileColorInput = document.getElementById('editProfileColorInput');
    if (editProfileColorInput) {
        editProfileColorInput.addEventListener('change', handleColorChange);
    }
    // Tab buttons
    const editWhitelistTab = document.getElementById('editWhitelistTab');
    const editBlacklistTab = document.getElementById('editBlacklistTab');
    if (editWhitelistTab) {
        editWhitelistTab.addEventListener('click', () => switchTab('whitelist'));
    }
    if (editBlacklistTab) {
        editBlacklistTab.addEventListener('click', () => switchTab('blacklist'));
    }
    // Add item input
    const editAddItemInput = document.getElementById('editAddItemInput');
    if (editAddItemInput) {
        editAddItemInput.addEventListener('keypress', handleAddItemKeypress);
    }
    // Send button for edit mode
    const editSendButton = document.getElementById('editSendButton');
    if (editSendButton) {
        editSendButton.addEventListener('click', handleEditSendButtonClick);
    }
    // Reset button
    const editResetButton = document.getElementById('editResetButton');
    if (editResetButton) {
        editResetButton.addEventListener('click', handleResetProfile);
    }
    // Simple mode send button
    const simpleSendButton = document.getElementById('simpleSendButton');
    if (simpleSendButton) {
        simpleSendButton.addEventListener('click', handleSimpleSendButtonClick);
    }
    // Simple mode save button
    const simpleSaveButton = document.getElementById('simpleSaveButton');
    if (simpleSaveButton) {
        simpleSaveButton.addEventListener('click', handleSimpleSaveButtonClick);
    }
    // Website pills
    const websitePills = document.querySelectorAll('.website-pill');
    websitePills.forEach(pill => {
        pill.addEventListener('click', () => toggleWebsite(pill.dataset.website));
    });
}
// Event handlers
// Handle extension toggle
async function handleExtensionToggle() {
    const { state } = window.appState;
    const newEnabled = !state.isExtensionEnabled;
    try {
        const result = await window.backgroundAPI.toggleExtension(newEnabled);
        if (result.success) {
            window.appState.updateState({ isExtensionEnabled: result.enabled });
            window.ui.showNotification({
                type: 'success',
                message: `Extension ${result.enabled ? 'enabled' : 'disabled'}`,
                duration: 2000
            });
        }
        else {
            throw new Error(result.error || 'Failed to toggle extension');
        }
    }
    catch (error) {
        showError('Failed to toggle extension: ' + error.message);
    }
}
function handleSettingsOpen() {
    window.appState.updateState({ currentView: 'settings' });
    // Reset feedback form when opening settings
    resetFeedbackForm();
}
// Handle settings back button - save settings and return to main
async function handleSettingsBack() {
    const powerUserToggle = document.getElementById('settingsPowerUserModeToggle');
    const blockCounterToggle = document.getElementById('settingsBlockCounterToggle');
    const newPowerUserMode = powerUserToggle?.checked || false;
    const newShowBlockCounter = blockCounterToggle?.checked ?? true;
    try {
        const newSettings = {
            isPowerUserMode: newPowerUserMode,
            showBlockCounter: newShowBlockCounter,
            extensionEnabled: window.appState.state.isExtensionEnabled,
            profiles: window.appState.state.profiles // Already an array
        };
        const result = await window.backgroundAPI.saveUserSettings(newSettings);
        if (result.success) {
            window.appState.updateState({
                isPowerUserMode: newPowerUserMode,
                showBlockCounter: newShowBlockCounter
            });
            window.ui.showNotification({
                type: 'success',
                message: 'Settings saved successfully',
                duration: 2000
            });
        }
        else {
            throw new Error(result.error || 'Failed to save settings');
        }
    }
    catch (error) {
        showError('Failed to save settings: ' + error.message);
    }
    // Reset feedback form and navigate back to main view
    resetFeedbackForm();
    window.appState.updateState({ currentView: 'main' });
}
// Handle power user mode toggle change
function handlePowerUserModeToggle(e) {
    const isEnabled = e.target.checked;
    window.appState.updateState({ isPowerUserMode: isEnabled });
}
// Handle block counter toggle change
function handleBlockCounterToggle(e) {
    const isEnabled = e.target.checked;
    window.appState.updateState({ showBlockCounter: isEnabled });
}
// Handle feedback textbox input change
function handleFeedbackTextChange(e) {
    const feedbackSendButton = document.getElementById('feedbackSendButton');
    const hasText = e.target.value.trim().length > 0;
    if (feedbackSendButton) {
        feedbackSendButton.disabled = !hasText;
    }
}
// Initialize feedback button state
function initializeFeedbackButton() {
    const feedbackSendButton = document.getElementById('feedbackSendButton');
    const feedbackTextbox = document.getElementById('feedbackTextbox');
    if (feedbackSendButton && feedbackTextbox) {
        // Ensure button starts disabled if textbox is empty
        const hasText = feedbackTextbox.value.trim().length > 0;
        feedbackSendButton.disabled = !hasText;
    }
}
// Handle feedback send button click
async function handleFeedbackSend() {
    const feedbackSendButton = document.getElementById('feedbackSendButton');
    const feedbackTextbox = document.getElementById('feedbackTextbox');
    if (!feedbackSendButton || !feedbackTextbox)
        return;
    const feedbackText = feedbackTextbox.value.trim();
    if (!feedbackText)
        return;
    // Disable both button and textbox
    feedbackSendButton.disabled = true;
    feedbackTextbox.disabled = true;
    try {
        // Get visitor ID from Chrome local storage
        const storageResult = await chrome.storage.local.get(['topaz_visitor_id']);
        const visitorId = storageResult.topaz_visitor_id || 'unknown';
        // Send feedback to Discord webhook
        const webhookUrl = 'https://discord.com/api/webhooks/1397948611500707921/LKipw-Nh-9sUTj_hYj9IQffO7RDAfGYHuZeQf1mLUg_8ji52DNHK0GH9H9s_pttEeIdM';
        const payload = {
            content: `\`${visitorId}\`\n\n${feedbackText}`
        };
        console.log('Sending webhook payload:', payload);
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        console.log('Webhook response status:', response.status);
        if (!response.ok) {
            const errorText = await response.text();
            console.log('Webhook error response:', errorText);
            throw new Error(`Failed to send feedback: ${response.status}`);
        }
    }
    catch (error) {
        console.error('Failed to send feedback:', error);
    }
    // Always show success state regardless of webhook result
    feedbackTextbox.value = '';
    feedbackTextbox.style.position = 'relative';
    feedbackTextbox.style.textAlign = 'center';
    feedbackTextbox.style.color = 'var(--color-success)';
    feedbackTextbox.style.fontWeight = 'var(--font-weight-semibold)';
    feedbackTextbox.placeholder = 'Thanks for the feedback!';
    // Change cursor to indicate disabled state
    feedbackTextbox.style.cursor = 'not-allowed';
}
// Reset feedback form to initial state
function resetFeedbackForm() {
    const feedbackSendButton = document.getElementById('feedbackSendButton');
    const feedbackTextbox = document.getElementById('feedbackTextbox');
    if (!feedbackSendButton || !feedbackTextbox)
        return;
    // Re-enable controls
    feedbackTextbox.disabled = false;
    feedbackSendButton.disabled = true;
    // Reset textbox styling and content
    feedbackTextbox.value = '';
    feedbackTextbox.style.position = '';
    feedbackTextbox.style.textAlign = '';
    feedbackTextbox.style.color = '';
    feedbackTextbox.style.fontWeight = '';
    feedbackTextbox.style.cursor = '';
    feedbackTextbox.placeholder = 'Share your thoughts, suggestions, or report issues...';
}
// Handle edit profiles button click
function handleEditProfilesClick() {
    const { state } = window.appState;
    if (state.isEditMode) {
        // Exit edit mode
        window.appState.updateState({
            isEditMode: false,
            currentView: 'main'
        });
    }
    else {
        // Enter edit mode
        window.appState.updateState({
            isEditMode: true,
            currentView: 'main'
        });
    }
}
// Start edit mode (new profile)
function startEditMode(profileName = null) {
    const { state } = window.appState;
    let profileData = null;
    if (profileName) {
        profileData = window.appState.getProfile(profileName);
    }
    // Set up temp data for editing
    const tempData = {
        profileName: profileData?.profileName || '',
        colour: profileData?.colour || '#ff9823',
        whitelistTags: [...(profileData?.whitelistTags || [])],
        blacklistTags: [...(profileData?.blacklistTags || [])],
        allowedWebsites: [...(profileData?.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'])],
        isEnabled: profileData?.isEnabled ?? true,
        originalData: profileData ? JSON.parse(JSON.stringify(profileData)) : null
    };
    window.appState.updateState({
        currentView: 'edit',
        isEditMode: true,
        editingProfile: profileName,
        tempProfileData: tempData,
        activeTab: 'blacklist'
    });
}
// Handle edit back button
function handleEditBack() {
    window.appState.updateState({
        currentView: 'main',
        isEditMode: false,
        editingProfile: null,
        tempProfileData: {
            profileName: '',
            colour: '#ff9823',
            whitelistTags: [],
            blacklistTags: [],
            allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
            isEnabled: true,
            originalData: null
        }
    });
}
// Handle edit save button
async function handleEditSave() {
    const { state } = window.appState;
    const tempData = state.tempProfileData;
    try {
        // Validate profile data
        const validation = window.appState.validateProfile(tempData, !state.editingProfile);
        if (!validation.isValid) {
            throw new Error(validation.errors.join(', '));
        }
        // Save profile
        if (state.editingProfile) {
            window.appState.updateProfile(state.editingProfile, tempData);
        }
        else {
            window.appState.createProfile(tempData);
        }
        // Save to background - profiles are already an array
        const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
        if (result.success) {
            window.ui.showNotification({
                type: 'success',
                message: 'Profile saved successfully',
                duration: 2000
            });
            // Return to main view
            window.appState.updateState({
                currentView: 'main',
                isEditMode: false,
                editingProfile: null,
                tempProfileData: {
                    profileName: '',
                    colour: '#ff9823',
                    whitelistTags: [],
                    blacklistTags: [],
                    allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
                    isEnabled: true,
                    originalData: null
                }
            });
        }
        else {
            throw new Error(result.error || 'Failed to save profile');
        }
    }
    catch (error) {
        showError('Failed to save profile: ' + error.message);
    }
}
// Handle edit delete button
function handleEditDelete() {
    const { state } = window.appState;
    if (!state.editingProfile)
        return;
    window.ui.showDialog({
        title: 'Delete Profile',
        message: `Are you sure you want to delete the profile "${state.editingProfile}"?`,
        buttons: [
            {
                text: 'Cancel',
                onClick: () => true
            },
            {
                text: 'Delete',
                primary: true,
                onClick: async () => {
                    try {
                        window.appState.deleteProfile(state.editingProfile);
                        // Save to background - profiles are already an array
                        const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
                        if (result.success) {
                            window.ui.showNotification({
                                type: 'success',
                                message: 'Profile deleted successfully',
                                duration: 2000
                            });
                            // Return to main view
                            window.appState.updateState({
                                currentView: 'main',
                                isEditMode: false,
                                editingProfile: null,
                                tempProfileData: {
                                    profileName: '',
                                    colour: '#ff9823',
                                    whitelistTags: [],
                                    blacklistTags: [],
                                    allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
                                    isEnabled: true,
                                    originalData: null
                                }
                            });
                        }
                        else {
                            throw new Error(result.error || 'Failed to delete profile');
                        }
                    }
                    catch (error) {
                        showError('Failed to delete profile: ' + error.message);
                    }
                    return true; // Close dialog
                }
            }
        ]
    });
}
// Handle profile name change
function handleProfileNameChange(e) {
    window.appState.setNestedState('tempProfileData.profileName', e.target.value);
}
// Handle color change
function handleColorChange(e) {
    window.appState.setNestedState('tempProfileData.colour', e.target.value);
}
// Switch tabs in edit mode
function switchTab(tabName) {
    window.appState.updateState({ activeTab: tabName });
    if (window.ui && window.ui.setActiveTab) {
        window.ui.setActiveTab(tabName);
    }
}
// Handle add item keypress
function handleAddItemKeypress(e) {
    if (e.key === 'Enter') {
        const value = e.target.value.trim();
        if (value) {
            addTag(value);
            e.target.value = '';
        }
    }
}
// Handle edit mode send button click
function handleEditSendButtonClick() {
    const editAddItemInput = document.getElementById('editAddItemInput');
    if (editAddItemInput) {
        const value = editAddItemInput.value.trim();
        if (value) {
            addTag(value);
            editAddItemInput.value = '';
        }
    }
}
// Handle simple mode send button click
function handleSimpleSendButtonClick() {
    const simpleAddItemInput = document.getElementById('simpleAddItemInput');
    if (simpleAddItemInput && !simpleAddItemInput.disabled) {
        const value = simpleAddItemInput.value.trim();
        if (value) {
            addItemToSimpleMode();
        }
    }
}
// Handle simple mode save button click
function handleSimpleSaveButtonClick() {
    window.close();
}
// Add tag to current list
function addTag(tag) {
    const { state } = window.appState;
    const listType = state.activeTab === 'whitelist' ? 'whitelistTags' : 'blacklistTags';
    const currentList = state.tempProfileData?.[listType] || [];
    if (!currentList.includes(tag)) {
        currentList.push(tag);
        window.appState.setNestedState(`tempProfileData.${listType}`, currentList);
        if (window.ui && window.ui.renderTagChips) {
            window.ui.renderTagChips();
        }
    }
}
// Remove tag from list
function removeTag(tag, listType) {
    const { state } = window.appState;
    const currentList = state.tempProfileData?.[listType] || [];
    const newList = currentList.filter(t => t !== tag);
    window.appState.setNestedState(`tempProfileData.${listType}`, newList);
    if (window.ui && window.ui.renderTagChips) {
        window.ui.renderTagChips();
    }
}
// Handle reset profile
function handleResetProfile() {
    const { state } = window.appState;
    if (state.tempProfileData?.originalData) {
        // Reset to original data
        const original = state.tempProfileData.originalData;
        window.appState.updateState({
            tempProfileData: {
                profileName: original.profileName,
                colour: original.colour,
                whitelistTags: [...original.whitelistTags],
                blacklistTags: [...original.blacklistTags],
                allowedWebsites: [...original.allowedWebsites],
                isEnabled: original.isEnabled,
                originalData: original
            }
        });
    }
    else {
        // Reset to defaults for new profile
        window.appState.updateState({
            tempProfileData: {
                profileName: '',
                colour: '#ff9823',
                whitelistTags: [],
                blacklistTags: [],
                allowedWebsites: ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
                isEnabled: true,
                originalData: null
            }
        });
    }
}
// Toggle website in allowed list
function toggleWebsite(website) {
    const { state } = window.appState;
    const currentList = state.tempProfileData?.allowedWebsites || [];
    let newList;
    if (currentList.includes(website)) {
        newList = currentList.filter(w => w !== website);
    }
    else {
        newList = [...currentList, website];
    }
    window.appState.setNestedState('tempProfileData.allowedWebsites', newList);
    if (window.ui && window.ui.renderWebsitePills) {
        window.ui.renderWebsitePills();
    }
}
async function toggleProfile(profileName) {
    try {
        window.appState.toggleProfileEnabled(profileName);
        const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
        if (!result.success) {
            // Revert on failure
            window.appState.toggleProfileEnabled(profileName);
            throw new Error(result.error || 'Failed to toggle profile');
        }
    }
    catch (error) {
        showError('Failed to toggle profile: ' + error.message);
    }
}
// Toggle default profile with special behavior
async function toggleDefaultProfile(profileName) {
    try {
        const { state } = window.appState;
        // Check if any default profile is currently enabled
        const anyDefaultEnabled = state.profiles.some(p => p.isDefault && p.isEnabled);
        const isEnabling = !anyDefaultEnabled;
        if (isEnabling) {
            // Try to get current tab URL to determine which site we're on
            let hostname = null;
            try {
                const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                if (tab && tab.url) {
                    const url = new URL(tab.url);
                    hostname = url.hostname.toLowerCase().replace(/^www\./, '');
                }
            }
            catch (error) {
            }
            let profileToEnable = null;
            if (hostname) {
                // Find the matching default profile for the current site
                profileToEnable = state.profiles.find(profile => {
                    return profile.isDefault &&
                        profile.allowedWebsites &&
                        profile.allowedWebsites.some(website => {
                            const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
                            return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
                        });
                });
            }
            // If no matching profile found, use the first default profile as fallback
            if (!profileToEnable) {
                profileToEnable = state.profiles.find(p => p.isDefault);
            }
            if (profileToEnable) {
                // Disable all default profiles first
                state.profiles.forEach(p => {
                    if (p.isDefault) {
                        p.isEnabled = false;
                    }
                });
                // Enable the selected profile
                profileToEnable.isEnabled = true;
                // Update state and save
                window.appState.updateState({ profiles: state.profiles });
                const result = await window.backgroundAPI.saveProfiles(state.profiles);
                if (!result.success) {
                    throw new Error(result.error || 'Failed to update profiles');
                }
                // Show notification about what happened
                const message = hostname && profileToEnable.allowedWebsites?.some(website => {
                    const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
                    return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
                })
                    ? `Enabled default profile for ${profileToEnable.profileName}`
                    : `Enabled default profile (${profileToEnable.profileName})`;
                window.ui.showNotification({
                    type: 'success',
                    message,
                    duration: 3000
                });
            }
            else {
                // No default profiles exist at all
                window.ui.showNotification({
                    type: 'warning',
                    message: 'No default profiles available',
                    duration: 3000
                });
            }
        }
        else {
            // When disabling, disable all default profiles
            state.profiles.forEach(p => {
                if (p.isDefault) {
                    p.isEnabled = false;
                }
            });
            // Update state and save
            window.appState.updateState({ profiles: state.profiles });
            const result = await window.backgroundAPI.saveProfiles(state.profiles);
            if (!result.success) {
                throw new Error(result.error || 'Failed to update profiles');
            }
            window.ui.showNotification({
                type: 'info',
                message: 'Default profile disabled',
                duration: 3000
            });
        }
    }
    catch (error) {
        showError('Failed to toggle default profile: ' + error.message);
    }
}
// Show profile context menu (edit/delete)
function showProfileContextMenu(event, profileName) {
    // Simple context menu implementation
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.position = 'fixed';
    menu.style.left = event.clientX + 'px';
    menu.style.top = event.clientY + 'px';
    menu.innerHTML = `
    <div class="context-menu-item" data-action="edit">Edit Profile</div>
    <div class="context-menu-item" data-action="delete">Delete Profile</div>
  `;
    document.body.appendChild(menu);
    // Handle clicks
    menu.addEventListener('click', (e) => {
        const action = e.target.dataset.action;
        if (action === 'edit') {
            startEditMode(profileName);
        }
        else if (action === 'delete') {
            // Call delete handler
            window.appState.updateState({ editingProfile: profileName });
            handleEditDelete();
        }
        document.body.removeChild(menu);
    });
    // Remove on outside click
    setTimeout(() => {
        document.addEventListener('click', () => {
            if (menu.parentNode) {
                document.body.removeChild(menu);
            }
        }, { once: true });
    }, 0);
}
// Auto-enable appropriate default profile for current site
async function autoEnableProfileForCurrentSite(profiles) {
    try {
        // Get current tab URL
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.url) {
            return;
        }
        const url = new URL(tab.url);
        const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
        // Find matching default profile for this site
        const matchingProfile = profiles.find(profile => {
            return profile.isDefault &&
                profile.allowedWebsites &&
                profile.allowedWebsites.some(website => {
                    const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
                    return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
                });
        });
        if (matchingProfile) {
            // Disable only other default profiles, leave non-default profiles alone
            profiles.forEach(profile => {
                if (profile.isDefault && profile !== matchingProfile) {
                    profile.isEnabled = false;
                }
            });
            // Enable the matching profile
            matchingProfile.isEnabled = true;
            // Save changes to background
            const saveResult = await window.backgroundAPI.saveProfiles(profiles);
            if (saveResult.success) {
            }
            else {
            }
        }
        else {
        }
    }
    catch (error) {
    }
}
// Utility functions
// Set version number from manifest
function setVersionNumber() {
    try {
        const manifestData = chrome.runtime.getManifest();
        const versionElement = document.getElementById('versionNumber');
        if (versionElement && manifestData.version) {
            versionElement.textContent = `v${manifestData.version}`;
        }
    }
    catch (error) {
    }
}
// Show error message
function showError(message) {
    window.ui.showDialog({
        title: 'Error',
        message: message,
        buttons: [{ text: 'OK', primary: true }]
    });
}
// Set up message listeners for background communication
function setupMessageListeners() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        switch (message.type) {
            case 'HEARTBEAT_PING':
                sendResponse({
                    type: 'HEARTBEAT_PONG',
                    timestamp: Date.now()
                });
                break;
            default:
                break;
        }
    });
}
// Notify background that popup is opened (using API)
async function notifyPopupOpened() {
    try {
        const result = await window.backgroundAPI.notifyPopupOpened();
        if (!result.success) {
        }
    }
    catch (error) {
    }
}
// Start periodic heartbeat system
function startHeartbeatSystem() {
    const heartbeatInterval = setInterval(async () => {
        try {
            const result = await window.backgroundAPI.sendHeartbeat();
            if (!result.success) {
            }
        }
        catch (error) {
        }
    }, 100);
    // Also refresh stats periodically
    const statsInterval = setInterval(async () => {
        try {
            const stats = await loadBlockStats();
            window.appState.updateState({
                blockedCount: stats.blockedCount,
                totalBlocked: stats.totalBlocked
            });
            // Also update the UI immediately to refresh stats
            window.ui.renderStats(stats.blockedCount, stats.totalBlocked);
        }
        catch (error) {
        }
    }, 2000); // Refresh every 2 seconds
    // Clean up intervals when popup closes
    window.addEventListener('beforeunload', () => {
        clearInterval(heartbeatInterval);
        clearInterval(statsInterval);
    });
}
// Make functions available globally for UI callbacks
window.toggleProfile = toggleProfile;
window.toggleDefaultProfile = toggleDefaultProfile;
window.startEditMode = startEditMode;
window.showProfileContextMenu = showProfileContextMenu;
window.removeTag = removeTag;
// Debug: Check if DOM is ready
// Initialize popup immediately since scripts are loaded at end of body
initializePopup();
