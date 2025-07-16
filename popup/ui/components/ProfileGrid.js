import { Component } from './base/Component.js';
import { POPUP_EVENTS } from '../../../shared/constants.js';
import { ColorUtils } from '../../utils/ColorUtils.js';

/**
 * ProfileGrid component manages the display of profile chips
 */
export class ProfileGrid extends Component {
  constructor(eventBus) {
    super(eventBus);
    this.profilesData = null;
    this.setupEventListeners()
  }
  
  createElement() {
    return document.querySelector('.profiles-grid');
  }
  
  setupEventListeners() {
    // Listen for render requests from MainView
    this.eventBus.on(POPUP_EVENTS.PROFILE_GRID_RENDER_REQUEST, (data) => {
      console.log('[main debugging] ProfileGrid received render request with data:', data);
      console.log('[profile grid debug] ProfileGrid about to updateProfiles and render');
      this.updateProfiles(data);
      this.render();
      this.show();
    });
    // Listen for hide requests from MainView
    this.eventBus.on(POPUP_EVENTS.PROFILE_GRID_HIDE_REQUEST, () => {
      console.log('[main debugging] ProfileGrid received hide request');
      this.hide();
    });
    
    // Listen for profile data updates
    this.eventBus.on(POPUP_EVENTS.STATE_PROFILES_CHANGED, (data) => {
      console.log('[ui update debug] ProfileGrid received STATE_PROFILES_CHANGED:', data);
      console.log('[ui update debug] ProfileGrid updating and rendering...');
      this.updateProfiles(data);
      this.render();
      console.log('[ui update debug] ProfileGrid render completed');
    });
  }
  
  async render() {
    if (!this.element) return;
    
    // Clear existing content
    this.element.innerHTML = '';
        
    // Render profiles if we have data
    if (this.profilesData) {
      this.renderProfiles();
    }
  }
  
  onStateChange(data) {
    const { newState, oldState } = data;
    
    // Ensure we have valid state objects
    if (!newState || !oldState) return;

    // Re-render when power user mode changes
    if (newState.isPowerUserMode !== oldState.isPowerUserMode) {
      this.render();
    }
    if (newState.profileConfigs !== oldState.profileConfigs) {
      console.log('[profile grid debug] Profile configs changed, re-rendering ProfileGrid');
      if (this.profilesData && this.profilesData.profiles) {
        this.profilesData.profiles = newState.profileConfigs;
        this.render();
      }
    }
  }
  
  updateProfiles(profileData) {
    this.profilesData = profileData;
  }
  
  async renderProfiles() {
    console.log('🔍 [PROFILE_GRID] renderProfiles called with profilesData:', this.profilesData, 'element:', this.element);
    if (!this.profilesData || !this.element) return;
    const profiles = this.normalizeProfilesData(this.profilesData);
    const isEditMode = await this.state.getEditMode();
    if (!profiles || !Array.isArray(profiles) || profiles.length === 0) {
      this.showEmptyState();
      return;
    }
    profiles.forEach(profile => {
      const chip = this.createProfileChip(profile, profile.isEnabled || false, isEditMode);
      this.element.appendChild(chip);
    });
    
    // Add custom "add" pill in edit mode
    if (isEditMode) {
      const addPill = this.createAddPill();
      this.element.appendChild(addPill);
    }
  }
  
  normalizeProfilesData(profileData) {
    console.log('🔍 [PROFILE_GRID] normalizeProfilesData input:', profileData);
    if (!profileData?.profiles) {
      console.log('🔍 [PROFILE_GRID] no profiles data, returning empty array');
      return [];
    }
    
    if (Array.isArray(profileData.profiles)) {
      console.log('🔍 [PROFILE_GRID] profiles is array:', profileData.profiles);
      return profileData.profiles;
    } else if (typeof profileData.profiles === 'object') {
      console.log('🔍 [PROFILE_GRID] profiles is object, converting to array:', profileData.profiles);
      const values = Object.values(profileData.profiles);
      console.log('🔍 [PROFILE_GRID] Object.values result:', values);
      return values;
    }
    
    console.log('🔍 [PROFILE_GRID] unknown profiles format, returning empty array');
    return [];
  }
  
  showEmptyState() {
    const noProfilesTemplate = document.getElementById('noProfilesTemplate');
    if (noProfilesTemplate) {
      const noProfilesElement = noProfilesTemplate.content.cloneNode(true);
      this.element.appendChild(noProfilesElement);
    } else {
      const message = document.createElement('div');
      message.className = 'no-profiles-message';
      message.textContent = 'No profiles available';
      this.element.appendChild(message);
    }
  }
  
  createProfileChip(profile, isActive, isEditMode) {
    const chip = document.createElement('button');
    chip.className = 'profile-chip';
    chip.dataset.profileName = profile.profileName;
    
    if (isActive) {
      chip.classList.add('active');
    }
    
    if (isEditMode) {
      chip.classList.add('edit-mode');
    }
    
    // Apply color styling
    const profileColor = profile.colour || '#ff9823';
    ColorUtils.applyProfileChipColor(chip, profileColor, isActive);
    
    // Add profile name
    const nameSpan = document.createElement('span');
    nameSpan.className = 'profile-name';
    nameSpan.textContent = profile.profileName;
    chip.appendChild(nameSpan);
    
    // Add click handler
    this.addDOMListener(chip, 'click', (e) => {
      this.handleProfileClick(profile, isActive);
    });
    
    return chip;
  }
  
  createAddPill() {
    const pill = document.createElement('button');
    pill.className = 'profile-chip custom-pill';
    pill.innerHTML = '<span class="profile-name">add</span>';
    pill.title = 'Create new custom profile';
    
    this.addDOMListener(pill, 'click', () => {
      this.emit('UI_NAVIGATE_TO', { 
        view: 'edit',
        params: { profileName: null }
      });
    });
    
    return pill;
  }
  
  async handleProfileClick(profile, isActive) {
    const isEditMode = await this.state.getEditMode();
    
    if (isEditMode) {
      console.log('[edit trace] ProfileGrid emitting UI_NAVIGATE_TO event with data:', {
        view: 'edit',
        params: {
          profileName: profile.profileName,
          profileData: profile
        }
      });
      this.emit(POPUP_EVENTS.UI_NAVIGATE_TO, {
        view: 'edit',
        params: {
          profileName: profile.profileName,
          profileData: profile
        }
      });
      console.log('[edit trace] ProfileGrid UI_NAVIGATE_TO event emitted successfully');
    } else {
      this.emit(POPUP_EVENTS.USER_PROFILE_TOGGLED, {
        profileName: profile.profileName,
        enabled: !isActive
      });
    }
  }
} 