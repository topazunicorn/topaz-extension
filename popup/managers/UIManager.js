import { DOMUtils } from '../utils/DOMUtils.js';
import { NumberUtils } from '../utils/NumberUtils.js';
import { LIST_TYPES, CHIP_STATES, POPUP_EVENTS, UI_ELEMENTS, MESSAGE_TYPES } from '../core/constants.js';

export class UIManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.elements = {};
    this.chipClickHandler = null;
    this.clearConfirmHandler = null;
    this.currentActiveTab = LIST_TYPES.WHITELIST; // Track current active tab
    this.isEditMode = false; // Track edit mode state
    this.currentDialog = null; // Track current dialog instance
    this.pendingEditProfile = null; // Track profile being edited
    this.pendingSaveRequests = new Map(); // Track pending save operations by request ID
    this.setupEventListeners();
  }

  setupEventListeners() {
    // UI initialization
    this.eventBus.on(POPUP_EVENTS.UI_INITIALIZE, () => {
      this.initializeStaticUI();
    });
    // State change events that trigger UI updates
    this.eventBus.on(POPUP_EVENTS.STATE_EXTENSION_ENABLED_CHANGED, (data) => {
      this.updateToggleUI(data.enabled);
    });
    
    this.eventBus.on(POPUP_EVENTS.STATE_PROFILES_CHANGED, (data) => {
      console.log('🎯 [PROFILES] UIManager received STATE_PROFILES_CHANGED event:', data);
      console.log('📋 [PROFILES] Event data details:', {
        hasProfiles: !!data.profiles,
        profilesType: typeof data.profiles,
        profilesKeys: data.profiles ? Object.keys(data.profiles) : 'none',
        hasActiveProfiles: !!data.activeProfiles,
        activeProfilesLength: data.activeProfiles?.length
      });
      this.updateProfilesUI(data);
    });
    

    
    this.eventBus.on(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, (data) => {
      this.updateTabsUI(data.activeTab);
    });
    

    
    // Loading states
    this.eventBus.on(POPUP_EVENTS.UI_LOADING_START, (data) => {
      console.log('⏳ [PROFILES] UIManager received UI_LOADING_START event:', data);
      if (data.target === 'profiles') {
        console.log('🔄 [PROFILES] Starting profiles loading UI...');
        this.showProfilesLoading();
      } else {
        console.log('❓ [PROFILES] Unknown loading target:', data.target);
      }
    });
    
    this.eventBus.on(POPUP_EVENTS.UI_LOADING_END, (data) => {
      console.log('✅ [PROFILES] UIManager received UI_LOADING_END event:', data);
      if (data.target === 'profiles') {
        console.log('🏁 [PROFILES] Ending profiles loading UI...');
        this.hideProfilesLoading();
      } else {
        console.log('❓ [PROFILES] Unknown loading end target:', data.target);
      }
    });

    // Listen for profile save results to handle dialog closing
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, (data) => {
      this.handleProfileSaveResult(data);
    });

    // Profile data response
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_RECEIVED, (data) => {
      console.log('📥 [PROFILES] UIManager received DATA_PROFILE_RECEIVED event:', data);
      if (this.pendingEditProfile && data.profileName === this.pendingEditProfile) {
        console.log('✅ [PROFILES] Received data for pending edit profile');
        this.openEditDialog(data.profileName, data.profileData);
        this.pendingEditProfile = null; // Clear pending state
      }
    });
  }

  initializeStaticUI() {
    console.log('🔧 [UI_MANAGER] initializeStaticUI called');
    
    // Get all DOM elements
    console.log('🔍 [UI_MANAGER] Getting DOM elements...');
    this.elements = {
      enableToggle: document.getElementById("enableToggle"),
      toggleStatus: document.getElementById("toggleStatus"),

      versionNumber: document.getElementById("versionNumber"),
      logo: document.querySelector(".logo"),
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
      newProfileContainer: document.getElementById("newProfileContainer"),
      newProfileButton: document.getElementById("newProfileButton"),
    };

    console.log('📋 [UI_MANAGER] DOM elements collected:', {
      enableToggle: !!this.elements.enableToggle,
      toggleStatus: !!this.elements.toggleStatus,
      profilesGrid: !!this.elements.profilesGrid,
      // ... other key elements
    });

    // Set version number from manifest
    if (this.elements.versionNumber) {
      const manifest = chrome.runtime.getManifest();
      this.elements.versionNumber.textContent = `v${manifest.version}`;
      console.log('📝 [UI_MANAGER] Version number set');
    }

    // Set logo source
    if (this.elements.logo) {
      this.elements.logo.src = chrome.runtime.getURL("topaz.svg");
      console.log('🖼️ [UI_MANAGER] Logo source set');
    }

    // Set up DOM event listeners
    this.setupDOMEventListeners();

    // Emit that static UI is initialized
    console.log('📡 [UI_MANAGER] Emitting UI_STATIC_INITIALIZED event...');
    this.eventBus.emit(POPUP_EVENTS.UI_STATIC_INITIALIZED);
    console.log('✅ [UI_MANAGER] UI_STATIC_INITIALIZED event emitted');
  }

  setupDOMEventListeners() {
    console.log('🔧 [UI_MANAGER] Setting up DOM event listeners...');
    
    // Toggle button
    this.elements.enableToggle?.addEventListener("click", (e) => {
      e.preventDefault();
      const isCurrentlyEnabled = this.elements.enableToggle.classList.contains('enabled');
      this.eventBus.emit(POPUP_EVENTS.USER_EXTENSION_TOGGLED, { 
        enabled: !isCurrentlyEnabled 
      });
    });



    // Tab buttons
    this.elements.whitelistTab?.addEventListener("click", () => {
      this.currentActiveTab = LIST_TYPES.WHITELIST;
      this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { 
        activeTab: LIST_TYPES.WHITELIST 
      });
    });
    
    this.elements.blacklistTab?.addEventListener("click", () => {
      this.currentActiveTab = LIST_TYPES.BLACKLIST;
      this.eventBus.emit(POPUP_EVENTS.STATE_ACTIVE_TAB_CHANGED, { 
        activeTab: LIST_TYPES.BLACKLIST 
      });
    });

    // Add item functionality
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

    // Clear button
    this.elements.clearButton?.addEventListener("click", () => {
      this.eventBus.emit(POPUP_EVENTS.USER_ALL_ITEMS_RESTORED);
    });

    // Edit profiles button
    this.elements.editProfilesButton?.addEventListener("click", () => {
      this.startEditMode();
    });

    // New profile button
    this.elements.newProfileButton?.addEventListener("click", () => {
      this.createNewProfile();
    });

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_RECEIVED, {
        message,
        sender
      });
    });
    
    console.log('✅ [UI_MANAGER] DOM event listeners set up');
  }

  updateToggleUI(isEnabled = true) {
    if (!this.elements.enableToggle || !this.elements.toggleStatus) return;

    if (isEnabled) {
      this.elements.enableToggle.className = "toggle-button enabled";
      this.elements.toggleStatus.textContent = "enabled";
    } else {
      this.elements.enableToggle.className = "toggle-button disabled";
      this.elements.toggleStatus.textContent = "disabled";
    }
  }

  updateTabsUI(activeTab) {
    if (activeTab === LIST_TYPES.WHITELIST) {
      this.elements.whitelistTab?.classList.add("active");
      this.elements.blacklistTab?.classList.remove("active");
      this.elements.whitelistContent?.classList.add("active");
      this.elements.blacklistContent?.classList.remove("active");
    } else {
      this.elements.blacklistTab?.classList.add("active");
      this.elements.whitelistTab?.classList.remove("active");
      this.elements.blacklistContent?.classList.add("active");
      this.elements.whitelistContent?.classList.remove("active");
    }
  }
  
  updateProfilesUI(profileData) {
    console.log('🎨 [PROFILES] UIManager.updateProfilesUI called with:', profileData);
    console.log('📋 [PROFILES] Profile data structure:', {
      hasProfileData: !!profileData,
      hasProfiles: !!profileData?.profiles,
      profilesType: typeof profileData?.profiles,
      profilesIsObject: typeof profileData?.profiles === 'object',
      profilesKeys: profileData?.profiles ? Object.keys(profileData.profiles) : 'none',
      hasActiveProfiles: !!profileData?.activeProfiles,
      activeProfilesArray: profileData?.activeProfiles
    });
    
    if (!this.elements.profilesGrid) {
      console.error('❌ [PROFILES] profilesGrid element not found!');
      return;
    }
    
    console.log('✅ [PROFILES] profilesGrid element found');
    
    // Clear existing profiles
    console.log('🧹 [PROFILES] Clearing existing profiles...');
    this.elements.profilesGrid.innerHTML = '';

    // Convert profiles object to array if needed
    let profilesArray = [];
    if (profileData?.profiles) {
      if (Array.isArray(profileData.profiles)) {
        profilesArray = profileData.profiles;
        console.log('📋 [PROFILES] Profiles is already an array:', profilesArray);
      } else if (typeof profileData.profiles === 'object') {
        profilesArray = Object.values(profileData.profiles);
        console.log('📋 [PROFILES] Converted profiles object to array:', profilesArray);
      }
    }

    // If no profile data, show empty state using template
    if (!profileData || !profilesArray || profilesArray.length === 0) {
      console.log('📭 [PROFILES] No profile data, showing empty state');
      console.log('📋 [PROFILES] Profile data details:', {
        hasProfileData: !!profileData,
        hasProfiles: !!profileData?.profiles,
        profilesArrayLength: profilesArray?.length,
        profilesType: typeof profileData?.profiles
      });
      
      const noProfilesTemplate = document.getElementById('noProfilesTemplate');
      if (noProfilesTemplate) {
        console.log('✅ [PROFILES] noProfilesTemplate found, cloning...');
        const noProfilesElement = noProfilesTemplate.content.cloneNode(true);
        this.elements.profilesGrid.appendChild(noProfilesElement);
        console.log('📝 [PROFILES] Empty state template added to grid');
      } else {
        console.error('❌ [PROFILES] noProfilesTemplate not found in DOM!');
      }
      return;
    }

    console.log(`📋 [PROFILES] Processing ${profilesArray.length} profiles...`);
    
    // Get the profile chip template
    const profileChipTemplate = document.getElementById('profileChipTemplate');
    if (!profileChipTemplate) {
      console.error('❌ [PROFILES] Profile chip template not found');
      return;
    }
    
    console.log('✅ [PROFILES] profileChipTemplate found');

    // Create profile chips using template
    profilesArray.forEach((profile, index) => {
      console.log(`🔄 [PROFILES] Processing profile ${index + 1}/${profilesArray.length}: ${profile.profileName}`);
      
      const isActive = profileData.activeProfiles.includes(profile.profileName);
      console.log(`  - [PROFILES] Profile active: ${isActive}`);
      
      // Clone the template
      console.log('  - [PROFILES] Cloning template...');
      const profileElement = profileChipTemplate.content.cloneNode(true);
      
      // Get elements from the cloned template
      const profileChip = profileElement.querySelector('.profile-chip');
      const profileName = profileElement.querySelector('.profile-name');
      
      console.log('  - [PROFILES] Template elements found:', {
        hasProfileChip: !!profileChip,
        hasProfileName: !!profileName
      });
      
      // Set the data and attributes
      profileChip.dataset.profileName = profile.profileName;
      if (isActive) {
        profileChip.classList.add('active');
        console.log('  - [PROFILES] Added active class to profile chip');
      }
      
      // Apply profile color styling
      const profileColor = profile.colour || '#ff9823';
      this.applyProfileChipColor(profileChip, profileColor, isActive);
      
      profileName.textContent = profile.profileName;
      
      console.log('  - [PROFILES] Profile chip configured');
      // Add event listener to the profile chip button
      profileChip.addEventListener('click', (e) => {
        // Find the profile chip button (in case we clicked on a child element)
        const chipButton = e.target.closest('.profile-chip');
        if (!chipButton) {
          console.error('❌ [PROFILES] Could not find profile chip button');
          return;
        }
        
        const profileName = chipButton.dataset.profileName;
        
        // Check if we're in edit mode
        if (this.isEditMode) {
          console.log(`✏️ [PROFILES] Profile chip clicked in edit mode: ${profileName}`);
          this.editProfile(profileName);
          return;
        }
        
        // Normal toggle behavior when not in edit mode
        const isCurrentlyActive = chipButton.classList.contains('active');
        const enabled = !isCurrentlyActive; // Toggle the state
        
        console.log(`🔄 [PROFILES] Profile chip clicked: ${profileName} = ${enabled}`);
        
        // Update visual state immediately
        if (enabled) {
          chipButton.classList.add('active');
        } else {
          chipButton.classList.remove('active');
        }
        console.log(`  - [PROFILES] Updated visual state for ${profileName}`);
        
        // Reapply color styling with new active state
        // Get profile from current state to access color
        const profilesData = profileData.profiles;
        const profile = profilesData[profileName];
        const profileColor = profile?.colour || '#ff9823';
        this.applyProfileChipColor(chipButton, profileColor, enabled);
        
        // Emit user action event
        console.log(`📡 [PROFILES] Emitting USER_PROFILE_TOGGLED event for ${profileName}`);
        this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_TOGGLED, { 
          profileName, 
          enabled 
        });
      });
      
      // Append to the profiles grid
      console.log('  - [PROFILES] Appending profile to grid...');
      this.elements.profilesGrid.appendChild(profileElement);
      console.log(`✅ [PROFILES] Profile ${profile.profileName} added to grid`);
    });
    
    console.log('🎉 [PROFILES] All profiles processed and added to UI');
  }

  updateChips(chipsData) {
    // Update whitelist chips
    if (this.elements.whitelistChips && chipsData.whitelist) {
      this.elements.whitelistChips.innerHTML = '';
      chipsData.whitelist.forEach(item => {
        const chipElement = this.createChipElement(item, LIST_TYPES.WHITELIST, chipsData.chipStates);
        if (chipElement) {
          this.elements.whitelistChips.appendChild(chipElement);
        }
      });
      this.addChipEventListeners(this.elements.whitelistChips, LIST_TYPES.WHITELIST);
    }

    // Update blacklist chips
    if (this.elements.blacklistChips && chipsData.blacklist) {
      this.elements.blacklistChips.innerHTML = '';
      chipsData.blacklist.forEach(item => {
        const chipElement = this.createChipElement(item, LIST_TYPES.BLACKLIST, chipsData.chipStates);
        if (chipElement) {
          this.elements.blacklistChips.appendChild(chipElement);
        }
      });
      this.addChipEventListeners(this.elements.blacklistChips, LIST_TYPES.BLACKLIST);
    }
  }

  createChipElement(item, listType, chipStates = new Map()) {
    const chipTemplate = document.getElementById('chipTemplate');
    if (!chipTemplate) {
      console.error('Chip template not found');
      return null;
    }

    // Clone the template
    const chipElement = chipTemplate.content.cloneNode(true);
    
    // Get elements from the cloned template
    const chip = chipElement.querySelector('.chip');
    const chipText = chipElement.querySelector('.chip-text');
    const chipRemove = chipElement.querySelector('.chip-remove');
    
    // Set the chip state and class
    const chipState = chipStates.get(item) || CHIP_STATES.DEFAULT;
    if (chipState === CHIP_STATES.SELECTED) {
      chip.classList.add('selected');
    }
    
    // Set data attributes
    chip.dataset.item = item;
    chip.dataset.listType = listType;
    
    // Set text content
    chipText.textContent = item;
    
    // Set remove button data attributes
    chipRemove.dataset.item = item;
    chipRemove.dataset.listType = listType;
    
    return chipElement;
  }

  addChipEventListeners(container, listType) {
    const chips = container.querySelectorAll(".chip");
    chips.forEach((chip) => {
      chip.addEventListener("click", (e) => {
        if (!e.target.classList.contains("chip-remove")) {
          const item = chip.dataset.item;
          if (this.chipClickHandler) {
            this.chipClickHandler(item, listType);
          }
        }
      });
    });

    const removeButtons = container.querySelectorAll(".chip-remove");
    removeButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = button.dataset.item;
        const listType = button.dataset.listType;
        // Emit event for chip removal
        this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_UPDATED, { 
          action: 'removeChip',
          item,
          listType 
        });
      });
    });
  }

  // Loading state methods

  showProfilesLoading() {
    console.log('🔄 [PROFILES] UIManager.showProfilesLoading called');
    if (this.elements.profilesGrid) {
      console.log('✅ [PROFILES] profilesGrid found, setting loading message');
      this.elements.profilesGrid.innerHTML = '<div class="loading-message">Loading profiles...</div>';
      console.log('📝 [PROFILES] Loading message set for profiles');
    } else {
      console.error('❌ [PROFILES] profilesGrid not found for loading display');
    }
  }

  hideProfilesLoading() {
    console.log('🏁 [PROFILES] UIManager.hideProfilesLoading called');
    // This will be handled by updateProfilesUI when actual data arrives
    console.log('📝 [PROFILES] Profile loading will be hidden by updateProfilesUI');
  }

  showClearConfirmation() {
    if (!this.elements.clearButton) return;

    // Create confirmation UI
    const confirmationHTML = `
      <div class="clear-confirmation">
        <span>Clear all?</span>
        <button class="confirm-clear-btn">Yes</button>
        <button class="cancel-clear-btn">No</button>
      </div>
    `;

    // Replace button with confirmation
    const originalHTML = this.elements.clearButton.outerHTML;
    this.elements.clearButton.outerHTML = confirmationHTML;

    // Add event listeners
    const confirmBtn = document.querySelector(".confirm-clear-btn");
    const cancelBtn = document.querySelector(".cancel-clear-btn");

    confirmBtn?.addEventListener("click", () => {
      if (this.clearConfirmHandler) {
        this.clearConfirmHandler();
      }
      this.hideClearConfirmation(originalHTML);
      // Emit event for clearing all items
      this.eventBus.emit(POPUP_EVENTS.USER_ALL_ITEMS_RESTORED);
    });

    cancelBtn?.addEventListener("click", () => {
      this.hideClearConfirmation(originalHTML);
    });

    // Auto-cancel after 3 seconds
    setTimeout(() => {
      if (document.querySelector(".clear-confirmation")) {
        this.hideClearConfirmation(originalHTML);
      }
    }, 3000);
  }

  hideClearConfirmation(originalHTML) {
    const confirmation = document.querySelector(".clear-confirmation");
    if (confirmation && originalHTML) {
      confirmation.outerHTML = originalHTML;
      // Re-get the element reference
      this.elements.clearButton = document.getElementById("clearButton");
    }
  }

  startEditMode() {
    console.log('✏️ [PROFILES] Starting edit mode...');
    
    // Toggle edit mode state
    this.isEditMode = !this.isEditMode;
    
    if (this.isEditMode) {
      console.log('🔧 [PROFILES] Entering edit mode');
      this.enterEditMode();
    } else {
      console.log('🏁 [PROFILES] Exiting edit mode');
      this.exitEditMode();
    }
  }

  enterEditMode() {
    console.log('🔧 [PROFILES] Entering edit mode - adding indicators');
    
    // Show new profile button
    if (this.elements.newProfileContainer) {
      this.elements.newProfileContainer.style.display = 'block';
    }
    
    // Add edit mode class to profiles grid for styling
    if (this.elements.profilesGrid) {
      this.elements.profilesGrid.classList.add('edit-mode');
    }
    
    // Add edit indicators to all profile chips
    const profileChips = this.elements.profilesGrid?.querySelectorAll('.profile-chip');
    profileChips?.forEach(chip => {
      chip.classList.add('edit-mode');
      
      // Add edit indicator if not already present
      if (!chip.querySelector('.edit-indicator')) {
        const editIndicator = document.createElement('span');
        editIndicator.className = 'edit-indicator';
        editIndicator.innerHTML = '✏️';
        editIndicator.title = 'Click to edit';
        
        // Get the profile color from the chip's background color
        const chipBgColor = chip.style.backgroundColor;
        if (chipBgColor && chipBgColor !== '') {
          // Extract the main color from the chip
          const isActive = chip.classList.contains('active');
          if (isActive) {
            // For active chips, use the background color directly
            editIndicator.style.backgroundColor = chipBgColor;
          } else {
            // For inactive chips, use the text color (which is the profile color)
            editIndicator.style.backgroundColor = chip.style.color || '#ff9823';
          }
        } else {
          editIndicator.style.backgroundColor = '#ff9823';
        }
        
        chip.appendChild(editIndicator);
      }
    });
    
    // Update button text/icon to show exit edit mode
    if (this.elements.editProfilesButton) {
      this.elements.editProfilesButton.title = 'Exit edit mode';
      this.elements.editProfilesButton.classList.add('edit-active');
    }
  }

  exitEditMode() {
    console.log('🏁 [PROFILES] Exiting edit mode - removing indicators');
    
    // Hide new profile button
    if (this.elements.newProfileContainer) {
      this.elements.newProfileContainer.style.display = 'none';
    }
    
    // Remove edit mode class from profiles grid
    if (this.elements.profilesGrid) {
      this.elements.profilesGrid.classList.remove('edit-mode');
    }
    
    // Remove edit indicators from all profile chips
    const profileChips = this.elements.profilesGrid?.querySelectorAll('.profile-chip');
    profileChips?.forEach(chip => {
      chip.classList.remove('edit-mode');
      
      // Remove edit indicator
      const editIndicator = chip.querySelector('.edit-indicator');
      if (editIndicator) {
        editIndicator.remove();
      }
    });
    
    // Update button text/icon back to normal
    if (this.elements.editProfilesButton) {
      this.elements.editProfilesButton.title = 'Edit profiles';
      this.elements.editProfilesButton.classList.remove('edit-active');
    }
  }

  editProfile(profileName) {
    console.log(`✏️ [PROFILES] Editing profile: ${profileName}`);
    
    // Request profile data from ProfileState
    console.log(`📡 [PROFILES] Requesting profile data for: ${profileName}`);
    this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_REQUESTED, { 
      profileName,
      requestId: `edit_${Date.now()}` // For tracking this specific request
    });
    
    // Store the profile name for when we receive the data
    this.pendingEditProfile = profileName;
  }

  createNewProfile() {
    console.log('➕ [PROFILES] Creating new profile');
    
    // Open edit dialog with blank data for new profile
    this.openEditDialog(null, null, true); // Third parameter indicates this is a new profile
  }

  openEditDialog(profileName, profileData, isNewProfile = false) {
    console.log(`🖼️ [PROFILES] Opening edit dialog for: ${profileName || 'NEW PROFILE'}`, profileData);
    
    // Get the dialog template
    const dialogTemplate = document.getElementById('editProfileDialogTemplate');
    if (!dialogTemplate) {
      console.error('❌ [PROFILES] Edit profile dialog template not found');
      return;
    }
    
    // Clone the template
    const dialogElement = dialogTemplate.content.cloneNode(true);
    
    // Get dialog elements
    const overlay = dialogElement.querySelector('.dialog-overlay');
    const closeButton = dialogElement.querySelector('.dialog-close');
    const cancelButton = dialogElement.querySelector('.dialog-cancel');
    const deleteButton = dialogElement.querySelector('.dialog-delete');
    const saveButton = dialogElement.querySelector('.dialog-save');
    
    // Get form elements
    const profileNameInput = dialogElement.querySelector('#profileNameInput');
    const profileColorInput = dialogElement.querySelector('#profileColorInput');
    const allowedWebsitesInput = dialogElement.querySelector('#allowedWebsitesInput');
    
    // Get chip system elements
    const whitelistTab = dialogElement.querySelector('#dialogWhitelistTab');
    const blacklistTab = dialogElement.querySelector('#dialogBlacklistTab');
    const whitelistContent = dialogElement.querySelector('#dialogWhitelistContent');
    const blacklistContent = dialogElement.querySelector('#dialogBlacklistContent');
    const whitelistChips = dialogElement.querySelector('#dialogWhitelistChips');
    const blacklistChips = dialogElement.querySelector('#dialogBlacklistChips');
    const addItemInput = dialogElement.querySelector('#dialogAddItemInput');
    const clearButton = dialogElement.querySelector('#dialogClearButton');
    
    // State for chip system
    let activeTab = 'whitelist';
    let whitelistItems = [];
    let blacklistItems = [];
    let currentEnabledState = false;
    
    // Populate form fields with profile data
    if (profileData && !isNewProfile) {
      console.log('📝 [PROFILES] Populating form with profile data:', profileData);
      
      // Set profile name
      profileNameInput.value = profileData.profileName || profileName;
      
      // Set profile color
      profileColorInput.value = profileData.colour || '#ff9823';
      
      // Store current enabled state (not editable in dialog)
      currentEnabledState = profileData.isEnabled || false;
      
      // Set whitelist and blacklist arrays
      whitelistItems = [...(profileData.whitelistTags || profileData.whitelist || [])];
      blacklistItems = [...(profileData.blacklistTags || profileData.blacklist || [])];
      
      // Set allowed websites (convert array to newline-separated string)
      const allowedWebsitesItems = profileData.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'];
      allowedWebsitesInput.value = Array.isArray(allowedWebsitesItems) ? allowedWebsitesItems.join('\n') : '';
      
      console.log('✅ [PROFILES] Form populated with data');
    } else {
      console.warn('⚠️ [PROFILES] Using defaults for new profile or no data provided');
      profileNameInput.value = isNewProfile ? '' : (profileName || '');
      profileColorInput.value = '#ff9823'; // Default color
      currentEnabledState = isNewProfile ? false : false; // New profiles are disabled by default
      whitelistItems = [];
      blacklistItems = [];
      allowedWebsitesInput.value = 'youtube.com\ntwitter.com\nx.com\nlinkedin.com\nreddit.com';
    }
    const renderChips = (container, items) => {
      container.innerHTML = '';
      items.forEach((item, index) => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.innerHTML = `
          <span class="chip-text">${item}</span>
          <span class="chip-remove" data-index="${index}">×</span>
        `;
        container.appendChild(chip);
      });
    };
    
    const updateChipDisplay = () => {
      renderChips(whitelistChips, whitelistItems);
      renderChips(blacklistChips, blacklistItems);
    };
    
    const addItem = (item) => {
      if (!item || item.trim() === '') return;
      
      const trimmedItem = item.trim();
      if (activeTab === 'whitelist') {
        if (!whitelistItems.includes(trimmedItem)) {
          whitelistItems.push(trimmedItem);
        }
      } else {
        if (!blacklistItems.includes(trimmedItem)) {
          blacklistItems.push(trimmedItem);
        }
      }
      updateChipDisplay();
      addItemInput.value = '';
    };
    
    const removeItem = (index) => {
      if (activeTab === 'whitelist') {
        whitelistItems.splice(index, 1);
      } else {
        blacklistItems.splice(index, 1);
      }
      updateChipDisplay();
    };
    
    const clearCurrentList = () => {
      if (activeTab === 'whitelist') {
        whitelistItems = [];
      } else {
        blacklistItems = [];
      }
      updateChipDisplay();
    };
    
    // Set up chip system event listeners
    whitelistTab.addEventListener('click', () => {
      activeTab = 'whitelist';
      whitelistTab.classList.add('active');
      blacklistTab.classList.remove('active');
      whitelistContent.classList.add('active');
      blacklistContent.classList.remove('active');
    });
    
    blacklistTab.addEventListener('click', () => {
      activeTab = 'blacklist';
      blacklistTab.classList.add('active');
      whitelistTab.classList.remove('active');
      blacklistContent.classList.add('active');
      whitelistContent.classList.remove('active');
    });
    
    // Add item on Enter key
    addItemInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addItem(addItemInput.value);
      }
    });
    
    // Clear button
    clearButton.addEventListener('click', clearCurrentList);
    
    // Chip removal (using event delegation)
    whitelistChips.addEventListener('click', (e) => {
      if (e.target.classList.contains('chip-remove')) {
        const index = parseInt(e.target.dataset.index);
        if (activeTab === 'whitelist') {
          removeItem(index);
        }
      }
    });
    
    blacklistChips.addEventListener('click', (e) => {
      if (e.target.classList.contains('chip-remove')) {
        const index = parseInt(e.target.dataset.index);
        if (activeTab === 'blacklist') {
          removeItem(index);
        }
      }
    });
    
    // Initial render
    updateChipDisplay();
    
    // Hide delete button for new profiles
    if (isNewProfile) {
      deleteButton.style.display = 'none';
    }
    
    // Dialog control event listeners
    const closeDialog = () => {
      this.closeEditDialog();
    };
    
    closeButton.addEventListener('click', closeDialog);
    cancelButton.addEventListener('click', closeDialog);
    
    // Delete button - confirm and delete profile
    deleteButton.addEventListener('click', async () => {
      if (isNewProfile) return; // Safety check
      
      const confirmDelete = await this.showConfirmationDialog(
        'Delete Profile',
        `Are you sure you want to delete the profile "${profileName}"? This action cannot be undone.`,
        'Delete',
        'Cancel'
      );
      
      if (confirmDelete) {
        console.log(`🗑️ [PROFILES] Delete confirmed for profile: ${profileName}`);
        
        // Emit delete event
        this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_DELETED, {
          profileName: profileName
        });
        
        closeDialog();
      }
    });
    
    // Close on overlay click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeDialog();
      }
    });
    
    // Save button - collect form data
    saveButton.addEventListener('click', () => {
      console.log(`💾 [PROFILES] Save clicked for profile: ${profileName || 'NEW PROFILE'}`);
      
      // Collect form data
      const formData = {
        originalProfileName: isNewProfile ? null : profileName,
        profileName: profileNameInput.value.trim(),
        colour: profileColorInput.value,
        isEnabled: currentEnabledState, // Preserve current enabled state
        whitelist: [...whitelistItems],
        blacklist: [...blacklistItems],
        allowedWebsites: allowedWebsitesInput.value.split('\n').map(item => item.trim()).filter(item => item.length > 0)
      };
      
      console.log('📊 [PROFILES] Collected form data:', formData);
      
      // Basic client-side validation (comprehensive validation happens in ProfileState)
      if (!formData.profileName.trim()) {
        const errorElement = dialogElement.querySelector('.error-message');
        if (errorElement) {
          errorElement.style.display = 'block';
          errorElement.textContent = 'Profile name is required';
        }
        profileNameInput.focus();
        return;
      }
      
      // Generate unique request ID
      const requestId = `profile-save-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Disable save button and show loading state
      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';
      
      // Store request info for later handling
      const errorElement = dialogElement.querySelector('.error-message');
      this.pendingSaveRequests.set(requestId, {
        closeCallback: closeDialog,
        errorElement: errorElement,
        saveButton: saveButton
      });
      
      // Clear any existing error
      if (errorElement) {
        errorElement.style.display = 'none';
        errorElement.textContent = '';
      }
      
      // Emit event to save profile data with request ID
      const actionType = isNewProfile ? 'createProfile' : 'saveProfile';
      console.log(`📡 [PROFILES] Emitting ${actionType} event with data:`, formData);
      this.eventBus.emit(POPUP_EVENTS.USER_PROFILE_UPDATED, {
        action: actionType,
        profileData: formData,
        requestId: requestId
      });
    });
    
    // Add to DOM
    document.body.appendChild(dialogElement);
    
    // Store reference for cleanup
    this.currentDialog = overlay;
    
    // Focus on profile name input
    setTimeout(() => {
      profileNameInput.focus();
      profileNameInput.select();
    }, 100);
    
    console.log(`📝 [PROFILES] Edit dialog opened for profile: ${profileName}`);
  }

  closeEditDialog() {
    console.log('🔒 [PROFILES] Closing edit dialog');
    
    if (this.currentDialog) {
      this.currentDialog.remove();
      this.currentDialog = null;
      console.log('✅ [PROFILES] Edit dialog closed and cleaned up');
    }
  }

  // Handler setters for backward compatibility
  setChipClickHandler(handler) {
    this.chipClickHandler = handler;
  }

  setClearConfirmHandler(handler) {
    this.clearConfirmHandler = handler;
  }

  /**
   * Apply color styling to a profile chip
   * @param {HTMLElement} chip - The profile chip element
   * @param {string} color - The color hex value
   * @param {boolean} isActive - Whether the profile is active
   */
  applyProfileChipColor(chip, color, isActive) {
    // Convert hex to RGB for transparency calculations
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    
    if (isActive) {
      // Active state: solid background with contrasting text
      chip.style.backgroundColor = color;
      chip.style.borderColor = color;
      
      // Calculate contrasting text color (black or white)
      const brightness = (r * 299 + g * 587 + b * 114) / 1000;
      chip.style.color = brightness > 128 ? '#1a1a1a' : '#ffffff';
    } else {
      // Inactive state: transparent background with colored border
      chip.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.15)`;
      chip.style.borderColor = `rgba(${r}, ${g}, ${b}, 0.3)`;
      chip.style.color = color;
    }
    
    // Store original styles for hover effect
    chip.dataset.originalBg = chip.style.backgroundColor;
    chip.dataset.originalBorder = chip.style.borderColor;
    
    // Add hover effect
    chip.addEventListener('mouseenter', () => {
      if (!isActive) {
        chip.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.25)`;
      } else {
        // Slightly lighten the color on hover for active chips
        const lighterColor = this.lightenColor(color, 10);
        chip.style.backgroundColor = lighterColor;
        chip.style.borderColor = lighterColor;
      }
    });
    
    chip.addEventListener('mouseleave', () => {
      chip.style.backgroundColor = chip.dataset.originalBg;
      chip.style.borderColor = chip.dataset.originalBorder;
    });
  }

  /**
   * Handle profile save result and manage dialog closing
   * @param {Object} data - Save result data with requestId, success, error
   */
  handleProfileSaveResult(data) {
    const { requestId, success, error, action } = data;
    
    if (!this.pendingSaveRequests.has(requestId)) {
      console.log('🤔 [PROFILES] Received save result for unknown request:', requestId);
      return;
    }
    
    const requestInfo = this.pendingSaveRequests.get(requestId);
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
    } else {
      console.log('❌ [PROFILES] Profile save failed:', error);
      // Show error dialog instead of inline error
      this.showErrorDialog('Profile Save Error', error || 'An error occurred while saving the profile');
    }
    // Clean up the pending request
    this.pendingSaveRequests.delete(requestId);
  }

  /**
   * Show an error dialog using the HTML template
   * @param {string} title - The error dialog title
   * @param {string} message - The error message to display
   */
  showErrorDialog(title, message) {
    // Remove any existing error dialog
    const existingDialog = document.querySelector('.confirmation-overlay.error-dialog');
    if (existingDialog) {
      existingDialog.remove();
    }
    
    // Create new error dialog from template
    const errorDialog = DOMUtils.createErrorDialogFromTemplate(title, message);
    if (!errorDialog) {
      console.error('Failed to create error dialog from template');
      return;
    }
    
    // Add error-dialog class for identification
    const overlay = errorDialog.querySelector('.confirmation-overlay');
    if (overlay) {
      overlay.classList.add('error-dialog');
    }
    
    // Add to DOM
    document.body.appendChild(errorDialog);
    
    // Find elements after adding to DOM
    const addedOverlay = document.querySelector('.confirmation-overlay.error-dialog');
    const okButton = addedOverlay?.querySelector('.error-dialog-ok');
    
    // Set up event handlers
    if (okButton && addedOverlay) {
      okButton.addEventListener('click', () => {
        addedOverlay.classList.remove('visible');
        setTimeout(() => addedOverlay.remove(), 300);
      });
    }
    
    // Set up overlay click handler
    if (addedOverlay) {
      addedOverlay.addEventListener('click', (e) => {
        if (e.target === addedOverlay) {
          addedOverlay.classList.remove('visible');
          setTimeout(() => addedOverlay.remove(), 300);
        }
      });
    }
    
    // Show the dialog with animation
    setTimeout(() => {
      if (addedOverlay) {
        addedOverlay.classList.add('visible');
      }
    }, 10);
  }

  /**
   * Show a confirmation dialog using the HTML template
   * @param {string} title - The confirmation dialog title
   * @param {string} message - The confirmation message to display
   * @param {string} confirmText - Text for the confirm button
   * @param {string} cancelText - Text for the cancel button
   * @returns {Promise<boolean>} Promise that resolves to true if confirmed, false if cancelled
   */
  showConfirmationDialog(title, message, confirmText = "OK", cancelText = "Cancel") {
    return new Promise((resolve) => {
      // Remove any existing confirmation dialog
      const existingDialog = document.querySelector('.confirmation-overlay.confirmation-dialog');
      if (existingDialog) {
        existingDialog.remove();
      }
      
      // Create new confirmation dialog from template
      const confirmationDialog = DOMUtils.createConfirmationDialogFromTemplate(title, message, confirmText, cancelText);
      if (!confirmationDialog) {
        console.error('Failed to create confirmation dialog from template');
        resolve(false);
        return;
      }
      
      // Add confirmation-dialog class for identification
      const overlay = confirmationDialog.querySelector('.confirmation-overlay');
      if (overlay) {
        overlay.classList.add('confirmation-dialog');
      }
      
      // Add to DOM
      document.body.appendChild(confirmationDialog);
      
      // Find elements after adding to DOM
      const addedOverlay = document.querySelector('.confirmation-overlay.confirmation-dialog');
      const confirmButton = addedOverlay?.querySelector('.confirmation-dialog-confirm');
      const cancelButton = addedOverlay?.querySelector('.confirmation-dialog-cancel');
      
      const closeDialog = (result) => {
        if (addedOverlay) {
          addedOverlay.classList.remove('visible');
          setTimeout(() => {
            addedOverlay.remove();
            resolve(result);
          }, 300);
        } else {
          resolve(result);
        }
      };
      
      // Set up event handlers
      if (confirmButton) {
        confirmButton.addEventListener('click', () => closeDialog(true));
      }
      
      if (cancelButton) {
        cancelButton.addEventListener('click', () => closeDialog(false));
      }
      
      // Set up overlay click handler (acts as cancel)
      if (addedOverlay) {
        addedOverlay.addEventListener('click', (e) => {
          if (e.target === addedOverlay) {
            closeDialog(false);
          }
        });
      }
      
      // Show the dialog with animation
      setTimeout(() => {
        if (addedOverlay) {
          addedOverlay.classList.add('visible');
        }
      }, 10);
    });
  }

  /**
   * Lighten a hex color by a percentage
   * @param {string} color - Hex color
   * @param {number} percent - Percentage to lighten
   * @returns {string} - Lightened hex color
   */
  lightenColor(color, percent) {
    const num = parseInt(color.slice(1), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }
}