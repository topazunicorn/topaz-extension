export class StatsManager {
  constructor(state, uiManager, storageManager) {
    this.state = state;
    this.uiManager = uiManager;
    this.storageManager = storageManager;
  }

  async refreshStats() {
    try {
      await this.storageManager.refreshStats();
      this.uiManager.updateStatsUI();
    } catch (error) {
      console.warn('Failed to refresh stats:', error);
      // Update UI with current values even if refresh failed
      this.uiManager.updateStatsUI();
    }
  }

  updateStatsFromMessage(message) {
    let updated = false;

    if (message.siteStats) {
      this.state.siteStats = { ...this.state.siteStats, ...message.siteStats };
      updated = true;
    }

    if (message.globalStats) {
      this.state.globalStats = { ...this.state.globalStats, ...message.globalStats };
      updated = true;
    }

    if (message.hostname) {
      this.state.currentHostname = message.hostname;
      updated = true;
    }

    if (message.blockedCount !== undefined) {
      this.state.siteStats.totalBlocked = message.blockedCount;
      updated = true;
    }

    if (message.totalBlocked !== undefined) {
      this.state.globalStats.totalBlocked = message.totalBlocked;
      updated = true;
    }

    if (updated) {
      this.uiManager.updateStatsUI();
    }
  }

  async loadInitialStats() {
    try {
      await Promise.all([
        this.storageManager.loadStatsFromStorage(),
        this.storageManager.getCurrentSiteStats()
      ]);
      this.uiManager.updateStatsUI();
    } catch (error) {
      console.error('Failed to load initial stats:', error);
      // Update UI with default values
      this.uiManager.updateStatsUI();
    }
  }
} 