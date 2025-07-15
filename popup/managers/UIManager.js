import { NumberUtils } from '../utils/NumberUtils.js';
import { ColorUtils } from '../utils/ColorUtils.js';
import { DialogManager } from './DialogManager.js';
import { EditProfileManager } from './EditProfileManager.js';
import { ChipManager } from './ChipManager.js';
import { SettingsManager } from './SettingsManager.js';
import { LIST_TYPES, CHIP_STATES, POPUP_EVENTS, UI_ELEMENTS, MESSAGE_TYPES } from '../core/constants.js';

export class UIManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.elements = {};
    this.currentActiveTab = LIST_TYPES.WHITELIST;
    this.isEditMode = false;
    this.currentProfileData = null;
    
    // Initialize manager dependencies
    this.dialogManager = new DialogManager();
    this.editProfileManager = new EditProfileManager(eventBus, this.dialogManager);
    this.chipManager = new ChipManager(eventBus);
    this.settingsManager = new SettingsManager(eventBus);
    this.setupEventListeners();
  }
  setupEventListeners() {
    // UI initialization
    this.eventBus.on(POPUP_EVENTS.UI_INITIALIZE, () => {
      this.initializeStaticUI();
    });

    // State change events
    this.eventBus.on(POPUP_EVENTS.STATE_EXTENSION_ENABLED_CHANGED, (data) => {
      this.updateToggleUI(data.enabled);
    });
    
    this.eventBus.on(POPUP_EVENTS.STATE_PROFILES_CHANGED, (data) => {
      console.log('🎯 [PROFILES] UIManager received STATE_PROFILES_CHANGED event:', data);
      this.updateProfilesUI(data);
    });
    
    this.eventBus.on(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, (data) => {
      this.updateTabsUI(data.activeTab);
    });

    this.eventBus.on(POPUP_EVENTS.STATE_SETTINGS_CHANGED, (data) => {
      this.updatePowerUserModeUI(data.isPowerUserMode);
    });

    // Loading states
    this.eventBus.on(POPUP_EVENTS.UI_LOADING_START, (data) => {
      if (data.target === 'profiles') {
        this.showProfilesLoading();
      }
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_LOADING_END, (data) => {
      if (data.target === 'profiles') {
        this.hideProfilesLoading();
      }
    });

    // Profile-related events
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, (data) => {
      const success = this.editProfileManager.handleSaveResult(data);
      if (!success) {
        this.eventBus.emit(POPUP_EVENTS.UI_SHOW_ERROR_DIALOG, {
          title: 'Profile Save Error',
          message: data.error || 'An error occurred while saving the profile'
        });
      }
    });

    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_RECEIVED, (data) => {
      this.editProfileManager.handleProfileDataReceived(data);
    });

    // Custom UI events for manager coordination
    this.eventBus.on(POPUP_EVENTS.UI_EXIT_EDIT_MODE, () => {
      this.exitEditMode();
    });

    // Error dialog events
    this.eventBus.on(POPUP_EVENTS.UI_SHOW_ERROR_DIALOG, (data) => {
      const { title = 'Error', message = 'An error occurred' } = data;
      this.dialogManager.showErrorDialog(title, message);
    });

    // Settings events
    this.eventBus.on(POPUP_EVENTS.USER_SETTINGS_UPDATED, (data) => {
      this.handleSettingsUpdated(data.settings);
    });
  }

  initializeStaticUI() {
    console.log('🔧 [UI_MANAGER] initializeStaticUI called');
    
    this.cacheElements();
    this.setupStaticContent();
    this.setupDOMEventListeners();
    
    console.log('📡 [UI_MANAGER] Emitting UI_STATIC_INITIALIZED event...');
    this.eventBus.emit(POPUP_EVENTS.UI_STATIC_INITIALIZED);
  }

  cacheElements() {
    this.elements = {
      enableToggle: document.getElementById("enableToggle"),
      toggleStatus: document.getElementById("toggleStatus"),
      versionNumber: document.getElementById("versionNumber"),
      logo: document.querySelector(".logo"),
      settingsButton: document.getElementById("settingsButton"),
      whitelistTab: document.getElementById("whitelistTab"),
      blacklistTab: document.getElementById("blacklistTab"),
      whitelistContent: document.getElementById("whitelistContent"),
      blacklistContent: document.getElementById("blacklistContent"),
      whitelistChips: document.getElementById("whitelistChips"),
      blacklistChips: document.getElementById("blacklistChips"),
      addItemInput: document.getElementById("addItemInput"),
      clearButton: document.getElementById("clearButton"),
      profilesGrid: document.querySelector(".profiles-grid"),
      editProfilesButton: document.getElementById("editProfilesButton"),
      profilesTitle: document.querySelector(".profiles-header h3"),
      newProfileContainer: document.getElementById("newProfileContainer"),
      newProfileButton: document.getElementById("newProfileButton"),
    };
  }

  setupStaticContent() {
    // Set version number from manifest
    if (this.elements.versionNumber) {
      const manifest = chrome.runtime.getManifest();
      this.elements.versionNumber.textContent = `v${manifest.version}`;
    }

    // Set logo source
    if (this.elements.logo) {
      this.elements.logo.src = chrome.runtime.getURL("topaz.svg");
    }
  }

  setupDOMEventListeners() {
    const handlers = {
      // Toggle button
      enableToggle: () => {
        const isCurrentlyEnabled = this.elements.enableToggle.classList.contains('enabled');
        this.eventBus.emit(POPUP_EVENTS.USER_EXTENSION_TOGGLED, { 
          enabled: !isCurrentlyEnabled 
        });
      },

      // Settings button
      settingsButton: () => {
        this.eventBus.emit(POPUP_EVENTS.UI_SETTINGS_OPEN);
      },

      // Tab buttons
      whitelistTab: () => {
        this.currentActiveTab = LIST_TYPES.WHITELIST;
        this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { 
          activeTab: LIST_TYPES.WHITELIST 
        });
      },
      
      blacklistTab: () => {
        this.currentActiveTab = LIST_TYPES.BLACKLIST;
        this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { 
          activeTab: LIST_TYPES.BLACKLIST 
        });
      },

      // Clear button
      clearButton: () => {
        this.dialogManager.showClearConfirmation(this.elements.clearButton, () => {
          this.eventBus.emit(POPUP_EVENTS.USER_ALL_ITEMS_RESTORED);
        });
      },

      // Edit profiles button
      editProfilesButton: () => {
        this.toggleEditMode();
      },
      // New profile button
      newProfileButton: () => {
        this.editProfileManager.openEditDialog(null, null, true);
      }
    };

    // Add item input (special handling for keypress)
    this.elements.addItemInput?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        const value = e.target.value.trim();
        if (value) {
          this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_UPDATED, {
            action: 'addItem',
            item: value,
            listType: this.currentActiveTab
          });
          e.target.value = '';
        }
      }
    });

    // Attach event handlers
    Object.entries(handlers).forEach(([elementKey, handler]) => {
      const element = this.elements[elementKey];
      if (element) {
        element.addEventListener("click", (e) => {
          e.preventDefault();
          handler();
        });
      }
    });

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_RECEIVED, {
        message,
        sender
      });
    });
  }

  updateToggleUI(isEnabled = true) {
    if (!this.elements.enableToggle || !this.elements.toggleStatus) return;

    const className = isEnabled ? "toggle-button enabled" : "toggle-button disabled";
    const statusText = isEnabled ? "enabled" : "disabled";
    
    this.elements.enableToggle.className = className;
    this.elements.toggleStatus.textContent = statusText;
  }

  updateTabsUI(activeTab) {
    const isWhitelist = activeTab === LIST_TYPES.WHITELIST;
    
    this.elements.whitelistTab?.classList.toggle("active", isWhitelist);
    this.elements.blacklistTab?.classList.toggle("active", !isWhitelist);
    this.elements.whitelistContent?.classList.toggle("active", isWhitelist);
    this.elements.blacklistContent?.classList.toggle("active", !isWhitelist);
  }
  
  updateProfilesUI(profileData) {
    console.log('🎨 [PROFILES] UIManager.updateProfilesUI called with:', profileData);
    
    if (!this.elements.profilesGrid) {
      console.error('❌ [PROFILES] profilesGrid element not found!');
      return;
    }
    
    // Store current profile data
    this.currentProfileData = profileData;
    
    // Clear existing profiles
    this.elements.profilesGrid.innerHTML = '';

    // Convert profiles to array if needed
    const profilesArray = this.normalizeProfilesData(profileData);

    // Show empty state or render profiles
    if (profilesArray.length === 0) {
      this.showEmptyProfilesState();
    } else {
      this.renderProfiles(profilesArray, profileData.activeProfiles);
    }
  }

  normalizeProfilesData(profileData) {
    if (!profileData?.profiles) return [];
    if (Array.isArray(profileData.profiles)) {
      return profileData.profiles;
    } else if (typeof profileData.profiles === 'object') {
      return Object.values(profileData.profiles);
    }
    return [];
  }

  showEmptyProfilesState() {
    const noProfilesTemplate = document.getElementById('noProfilesTemplate');
    if (noProfilesTemplate) {
      const noProfilesElement = noProfilesTemplate.content.cloneNode(true);
      this.elements.profilesGrid.appendChild(noProfilesElement);
    }
  }

  renderProfiles(profilesArray, activeProfiles) {
    const profileChipTemplate = document.getElementById('profileChipTemplate');
    if (!profileChipTemplate) {
      console.error('❌ [PROFILES] Profile chip template not found');
      return;
    }

    profilesArray.forEach(profile => {
      const isActive = activeProfiles.includes(profile.profileName);
      const profileElement = this.createProfileChip(profileChipTemplate, profile, isActive);
      this.elements.profilesGrid.appendChild(profileElement);
    });
  }

  createProfileChip(template, profile, isActive) {
    const profileElement = template.content.cloneNode(true);
    const profileChip = profileElement.querySelector('.profile-chip');
    const profileName = profileElement.querySelector('.profile-name');
    
    // Set data and classes
    profileChip.dataset.profileName = profile.profileName;
    if (isActive) {
      profileChip.classList.add('active');
    }
    
    // Apply color styling
    const profileColor = profile.colour || '#ff9823';
    ColorUtils.applyProfileChipColor(profileChip, profileColor, isActive);
    
    profileName.textContent = profile.profileName;
    
    // Add click handler
    this.setupProfileChipHandler(profileChip, profile, isActive);
    
    return profileElement;
  }

  setupProfileChipHandler(profileChip, profile, isActive) {
    profileChip.addEventListener('click', (e) => {
      const chipButton = e.target.closest('.profile-chip');
      if (!chipButton) return;
      
      const profileName = chipButton.dataset.profileName;
      
      // Check if we're in edit mode
      if (this.isEditMode) {
        e.preventDefault();
        e.stopPropagation();
        this.editProfileDirectly(profileName);
        return;
      }
      
      // Normal toggle behavior
      this.toggleProfile(chipButton, profileName, profile);
    });
  }

  toggleProfile(chipButton, profileName, profile) {
    const isCurrentlyActive = chipButton.classList.contains('active');
    const enabled = !isCurrentlyActive;
    
    // Update visual state immediately
    chipButton.classList.toggle('active', enabled);
    
    // Reapply color styling with new active state
    const profileColor = profile.colour || '#ff9823';
    ColorUtils.applyProfileChipColor(chipButton, profileColor, enabled);
    
    // Emit user action event
    this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_TOGGLED, { 
      profileName, 
      enabled 
    });
  }

  updateChips(chipsData) {
    this.chipManager.updateMainViewChips(chipsData, {
      whitelistChips: this.elements.whitelistChips,
      blacklistChips: this.elements.blacklistChips
    });
  }

  showProfilesLoading() {
    if (this.elements.profilesGrid) {
      this.elements.profilesGrid.innerHTML = '<div class="loading-message">Loading profiles...</div>';
    }
  }

  hideProfilesLoading() {
    // Will be handled by updateProfilesUI when actual data arrives
  }

  toggleEditMode() {
    this.isEditMode = !this.isEditMode;
    
    if (this.isEditMode) {
      this.enterEditMode();
    } else {
      this.exitEditMode();
    }
  }

  enterEditMode() {
    console.log('🔧 [PROFILES] Entering edit mode');
    
    // Update UI elements
    this.updateEditModeUI(true);
    
    // Add custom pill for creating new profiles
    this.addCustomPill();
  }

  exitEditMode() {
    console.log('🏁 [PROFILES] Exiting edit mode');
    
    this.isEditMode = false;
    
    // Remove custom pill
    const customPill = this.elements.profilesGrid?.querySelector('.custom-pill');
    customPill?.remove();
    
    // Update UI elements
    this.updateEditModeUI(false);
  }

  updateEditModeUI(isEditMode) {
    // Update profiles grid styling
    this.elements.profilesGrid?.classList.toggle('edit-mode', isEditMode);
    
    // Update all profile chips
    const profileChips = this.elements.profilesGrid?.querySelectorAll('.profile-chip');
    profileChips?.forEach(chip => {
      chip.classList.toggle('edit-mode', isEditMode);
    });
    
    // Update title and button
    if (this.elements.profilesTitle) {
      this.elements.profilesTitle.textContent = isEditMode ? 'Edit' : 'Content Profiles';
    }
    
    if (this.elements.editProfilesButton) {
      this.elements.editProfilesButton.title = isEditMode ? 'Exit edit mode' : 'Edit profiles';
      this.elements.editProfilesButton.classList.toggle('edit-active', isEditMode);
    }
  }

  addCustomPill() {
    const customPill = document.createElement('button');
    customPill.className = 'profile-chip custom-pill';
    customPill.innerHTML = '<span class="profile-name">add</span>';
    customPill.title = 'Create new custom profile';
    
    customPill.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.editProfileManager.openEditDialog(null, null, true);
    });
    
    this.elements.profilesGrid.appendChild(customPill);
  }

  editProfileDirectly(profileName) {
    console.log(`✏️ [PROFILES] Editing profile directly: ${profileName}`);
    
    // Try to find profile data in current stored data
    let profileData = this.findProfileInCurrentData(profileName);
    
    if (profileData) {
      console.log(`✅ [PROFILES] Found profile data for: ${profileName}`, profileData);
      this.editProfileManager.openEditDialog(profileName, profileData);
    } else {
      console.log(`📡 [PROFILES] Requesting profile data for: ${profileName}`);
      this.editProfileManager.requestProfileEdit(profileName);
    }
  }

  findProfileInCurrentData(profileName) {
    if (!this.currentProfileData?.profiles) return null;
    
    if (Array.isArray(this.currentProfileData.profiles)) {
      return this.currentProfileData.profiles.find(p => p.profileName === profileName);
    } else if (typeof this.currentProfileData.profiles === 'object') {
      return this.currentProfileData.profiles[profileName];
    }
    
    return null;
  }



  handleSettingsUpdated(settings) {
    console.log('⚙️ [UI_MANAGER] Settings updated:', settings);
    
    // Forward settings to PopupState instead of managing locally
    if (settings.hasOwnProperty('isPowerUserMode')) {
      this.eventBus.emit(POPUP_EVENTS.STATE_UPDATE_SETTINGS, { 
        isPowerUserMode: settings.isPowerUserMode 
      });
    }
  }

  updatePowerUserModeUI(isPowerUserMode) {
    // Show/hide profile-related sections based on mode
    const profileSections = [
      this.elements.profilesGrid?.parentElement, // profiles section container
      this.elements.editProfilesButton,
      this.elements.newProfileContainer
    ];

    profileSections.forEach(element => {
      if (element) {
        element.style.display = isPowerUserMode ? 'block' : 'none';
      }
    });

    console.log(`🎨 [UI_MANAGER] Updated UI for ${isPowerUserMode ? 'power user' : 'simple'} mode`);
  }

  // Backward compatibility methods
  setChipClickHandler(handler) {
    // Deprecated - functionality moved to ChipManager
    console.warn('setChipClickHandler is deprecated');
  }

  setClearConfirmHandler(handler) {
    // Deprecated - functionality moved to DialogManager
    console.warn('setClearConfirmHandler is deprecated');
  }
}
