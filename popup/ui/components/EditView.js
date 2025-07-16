import { Component } from './base/Component.js';
import { POPUP_EVENTS } from '../../../shared/constants.js';
import { StateValidators } from '../../utils/StateHelpers.js';

/**
 * EditView component manages the profile edit interface
 */
export class EditView extends Component {
  constructor(eventBus) {
    super(eventBus);
    this.elements = {};
  }
  
  /**
   * Initialize the component
   */
  async initialize() {
    if (this.initialized) return;
    
    this.element = document.getElementById('editPage');
    
    this.cacheElements();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Setup state change listener
    this.eventBus.on(POPUP_EVENTS.UI_STATE_CHANGED, (data) => {
      this.onStateChange(data);
    });
    
    // Initial render
    await this.render();
    
    this.initialized = true;
  }

  createElement() {
    return document.getElementById('editPage');
  }
  
  cacheElements() {
    this.elements = {
      // Header
      backButton: this.$('#editBackButton'),
      saveButton: this.$('#editSaveButton'),
      deleteButton: this.$('#editDeleteButton'),
      titleInput: this.$('#editPageTitle'),
      colorPicker: this.$('#editProfileColorInput'),
      
      // Website pills
      websitePills: this.$$('.website-pill'),
      
      // Tabs
      whitelistTab: this.$('#editWhitelistTab'),
      blacklistTab: this.$('#editBlacklistTab'),
      whitelistContent: this.$('#editWhitelistContent'),
      blacklistContent: this.$('#editBlacklistContent'),
      whitelistChips: this.$('#editWhitelistChips'),
      blacklistChips: this.$('#editBlacklistChips'),
      
      // Input
      addItemInput: this.$('#editAddItemInput'),
      resetButton: this.$('#editResetButton')
    };
  }
  
  setupEventListeners() {
    // Navigation
    this.addDOMListener(this.elements.backButton, 'click', () => {
      this.emit('UI_NAVIGATE_TO', { view: 'main' });
    });
    
    this.addDOMListener(this.elements.saveButton, 'click', () => this.handleSave());
    this.addDOMListener(this.elements.deleteButton, 'click', () => this.handleDelete());
    this.addDOMListener(this.elements.titleInput, 'input', async (e) => {
      const tempChanges = await this.getState('tempProfileChanges');
      await this.setState({
        tempProfileChanges: {
          ...tempChanges,
          profileName: e.target.value
        }
      });
    });
    
    this.addDOMListener(this.elements.colorPicker, 'change', async (e) => {
      this.updateColorTheme(e.target.value);
      const tempChanges = await this.getState('tempProfileChanges');
      await this.setState({
        tempProfileChanges: {
          ...tempChanges,
          colour: e.target.value
        }
      });
    });
    
    // Website pills
    if (this.elements.websitePills && this.elements.websitePills.length > 0) {
      this.elements.websitePills.forEach(pill => {
        this.addDOMListener(pill, 'click', async () => {
          const website = pill.dataset.website;
          await this.toggleWebsite(website);
        });
      });
    }
    
    // Tab switches
    this.addDOMListener(this.elements.whitelistTab, 'click', async () => {
      await this.setState({ activeTab: 'whitelist' });
    });
    
    this.addDOMListener(this.elements.blacklistTab, 'click', async () => {
      await this.setState({ activeTab: 'blacklist' });
    });
    
    // Add item
    this.addDOMListener(this.elements.addItemInput, 'keypress', (e) => {
      if (e.key === 'Enter') {
        this.handleAddItem();
      }
    });
    
    // Reset
    this.addDOMListener(this.elements.resetButton, 'click', () => {
      this.handleReset();
    });
    
    // Color picker visibility
    this.setupColorPickerVisibility();
  }
  
  async render() {
    const currentView = await this.getState('currentView');
    if (currentView === 'edit') {
      this.show();
      this.updateFromState();
    } else {
      this.hide();
    }
  }
  
  /**
   * Override show() to set proper display for edit page
   */
  show() {
    console.log('[edit trace] EditView.show() called');
    if (this.element) {
      console.log('[edit trace] EditView setting display to flex and removing hidden class');
      this.element.style.display = 'flex';
      this.element.classList.remove('hidden');
      console.log('[edit trace] EditView shown, final display:', this.element.style.display, 'final classes:', this.element.classList.toString());
    } else {
      console.log('[edit trace] EditView.show() called but no element found');
    }
  }
  
  /**
   * Override hide() to properly hide edit page
   */
  hide() {
    console.log('[edit trace] EditView.hide() called');
    if (this.element) {
      this.element.style.display = 'none';
      this.element.classList.add('hidden');
      console.log('[edit trace] EditView hidden, final display:', this.element.style.display, 'final classes:', this.element.classList.toString());
    } else {
      console.log('[edit trace] EditView.hide() called but no element found');
    }
  }
  
  async onStateChange(data) {
    const { newState, oldState } = data;
    
    console.log('[ui update debug] ===== EDIT VIEW STATE CHANGE =====');
    console.log('[ui update debug] EditView.onStateChange called #' + (this.stateChangeCount || 0));
    this.stateChangeCount = (this.stateChangeCount || 0) + 1;
    console.log('[ui update debug] State change data:', {
      timestamp: data.timestamp,
      newView: newState?.currentView,
      oldView: oldState?.currentView,
      newEditMode: newState?.isEditMode,
      oldEditMode: oldState?.isEditMode,
      newTempChanges: newState?.tempProfileChanges,
      oldTempChanges: oldState?.tempProfileChanges,
      tempChangesEqual: newState?.tempProfileChanges === oldState?.tempProfileChanges
    });
    
    console.log('[edit view debug] EditView onStateChange called', {
      newView: newState?.currentView,
      oldView: oldState?.currentView,
      newEditMode: newState?.isEditMode,
      oldEditMode: oldState?.isEditMode
    });
    console.log('[edit trace] EditView.onStateChange called with data:', data);
    console.log('[edit trace] EditView checking state transition...');
    
    // Ensure we have valid state objects
    if (!newState || !oldState) {
      console.log('[edit trace] EditView: newState or oldState is null/undefined, returning early');
      return;
    }
    
    if (newState.currentView === 'edit' && oldState.currentView !== 'edit') {
      console.log('[ui update debug] TRANSITION TO EDIT VIEW DETECTED');
      console.log('[edit view debug] EditView showing - transitioning to edit view');
      console.log('[edit trace] EditView detected transition TO edit view, calling show() and updateFromState()');
      this.show();
      console.log('[edit trace] EditView.show() called, about to call updateFromState()');
      await this.updateFromState();
      console.log('[edit trace] EditView.updateFromState() completed');
    } else if (newState.currentView !== 'edit' && oldState.currentView === 'edit') {
      console.log('[ui update debug] TRANSITION AWAY FROM EDIT VIEW DETECTED');
      console.log('[edit view debug] EditView hiding - transitioning away from edit view');
      console.log('[edit trace] EditView detected transition AWAY from edit view, calling hide()');
      this.hide();
    } else {
      console.log('[ui update debug] NO VIEW TRANSITION - checking for other updates');
      console.log('[edit trace] EditView: No view transition detected');
      console.log('[edit trace] EditView: newState.currentView =', newState.currentView, 'oldState.currentView =', oldState.currentView);
    }
    
    // Update UI when in edit mode
    if (newState.currentView === 'edit') {
      console.log('[ui update debug] Currently in edit view, checking for updates...');
      console.log('[edit trace] EditView: Currently in edit view, checking for other updates');
      
      if (newState.activeTab !== oldState.activeTab) {
        console.log('[ui update debug] Active tab changed - updating tab UI');
        console.log('[edit trace] EditView: activeTab changed, updating tab UI');
        this.updateTabUI(newState.activeTab);
      }
      
      if (newState.tempProfileChanges !== oldState.tempProfileChanges) {
        console.log('[ui update debug] TempProfileChanges changed - updating chips and website pills');
        console.log('[ui update debug] Old tempProfileChanges:', oldState.tempProfileChanges);
        console.log('[ui update debug] New tempProfileChanges:', newState.tempProfileChanges);
        console.log('[edit trace] EditView: tempProfileChanges changed, updating chips and website pills');
        await this.updateChips();
        await this.updateWebsitePills();
        console.log('[edit trace] EditView: chips and website pills updated');
      } else {
        console.log('[ui update debug] TempProfileChanges unchanged - no chip updates needed');
      }
    } else {
      console.log('[ui update debug] Not in edit view - skipping edit-specific updates');
    }
    
    console.log('[ui update debug] ===== EDIT VIEW STATE CHANGE COMPLETE =====');
    console.log('[edit trace] EditView.onStateChange completed');
  }
  
  async updateFromState() {
    console.log('[edit debug] updateFromState() called');
    
    const tempChanges = await this.getState('tempProfileChanges');
    const editingProfile = await this.getState('editingProfile');
    const activeTab = await this.getState('activeTab');
    
    console.log('[edit debug] tempChanges:', tempChanges);
    console.log('[edit debug] editingProfile:', editingProfile);
    console.log('[edit debug] activeTab:', activeTab);
    
    const isNewProfile = !editingProfile;
    console.log('[edit debug] isNewProfile:', isNewProfile);
    
    // Update inputs
    const profileName = tempChanges?.profileName || '';
    const colour = tempChanges?.colour || '#ff9823';
    
    console.log('[edit debug] Setting titleInput.value to:', profileName);
    console.log('[edit debug] Setting colorPicker.value to:', colour);
    
    if (this.elements.titleInput) {
      this.elements.titleInput.value = profileName;
      this.elements.titleInput.placeholder = isNewProfile ? 'New Profile Name' : 'Profile Name';
      console.log('[edit debug] titleInput updated - value:', this.elements.titleInput.value, 'placeholder:', this.elements.titleInput.placeholder);
    } else {
      console.log('[edit debug] titleInput element not found!');
    }
    
    if (this.elements.colorPicker) {
      this.elements.colorPicker.value = colour;
      console.log('[edit debug] colorPicker updated - value:', this.elements.colorPicker.value);
    } else {
      console.log('[edit debug] colorPicker element not found!');
    }
    
    // Update UI elements
    console.log('[edit debug] Updating color theme...');
    this.updateColorTheme(colour);
    
    console.log('[edit debug] Updating website pills...');
    await this.updateWebsitePills();
    
    console.log('[edit debug] Updating chips...');
    await this.updateChips();
    
    console.log('[edit debug] Updating tab UI...');
    this.updateTabUI(activeTab);
    
    // Show/hide delete button
    if (this.elements.deleteButton) {
      this.elements.deleteButton.style.display = isNewProfile ? 'none' : 'flex';
      console.log('[edit debug] Delete button display set to:', this.elements.deleteButton.style.display);
    } else {
      console.log('[edit debug] deleteButton element not found!');
    }
    
    console.log('[edit debug] updateFromState() completed');
  }
  
  updateColorTheme(color) {
    if (!color) {
      color = '#ff9823';
    }
    if (typeof color !== 'string') {
      color = String(color);
    }
    if (!color.startsWith('#')) {
      color = '#' + color;
    }
    if (this.elements.titleInput) {
      this.elements.titleInput.style.color = color;
      document.documentElement.style.setProperty('--edit-title-color', color);
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      document.documentElement.style.setProperty('--edit-title-color-transparent', `rgba(${r}, ${g}, ${b}, 0.1)`);
    }
  }
  
  async updateWebsitePills() {
    console.log('[edit debug] updateWebsitePills() called');
    
    let allowedWebsites = await this.getState('tempProfileChanges.allowedWebsites') || [];
    console.log('[edit debug] allowedWebsites from state:', allowedWebsites);
    
    // If allowedWebsites is a Promise, await it
    if (allowedWebsites && typeof allowedWebsites.then === 'function') {
      try {
        allowedWebsites = await allowedWebsites;
        console.log('[edit debug] allowedWebsites after Promise resolution:', allowedWebsites);
      } catch (error) {
        console.error('Error resolving allowedWebsites Promise in updateWebsitePills:', error);
        allowedWebsites = [];
      }
    }
    console.log('[edit debug] Final allowedWebsites:', allowedWebsites);
    console.log('[edit debug] websitePills elements:', this.elements.websitePills);
    console.log('[edit debug] websitePills length:', this.elements.websitePills?.length);
    
    if (this.elements.websitePills && this.elements.websitePills.length > 0) {
      this.elements.websitePills.forEach(pill => {
        const website = pill.dataset.website;
        const isActive = pill.dataset.site === 'x' 
          ? (allowedWebsites.includes('x.com') || allowedWebsites.includes('twitter.com'))
          : allowedWebsites.includes(website);
        
        console.log('[edit debug] Pill:', website, 'isActive:', isActive, 'pill.dataset:', pill.dataset);
        pill.classList.toggle('active', isActive);
      });
    } else {
      console.log('[edit debug] No websitePills found or empty array');
    }
  }
  
  async updateChips() {
    const tempChanges = await this.getState('tempProfileChanges');
    console.log('[edit debug] updateChips() - tempChanges:', tempChanges);
    console.log('[edit debug] updateChips() - whitelist:', tempChanges?.whitelist);
    console.log('[edit debug] updateChips() - blacklist:', tempChanges?.blacklist);
    console.log('[edit debug] updateChips() - whitelistChips element:', this.elements.whitelistChips);
    console.log('[edit debug] updateChips() - blacklistChips element:', this.elements.blacklistChips);
    this.renderChips(this.elements.whitelistChips, tempChanges?.whitelist || []);
    this.renderChips(this.elements.blacklistChips, tempChanges?.blacklist || []);
  }
  
  renderChips(container, items) {
    if (!container) return;
    
    container.innerHTML = '';
    items.forEach((item, index) => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.dataset.index = index;
      chip.title = item;
      chip.innerHTML = `<span class="chip-text">${item}</span>`;
      
      this.addDOMListener(chip, 'click', async () => {
        await this.removeItem(container === this.elements.whitelistChips ? 'whitelist' : 'blacklist', index);
      });
      
      container.appendChild(chip);
    });
  }
  
  updateTabUI(activeTab) {
    const isWhitelist = activeTab === 'whitelist';
    
    this.elements.whitelistTab?.classList.toggle('active', isWhitelist);
    this.elements.blacklistTab?.classList.toggle('active', !isWhitelist);
    this.elements.whitelistContent?.classList.toggle('active', isWhitelist);
    this.elements.blacklistContent?.classList.toggle('active', !isWhitelist);
  }
  
  async toggleWebsite(website) {
    const tempChanges = await this.getState('tempProfileChanges');
    let allowedWebsites = [...(tempChanges.allowedWebsites || [])];
    
    if (website === 'x.com') {
      // Handle X/Twitter special case
      const hasX = allowedWebsites.includes('x.com');
      const hasTwitter = allowedWebsites.includes('twitter.com');
      
      if (hasX || hasTwitter) {
        allowedWebsites = allowedWebsites.filter(w => w !== 'x.com' && w !== 'twitter.com');
      } else {
        allowedWebsites.push('x.com', 'twitter.com');
      }
    } else {
      const index = allowedWebsites.indexOf(website);
      if (index > -1) {
        allowedWebsites.splice(index, 1);
      } else {
        allowedWebsites.push(website);
      }
    }
    
    await this.setState({
      tempProfileChanges: {
        ...tempChanges,
        allowedWebsites
      }
    });
  }
  
  async handleAddItem() {
    const input = this.elements.addItemInput;
    if (!input) return;
    
    const value = input.value.trim();
    if (value) {
      const activeTab = await this.getState('activeTab');
      const tempChanges = await this.getState('tempProfileChanges');
      const list = [...(tempChanges[activeTab] || [])];
      
      if (!list.includes(value)) {
        list.push(value);
        await this.setState({
          tempProfileChanges: {
            ...tempChanges,
            [activeTab]: list
          }
        });
      }
      
      input.value = '';
    }
  }
  
  async removeItem(listType, index) {
    const tempChanges = await this.getState('tempProfileChanges');
    const list = [...(tempChanges[listType] || [])];
    list.splice(index, 1);
    
    await this.setState({
      tempProfileChanges: {
        ...tempChanges,
        [listType]: list
      }
    });
  }
  
  async handleReset() {
    const activeTab = await this.getState('activeTab');
    const tempChanges = await this.getState('tempProfileChanges');
    const originalData = tempChanges.originalData;
    
    if (originalData) {
      await this.setState({
        tempProfileChanges: {
          ...tempChanges,
          [activeTab]: [...(originalData[activeTab] || [])]
        }
      });
    }
  }
  
  async handleSave() {
    console.log('[save debug] ===== SAVE PROCESS STARTED =====');
    console.log('[save debug] handleSave() called');
    
    const tempChanges = await this.getState('tempProfileChanges');
    const editingProfile = await this.getState('editingProfile');
    
    console.log('[save debug] tempChanges retrieved:', tempChanges);
    console.log('[save debug] editingProfile retrieved:', editingProfile);
    
    const validation = StateValidators.validateProfile(tempChanges);
    console.log('[save debug] Validation result:', validation);
    
    if (!validation.valid) {
      console.log('[save debug] Validation failed, showing error dialog');
      this.emit('UI_SHOW_DIALOG', {
        type: 'error',
        title: 'Validation Error',
        message: validation.errors.join('\n')
      });
      return;
    }
    
    console.log('[save debug] Validation passed, proceeding with save');
    
    const isNewProfile = !editingProfile;
    const requestId = `save_${Date.now()}`;
    
    console.log('[save debug] isNewProfile:', isNewProfile);
    console.log('[save debug] requestId:', requestId);
    
    const loadingStates = await this.getState('loadingStates');
    console.log('[save debug] Setting loading state to true');
    await this.setState({ loadingStates: { ...loadingStates, save: true } });
    
    const profileData = {
      ...tempChanges,
      originalProfileName: editingProfile
    };
    
    console.log('[save debug] Profile data to be saved:', profileData);
    
    const eventData = {
      action: isNewProfile ? 'createProfile' : 'saveProfile',
      profileData: profileData,
      requestId
    };
    
    console.log('[save debug] Emitting USER_PROFILE_UPDATED event with data:', eventData);
    console.log('[save debug] Event name:', POPUP_EVENTS.USER_PROFILE_UPDATED);
    this.emit(POPUP_EVENTS.USER_PROFILE_UPDATED, eventData);
    console.log('[save debug] USER_PROFILE_UPDATED event emitted successfully');
    console.log('[save debug] ===== SAVE PROCESS EMISSION COMPLETE =====');
  }
  
  async handleDelete() {
    const profileName = await this.getState('editingProfile');
    if (!profileName) return;
    
    this.emit('UI_SHOW_DIALOG', {
      type: 'confirm',
      title: 'Delete Profile',
      message: `Are you sure you want to delete the profile "${profileName}"? This action cannot be undone.`,
      buttons: [
        { text: 'Cancel' },
        {
          text: 'Delete',
          primary: true,
          className: 'danger',
          onClick: () => {
            this.emit(POPUP_EVENTS.USER_PROFILE_DELETED, { profileName });
            this.emit('UI_NAVIGATE_TO', { view: 'main' });
            return true;
          }
        }
      ]
    });
  }
  
  setupColorPickerVisibility() {
    let hideTimeout;
    
    const showPicker = () => {
      clearTimeout(hideTimeout);
      this.elements.colorPicker.style.display = 'block';
    };
    
    const hidePicker = () => {
      hideTimeout = setTimeout(() => {
        this.elements.colorPicker.style.display = 'none';
      }, 150);
    };
    
    this.addDOMListener(this.elements.titleInput, 'focus', showPicker);
    this.addDOMListener(this.elements.titleInput, 'blur', hidePicker);
    this.addDOMListener(this.elements.colorPicker, 'focus', () => clearTimeout(hideTimeout));
  }
} 