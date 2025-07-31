import { stateManager } from "./state";
import { SiteSettings } from "../shared/types/core";

export class UI {
  private toggleButton: HTMLButtonElement | null = null;
  private toggleStatus: HTMLElement | null = null;
  private settingsButton: HTMLButtonElement | null = null;
  private simpleModeSection: HTMLElement | null = null;
  private simpleCustomizationToggle: HTMLInputElement | null = null;
  private simpleWhitelistTab: HTMLButtonElement | null = null;
  private simpleBlacklistTab: HTMLButtonElement | null = null;
  private simpleWhitelistContent: HTMLElement | null = null;
  private simpleBlacklistContent: HTMLElement | null = null;
  private simpleWhitelistChips: HTMLElement | null = null;
  private simpleBlacklistChips: HTMLElement | null = null;
  private simpleAddItemInput: HTMLInputElement | null = null;
  private simpleSendButton: HTMLButtonElement | null = null;
  private simpleSaveButton: HTMLButtonElement | null = null;
  private simpleResetButton: HTMLButtonElement | null = null;
  private blockedCount: HTMLElement | null = null;
  private totalBlocked: HTMLElement | null = null;
  
  // Settings page elements
  private mainPage: HTMLElement | null = null;
  private settingsPage: HTMLElement | null = null;
  private settingsBackButton: HTMLButtonElement | null = null;
  private settingsBlockCounterToggle: HTMLInputElement | null = null;
  private feedbackTextbox: HTMLTextAreaElement | null = null;
  private feedbackSendButton: HTMLButtonElement | null = null;

  // Event handlers
  public onToggleExtension?: () => void;
  public onSubmitChanges?: (whitelist: string[], blacklist: string[]) => void;
  public onAddItem?: (value: string, listType: 'whitelist' | 'blacklist') => void;
  public onRemoveItem?: (value: string, listType: 'whitelist' | 'blacklist') => void;
  public onResetLists?: () => void;
  public onCustomizationToggle?: (enabled: boolean) => void;
  public onSettingsOpen?: () => void;
  public onSettingsBack?: () => void;
  public onBlockCounterToggle?: (enabled: boolean) => void;
  public onFeedbackSend?: (feedback: string) => void;

  constructor() {
    this.cacheElements();
    this.setupEventListeners();
    
    // Subscribe to state changes
    stateManager.subscribe(() => this.render());
  }

  private cacheElements(): void {
    // Main page elements
    this.mainPage = document.getElementById('mainPage');
    this.toggleButton = document.getElementById('enableToggle') as HTMLButtonElement;
    this.toggleStatus = document.getElementById('toggleStatus');
    this.settingsButton = document.getElementById('settingsButton') as HTMLButtonElement;
    
    // Simple mode elements
    this.simpleModeSection = document.getElementById('simpleModeSection');
    this.simpleCustomizationToggle = document.getElementById('simpleCustomizationToggle') as HTMLInputElement;
    this.simpleWhitelistTab = document.getElementById('simpleWhitelistTab') as HTMLButtonElement;
    this.simpleBlacklistTab = document.getElementById('simpleBlacklistTab') as HTMLButtonElement;
    this.simpleWhitelistContent = document.getElementById('simpleWhitelistContent');
    this.simpleBlacklistContent = document.getElementById('simpleBlacklistContent');
    this.simpleWhitelistChips = document.getElementById('simpleWhitelistChips');
    this.simpleBlacklistChips = document.getElementById('simpleBlacklistChips');
    this.simpleAddItemInput = document.getElementById('simpleAddItemInput') as HTMLInputElement;
    this.simpleSendButton = document.getElementById('simpleSendButton') as HTMLButtonElement;
    this.simpleSaveButton = document.getElementById('simpleSaveButton') as HTMLButtonElement;
    this.simpleResetButton = document.getElementById('simpleResetButton') as HTMLButtonElement;
    
    // Stats elements
    this.blockedCount = document.getElementById('blockedCount');
    this.totalBlocked = document.getElementById('totalBlocked');
    
    // Settings page elements
    this.settingsPage = document.getElementById('settingsPage');
    this.settingsBackButton = document.getElementById('settingsBackButton') as HTMLButtonElement;
    this.settingsBlockCounterToggle = document.getElementById('settingsBlockCounterToggle') as HTMLInputElement;
    this.feedbackTextbox = document.getElementById('feedbackTextbox') as HTMLTextAreaElement;
    this.feedbackSendButton = document.getElementById('feedbackSendButton') as HTMLButtonElement;
  }

  private setupEventListeners(): void {
    // Extension toggle
    this.toggleButton?.addEventListener('click', () => {
      if (this.onToggleExtension) {
        this.onToggleExtension();
      }
    });

    // Settings button
    this.settingsButton?.addEventListener('click', () => {
      if (this.onSettingsOpen) {
        this.onSettingsOpen();
      }
    });

    // Settings back button
    this.settingsBackButton?.addEventListener('click', () => {
      if (this.onSettingsBack) {
        this.onSettingsBack();
      }
    });

    // Customization toggle
    this.simpleCustomizationToggle?.addEventListener('change', (e) => {
      // Only allow toggle if profile exists
      if (!stateManager.hasActiveProfile()) {
        e.preventDefault();
        (e.target as HTMLInputElement).checked = false;
        return;
      }
      
      const enabled = (e.target as HTMLInputElement).checked;
      if (this.onCustomizationToggle) {
        this.onCustomizationToggle(enabled);
      }
    });

    // Tab switching
    this.simpleWhitelistTab?.addEventListener('click', () => {
      stateManager.setActiveTab('whitelist');
    });

    this.simpleBlacklistTab?.addEventListener('click', () => {
      stateManager.setActiveTab('blacklist');
    });

    // Add item
    this.simpleAddItemInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.handleAddItem();
      }
    });

    this.simpleSendButton?.addEventListener('click', () => {
      this.handleAddItem();
    });

    // Save button
    this.simpleSaveButton?.addEventListener('click', () => {
      if (this.onSubmitChanges) {
        const state = stateManager.getState();
        const whitelist = state.siteSettings?.customWhitelist || [];
        const blacklist = state.siteSettings?.customBlacklist || [];
        this.onSubmitChanges(whitelist, blacklist);
      }
    });

    // Reset button
    this.simpleResetButton?.addEventListener('click', () => {
      if (this.onResetLists) {
        this.onResetLists();
      }
    });

    // Settings toggles
    this.settingsBlockCounterToggle?.addEventListener('change', (e) => {
      const enabled = (e.target as HTMLInputElement).checked;
      if (this.onBlockCounterToggle) {
        this.onBlockCounterToggle(enabled);
      }
    });

    // Feedback
    this.feedbackTextbox?.addEventListener('input', () => {
      this.updateFeedbackButton();
    });

    this.feedbackSendButton?.addEventListener('click', () => {
      const feedback = this.feedbackTextbox?.value.trim();
      if (feedback && this.onFeedbackSend) {
        this.onFeedbackSend(feedback);
      }
    });
  }

  private handleAddItem(): void {
    const value = this.simpleAddItemInput?.value.trim();
    if (value && this.onAddItem) {
      const state = stateManager.getState();
      this.onAddItem(value, state.activeTab);
      this.simpleAddItemInput!.value = '';
    }
  }

  public render(): void {
    const state = stateManager.getState();
    
    // Update view visibility
    if (state.currentView === 'main') {
      this.showMainView();
    } else if (state.currentView === 'settings') {
      this.showSettingsView();
    }

    // Update extension toggle
    this.renderExtensionToggle();
    
    // Update stats
    this.renderStats();
    
    // Update simple mode
    this.renderSimpleMode();
  }

  private showMainView(): void {
    if (this.mainPage) this.mainPage.classList.remove('hidden');
    if (this.settingsPage) this.settingsPage.classList.add('hidden');
    if (this.simpleModeSection) this.simpleModeSection.classList.remove('hidden');
  }

  private showSettingsView(): void {
    if (this.mainPage) this.mainPage.classList.add('hidden');
    if (this.settingsPage) this.settingsPage.classList.remove('hidden');
    
    // Update settings toggles
    const state = stateManager.getState();
    if (this.settingsBlockCounterToggle) {
      this.settingsBlockCounterToggle.checked = state.showBlockCounter;
    }
  }

  private renderExtensionToggle(): void {
    const state = stateManager.getState();
    
    if (this.toggleButton) {
      if (state.isExtensionEnabled) {
        this.toggleButton.classList.add('enabled');
        this.toggleButton.classList.remove('disabled');
      } else {
        this.toggleButton.classList.remove('enabled');
        this.toggleButton.classList.add('disabled');
      }
    }
    
    if (this.toggleStatus) {
      this.toggleStatus.textContent = state.isExtensionEnabled ? 'enabled' : 'disabled';
    }
  }

  private renderStats(): void {
    const state = stateManager.getState();
    
    if (this.blockedCount) {
      this.blockedCount.textContent = state.blockedCount.toString();
    }
    
    if (this.totalBlocked) {
      this.totalBlocked.textContent = state.totalBlocked.toString();
    }
  }

  private renderSimpleMode(): void {
    const state = stateManager.getState();
    const hasProfile = stateManager.hasActiveProfile();
    
    // Update customization toggle
    if (this.simpleCustomizationToggle) {
      this.simpleCustomizationToggle.checked = state.isCustomizationEnabled && hasProfile;
      this.simpleCustomizationToggle.disabled = !hasProfile;
      
      // Update toggle visual state
      const toggleContainer = this.simpleCustomizationToggle.closest('.customization-toggle-container') as HTMLElement;
      if (toggleContainer) {
        toggleContainer.style.opacity = hasProfile ? '1' : '0.4';
      }
    }
    
    // Show/hide no profile message
    this.updateNoProfileMessage(hasProfile);
    
    // Update UI based on customization state AND profile availability
    this.updateCustomizationState(state.isCustomizationEnabled && hasProfile);
    
    // Update active tab
    this.updateActiveTab(state.activeTab);
    
    // Render chips
    if (state.siteSettings) {
      this.renderChips(state.siteSettings);
    }
  }

  private updateCustomizationState(enabled: boolean): void {
    const elements = [
      this.simpleWhitelistTab,
      this.simpleBlacklistTab,
      this.simpleAddItemInput,
      this.simpleSendButton,
      this.simpleSaveButton,
      this.simpleResetButton
    ];
    
    elements.forEach(element => {
      if (element) {
        element.style.opacity = enabled ? '1' : '0.4';
        element.style.pointerEvents = enabled ? 'auto' : 'none';
        if (element instanceof HTMLInputElement || element instanceof HTMLButtonElement) {
          element.disabled = !enabled;
        }
      }
    });
    
    // Update chips container state
    const chipContainers = [this.simpleWhitelistChips, this.simpleBlacklistChips];
    chipContainers.forEach(container => {
      if (container) {
        container.style.opacity = enabled ? '1' : '0.4';
        container.style.pointerEvents = enabled ? 'auto' : 'none';
      }
    });
    
    // Update chips state
    const chips = document.querySelectorAll('.chip');
    chips.forEach(chip => {
      const chipElement = chip as HTMLElement;
      if (enabled) {
        chipElement.classList.remove('disabled');
      } else {
        chipElement.classList.add('disabled');
      }
    });
  }

  private updateActiveTab(tab: 'whitelist' | 'blacklist'): void {
    // Update tab buttons
    if (this.simpleWhitelistTab && this.simpleBlacklistTab) {
      this.simpleWhitelistTab.classList.toggle('active', tab === 'whitelist');
      this.simpleBlacklistTab.classList.toggle('active', tab === 'blacklist');
    }
    
    // Update tab content
    if (this.simpleWhitelistContent && this.simpleBlacklistContent) {
      this.simpleWhitelistContent.classList.toggle('active', tab === 'whitelist');
      this.simpleBlacklistContent.classList.toggle('active', tab === 'blacklist');
    }
    
    // Update placeholder
    if (this.simpleAddItemInput) {
      const hostname = stateManager.getState().hostname;
      const domainText = hostname ? ` for ${hostname}` : '';
      this.simpleAddItemInput.placeholder = tab === 'whitelist' 
        ? `content to unblock${domainText}...`
        : `content to block${domainText}...`;
    }
  }

  private renderChips(siteSettings: SiteSettings): void {
    if (this.simpleWhitelistChips) {
      this.renderChipList(this.simpleWhitelistChips, siteSettings.customWhitelist, 'whitelist');
    }
    
    if (this.simpleBlacklistChips) {
      this.renderChipList(this.simpleBlacklistChips, siteSettings.customBlacklist, 'blacklist');
    }
  }

  private renderChipList(container: HTMLElement, items: string[], listType: 'whitelist' | 'blacklist'): void {
    container.innerHTML = '';
    
    const state = stateManager.getState();
    const enabled = state.isCustomizationEnabled;
    
    items.forEach(item => {
      const chip = document.createElement('div');
      chip.className = enabled ? 'chip' : 'chip disabled';
      chip.innerHTML = `<span class="chip-text">${this.escapeHtml(item)}</span>`;
      
      chip.addEventListener('click', () => {
        if (this.onRemoveItem && enabled) {
          this.onRemoveItem(item, listType);
        }
      });
      
      container.appendChild(chip);
    });
  }

  private updateFeedbackButton(): void {
    if (this.feedbackSendButton && this.feedbackTextbox) {
      const hasText = this.feedbackTextbox.value.trim().length > 0;
      this.feedbackSendButton.disabled = !hasText;
    }
  }

  public setExtensionEnabled(enabled: boolean): void {
    stateManager.updateState({ isExtensionEnabled: enabled });
  }

  public showError(message: string): void {
    stateManager.setError(message);
    // Notification removed - errors are handled silently
  }

  public resetFeedbackForm(): void {
    if (this.feedbackTextbox) {
      this.feedbackTextbox.value = '';
      this.feedbackTextbox.disabled = false;
      this.feedbackTextbox.placeholder = 'Share your thoughts, suggestions, or report issues...';
    }
    
    if (this.feedbackSendButton) {
      this.feedbackSendButton.disabled = true;
    }
  }

  public showFeedbackSuccess(): void {
    if (this.feedbackTextbox) {
      this.feedbackTextbox.value = '';
      this.feedbackTextbox.placeholder = 'Thanks for the feedback!';
      this.feedbackTextbox.disabled = true;
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private updateNoProfileMessage(hasProfile: boolean): void {
    // Find or create the no-profile message element
    let messageElement = document.getElementById('noProfileMessage');
    
    if (!hasProfile) {
      if (!messageElement) {
        // Create the message element if it doesn't exist
        messageElement = document.createElement('div');
        messageElement.id = 'noProfileMessage';
        messageElement.style.cssText = `
          text-align: center;
          color: #999;
          font-size: 11px;
          padding: 20px 10px;
          line-height: 1.4;
        `;
        messageElement.innerHTML = `
          <div style="margin-bottom: 8px; font-weight: 600;">This site is not supported</div>
          <div>Topaz is only available on YouTube, Twitter/X, LinkedIn, and Reddit</div>
        `;
        
        // Insert it after the customization toggle container
        const toggleContainer = this.simpleCustomizationToggle?.closest('.customization-toggle-container');
        if (toggleContainer && toggleContainer.parentNode) {
          toggleContainer.parentNode.insertBefore(messageElement, toggleContainer.nextSibling);
        }
      }
      messageElement.style.display = 'block';
      
      // Hide the tabs and content when no profile
      if (this.simpleWhitelistTab?.parentElement) {
        this.simpleWhitelistTab.parentElement.style.display = 'none';
      }
      const tabContent = document.querySelector('.tab-content');
      if (tabContent) {
        (tabContent as HTMLElement).style.display = 'none';
      }
      const addItemContainer = document.querySelector('.add-item-container');
      if (addItemContainer) {
        (addItemContainer as HTMLElement).style.display = 'none';
      }
    } else {
      // Hide the message and show normal content
      if (messageElement) {
        messageElement.style.display = 'none';
      }
      
      // Show the tabs and content when profile exists
      if (this.simpleWhitelistTab?.parentElement) {
        this.simpleWhitelistTab.parentElement.style.display = 'flex';
      }
      const tabContent = document.querySelector('.tab-content');
      if (tabContent) {
        (tabContent as HTMLElement).style.display = 'flex';
      }
      const addItemContainer = document.querySelector('.add-item-container');
      if (addItemContainer) {
        (addItemContainer as HTMLElement).style.display = 'flex';
      }
    }
  }
}