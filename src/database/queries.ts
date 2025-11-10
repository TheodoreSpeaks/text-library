import { eq, desc } from 'drizzle-orm';
import { chatHistory } from './schema';
import type { Message, MessageRole } from '../core/types';

/**
 * Get all messages for a specific phone number, ordered by timestamp (oldest first)
 */
export async function getChatHistory(db: any, phoneNumber: string): Promise<Message[]> {
  const results = await db
    .select()
    .from(chatHistory)
    .where(eq(chatHistory.phoneNumber, phoneNumber))
    .orderBy(chatHistory.timestamp);

  return results.map((row: any) => ({
    id: row.id,
    phoneNumber: row.phoneNumber,
    message: row.message,
    role: row.role as MessageRole,
    timestamp: row.timestamp,
  }));
}

/**
 * Save a new message to the chat history
 */
export async function saveMessage(
  db: any,
  phoneNumber: string,
  message: string,
  role: MessageRole
): Promise<Message> {
  const id = generateMessageId();
  const timestamp = new Date();

  await db.insert(chatHistory).values({
    id,
    phoneNumber,
    message,
    role,
    timestamp,
  });

  return {
    id,
    phoneNumber,
    message,
    role,
    timestamp,
  };
}

/**
 * Generate a unique message ID
 */
function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}
