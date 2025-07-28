// @ts-nocheck - Chrome extension popup using global window objects
/**
 * UI Rendering Functions for Popup
 * Handles DOM manipulation, element caching, and UI state management
 */

// Profile interface - duplicated for popup compatibility
interface Profile {
  profileName: string;
  isEnabled: boolean;
  whitelistTags: string[];
  blacklistTags: string[];
  allowedWebsites: string[];
  colour: string;
  isDefault?: boolean;
}

// Interface for UI elements cache
interface UIElements {
  // Main view elements
  mainPage: HTMLElement | null;
  editPage: HTMLElement | null;
  enableToggle: HTMLElement | null;
  toggleStatus: HTMLElement | null;
  settingsButton: HTMLElement | null;
  editProfilesButton: HTMLElement | null;
  profilesSection: HTMLElement | null;
  profilesGrid: HTMLElement | null;
  simpleModeSection: HTMLElement | null;
  simpleCustomizationToggle: HTMLInputElement | null;
  simpleWhitelistTab: HTMLElement | null;
  simpleBlacklistTab: HTMLElement | null;
  simpleWhitelistContent: HTMLElement | null;
  simpleBlacklistContent: HTMLElement | null;
  simpleWhitelistChips: HTMLElement | null;
  simpleBlacklistChips: HTMLElement | null;
  simpleAddItemInput: HTMLInputElement | null;
  simpleSendButton: HTMLElement | null;
  simpleSaveButton: HTMLElement | null;
  simpleResetButton: HTMLElement | null;
  blockedCount: HTMLElement | null;
  totalBlocked: HTMLElement | null;
  blockedTodayLabel: HTMLElement | null;
  totalBlockedLabel: HTMLElement | null;
  
  // Edit view elements
  editPageTitle: HTMLInputElement | null;
  editProfileColorInput: HTMLInputElement | null;
  editDeleteButton: HTMLElement | null;
  editSaveButton: HTMLElement | null;
  editBackButton: HTMLElement | null;
  editWhitelistTab: HTMLElement | null;
  editBlacklistTab: HTMLElement | null;
  editWhitelistContent: HTMLElement | null;
  editBlacklistContent: HTMLElement | null;
  editWhitelistChips: HTMLElement | null;
  editBlacklistChips: HTMLElement | null;
  editAddItemInput: HTMLInputElement | null;
  editSendButton: HTMLElement | null;
  editResetButton: HTMLElement | null;
  websitePills: NodeListOf<HTMLElement> | null;
  
  // Settings view elements
  settingsPage: HTMLElement | null;
  settingsBackButton: HTMLElement | null;
  settingsPowerUserModeToggle: HTMLInputElement | null;
  settingsBlockCounterToggle: HTMLInputElement | null;
}

// Interface for notification configuration
interface NotificationConfig {
  type?: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

// Interface for dialog configuration
interface DialogConfig {
  title?: string;
  message?: string;
  content?: string;
  buttons?: DialogButton[];
}

interface DialogButton {
  text: string;
  primary?: boolean;
  onClick?: () => boolean | void;
}

// Interface for app state (matching the state module)
interface AppState {
  state: {
    isExtensionEnabled: boolean;
    isPowerUserMode: boolean;
    isCustomizationEnabled: boolean;
    showBlockCounter: boolean;
    currentView: 'main' | 'edit' | 'settings';
    isEditMode: boolean;
    activeTab: 'whitelist' | 'blacklist';
    profiles: Profile[];
    editingProfile: string | null;
    tempProfileData: any;
    blockedCount: number;
    totalBlocked: number;
    isLoading: boolean;
    error: string | null;
  };
  updateState: (changes: any) => void;
  setNestedState: (path: string, value: any) => void;
  getNestedState: (path: string) => any;
  getProfile: (profileName: string) => Profile | undefined;
}

// Current active tab state (more reliable than CSS class detection)
let currentActiveTab: 'whitelist' | 'blacklist' = 'blacklist'; // Default matches HTML

// UI Element references (cached for performance)
const elements: UIElements = {
  // Main view elements
  mainPage: null,
  editPage: null,
  enableToggle: null,
  toggleStatus: null,
  settingsButton: null,
  editProfilesButton: null,
  profilesSection: null,
  profilesGrid: null,
  simpleModeSection: null,
  simpleCustomizationToggle: null,
  simpleWhitelistTab: null,
  simpleBlacklistTab: null,
  simpleWhitelistContent: null,
  simpleBlacklistContent: null,
  simpleWhitelistChips: null,
  simpleBlacklistChips: null,
  simpleAddItemInput: null,
  simpleSendButton: null,
  simpleSaveButton: null,
  simpleResetButton: null,
  blockedCount: null,
  totalBlocked: null,
  blockedTodayLabel: null,
  totalBlockedLabel: null,
  
  // Edit view elements
  editPageTitle: null,
  editProfileColorInput: null,
  editDeleteButton: null,
  editSaveButton: null,
  editBackButton: null,
  editWhitelistTab: null,
  editBlacklistTab: null,
  editWhitelistContent: null,
  editBlacklistContent: null,
  editWhitelistChips: null,
  editBlacklistChips: null,
  editAddItemInput: null,
  editSendButton: null,
  editResetButton: null,
  websitePills: null,
  
  // Settings view elements
  settingsPage: null,
  settingsBackButton: null,
  settingsPowerUserModeToggle: null,
  settingsBlockCounterToggle: null
};

// Cache DOM elements on initialization
function cacheElements(): void {
  elements.mainPage = document.getElementById('mainPage');
  elements.editPage = document.getElementById('editPage');
  elements.enableToggle = document.getElementById('enableToggle');
  elements.toggleStatus = document.getElementById('toggleStatus');
  elements.settingsButton = document.getElementById('settingsButton');
  elements.editProfilesButton = document.getElementById('editProfilesButton');
  elements.profilesSection = document.getElementById('profilesSection');
  elements.profilesGrid = elements.profilesSection?.querySelector('.profiles-grid') as HTMLElement || null;
  elements.simpleModeSection = document.getElementById('simpleModeSection');
  elements.simpleCustomizationToggle = document.getElementById('simpleCustomizationToggle') as HTMLInputElement | null;
  elements.simpleWhitelistTab = document.getElementById('simpleWhitelistTab');
  elements.simpleBlacklistTab = document.getElementById('simpleBlacklistTab');
  elements.simpleWhitelistContent = document.getElementById('simpleWhitelistContent');
  elements.simpleBlacklistContent = document.getElementById('simpleBlacklistContent');
  elements.simpleWhitelistChips = document.getElementById('simpleWhitelistChips');
  elements.simpleBlacklistChips = document.getElementById('simpleBlacklistChips');
  elements.simpleAddItemInput = document.getElementById('simpleAddItemInput') as HTMLInputElement | null;
  elements.simpleSendButton = document.getElementById('simpleSendButton');
  elements.simpleSaveButton = document.getElementById('simpleSaveButton');
  elements.simpleResetButton = document.getElementById('simpleResetButton');
  elements.blockedCount = document.getElementById('blockedCount');
  elements.totalBlocked = document.getElementById('totalBlocked');
  elements.blockedTodayLabel = document.getElementById('blockedTodayLabel');
  elements.totalBlockedLabel = document.getElementById('totalBlockedLabel');
  
  // Edit page elements
  elements.editPageTitle = document.getElementById('editPageTitle') as HTMLInputElement | null;
  elements.editProfileColorInput = document.getElementById('editProfileColorInput') as HTMLInputElement | null;
  elements.editDeleteButton = document.getElementById('editDeleteButton');
  elements.editSaveButton = document.getElementById('editSaveButton');
  elements.editBackButton = document.getElementById('editBackButton');
  elements.editWhitelistTab = document.getElementById('editWhitelistTab');
  elements.editBlacklistTab = document.getElementById('editBlacklistTab');
  elements.editWhitelistContent = document.getElementById('editWhitelistContent');
  elements.editBlacklistContent = document.getElementById('editBlacklistContent');
  elements.editWhitelistChips = document.getElementById('editWhitelistChips');
  elements.editBlacklistChips = document.getElementById('editBlacklistChips');
  elements.editAddItemInput = document.getElementById('editAddItemInput') as HTMLInputElement | null;
  elements.editSendButton = document.getElementById('editSendButton');
  elements.editResetButton = document.getElementById('editResetButton');
  elements.websitePills = document.querySelectorAll('.website-pill');
  
  // Settings page elements
  elements.settingsPage = document.getElementById('settingsPage');
  elements.settingsBackButton = document.getElementById('settingsBackButton');
  elements.settingsPowerUserModeToggle = document.getElementById('settingsPowerUserModeToggle') as HTMLInputElement | null;
  elements.settingsBlockCounterToggle = document.getElementById('settingsBlockCounterToggle') as HTMLInputElement | null;
}

// Main render function - called after state changes
function renderCurrentView(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  
  // Update extension toggle
  renderExtensionToggle();
  
  // Update stats
  renderStats();

  if (state.currentView === 'main') {
    showMainView();
  } else if (state.currentView === 'edit') {
    showEditView();
  } else if (state.currentView === 'settings') {
    showSettingsView();
  }
}

// Render extension toggle button
function renderExtensionToggle(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  
  if (!elements.enableToggle || !elements.toggleStatus) return;

  // On first render, temporarily disable transitions to prevent flash
  const toggleElement = elements.enableToggle as any;
  if (!toggleElement._initialRenderDone) {
    elements.enableToggle.style.transition = 'none';
    toggleElement._initialRenderDone = true;

    // Re-enable transitions after a frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        elements.enableToggle!.style.transition = '';
      });
    });
  }
  
  if (state.isExtensionEnabled) {
    elements.enableToggle.classList.add('enabled');
    elements.enableToggle.classList.remove('disabled');
    elements.toggleStatus.textContent = 'enabled';
  } else {
    elements.enableToggle.classList.remove('enabled');
    elements.enableToggle.classList.add('disabled');
    elements.toggleStatus.textContent = 'disabled';
  }
}

// Render statistics
function renderStats(blockedCount?: number, totalBlocked?: number): void {
  const appState = window.appState as AppState;
  let count = blockedCount;
  let total = totalBlocked;
  if (typeof count === 'undefined' || typeof total === 'undefined') {
    const { state } = appState;
    count = state.blockedCount;
    total = state.totalBlocked;
  }
  
  // Update the numbers
  if (elements.blockedCount) {
    elements.blockedCount.textContent = count!.toString();
  }
  if (elements.totalBlocked) {
    elements.totalBlocked.textContent = total!.toString();
  }
  
  // Set static labels for global stats
  if (elements.blockedTodayLabel) {
    elements.blockedTodayLabel.textContent = 'Blocked Today';
  }
  if (elements.totalBlockedLabel) {
    elements.totalBlockedLabel.textContent = 'Total Blocked';
  }
}

// Update stats UI directly
function updateStatsUI(blockedCount: number, totalBlocked: number): void {
  renderStats(blockedCount, totalBlocked);
}

// Show main view
function showMainView(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  
  if (elements.mainPage) {
    elements.mainPage.style.display = '';
    elements.mainPage.classList.remove('hidden');
  }
  if (elements.editPage) {
    elements.editPage.style.display = 'none';
    elements.editPage.classList.add('hidden');
  }
  if (elements.settingsPage) {
    elements.settingsPage.style.display = 'none';
    elements.settingsPage.classList.add('hidden');
  }
  
  if (state.isPowerUserMode) {
    showProfilesSection();
    hideSimpleModeSection();
  } else {
    hideProfilesSection();
    showSimpleModeSection();
  }
  
  updateEditButtonState();
}

// Show edit view
function showEditView(): void {
  if (elements.mainPage) {
    elements.mainPage.style.display = 'none';
    elements.mainPage.classList.add('hidden');
  }
  
  if (elements.editPage) {
    elements.editPage.style.display = '';
    elements.editPage.classList.remove('hidden');
  }
  
  if (elements.settingsPage) {
    elements.settingsPage.style.display = 'none';
    elements.settingsPage.classList.add('hidden');
  }
  
  renderEditForm();
}

// Show settings view
function showSettingsView(): void {
  if (elements.mainPage) {
    elements.mainPage.style.display = 'none';
    elements.mainPage.classList.add('hidden');
  }
  
  if (elements.editPage) {
    elements.editPage.style.display = 'none';
    elements.editPage.classList.add('hidden');
  }
  
  if (elements.settingsPage) {
    elements.settingsPage.style.display = '';
    elements.settingsPage.classList.remove('hidden');
  }
  
  renderSettingsForm();
}

// Render profiles grid
function renderProfilesGrid(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  
  if (!elements.profilesGrid) return;
  
  // Show profiles section
  if (elements.profilesSection) {
    elements.profilesSection.style.display = '';
    elements.profilesSection.classList.remove('hidden');
  }
  
  // Clear existing profiles
  elements.profilesGrid.innerHTML = '';
  
  // In power user mode, consolidate default profiles into one
  if (state.isPowerUserMode) {
    // Create a single default profile button
    const defaultProfile = {
      profileName: "Default",
      isEnabled: state.profiles.some(p => p.isDefault && p.isEnabled),
      isDefault: true,
      colour: "#ff9823" // Use the orange theme color
    };
    const defaultChip = createProfileChip(defaultProfile as any);
    elements.profilesGrid.appendChild(defaultChip);
    
    // Add non-default profiles
    state.profiles.filter(profile => !profile.isDefault).forEach(profile => {
      const chip = createProfileChip(profile);
      elements.profilesGrid.appendChild(chip);
    });
  } else {
    // In non-power user mode, show all profiles as before
    state.profiles.forEach(profile => {
      const chip = createProfileChip(profile);
      elements.profilesGrid.appendChild(chip);
    });
  }
  
  // Add "New Profile" button only in edit mode
  if (state.isEditMode) {
    const newProfileButton = createNewProfileButton();
    elements.profilesGrid.appendChild(newProfileButton);
  }
  
  // Update edit button appearance
  updateEditButtonState();
}

// Hide profiles grid
function hideProfilesGrid(): void {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = 'none';
    elements.profilesSection.classList.add('hidden');
  }
}

// Show profiles section
function showProfilesSection(): void {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = '';
    elements.profilesSection.classList.remove('hidden');
  }
  renderProfilesGrid();
}

// Hide profiles section
function hideProfilesSection(): void {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = 'none';
    elements.profilesSection.classList.add('hidden');
  }
}

// Show simple mode section
function showSimpleModeSection(): void {
  if (elements.simpleModeSection) {
    elements.simpleModeSection.style.display = '';
    elements.simpleModeSection.classList.remove('hidden');
  }
  renderSimpleModeContent();
}

// Hide simple mode section
function hideSimpleModeSection(): void {
  if (elements.simpleModeSection) {
    elements.simpleModeSection.style.display = 'none';
    elements.simpleModeSection.classList.add('hidden');
  }
}

// Render simple mode content
async function renderSimpleModeContent(): Promise<void> {  
  const appState = window.appState as AppState;
  const { state } = appState;
  
  const customizationToggle = elements.simpleCustomizationToggle as any;
  if (!customizationToggle._isSetup) {
    await setupCustomizationToggle();
    customizationToggle._isSetup = true;
  } else {
    // Update toggle state to match current app state and site restrictions
    if (elements.simpleCustomizationToggle) {
      const isOnAllowedSite = await isCurrentSiteAllowed();
      
      if (!isOnAllowedSite) {
        // On non-allowed sites, force toggle to OFF and disable it (don't update state)
        elements.simpleCustomizationToggle.checked = false;
        elements.simpleCustomizationToggle.disabled = true;
        updateCustomizationState(false);
      } else {
        // On allowed sites, use the actual state value
        elements.simpleCustomizationToggle.checked = state.isCustomizationEnabled;
        elements.simpleCustomizationToggle.disabled = false;
        updateCustomizationState(state.isCustomizationEnabled);
      }
    }
  }

  const whitelistTab = elements.simpleWhitelistTab as any;
  if (!whitelistTab._isSetup) {
    setupSimpleModeTabs();
    if (elements.simpleWhitelistTab) whitelistTab._isSetup = true;
    if (elements.simpleBlacklistTab) (elements.simpleBlacklistTab as any)._isSetup = true;
  }

  // Check if we're on an allowed website first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  
  if (!isOnAllowedSite) {
    // On non-allowed sites, show no chips at all
    renderSimpleChips([], elements.simpleWhitelistChips);
    renderSimpleChips([], elements.simpleBlacklistChips);
  } else {
    // On allowed sites, proceed with normal logic
    // Find the current website's default profile
    const currentProfile = await getCurrentWebsiteProfile(state.profiles);
    
    // Check if we should show custom tags based on customization toggle
    const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
    
    if (currentProfile && shouldShowCustomTags) {
      renderSimpleChips((currentProfile as any).customWhitelist || [], elements.simpleWhitelistChips);
      renderSimpleChips((currentProfile as any).customBlacklist || [], elements.simpleBlacklistChips);
    } else {
      // Show empty lists when customization is off
      renderSimpleChips([], elements.simpleWhitelistChips);
      renderSimpleChips([], elements.simpleBlacklistChips);
    }
  }

  const addItemInput = elements.simpleAddItemInput as any;
  if (!addItemInput._isSetup) {
    setupSimpleModeAddItem();
    if (elements.simpleAddItemInput) addItemInput._isSetup = true;
  }
}

// Render chips in simple mode
function renderSimpleChips(tags: string[], container: HTMLElement | null): void {
  if (!container) return;
  
  container.innerHTML = '';
  
  tags.forEach(tag => {
    const chip = createSimpleChip(tag);
    container.appendChild(chip);
  });
  
  // Apply disabled state if customization is turned off
  const appState = window.appState as AppState;
  const { state } = appState;
  const isCustomizationEnabled = state.isCustomizationEnabled;
  
  if (!isCustomizationEnabled) {
    const allChips = container.querySelectorAll('.chip');
    allChips.forEach(chip => {
      const chipElement = chip as HTMLElement;
      chipElement.style.opacity = '0.4';
      chipElement.style.pointerEvents = 'none';
      chipElement.style.cursor = 'default';
    });
  }
}

// Create simple mode chip
function createSimpleChip(tag: string): HTMLElement {
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.innerHTML = `
    <span class="chip-text">${escapeHtml(tag)}</span>
  `;
  
  // Add remove handler
  chip.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Call remove tag function (to be implemented)
    if ((window as any).removeTagFromSimpleMode) {
      (window as any).removeTagFromSimpleMode(tag);
    }
  });
  
  return chip;
}

// Set up simple mode tabs
async function setupSimpleModeTabs(): Promise<void> {
  if (!elements.simpleWhitelistTab || !elements.simpleBlacklistTab) return;
  
  elements.simpleWhitelistTab.addEventListener('click', async () => {
    await setSimpleModeActiveTab('whitelist');
  });
  
  elements.simpleBlacklistTab.addEventListener('click', async () => {
    await setSimpleModeActiveTab('blacklist');
  });
  
  // Set initial placeholder text (blacklist is active by default)
  if (elements.simpleAddItemInput) {
    const domain = await getCurrentDomain();
    const domainText = domain ? ` for ${domain}` : '';
    elements.simpleAddItemInput.placeholder = `content to block${domainText}...`;
  }
}

// Set up customization toggle
async function setupCustomizationToggle(): Promise<void> {
  if (!elements.simpleCustomizationToggle) {
    return;
  }
  
  // Check if we're on an allowed website
  const isOnAllowedSite = await isCurrentSiteAllowed();
  
  // Set initial state based on loaded app state and current site
  const appState = window.appState as AppState;
  const { state } = appState;
  const isCustomizationEnabled = state.isCustomizationEnabled;
  
  if (!isOnAllowedSite) {
    // On non-allowed sites, force toggle to OFF and disable it (don't update state)
    elements.simpleCustomizationToggle.checked = false;
    elements.simpleCustomizationToggle.disabled = true;
    updateCustomizationState(false);
  } else {
    // On allowed sites, use the actual state value
    elements.simpleCustomizationToggle.checked = isCustomizationEnabled;
    elements.simpleCustomizationToggle.disabled = false;
    updateCustomizationState(isCustomizationEnabled);
  }

  const handleToggleChange = async (e: Event) => {
    const target = e.target as HTMLInputElement;
    const isEnabled = target.checked;
    
    // Check if we're on an allowed site before allowing toggle changes
    const isOnAllowedSite = await isCurrentSiteAllowed();
    if (!isOnAllowedSite) {
      // Revert toggle to OFF and keep it disabled
      target.checked = false;
      target.disabled = true;
      updateCustomizationState(false);
      return;
    }
    
    // Update local app state
    if (window.appState && window.appState.state) {
      window.appState.updateState({ isCustomizationEnabled: isEnabled });
    }
    updateCustomizationState(isEnabled);
    if (window.backgroundAPI && window.backgroundAPI.saveUserSettings) {
      window.backgroundAPI.saveUserSettings({ customizationToggle: isEnabled })
        .then((result) => {
          // Success handling is silent as per original
        })
        .catch(error => {
          // Revert the toggle state on error
          elements.simpleCustomizationToggle!.checked = !isEnabled;
          window.appState.updateState({ isCustomizationEnabled: !isEnabled });
          updateCustomizationState(!isEnabled);
        });
    }
    
    // Call external handler if available
    if ((window as any).onCustomizationToggleChange) {
      (window as any).onCustomizationToggleChange(isEnabled);
    }
  };
  
  // Add event listeners
  elements.simpleCustomizationToggle.addEventListener('change', handleToggleChange);
  
  // Also handle clicks on the entire toggle switch container
  const toggleContainer = elements.simpleCustomizationToggle.closest('.toggle-switch') as HTMLElement | null;
  if (toggleContainer) {
    toggleContainer.addEventListener('click', (e) => {
      // Don't prevent default here, let the checkbox handle it naturally
      if (e.target !== elements.simpleCustomizationToggle) {
        elements.simpleCustomizationToggle!.checked = !elements.simpleCustomizationToggle!.checked;
        const fakeEvent = new Event('change');
        Object.defineProperty(fakeEvent, 'target', { value: elements.simpleCustomizationToggle! });
        handleToggleChange(fakeEvent);
      }
    });
  }
}

// Update UI based on customization state
function updateCustomizationState(isEnabled: boolean): void {
  const chipSystem = elements.simpleModeSection?.querySelector('.simple-chip-system') as HTMLElement | null;
  if (!chipSystem) return;
  
  // Get references to the UI elements
  const tabButtons = chipSystem.querySelector('.tab-buttons') as HTMLElement | null;
  const tabContent = chipSystem.querySelector('.tab-content') as HTMLElement | null;
  const addItemContainer = chipSystem.querySelector('.add-item-container') as HTMLElement | null;
  const addItemInput = chipSystem.querySelector('.add-item-input') as HTMLInputElement | null;
  const saveButton = chipSystem.querySelector('.save-button') as HTMLButtonElement | null;
  const resetButton = chipSystem.querySelector('.reset-button') as HTMLButtonElement | null;
  
  if (isEnabled) {
    // Enable customization UI
    if (tabButtons) {
      tabButtons.style.display = '';
      tabButtons.style.opacity = '1';
      tabButtons.style.pointerEvents = 'auto';
    }
    if (tabContent) {
      tabContent.style.display = '';
      tabContent.style.opacity = '1';
      tabContent.style.pointerEvents = 'auto';
    }
    if (addItemContainer) {
      addItemContainer.style.display = '';
      addItemContainer.style.opacity = '1';
      addItemContainer.style.pointerEvents = 'auto';
    }
    if (addItemInput) {
      addItemInput.disabled = false;
      addItemInput.style.opacity = '1';
    }
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.style.opacity = '1';
      saveButton.style.pointerEvents = 'auto';
    }
    if (resetButton) {
      resetButton.disabled = false;
      resetButton.style.opacity = '1';
      resetButton.style.pointerEvents = 'auto';
    }
    
    // Enable send button
    const sendButton = chipSystem.querySelector('.send-button') as HTMLButtonElement | null;
    if (sendButton) {
      sendButton.disabled = false;
      sendButton.style.opacity = '1';
      sendButton.style.pointerEvents = 'auto';
    }
    
    // Enable tab buttons
    const whitelistTab = chipSystem.querySelector('#simpleWhitelistTab') as HTMLButtonElement | null;
    const blacklistTab = chipSystem.querySelector('#simpleBlacklistTab') as HTMLButtonElement | null;
    if (whitelistTab) {
      whitelistTab.disabled = false;
      whitelistTab.style.opacity = '1';
      whitelistTab.style.pointerEvents = 'auto';
    }
    if (blacklistTab) {
      blacklistTab.disabled = false;
      blacklistTab.style.opacity = '1';
      blacklistTab.style.pointerEvents = 'auto';
    }
    
    // Enable chips (make them clickable)
    const allChips = chipSystem.querySelectorAll('.chip');
    allChips.forEach(chip => {
      const chipElement = chip as HTMLElement;
      chipElement.style.opacity = '1';
      chipElement.style.pointerEvents = 'auto';
      chipElement.style.cursor = 'pointer';
    });
    
  } else {
    // Disable customization UI but keep it visible and greyed out
    if (tabButtons) {
      tabButtons.style.display = '';
      tabButtons.style.opacity = '0.4';
      tabButtons.style.pointerEvents = 'none';
    }
    if (tabContent) {
      tabContent.style.display = '';
      tabContent.style.opacity = '0.4';
      tabContent.style.pointerEvents = 'none';
    }
    if (addItemContainer) {
      addItemContainer.style.display = '';
      addItemContainer.style.opacity = '0.4';
      addItemContainer.style.pointerEvents = 'none';
    }
    if (addItemInput) {
      addItemInput.disabled = true;
      addItemInput.style.opacity = '0.4';
    }
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.style.opacity = '0.4';
      saveButton.style.pointerEvents = 'none';
    }
    if (resetButton) {
      resetButton.disabled = true;
      resetButton.style.opacity = '0.4';
      resetButton.style.pointerEvents = 'none';
    }
    
    // Disable send button
    const sendButton = chipSystem.querySelector('.send-button') as HTMLButtonElement | null;
    if (sendButton) {
      sendButton.disabled = true;
      sendButton.style.opacity = '0.4';
      sendButton.style.pointerEvents = 'none';
    }
    // Disable tab buttons
    const whitelistTab = chipSystem.querySelector('#simpleWhitelistTab') as HTMLButtonElement | null;
    const blacklistTab = chipSystem.querySelector('#simpleBlacklistTab') as HTMLButtonElement | null;
    if (whitelistTab) {
      whitelistTab.disabled = true;
      whitelistTab.style.opacity = '0.4';
      whitelistTab.style.pointerEvents = 'none';
    }
    if (blacklistTab) {
      blacklistTab.disabled = true;
      blacklistTab.style.opacity = '0.4';
      blacklistTab.style.pointerEvents = 'none';
    }
    
    // Disable chips (make them non-clickable and greyed out)
    const allChips = chipSystem.querySelectorAll('.chip');
    allChips.forEach(chip => {
      const chipElement = chip as HTMLElement;
      chipElement.style.opacity = '0.4';
      chipElement.style.pointerEvents = 'none';
      chipElement.style.cursor = 'default';
    });
  }
}

// Set active tab in simple mode
async function setSimpleModeActiveTab(tabName: string): Promise<void> {
  console.log('setSimpleModeActiveTab called with:', tabName);
  
  // Update our state variable
  currentActiveTab = tabName as 'whitelist' | 'blacklist';
  console.log('currentActiveTab updated to:', currentActiveTab);
  
  // Update tab buttons
  if (elements.simpleWhitelistTab && elements.simpleBlacklistTab) {
    elements.simpleWhitelistTab.classList.toggle('active', tabName === 'whitelist');
    elements.simpleBlacklistTab.classList.toggle('active', tabName === 'blacklist');
    
    console.log('After tab update:', {
      whitelistClasses: elements.simpleWhitelistTab.className,
      blacklistClasses: elements.simpleBlacklistTab.className
    });
  }
  
  // Show/hide tab content
  if (elements.simpleWhitelistContent && elements.simpleBlacklistContent) {
    if (tabName === 'whitelist') {
      elements.simpleWhitelistContent.classList.add('active');
      elements.simpleBlacklistContent.classList.remove('active');
    } else {
      elements.simpleWhitelistContent.classList.remove('active');
      elements.simpleBlacklistContent.classList.add('active');
    }
  }
  
  // Update placeholder text based on active tab
  if (elements.simpleAddItemInput) {
    const domain = await getCurrentDomain();
    const domainText = domain ? ` for ${domain}` : '';
    if (tabName === 'whitelist') {
      elements.simpleAddItemInput.placeholder = `content to unblock${domainText}...`;
    } else {
      elements.simpleAddItemInput.placeholder = `content to block${domainText}...`;
    }
  }
}

// Set up simple mode add item functionality
function setupSimpleModeAddItem(): void {
  if (!elements.simpleAddItemInput) return;
  
  // Handle Enter key
  elements.simpleAddItemInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addItemToSimpleMode();
    }
  });
  
  // Handle send button
  if (elements.simpleSendButton) {
    elements.simpleSendButton.addEventListener('click', () => {
      addItemToSimpleMode();
    });
  }
  
  // Handle reset button
  if (elements.simpleResetButton) {
    elements.simpleResetButton.addEventListener('click', () => {
      if ((window as any).resetSimpleMode) {
        (window as any).resetSimpleMode();
      }
    });
  }
}

// Add item to simple mode
function addItemToSimpleMode(): void {
  console.log('addItemToSimpleMode called - NEW VERSION');
  if (!elements.simpleAddItemInput) return;
  
  const value = elements.simpleAddItemInput.value.trim();
  if (!value) return;
  
  // Use state variable instead of CSS class detection (more reliable)
  const listType = currentActiveTab;
  console.log('Using state-based tab detection:', { 
    currentActiveTab,
    listType,
    whitelistClasses: elements.simpleWhitelistTab?.className,
    blacklistClasses: elements.simpleBlacklistTab?.className
  });
  
  // Call add tag function (input will be cleared by addTagToSimpleMode)
  if ((window as any).addTagToSimpleMode) {
    (window as any).addTagToSimpleMode(value, listType);
  }
}

// Create profile chip element
function createProfileChip(profile: Profile & { isDefault?: boolean }): HTMLElement {
  const appState = window.appState as AppState;
  const { state } = appState;
  const chip = document.createElement('button');
  
  let className = `profile-chip ${profile.isEnabled ? 'enabled' : 'disabled'}`;
  if (state.isEditMode) {
    className += ' edit-mode';
  }
  if (profile.isDefault) {
    className += ' default-profile';
  }
  
  chip.className = className;
  
  // Add tooltip for default profiles in edit mode
  if (profile.isDefault && state.isEditMode) {
    chip.title = 'Default cannot be changed';
  }
  
  chip.innerHTML = `
    <span class="profile-name">${escapeHtml(profile.profileName)}</span>
  `;
  
  // Add click handler based on mode
  if (state.isEditMode) {
    // In edit mode, clicking opens the edit view
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Check if trying to edit a default profile
      if (profile.isDefault) {
        showDialog({
          title: 'Not Allowed',
          message: 'Default cannot be changed',
          buttons: [{ text: 'OK', primary: true }]
        });
        return;
      }
      
      window.startEditMode(profile.profileName);
    });
  } else {
    // In normal mode, clicking toggles the profile
    chip.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Special handling for default profiles in power user mode
      if (profile.isDefault && state.isPowerUserMode) {
        await window.toggleDefaultProfile(profile.profileName);
      } else {
        window.toggleProfile(profile.profileName);
      }
    });
  }
  
  // Add context menu for edit/delete (only in edit mode and not for default profiles)
  if (state.isEditMode && !profile.isDefault) {
    chip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      window.showProfileContextMenu(e, profile.profileName);
    });
  }
  
  return chip;
}

// Create new profile button
function createNewProfileButton(): HTMLElement {
  const button = document.createElement('button');
  button.className = 'profile-chip new-profile';
  button.innerHTML = `
    <span class="profile-name">+ New Profile</span>
  `;
  
  button.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.startEditMode();
  });
  
  return button;
}

// Update edit button appearance based on edit mode
function updateEditButtonState(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  
  if (elements.editProfilesButton) {
    const buttonText = elements.editProfilesButton.querySelector('span');
    if (state.isEditMode) {
      elements.editProfilesButton.classList.add('edit-active');
      if (buttonText) buttonText.textContent = 'done';
    } else {
      elements.editProfilesButton.classList.remove('edit-active');
      if (buttonText) buttonText.textContent = 'edit';
    }
  }
}

// Render edit form
async function renderEditForm(): Promise<void> {
  const appState = window.appState as AppState;
  const { state } = appState;
  const tempData = state.tempProfileData;
  
  // Set form values
  if (elements.editPageTitle) {
    elements.editPageTitle.value = tempData?.profileName || '';
  }
  
  if (elements.editProfileColorInput) {
    elements.editProfileColorInput.value = tempData?.colour || '#ff9823';
  }
  
  // Set active tab
  await setActiveTab(state.activeTab || 'blacklist');
  
  // Set initial placeholder text based on active tab
  if (elements.editAddItemInput) {
    const activeTab = state.activeTab || 'blacklist';
    if (activeTab === 'whitelist') {
      elements.editAddItemInput.placeholder = 'content to unblock...';
    } else {
      elements.editAddItemInput.placeholder = 'content to block...';
    }
  }
  
  // Render tags
  renderTagChips();
  
  // Update website pills
  renderWebsitePills();
  
  // Show/hide delete button (hide for new profiles)
  if (elements.editDeleteButton) {
    elements.editDeleteButton.style.display = state.editingProfile ? '' : 'none';
  }
}

// Render tag chips in edit mode
function renderTagChips(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  const tempData = state.tempProfileData;
  
  // Render whitelist chips
  if (elements.editWhitelistChips && tempData?.whitelistTags) {
    elements.editWhitelistChips.innerHTML = '';
    tempData.whitelistTags.forEach((tag: string) => {
      const chip = createTagChip(tag, 'whitelistTags');
      elements.editWhitelistChips!.appendChild(chip);
    });
  }
  
  // Render blacklist chips
  if (elements.editBlacklistChips && tempData?.blacklistTags) {
    elements.editBlacklistChips.innerHTML = '';
    tempData.blacklistTags.forEach((tag: string) => {
      const chip = createTagChip(tag, 'blacklistTags');
      elements.editBlacklistChips!.appendChild(chip);
    });
  }
}

// Create tag chip element
function createTagChip(tag: string, listType: string): HTMLElement {
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.innerHTML = `
    <span class="chip-text">${escapeHtml(tag)}</span>
  `;
  
  // Add remove handler to the entire chip
  chip.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.removeTag(tag, listType);
  });
  
  return chip;
}

// Render website pills
function renderWebsitePills(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  const allowedWebsites = state.tempProfileData?.allowedWebsites || [];
  
  elements.websitePills?.forEach(pill => {
    const website = pill.dataset.website;
    if (website && allowedWebsites.includes(website)) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });
}

// Set active tab in edit mode
async function setActiveTab(tabName: string): Promise<void> {
  // Update tab buttons
  if (elements.editWhitelistTab && elements.editBlacklistTab) {
    elements.editWhitelistTab.classList.toggle('active', tabName === 'whitelist');
    elements.editBlacklistTab.classList.toggle('active', tabName === 'blacklist');
  }
  
  // Show/hide tab content
  if (elements.editWhitelistContent && elements.editBlacklistContent) {
    if (tabName === 'whitelist') {
      elements.editWhitelistContent.classList.add('active');
      elements.editBlacklistContent.classList.remove('active');
    } else {
      elements.editWhitelistContent.classList.remove('active');
      elements.editBlacklistContent.classList.add('active');
    }
  }
  
  // Update placeholder text based on active tab
  if (elements.editAddItemInput) {
    if (tabName === 'whitelist') {
      elements.editAddItemInput.placeholder = 'content to unblock...';
    } else {
      elements.editAddItemInput.placeholder = 'content to block...';
    }
  }
}

// Check if current site is in the allowed list
async function isCurrentSiteAllowed(): Promise<boolean> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      return false;
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    
    // List of allowed extension sites
    const allowedSites = ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'];
    
    const isOnAllowedSite = allowedSites.some(site => {
      return hostname === site || hostname.endsWith('.' + site);
    });
    
    return isOnAllowedSite;
    
  } catch (error) {
    return false;
  }
}

// Check if we should show custom tags based on customization toggle and current site
async function shouldShowCustomTagsForCurrentSite(isCustomizationEnabled: boolean): Promise<boolean> {
  // If customization is enabled, always show custom tags
  if (isCustomizationEnabled) {
    return true;
  }
  
  // If customization is disabled, only show custom tags if we're on an allowed site
  return await isCurrentSiteAllowed();
}

// Get the current website's matching default profile
async function getCurrentWebsiteProfile(profiles: Profile[]): Promise<Profile | null> {
  try {
    // Get current tab URL
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      return profiles.find(p => p.isEnabled) || profiles[0] || null;
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    
    // Find matching default profile for this site that is also enabled
    const matchingProfile = profiles.find(profile => {
      return (profile as any).isDefault && 
             profile.isEnabled &&
             profile.allowedWebsites && 
             profile.allowedWebsites.some(website => {
               const cleanWebsite = website.toLowerCase().replace(/^www\./, '');
               return hostname === cleanWebsite || hostname.endsWith('.' + cleanWebsite);
             });
    });
    
    if (matchingProfile) {
      return matchingProfile;
    } else {
      // Fallback to first enabled profile or first profile
      return profiles.find(p => p.isEnabled) || profiles[0] || null;
    }
    
  } catch (error) {
    // Fallback to first enabled profile or first profile
    return profiles.find(p => p.isEnabled) || profiles[0] || null;
  }
}

// Helper functions
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Get current domain for placeholder text
async function getCurrentDomain(): Promise<string> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) return '';
    
    const url = new URL(tab.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    return hostname;
  } catch (error) {
    return '';
  }
}

// Dialog/notification functions
function showDialog(config: DialogConfig): HTMLElement | null {
  try {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    
    const dialogHTML = `
      <div class="dialog">
        <div class="dialog-header">
          <h3>${escapeHtml(config.title || 'Dialog')}</h3>
        </div>
        <div class="dialog-content">
          ${config.content || escapeHtml(config.message || '')}
        </div>
        <div class="dialog-buttons">
          ${(config.buttons || [{ text: 'OK', primary: true }]).map(btn => 
            `<button class="dialog-button ${btn.primary ? 'primary' : ''}" data-action="${btn.text}">${escapeHtml(btn.text)}</button>`
          ).join('')}
        </div>
      </div>
    `;
    
    overlay.innerHTML = dialogHTML;
    
    document.body.appendChild(overlay);
    
    // Add visible class to trigger CSS animation
    setTimeout(() => {
      overlay.classList.add('visible');
    }, 10);
    
    // Handle button clicks
    overlay.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('dialog-button')) {
        const action = target.dataset.action;
        const button = config.buttons?.find(b => b.text === action);
        
        if (button?.onClick) {
          const shouldClose = button.onClick();
          if (shouldClose !== false) {
            closeDialog(overlay);
          }
        } else {
          closeDialog(overlay);
        }
      } else if (target === overlay) {
        closeDialog(overlay);
      }
    });
    return overlay;
    
  } catch (error) {
    console.error('❌ Error in showDialog:', error);
    return null;
  }
}

function closeDialog(dialogElement: HTMLElement): void {
  if (dialogElement && dialogElement.parentNode) {
    dialogElement.classList.remove('visible');
    setTimeout(() => {
      if (dialogElement.parentNode) {
        dialogElement.parentNode.removeChild(dialogElement);
      }
    }, 200);
  }
}

function showNotification(config: NotificationConfig): void {
  const notification = document.createElement('div');
  notification.className = `notification ${config.type || 'info'}`;
  notification.innerHTML = `
    <div class="notification-content">
      ${escapeHtml(config.message)}
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Auto remove after duration
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, config.duration || 3000);
}

// Render settings form
function renderSettingsForm(): void {
  const appState = window.appState as AppState;
  const { state } = appState;
  
  // Set toggle values
  if (elements.settingsPowerUserModeToggle) {
    elements.settingsPowerUserModeToggle.checked = state.isPowerUserMode;
  }
  
  if (elements.settingsBlockCounterToggle) {
    elements.settingsBlockCounterToggle.checked = state.showBlockCounter;
  }
}

// Simple Mode Tag Management Functions
// These functions handle adding, removing, and resetting tags in simple mode

// Remove a tag from simple mode
async function removeTagFromSimpleMode(tag: string): Promise<void> {
  const appState = window.appState as AppState;
  const { state } = appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Check if we're on an allowed site first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  if (!isOnAllowedSite) {
    console.warn('Custom tag modification not allowed: not on allowed site');
    return;
  }
  
  // Check if we should allow custom tag modification
  const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
  if (!shouldShowCustomTags) {
    console.warn('Custom tag modification not allowed: customization disabled');
    return;
  }
  
  // Get current website's default profile
  const currentProfile = await getCurrentWebsiteProfile(state.profiles);
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  // Remove from both custom whitelist and blacklist
  const profile = currentProfile as any;
  if (profile.customWhitelist) {
    profile.customWhitelist = profile.customWhitelist.filter((t: string) => t !== tag);
  }
  if (profile.customBlacklist) {
    profile.customBlacklist = profile.customBlacklist.filter((t: string) => t !== tag);
  }
  
  // Update the state
  window.appState.updateState({ profiles: state.profiles });
  
  // Save to background
  if (window.backgroundAPI && window.backgroundAPI.saveProfiles) {
    try {
      const result = await window.backgroundAPI.saveProfiles(state.profiles);
      if (!result.success) {
        console.error('Failed to save profiles to background after tag removal:', result.error);
        showNotification({
          type: 'error',
          message: 'Failed to save changes: ' + result.error,
          duration: 4000
        });
      }
    } catch (error: any) {
      console.error('Failed to save profiles to background after tag removal:', error);
      showNotification({
        type: 'error',
        message: 'Failed to save changes: ' + error.message,
        duration: 4000
      });
    }
  }
  
  // Re-render the chips
  renderSimpleChips(profile.customWhitelist || [], elements.simpleWhitelistChips);
  renderSimpleChips(profile.customBlacklist || [], elements.simpleBlacklistChips);
}

// Add a tag to simple mode
async function addTagToSimpleMode(value: string, listType: string): Promise<void> {
  console.log('addTagToSimpleMode called with:', { value, listType });
  
  if (!value || !value.trim()) {
    console.warn('Empty tag value provided');
    return;
  }
  
  const appState = window.appState as AppState;
  const { state } = appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  console.log('Profiles check passed, profiles:', state.profiles.length);
  
  // Check if we're on an allowed site first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  console.log('isCurrentSiteAllowed:', isOnAllowedSite);
  if (!isOnAllowedSite) {
    console.warn('Custom tag modification not allowed: not on allowed site');
    return;
  }
  
  // Check if we should allow custom tag modification
  const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
  console.log('shouldShowCustomTags:', shouldShowCustomTags, 'customizationEnabled:', state.isCustomizationEnabled);
  if (!shouldShowCustomTags) {
    console.warn('Custom tag modification not allowed: customization disabled');
    return;
  }
  
  // Get current website's default profile
  const currentProfile = await getCurrentWebsiteProfile(state.profiles);
  console.log('currentProfile:', currentProfile);
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  const trimmedValue = value.trim();
  const profile = currentProfile as any;
  
  // Initialize arrays if they don't exist
  if (!profile.customWhitelist) {
    profile.customWhitelist = [];
  }
  if (!profile.customBlacklist) {
    profile.customBlacklist = [];
  }
  
  // Add to the appropriate list
  console.log('Adding tag to:', listType, 'value:', trimmedValue);
  console.log('Current lists:', { whitelist: profile.customWhitelist, blacklist: profile.customBlacklist });
  
  if (listType === 'whitelist') {
    // Check if already exists in custom whitelist
    if (!profile.customWhitelist.includes(trimmedValue)) {
      console.log('Adding to whitelist');
      profile.customWhitelist.push(trimmedValue);
      // Remove from custom blacklist if it exists there
      profile.customBlacklist = profile.customBlacklist.filter((t: string) => t !== trimmedValue);
    } else {
      console.log('Tag already exists in whitelist');
      return;
    }
  } else if (listType === 'blacklist') {
    // Check if already exists in custom blacklist
    if (!profile.customBlacklist.includes(trimmedValue)) {
      console.log('Adding to blacklist');
      profile.customBlacklist.push(trimmedValue);
      // Remove from custom whitelist if it exists there
      profile.customWhitelist = profile.customWhitelist.filter((t: string) => t !== trimmedValue);
    } else {
      console.log('Tag already exists in blacklist');
      return;
    }
  } else {
    console.warn('Invalid list type:', listType);
    return;
  }
  
  // Update the state
  window.appState.updateState({ profiles: state.profiles });
  
  // Save to background
  if (window.backgroundAPI && window.backgroundAPI.saveProfiles) {
    try {
      const result = await window.backgroundAPI.saveProfiles(state.profiles);
      if (!result.success) {
        console.error('Failed to save profiles to background after tag addition:', result.error);
        showNotification({
          type: 'error',
          message: 'Failed to save changes: ' + result.error,
          duration: 4000
        });
      }
    } catch (error: any) {
      console.error('Failed to save profiles to background after tag addition:', error);
      showNotification({
        type: 'error',
        message: 'Failed to save changes: ' + error.message,
        duration: 4000
      });
    }
  }
  
  // Re-render the chips
  renderSimpleChips(profile.customWhitelist || [], elements.simpleWhitelistChips);
  renderSimpleChips(profile.customBlacklist || [], elements.simpleBlacklistChips);
  
  // Clear the input field after successful addition
  if (elements.simpleAddItemInput) {
    elements.simpleAddItemInput.value = '';
  }
}

// Reset simple mode to defaults
async function resetSimpleMode(): Promise<void> {
  const appState = window.appState as AppState;
  const { state } = appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Check if we're on an allowed site first
  const isOnAllowedSite = await isCurrentSiteAllowed();
  if (!isOnAllowedSite) {
    console.warn('Custom tag modification not allowed: not on allowed site');
    return;
  }
  
  // Check if we should allow custom tag modification
  const shouldShowCustomTags = await shouldShowCustomTagsForCurrentSite(state.isCustomizationEnabled);
  if (!shouldShowCustomTags) {
    console.warn('Custom tag modification not allowed: customization disabled');
    return;
  }
  
  // Get current website's default profile
  const currentProfile = await getCurrentWebsiteProfile(state.profiles);
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  // Show confirmation dialog
  showDialog({
    title: 'Reset Simple Mode',
    message: 'Are you sure you want to reset all whitelist and blacklist items? This action cannot be undone.',
    buttons: [
      {
        text: 'Cancel',
        onClick: () => {
          return true; // Close dialog
        }
      },
      {
        text: 'Reset',
        primary: true,
        onClick: () => {
          const profile = currentProfile as any;
          // Reset the custom lists
          profile.customWhitelist = [];
          profile.customBlacklist = [];
          
          // Update the state
          window.appState.updateState({ profiles: state.profiles });
          
          // Save to background
          if (window.backgroundAPI && window.backgroundAPI.saveProfiles) {
            window.backgroundAPI.saveProfiles(state.profiles).then(result => {
              if (result.success) {
                // Success handling is silent as per original
              } else {
                console.error('Failed to save profiles to background after reset:', result.error);
                showNotification({
                  type: 'error',
                  message: 'Failed to save reset changes: ' + result.error,
                  duration: 4000
                });
              }
            }).catch((error: any) => {
              console.error('Failed to save profiles to background after reset:', error);
              showNotification({
                type: 'error',
                message: 'Failed to save reset changes: ' + error.message,
                duration: 4000
              });
            });
          }
          
          // Re-render the chips
          renderSimpleChips([], elements.simpleWhitelistChips);
          renderSimpleChips([], elements.simpleBlacklistChips);
          
          // Show success notification
          showNotification({
            type: 'success',
            message: 'Simple mode has been reset to defaults',
            duration: 2000
          });
          
          return true; // Close dialog
        }
      }
    ]
  });
}

// Export for use in other files
const ui = {
  cacheElements,
  renderCurrentView,
  renderExtensionToggle,
  renderStats,
  showMainView,
  showEditView,
  showSettingsView,
  renderProfilesGrid,
  hideProfilesGrid,
  showProfilesSection,
  hideProfilesSection,
  showSimpleModeSection,
  hideSimpleModeSection,
  renderSimpleModeContent,
  renderSimpleChips,
  setSimpleModeActiveTab,
  setupSimpleModeTabs,
  setupCustomizationToggle,
  updateCustomizationState,
  setupSimpleModeAddItem,
  isCurrentSiteAllowed,
  shouldShowCustomTagsForCurrentSite,
  addItemToSimpleMode,
  renderEditForm,
  renderSettingsForm,
  renderTagChips,
  renderWebsitePills,
  setActiveTab,
  updateEditButtonState,
  showDialog,
  showNotification
};

// Add to window for global access in popup

// @ts-ignore - Global window assignment for Chrome extension popup
window.ui = ui;
window.removeTagFromSimpleMode = removeTagFromSimpleMode;
window.addTagToSimpleMode = addTagToSimpleMode;
window.resetSimpleMode = resetSimpleMode;
window.updateStatsUI = updateStatsUI;