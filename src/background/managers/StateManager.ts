import { EventBus } from "../core/EventBus";
import { Profile } from "../../shared/types/core";
import { DEFAULT_PROFILES, STORAGE_KEYS, EVENTS } from "../../shared/constants";

export class StateManager {
  private eventBus: EventBus;
  public state: {
    extensionEnabled: boolean;
    profiles: Profile[];
  };

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.state = {
      extensionEnabled: true,
      profiles: [],
    };
  }

  public async initialize(): Promise<void> {
    await this.loadState();
    await this.initializeBlockStats();
  }
  private async loadState(): Promise<void> {
    try {
      const result = await chrome.storage.local.get([
        STORAGE_KEYS.EXTENSION_ENABLED,
        STORAGE_KEYS.PROFILES
      ]);
      
      // Load extension enabled state
      this.state.extensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED] !== undefined 
        ? result[STORAGE_KEYS.EXTENSION_ENABLED] 
        : true;
      
      // Load profiles or use defaults
      this.state.profiles = result[STORAGE_KEYS.PROFILES] 
        ? result[STORAGE_KEYS.PROFILES] 
        : [...DEFAULT_PROFILES];
    } catch (error) {
      console.error('Failed to load state from storage:', error);
      // Fall back to defaults on error
      this.state.extensionEnabled = true;
      this.state.profiles = [...DEFAULT_PROFILES];
    }
  }
  public async saveState(): Promise<void> {
    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.EXTENSION_ENABLED]: this.state.extensionEnabled,
        [STORAGE_KEYS.PROFILES]: this.state.profiles
      });
    } catch (error) {
      console.error('Failed to save state to storage:', error);
      throw error;
    }
  }

  public getState() {
    return this.state;
  }

  public async setExtensionEnabled(enabled: boolean): Promise<void> {
    this.state.extensionEnabled = enabled;
    await this.saveState();
    this.eventBus.emit('EXTENSION_TOGGLED', { enabled });
    this.eventBus.emit(EVENTS.STATE_CHANGED, this.state);
  }

  public async getRulesForSite(
    hostname: string,
  ): Promise<{ whitelist: string[]; blacklist: string[] }> {
    return { whitelist: [], blacklist: [] };
  }
  public async updateCustomListsForSite(
    hostname: string,
    customWhitelist: string[],
    customBlacklist: string[],
  ): Promise<void> {}

  private async initializeBlockStats(): Promise<void> {
    try {
      const result = await chrome.storage.local.get(['blockStats']);
      if (!result.blockStats) {
        // Initialize stats for new or existing users who don't have stats yet
        const initialStats = {
          dailyStats: {},
          totalBlocked: 0
        };
        await chrome.storage.local.set({ blockStats: initialStats });
      }
    } catch (error) {
      console.error('Failed to initialize block stats:', error);
    }
  }
}
