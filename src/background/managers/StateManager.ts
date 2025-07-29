import { EventBus } from "../core/EventBus.js";
import { Profile } from "../../shared/types/core.js";
import { DEFAULT_PROFILES } from "../../shared/constants.js";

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
  }
  private async loadState(): Promise<void> {
    // TODO: Load from chrome.storage.local
    // For now, initialize with default profiles
    this.state.profiles = [...DEFAULT_PROFILES];
  }
  private async saveState(): Promise<void> {
    // TODO: Save to chrome.storage.local
  }

  public getState() {
    return this.state;
  }

  public async setExtensionEnabled(enabled: boolean): Promise<void> {
    this.state.extensionEnabled = enabled;
    await this.saveState();
    this.eventBus.emit('EXTENSION_TOGGLED', { enabled });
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
}
