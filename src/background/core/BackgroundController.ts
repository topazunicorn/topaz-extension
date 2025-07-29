import { EventBus } from "./EventBus.js";
import { StateManager } from "../managers/StateManager.js";
import { TabManager } from "../managers/TabManager.js";
import { MessageRouter } from "../managers/MessageRouter.js";
import { API } from "../api.js";
import { MessageResponse } from "../../shared/types/messaging.js";
import { GridStructure } from "../../shared/types/content.js";
import { MESSAGE_TYPES } from "../../shared/constants.js";
import { Profile } from "../../shared/types/core.js";


export class BackgroundController {
  private eventBus: EventBus;
  private api: API;
  private stateManager: StateManager;
  private tabManager: TabManager;
  private messageRouter: MessageRouter;

  constructor() {
    this.eventBus = new EventBus();
    this.api = new API();
    this.stateManager = new StateManager(this.eventBus);
    this.tabManager = new TabManager();
    this.messageRouter = new MessageRouter(this.eventBus);

    this.registerMessageHandlers();
    this.setupEventListeners();
  }

  public async initialize(): Promise<void> {
    await this.stateManager.initialize();
  }

  private setupEventListeners(): void {
    this.eventBus.on('EXTENSION_TOGGLED', this.handleExtensionStateChange.bind(this));
  }
  private registerMessageHandlers(): void {
    this.messageRouter.registerHandler(MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE, this.handleAnalyzeGridStructure.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.EXTENSION_TOGGLED, this.handleExtensionToggled.bind(this));
  }

  // --- Message Handlers ---
  private async handleExtensionToggled(message: any): Promise<MessageResponse> {
    try {
      const { enabled } = message;
      if (typeof enabled !== 'boolean') {
        return { success: false, error: "Invalid enabled value" };
      }

      await this.stateManager.setExtensionEnabled(enabled);
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to toggle extension" };
    }
  }
  private async handleAnalyzeGridStructure(
    message: any,
    sender: chrome.runtime.MessageSender,
  ): Promise<MessageResponse> {
    try {
      const { gridStructure } = message;
      const tabId = sender.tab?.id;
      const url = sender.tab?.url;

      if (!gridStructure || !tabId || !url) {
        return { success: false, error: "Missing required data" };
      }

      // Fire and forget - analyze in background
      this.analyzeGridStructure(gridStructure, url, tabId);
      
      return { success: true };
    } catch (error) {
      return { success: false, error: "Analysis failed" };
    }
  }
  private async handleGetSiteSettings(message: any): Promise<MessageResponse> {
    return { success: false };
  }
  private async handleUpdateCustomLists(
    message: any,
  ): Promise<MessageResponse> {
    return { success: false };
  }

  private async analyzeGridStructure(
    gridStructure: GridStructure,
    url: string,
    tabId: number,
  ): Promise<void> {
    try {
      const hostname = new URL(url).hostname.replace('www.', '');
      const profile = this.getActiveProfileForSite(hostname);
      
      if (!profile) return;

      const whitelist = [...profile.whitelistTags, ...profile.customWhitelist];
      const blacklist = [...profile.blacklistTags, ...profile.customBlacklist];

      const response = await this.api.fetchDistractingChunks(
        gridStructure,
        url,
        whitelist,
        blacklist
      );

      if (response.success && response.data) {
        // Send hide command back to content script
        await chrome.tabs.sendMessage(tabId, {
          type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
          elementIds: response.data
        });
      }
    } catch (error) {
      console.error('Grid analysis failed:', error);
    }
  }

  private getActiveProfileForSite(hostname: string): Profile | null {
    const state = this.stateManager.getState();
    if (!state.extensionEnabled) return null;

    return state.profiles.find(profile => 
      profile.isEnabled && 
      profile.allowedWebsites.some(site => hostname.includes(site))
    ) || null;
  }

  private handleExtensionStateChange(data: { enabled: boolean }): void {
    const messageType = data.enabled ? MESSAGE_TYPES.ENABLE : MESSAGE_TYPES.DISABLE;
    this.tabManager.sendMessageToAllTabs({ type: messageType });
  }
}
