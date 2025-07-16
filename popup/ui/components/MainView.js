import { Component } from './base/Component.js';
import { POPUP_EVENTS } from '../../../shared/constants.js';

/**
 * MainView component manages the main popup interface
 */
export class MainView extends Component {
  constructor(eventBus) {
    super(eventBus);
    this.elements = {};
  }
  
  /**
   * Initialize the component
   */
  async initialize() {
    if (this.initialized) return;
    
    console.log('[main debugging] MainView initialize() called');
    // Reference existing DOM element
    this.element = document.getElementById('mainPage');
    console.log('[main debugging] MainView element found:', this.element);
    
    // Cache DOM references
    this.cacheElements();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Setup state change listener
    this.eventBus.on('UI_STATE_CHANGED', (data) => {
      this.onStateChange(data);
    });
    
    // Initial render
    console.log('[main debugging] MainView calling initial render');
    await this.render();
    
    this.initialized = true;
    console.log('[main debugging] MainView initialization completed');
  }

  /**
   * Create the main view element
   */
  createElement() {
    // We're using the existing DOM structure, so just reference it
    return document.getElementById('mainPage');
  }
  
  /**
   * Cache DOM element references
   */
  cacheElements() {
    this.elements = {
      // Top bar
      versionNumber: this.$('#versionNumber'),
      settingsButton: this.$('#settingsButton'),
      
      // Toggle section
      enableToggle: this.$('#enableToggle'),
      toggleStatus: this.$('#toggleStatus'),
      logo: this.$('.logo'),
      
      // Profiles section
      profilesSection: this.$('#profilesSection'),
      editProfilesButton: this.$('#editProfilesButton'),
      
      // Tab controls
      whitelistTab: this.$('#whitelistTab'),
      blacklistTab: this.$('#blacklistTab'),
      whitelistContent: this.$('#whitelistContent'),
      blacklistContent: this.$('#blacklistContent'),
      
      // Add item input
      addItemInput: this.$('#addItemInput'),
      clearButton: this.$('#clearButton'),
      
      // Stats section
      blockedCount: this.$('#blockedCount'),
      totalBlocked: this.$('#totalBlocked')
    };
  }
  
  /**
   * Set up event listeners
   */
  setupEventListeners() {
    // Toggle button
    this.addDOMListener(this.elements.enableToggle, 'click', () => {
      const isEnabled = this.elements.enableToggle.classList.contains('enabled');
      this.emit(POPUP_EVENTS.USER_EXTENSION_TOGGLED, { enabled: !isEnabled });
    });
    
    // Settings button
    console.log('[settings pipeline] MainView setting up settings button listener, element:', this.elements.settingsButton);
    if (this.elements.settingsButton) {
      this.addDOMListener(this.elements.settingsButton, 'click', () => {
        console.log('[settings pipeline] Settings button clicked');
        this.emit(POPUP_EVENTS.UI_SETTINGS_OPEN);
        console.log('[settings pipeline] UI_SETTINGS_OPEN event emitted');
      });
      console.log('[settings pipeline] Settings button click listener added successfully');
    } else {
      console.log('[settings pipeline] ERROR: Settings button element not found!');
    }
    
    // Edit profiles button
    this.addDOMListener(this.elements.editProfilesButton, 'click', () => {
      this.toggleEditMode();
    });
    
    // Tab switches
    this.addDOMListener(this.elements.whitelistTab, 'click', () => {
      this.switchTab('whitelist');
    });
    
    this.addDOMListener(this.elements.blacklistTab, 'click', () => {
      this.switchTab('blacklist');
    });
    
    // Add item input
    this.addDOMListener(this.elements.addItemInput, 'keypress', (e) => {
      if (e.key === 'Enter') {
        this.handleAddItem();
      }
    });
    
    // Clear button
    this.addDOMListener(this.elements.clearButton, 'click', () => {
      this.handleClearRequest();
    });
  }
  
  /**
   * Initial render
   */
  async render() {
    console.log('[main debugging] MainView render() called');
    console.log('[main debugging] MainView element in render:', this.element);
    
    // Apply current state first to determine if we should continue
    const currentView = await this.getState('currentView');
    console.log('[profile grid] Current view state:', currentView);
    
    // Only render profile-related content if we're in main view
    if (currentView !== 'main') {
      console.log('[ui update debug] MainView.render() called but not in main view - skipping profile grid rendering');
      return;
    }
    
    console.log('[ui update debug] MainView.render() proceeding with full render (in main view)');
    
    // Set version number
    const manifest = chrome.runtime.getManifest();
    if (this.elements.versionNumber) {
      this.elements.versionNumber.textContent = `v${manifest.version}`;
    }
    
    // Set logo
    if (this.elements.logo) {
      this.elements.logo.src = chrome.runtime.getURL('topaz.svg');
    }
    
    // We're in main view, continue with profile grid rendering
    console.log('[profile grid] In main view, checking power user mode');
    if (currentView === 'main') {
      console.log('[profile grid] Main view active, showing MainView component');
      this.show();
      const isPowerUserMode = await this.getState('isPowerUserMode');
      console.log('[profile grid] Power user mode state:', isPowerUserMode);
      if (isPowerUserMode) {
        console.log('[profile variable debug] About to call getState for profileConfigs');
        const profileConfigs = await this.getState('profileConfigs');
        console.log('[profile variable debug] getState returned profileConfigs:', profileConfigs);
        console.log('[profile variable debug] profileConfigs type:', typeof profileConfigs);
        console.log('[profile variable debug] profileConfigs is object:', typeof profileConfigs === 'object');
        console.log('[profile variable debug] profileConfigs keys if object:', profileConfigs ? Object.keys(profileConfigs) : 'N/A');
        
        console.log('[profile grid] Power user mode enabled, emitting PROFILE_GRID_RENDER_REQUEST with profileConfigs object:', profileConfigs ? Object.keys(profileConfigs).length : 0, 'profiles');
        this.eventBus.emit(POPUP_EVENTS.PROFILE_GRID_RENDER_REQUEST, {
          profiles: profileConfigs
        });
      } else {
        console.log('[profile grid] Power user mode disabled, emitting PROFILE_GRID_HIDE_REQUEST');
        this.eventBus.emit(POPUP_EVENTS.PROFILE_GRID_HIDE_REQUEST);
      }
    } else {
      console.log('[profile grid] Not in main view, hiding MainView component');
      this.hide();
    }

  }
  
  /**
   * Handle state changes
   */
  onStateChange(data) {
    const { newState, oldState } = data;
    
    console.log('[ui update debug] ===== MAIN VIEW STATE CHANGE =====');
    console.log('[ui update debug] MainView.onStateChange called');
    console.log('[ui update debug] Current view:', newState?.currentView);
    console.log('[ui update debug] MainView calling render() regardless of view...');
    
    this.render();
    
    console.log('[main debugging] MainView onStateChange called', { 
      newView: newState?.currentView, 
      oldView: oldState?.currentView 
    });
    
    if (!newState || !oldState) return;
    
    console.log('[main debugging] MainView checking view change:', {
      newView: newState.currentView,
      oldView: oldState.currentView,
      shouldShow: newState.currentView === 'main' && oldState.currentView !== 'main',
      shouldHide: newState.currentView !== 'main' && oldState.currentView === 'main'
    });
    
    if (newState.currentView === 'main' && oldState.currentView !== 'main') {
      console.log('[main debugging] MainView switching to main view - calling show()');
      this.show();
    } else if (newState.currentView !== 'main' && oldState.currentView === 'main') {
      console.log('[main debugging] MainView switching away from main view - calling hide()');
      this.hide();
    } else {
      console.log('[main debugging] MainView no view change needed');
    }
    
    if (newState.isEditMode !== oldState.isEditMode) {
      this.updateEditModeUI(newState.isEditMode);
    }
    
    if (newState.activeTab !== oldState.activeTab) {
      this.updateTabUI(newState.activeTab);
    }
    if (newState.isPowerUserMode !== oldState.isPowerUserMode) {
      console.log('[main debugging] MainView power user mode changed:', newState.isPowerUserMode);
      this.updatePowerUserModeUI(newState.isPowerUserMode);
    }
  }
  
  /**
   * Update toggle state
   */
  updateToggleState(isEnabled) {
    if (!this.elements.enableToggle || !this.elements.toggleStatus) return;
    
    if (isEnabled) {
      this.elements.enableToggle.classList.remove('disabled');
      this.elements.enableToggle.classList.add('enabled');
      this.elements.toggleStatus.textContent = 'enabled';
    } else {
      this.elements.enableToggle.classList.remove('enabled');
      this.elements.enableToggle.classList.add('disabled');
      this.elements.toggleStatus.textContent = 'disabled';
    }
  }
  
  /**
   * Switch tab
   */
  switchTab(tab) {
    this.setState({ activeTab: tab });
  }
  
  /**
   * Update tab UI
   */
  updateTabUI(activeTab) {
    const isWhitelist = activeTab === 'whitelist';
    
    this.elements.whitelistTab?.classList.toggle('active', isWhitelist);
    this.elements.blacklistTab?.classList.toggle('active', !isWhitelist);
    this.elements.whitelistContent?.classList.toggle('active', isWhitelist);
    this.elements.blacklistContent?.classList.toggle('active', !isWhitelist);
  }
  
  /**
   * Toggle edit mode
   */
  async toggleEditMode() {
    const isEditMode = await this.getState('isEditMode');
    this.setState({ isEditMode: !isEditMode });
  }

  /**
   * Update edit mode UI
   */
  updateEditModeUI(isEditMode) {
    if (this.elements.editProfilesButton) {
      this.elements.editProfilesButton.classList.toggle('edit-active', isEditMode);
    }
    
    // Update profiles grid styling
    const profilesGrid = this.$('.profiles-grid');
    if (profilesGrid) {
      profilesGrid.classList.toggle('edit-mode', isEditMode);
    }
    
    // Update profile chips
    const profileChips = this.$$('.profile-chip');
    profileChips.forEach(chip => {
      chip.classList.toggle('edit-mode', isEditMode);
    });
  }
  
  /**
   * Update power user mode UI
   */
  async updatePowerUserModeUI(isPowerUserMode) {
    console.log('[main debugging] MainView updatePowerUserModeUI called with:', isPowerUserMode);
    
    if (this.elements.profilesSection) {
      this.elements.profilesSection.style.display = isPowerUserMode ? 'block' : 'none';
    }
    
    // Update ProfileGrid based on power user mode
    if (isPowerUserMode) {
      console.log('[main debugging] MainView power user mode enabled - requesting ProfileGrid render');
             this.eventBus.emit(POPUP_EVENTS.PROFILE_GRID_RENDER_REQUEST, {
         profiles: await this.getState('profileConfigs'),
       });
    } else {
      console.log('[main debugging] MainView power user mode disabled - hiding ProfileGrid');
             this.eventBus.emit(POPUP_EVENTS.PROFILE_GRID_HIDE_REQUEST);
    }
  }
  
  /**
   * Handle add item
   */
  handleAddItem() {
    const input = this.elements.addItemInput;
    if (!input) return;
    
    const value = input.value.trim();
    if (value) {
      const activeTab = this.getState('activeTab');
      this.emit(POPUP_EVENTS.USER_PROFILE_UPDATED, {
        action: 'addItem',
        item: value,
        listType: activeTab
      });
      input.value = '';
    }
  }
  
  /**
   * Handle clear request
   */
  handleClearRequest() {
    this.emit('UI_SHOW_DIALOG', {
      type: 'confirm',
      title: 'Clear All Items',
      message: 'Are you sure you want to clear all items? This action cannot be undone.',
      buttons: [
        {
          text: 'Cancel',
          onClick: () => true
        },
        {
          text: 'Clear All',
          primary: true,
          className: 'danger',
          onClick: () => {
            this.emit(POPUP_EVENTS.USER_ALL_ITEMS_RESTORED);
            return true;
          }
        }
      ]
    });
  }
  
  /**
   * Update stats
   */
  updateStats(blockedToday, totalBlocked) {
    if (this.elements.blockedCount) {
      this.elements.blockedCount.textContent = blockedToday.toString();
    }
    if (this.elements.totalBlocked) {
      this.elements.totalBlocked.textContent = totalBlocked.toString();
    }
  }
} 