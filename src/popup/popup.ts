import { BackgroundAPI } from "./background-api";
import { UI } from "./ui";
import { State } from "./state";

class PopupController {
  private api: BackgroundAPI;
  private ui: UI;
  private state: State;
  private extensionEnabled: boolean = true;

  constructor() {
    this.api = new BackgroundAPI();
    this.ui = new UI();
    this.state = new State();
    this.initialize();
  }
  private async initialize(): Promise<void> {
    await this.loadCurrentTab();
    await this.loadExtensionState();
    this.setupUIEventHandlers();
    await this.loadSiteSettings();
  }

  private async loadCurrentTab(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url) {
        const hostname = new URL(tab.url).hostname.replace('www.', '');
        this.state.updateHostname(hostname);
      }
    } catch (error) {
      console.error('Failed to get current tab:', error);
    }
  }

  private setupUIEventHandlers(): void {
    this.ui.onToggleExtension = this.handleToggleExtension.bind(this);
    this.ui.onSubmitChanges = this.handleSubmitChanges.bind(this);
  }

  private async loadSiteSettings(): Promise<void> {
    const hostname = this.state.getState().hostname;
    if (!hostname) return;

    this.state.setLoading(true);
    this.ui.render(this.state.getState());

    try {
      const siteSettings = await this.api.getSiteSettings(hostname);
      this.state.updateSiteSettings(siteSettings);
    } catch (error) {
      console.error('Failed to load site settings:', error);
    } finally {
      this.state.setLoading(false);
      this.ui.render(this.state.getState());
    }
  }

  private async loadExtensionState(): Promise<void> {
    try {
      // For now, assume enabled. TODO: Get from background script
      this.extensionEnabled = true;
      this.ui.setExtensionEnabled(this.extensionEnabled);
    } catch (error) {
      console.error('Failed to load extension state:', error);
    }
  }

  private async handleToggleExtension(): Promise<void> {
    try {
      const newState = !this.extensionEnabled;
      
      const response = await chrome.runtime.sendMessage({
        type: 'EXTENSION_TOGGLED',
        enabled: newState
      });
      
      if (response.success) {
        this.extensionEnabled = newState;
        this.ui.setExtensionEnabled(this.extensionEnabled);
      }
    } catch (error) {
      console.error('Failed to toggle extension:', error);
    }
  }

  private async handleSubmitChanges(whitelist: string[], blacklist: string[]): Promise<void> {
    const hostname = this.state.getState().hostname;
    if (!hostname) return;

    const currentSettings = this.state.getState().siteSettings;
    if (!currentSettings) return;

    // Separate custom lists from default lists
    const customWhitelist = whitelist.filter(item => 
      !currentSettings.defaultWhitelist.includes(item)
    );
    const customBlacklist = blacklist.filter(item => 
      !currentSettings.defaultBlacklist.includes(item)
    );

    try {
      const response = await this.api.updateCustomLists(hostname, customWhitelist, customBlacklist);
      if (response.success) {
        // Reload settings to reflect changes
        await this.loadSiteSettings();
      } else {
        console.error('Failed to update custom lists:', response.error);
      }
    } catch (error) {
      console.error('Failed to submit changes:', error);
    }
  }
}

new PopupController();
