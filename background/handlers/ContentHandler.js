// Constants and logger are now globally available from previous scripts

/**
 * ContentHandler - Handles content-related messages
 */
class ContentHandler {
  constructor(eventBus, stateManager, tabManager, statsManager) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.tabManager = tabManager;
    this.statsManager = statsManager;
    this.logger = createLogger('ContentHandler');
  }

  /**
   * Get all message handlers
   */
  getHandlers() {
    return {
      [MESSAGE_TYPES.CONTENT_BLOCKED]: this.handleContentBlocked.bind(this),
      [MESSAGE_TYPES.UNDO_BLOCK]: this.handleUndoBlock.bind(this),
      [MESSAGE_TYPES.EXTENSION_TOGGLED]: this.handleExtensionToggled.bind(this)
    };
  }

  /**
   * Handle content blocked message
   */
  async handleContentBlocked(message, sender) {
    this.logger.debug('Content blocked', {
      count: message.blockedCount,
      url: message.currentUrl
    });

    if (!message.blockedCount || !message.currentUrl) {
      throw new Error('Missing required data for stats update');
    }

    // Update statistics
    await this.statsManager.updateStats(message.blockedCount, message.currentUrl);

    return {
      message: 'Stats updated successfully'
    };
  }

  /**
   * Handle undo block message
   */
  async handleUndoBlock(message, sender) {
    this.logger.debug('Undo block requested', {
      elementId: message.elementId
    });

    if (!message.elementId) {
      throw new Error('Missing element ID');
    }

    try {
      // Get active tab
      const activeTab = await this.tabManager.getActiveTab();
      
      if (!activeTab) {
        throw new Error('No active tab found');
      }

      // Send unhide message to the tab
      const response = await this.tabManager.sendMessageToTab(activeTab.id, {
        type: MESSAGE_TYPES.UNHIDE_ELEMENT,
        elementId: message.elementId
      });

      this.logger.info('Element unhidden successfully', {
        tabId: activeTab.id,
        elementId: message.elementId
      });

      return {
        message: 'Element unhidden successfully',
        response
      };
    } catch (error) {
      this.logger.error('Failed to unhide element', error);
      throw new Error('Failed to unhide element: ' + error.message);
    }
  }

  /**
   * Handle extension toggled message
   */
  async handleExtensionToggled(message, sender) {
    this.logger.debug('Extension toggled', {
      enabled: message.enabled
    });

    if (message.enabled === undefined) {
      throw new Error('Missing enabled state');
    }

    // Update state
    await this.stateManager.setExtensionEnabled(message.enabled);

    // Send enable/disable message to all tabs
    const messageType = message.enabled ? MESSAGE_TYPES.ENABLE : MESSAGE_TYPES.DISABLE;
    await this.tabManager.sendMessageToAllTabs({ type: messageType });

    this.logger.info(`Extension ${message.enabled ? 'enabled' : 'disabled'} across all tabs`);

    return {
      message: `Extension ${message.enabled ? 'enabled' : 'disabled'}`,
      enabled: message.enabled
    };
  }
}

// Make ContentHandler globally available for Firefox compatibility
window.ContentHandler = ContentHandler;