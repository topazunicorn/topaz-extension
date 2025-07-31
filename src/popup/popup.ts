import { BackgroundAPI, backgroundAPI } from "./background-api";
import { UI } from "./ui";
import { stateManager } from "./state";
import { SiteSettings } from "../shared/types/core";
import { MESSAGE_TYPES } from "../shared/constants";

class PopupController {
  private api: BackgroundAPI;
  private ui: UI;

  constructor() {
    this.api = backgroundAPI;
    this.ui = new UI();
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      // Set version number
      this.setVersionNumber();
      
      // Setup event handlers
      this.setupUIEventHandlers();
      
      // Setup message listeners
      this.setupMessageListeners();
      
      // Load initial data
      await this.loadCurrentTab();
      
      // Load stats first to show them immediately
      await this.loadBlockStats();
      
      await this.loadInitialData();
      
      // Notify background that popup is opened
      await this.api.notifyPopupOpened();
      
      // Initial render
      this.ui.render();
    } catch (error) {
      console.error('Failed to initialize popup:', error);
      this.ui.showError('Failed to initialize extension');
    }
  }

  private setVersionNumber(): void {
    try {
      const manifestData = chrome.runtime.getManifest();
      const versionElement = document.getElementById('versionNumber');
      if (versionElement && manifestData.version) {
        versionElement.textContent = `v${manifestData.version}`;
      }
    } catch (error) {
      console.error('Failed to set version number:', error);
    }
  }

  private async loadCurrentTab(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url) {
        const hostname = new URL(tab.url).hostname.replace('www.', '');
        stateManager.updateHostname(hostname);
      }
    } catch (error) {
      console.error('Failed to get current tab:', error);
    }
  }

  private setupUIEventHandlers(): void {
    // Extension toggle
    this.ui.onToggleExtension = this.handleToggleExtension.bind(this);
    
    // Submit changes
    this.ui.onSubmitChanges = this.handleSubmitChanges.bind(this);
    
    // Add/remove items
    this.ui.onAddItem = this.handleAddItem.bind(this);
    this.ui.onRemoveItem = this.handleRemoveItem.bind(this);
    
    // Reset lists
    this.ui.onResetLists = this.handleResetLists.bind(this);
    
    // Customization toggle
    this.ui.onCustomizationToggle = this.handleCustomizationToggle.bind(this);
    
    // Settings
    this.ui.onSettingsOpen = this.handleSettingsOpen.bind(this);
    this.ui.onSettingsBack = this.handleSettingsBack.bind(this);
    this.ui.onBlockCounterToggle = this.handleBlockCounterToggle.bind(this);
    this.ui.onFeedbackSend = this.handleFeedbackSend.bind(this);
  }

  private async loadInitialData(): Promise<void> {
    stateManager.setLoading(true);
    
    try {
      // Load user settings
      const settings = await this.api.loadUserSettings();
      stateManager.updateState({
        isExtensionEnabled: settings.extensionEnabled,
        showBlockCounter: settings.showBlockCounter
        // Don't set isCustomizationEnabled here - wait until we know if the site is supported
      });
      
      // Load site settings
      await this.loadSiteSettings();
      
      // Load block stats
      await this.loadBlockStats();
    } catch (error) {
      console.error('Failed to load initial data:', error);
      this.ui.showError('Failed to load settings');
    } finally {
      stateManager.setLoading(false);
    }
  }

  private async loadSiteSettings(): Promise<void> {
    const hostname = stateManager.getState().hostname;
    if (!hostname) return;

    try {
      const siteSettings = await this.api.getSiteSettings(hostname);
      stateManager.updateSiteSettings(siteSettings);
      
      // If no profile exists (empty default lists), ensure customization is disabled in UI
      // but don't change the user's saved preference
      if (!stateManager.hasActiveProfile()) {
        // Just update the UI state, don't save this as a preference
        stateManager.updateState({ isCustomizationEnabled: false });
      } else {
        // Site has a profile, apply the user's saved preference
        const settings = await this.api.loadUserSettings();
        stateManager.updateState({ isCustomizationEnabled: settings.customizationToggle });
      }
    } catch (error) {
      console.error('Failed to load site settings:', error);
    }
  }

  private async loadBlockStats(): Promise<void> {
    try {
      const stats = await this.api.getBlockStats();
      stateManager.updateStats(stats.blockedToday, stats.totalBlocked);
    } catch (error) {
      console.error('Failed to load block stats:', error);
    }
  }

  private async handleToggleExtension(): Promise<void> {
    const state = stateManager.getState();
    const newEnabled = !state.isExtensionEnabled;
    
    try {
      const response = await this.api.toggleExtension(newEnabled);
      if (response.success) {
        stateManager.updateState({ isExtensionEnabled: newEnabled });
        // this.ui.showNotification(
        //   `Extension ${newEnabled ? 'enabled' : 'disabled'}`,
        //   'success'
        // );
      } else {
        throw new Error(response.error || 'Failed to toggle extension');
      }
    } catch (error) {
      this.ui.showError('Failed to toggle extension');
    }
  }

  private async handleSubmitChanges(whitelist: string[], blacklist: string[]): Promise<void> {
    const hostname = stateManager.getState().hostname;
    if (!hostname) return;

    try {
      const response = await this.api.updateCustomLists(hostname, whitelist, blacklist);
      if (response.success) {
        await this.loadSiteSettings();
        // this.ui.showNotification('Changes saved successfully', 'success');
      } else {
        throw new Error(response.error || 'Failed to save changes');
      }
    } catch (error) {
      this.ui.showError('Failed to save changes');
    }
  }

  private async handleAddItem(value: string, listType: 'whitelist' | 'blacklist'): Promise<void> {
    const state = stateManager.getState();
    if (!state.siteSettings || !state.hostname) return;

    const { siteSettings } = state;
    const newWhitelist = [...siteSettings.customWhitelist];
    const newBlacklist = [...siteSettings.customBlacklist];

    if (listType === 'whitelist') {
      if (!newWhitelist.includes(value)) {
        newWhitelist.push(value);
        // Remove from blacklist if exists
        const blacklistIndex = newBlacklist.indexOf(value);
        if (blacklistIndex > -1) {
          newBlacklist.splice(blacklistIndex, 1);
        }
      }
    } else {
      if (!newBlacklist.includes(value)) {
        newBlacklist.push(value);
        // Remove from whitelist if exists
        const whitelistIndex = newWhitelist.indexOf(value);
        if (whitelistIndex > -1) {
          newWhitelist.splice(whitelistIndex, 1);
        }
      }
    }

    // Update state and save
    await this.handleSubmitChanges(newWhitelist, newBlacklist);
  }

  private async handleRemoveItem(value: string, listType: 'whitelist' | 'blacklist'): Promise<void> {
    const state = stateManager.getState();
    if (!state.siteSettings || !state.hostname) return;

    const { siteSettings } = state;
    const newWhitelist = siteSettings.customWhitelist.filter(item => item !== value);
    const newBlacklist = siteSettings.customBlacklist.filter(item => item !== value);

    // Update state and save
    await this.handleSubmitChanges(newWhitelist, newBlacklist);
  }

  private async handleResetLists(): Promise<void> {
    const confirmed = window.confirm(
      'Are you sure you want to reset all custom whitelist and blacklist items? This action cannot be undone.'
    );
    
    if (confirmed) {
      await this.handleSubmitChanges([], []);
      // this.ui.showNotification('Lists have been reset', 'success');
    }
  }

  private async handleCustomizationToggle(enabled: boolean): Promise<void> {
    // Don't allow enabling customization if no profile exists
    if (!stateManager.hasActiveProfile()) {
      // Reset the toggle in the UI
      stateManager.updateState({ isCustomizationEnabled: false });
      return;
    }
    
    stateManager.toggleCustomization(enabled);
    
    try {
      // Only save the preference if we're on a supported site
      const response = await this.api.saveUserSettings({ customizationToggle: enabled });
      if (!response.success) {
        throw new Error(response.error || 'Failed to save setting');
      }
      
      // Trigger re-analysis on all tabs since customization toggle affects filtering
      const hostname = stateManager.getState().hostname;
      if (hostname) {
        // Send a message to background to trigger re-analysis
        await chrome.runtime.sendMessage({
          type: MESSAGE_TYPES.UPDATE_CUSTOM_LISTS,
          hostname,
          customWhitelist: stateManager.getState().siteSettings?.customWhitelist || [],
          customBlacklist: stateManager.getState().siteSettings?.customBlacklist || []
        });
      }
    } catch (error) {
      // Revert on error
      stateManager.toggleCustomization(!enabled);
      this.ui.showError('Failed to save customization setting');
    }
  }

  private handleSettingsOpen(): void {
    stateManager.updateState({ currentView: 'settings' });
    this.ui.resetFeedbackForm();
    // Force UI render to ensure view change is applied
    this.ui.render();
  }

  private async handleSettingsBack(): Promise<void> {
    const state = stateManager.getState();
    
    try {
      // Save settings
      const response = await this.api.saveUserSettings({
        showBlockCounter: state.showBlockCounter
      });
      
      if (response.success) {
        // this.ui.showNotification('Settings saved', 'success');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
    
    // Return to main view
    stateManager.updateState({ currentView: 'main' });
    // Force UI render to ensure view change is applied
    this.ui.render();
  }

  private async handleBlockCounterToggle(enabled: boolean): Promise<void> {
    stateManager.updateState({ showBlockCounter: enabled });
  }

  private async handleFeedbackSend(feedback: string): Promise<void> {
    try {
      // Get visitor ID from storage
      const storageResult = await chrome.storage.local.get(['topaz_visitor_id']);
      const visitorId = storageResult.topaz_visitor_id || 'unknown';
      
      // Send feedback to Discord webhook
      const webhookUrl = 'https://discord.com/api/webhooks/1397948611500707921/LKipw-Nh-9sUTj_hYj9IQffO7RDAfGYHuZeQf1mLUg_8ji52DNHK0GH9H9s_pttEeIdM';
      
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: `\`${visitorId}\`\n\n${feedback}`
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to send feedback: ${response.status}`);
      }
      
      this.ui.showFeedbackSuccess();
      // this.ui.showNotification('Thanks for your feedback!', 'success');
    } catch (error) {
      console.error('Failed to send feedback:', error);
      // Still show success to user
      this.ui.showFeedbackSuccess();
      // this.ui.showNotification('Thanks for your feedback!', 'success');
    }
  }

  private setupMessageListeners(): void {
    // Currently no message listeners needed
    // Can be extended in the future if needed
  }



  private async isCurrentSiteAllowed(): Promise<boolean> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url) return false;
      
      const url = new URL(tab.url);
      const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
      
      // List of allowed extension sites
      const allowedSites = ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'];
      
      return allowedSites.some(site => {
        return hostname === site || hostname.endsWith('.' + site);
      });
    } catch (error) {
      return false;
    }
  }
}

// Initialize popup when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PopupController();
  });
} else {
  new PopupController();
}