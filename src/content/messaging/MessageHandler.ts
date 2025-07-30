// src/content/messaging/MessageHandler.ts

import { ChromeMessage, MessageResponse } from '../../shared/types/messaging';
import { MESSAGE_TYPES } from '../../shared/constants';

/**
 * Handles all message communication for the content script,
 * both sending messages to the background and receiving commands from it.
 */
export class MessageHandler {
  // A property to hold a callback function from the controller
  public onHideGridChildren?: (elementIds: string[]) => void;
  public onToggleExtension?: (data: { enabled: boolean }) => void;

  constructor() {
    this.setupMessageListener();
  }

  /**
   * Sends the packaged grid structure to the background script for analysis.
   */
  public async sendGridForAnalysis(gridStructure: any): Promise<MessageResponse | null> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
        gridStructure,
      });
      return response;
    } catch (error) {
      // This can happen if the background script is not ready, which is normal on install/update.
      console.warn("Could not send grid for analysis. Background may not be ready.", error);
      return null;
    }
  }
  
  /**
   * Listens for incoming commands from the background script.
   */
  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message: ChromeMessage, sender, sendResponse) => {
      switch (message.type) {
        case MESSAGE_TYPES.HIDE_GRID_CHILDREN:
          if (this.onHideGridChildren && Array.isArray(message.elementIds)) {
            this.onHideGridChildren(message.elementIds);
          }
          break;
        case MESSAGE_TYPES.ENABLE:
          if (this.onToggleExtension) {
            this.onToggleExtension({ enabled: true });
          }
          break;
        case MESSAGE_TYPES.DISABLE:
          if (this.onToggleExtension) {
            this.onToggleExtension({ enabled: false });
          }
          break;
      }
      // Return true to indicate you might send a response asynchronously (good practice)
      return true;
    });
  }
}