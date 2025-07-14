import { MESSAGE_TYPES, POPUP_EVENTS } from '../core/constants.js';

export class ProfileState {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.activeProfiles = new Set();
    
    // Edit mode state
    this.isEditMode = false;
    this.currentEditProfile = null;
    this.activeEditTab = 'whitelist';
    
    // Profile configurations loaded from background
    this.profileConfigs = {};
    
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

    // Setup event listeners
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for profile data requests
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_REQUESTED, (data) => {
      console.log('📥 [PROFILES] ProfileState received DATA_PROFILE_REQUESTED:', data);
      this.handleProfileDataRequest(data);
    });
  }

  handleProfileDataRequest(requestData) {
    const { profileName, requestId } = requestData;
    console.log(`🔍 [PROFILES] Handling profile data request for: ${profileName}`);
    
    // Get the profile configuration
    const profileData = this.getProfileConfig(profileName);
    
    if (profileData) {
      console.log(`✅ [PROFILES] Found profile data for: ${profileName}`, profileData);
      
      // Emit the profile data response
      this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_RECEIVED, {
        profileName,
        profileData,
        requestId
      });
      
      console.log(`📡 [PROFILES] Emitted DATA_PROFILE_RECEIVED for: ${profileName}`);
    } else {
      console.error(`❌ [PROFILES] Profile not found: ${profileName}`);
      
      // Emit error response
      this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_RECEIVED, {
        profileName,
        profileData: null,
        error: `Profile '${profileName}' not found`,
        requestId
      });
    }
  }

  // Setter methods for data from background
  setProfileConfigs(profiles) {
    console.log('🔄 [PROFILES] ProfileState.setProfileConfigs called with:', profiles);
    console.log('📋 [PROFILES] Profiles type:', typeof profiles);
    console.log('📋 [PROFILES] Profiles length:', profiles?.length);
    
    this.profileConfigs = {};
    this.activeProfiles.clear();
    
    if (Array.isArray(profiles)) {
      console.log(`📝 [PROFILES] Processing ${profiles.length} profiles...`);
      profiles.forEach((profile, index) => {
        console.log(`  - Profile ${index + 1}/${profiles.length}: ${profile.profileName}, enabled: ${profile.isEnabled}`);
        console.log(`    Full profile object:`, profile);
        this.profileConfigs[profile.profileName] = profile;
        
        // Track enabled profiles
        if (profile.isEnabled) {
          this.activeProfiles.add(profile.profileName);
          console.log(`    ✅ Added ${profile.profileName} to active profiles`);
        } else {
          console.log(`    ❌ Profile ${profile.profileName} is disabled`);
        }
      });
    } else {
      console.warn('❌ [PROFILES] profiles is not an array:', typeof profiles);
      console.log('📋 [PROFILES] profiles value:', profiles);
    }
    
    console.log('📊 [PROFILES] Final profileConfigs:', this.profileConfigs);
    console.log('📊 [PROFILES] Final activeProfiles:', Array.from(this.activeProfiles));
    
    const eventData = {
      profiles: this.profileConfigs,
      activeProfiles: Array.from(this.activeProfiles)
    };
    
    console.log('📡 [PROFILES] Emitting STATE_PROFILES_CHANGED event with:', eventData);
    this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, eventData);
    console.log('✅ [PROFILES] STATE_PROFILES_CHANGED event emitted');
  }

  setActiveProfiles(activeProfileNames) {
    this.activeProfiles.clear();
    if (Array.isArray(activeProfileNames)) {
      activeProfileNames.forEach(name => {
        this.activeProfiles.add(name);
      });
    }
  }

  /**
   * Handle profile toggle
   */
  async handleProfileToggle(profileName) {
    if (this.activeProfiles.has(profileName)) {
      this.deactivateProfile(profileName);
    } else {
      this.activateProfile(profileName);
    }
    
    // Return the new active profiles array for saving to background
    return Array.from(this.activeProfiles);
  }

  /**
   * Activate a profile
   */
  activateProfile(profileName) {
    this.activeProfiles.add(profileName);
    console.log(`✅ [PROFILE] Activated profile: ${profileName}`);
    this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, {
      profiles: this.profileConfigs,
      activeProfiles: Array.from(this.activeProfiles)
    });
  }

  /**
   * Deactivate a profile
   */
  deactivateProfile(profileName) {
    this.activeProfiles.delete(profileName);
    console.log(`❌ [PROFILE] Deactivated profile: ${profileName}`);
    this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, {
      profiles: this.profileConfigs,
      activeProfiles: Array.from(this.activeProfiles)
    });
  }

  /**
   * Select a profile for editing
   */
  selectProfileToEdit(profileName) {
    this.currentEditProfile = profileName;
    this.isEditMode = true;
    
    // Initialize edit state
    const profile = this.profileConfigs[profileName];
    if (profile) {
      this.originalEditLists.whitelist = [...(profile.whitelist || [])];
      this.originalEditLists.blacklist = [...(profile.blacklist || [])];
      
      // Initialize chip states
      this.editChipStates.whitelist.clear();
      this.editChipStates.blacklist.clear();
    }
  }

  /**
   * Get active profiles as array
   */
  getActiveProfiles() {
    return Array.from(this.activeProfiles);
  }

  /**
   * Check if a profile is active
   */
  isProfileActive(profileName) {
    return this.activeProfiles.has(profileName);
  }

  /**
   * Get profile configuration
   */
  getProfileConfig(profileName) {
    return this.profileConfigs[profileName];
  }

  /**
   * Get all profile configurations
   */
  getAllProfileConfigs() {
    return this.profileConfigs;
  }

  /**
   * Clear all profiles
   */
  clearAllProfiles() {
    this.profileConfigs = {};
    this.activeProfiles.clear();
  }
} 