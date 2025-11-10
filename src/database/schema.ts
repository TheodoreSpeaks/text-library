import { pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';

/**
 * Chat history table schema
 * Stores all SMS conversations between users and the AI agent
 */
export const chatHistory = pgTable('chat_history', {
  id: varchar('id', { length: 255 }).primaryKey(),
  phoneNumber: varchar('phone_number', { length: 20 }).notNull(),
  message: text('message').notNull(),
  role: varchar('role', { length: 10, enum: ['user', 'assistant'] }).notNull(),
  timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
});

export type ChatHistory = typeof chatHistory.$inferSelect;
export type NewChatHistory = typeof chatHistory.$inferInsert;
