import { EventBus } from '../core/EventBus';
import { MESSAGE_TYPES, EVENTS } from '../../shared/constants';
import { MessageResponse } from '../../shared/types/messaging';
import {
  ContentMessageResponse,
  EnableMessage,
  DisableMessage,
  ErrorMessage,
  HideGridChildrenMessage,
  UnhideElementMessage,
  RestoreAllElementsMessage,
  GetHiddenElementsMessage,
  UrlChangedMessage
} from '../../shared/types/content';

interface MessageEventData<T = any> {
  sendResponse: (response: ContentMessageResponse) => void;
  [key: string]: any;
}

/**
 * Handles Chrome extension messaging
 */
export class MessageHandler {
  private eventBus: EventBus;
  private messageListenerSetup: boolean = false;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    
    // Bind methods
    this.handleMessage = this.handleMessage.bind(this);
  }

  setupMessageListener(): void {
    if (this.messageListenerSetup) {
      return;
    }

    chrome.runtime.onMessage.addListener(this.handleMessage);
    this.messageListenerSetup = true;
  }

  private handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: any) => void
  ): boolean {
    switch (message.type) {
      case MESSAGE_TYPES.DISABLE:
        this.handleDisable(message as DisableMessage, sendResponse);
        break;
      case MESSAGE_TYPES.ENABLE:
        this.handleEnable(message as EnableMessage, sendResponse);
        break;
      case MESSAGE_TYPES.ERROR:
        this.handleError(message as ErrorMessage, sendResponse);
        break;
      case MESSAGE_TYPES.HIDE_GRID_CHILDREN:
        this.handleHideGridChildren(message as HideGridChildrenMessage, sendResponse);
        break;
      case MESSAGE_TYPES.STOP_OBSERVING:
        this.handleStopObserving(sendResponse);
        break;
      case MESSAGE_TYPES.UNHIDE_ELEMENT:
        this.handleUnhideElement(message as UnhideElementMessage, sendResponse);
        break;
      case MESSAGE_TYPES.RESTORE_ALL_ELEMENTS:
        this.handleRestoreAllElements(sendResponse);
        break;
      case MESSAGE_TYPES.GET_HIDDEN_ELEMENTS:
        this.handleGetHiddenElements(sendResponse);
        break;
      case MESSAGE_TYPES.URL_CHANGED:
        this.handleUrlChanged(message as UrlChangedMessage, sendResponse);
        break;
      default:
        sendResponse(this.createResponse(false, `Unknown message type: ${message.type}`));
    }

    // Keep channel open for async responses
    return true;
  }

  /**
   * Handle DISABLE message
   */
  private handleDisable(message: DisableMessage, sendResponse: (response: ContentMessageResponse) => void): void {
    const revive = message.revive !== undefined ? message.revive : true;
    this.eventBus.emit('message:disable', { revive, sendResponse });
  }

  /**
   * Handle ENABLE message
   */
  private handleEnable(message: EnableMessage, sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:enable', { 
      config: message.config, 
      sendResponse 
    });
  }

  /**
   * Handle ERROR message
   */
  private handleError(message: ErrorMessage, sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:error', { 
      errorMessage: message.errorMessage,
      errorType: message.errorType || 'general',
      sendResponse 
    });
  }

  /**
   * Handle HIDE_GRID_CHILDREN message
   */
  private handleHideGridChildren(message: HideGridChildrenMessage, sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:hide-grid-children', { 
      gridInstructions: message.gridInstructions,
      totalFlaggedCount: message.totalFlaggedCount,
      sendResponse 
    });
  }

  private handleStopObserving(sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:stop-observing', { sendResponse });
  }

  private handleUnhideElement(message: UnhideElementMessage, sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:unhide-element', { 
      elementId: message.elementId, 
      sendResponse 
    });
  }

  /**
   * Handle RESTORE_ALL_ELEMENTS message
   */
  private handleRestoreAllElements(sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:restore-all-elements', { sendResponse });
  }

  /**
   * Handle GET_HIDDEN_ELEMENTS message
   */
  private handleGetHiddenElements(sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:get-hidden-elements', { sendResponse });
  }

  private handleUrlChanged(message: UrlChangedMessage, sendResponse: (response: ContentMessageResponse) => void): void {
    this.eventBus.emit('message:url-changed', { 
      url: message.url, 
      sendResponse 
    });
  }

  async sendMessageToBackground(message: any): Promise<MessageResponse> {
    return new Promise((resolve, reject) => {
      if (!chrome.runtime || !chrome.runtime.sendMessage) {
        reject(new Error('Chrome runtime not available'));
        return;
      }

      chrome.runtime.sendMessage(message, (response: MessageResponse) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(response);
        }
      });

      // Emit message sent event
      this.eventBus.emit(EVENTS.MESSAGE_SENT, { message });
    });
  }

  createResponse(success: boolean, message: string = '', extraData: Partial<ContentMessageResponse> = {}): ContentMessageResponse {
    return {
      success,
      message,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      ...extraData
    };
  }

  /**
   * Remove message listener
   */
  removeMessageListener(): void {
    if (this.messageListenerSetup) {
      chrome.runtime.onMessage.removeListener(this.handleMessage);
      this.messageListenerSetup = false;
    }
  }

  /**
   * Destroy message handler
   */
  destroy(): void {
    this.removeMessageListener();
  }
}