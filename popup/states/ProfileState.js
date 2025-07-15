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
    this.setupEventListeners();
  }
  setupEventListeners() {
    this.eventBus.on(POPUP_EVENTS.DATA_PROFILE_REQUESTED, (data) => {
      console.log('📥 [PROFILES] ProfileState received DATA_PROFILE_REQUESTED:', data);
      this.handleProfileDataRequest(data);
    });
    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_UPDATED, async (data) => {
      console.log('📥 [PROFILES] ProfileState received USER_PROFILE_UPDATED:', data);
      
      if (data.action === 'saveProfile') {
        console.log('💾 [PROFILES] Handling profile save action:', data.profileData);
        // Save the profile data
        const result = await this.saveProfileData(data.profileData);
        
        // Emit result event with request ID for UI feedback
        this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, {
          requestId: data.requestId,
          action: 'saveProfile',
          success: result.success,
          error: result.error,
          profileName: data.profileData.profileName,
          originalProfileName: data.profileData.originalProfileName
        });
        
        if (result.success) {
          console.log('✅ [PROFILES] Profile saved successfully');
          
          // Emit success event for other UI components
          this.eventBus.emit(POPUP_EVENTS.DATA_PROFILES_UPDATED, {
            action: 'profileSaved',
            profileName: data.profileData.profileName,
            originalProfileName: data.profileData.originalProfileName
          });
        } else {
          console.error('❌ [PROFILES] Failed to save profile:', result.error);
        }
      } else if (data.action === 'createProfile') {
        console.log('➕ [PROFILES] Handling profile create action:', data.profileData);
        const result = await this.createNewProfile(data.profileData);
      
        // Emit result event with request ID for UI feedback
        this.eventBus.emit(POPUP_EVENTS.DATA_PROFILE_SAVE_RESULT, {
          requestId: data.requestId,
          action: 'createProfile',
          success: result.success,
          error: result.error,
          profileName: data.profileData.profileName
        });
        
        if (result.success) {
          console.log('✅ [PROFILES] Profile created successfully');
          
          // Emit success event for other UI components
          this.eventBus.emit(POPUP_EVENTS.DATA_PROFILES_UPDATED, {
            action: 'profileCreated',
            profileName: data.profileData.profileName
          });
        } else {
          console.error('❌ [PROFILES] Failed to create profile:', result.error);
        }
      } else {
        console.log('❓ [PROFILES] Unknown profile update action:', data.action);
      }
    });

    this.eventBus.on(POPUP_EVENTS.USER_PROFILE_DELETED, async (data) => {
      console.log('📥 [PROFILES] ProfileState received USER_PROFILE_DELETED:', data);
      
      // Delete the profile
      const result = await this.deleteProfile(data.profileName);
      
      if (result.success) {
        console.log('✅ [PROFILES] Profile deleted successfully');
        
        // Emit success event for UI feedback
        this.eventBus.emit(POPUP_EVENTS.DATA_PROFILES_UPDATED, {
          action: 'profileDeleted',
          profileName: data.profileName
        });
      } else {
        console.error('❌ [PROFILES] Failed to delete profile:', result.error);
        
        // Emit error event
        this.eventBus.emit(POPUP_EVENTS.STATE_ERROR, {
          error: 'Failed to delete profile',
          details: result.error
        });
      }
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

  /**
   * Validate profile data
   * @param {Object} profileData - The profile data to validate
   * @param {boolean} isNewProfile - Whether this is a new profile (affects duplicate name checking)
   * @returns {Object} { success: boolean, error?: string }
   */
  validateProfileData(profileData, isNewProfile = false) {
    const { originalProfileName, profileName, whitelist, blacklist, allowedWebsites, colour } = profileData;
    
    // Validate required fields
    if (!profileName || !profileName.trim()) {
      return { success: false, error: 'Profile name is required' };
    }
    
    // Validate profile name length
    if (profileName.trim().length > 50) {
      return { success: false, error: 'Profile name cannot exceed 50 characters' };
    }
    
    // Check for invalid characters in profile name
    const invalidChars = /[<>:"/\\|?*]/g;
    if (invalidChars.test(profileName.trim())) {
      return { success: false, error: 'Profile name contains invalid characters' };
    }
    
    // Check for duplicate profile names
    if (isNewProfile) {
      // For new profiles, check if name already exists
      if (this.profileConfigs[profileName.trim()]) {
        return { success: false, error: 'Profile name already exists' };
      }
    } else {
      // For existing profiles, check if the new name conflicts with other profiles
      if (originalProfileName !== profileName.trim() && this.profileConfigs[profileName.trim()]) {
        return { success: false, error: 'Profile name already exists' };
      }
    }
    
    // Validate whitelist and blacklist character limit
    const whitelistArray = Array.isArray(whitelist) ? whitelist : [];
    const blacklistArray = Array.isArray(blacklist) ? blacklist : [];
    
    // Check total character length of whitelist and blacklist combined
    const totalCharacters = [...whitelistArray, ...blacklistArray]
      .filter(tag => typeof tag === 'string')
      .reduce((sum, tag) => sum + tag.length, 0);
    
    if (totalCharacters > 10000) {
      return { success: false, error: `Combined whitelist and blacklist exceed 10,000 characters (current: ${totalCharacters})` };
    }
    
    // Validate allowed websites
    const websitesArray = Array.isArray(allowedWebsites) ? allowedWebsites : [];
    if (websitesArray.length === 0) {
      return { success: false, error: 'At least one allowed website is required' };
    }
    
    // Validate website format (basic check)
    for (const website of websitesArray) {
      if (typeof website === 'string' && website.trim()) {
        const trimmedWebsite = website.trim();
        // Basic domain validation
        if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmedWebsite) && !trimmedWebsite.includes('.')) {
          return { success: false, error: `Invalid website format: ${trimmedWebsite}` };
        }
      }
    }
    
    // Validate colour format
    if (colour && !/^#[0-9A-Fa-f]{6}$/.test(colour)) {
      return { success: false, error: 'Invalid color format. Please use hex format (#RRGGBB)' };
    }
    
    return { success: true };
  }

  /**
   * Save profile data and update the state
   * @param {Object} profileData - The profile data to save
   * @returns {Object} { success: boolean, error?: string }
   */
  async saveProfileData(profileData) {
    try {
      console.log('💾 [PROFILES] ProfileState.saveProfileData called with:', profileData);
      
      // Validate profile data using centralized validation
      const validationResult = this.validateProfileData(profileData, false);
      if (!validationResult.success) {
        return validationResult;
      }
      
      const { originalProfileName, profileName, isEnabled, whitelist, blacklist, allowedWebsites, colour } = profileData;
      
      // Create the updated profile object with correct field names for background script
      const updatedProfile = {
        profileName: profileName.trim(),  
        isEnabled: Boolean(isEnabled),
        whitelistTags: Array.isArray(whitelist) ? whitelist : [],
        blacklistTags: Array.isArray(blacklist) ? blacklist : [],
        allowedWebsites: Array.isArray(allowedWebsites) ? allowedWebsites : ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
        colour: colour || "#ff9823"
      };
      
      console.log('📝 [PROFILES] Created updated profile object:', updatedProfile);
      
      // If profile name changed, remove old profile and add new one
      if (originalProfileName !== profileName) {
        console.log(`🔄 [PROFILES] Profile name changed from "${originalProfileName}" to "${profileName}"`);
        
        // Remove old profile
        delete this.profileConfigs[originalProfileName];
        
        // Update active profiles if the original was active
        if (this.activeProfiles.has(originalProfileName)) {
          this.activeProfiles.delete(originalProfileName);
          if (updatedProfile.isEnabled) {
            this.activeProfiles.add(profileName);
          }
        }
      } else {
        // Update active profiles based on enabled state
        if (updatedProfile.isEnabled) {
          this.activeProfiles.add(profileName);
        } else {
          this.activeProfiles.delete(profileName);
        }
      }
      
      // Update the profile in the configs
      this.profileConfigs[profileName] = updatedProfile;
      
      console.log('📊 [PROFILES] Updated profileConfigs:', this.profileConfigs);
      console.log('📊 [PROFILES] Updated activeProfiles:', Array.from(this.activeProfiles));
      
      // Emit state change event to update UI
      const eventData = {
        profiles: this.profileConfigs,
        activeProfiles: Array.from(this.activeProfiles)
      };
      
      console.log('📡 [PROFILES] Emitting STATE_PROFILES_CHANGED event after save');
      this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, eventData);
      
      // Send updated profile configs to background script via MessageManager
      console.log('📤 [PROFILES] Sending updated profile configs to background script');
      
      return new Promise((resolve) => {
        const requestId = `profile-save-${Date.now()}`;
        
        // Listen for the response
        const responseHandler = (responseData) => {
          if (responseData.originalMessage?.requestId === requestId) {
            // Remove the listener after handling
            this.eventBus.off(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
            
            if (responseData.success) {
              console.log('✅ [PROFILES] Profile data successfully saved to background');
              resolve({ success: true });
            } else {
              console.error('❌ [PROFILES] Background save failed:', responseData.error);
              resolve({ 
                success: false, 
                error: 'Failed to save to background: ' + (responseData.error || 'Unknown error') 
              });
            }
          }
        };
        
        // Set up response listener
        this.eventBus.on(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
        
        // Send the message
        this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
          type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
          data: {
            profiles: Object.values(this.profileConfigs)
          },
          requestId
        });
      });
      
    } catch (error) {
      console.error('❌ [PROFILES] Error saving profile data:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create a new profile
   * @param {Object} profileData - The profile data to create
   * @returns {Object} { success: boolean, error?: string }
   */
  async createNewProfile(profileData) {
    try {
      console.log('➕ [PROFILES] ProfileState.createNewProfile called with:', profileData);
      
      // Validate profile data using centralized validation
      const validationResult = this.validateProfileData(profileData, true);
      if (!validationResult.success) {
        return validationResult;
      }
      
      const { profileName, isEnabled, whitelist, blacklist, allowedWebsites, colour } = profileData;
      
      // Create the new profile object with correct field names for background script
      const newProfile = {
        profileName: profileName.trim(),
        isEnabled: Boolean(isEnabled),
        whitelistTags: Array.isArray(whitelist) ? whitelist : [],
        blacklistTags: Array.isArray(blacklist) ? blacklist : [],
        allowedWebsites: Array.isArray(allowedWebsites) ? allowedWebsites : ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'],
        colour: colour || "#ff9823"
      };
      
      console.log('📝 [PROFILES] Created new profile object:', newProfile);
      
      // Add the new profile to the configs
      this.profileConfigs[profileName] = newProfile;
      
      // Add to active profiles if enabled
      if (newProfile.isEnabled) {
        this.activeProfiles.add(profileName);
      }
      
      console.log('📊 [PROFILES] Updated profileConfigs:', this.profileConfigs);
      console.log('📊 [PROFILES] Updated activeProfiles:', Array.from(this.activeProfiles));
      
      // Emit state change event to update UI
      const eventData = {
        profiles: this.profileConfigs,
        activeProfiles: Array.from(this.activeProfiles)
      };
      
      console.log('📡 [PROFILES] Emitting STATE_PROFILES_CHANGED event after create');
      this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, eventData);
      
      // Send updated profile configs to background script via MessageManager
      console.log('📤 [PROFILES] Sending updated profile configs to background script');
      
      return new Promise((resolve) => {
        const requestId = `profile-create-${Date.now()}`;
        
        // Listen for the response
        const responseHandler = (responseData) => {
          if (responseData.originalMessage?.requestId === requestId) {
            // Remove the listener after handling
            this.eventBus.off(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
            
            if (responseData.success) {
              console.log('✅ [PROFILES] Profile data successfully created in background');
              resolve({ success: true });
            } else {
              console.error('❌ [PROFILES] Background create failed:', responseData.error);
              resolve({ 
                success: false, 
                error: 'Failed to create in background: ' + (responseData.error || 'Unknown error') 
              });
            }
          }
        };
        
        // Set up response listener
        this.eventBus.on(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
        
        // Send the message
        this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
          type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
          data: {
            profiles: Object.values(this.profileConfigs)
          },
          requestId
        });
      });
      
    } catch (error) {
      console.error('❌ [PROFILES] Error creating profile:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteProfile(profileName) {
    try {
      console.log('🗑️ [PROFILES] ProfileState.deleteProfile called with:', profileName);
      
      if (!profileName || !profileName.trim()) {
        return { success: false, error: 'Profile name is required' };
      }
      
      // Check if profile exists
      if (!this.profileConfigs[profileName]) {
        return { success: false, error: 'Profile not found' };
      }
      
      // Prevent deletion of the last profile
      const profileCount = Object.keys(this.profileConfigs).length;
      if (profileCount <= 1) {
        return { success: false, error: 'Cannot delete the last profile' };
      }
      
      // Optional: Prevent deletion of the default profile (uncomment if needed)
      // if (profileName.toLowerCase() === 'default') {
      //   return { success: false, error: 'Cannot delete the default profile' };
      // }
      
      // Remove the profile from configs
      delete this.profileConfigs[profileName];
      
      // Remove from active profiles if it was active
      this.activeProfiles.delete(profileName);
      
      console.log('📊 [PROFILES] Updated profileConfigs after deletion:', this.profileConfigs);
      console.log('📊 [PROFILES] Updated activeProfiles after deletion:', Array.from(this.activeProfiles));
      
      // Emit state change event to update UI
      const eventData = {
        profiles: this.profileConfigs,
        activeProfiles: Array.from(this.activeProfiles)
      };
      
      console.log('📡 [PROFILES] Emitting STATE_PROFILES_CHANGED event after delete');
      this.eventBus.emit(POPUP_EVENTS.STATE_PROFILES_CHANGED, eventData);
      
      // Send updated profile configs to background script via MessageManager
      console.log('📤 [PROFILES] Sending updated profile configs to background script');
      
      return new Promise((resolve) => {
        const requestId = `profile-delete-${Date.now()}`;
        
        // Listen for the response
        const responseHandler = (responseData) => {
          if (responseData.originalMessage?.requestId === requestId) {
            // Remove the listener after handling
            this.eventBus.off(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
            
            if (responseData.success) {
              console.log('✅ [PROFILES] Profile data successfully deleted from background');
              resolve({ success: true });
            } else {
              console.error('❌ [PROFILES] Background delete failed:', responseData.error);
              resolve({ 
                success: false, 
                error: 'Failed to delete from background: ' + (responseData.error || 'Unknown error') 
              });
            }
          }
        };
        
        // Set up response listener
        this.eventBus.on(POPUP_EVENTS.BACKGROUND_MESSAGE_RESPONSE, responseHandler);
        
        // Send the message
        this.eventBus.emit(POPUP_EVENTS.BACKGROUND_MESSAGE_SEND, {
          type: MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA,
          data: {
            profiles: Object.values(this.profileConfigs)
          },
          requestId
        });
      });
      
    } catch (error) {
      console.error('❌ [PROFILES] Error deleting profile:', error);
      return { success: false, error: error.message };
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
    
    // Return both active profiles and profile configs for saving to background
    return {
      activeProfiles: Array.from(this.activeProfiles),
      profileConfigs: this.profileConfigs
    };
  }

  /**
   * Activate a profile
   */
  activateProfile(profileName) {
    this.activeProfiles.add(profileName);
    
    // Update the profile object's isEnabled property
    if (this.profileConfigs[profileName]) {
      this.profileConfigs[profileName].isEnabled = true;
    }
    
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
    
    // Update the profile object's isEnabled property
    if (this.profileConfigs[profileName]) {
      this.profileConfigs[profileName].isEnabled = false;
    }
    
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
      this.originalEditLists.whitelist = [...(profile.whitelistTags || profile.whitelist || [])];
      this.originalEditLists.blacklist = [...(profile.blacklistTags || profile.blacklist || [])];
      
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