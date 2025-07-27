/**
 * Message passing types for cross-context communication
 * Handles background ↔ content ↔ popup messaging
 */

export interface MessageResponse {
  success: boolean;
  error?: string;
  message?: string;
  [key: string]: any;
}

export type MessageHandler = (
  message: any, 
  sender: chrome.runtime.MessageSender
) => Promise<MessageResponse> | MessageResponse;