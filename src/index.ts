/**
 * @text-library/sms-agent
 * Framework-agnostic TypeScript library for connecting SMS to AI agents via Twilio
 */

// Core exports
export { SMSAgent } from './core/client';
export type {
  Message,
  MessageRole,
  SMSAgentConfig,
  TwilioConfig,
  TwilioWebhookBody,
  SMSAgentResponse,
} from './core/types';

// Adapter exports
export { toNodeHandler } from './adapters/node';

// Database exports
export { chatHistory } from './database/schema';
export type { ChatHistory, NewChatHistory } from './database/schema';
export { getChatHistory, saveMessage } from './database/queries';
