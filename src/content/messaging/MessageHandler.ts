// @ts-nocheck - Chrome extension content script using global objects
/**
 * Handles Chrome extension messaging
 */

// EventBus interface for content scripts
interface EventBus {
  emit<T = any>(event: string, ...args: T[]): void;
}

// Event data interfaces
interface DisableEventData {
  revive: boolean;
  sendResponse: (response: MessageResponse) => void;
}

interface EnableEventData {
  config: any;
  sendResponse: (response: MessageResponse) => void;
}

interface ErrorEventData {
  errorMessage: string;
  errorType: string;
  sendResponse: (response: MessageResponse) => void;
}

interface HideGridChildrenEventData {
  gridInstructions: any;
  totalFlaggedCount: number;
  sendResponse: (response: MessageResponse) => void;
}

interface StopObservingEventData {
  sendResponse: (response: MessageResponse) => void;
}

interface UnhideElementEventData {
  elementId: string;
  sendResponse: (response: MessageResponse) => void;
}

interface RestoreAllElementsEventData {
  sendResponse: (response: MessageResponse) => void;
}

interface GetHiddenElementsEventData {
  sendResponse: (response: MessageResponse) => void;
}

interface UrlChangedEventData {
  url: string;
  sendResponse: (response: MessageResponse) => void;
}

interface MessageSentEventData {
  message: ChromeMessage;
}

class MessageHandler {
  private eventBus: EventBus;
  private messageListenerSetup: boolean = false;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    
    // Bind methods
    this.handleMessage = this.handleMessage.bind(this);
  }

  public setupMessageListener(): void {
    if (this.messageListenerSetup) {
      return;
    }

    chrome.runtime.onMessage.addListener(this.handleMessage);
    this.messageListenerSetup = true;
  }

  private handleMessage(
    message: ChromeMessage, 
    sender: chrome.runtime.MessageSender, 
    sendResponse: (response: MessageResponse) => void
  ): boolean {
    
    switch (message.type) {
      case window.TopazContent.MESSAGE_TYPES.DISABLE:
        this.handleDisable(message, sendResponse);
        break;
      case window.TopazContent.MESSAGE_TYPES.ENABLE:
        this.handleEnable(message, sendResponse);
        break;
      case window.TopazContent.MESSAGE_TYPES.ERROR:
        this.handleError(message, sendResponse);
        break;
      case window.TopazContent.MESSAGE_TYPES.HIDE_GRID_CHILDREN:
        this.handleHideGridChildren(message, sendResponse);
        break;
      case window.TopazContent.MESSAGE_TYPES.STOP_OBSERVING:
        this.handleStopObserving(message, sendResponse);
        break;
      case window.TopazContent.MESSAGE_TYPES.UNHIDE_ELEMENT:
        this.handleUnhideElement(message, sendResponse);
        break;
      case window.TopazContent.MESSAGE_TYPES.RESTORE_ALL_ELEMENTS:
        this.handleRestoreAllElements(message, sendResponse);
        break;
        
      case window.TopazContent.MESSAGE_TYPES.GET_HIDDEN_ELEMENTS:
        this.handleGetHiddenElements(message, sendResponse);
        break;
        
      case window.TopazContent.MESSAGE_TYPES.URL_CHANGED:
        this.handleUrlChanged(message, sendResponse);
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
  private handleDisable(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    console.log('[extension toggle debug] Content: Received DISABLE message, revive:', message.revive);
    
    const revive = message.revive !== undefined ? message.revive : true; // Default to true
    
    console.log('[extension toggle debug] Content: Emitting message:disable event');
    this.eventBus.emit('message:disable', { revive, sendResponse } as DisableEventData);
  }

  /**
   * Handle ENABLE message
   */
  private handleEnable(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    console.log('[extension toggle debug] Content: Received ENABLE message');
    
    console.log('[extension toggle debug] Content: Emitting message:enable event');
    this.eventBus.emit('message:enable', { 
      config: message.config, 
      sendResponse 
    } as EnableEventData);
  }

  /**
   * Handle ERROR message
   */
  private handleError(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:error', { 
      errorMessage: message.errorMessage || '',
      errorType: message.errorType || 'general',
      sendResponse 
    } as ErrorEventData);
    sendResponse(this.createResponse(true, 'Error message received'));
  }

  /**
   * Handle HIDE_GRID_CHILDREN message
   */
  private handleHideGridChildren(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:hide-grid-children', { 
      gridInstructions: message.gridInstructions,
      totalFlaggedCount: message.totalFlaggedCount || 0,
      sendResponse 
    } as HideGridChildrenEventData);
  }

  private handleStopObserving(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:stop-observing', { sendResponse } as StopObservingEventData);
  }

  private handleUnhideElement(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:unhide-element', { 
      elementId: message.elementId || '', 
      sendResponse 
    } as UnhideElementEventData);
  }

  /**
   * Handle RESTORE_ALL_ELEMENTS message
   */
  private handleRestoreAllElements(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:restore-all-elements', { sendResponse } as RestoreAllElementsEventData);
  }

  /**
   * Handle GET_HIDDEN_ELEMENTS message
   */
  private handleGetHiddenElements(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:get-hidden-elements', { sendResponse } as GetHiddenElementsEventData);
  }

  private handleUrlChanged(message: ChromeMessage, sendResponse: (response: MessageResponse) => void): void {
    this.eventBus.emit('message:url-changed', { 
      url: message.url || '', 
      sendResponse 
    } as UrlChangedEventData);
  }

  public sendMessageToBackground(message: ChromeMessage): Promise<MessageResponse> {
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
      this.eventBus.emit(window.TopazContent.EVENTS.MESSAGE_SENT, { message } as MessageSentEventData);
    });
  }

  createResponse(success: boolean, message: string = '', extraData: Record<string, any> = {}): MessageResponse {
    return {
      success: success,
      message: message,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      ...extraData
    };
  }

  /**
   * Remove message listener
   */
  public removeMessageListener(): void {
    if (this.messageListenerSetup) {
      chrome.runtime.onMessage.removeListener(this.handleMessage);
      this.messageListenerSetup = false;
    }
  }

  /**
   * Destroy message handler
   */
  public destroy(): void {
    this.removeMessageListener();
    // TypeScript: Cannot assign null to non-nullable property
    // this.eventBus = null;
  }
}

// Make MessageHandler available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.MessageHandler = MessageHandler;