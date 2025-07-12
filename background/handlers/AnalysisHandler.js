import { MESSAGE_TYPES, EVENTS } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';

/**
 * AnalysisHandler - Handles grid analysis messages
 */
class AnalysisHandler {
  constructor(eventBus, tabManager, api) {
    this.eventBus = eventBus;
    this.tabManager = tabManager;
    this.api = api;
    this.logger = createLogger('AnalysisHandler');
  }

  /**
   * Get all message handlers
   */
  getHandlers() {
    return {
      [MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE]: this.handleAnalyzeGridStructure.bind(this)
    };
  }

  /**
   * Handle analyze grid structure message
   */
  async handleAnalyzeGridStructure(message, sender) {
    this.logger.debug('Grid analysis requested', {
      tabId: sender.tab?.id,
      url: sender.tab?.url
    });

    // Validate message
    if (!message.gridStructure) {
      throw new Error('No grid structure provided');
    }
  
    if (!sender.tab?.id || !sender.tab?.url) {
      throw new Error('No tab information available');
    }

    this.eventBus.emit(EVENTS.GRID_ANALYSIS_REQUEST, {
      tabId: sender.tab.id,
      url: sender.tab.url,
      gridStructure: message.gridStructure
    });

    this.analyzeGridStructure(
      message.gridStructure,
      sender.tab.url,
      sender.tab.id
    );

    return {
      message: 'Grid structure sent for analysis'
    };
  }

  /**
   * Analyze grid structure and send results back to tab
   */
  async analyzeGridStructure(gridStructure, url, tabId) {
    try {
      this.logger.info('Analyzing grid structure', {
        tabId,
        url,
        gridCount: Array.isArray(gridStructure) ? gridStructure.length : 1
      });

      // COMMENTED OUT: Login functionality disabled
      // Check authentication before making API call
      // const authState = this.api.getAuthState();
      // if (!authState.isAuthenticated) {
      //   this.logger.warn('User not authenticated, skipping grid analysis', { tabId });
      //   
      //   // Emit analysis complete event with auth error
      //   this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
      //     tabId,
      //     url,
      //     success: false,
      //     error: 'User not authenticated'
      //   });
      //   return;
      // }

      // Call API to analyze grid structure
      const result = await this.api.fetchDistractingChunks(gridStructure, url);
      
      if (result.success && result.data && Array.isArray(result.data)) {
        this.logger.info('Grid analysis complete', {
          tabId,
          instructionCount: result.data.length
        });

        // Send results back to the tab
        await this.tabManager.sendMessageToTab(tabId, {
          type: MESSAGE_TYPES.HIDE_GRID_CHILDREN,
          gridInstructions: result.data
        });

        // Emit analysis complete event
        this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
          tabId,
          url,
          instructionCount: result.data.length,
          success: true
        });
      } else {
        this.logger.warn('Grid analysis returned no results', {
          tabId,
          success: result.success,
          error: result.error
        });

        // Emit analysis complete event with failure
        this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
          tabId,
          url,
          success: false,
          error: result.error || 'No results'
        });
      }
    } catch (error) {
      this.logger.error('Grid analysis failed', {
        tabId,
        error: error.message
      });

      // Emit analysis complete event with error
      this.eventBus.emit(EVENTS.GRID_ANALYSIS_COMPLETE, {
        tabId,
        url,
        success: false,
        error: error.message
      });
    }
  }
}

export default AnalysisHandler; 