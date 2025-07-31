// src/content/messaging/MessageHandler.ts

import { ChromeMessage, MessageResponse } from '../../shared/types/messaging';
import { MESSAGE_TYPES } from '../../shared/constants';
import { GridStructure } from '../../shared/types/content';

/**
 * Handles all message communication for the content script,
 * both sending messages to the background and receiving commands from it.
 */
export class MessageHandler {
  // These properties hold the callback functions from the controller.
  public onHideGridChildren?: (elementIds: string[]) => void;
  public onToggleExtension?: (data: { enabled: boolean }) => void;
  public onUrlChanged?: (url: string) => void;

  constructor() {
    this.setupMessageListener();
  }

  public async sendGridForAnalysis(gridStructure: GridStructure): Promise<MessageResponse | null> {
    try {
      return await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.ANALYZE_GRID_STRUCTURE,
        gridStructure,
      });
    } catch (error) {
      console.warn("Could not send grid for analysis. Background may not be ready.", error);
      return null;
    }
  }
  
  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message: ChromeMessage, sender, sendResponse) => {
      switch (message.type) {
        case MESSAGE_TYPES.HIDE_GRID_CHILDREN:
          if (this.onHideGridChildren && Array.isArray(message.elementIds)) {
            this.onHideGridChildren(message.elementIds);
          }
          break;
        case MESSAGE_TYPES.ENABLE:
          if (this.onToggleExtension) this.onToggleExtension({ enabled: true });
          break;
        case MESSAGE_TYPES.DISABLE:
          if (this.onToggleExtension) this.onToggleExtension({ enabled: false });
          break;
        case 'URL_CHANGED': // Matches the type from TabManager
           if (this.onUrlChanged && typeof message.url === 'string') {
             this.onUrlChanged(message.url);
           }
           break;
      }
      return true; // Keep channel open for potential async responses
    });
  }
}