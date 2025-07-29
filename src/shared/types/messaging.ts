export interface ChromeMessage {
  type: string;
  [key: string]: any;
}
export interface MessageResponse {
  success: boolean;
  data?: any;
  error?: string;
}
export type MessageHandler = (
  message: any,
  sender: chrome.runtime.MessageSender,
) => Promise<MessageResponse> | MessageResponse;
