import { EventBus } from "./EventBus";
import { StateManager } from "../managers/StateManager";
import { TabManager } from "../managers/TabManager";
import { MessageRouter } from "../managers/MessageRouter";
import { API } from "../api";
import { MessageResponse } from "../../shared/types/messaging";
import { GridStructure } from "../../shared/types/content";
import { MESSAGE_TYPES } from "../../shared/constants";
import { Profile } from "../../shared/types/core";
import { GridInstruction } from "../../shared/types/api"; // IMPORT THIS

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
    this.messageRouter.registerHandler(MESSAGE_TYPES.GET_SITE_SETTINGS, this.handleGetSiteSettings.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.UPDATE_CUSTOM_LISTS, this.handleUpdateCustomLists.bind(this));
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
    const { gridStructure } = message;
    const tabId = sender.tab?.id;
    const url = sender.tab?.url;

    if (!gridStructure || !tabId || !url) {
      return { success: false, error: "Request from content script is missing required data." };
    }

    try {
      await this.analyzeGridStructure(gridStructure, url, tabId);
      return { success: true, data: "Analysis complete and hide command sent." };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "An unknown analysis error occurred.";
      console.error('Grid analysis failed:', errorMessage);
      return { success: false, error: errorMessage };
    }
  }

  private async handleGetSiteSettings(message: any): Promise<MessageResponse> {
    try {
      const { hostname } = message;
      if (!hostname) {
        return { success: false, error: "Missing hostname" };
      }
      const profile = this.getActiveProfileForSite(hostname);
      if (!profile) {
        return { 
          success: true, 
          data: {
            defaultWhitelist: [], defaultBlacklist: [],
            customWhitelist: [], customBlacklist: []
          }
        };
      }
      return {
        success: true,
        data: {
          defaultWhitelist: profile.whitelistTags, defaultBlacklist: profile.blacklistTags,
          customWhitelist: profile.customWhitelist, customBlacklist: profile.customBlacklist
        }
      };
    } catch (error) {
      return { success: false, error: "Failed to get site settings" };
    }
  }

  private async handleUpdateCustomLists(
    message: any,
  ): Promise<MessageResponse> {
    try {
      const { hostname, customWhitelist, customBlacklist } = message;
      if (!hostname || !Array.isArray(customWhitelist) || !Array.isArray(customBlacklist)) {
        return { success: false, error: "Invalid parameters" };
      }
      const state = this.stateManager.getState();
      const profile = state.profiles.find(p => 
        p.allowedWebsites.some(site => hostname.includes(site))
      );
      if (!profile) {
        return { success: false, error: "No profile found for site" };
      }
      profile.customWhitelist = customWhitelist;
      profile.customBlacklist = customBlacklist;
      await this.stateManager.saveState();
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to update custom lists" };
    }
  }

  private async analyzeGridStructure(
    gridStructure: GridStructure,
    url: string,
    tabId: number,
  ): Promise<void> {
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
      // THE TRANSFORMATION LOGIC:
      // This converts the complex API response shape into the simple, flat array
      // of strings that the content script is expecting.
      const elementIdsToHide = response.data.flatMap((gridInstruction: GridInstruction) => {
        // Object.values returns an array of the values in the object.
        // Since each object has only one key (the grid ID), this gives us
        // an array containing a single element: the array of child IDs.
        // e.g., Object.values({"g3": ["id1", "id2"]}) -> [["id1", "id2"]]
        // We take the first element [0] to get the inner array.
        return Object.values(gridInstruction)[0] || [];
      });

      // Send the simple, flattened array to the content script.
      await this.tabManager.sendMessageToTab(tabId, {
        type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
        elementIds: elementIdsToHide
      });
    } else if (!response.success) {
      throw new Error(response.error || "API analysis failed");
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