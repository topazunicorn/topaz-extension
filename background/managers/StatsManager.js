// Constants and logger are now globally available from previous scripts

/**
 * StatsManager - Manages content blocking statistics
 */
class StatsManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.logger = createLogger('StatsManager');
  }

  /**
   * Update blocked content statistics
   */
  async updateStats(blockedCount, currentUrl) {
    if (!currentUrl || blockedCount <= 0) {
      this.logger.debug('Invalid stats update', { blockedCount, currentUrl });
      return;
    }

    try {
      const url = new URL(currentUrl);
      const hostname = url.hostname.replace(/^www\./, '');

      // Update site-specific stats
      const siteStats = await this.updateSiteStats(hostname, blockedCount);
      
      // Update global stats
      const globalStats = await this.updateGlobalStats(blockedCount);

      // Emit stats updated event
      this.eventBus.emit(EVENTS.STATS_UPDATED, {
        site: siteStats,
        global: globalStats,
        blockedCount,
        hostname
      });

      this.logger.info(`Stats updated: ${blockedCount} items blocked on ${hostname}`);
    } catch (error) {
      this.logger.error('Failed to update stats', error);
    }
  }

  /**
   * Update site-specific statistics
   */
  async updateSiteStats(hostname, blockedCount) {
    const siteStorageKey = `${STORAGE_KEYS.SITE_STATS_PREFIX}${hostname}`;
    
    try {
      const result = await chrome.storage.local.get([siteStorageKey]);
      
      const siteStats = result[siteStorageKey] || {
        blockedToday: 0,
        blockedTotal: 0,
        hostname: hostname,
        firstSeen: new Date().toISOString()
      };

      // Update stats
      siteStats.blockedToday += blockedCount;
      siteStats.blockedTotal += blockedCount;
      siteStats.lastActivity = new Date().toISOString();

      // Check if we need to reset daily stats
      if (this.isNewDay(siteStats.lastActivity)) {
        siteStats.blockedToday = blockedCount;
        siteStats.lastReset = new Date().toISOString();
      }

      // Save updated stats
      await chrome.storage.local.set({ [siteStorageKey]: siteStats });
      
      return siteStats;
    } catch (error) {
      this.logger.error('Failed to update site stats', error);
      throw error;
    }
  }

  /**
   * Update global statistics
   */
  async updateGlobalStats(blockedCount) {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.GLOBAL_STATS]);
      
      const globalStats = result[STORAGE_KEYS.GLOBAL_STATS] || {
        totalBlocked: 0,
        totalBlockedToday: 0,
        sitesFiltered: 0,
        installDate: new Date().toISOString()
      };

      // Update stats
      globalStats.totalBlocked += blockedCount;
      globalStats.totalBlockedToday += blockedCount;
      globalStats.lastActivity = new Date().toISOString();

      // Check if we need to reset daily stats
      if (this.isNewDay(globalStats.lastActivity)) {
        globalStats.totalBlockedToday = blockedCount;
        globalStats.lastReset = new Date().toISOString();
      }

      // Save updated stats
      await chrome.storage.local.set({ [STORAGE_KEYS.GLOBAL_STATS]: globalStats });
      
      return globalStats;
    } catch (error) {
      this.logger.error('Failed to update global stats', error);
      throw error;
    }
  }

  /**
   * Get statistics for a specific site
   */
  async getSiteStats(hostname) {
    const siteStorageKey = `${STORAGE_KEYS.SITE_STATS_PREFIX}${hostname}`;
    
    try {
      const result = await chrome.storage.local.get([siteStorageKey]);
      return result[siteStorageKey] || null;
    } catch (error) {
      this.logger.error('Failed to get site stats', error);
      return null;
    }
  }

  /**
   * Get global statistics
   */
  async getGlobalStats() {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.GLOBAL_STATS]);
      return result[STORAGE_KEYS.GLOBAL_STATS] || null;
    } catch (error) {
      this.logger.error('Failed to get global stats', error);
      return null;
    }
  }

  /**
   * Get all site statistics
   */
  async getAllSiteStats() {
    try {
      const allData = await chrome.storage.local.get();
      const siteStats = {};
      
      Object.keys(allData).forEach(key => {
        if (key.startsWith(STORAGE_KEYS.SITE_STATS_PREFIX)) {
          const hostname = key.replace(STORAGE_KEYS.SITE_STATS_PREFIX, '');
          siteStats[hostname] = allData[key];
        }
      });
      
      return siteStats;
    } catch (error) {
      this.logger.error('Failed to get all site stats', error);
      return {};
    }
  }

  /**
   * Reset daily statistics
   */
  async resetDailyStats() {
    try {
      const allData = await chrome.storage.local.get();
      const updates = {};
      
      // Reset site daily stats
      Object.keys(allData).forEach(key => {
        if (key.startsWith(STORAGE_KEYS.SITE_STATS_PREFIX)) {
          const stats = allData[key];
          stats.blockedToday = 0;
          stats.lastReset = new Date().toISOString();
          updates[key] = stats;
        }
      });
      
      // Reset global daily stats
      if (allData[STORAGE_KEYS.GLOBAL_STATS]) {
        const globalStats = allData[STORAGE_KEYS.GLOBAL_STATS];
        globalStats.totalBlockedToday = 0;
        globalStats.lastReset = new Date().toISOString();
        updates[STORAGE_KEYS.GLOBAL_STATS] = globalStats;
      }
      
      await chrome.storage.local.set(updates);
      this.logger.info('Daily stats reset completed');
    } catch (error) {
      this.logger.error('Failed to reset daily stats', error);
    }
  }

  /**
   * Clear all statistics
   */
  async clearAllStats() {
    try {
      const allData = await chrome.storage.local.get();
      const keysToRemove = [];
      
      Object.keys(allData).forEach(key => {
        if (key.startsWith(STORAGE_KEYS.SITE_STATS_PREFIX) || 
            key === STORAGE_KEYS.GLOBAL_STATS) {
          keysToRemove.push(key);
        }
      });
      
      await chrome.storage.local.remove(keysToRemove);
      this.logger.info('All stats cleared');
    } catch (error) {
      this.logger.error('Failed to clear all stats', error);
    }
  }

  /**
   * Check if a new day has started
   */
  isNewDay(lastActivityISO) {
    if (!lastActivityISO) return true;
    
    const lastActivity = new Date(lastActivityISO);
    const now = new Date();
    
    return lastActivity.getDate() !== now.getDate() ||
           lastActivity.getMonth() !== now.getMonth() ||
           lastActivity.getFullYear() !== now.getFullYear();
  }

  /**
   * Get statistics summary
   */
  async getStatsSummary() {
    try {
      const globalStats = await this.getGlobalStats();
      const siteStats = await this.getAllSiteStats();
      
      const summary = {
        global: globalStats || {
          totalBlocked: 0,
          totalBlockedToday: 0
        },
        topSites: this.getTopSites(siteStats, 5),
        totalSites: Object.keys(siteStats).length,
        lastActivity: globalStats?.lastActivity || null
      };
      
      return summary;
    } catch (error) {
      this.logger.error('Failed to get stats summary', error);
      return null;
    }
  }

  /**
   * Get top sites by blocked count
   */
  getTopSites(siteStats, limit = 5) {
    return Object.entries(siteStats)
      .map(([hostname, stats]) => ({
        hostname,
        blockedTotal: stats.blockedTotal || 0,
        blockedToday: stats.blockedToday || 0
      }))
      .sort((a, b) => b.blockedTotal - a.blockedTotal)
      .slice(0, limit);
  }
}

// Make StatsManager globally available for Firefox compatibility
window.StatsManager = StatsManager;