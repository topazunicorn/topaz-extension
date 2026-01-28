/* global MESSAGE_TYPES */
/* eslint-disable no-console */
/**
 * Coordinates analysis requests to the background script
 * Manages analysis timeouts and determines when analysis is required
 * @class
 */
// eslint-disable-next-line no-unused-vars
class AnalysisCoordinator {
  /**
   * Create an AnalysisCoordinator instance
   * @param {MessageHandler} messageHandler - Message handler for communication with background
   * @param {ElementEffects} elementEffects - Element effects manager for clearing blurs
   * @param {number} [analysisTimeout=15000] - Timeout duration in milliseconds
   */
  constructor(messageHandler, elementEffects, analysisTimeout = 15000) {
    this.messageHandler = messageHandler;
    this.elementEffects = elementEffects;
    this.analysisTimeoutDuration = analysisTimeout;
    this.analysisTimeoutId = null;
    this.isDisabled = false;
  }

  /**
   * Check if analysis is required from the background script
   * @returns {Promise<boolean>} True if analysis is required
   */
  async checkAnalysisRequired() {
    console.log('🔍 [TOPAZ DEBUG] checkAnalysisRequired() called');
    try {
      console.log('🔍 [TOPAZ DEBUG] Sending CHECK_ANALYSIS_REQUIRED message to background');
      const response = await this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CHECK_ANALYSIS_REQUIRED,
        gridStructure: null,
      });

      console.log('🔍 [TOPAZ DEBUG] Background response for CHECK_ANALYSIS_REQUIRED:', response);
      return response.analysisRequired;
    } catch (error) {
      console.log('🔍 [TOPAZ DEBUG] Error in checkAnalysisRequired, defaulting to true:', error);
      // If check fails, assume analysis is required and continue
      return true;
    }
  }

  /**
   * Send grid structure to background for analysis
   * Sets a timeout to clear blurs if no response is received
   * @param {Object} gridStructure - Grid structure data to analyze
   * @param {Function} autoCollapseCallback - Optional callback to execute before sending
   * @returns {Promise<void>}
   */
  async sendGridStructureForAnalysis(gridStructure, autoCollapseCallback = null) {
    if (this.isDisabled || !gridStructure || gridStructure.totalGrids === 0) {
      return;
    }

    this.clearAnalysisTimeout();

    if (autoCollapseCallback) {
      await autoCollapseCallback();
    }

    // Set timeout to clear blurs if analysis takes too long
    this.analysisTimeoutId = setTimeout(() => {
      if (!this.isDisabled) {
        this.elementEffects.clearAllBlurs();
      }
      this.analysisTimeoutId = null;
    }, this.analysisTimeoutDuration);

    // Send analysis request to background (fire and forget)
    this.messageHandler
      .sendMessageToBackground({
        type: MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
        gridStructure: gridStructure,
      })
      .catch((error) => {
        console.warn(
          '[AnalysisCoordinator] Analysis request failed (non-critical):',
          error.message
        );
      });
  }

  /**
   * Clear the analysis timeout if it exists
   */
  clearAnalysisTimeout() {
    if (this.analysisTimeoutId) {
      clearTimeout(this.analysisTimeoutId);
      this.analysisTimeoutId = null;
    }
  }

  /**
   * Set disabled state
   * @param {boolean} disabled - Whether analysis is disabled
   */
  setDisabled(disabled) {
    this.isDisabled = disabled;
    if (disabled) {
      this.clearAnalysisTimeout();
    }
  }

  /**
   * Get disabled state
   * @returns {boolean} Whether analysis is disabled
   */
  getDisabled() {
    return this.isDisabled;
  }
}
