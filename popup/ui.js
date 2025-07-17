// Simple UI Rendering Functions
// Replaces the complex Component hierarchy and UIController

// UI Element references (cached for performance)
const elements = {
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
  simpleResetButton: null,
  blockedCount: null,
  totalBlocked: null,
  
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
  editResetButton: null,
  websitePills: null
};

// Cache DOM elements on initialization
function cacheElements() {
  elements.mainPage = document.getElementById('mainPage');
  elements.editPage = document.getElementById('editPage');
  elements.enableToggle = document.getElementById('enableToggle');
  elements.toggleStatus = document.getElementById('toggleStatus');
  elements.settingsButton = document.getElementById('settingsButton');
  elements.editProfilesButton = document.getElementById('editProfilesButton');
  elements.profilesSection = document.getElementById('profilesSection');
  elements.profilesGrid = elements.profilesSection?.querySelector('.profiles-grid');
  elements.simpleModeSection = document.getElementById('simpleModeSection');
  elements.simpleCustomizationToggle = document.getElementById('simpleCustomizationToggle');
  elements.simpleWhitelistTab = document.getElementById('simpleWhitelistTab');
  elements.simpleBlacklistTab = document.getElementById('simpleBlacklistTab');
  elements.simpleWhitelistContent = document.getElementById('simpleWhitelistContent');
  elements.simpleBlacklistContent = document.getElementById('simpleBlacklistContent');
  elements.simpleWhitelistChips = document.getElementById('simpleWhitelistChips');
  elements.simpleBlacklistChips = document.getElementById('simpleBlacklistChips');
  elements.simpleAddItemInput = document.getElementById('simpleAddItemInput');
  elements.simpleResetButton = document.getElementById('simpleResetButton');
  elements.blockedCount = document.getElementById('blockedCount');
  elements.totalBlocked = document.getElementById('totalBlocked');
  
  // Edit page elements
  elements.editPageTitle = document.getElementById('editPageTitle');
  elements.editProfileColorInput = document.getElementById('editProfileColorInput');
  elements.editDeleteButton = document.getElementById('editDeleteButton');
  elements.editSaveButton = document.getElementById('editSaveButton');
  elements.editBackButton = document.getElementById('editBackButton');
  elements.editWhitelistTab = document.getElementById('editWhitelistTab');
  elements.editBlacklistTab = document.getElementById('editBlacklistTab');
  elements.editWhitelistContent = document.getElementById('editWhitelistContent');
  elements.editBlacklistContent = document.getElementById('editBlacklistContent');
  elements.editWhitelistChips = document.getElementById('editWhitelistChips');
  elements.editBlacklistChips = document.getElementById('editBlacklistChips');
  elements.editAddItemInput = document.getElementById('editAddItemInput');
  elements.editResetButton = document.getElementById('editResetButton');
  elements.websitePills = document.querySelectorAll('.website-pill');
}

// Main render function - called after state changes
function renderCurrentView() {
  const { state } = window.appState;
  
  // Update extension toggle
  renderExtensionToggle();
  
  // Update stats
  renderStats();

  if (state.currentView === 'main') {
    showMainView();
    } else if (state.currentView === 'edit') {
      showEditView();
    }
  } 




// Render extension toggle button
function renderExtensionToggle() {
  const { state } = window.appState;
  
  if (!elements.enableToggle || !elements.toggleStatus) return;
  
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
function renderStats() {
  const { state } = window.appState;
  
  if (elements.blockedCount) {
    elements.blockedCount.textContent = state.blockedCount.toString();
  }
  
  if (elements.totalBlocked) {
    elements.totalBlocked.textContent = state.totalBlocked.toString();
  }
}

// Show main view
function showMainView() {
  const { state } = window.appState;
  
  if (elements.mainPage) {
    elements.mainPage.style.display = '';
    elements.mainPage.classList.remove('hidden');
  }
  if (elements.editPage) {
    elements.editPage.style.display = 'none';
    elements.editPage.classList.add('hidden');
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
function showEditView() {
  const { state } = window.appState;
  
  if (elements.mainPage) {
    elements.mainPage.style.display = 'none';
    elements.mainPage.classList.add('hidden');
  }
  
  if (elements.editPage) {
    elements.editPage.style.display = '';
    elements.editPage.classList.remove('hidden');
  }
  
  renderEditForm();
}

// Render profiles grid
function renderProfilesGrid() {
  const { state } = window.appState;
  
  if (!elements.profilesGrid) return;
  
  // Show profiles section
  if (elements.profilesSection) {
    elements.profilesSection.style.display = '';
    elements.profilesSection.classList.remove('hidden');
  }
  
  // Clear existing profiles
  elements.profilesGrid.innerHTML = '';
  
  // Create profile chips
  state.profiles.forEach(profile => {
    const chip = createProfileChip(profile);
    elements.profilesGrid.appendChild(chip);
  });
  
  // Add "New Profile" button only in edit mode
  if (state.isEditMode) {
    const newProfileButton = createNewProfileButton();
    elements.profilesGrid.appendChild(newProfileButton);
  }
  
  // Update edit button appearance
  updateEditButtonState();
}

// Hide profiles grid
function hideProfilesGrid() {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = 'none';
    elements.profilesSection.classList.add('hidden');
  }
}

// Show profiles section
function showProfilesSection() {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = '';
    elements.profilesSection.classList.remove('hidden');
  }
  renderProfilesGrid();
}

// Hide profiles section
function hideProfilesSection() {
  if (elements.profilesSection) {
    elements.profilesSection.style.display = 'none';
    elements.profilesSection.classList.add('hidden');
  }
}

// Show simple mode section
function showSimpleModeSection() {
  if (elements.simpleModeSection) {
    elements.simpleModeSection.style.display = '';
    elements.simpleModeSection.classList.remove('hidden');
  }
  renderSimpleModeContent();
}

// Hide simple mode section
function hideSimpleModeSection() {
  if (elements.simpleModeSection) {
    elements.simpleModeSection.style.display = 'none';
    elements.simpleModeSection.classList.add('hidden');
  }
}

// Render simple mode content
function renderSimpleModeContent() {
  const { state } = window.appState;
  
  // Set up customization toggle (only if not already set up)
  if (!elements.simpleCustomizationToggle._isSetup) {
    setupCustomizationToggle();
    elements.simpleCustomizationToggle._isSetup = true;
  }
  
  // Set up tab switching (only if not already set up)
  if (!elements.simpleWhitelistTab._isSetup) {
    setupSimpleModeTabs();
    if (elements.simpleWhitelistTab) elements.simpleWhitelistTab._isSetup = true;
    if (elements.simpleBlacklistTab) elements.simpleBlacklistTab._isSetup = true;
  }
  
  // Get current profile data (use first enabled profile or default)
  const currentProfile = state.profiles.find(p => p.isEnabled) || state.profiles[0];
  
  if (currentProfile) {
    // Render whitelist chips
    renderSimpleChips(currentProfile.whitelistTags || [], elements.simpleWhitelistChips);
    
    // Render blacklist chips
    renderSimpleChips(currentProfile.blacklistTags || [], elements.simpleBlacklistChips);
  }
  
  // Set up add item functionality (only if not already set up)
  if (!elements.simpleAddItemInput._isSetup) {
    setupSimpleModeAddItem();
    if (elements.simpleAddItemInput) elements.simpleAddItemInput._isSetup = true;
  }
}

// Render chips in simple mode
function renderSimpleChips(tags, container) {
  if (!container) return;
  
  container.innerHTML = '';
  
  tags.forEach(tag => {
    const chip = createSimpleChip(tag);
    container.appendChild(chip);
  });
  
  // Apply disabled state if customization is turned off
  const { state } = window.appState;
  const isCustomizationEnabled = state?.isCustomizationEnabled !== false; // default to true
  
  if (!isCustomizationEnabled) {
    const allChips = container.querySelectorAll('.chip');
    allChips.forEach(chip => {
      chip.style.opacity = '0.4';
      chip.style.pointerEvents = 'none';
      chip.style.cursor = 'default';
    });
  }
}

// Create simple mode chip
function createSimpleChip(tag) {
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
    console.log('Remove tag:', tag);
    if (window.removeTagFromSimpleMode) {
      window.removeTagFromSimpleMode(tag);
    }
  });
  
  return chip;
}

// Set up simple mode tabs
function setupSimpleModeTabs() {
  if (!elements.simpleWhitelistTab || !elements.simpleBlacklistTab) return;
  
  elements.simpleWhitelistTab.addEventListener('click', () => {
    setSimpleModeActiveTab('whitelist');
  });
  
  elements.simpleBlacklistTab.addEventListener('click', () => {
    setSimpleModeActiveTab('blacklist');
  });
}

// Set up customization toggle
function setupCustomizationToggle() {
  console.log('Setting up customization toggle...');
  
  if (!elements.simpleCustomizationToggle) {
    console.warn('simpleCustomizationToggle element not found');
    return;
  }
  
  console.log('Toggle element found:', elements.simpleCustomizationToggle);
  
  // Set initial state (you can customize this based on your app state)
  const { state } = window.appState;
  const isCustomizationEnabled = state.isCustomizationEnabled !== undefined ? state.isCustomizationEnabled : true;
  elements.simpleCustomizationToggle.checked = isCustomizationEnabled;
  
  console.log('Initial toggle state:', isCustomizationEnabled);
  
  // Update UI based on toggle state
  updateCustomizationState(isCustomizationEnabled);
  
  // Handle toggle changes - use both change and click events for better compatibility
  const handleToggleChange = (e) => {
    console.log('Toggle event triggered:', e.type, 'checked:', e.target.checked);
    const isEnabled = e.target.checked;
    console.log('Customization toggle changed:', isEnabled);
    
    // Update app state
    if (window.appState && window.appState.state) {
      window.appState.state.isCustomizationEnabled = isEnabled;
    }
    
    // Update UI
    updateCustomizationState(isEnabled);
    
    // Call external handler if available
    if (window.onCustomizationToggleChange) {
      window.onCustomizationToggleChange(isEnabled);
    }
  };
  
  // Add event listeners
  elements.simpleCustomizationToggle.addEventListener('change', handleToggleChange);
  
  // Also handle clicks on the entire toggle switch container
  const toggleContainer = elements.simpleCustomizationToggle.closest('.toggle-switch');
  if (toggleContainer) {
    console.log('Toggle container found, adding click handler');
    toggleContainer.addEventListener('click', (e) => {
      console.log('Toggle container clicked');
      // Don't prevent default here, let the checkbox handle it naturally
      if (e.target !== elements.simpleCustomizationToggle) {
        elements.simpleCustomizationToggle.checked = !elements.simpleCustomizationToggle.checked;
        handleToggleChange({ target: elements.simpleCustomizationToggle });
      }
    });
  } else {
    console.warn('Toggle container not found');
  }
  
  console.log('Toggle setup complete');
}

// Update UI based on customization state
function updateCustomizationState(isEnabled) {
  const chipSystem = elements.simpleModeSection?.querySelector('.simple-chip-system');
  if (!chipSystem) return;
  
  // Get references to the UI elements
  const tabButtons = chipSystem.querySelector('.tab-buttons');
  const tabContent = chipSystem.querySelector('.tab-content');
  const addItemContainer = chipSystem.querySelector('.add-item-container');
  const addItemInput = chipSystem.querySelector('.add-item-input');
  const resetButton = chipSystem.querySelector('.reset-button');
  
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
    if (resetButton) {
      resetButton.disabled = false;
      resetButton.style.opacity = '1';
      resetButton.style.pointerEvents = 'auto';
    }
    
    // Enable tab buttons
    const whitelistTab = chipSystem.querySelector('#simpleWhitelistTab');
    const blacklistTab = chipSystem.querySelector('#simpleBlacklistTab');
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
      chip.style.opacity = '1';
      chip.style.pointerEvents = 'auto';
      chip.style.cursor = 'pointer';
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
    if (resetButton) {
      resetButton.disabled = true;
      resetButton.style.opacity = '0.4';
      resetButton.style.pointerEvents = 'none';
    }
    
    // Disable tab buttons
    const whitelistTab = chipSystem.querySelector('#simpleWhitelistTab');
    const blacklistTab = chipSystem.querySelector('#simpleBlacklistTab');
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
      chip.style.opacity = '0.4';
      chip.style.pointerEvents = 'none';
      chip.style.cursor = 'default';
    });
  }
}

// Set active tab in simple mode
function setSimpleModeActiveTab(tabName) {
  // Update tab buttons
  if (elements.simpleWhitelistTab && elements.simpleBlacklistTab) {
    elements.simpleWhitelistTab.classList.toggle('active', tabName === 'whitelist');
    elements.simpleBlacklistTab.classList.toggle('active', tabName === 'blacklist');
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
}

// Set up simple mode add item functionality
function setupSimpleModeAddItem() {
  if (!elements.simpleAddItemInput) return;
  
  // Handle Enter key
  elements.simpleAddItemInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addItemToSimpleMode();
    }
  });
  
  // Handle reset button
  if (elements.simpleResetButton) {
    elements.simpleResetButton.addEventListener('click', () => {
      console.log('Reset simple mode');
      if (window.resetSimpleMode) {
        window.resetSimpleMode();
      }
    });
  }
}

// Add item to simple mode
function addItemToSimpleMode() {
  if (!elements.simpleAddItemInput) return;
  
  const value = elements.simpleAddItemInput.value.trim();
  if (!value) return;
  
  // Determine which tab is active
  const isWhitelistActive = elements.simpleWhitelistTab?.classList.contains('active');
  const listType = isWhitelistActive ? 'whitelist' : 'blacklist';
  
  console.log('Add item to simple mode:', value, 'to', listType);
  
  // Call add tag function (to be implemented)
  if (window.addTagToSimpleMode) {
    window.addTagToSimpleMode(value, listType);
  }
  
  // Clear input
  elements.simpleAddItemInput.value = '';
}

// Create profile chip element
function createProfileChip(profile) {
  const { state } = window.appState;
  const chip = document.createElement('button');
  
  let className = `profile-chip ${profile.isEnabled ? 'enabled' : 'disabled'}`;
  if (state.isEditMode) {
    className += ' edit-mode';
  }
  
  chip.className = className;
  chip.innerHTML = `
    <span class="profile-name">${escapeHtml(profile.profileName)}</span>
  `;
  
  // Add click handler based on mode
  if (state.isEditMode) {
    // In edit mode, clicking opens the edit view
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Edit mode chip clicked:', profile.profileName);
      window.startEditMode(profile.profileName);
    });
  } else {
    // In normal mode, clicking toggles the profile
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Toggle profile clicked:', profile.profileName);
      window.toggleProfile(profile.profileName);
    });
  }
  
  // Add context menu for edit/delete (only in edit mode)
  if (state.isEditMode) {
    chip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      window.showProfileContextMenu(e, profile.profileName);
    });
  }
  
  return chip;
}

// Create new profile button
function createNewProfileButton() {
  const button = document.createElement('button');
  button.className = 'profile-chip new-profile';
  button.innerHTML = `
    <span class="profile-name">+ New Profile</span>
  `;
  
  button.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('New profile button clicked');
    window.startEditMode();
  });
  
  return button;
}

// Update edit button appearance based on edit mode
function updateEditButtonState() {
  const { state } = window.appState;
  
  if (elements.editProfilesButton) {
    if (state.isEditMode) {
      elements.editProfilesButton.classList.add('edit-active');
      elements.editProfilesButton.querySelector('span').textContent = 'done';
    } else {
      elements.editProfilesButton.classList.remove('edit-active');
      elements.editProfilesButton.querySelector('span').textContent = 'edit';
    }
  }
}

// Render edit form
function renderEditForm() {
  const { state } = window.appState;
  const tempData = state.tempProfileData;
  
  // Set form values
  if (elements.editPageTitle) {
    elements.editPageTitle.value = tempData?.profileName || '';
  }
  
  if (elements.editProfileColorInput) {
    elements.editProfileColorInput.value = tempData?.colour || '#ff9823';
  }
  
  // Set active tab
  setActiveTab(state.activeTab || 'whitelist');
  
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
function renderTagChips() {
  const { state } = window.appState;
  const tempData = state.tempProfileData;
  
  // Render whitelist chips
  if (elements.editWhitelistChips && tempData?.whitelistTags) {
    elements.editWhitelistChips.innerHTML = '';
    tempData.whitelistTags.forEach(tag => {
      const chip = createTagChip(tag, 'whitelistTags');
      elements.editWhitelistChips.appendChild(chip);
    });
  }
  
  // Render blacklist chips
  if (elements.editBlacklistChips && tempData?.blacklistTags) {
    elements.editBlacklistChips.innerHTML = '';
    tempData.blacklistTags.forEach(tag => {
      const chip = createTagChip(tag, 'blacklistTags');
      elements.editBlacklistChips.appendChild(chip);
    });
  }
}

// Create tag chip element
function createTagChip(tag, listType) {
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
function renderWebsitePills() {
  const { state } = window.appState;
  const allowedWebsites = state.tempProfileData?.allowedWebsites || [];
  
  elements.websitePills?.forEach(pill => {
    const website = pill.dataset.website;
    if (allowedWebsites.includes(website)) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });
}

// Set active tab in edit mode
function setActiveTab(tabName) {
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
}

// Helper functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Dialog/notification functions
function showDialog(config) {
  console.log('🪟 showDialog called with config:', config);
  
  try {
    console.log('📦 Creating dialog overlay...');
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    
    console.log('🔧 Building dialog HTML...');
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
    
    console.log('📝 Dialog HTML generated:', dialogHTML);
    overlay.innerHTML = dialogHTML;
    
    console.log('🌐 Document body:', document.body);
    console.log('➕ Appending overlay to document body...');
    document.body.appendChild(overlay);
    console.log('✅ Dialog overlay appended to DOM');
    
    // Add visible class to trigger CSS animation
    setTimeout(() => {
      overlay.classList.add('visible');
    }, 10);
    
    console.log('🔍 Checking if overlay is in DOM:', document.body.contains(overlay));
    console.log('🎨 Overlay element:', overlay);
    console.log('📏 Overlay dimensions:', overlay.getBoundingClientRect());
    
    // Handle button clicks
    console.log('🖱️ Setting up dialog button click handlers...');
    overlay.addEventListener('click', (e) => {
      console.log('🖱️ Dialog click event:', e.target);
      if (e.target.classList.contains('dialog-button')) {
        console.log('🔘 Dialog button clicked:', e.target.dataset.action);
        const action = e.target.dataset.action;
        const button = config.buttons?.find(b => b.text === action);
        
        if (button?.onClick) {
          console.log('🔄 Executing button onClick handler...');
          const shouldClose = button.onClick();
          if (shouldClose !== false) {
            console.log('🗙 Closing dialog...');
            closeDialog(overlay);
          }
        } else {
          console.log('🗙 No onClick handler, closing dialog...');
          closeDialog(overlay);
        }
      } else if (e.target === overlay) {
        console.log('🗙 Clicked outside dialog, closing...');
        closeDialog(overlay);
      }
    });
    
    console.log('✅ Dialog event handlers set up');
    return overlay;
    
  } catch (error) {
    console.error('❌ Error in showDialog:', error);
    console.error('Stack trace:', error.stack);
    return null;
  }
}

function closeDialog(dialogElement) {
  if (dialogElement && dialogElement.parentNode) {
    dialogElement.classList.remove('visible');
    setTimeout(() => {
      if (dialogElement.parentNode) {
        dialogElement.parentNode.removeChild(dialogElement);
      }
    }, 200);
  }
}

function showNotification(config) {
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

// Export for use in other files
window.ui = {
  cacheElements,
  renderCurrentView,
  renderExtensionToggle,
  renderStats,
  showMainView,
  showEditView,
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
  addItemToSimpleMode,
  renderEditForm,
  renderTagChips,
  renderWebsitePills,
  setActiveTab,
  updateEditButtonState,
  showDialog,
  showNotification
};

// Debug function to test toggle manually
window.testToggle = function() {
  console.log('Testing toggle...');
  const toggle = document.getElementById('simpleCustomizationToggle');
  if (toggle) {
    console.log('Toggle element:', toggle);
    console.log('Toggle checked:', toggle.checked);
    console.log('Toggle parent:', toggle.parentNode);
    console.log('Toggle container:', toggle.closest('.toggle-switch'));
    
    // Try to manually trigger the toggle
    toggle.checked = !toggle.checked;
    toggle.dispatchEvent(new Event('change'));
    console.log('Toggle manually triggered, new state:', toggle.checked);
  } else {
    console.error('Toggle element not found!');
  }
};

// Debug function to check if elements are cached properly
window.debugElements = function() {
  console.log('Cached elements:', elements);
  console.log('simpleCustomizationToggle:', elements.simpleCustomizationToggle);
  console.log('DOM element:', document.getElementById('simpleCustomizationToggle'));
};

// Simple Mode Tag Management Functions
// These functions handle adding, removing, and resetting tags in simple mode

// Remove a tag from simple mode
window.removeTagFromSimpleMode = function(tag) {
  console.log('Removing tag from simple mode:', tag);
  
  const { state } = window.appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Get current profile (first enabled or first available)
  const currentProfile = state.profiles.find(p => p.isEnabled) || state.profiles[0];
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  // Remove from both whitelist and blacklist
  if (currentProfile.whitelistTags) {
    currentProfile.whitelistTags = currentProfile.whitelistTags.filter(t => t !== tag);
  }
  if (currentProfile.blacklistTags) {
    currentProfile.blacklistTags = currentProfile.blacklistTags.filter(t => t !== tag);
  }
  
  // Re-render the chips
  renderSimpleChips(currentProfile.whitelistTags || [], elements.simpleWhitelistChips);
  renderSimpleChips(currentProfile.blacklistTags || [], elements.simpleBlacklistChips);
  
  console.log('Tag removed successfully');
};

// Add a tag to simple mode
window.addTagToSimpleMode = function(value, listType) {
  console.log('Adding tag to simple mode:', value, 'to', listType);
  
  if (!value || !value.trim()) {
    console.warn('Empty tag value provided');
    return;
  }
  
  const { state } = window.appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Get current profile (first enabled or first available)
  const currentProfile = state.profiles.find(p => p.isEnabled) || state.profiles[0];
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  const trimmedValue = value.trim();
  
  // Initialize arrays if they don't exist
  if (!currentProfile.whitelistTags) {
    currentProfile.whitelistTags = [];
  }
  if (!currentProfile.blacklistTags) {
    currentProfile.blacklistTags = [];
  }
  
  // Add to the appropriate list
  if (listType === 'whitelist') {
    // Check if already exists in whitelist
    if (!currentProfile.whitelistTags.includes(trimmedValue)) {
      currentProfile.whitelistTags.push(trimmedValue);
      // Remove from blacklist if it exists there
      currentProfile.blacklistTags = currentProfile.blacklistTags.filter(t => t !== trimmedValue);
    } else {
      console.log('Tag already exists in whitelist');
      return;
    }
  } else if (listType === 'blacklist') {
    // Check if already exists in blacklist
    if (!currentProfile.blacklistTags.includes(trimmedValue)) {
      currentProfile.blacklistTags.push(trimmedValue);
      // Remove from whitelist if it exists there
      currentProfile.whitelistTags = currentProfile.whitelistTags.filter(t => t !== trimmedValue);
    } else {
      console.log('Tag already exists in blacklist');
      return;
    }
  } else {
    console.warn('Invalid list type:', listType);
    return;
  }
  
  // Re-render the chips
  renderSimpleChips(currentProfile.whitelistTags || [], elements.simpleWhitelistChips);
  renderSimpleChips(currentProfile.blacklistTags || [], elements.simpleBlacklistChips);
  
  console.log('Tag added successfully');
};

// Reset simple mode to defaults
window.resetSimpleMode = function() {
  console.log('Resetting simple mode to defaults');
  
  const { state } = window.appState;
  if (!state || !state.profiles || state.profiles.length === 0) {
    console.warn('No profiles available');
    return;
  }
  
  // Get current profile (first enabled or first available)
  const currentProfile = state.profiles.find(p => p.isEnabled) || state.profiles[0];
  if (!currentProfile) {
    console.warn('No current profile found');
    return;
  }
  
  // Show confirmation dialog
  window.ui.showDialog({
    title: 'Reset Simple Mode',
    message: 'Are you sure you want to reset all whitelist and blacklist items? This action cannot be undone.',
    buttons: [
      {
        text: 'Cancel',
        onClick: () => {
          console.log('Reset cancelled');
          return true; // Close dialog
        }
      },
      {
        text: 'Reset',
        primary: true,
        onClick: () => {
          // Reset the lists
          currentProfile.whitelistTags = [];
          currentProfile.blacklistTags = [];
          
          // Re-render the chips
          renderSimpleChips([], elements.simpleWhitelistChips);
          renderSimpleChips([], elements.simpleBlacklistChips);
          
          // Show success notification
          window.ui.showNotification({
            type: 'success',
            message: 'Simple mode has been reset to defaults',
            duration: 2000
          });
          
          console.log('Simple mode reset successfully');
          return true; // Close dialog
        }
      }
    ]
  });
};