import { EventBus } from "./EventBus";
import { StateManager } from "../managers/StateManager";
import { TabManager } from "../managers/TabManager";
import { MessageRouter } from "../managers/MessageRouter";
import { API } from "../api";
import { MessageResponse } from "../../shared/types/messaging";
import { GridStructure } from "../../shared/types/content";
import { MESSAGE_TYPES, EVENTS, STORAGE_KEYS } from "../../shared/constants";
import { Profile } from "../../shared/types/core";
import { GridInstruction } from "../../shared/types/api";

interface BlockStats {
  dailyStats: { [date: string]: number };
  totalBlocked: number;
}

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
    await this.checkVersionAndRedirect();
  }

  private setupEventListeners(): void {
    this.eventBus.on('EXTENSION_TOGGLED', this.handleExtensionStateChange.bind(this));
  }

  private registerMessageHandlers(): void {
    this.messageRouter.registerHandler(MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE, this.handleAnalyzeGridStructure.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED, this.handleCheckAnalysisRequired.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.EXTENSION_TOGGLED, this.handleExtensionToggled.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.GET_SITE_SETTINGS, this.handleGetSiteSettings.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.UPDATE_CUSTOM_LISTS, this.handleUpdateCustomLists.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.GET_TOAST_ENABLED, this.handleGetToastEnabled.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.CONTENT_BLOCKED, this.handleContentBlocked.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.GRID_CHILDREN_BLOCKED, this.handleGridChildrenBlocked.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.GET_USER_SETTINGS, this.handleGetUserSettings.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.UPDATE_USER_SETTINGS, this.handleUpdateUserSettings.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.GET_EXTENSION_STATE, this.handleGetExtensionState.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.GET_BLOCK_STATS, this.handleGetBlockStats.bind(this));
    this.messageRouter.registerHandler(MESSAGE_TYPES.POPUP_OPENED, this.handlePopupOpened.bind(this));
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

  private async handleGetUserSettings(message: any): Promise<MessageResponse> {
    try {
      const state = this.stateManager.getState();
      // Get showBlockCounter and customizationToggle from storage
      const result = await chrome.storage.local.get(['showBlockCounter', 'customizationToggle']);
      const showBlockCounter = result.showBlockCounter !== undefined ? result.showBlockCounter : true;
      const customizationToggle = result.customizationToggle !== undefined ? result.customizationToggle : false;
      
      return {
        success: true,
        data: {
          extensionEnabled: state.extensionEnabled,
          customizationToggle: customizationToggle,
          showBlockCounter: showBlockCounter,
          profiles: state.profiles
        }
      };
    } catch (error) {
      return { success: false, error: "Failed to get user settings" };
    }
  }

  private async handleUpdateUserSettings(message: any): Promise<MessageResponse> {
    try {
      const { settings } = message;
      if (!settings) {
        return { success: false, error: "No settings provided" };
      }

      // Store the settings in chrome.storage.local
      const updates: any = {};
      if (settings.showBlockCounter !== undefined) {
        updates.showBlockCounter = settings.showBlockCounter;
      }
      if (settings.customizationToggle !== undefined) {
        updates.customizationToggle = settings.customizationToggle;
      }
      if (Object.keys(updates).length > 0) {
        await chrome.storage.local.set(updates);
      }
      
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to update user settings" };
    }
  }

  private async handleGetExtensionState(message: any): Promise<MessageResponse> {
    try {
      const state = this.stateManager.getState();
      return {
        success: true,
        data: {
          enabled: state.extensionEnabled
        }
      };
    } catch (error) {
      return { success: false, error: "Failed to get extension state" };
    }
  }

  private async handleGetBlockStats(message: any): Promise<MessageResponse> {
    try {
      const stats = await this.getBlockStats();
      const today = new Date().toISOString().split('T')[0];
      const blockedToday = stats.dailyStats[today] || 0;
      
      return {
        success: true,
        data: {
          globalBlockStats: {
            blockedToday: blockedToday,
            totalBlocked: stats.totalBlocked
          }
        }
      };
    } catch (error) {
      return { success: false, error: "Failed to get block stats" };
    }
  }

  private async handlePopupOpened(message: any): Promise<MessageResponse> {
    try {
      // Handle popup opened event if needed
      // For now, this is a no-op
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to handle popup opened" };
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

  private async handleCheckAnalysisRequired(
    message: any,
    sender: chrome.runtime.MessageSender
  ): Promise<MessageResponse> {
    try {
      const url = sender.tab?.url;
      if (!url) {
        return { success: true, data: { analysisRequired: false } };
      }

      const hostname = new URL(url).hostname.replace('www.', '');
      const profile = this.getActiveProfileForSite(hostname);
      
      // Analysis is required if extension is enabled and there's an active profile for the site
      const analysisRequired = !!profile;
      
      return { success: true, data: { analysisRequired } };
    } catch (error) {
      return { success: false, error: "Failed to check analysis requirement" };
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
      
      // Trigger re-analysis on all tabs for this site
      const tabs = await chrome.tabs.query({});
      const matchingTabs = tabs.filter(tab => {
        if (!tab.url || !tab.id) return false;
        try {
          const tabHostname = new URL(tab.url).hostname.replace('www.', '');
          return profile.allowedWebsites.some(site => tabHostname.includes(site));
        } catch {
          return false;
        }
      });
      
      // Send re-analyze message to matching tabs
      for (const tab of matchingTabs) {
        if (tab.id) {
          // First send disable to clear current state
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.DISABLE,
            revive: false
          });
          // Then send enable to re-analyze with new settings
          await this.tabManager.sendMessageToTab(tab.id, {
            type: MESSAGE_TYPES.ENABLE
          });
        }
      }
      
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to update custom lists" };
    }
  }

  private async handleGetToastEnabled(
    message: any,
    sender: chrome.runtime.MessageSender
  ): Promise<MessageResponse> {
    try {
      // Get the showBlockCounter setting from storage
      const result = await chrome.storage.local.get(['showBlockCounter']);
      const showBlockCounter = result.showBlockCounter !== undefined ? result.showBlockCounter : true;
      
      return { success: true, data: { showBlockCounter } };
    } catch (error) {
      return { success: false, error: "Failed to get toast enabled setting" };
    }
  }

  private async handleContentBlocked(
    message: any,
    sender: chrome.runtime.MessageSender
  ): Promise<MessageResponse> {
    try {
      const { blockedCount, currentUrl } = message;
      // Update block stats
      await this.updateBlockStats(blockedCount);
      console.log(`Content blocked: ${blockedCount} items on ${currentUrl}`);
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to process content blocked event" };
    }
  }

  private async handleGridChildrenBlocked(
    message: any,
    sender: chrome.runtime.MessageSender
  ): Promise<MessageResponse> {
    try {
      const { count, url } = message;
      // Update block stats
      await this.updateBlockStats(count);
      console.log(`Grid children blocked: ${count} items on ${url}`);
      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to process grid children blocked event" };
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

    // Check if customization is enabled
    const result = await chrome.storage.local.get(['customizationToggle']);
    const customizationEnabled = result.customizationToggle || false;
    
    // Only include custom lists if customization is enabled
    const whitelist = customizationEnabled 
      ? [...profile.whitelistTags, ...profile.customWhitelist]
      : [...profile.whitelistTags];
    const blacklist = customizationEnabled
      ? [...profile.blacklistTags, ...profile.customBlacklist]
      : [...profile.blacklistTags];

    const response = await this.api.fetchDistractingChunks(
      gridStructure,
      url,
      whitelist,
      blacklist
    );

    if (response.success && response.data) {
      // Calculate total flagged count for the notification
      const totalFlaggedCount = response.data.reduce((total: number, gridInstruction: GridInstruction) => {
        const childIds = Object.values(gridInstruction)[0] || [];
        return total + childIds.length;
      }, 0);

      // Send the grid instructions in the format expected by the content script
      await this.tabManager.sendMessageToTab(tabId, {
        type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
        gridInstructions: response.data,
        totalFlaggedCount: totalFlaggedCount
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
    if (data.enabled) {
      // When enabling, send enable message to trigger re-analysis
      this.tabManager.sendMessageToAllTabs({ type: messageType });
    } else {
      // When disabling, include revive flag to restore hidden elements
      this.tabManager.sendMessageToAllTabs({ type: messageType, revive: true });
    }
  }

  private async getBlockStats(): Promise<BlockStats> {
    try {
      const result = await chrome.storage.local.get(['blockStats']);
      if (result.blockStats) {
        return result.blockStats;
      }
      // Return default stats if none exist
      return {
        dailyStats: {},
        totalBlocked: 0
      };
    } catch (error) {
      console.error('Failed to get block stats:', error);
      return {
        dailyStats: {},
        totalBlocked: 0
      };
    }
  }

  private async updateBlockStats(count: number): Promise<void> {
    if (count <= 0) return;
    
    try {
      const stats = await this.getBlockStats();
      const today = new Date().toISOString().split('T')[0];
      
      // Update daily stats
      if (!stats.dailyStats[today]) {
        stats.dailyStats[today] = 0;
      }
      stats.dailyStats[today] += count;
      
      // Update total
      stats.totalBlocked += count;
      
      // Clean up old daily stats (keep only last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const cutoffDate = thirtyDaysAgo.toISOString().split('T')[0];
      
      Object.keys(stats.dailyStats).forEach(date => {
        if (date < cutoffDate) {
          delete stats.dailyStats[date];
        }
      });
      
      // Save updated stats
      await chrome.storage.local.set({ blockStats: stats });
    } catch (error) {
      console.error('Failed to update block stats:', error);
    }
  }

  private async checkVersionAndRedirect(): Promise<void> {
    try {
      console.log('Checking extension version...');
      
      // Get current version from manifest
      const manifest = chrome.runtime.getManifest();
      const currentVersion = manifest.version;
      console.log('Current manifest version:', currentVersion);
      
      // Get stored version from chrome.storage.local
      const result = await chrome.storage.local.get([STORAGE_KEYS.VERSION]);
      const storedVersion = result[STORAGE_KEYS.VERSION];
      console.log('Stored version:', storedVersion || 'None');
      
      // Check if version needs update
      if (!storedVersion || storedVersion !== currentVersion) {
        console.log('Version update detected. Redirecting to update page...');
        
        // Update stored version
        await chrome.storage.local.set({ [STORAGE_KEYS.VERSION]: currentVersion });
        
        // Open update page in new tab
        const updateUrl = `https://topazblock.com/update/v${currentVersion}`;
        await chrome.tabs.create({ url: updateUrl });
        
        console.log('Update redirect completed:', updateUrl);
      } else {
        console.log('Version is up to date. No redirect needed.');
      }
    } catch (error) {
      console.error('Failed to check version and redirect:', error);
    }
  }
}