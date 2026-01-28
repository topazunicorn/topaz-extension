/* global MESSAGE_TYPES */
/**
 * Handles hiding and unhiding of elements
 * Coordinates between ElementEffects, NotificationManager, and MessageHandler
 * @class
 */
// eslint-disable-next-line no-unused-vars
class HidingStrategy {
  /**
   * Create a HidingStrategy instance
   * @param {ElementEffects} elementEffects - Element effects manager
   * @param {NotificationManager} notificationManager - Notification manager
   * @param {MessageHandler} messageHandler - Message handler for background communication
   * @param {ConfigManager} configManager - Config manager for getting hiding method
   */
  constructor(elementEffects, notificationManager, messageHandler, configManager) {
    this.elementEffects = elementEffects;
    this.notificationManager = notificationManager;
    this.messageHandler = messageHandler;
    this.configManager = configManager;
  }

  /**
   * Hide elements and update counters
   * @param {{id: string, element: HTMLElement}[]} elementsToHide - Elements to hide
   * @param {boolean} [showNotification=true] - Whether to show notification toast
   * @param {MessageType} [messageType] - Message type to send to background
   * @returns {Promise<number>} Number of elements hidden
   */
  async hideElements(
    elementsToHide,
    showNotification = true,
    messageType = MESSAGE_TYPES.CONTENT_BLOCKED
  ) {
    if (!elementsToHide || elementsToHide.length === 0) {
      return 0;
    }

    const hidingMethod = this.configManager.getHidingMethod();
    const hiddenCount = this.elementEffects.hideElements(elementsToHide, hidingMethod);

    if (hiddenCount > 0) {
      if (showNotification) {
        this.notificationManager.incrementBlockedCount(hiddenCount);
      }

      this.messageHandler.sendMessageToBackground({
        type: messageType,
        blockedCount: hiddenCount,
        currentUrl: window.location.href,
      });
    }

    return hiddenCount;
  }

  /**
   * Hide elements by CSS selectors
   * @param {Array<string>} selectors - CSS selectors
   * @param {boolean} showNotification - Whether to show notification toast
   * @returns {Promise<number>} Number of elements hidden
   */
  async hideElementsBySelectors(selectors, showNotification = true) {
    if (!selectors || selectors.length === 0) {
      return 0;
    }

    const hidingMethod = this.configManager.getHidingMethod();
    const hiddenCount = this.elementEffects.hideElementsBySelectors(selectors, hidingMethod);

    if (hiddenCount > 0) {
      if (showNotification) {
        this.notificationManager.incrementBlockedCount(hiddenCount);
      }

      this.messageHandler.sendMessageToBackground({
        type: MESSAGE_TYPES.CONTENT_BLOCKED,
        blockedCount: hiddenCount,
        currentUrl: window.location.href,
      });
    }

    return hiddenCount;
  }

  /**
   * Hide a single element if auto-delete conditions are met
   * @param {Object} child - Child element data
   * @param {Object} autoDeleteResult - Result from ContentFingerprint.shouldAutoDelete
   * @param {boolean} showNotification - Whether to show notification toast
   * @returns {Promise<number>} Number of elements hidden (0 or 1)
   */
  async hideIfAutoDelete(child, autoDeleteResult, showNotification = true) {
    if (!autoDeleteResult.shouldDelete) {
      return 0;
    }

    return await this.hideElements([{ id: child.id, element: child.element }], showNotification);
  }

  /**
   * Unhide elements
   * @param {Array<{id: string, element?: HTMLElement}>} elementsToUnhide - Elements to unhide
   * @returns {number} Number of elements unhidden
   */
  unhideElements(elementsToUnhide) {
    if (!elementsToUnhide || elementsToUnhide.length === 0) {
      return 0;
    }

    return this.elementEffects.unhideElements(elementsToUnhide);
  }

  /**
   * Restore all hidden elements
   * @returns {Promise<void>}
   */
  async restoreAllElements() {
    return await this.elementEffects.restoreAllElements();
  }

  /**
   * Clear all blurs
   */
  clearAllBlurs() {
    this.elementEffects.clearAllBlurs();
  }

  /**
   * Process hiding instructions from background analysis
   * @param {Array<Object>} gridInstructions - Grid instructions from analysis
   * @param {Object} gridManager - Grid manager instance
   * @param {boolean} showNotification - Whether to show notification toast
   * @returns {Promise<{elementsToHide: Array, markedCount: number}>}
   */
  async processHidingInstructions(gridInstructions, gridManager, showNotification = true) {
    const elementsToHide = [];

    for (const gridInstruction of gridInstructions) {
      const grid = gridManager.getGridById(gridInstruction.gridId);
      if (!grid) {
        continue;
      }

      for (const elementId of gridInstruction.elementsToHideIds) {
        const child = grid.children.find((c) => c.id === elementId);
        if (child && child.element) {
          elementsToHide.push({ id: child.id, element: child.element });
          child.isHidden = true;
        }
      }
    }

    const hiddenCount = await this.hideElements(
      elementsToHide,
      showNotification,
      MESSAGE_TYPES.GRID_CHILDREN_BLOCKED
    );

    return { elementsToHide, markedCount: hiddenCount };
  }
}
