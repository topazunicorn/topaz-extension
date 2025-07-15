import { POPUP_EVENTS } from '../core/constants.js';

export class EditProfileManager {
  constructor(eventBus, dialogManager) {
    this.eventBus = eventBus;
    this.dialogManager = dialogManager;
    this.currentEditData = null;
    this.editPageListenersSetup = false;
    this.pendingEditProfile = null;
  }

  openEditDialog(profileName, profileData, isNewProfile = false) {
    console.log(`🖼️ [PROFILES] Opening edit page for: ${profileName || 'NEW PROFILE'}`, profileData);
    this.currentEditData = this.initializeEditData(profileName, profileData, isNewProfile);
    this.showEditPage();
    console.log(`📝 [PROFILES] Edit page opened for profile: ${profileName}`);
  }

  closeEditDialog() {
    console.log('🔒 [PROFILES] Closing edit page');
    this.hideEditPage();
    this.currentEditData = null;
    this.editPageListenersSetup = false;
  }

  requestProfileEdit(profileName) {
    console.log(`✏️ [PROFILES] Requesting profile edit: ${profileName}`);
    
    this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_REQUESTED, { 
      profileName,
      requestId: `edit_${Date.now()}`
    });
    
    this.pendingEditProfile = profileName;
  }

  handleProfileDataReceived(data) {
    if (this.pendingEditProfile && data.profileName === this.pendingEditProfile) {
      console.log('✅ [PROFILES] Received data for pending edit profile');
      this.openEditDialog(data.profileName, data.profileData);
      this.pendingEditProfile = null;
    }
  }

  saveProfile() {
    if (!this.currentEditData) return;
    
    const formData = this.gatherFormData();
    if (!this.validateFormData(formData)) return;
    
    const requestId = this.generateRequestId();
    const saveButton = document.getElementById('editSaveButton');
    
    // Set loading state
    this.setLoadingState(saveButton, true);
    
    // Track the save request
    this.dialogManager.trackSaveRequest(requestId, {
      closeCallback: () => {
        this.closeEditDialog();
        this.eventBus.emit(POPUP_EVENTS.UI_EXIT_EDIT_MODE);
      },
      errorElement: null,
      saveButton: saveButton
    });
    
    // Emit save event
    const actionType = this.currentEditData.isNewProfile ? 'createProfile' : 'saveProfile';
    this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_UPDATED, {
      action: actionType,
      profileData: formData,
      requestId: requestId
    });
  }

  async deleteProfile() {
    if (!this.currentEditData || this.currentEditData.isNewProfile) return;
    
    const { profileName } = this.currentEditData;
    
    const confirmDelete = await this.dialogManager.showConfirmationDialog(
      'Delete Profile',
      `Are you sure you want to delete the profile "${profileName}"? This action cannot be undone.`,
      'Delete',
      'Cancel'
    );
    
    if (confirmDelete) {
      console.log(`🗑️ [PROFILES] Delete confirmed for profile: ${profileName}`);
      
      this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_DELETED, {
        profileName: profileName
      });
      
      this.closeEditDialog();
      this.eventBus.emit(POPUP_EVENTS.UI_EXIT_EDIT_MODE);
    }
  }

  initializeEditData(profileName, profileData, isNewProfile) {
    const editData = {
      profileName,
      profileData,
      isNewProfile,
      activeTab: 'whitelist',
      whitelistItems: [],
      blacklistItems: [],
      originalWhitelistItems: [],
      originalBlacklistItems: [],
      currentEnabledState: false
    };

    if (profileData && !isNewProfile) {
      editData.currentEnabledState = profileData.isEnabled || false;
      editData.whitelistItems = [...(profileData.whitelistTags || profileData.whitelist || [])];
      editData.blacklistItems = [...(profileData.blacklistTags || profileData.blacklist || [])];
      editData.originalWhitelistItems = [...(profileData.whitelistTags || profileData.whitelist || [])];
      editData.originalBlacklistItems = [...(profileData.blacklistTags || profileData.blacklist || [])];
    }

    return editData;
  }

  showEditPage() {
    // Hide main page, show edit page
    const mainPage = document.getElementById('mainPage');
    const editPage = document.getElementById('editPage');
    
    if (mainPage) mainPage.style.display = 'none';
    if (editPage) {
      editPage.classList.remove('hidden');
      editPage.style.display = 'flex';
      this.populateEditPage();
    }
  }

  hideEditPage() {
    // Show main page, hide edit page
    const mainPage = document.getElementById('mainPage');
    const editPage = document.getElementById('editPage');
    
    if (mainPage) mainPage.style.display = 'flex';
    if (editPage) {
      editPage.classList.add('hidden');
      editPage.style.display = 'none';
    }
  }

  populateEditPage() {
    if (!this.currentEditData) return;
    
    const { profileName, profileData, isNewProfile } = this.currentEditData;
    
    // Populate form fields
    this.populateFormFields(profileName, profileData, isNewProfile);
    
    // Set up UI state
    this.setupUIState(profileData, isNewProfile);
    
    // Set up event listeners
    this.setupEditPageEventListeners();
  }

  populateFormFields(profileName, profileData, isNewProfile) {
    const editPageTitle = document.getElementById('editPageTitle');
    const profileColorInput = document.getElementById('editProfileColorInput');
    
    if (editPageTitle) {
      editPageTitle.value = isNewProfile ? '' : (profileData?.profileName || profileName || '');
      editPageTitle.placeholder = isNewProfile ? 'New Profile Name' : 'Profile Name';
    }
    
    if (profileColorInput) {
      const profileColor = profileData?.colour || '#ff9823';
      profileColorInput.value = profileColor;
      this.updateTitleColorTheme(profileColor);
    }
  }

  setupUIState(profileData, isNewProfile) {
    // Set website pills state
    this.setWebsitePillsState(profileData?.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com']);
    
    // Hide delete button for new profiles
    const deleteButton = document.getElementById('editDeleteButton');
    if (deleteButton) {
      deleteButton.style.display = isNewProfile ? 'none' : 'flex';
    }
    
    // Update chips display
    this.updateEditPageChips();
  }

  setupEditPageEventListeners() {
    if (this.editPageListenersSetup) return;
    this.editPageListenersSetup = true;
    
    this.setupBasicHandlers();
    this.setupTabHandlers();
    this.setupChipHandlers();
    this.setupColorPickerHandlers();
    this.setupWebsitePillHandlers();
  }

  setupBasicHandlers() {
    // Back button
    document.getElementById('editBackButton')?.addEventListener('click', () => {
      this.closeEditDialog();
    });
    
    // Save button
    document.getElementById('editSaveButton')?.addEventListener('click', () => {
      this.saveProfile();
    });
    
    // Delete button
    document.getElementById('editDeleteButton')?.addEventListener('click', async () => {
      await this.deleteProfile();
    });
    
    // Add item input
    const addItemInput = document.getElementById('editAddItemInput');
    addItemInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.addEditItem(addItemInput.value);
        addItemInput.value = '';
      }
    });
    
    // Reset button
    document.getElementById('editResetButton')?.addEventListener('click', () => {
      this.resetEditList();
    });
  }

  setupTabHandlers() {
    const whitelistTab = document.getElementById('editWhitelistTab');
    const blacklistTab = document.getElementById('editBlacklistTab');
    
    whitelistTab?.addEventListener('click', () => this.switchEditTab('whitelist'));
    blacklistTab?.addEventListener('click', () => this.switchEditTab('blacklist'));
  }

  setupChipHandlers() {
    // Use event delegation for chip removal
    const whitelistChips = document.getElementById('editWhitelistChips');
    const blacklistChips = document.getElementById('editBlacklistChips');
    
    whitelistChips?.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (chip?.dataset.index !== undefined) {
        this.removeEditItem('whitelist', parseInt(chip.dataset.index));
      }
    });
    
    blacklistChips?.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (chip?.dataset.index !== undefined) {
        this.removeEditItem('blacklist', parseInt(chip.dataset.index));
      }
    });
  }

  setupColorPickerHandlers() {
    const editPageTitle = document.getElementById('editPageTitle');
    const editProfileColorInput = document.getElementById('editProfileColorInput');
    
    if (!editPageTitle || !editProfileColorInput) return;
    
    let hideTimeout;
    let colorPickerOpen = false;
    
    const showColorPicker = () => {
      clearTimeout(hideTimeout);
      editProfileColorInput.style.display = 'block';
    };
    
    const hideColorPicker = () => {
      hideTimeout = setTimeout(() => {
        editProfileColorInput.style.display = 'none';
      }, 150);
    };
    
    const hideColorPickerImmediate = () => {
      clearTimeout(hideTimeout);
      editProfileColorInput.style.display = 'none';
    };
    
    editPageTitle.addEventListener('focus', showColorPicker);
    editPageTitle.addEventListener('blur', hideColorPicker);
    
    editProfileColorInput.addEventListener('focus', () => {
      clearTimeout(hideTimeout);
      colorPickerOpen = true;
    });
    
    editProfileColorInput.addEventListener('change', () => {
      colorPickerOpen = false;
      this.updateTitleColorTheme(editProfileColorInput.value);
      hideColorPickerImmediate();
    });
    
    // Handle color picker dialog closing
    window.addEventListener('focus', () => {
      if (colorPickerOpen && editProfileColorInput.style.display !== 'none') {
        setTimeout(() => {
          if (!document.activeElement || document.activeElement !== editProfileColorInput) {
            colorPickerOpen = false;
            hideColorPickerImmediate();
          }
        }, 50);
      }
    });
    
    // Hide when clicking outside
    document.addEventListener('click', (e) => {
      const titleContainer = document.querySelector('.edit-title-container');
      if (titleContainer && !titleContainer.contains(e.target) && 
          editProfileColorInput.style.display !== 'none' && !colorPickerOpen) {
        hideColorPickerImmediate();
      }
    });
  }

  setupWebsitePillHandlers() {
    const websitePills = document.querySelectorAll('.website-pill');
    websitePills.forEach(pill => {
      pill.addEventListener('click', () => {
        pill.classList.toggle('active');
      });
    });
  }

  switchEditTab(tab) {
    if (!this.currentEditData) return;
    
    this.currentEditData.activeTab = tab;
    
    const elements = {
      whitelistTab: document.getElementById('editWhitelistTab'),
      blacklistTab: document.getElementById('editBlacklistTab'),
      whitelistContent: document.getElementById('editWhitelistContent'),
      blacklistContent: document.getElementById('editBlacklistContent')
    };
    
    if (tab === 'whitelist') {
      elements.whitelistTab?.classList.add('active');
      elements.blacklistTab?.classList.remove('active');
      elements.whitelistContent?.classList.add('active');
      elements.blacklistContent?.classList.remove('active');
    } else {
      elements.blacklistTab?.classList.add('active');
      elements.whitelistTab?.classList.remove('active');
      elements.blacklistContent?.classList.add('active');
      elements.whitelistContent?.classList.remove('active');
    }
  }

  addEditItem(item) {
    if (!this.currentEditData || !item?.trim()) return;
    
    const trimmedItem = item.trim();
    const { activeTab } = this.currentEditData;
    const listItems = activeTab === 'whitelist' ? this.currentEditData.whitelistItems : this.currentEditData.blacklistItems;
    
    if (!listItems.includes(trimmedItem)) {
      listItems.push(trimmedItem);
      this.updateEditPageChips();
    }
  }

  removeEditItem(listType, index) {
    if (!this.currentEditData) return;
    
    const listItems = listType === 'whitelist' ? this.currentEditData.whitelistItems : this.currentEditData.blacklistItems;
    listItems.splice(index, 1);
    this.updateEditPageChips();
  }

  resetEditList() {
    if (!this.currentEditData) return;
    
    const { activeTab } = this.currentEditData;
    
    if (activeTab === 'whitelist') {
      this.currentEditData.whitelistItems = [...this.currentEditData.originalWhitelistItems];
    } else {
      this.currentEditData.blacklistItems = [...this.currentEditData.originalBlacklistItems];
    }
    
    this.updateEditPageChips();
  }

  updateEditPageChips() {
    if (!this.currentEditData) return;
    
    const whitelistChips = document.getElementById('editWhitelistChips');
    const blacklistChips = document.getElementById('editBlacklistChips');
    
    if (whitelistChips) {
      this.renderEditChips(whitelistChips, this.currentEditData.whitelistItems);
    }
    
    if (blacklistChips) {
      this.renderEditChips(blacklistChips, this.currentEditData.blacklistItems);
    }
  }

  renderEditChips(container, items) {
    container.innerHTML = '';
    items.forEach((item, index) => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.dataset.index = index;
      chip.title = item;
      chip.innerHTML = `<span class="chip-text">${item}</span>`;
      container.appendChild(chip);
    });
  }

  setWebsitePillsState(allowedWebsites) {
    const websitePills = document.querySelectorAll('.website-pill');
    websitePills.forEach(pill => {
      const website = pill.dataset.website;
      
      if (pill.dataset.site === 'x') {
        // Special handling for X pill
        pill.classList.toggle('active', 
          allowedWebsites.includes('x.com') || allowedWebsites.includes('twitter.com')
        );
      } else {
        pill.classList.toggle('active', allowedWebsites.includes(website));
      }
    });
  }

  getSelectedWebsites() {
    const activePills = document.querySelectorAll('.website-pill.active');
    const websites = Array.from(activePills).map(pill => pill.dataset.website);
    
    // If X is selected, also include Twitter
    if (websites.includes('x.com')) {
      websites.push('twitter.com');
    }
    
    return websites;
  }

  updateTitleColorTheme(color) {
    const editPageTitle = document.getElementById('editPageTitle');
    if (!editPageTitle) return;
    
    editPageTitle.style.color = color;
    
    // Update CSS custom properties
    document.documentElement.style.setProperty('--edit-title-color', color);
    
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    
    document.documentElement.style.setProperty('--edit-title-color-transparent', `rgba(${r}, ${g}, ${b}, 0.1)`);
  }

  gatherFormData() {
    const { profileName, isNewProfile, currentEnabledState } = this.currentEditData;
    
    const editPageTitle = document.getElementById('editPageTitle');
    const profileColorInput = document.getElementById('editProfileColorInput');
    
    return {
      originalProfileName: isNewProfile ? null : profileName,
      profileName: editPageTitle?.value.trim() || '',
      colour: profileColorInput?.value || '#ff9823',
      isEnabled: currentEnabledState,
      whitelist: [...this.currentEditData.whitelistItems],
      blacklist: [...this.currentEditData.blacklistItems],
      allowedWebsites: this.getSelectedWebsites()
    };
  }

  validateFormData(formData) {
    if (!formData.profileName) {
      this.eventBus.emit(POPUP_EVENTS.UI_SHOW_ERROR_DIALOG, {
        title: 'Validation Error',
        message: 'Profile name is required'
      });
      document.getElementById('editPageTitle')?.focus();
      return false;
    }
    return true;
  }

  generateRequestId() {
    return `profile-save-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  setLoadingState(saveButton, isLoading) {
    if (!saveButton) return;
    
    if (isLoading) {
      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';
    } else {
      saveButton.disabled = false;
      saveButton.textContent = this.currentEditData?.isNewProfile ? 'Create' : 'Save';
    }
  }

  handleSaveResult(data) {
    const { requestId, success, error, action } = data;
    
    if (!this.dialogManager.pendingSaveRequests.has(requestId)) {
      console.log('🤔 [PROFILES] Received save result for unknown request:', requestId);
      return false;
    }
    
    const requestInfo = this.dialogManager.pendingSaveRequests.get(requestId);
    const { closeCallback, errorElement, saveButton } = requestInfo;
    
    // Re-enable the save button
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = action === 'createProfile' ? 'Create' : 'Save';
    }
    
    if (success) {
      console.log('✅ [PROFILES] Profile save successful, closing dialog');
      // Clear any existing error
      if (errorElement) {
        errorElement.style.display = 'none';
        errorElement.textContent = '';
      }
      // Close the dialog
      closeCallback();
      
      // Clean up the pending request
      this.dialogManager.pendingSaveRequests.delete(requestId);
      return true;
    } else {
      console.log('❌ [PROFILES] Profile save failed:', error);
      
      // Clean up the pending request
      this.dialogManager.pendingSaveRequests.delete(requestId);
      return false;
    }
  }
} 