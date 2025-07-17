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
  
  // Show/hide views based on current view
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
    renderProfilesGrid();
  } else {
    hideProfilesGrid();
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

// Create profile chip element
function createProfileChip(profile) {
  const { state } = window.appState;
  const chip = document.createElement('button');
  
  let className = `profile-chip ${profile.isEnabled ? 'enabled' : 'disabled'}`;
  if (state.isEditMode) {
    className += ' edit-mode';
  }
  
  chip.className = className;
  chip.style.borderLeftColor = profile.colour;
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
    <button class="chip-remove" type="button">×</button>
  `;
  
  // Add remove handler
  const removeButton = chip.querySelector('.chip-remove');
  removeButton.addEventListener('click', (e) => {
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
  renderEditForm,
  renderTagChips,
  renderWebsitePills,
  setActiveTab,
  updateEditButtonState,
  showDialog,
  showNotification
}; 