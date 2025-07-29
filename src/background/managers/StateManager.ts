import { EventBus } from "../core/EventBus.js";
import { Profile } from "../../shared/types/core.js";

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

  public async initialize(): Promise<void> {}
  private async loadState(): Promise<void> {}
  private async saveState(): Promise<void> {}

  public async setExtensionEnabled(enabled: boolean): Promise<void> {}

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
