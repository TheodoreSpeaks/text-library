import { z } from 'zod';

/**
 * Message role - either from the user or the AI assistant
 */
export type MessageRole = 'user' | 'assistant';

/**
 * A single message in the conversation
 */
export interface Message {
  id: string;
  phoneNumber: string;
  message: string;
  role: MessageRole;
  timestamp: Date;
}

/**
 * Twilio configuration
 */
export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
}

/**
 * SMS Agent configuration
 */
export interface SMSAgentConfig<TDatabase = any> {
  /**
   * Twilio credentials and phone number
   */
  twilio: TwilioConfig;

  /**
   * Drizzle database instance (any dialect)
   */
  database: TDatabase;

  /**
   * Callback function that receives conversation history and returns AI response
   * @param messages - Array of all messages in the conversation with this user
   * @returns The AI's text response to send back
   */
  onText: (messages: Message[]) => Promise<string> | string;

  /**
   * Optional webhook path (defaults to /webhook/sms)
   */
  webhookPath?: string;
}

/**
 * Twilio webhook request body schema
 */
export const TwilioWebhookSchema = z.object({
  MessageSid: z.string(),
  AccountSid: z.string(),
  From: z.string(),
  To: z.string(),
  Body: z.string(),
  NumMedia: z.string().optional(),
  FromCity: z.string().optional(),
  FromState: z.string().optional(),
  FromZip: z.string().optional(),
  FromCountry: z.string().optional(),
});

export type TwilioWebhookBody = z.infer<typeof TwilioWebhookSchema>;

/**
 * Response from the SMS agent handler
 */
export interface SMSAgentResponse {
  success: boolean;
  message?: string;
  error?: string;
}
