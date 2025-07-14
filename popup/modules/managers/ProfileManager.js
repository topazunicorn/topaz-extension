import { MESSAGE_TYPES } from '../utils/constants.js';

export class ProfileManager {
  constructor(state, uiManager, messageManager) {
    this.state = state;
    this.uiManager = uiManager;
    this.messageManager = messageManager;
    this.activeProfiles = new Set();
    
    // Edit mode state
    this.isEditMode = false;
    this.currentEditProfile = null;
    this.activeEditTab = 'whitelist';
    
    // Profile configurations loaded from background
    this.profileConfigs = {
      brainrot: { whitelist: [], blacklist: [] },
      politics: { whitelist: [], blacklist: [] },
      nsfw: { whitelist: [], blacklist: [] },
      tv: { whitelist: [], blacklist: [] },
      cluely: { whitelist: [], blacklist: [] },
      gaming: { whitelist: [], blacklist: [] },
      custom: { whitelist: [], blacklist: [] }
    };
    
    // Track chip states for edit mode (original, new, deleted)
    this.editChipStates = {
      whitelist: new Map(),
      blacklist: new Map()
    };
    
    // Store original lists for comparison
    this.originalEditLists = {
      whitelist: [],
      blacklist: []
    };
  }

  /**
   * Initialize profile chips and event listeners
   */
  async initialize() {
    await this.loadProfilesFromBackground();
    this.initializeProfileChips();
    this.initializeEditMode();
  }

  /**
   * Set up event listeners for all profile chips
   */
  initializeProfileChips() {
    const profileChips = document.querySelectorAll('.profile-chip');
    
    profileChips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        this.handleProfileChipClick(e.target.closest('.profile-chip'));
      });
    });

    console.log(`✅ [PROFILE] Initialized ${profileChips.length} profile chips`);
  }

  /**
   * Handle profile chip click events
   */
  async handleProfileChipClick(chip) {
    if (!chip) return;

    const profile = chip.getAttribute('data-profile');
    
    if (!profile) {
      console.warn('❌ [PROFILE] No data-profile attribute found on chip');
      return;
    }

    if (this.activeProfiles.has(profile)) {
      // Deactivate profile
      this.deactivateProfile(profile, chip);
    } else {
      // Activate profile
      this.activateProfile(profile, chip);
    }
    
    console.log('🔍 [PROFILE] Active profiles:', Array.from(this.activeProfiles));
    
    // Send profile toggle update to background
    await this.saveProfileToggleToBackground();
  }

  /**
   * Activate a profile
   */
  activateProfile(profile, chip) {
    this.activeProfiles.add(profile);
    chip.classList.add('active');
    
    console.log(`✅ [PROFILE] Activated profile: ${profile}`);
    
    // Emit change event for future use
    this.onProfilesChanged();
  }

  /**
   * Deactivate a profile
   */
  deactivateProfile(profile, chip) {
    this.activeProfiles.delete(profile);
    chip.classList.remove('active');
    
    console.log(`❌ [PROFILE] Deactivated profile: ${profile}`);
    
    // Emit change event for future use
    this.onProfilesChanged();
  }

  /**
   * Get all currently active profiles
   */
  getActiveProfiles() {
    return Array.from(this.activeProfiles);
  }

  /**
   * Set active profiles programmatically
   */
  setActiveProfiles(profiles) {
    // Clear current state
    this.clearAllProfiles();
    
    // Set new profiles
    profiles.forEach(profile => {
      const chip = document.querySelector(`[data-profile="${profile}"]`);
      if (chip) {
        this.activateProfile(profile, chip);
      }
    });
  }

  /**
   * Clear all active profiles
   */
  clearAllProfiles() {
    const activeChips = document.querySelectorAll('.profile-chip.active');
    activeChips.forEach(chip => {
      const profile = chip.getAttribute('data-profile');
      this.deactivateProfile(profile, chip);
    });
  }

  /**
   * Check if a specific profile is active
   */
  isProfileActive(profile) {
    return this.activeProfiles.has(profile);
  }

  /**
   * Toggle a specific profile programmatically
   */
  toggleProfile(profile) {
    const chip = document.querySelector(`[data-profile="${profile}"]`);
    if (chip) {
      this.handleProfileChipClick(chip);
    }
  }

  /**
   * Get profile count
   */
  getProfileCount() {
    return {
      total: document.querySelectorAll('.profile-chip').length,
      active: this.activeProfiles.size
    };
  }

  /**
   * Initialize edit mode event listeners
   */
  initializeEditMode() {
    // Edit button
    document.getElementById('editProfilesButton')?.addEventListener('click', () => {
      this.enterEditMode();
    });

    // Back buttons
    document.getElementById('backToMainButton')?.addEventListener('click', () => {
      this.exitEditMode();
    });

    document.getElementById('backToSelectionButton')?.addEventListener('click', () => {
      this.showProfileSelection();
    });

    // Save button
    document.getElementById('saveProfileButton')?.addEventListener('click', () => {
      this.saveCurrentProfile();
    });

    // Edit profile selection chips
    document.querySelectorAll('.edit-profile-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        const profile = e.target.closest('.edit-profile-chip').getAttribute('data-profile');
        this.selectProfileToEdit(profile);
      });
    });

    // Tab switching in edit mode
    document.getElementById('editWhitelistTab')?.addEventListener('click', () => {
      this.switchEditTab('whitelist');
    });

    document.getElementById('editBlacklistTab')?.addEventListener('click', () => {
      this.switchEditTab('blacklist');
    });

    // Add item functionality
    document.getElementById('editAddItemInput')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.addItemToCurrentList();
      }
    });

    // Clear button
    document.getElementById('editClearButton')?.addEventListener('click', () => {
      this.clearCurrentEditList();
    });

    console.log('✅ [PROFILE] Edit mode initialized');
  }

  /**
   * Enter edit mode
   */
  enterEditMode() {
    this.isEditMode = true;
    document.getElementById('mainPage').classList.add('hidden');
    document.getElementById('editPage').classList.remove('hidden');
    this.showProfileSelection();
    console.log('📝 [PROFILE] Entered edit mode');
  }

  /**
   * Exit edit mode
   */
  exitEditMode() {
    this.isEditMode = false;
    this.currentEditProfile = null;
    document.getElementById('editPage').classList.add('hidden');
    document.getElementById('mainPage').classList.remove('hidden');
    this.showProfileSelection();
    console.log('❌ [PROFILE] Exited edit mode');
  }

  /**
   * Show profile selection step
   */
  showProfileSelection() {
    document.getElementById('profileSelectionStep').classList.remove('hidden');
    document.getElementById('profileConfigStep').classList.add('hidden');
  }

  /**
   * Select a profile to edit
   */
  selectProfileToEdit(profile) {
    this.currentEditProfile = profile;
    document.getElementById('currentProfileTitle').textContent = `Edit ${profile}`;
    this.showProfileConfig();
    this.loadProfileConfig();
    console.log(`🎯 [PROFILE] Selected profile to edit: ${profile}`);
  }

  /**
   * Show profile configuration step
   */
  showProfileConfig() {
    document.getElementById('profileSelectionStep').classList.add('hidden');
    document.getElementById('profileConfigStep').classList.remove('hidden');
    this.switchEditTab('whitelist');
  }

  /**
   * Switch tabs in edit mode
   */
  switchEditTab(tab) {
    this.activeEditTab = tab;
    
    // Update tab buttons
    document.getElementById('editWhitelistTab').classList.toggle('active', tab === 'whitelist');
    document.getElementById('editBlacklistTab').classList.toggle('active', tab === 'blacklist');
    
    // Update tab content
    document.getElementById('editWhitelistContent').classList.toggle('active', tab === 'whitelist');
    document.getElementById('editBlacklistContent').classList.toggle('active', tab === 'blacklist');
    
    // Update input placeholder
    const input = document.getElementById('editAddItemInput');
    if (input) {
      input.placeholder = `Add to ${tab}...`;
    }
    
    this.updateEditChips();
  }

  /**
   * Load profile configuration into edit view
   */
  loadProfileConfig() {
    if (!this.currentEditProfile) return;
    
    // Store original lists for comparison
    const config = this.profileConfigs[this.currentEditProfile];
    this.originalEditLists.whitelist = [...config.whitelist];
    this.originalEditLists.blacklist = [...config.blacklist];
    
    // Initialize chip states
    this.initializeEditChipStates();
    
    this.updateEditChips();
  }

  /**
   * Update chips in edit view
   */
  updateEditChips() {
    if (!this.currentEditProfile) return;

    const config = this.profileConfigs[this.currentEditProfile];
    const whitelistContainer = document.getElementById('editWhitelistChips');
    const blacklistContainer = document.getElementById('editBlacklistChips');

    if (whitelistContainer) {
      if (config.whitelist.length === 0) {
        whitelistContainer.innerHTML = '<div class="empty-list-message">No whitelist items</div>';
      } else {
        whitelistContainer.innerHTML = config.whitelist.map(item => this.createEditChipHTML(item, 'whitelist')).join('');
        this.addEditChipEventListeners(whitelistContainer, 'whitelist');
      }
    }

    if (blacklistContainer) {
      if (config.blacklist.length === 0) {
        blacklistContainer.innerHTML = '<div class="empty-list-message">No blacklist items</div>';
      } else {
        blacklistContainer.innerHTML = config.blacklist.map(item => this.createEditChipHTML(item, 'blacklist')).join('');
        this.addEditChipEventListeners(blacklistContainer, 'blacklist');
      }
    }
  }

  /**
   * Create HTML for edit chip
   */
  createEditChipHTML(item, listType) {
    const stateMap = this.editChipStates[listType];
    const state = stateMap.get(item) || 'original';
    const stateClass = state !== 'original' ? ` ${state}` : '';

    return `
      <div class="chip${stateClass}" data-item="${this.escapeHtml(item)}" data-state="${state}">
        <span class="chip-text" title="${this.escapeHtml(item)}">${this.escapeHtml(item)}</span>
      </div>
    `;
  }

  /**
   * Add event listeners to edit chips
   */
  addEditChipEventListeners(container, listType) {
    const chips = container.querySelectorAll('.chip');
    chips.forEach(chip => {
      const state = chip.getAttribute('data-state');
      
      // Only add click listeners to non-deleted chips
      if (state !== 'deleted') {
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = chip.getAttribute('data-item');
          this.removeItemFromList(item, listType);
        });
      }
    });
  }

  /**
   * Add item to current edit list
   */
  addItemToCurrentList() {
    const input = document.getElementById('editAddItemInput');
    if (!input || !this.currentEditProfile) return;

    const value = input.value.trim();
    if (value) {
      const config = this.profileConfigs[this.currentEditProfile];
      const list = config[this.activeEditTab];
      const stateMap = this.editChipStates[this.activeEditTab];
      
      if (!list.includes(value)) {
        list.push(value);
        
        // Set chip state based on whether it was in original list
        const originalList = this.originalEditLists[this.activeEditTab];
        if (originalList.includes(value)) {
          stateMap.set(value, 'original');
        } else {
          stateMap.set(value, 'new');
        }
        
        input.value = '';
        this.updateEditChips();
        console.log(`➕ [PROFILE] Added "${value}" to ${this.currentEditProfile} ${this.activeEditTab}`);
      }
    }
  }

  /**
   * Remove item from list
   */
  removeItemFromList(item, listType) {
    if (!this.currentEditProfile) return;

    const stateMap = this.editChipStates[listType];
    const currentState = stateMap.get(item);

    if (currentState === 'new') {
      // If it's a new item, remove it completely
      const config = this.profileConfigs[this.currentEditProfile];
      const list = config[listType];
      const index = list.indexOf(item);
      if (index > -1) {
        list.splice(index, 1);
      }
      stateMap.delete(item);
    } else {
      // If it's an original item, mark as deleted
      stateMap.set(item, 'deleted');
    }
    
    this.updateEditChips();
    console.log(`➖ [PROFILE] Removed "${item}" from ${this.currentEditProfile} ${listType}`);
  }

  /**
   * Clear current edit list
   */
  clearCurrentEditList() {
    if (!this.currentEditProfile) return;

    const config = this.profileConfigs[this.currentEditProfile];
    const stateMap = this.editChipStates[this.activeEditTab];
    
    // Mark all original items as deleted and remove new items
    config[this.activeEditTab].forEach(item => {
      const originalList = this.originalEditLists[this.activeEditTab];
      if (originalList.includes(item)) {
        stateMap.set(item, 'deleted');
      } else {
        stateMap.delete(item);
      }
    });
    
    // Remove new items from the list
    config[this.activeEditTab] = config[this.activeEditTab].filter(item => {
      const originalList = this.originalEditLists[this.activeEditTab];
      return originalList.includes(item);
    });
    
    this.updateEditChips();
    console.log(`🗑️ [PROFILE] Cleared ${this.currentEditProfile} ${this.activeEditTab}`);
  }

  /**
   * Create initial profile data with dummy content
   */
  async createInitialProfileData() {
    console.log('🎯 [PROFILE] Creating initial profile data with dummy content');
    
    const initialProfiles = [
      {
        profileName: "brainrot",
        whitelistTags: ['educational', 'tutorial', 'science'],
        blacklistTags: ['clickbait', 'drama', 'gossip', 'reaction videos', 'tiktok compilation'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: true
      },
      {
        profileName: "politics",
        whitelistTags: ['fact-check', 'policy analysis', 'voting information'],
        blacklistTags: ['partisan', 'inflammatory', 'conspiracy', 'outrage'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: false
      },
      {
        profileName: "nsfw",
        whitelistTags: ['health education', 'art'],
        blacklistTags: ['adult content', 'explicit', 'suggestive'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: false
      },
      {
        profileName: "tv",
        whitelistTags: ['documentary', 'news', 'educational shows'],
        blacklistTags: ['reality tv', 'celebrity gossip', 'tabloid', 'entertainment news'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: false
      },
      {
        profileName: "cluely",
        whitelistTags: ['mystery', 'detective', 'puzzle'],
        blacklistTags: ['spoilers', 'solution reveals'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: false
      },
      {
        profileName: "gaming",
        whitelistTags: ['strategy guides', 'reviews', 'indie games'],
        blacklistTags: ['mobile gaming', 'gambling', 'loot boxes', 'pay-to-win'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: false
      },
      {
        profileName: "custom",
        whitelistTags: ['productivity', 'learning'],
        blacklistTags: ['distracting', 'time-wasting'],
        allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
        isEnabled: false
      }
    ];

    try {
      // Send initial profiles to background
      const response = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        profiles: initialProfiles
      });

      if (response && response.success) {
        console.log('✅ [PROFILE] Initial profile data created successfully');
        
        // Update local configs
        initialProfiles.forEach(profile => {
          if (this.profileConfigs[profile.profileName]) {
            this.profileConfigs[profile.profileName] = {
              whitelist: profile.whitelistTags || [],
              blacklist: profile.blacklistTags || []
            };
          }
        });
      } else {
        console.error('❌ [PROFILE] Failed to create initial profile data:', response);
      }
    } catch (error) {
      console.error('❌ [PROFILE] Error creating initial profile data:', error);
    }
  }

  /**
   * Get profile configuration
   */
  getProfileConfig(profile) {
    return this.profileConfigs[profile] || { whitelist: [], blacklist: [] };
  }

  /**
   * Set profile configuration
   */
  setProfileConfig(profile, config) {
    if (this.profileConfigs[profile]) {
      this.profileConfigs[profile] = {
        whitelist: config.whitelist || [],
        blacklist: config.blacklist || []
      };
    }
  }

  /**
   * Escape HTML for safe display
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Initialize chip states for edit mode
   */
  initializeEditChipStates() {
    if (!this.currentEditProfile) return;
    
    this.editChipStates.whitelist.clear();
    this.editChipStates.blacklist.clear();
    
    const config = this.profileConfigs[this.currentEditProfile];
    
    // Mark all current items as original
    config.whitelist.forEach(item => {
      this.editChipStates.whitelist.set(item, 'original');
    });
    
    config.blacklist.forEach(item => {
      this.editChipStates.blacklist.set(item, 'original');
    });
  }

  /**
   * Get final lists excluding deleted items
   */
  getFinalEditLists() {
    if (!this.currentEditProfile) return { whitelist: [], blacklist: [] };
    
    const config = this.profileConfigs[this.currentEditProfile];
    
    const finalWhitelist = config.whitelist.filter(item => {
      const state = this.editChipStates.whitelist.get(item);
      return state !== 'deleted';
    });

    const finalBlacklist = config.blacklist.filter(item => {
      const state = this.editChipStates.blacklist.get(item);
      return state !== 'deleted';
    });

    return { finalWhitelist, finalBlacklist };
  }

  /**
   * Save current profile and return to main view
   */
  async saveCurrentProfile() {
    if (!this.currentEditProfile) return;

    // Apply final changes to the profile config
    const { finalWhitelist, finalBlacklist } = this.getFinalEditLists();
    const finalConfig = {
      whitelist: finalWhitelist,
      blacklist: finalBlacklist
    };

    // Update local config
    this.profileConfigs[this.currentEditProfile] = finalConfig;

    // Save to background
    const success = await this.saveProfileToBackground(this.currentEditProfile, finalConfig);
    
    if (success) {
      console.log(`💾 [PROFILE] Profile "${this.currentEditProfile}" saved successfully`);
    } else {
      console.error(`❌ [PROFILE] Failed to save profile "${this.currentEditProfile}"`);
    }
    
    this.exitEditMode();
  }

  /**
   * Load profile data from background
   */
  async loadProfilesFromBackground() {
    try {
      console.log('🔍 [PROFILE] Loading profiles from background');
      
      const response = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_PROFILE_DATA
      });

      if (response && response.success && response.data && response.data.profiles) {
        console.log('✅ [PROFILE] Profiles loaded from background:', response.data.profiles);
        
        // If no profiles exist, create initial dummy data
        if (response.data.profiles.length === 0) {
          await this.createInitialProfileData();
        } else {
          // Convert backend profiles to our format and sync active states
          response.data.profiles.forEach(profile => {
            if (this.profileConfigs[profile.profileName]) {
              this.profileConfigs[profile.profileName] = {
                whitelist: profile.whitelistTags || [],
                blacklist: profile.blacklistTags || []
              };
            }
            
            // Sync active profiles with backend isEnabled state
            if (profile.isEnabled) {
              this.activeProfiles.add(profile.profileName);
            } else {
              this.activeProfiles.delete(profile.profileName);
            }
          });
          
          // Update UI to reflect active profiles
          this.updateActiveProfilesUI();
        }
        
        console.log('🔍 [PROFILE] Profile configs updated:', this.profileConfigs);
      } else {
        console.warn('❌ [PROFILE] Failed to load profiles from background:', response);
        // Create initial dummy data as fallback
        await this.createInitialProfileData();
      }
    } catch (error) {
      console.error('❌ [PROFILE] Error loading profiles from background:', error);
      // Keep default empty configs
    }
  }

  /**
   * Save profile toggle states to background
   */
  async saveProfileToggleToBackground() {
    try {
      console.log('🔄 [PROFILE] Saving profile toggle states to background');
      
      // First get all current profiles from background
      const getResponse = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_PROFILE_DATA
      });

      if (!getResponse || !getResponse.success || !getResponse.data || !getResponse.data.profiles) {
        console.error(`❌ [PROFILE] Failed to get current profiles for toggle:`, getResponse);
        return false;
      }

      // Get all current profiles and update their isEnabled status
      const updatedProfiles = getResponse.data.profiles.map(profile => {
        return {
          ...profile,
          isEnabled: this.activeProfiles.has(profile.profileName)
        };
      });

      // Send all profiles back to background
      const response = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        profiles: updatedProfiles
      });

      if (response && response.success) {
        console.log('✅ [PROFILE] Profile toggle states saved successfully');
        return true;
      } else {
        console.error('❌ [PROFILE] Failed to save profile toggle states:', response);
        return false;
      }
    } catch (error) {
      console.error('❌ [PROFILE] Error saving profile toggle states:', error);
      return false;
    }
  }

  /**
   * Save profile data to background
   */
  async saveProfileToBackground(profileName, profileConfig) {
    try {
      console.log(`💾 [PROFILE] Saving profile "${profileName}" to background:`, profileConfig);
      
      // First get all current profiles from background
      const getResponse = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.GET_PROFILE_DATA
      });

      if (!getResponse || !getResponse.success || !getResponse.data || !getResponse.data.profiles) {
        console.error(`❌ [PROFILE] Failed to get current profiles:`, getResponse);
        return false;
      }

      // Get all current profiles
      const allProfiles = [...getResponse.data.profiles];
      
      // Find and update the specific profile being edited
      let profileFound = false;
      const updatedProfiles = allProfiles.map(profile => {
        if (profile.profileName === profileName) {
          profileFound = true;
          return {
            ...profile,
            whitelistTags: profileConfig.whitelist || [],
            blacklistTags: profileConfig.blacklist || [],
            allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"]
          };
        }
        return profile;
      });

      // If profile not found, create a new one
      if (!profileFound) {
        updatedProfiles.push({
          profileName: profileName,
          whitelistTags: profileConfig.whitelist || [],
          blacklistTags: profileConfig.blacklist || [],
          allowedWebsites: ["youtube.com", "twitter.com", "x.com", "linkedin.com", "reddit.com"],
          isEnabled: false // New profiles start disabled
        });
      }

      // Send all profiles back to background
      const response = await this.messageManager.sendMessageToBackground({
        type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
        profiles: updatedProfiles
      });

      if (response && response.success) {
        console.log(`✅ [PROFILE] Profile "${profileName}" saved successfully`);
        return true;
      } else {
        console.error(`❌ [PROFILE] Failed to save profile "${profileName}":`, response);
        return false;
      }
    } catch (error) {
      console.error(`❌ [PROFILE] Error saving profile "${profileName}":`, error);
      return false;
    }
  }

  /**
   * Update UI to reflect active profiles
   */
  updateActiveProfilesUI() {
    const profileChips = document.querySelectorAll('.profile-chip');
    profileChips.forEach(chip => {
      const profile = chip.getAttribute('data-profile');
      if (profile) {
        if (this.activeProfiles.has(profile)) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      }
    });
  }

  /**
   * Called when profiles change - override for custom behavior
   */
  onProfilesChanged() {
    // Hook for future functionality
    // Could emit events, save to storage, etc.
  }
}