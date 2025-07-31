import { SiteSettings } from "../shared/types/core";

export interface PopupState {
  // Extension state
  isExtensionEnabled: boolean;
  
  // Current site settings
  hostname: string | null;
  siteSettings: SiteSettings | null;
  
  // Simple mode state
  isCustomizationEnabled: boolean;
  showBlockCounter: boolean;
  activeTab: 'whitelist' | 'blacklist';
  
  // Stats
  blockedCount: number;
  totalBlocked: number;
  
  // UI state
  currentView: 'main' | 'settings';
  isLoading: boolean;
  error: string | null;
}

class StateManager {
  private state: PopupState;
  private listeners: Set<() => void>;

  constructor() {
    this.state = {
      // Extension state
      isExtensionEnabled: true,
      
      // Current site settings
      hostname: null,
      siteSettings: null,
      
      // Simple mode state
      isCustomizationEnabled: false,
      showBlockCounter: true,
      activeTab: 'blacklist',
      
      // Stats
      blockedCount: 0,
      totalBlocked: 0,
      
      // UI state
      currentView: 'main',
      isLoading: false,
      error: null
    };
    
    this.listeners = new Set();
  }

  public getState(): PopupState {
    return this.state;
  }

  public updateState(changes: Partial<PopupState>): void {
    this.state = { ...this.state, ...changes };
    this.notifyListeners();
  }

  public setNestedState<K extends keyof PopupState>(
    key: K,
    value: PopupState[K]
  ): void {
    this.state[key] = value;
    this.notifyListeners();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }

  // Helper methods
  public setLoading(isLoading: boolean): void {
    this.updateState({ isLoading });
  }

  public setError(error: string | null): void {
    this.updateState({ error });
  }

  public updateHostname(hostname: string): void {
    this.updateState({ hostname });
  }

  public updateSiteSettings(siteSettings: SiteSettings): void {
    this.updateState({ siteSettings });
  }

  public setActiveTab(tab: 'whitelist' | 'blacklist'): void {
    this.updateState({ activeTab: tab });
  }

  public toggleCustomization(enabled: boolean): void {
    this.updateState({ isCustomizationEnabled: enabled });
  }

  public updateStats(blockedCount: number, totalBlocked: number): void {
    this.updateState({ blockedCount, totalBlocked });
  }

  public hasActiveProfile(): boolean {
    const { siteSettings } = this.state;
    if (!siteSettings) return false;
    
    // A site has an active profile if it has any default whitelist or blacklist items
    // (custom lists can be empty for a valid profile)
    return siteSettings.defaultWhitelist.length > 0 || siteSettings.defaultBlacklist.length > 0;
  }
}

// Export singleton instance
export const stateManager = new StateManager();