// @ts-nocheck - Chrome extension popup using global window objects
/**
 * Main popup initialization and event handling
 * Manages popup lifecycle, user interactions, and background communication
 */

// Type definitions - duplicated for popup compatibility
interface Profile {
  profileName: string;
  isEnabled: boolean;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  colour: string;
  isDefault?: boolean;
}

interface MessageResponse {
  success: boolean;
  data?: any;
  error?: string;
}

interface ExtensionState {
  isEnabled: boolean;
  lastEnabledTime?: string;
  isPowerUserMode: boolean;
  customizationToggle: boolean;
  showBlockCounter: boolean;
  apiUrl: string;
  authToken?: string;
  userId?: string;
  userEmail?: string;
  userDisplayName?: string;
  profiles: Profile[];
}

// Interfaces for popup-specific functionality
interface AppState {
  state: PopupAppState;
  updateState: (changes: Partial<PopupAppState>) => void;
  setNestedState: (path: string, value: any) => void;
  getNestedState: (path: string) => any;
  createProfile: (profileData: Partial<Profile>) => void;
  updateProfile: (profileName: string, profileData: Partial<Profile>) => void;
  deleteProfile: (profileName: string) => void;
  validateProfile: (profileData: Partial<Profile>, isNew?: boolean) => ValidationResult;
  getProfile: (profileName: string) => Profile | undefined;
  toggleProfileEnabled: (profileName: string) => void;
}

interface PopupAppState {
  isExtensionEnabled: boolean;
  isPowerUserMode: boolean;
  isCustomizationEnabled: boolean;
  showBlockCounter: boolean;
  currentView: 'main' | 'edit' | 'settings';
  isEditMode: boolean;
  activeTab: 'whitelist' | 'blacklist';
  profiles: Profile[];
  editingProfile: string | null;
  tempProfileData: TempProfileData;
  blockedCount: number;
  totalBlocked: number;
  isLoading: boolean;
  error: string | null;
}

interface TempProfileData {
  profileName: string;
  colour: string;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  isEnabled: boolean;
  originalData: Profile | null;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}



interface NotificationConfig {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

interface DialogConfig {
  title: string;
  message: string;
  buttons: DialogButton[];
}

interface DialogButton {
  text: string;
  primary?: boolean;
  onClick?: () => boolean | void;
}

interface BlockStats {
  blockedCount: number;
  totalBlocked: number;
}

// Note: backgroundAPI and ui are available globally via window

// Note: Global functions will be attached to window directly
// @ts-ignore - Chrome extension popup global context

async function initializePopup(): Promise<void> {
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

  } catch (error: any) {
    showError('Failed to initialize popup: ' + error.message);
  }
}

async function loadInitialData(): Promise<void> {
  try {
    // Initialize popup state manager first (loads popup-local state)
    await window.appState.initialize();
    console.log('[POPUP] Initial popup state after initialize:', {
      customizationToggle: window.appState.state.customizationToggle,
      isPowerUserMode: window.appState.state.isPowerUserMode
    });
    
    // Then load shared state from background
    const result = await window.backgroundAPI.loadUserSettings();
    
    if (result.success && result.settings) {
      const settings = result.settings;
      
      // Auto-enable the appropriate default profile based on current site
      if (settings.profiles) {
        await autoEnableProfileForCurrentSite(settings.profiles);
      }
      
      // Update shared state from background
      window.appState.updateSharedState({
        isExtensionEnabled: settings.extensionEnabled ?? true,
        showBlockCounter: settings.showBlockCounter ?? true,
        profiles: settings.profiles || []
      });
    }
  } catch (error: any) {
    showError('Failed to load settings: ' + error.message);
  }
}

// Block stats are now managed locally by PopupStateManager

// Set up all event listeners
function setupEventListeners(): void {
  const enableToggle = document.getElementById('enableToggle') as HTMLElement | null;
  if (enableToggle) {
    enableToggle.addEventListener('click', handleExtensionToggle);
  }
  
  const settingsButton = document.getElementById('settingsButton') as HTMLElement | null;
  if (settingsButton) {
    settingsButton.addEventListener('click', handleSettingsOpen);
  }
  
  // Settings page event listeners
  const settingsBackButton = document.getElementById('settingsBackButton') as HTMLElement | null;
  if (settingsBackButton) {
    settingsBackButton.addEventListener('click', handleSettingsBack);
  }
  
  // Settings toggle event listeners
  const settingsPowerUserModeToggle = document.getElementById('settingsPowerUserModeToggle') as HTMLInputElement | null;
  if (settingsPowerUserModeToggle) {
    settingsPowerUserModeToggle.addEventListener('change', handlePowerUserModeToggle);
  }
  
  const settingsBlockCounterToggle = document.getElementById('settingsBlockCounterToggle') as HTMLInputElement | null;
  if (settingsBlockCounterToggle) {
    settingsBlockCounterToggle.addEventListener('change', handleBlockCounterToggle);
  }
  
  const simpleCustomizationToggle = document.getElementById('simpleCustomizationToggle') as HTMLInputElement | null;
  console.log('[POPUP] Setup: simpleCustomizationToggle element found:', !!simpleCustomizationToggle);
  if (simpleCustomizationToggle) {
    simpleCustomizationToggle.addEventListener('change', handleCustomizationToggle);
    console.log('[POPUP] Setup: Added event listener to simpleCustomizationToggle');
  }
  
  // Feedback textbox event listener
  const feedbackTextbox = document.getElementById('feedbackTextbox') as HTMLTextAreaElement | null;
  if (feedbackTextbox) {
    feedbackTextbox.addEventListener('input', handleFeedbackTextChange);
    initializeFeedbackButton();
  }
  
  // Feedback send button event listener
  const feedbackSendButton = document.getElementById('feedbackSendButton') as HTMLButtonElement | null;
  if (feedbackSendButton) {
    feedbackSendButton.addEventListener('click', handleFeedbackSend);
  }

  // Profile management buttons
  const editProfilesButton = document.getElementById('editProfilesButton') as HTMLElement | null;
  if (editProfilesButton) {
    editProfilesButton.addEventListener('click', handleEditProfilesClick);
  }
  
  const editBackButton = document.getElementById('editBackButton') as HTMLElement | null;
  if (editBackButton) {
    editBackButton.addEventListener('click', handleEditBack);
  }
  
  const editSaveButton = document.getElementById('editSaveButton') as HTMLElement | null;
  if (editSaveButton) {
    editSaveButton.addEventListener('click', handleEditSave);
  }

  const editDeleteButton = document.getElementById('editDeleteButton') as HTMLElement | null;
  if (editDeleteButton) {
    editDeleteButton.addEventListener('click', handleEditDelete);
  }
  
  // Edit form inputs
  const editPageTitle = document.getElementById('editPageTitle') as HTMLInputElement | null;
  if (editPageTitle) {
    editPageTitle.addEventListener('input', handleProfileNameChange);
  }
  
  const editProfileColorInput = document.getElementById('editProfileColorInput') as HTMLInputElement | null;
  if (editProfileColorInput) {
    editProfileColorInput.addEventListener('change', handleColorChange);
  }
  
  // Tab buttons
  const editWhitelistTab = document.getElementById('editWhitelistTab') as HTMLElement | null;
  const editBlacklistTab = document.getElementById('editBlacklistTab') as HTMLElement | null;
  if (editWhitelistTab) {
    editWhitelistTab.addEventListener('click', () => switchTab('whitelist'));
  }
  if (editBlacklistTab) {
    editBlacklistTab.addEventListener('click', () => switchTab('blacklist'));
  }
  
  // Add item input
  const editAddItemInput = document.getElementById('editAddItemInput') as HTMLInputElement | null;
  if (editAddItemInput) {
    editAddItemInput.addEventListener('keypress', handleAddItemKeypress);
  }
  
  // Send button for edit mode
  const editSendButton = document.getElementById('editSendButton') as HTMLElement | null;
  if (editSendButton) {
    editSendButton.addEventListener('click', handleEditSendButtonClick);
  }
  
  // Reset button
  const editResetButton = document.getElementById('editResetButton') as HTMLElement | null;
  if (editResetButton) {
    editResetButton.addEventListener('click', handleResetProfile);
  }
  
  // Simple mode send button
  const simpleSendButton = document.getElementById('simpleSendButton') as HTMLElement | null;
  if (simpleSendButton) {
    simpleSendButton.addEventListener('click', handleSimpleSendButtonClick);
  }
  
  // Simple mode save button
  const simpleSaveButton = document.getElementById('simpleSaveButton') as HTMLElement | null;
  if (simpleSaveButton) {
    simpleSaveButton.addEventListener('click', handleSimpleSaveButtonClick);
  }
  
  // Website pills
  const websitePills = document.querySelectorAll('.website-pill') as NodeListOf<HTMLElement>;
  websitePills.forEach(pill => {
    pill.addEventListener('click', () => {
      const website = pill.dataset.website;
      if (website) {
        toggleWebsite(website);
      }
    });
  });
}


// Handle extension toggle
async function handleExtensionToggle(): Promise<void> {
  console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Starting extension toggle');
  
  const { state } = window.appState;
  console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Current extension state:', state.isExtensionEnabled);
  
  const newEnabled = !state.isExtensionEnabled;
  console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Target state:', newEnabled);
  
  try {
    console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Calling backgroundAPI.toggleExtension');
    
    const result = await window.backgroundAPI.toggleExtension(newEnabled);
    console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Received result from backgroundAPI:', result);
    
    if (result.success) {
      console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Success! Updating app state');
      window.appState.updateState({ isExtensionEnabled: result.enabled });
      console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: App state updated, showing notification');
      
      window.ui.showNotification({
        type: 'success',
        message: `Extension ${result.enabled ? 'enabled' : 'disabled'}`,
        duration: 2000
      });
      console.log('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Notification shown successfully');
    } else {
      console.error('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Background API returned failure:', result.error);
      throw new Error(result.error || 'Failed to toggle extension');
    }
  } catch (error: any) {
    console.error('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Exception caught:', error);
    console.error('[extension toggle debug] 🔘 [POPUP] handleExtensionToggle: Error stack:', error.stack);
    showError('Failed to toggle extension: ' + error.message);
  }
}

function handleSettingsOpen(): void {
  window.appState.updateState({ currentView: 'settings' });
  resetFeedbackForm();
}

// Handle settings back button - save settings and return to main
async function handleSettingsBack(): Promise<void> {
  const powerUserToggle = document.getElementById('settingsPowerUserModeToggle') as HTMLInputElement | null;
  const blockCounterToggle = document.getElementById('settingsBlockCounterToggle') as HTMLInputElement | null;
  
  const newPowerUserMode = powerUserToggle?.checked || false;
  const newShowBlockCounter = blockCounterToggle?.checked ?? true;
  
  try {
    // Update popup-local state first (this will save to popup Chrome storage)
    window.appState.updateState({ 
      isPowerUserMode: newPowerUserMode
    });
    
    // Save shared settings to background
    const sharedSettings = {
      showBlockCounter: newShowBlockCounter,
      extensionEnabled: window.appState.state.isExtensionEnabled,
      profiles: window.appState.state.profiles
    };
    
    const result = await window.backgroundAPI.saveSharedSettings(sharedSettings);
    
    if (result.success) {
      // Update shared state
      window.appState.updateState({ 
        showBlockCounter: newShowBlockCounter
      });
      
      window.ui.showNotification({
        type: 'success',
        message: 'Settings saved successfully',
        duration: 2000
      });
    } else {
      throw new Error(result.error || 'Failed to save settings');
    }
  } catch (error: any) {
    showError('Failed to save settings: ' + error.message);
  }
  
  resetFeedbackForm();
  window.appState.updateState({ currentView: 'main' });
}

// Handle power user mode toggle change
function handlePowerUserModeToggle(e: Event): void {
  const target = e.target as HTMLInputElement;
  const isEnabled = target.checked;
  // Update local state (will auto-save to popup Chrome storage)
  window.appState.updateState({ isPowerUserMode: isEnabled });
}

// Handle block counter toggle change
function handleBlockCounterToggle(e: Event): void {
  const target = e.target as HTMLInputElement;
  const isEnabled = target.checked;
  // This is shared state, will be saved when settings back button is clicked
  window.appState.updateState({ showBlockCounter: isEnabled });
}

// Handle customization toggle change
function handleCustomizationToggle(e: Event): void {
  const target = e.target as HTMLInputElement;
  const isEnabled = target.checked;
  console.log('[POPUP] Customization toggle changed:', isEnabled);
  
  // Update local state (will auto-save to popup Chrome storage)
  window.appState.updateState({ customizationToggle: isEnabled });
  
  console.log('[POPUP] Customization toggle state updated in appState:', window.appState.state.customizationToggle);
}

// Handle feedback textbox input change
function handleFeedbackTextChange(e: Event): void {
  const target = e.target as HTMLTextAreaElement;
  const feedbackSendButton = document.getElementById('feedbackSendButton') as HTMLButtonElement | null;
  const hasText = target.value.trim().length > 0;
  
  if (feedbackSendButton) {
    feedbackSendButton.disabled = !hasText;
  }
}

// Initialize feedback button state
function initializeFeedbackButton(): void {
  const feedbackSendButton = document.getElementById('feedbackSendButton') as HTMLButtonElement | null;
  const feedbackTextbox = document.getElementById('feedbackTextbox') as HTMLTextAreaElement | null;
  
  if (feedbackSendButton && feedbackTextbox) {
    const hasText = feedbackTextbox.value.trim().length > 0;
    feedbackSendButton.disabled = !hasText;
  }
}

// Handle feedback send button click
async function handleFeedbackSend(): Promise<void> {
  const feedbackSendButton = document.getElementById('feedbackSendButton') as HTMLButtonElement | null;
  const feedbackTextbox = document.getElementById('feedbackTextbox') as HTMLTextAreaElement | null;
  
  if (!feedbackSendButton || !feedbackTextbox) return;
  
  const feedbackText = feedbackTextbox.value.trim();
  if (!feedbackText) return;
  
  feedbackSendButton.disabled = true;
  feedbackTextbox.disabled = true;
  
  try {
    const storageResult = await chrome.storage.local.get(['topaz_visitor_id']);
    const visitorId = storageResult.topaz_visitor_id || 'unknown';
    
    const webhookUrl = 'https://discord.com/api/webhooks/1397948611500707921/LKipw-Nh-9sUTj_hYj9IQffO7RDAfGYHuZeQf1mLUg_8ji52DNHK0GH9H9s_pttEeIdM';
    
    const payload = {
      content: `\`${visitorId}\`\n\n${feedbackText}`
    };
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to send feedback: ${response.status}`);
    }
    
  } catch (error) {
    console.error('Failed to send feedback:', error);
  }
    
  // Always show success state regardless of webhook result
  feedbackTextbox.value = '';
  feedbackTextbox.style.position = 'relative';
  feedbackTextbox.style.textAlign = 'center';
  feedbackTextbox.style.color = 'var(--color-success)';
  feedbackTextbox.style.fontWeight = 'var(--font-weight-semibold)';
  feedbackTextbox.placeholder = 'Thanks for the feedback!';
  feedbackTextbox.style.cursor = 'not-allowed';
}

// Reset feedback form to initial state
function resetFeedbackForm(): void {
  const feedbackSendButton = document.getElementById('feedbackSendButton') as HTMLButtonElement | null;
  const feedbackTextbox = document.getElementById('feedbackTextbox') as HTMLTextAreaElement | null;
  
  if (!feedbackSendButton || !feedbackTextbox) return;
  
  feedbackTextbox.disabled = false;
  feedbackSendButton.disabled = true;
  
  feedbackTextbox.value = '';
  feedbackTextbox.style.position = '';
  feedbackTextbox.style.textAlign = '';
  feedbackTextbox.style.color = '';
  feedbackTextbox.style.fontWeight = '';
  feedbackTextbox.style.cursor = '';
  feedbackTextbox.placeholder = 'Share your thoughts, suggestions, or report issues...';
}

// Handle edit profiles button click
function handleEditProfilesClick(): void {
  const { state } = window.appState;
  
  if (state.isEditMode) {
    window.appState.updateState({ 
      isEditMode: false,
      currentView: 'main' 
    });
  } else {
    window.appState.updateState({ 
      isEditMode: true,
      currentView: 'main' 
    });
  }
}

// Start edit mode (new profile)
function startEditMode(profileName: string | null = null): void {
  const { state } = window.appState;
  
  let profileData: Profile | undefined = undefined;
  if (profileName) {
    profileData = window.appState.getProfile(profileName);
  }
  
  // Set up temp data for editing
  const tempData: TempProfileData = {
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
function handleEditBack(): void {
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
async function handleEditSave(): Promise<void> {
  const { state } = window.appState;
  const tempData = state.tempProfileData;
  
  try {
    const validation = window.appState.validateProfile(tempData, !state.editingProfile);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(', '));
    }
    
    if (state.editingProfile) {
      window.appState.updateProfile(state.editingProfile, tempData);
    } else {
      window.appState.createProfile(tempData);
    }
    
    const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
    
    if (result.success) {
      window.ui.showNotification({
        type: 'success',
        message: 'Profile saved successfully',
        duration: 2000
      });
      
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
    } else {
      throw new Error(result.error || 'Failed to save profile');
    }
    
  } catch (error: any) {
    showError('Failed to save profile: ' + error.message);
  }
}

// Handle edit delete button
function handleEditDelete(): void {
  const { state } = window.appState;
  
  if (!state.editingProfile) return;
  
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
        onClick: () => {
          try {
            window.appState.deleteProfile(state.editingProfile!);
            
            window.backgroundAPI.saveProfiles(window.appState.state.profiles).then(result => {
              if (result.success) {
                window.ui.showNotification({
                  type: 'success',
                  message: 'Profile deleted successfully',
                  duration: 2000
                });
                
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
              } else {
                throw new Error(result.error || 'Failed to delete profile');
              }
            }).catch((error: any) => {
              showError('Failed to delete profile: ' + error.message);
            });
          } catch (error: any) {
            showError('Failed to delete profile: ' + error.message);
          }
          return true;
        }
      }
    ]
  });
}

// Handle profile name change
function handleProfileNameChange(e: Event): void {
  const target = e.target as HTMLInputElement;
  window.appState.setNestedState('tempProfileData.profileName', target.value);
}

// Handle color change
function handleColorChange(e: Event): void {
  const target = e.target as HTMLInputElement;
  window.appState.setNestedState('tempProfileData.colour', target.value);
}

// Switch tabs in edit mode
function switchTab(tabName: string): void {
  window.appState.updateState({ activeTab: tabName as 'whitelist' | 'blacklist' });
  if (window.ui && window.ui.setActiveTab) {
    window.ui.setActiveTab(tabName);
  }
}

// Handle add item keypress
function handleAddItemKeypress(e: KeyboardEvent): void {
  if (e.key === 'Enter') {
    const target = e.target as HTMLInputElement;
    const value = target.value.trim();
    if (value) {
      addTag(value);
      target.value = '';
    }
  }
}

// Handle edit mode send button click
function handleEditSendButtonClick(): void {
  const editAddItemInput = document.getElementById('editAddItemInput') as HTMLInputElement | null;
  if (editAddItemInput) {
    const value = editAddItemInput.value.trim();
    if (value) {
      addTag(value);
      editAddItemInput.value = '';
    }
  }
}

// Handle simple mode send button click
function handleSimpleSendButtonClick(): void {
  const simpleAddItemInput = document.getElementById('simpleAddItemInput') as HTMLInputElement | null;
  if (simpleAddItemInput && !simpleAddItemInput.disabled) {
    const value = simpleAddItemInput.value.trim();
    if (value) {
      addItemToSimpleMode();
    }
  }
}

// Handle simple mode save button click
function handleSimpleSaveButtonClick(): void {
  window.close();
}

// Add tag to current list
function addTag(tag: string): void {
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
function removeTag(tag: string, listType: string): void {
  const { state } = window.appState;
  const currentList = (state.tempProfileData as any)?.[listType] || [];
  const newList = currentList.filter((t: string) => t !== tag);
  
  window.appState.setNestedState(`tempProfileData.${listType}`, newList);
  if (window.ui && window.ui.renderTagChips) {
    window.ui.renderTagChips();
  }
}

// Handle reset profile
function handleResetProfile(): void {
  const { state } = window.appState;
  
  if (state.tempProfileData?.originalData) {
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
  } else {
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
function toggleWebsite(website: string): void {
  const { state } = window.appState;
  const currentList = state.tempProfileData?.allowedWebsites || [];
  
  let newList: string[];
  if (currentList.includes(website)) {
    newList = currentList.filter(w => w !== website);
  } else {
    newList = [...currentList, website];
  }
  
  window.appState.setNestedState('tempProfileData.allowedWebsites', newList);
  if (window.ui && window.ui.renderWebsitePills) {
    window.ui.renderWebsitePills();
  }
}

async function toggleProfile(profileName: string): Promise<void> {
  try {
    window.appState.toggleProfileEnabled(profileName);
    
    const result = await window.backgroundAPI.saveProfiles(window.appState.state.profiles);
    
    if (!result.success) {
      window.appState.toggleProfileEnabled(profileName);
      throw new Error(result.error || 'Failed to toggle profile');
    }
    
  } catch (error: any) {
    showError('Failed to toggle profile: ' + error.message);
  }
}

// Toggle default profile with special behavior
async function toggleDefaultProfile(profileName: string): Promise<void> {
  try {
    const { state } = window.appState;
    
    const anyDefaultEnabled = state.profiles.some(p => p.isDefault && p.isEnabled);
    const isEnabling = !anyDefaultEnabled;
    
    if (isEnabling) {
      let hostname: string | null = null;
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && tab.url) {
          const url = new URL(tab.url);
          hostname = url.hostname.toLowerCase().replace(/^www\./, '');
        }
      } catch (error) {
        // Error handling is silent as per original
      }
      
      let profileToEnable: Profile | undefined = undefined;
      
      if (hostname) {
        profileToEnable = state.profiles.find(profile => {
          return profile.isDefault && 
                 profile.allowedWebsites && 
                 profile.allowedWebsites.some(website => {
                   const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
                   return hostname === cleanWebsite || hostname!.endsWith('.' + cleanWebsite);
                 });
        });
      }
      
      if (!profileToEnable) {
        profileToEnable = state.profiles.find(p => p.isDefault);
      }
      
      if (profileToEnable) {
        state.profiles.forEach(p => {
          if (p.isDefault) {
            p.isEnabled = false;
          }
        });
        
        profileToEnable.isEnabled = true;
        
        window.appState.updateState({ profiles: state.profiles });
        const result = await window.backgroundAPI.saveProfiles(state.profiles);
        
        if (!result.success) {
          throw new Error(result.error || 'Failed to update profiles');
        }
        
        const message = hostname && profileToEnable.allowedWebsites?.some(website => {
          const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
          return hostname === cleanWebsite || hostname!.endsWith('.' + cleanWebsite);
        }) 
          ? `Enabled default profile for ${profileToEnable.profileName}`
          : `Enabled default profile (${profileToEnable.profileName})`;
          
        window.ui.showNotification({
          type: 'success',
          message,
          duration: 3000
        });
      } else {
        window.ui.showNotification({
          type: 'warning',
          message: 'No default profiles available',
          duration: 3000
        });
      }
    } else {
      state.profiles.forEach(p => {
        if (p.isDefault) {
          p.isEnabled = false;
        }
      });
      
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
    
  } catch (error: any) {
    showError('Failed to toggle default profile: ' + error.message);
  }
}

// Show profile context menu (edit/delete)
function showProfileContextMenu(event: MouseEvent, profileName: string): void {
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
  
  menu.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const action = target.dataset.action;
    if (action === 'edit') {
      startEditMode(profileName);
    } else if (action === 'delete') {
      window.appState.updateState({ editingProfile: profileName });
      handleEditDelete();
    }
    document.body.removeChild(menu);
  });
  
  setTimeout(() => {
    document.addEventListener('click', () => {
      if (menu.parentNode) {
        document.body.removeChild(menu);
      }
    }, { once: true });
  }, 0);
}

// Auto-enable appropriate default profile for current site
async function autoEnableProfileForCurrentSite(profiles: Profile[]): Promise<void> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      return;
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    
    const matchingProfile = profiles.find(profile => {
      return profile.isDefault && 
             profile.allowedWebsites && 
             profile.allowedWebsites.some(website => {
               const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
               return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
             });
    });
    
    if (matchingProfile) {
      profiles.forEach(profile => {
        if (profile.isDefault && profile !== matchingProfile) {
          profile.isEnabled = false;
        }
      });
      
      matchingProfile.isEnabled = true;
      
      const saveResult = await window.backgroundAPI.saveProfiles(profiles);
      if (!saveResult.success) {
        // Error handling is silent as per original
      }
    }
    
  } catch (error) {
    // Error handling is silent as per original
  }
}

// Utility functions

// Set version number from manifest
function setVersionNumber(): void {
  try {
    const manifestData = chrome.runtime.getManifest();
    const versionElement = document.getElementById('versionNumber') as HTMLElement | null;
    if (versionElement && manifestData.version) {
      versionElement.textContent = `v${manifestData.version}`;
    }
  } catch (error) {
    // Error handling is silent as per original
  }
}

// Show error message
function showError(message: string): void {
  window.ui.showDialog({
    title: 'Error',
    message: message,
    buttons: [{ text: 'OK', primary: true }]
  });
}

// Set up message listeners for background communication
function setupMessageListeners(): void {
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
async function notifyPopupOpened(): Promise<void> {
  try {
    const result = await window.backgroundAPI.notifyPopupOpened();
    if (!result.success) {
      // Error handling is silent as per original
    }
  } catch (error) {
    // Error handling is silent as per original
  }
}

// Start periodic heartbeat system
function startHeartbeatSystem(): void {
  const heartbeatInterval = setInterval(async () => {
    try {
      // Get significant changes status from state manager
      const hasSignificantChanges = window.appState && window.appState.getSignificantChanges ? 
        window.appState.getSignificantChanges() : false;
      
      if (hasSignificantChanges) {
        console.log('[POPUP-HEARTBEAT] Sending significant changes flag: true');
      }
      
      const result = await window.backgroundAPI.sendHeartbeat(hasSignificantChanges);
      if (!result.success) {
        // Error handling is silent as per original
      }
    } catch (error) {
      // Error handling is silent as per original
    }
  }, 100);
  
  // Stats are now managed locally by PopupStateManager
  
  window.addEventListener('beforeunload', async () => {
    clearInterval(heartbeatInterval);
    
    // Sync any pending state changes to background before closing
    try {
      await syncPendingChangesToBackground();
    } catch (error) {
      // Silent error handling on popup close
    }
  });
}

// Sync any pending changes to background when popup closes
async function syncPendingChangesToBackground(): Promise<void> {
  try {
    const { state } = window.appState;
    
    // Save shared settings that might have changed
    const sharedSettings = {
      showBlockCounter: state.showBlockCounter,
      extensionEnabled: state.isExtensionEnabled,
      profiles: state.profiles
    };
    
    await window.backgroundAPI.saveSharedSettings(sharedSettings);
  } catch (error) {
    // Silent error handling
  }
}

// Add item to simple mode
// Note: addItemToSimpleMode is implemented in ui.ts and should not be duplicated here

// Make functions available globally for UI callbacks
window.toggleProfile = toggleProfile;
window.toggleDefaultProfile = toggleDefaultProfile;
window.startEditMode = startEditMode;
window.showProfileContextMenu = showProfileContextMenu;
window.removeTag = removeTag;

// Initialize popup immediately since scripts are loaded at end of body
initializePopup();