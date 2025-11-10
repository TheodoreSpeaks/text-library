#!/usr/bin/env node

import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import * as readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function prompt(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function init() {
  console.log('📱 SMS Agent Initialization\n');

  // Ask which database they want to use
  console.log('Which database would you like to use?');
  console.log('1. PostgreSQL');
  console.log('2. MySQL');
  console.log('3. SQLite\n');

  const dbChoice = await prompt('Enter your choice (1-3): ');

  let dbDialect: 'pg' | 'mysql' | 'sqlite';
  let driverPackage: string;

  switch (dbChoice) {
    case '1':
      dbDialect = 'pg';
      driverPackage = 'postgres';
      break;
    case '2':
      dbDialect = 'mysql';
      driverPackage = 'mysql2';
      break;
    case '3':
      dbDialect = 'sqlite';
      driverPackage = 'better-sqlite3';
      break;
    default:
      console.error('Invalid choice. Defaulting to PostgreSQL.');
      dbDialect = 'pg';
      driverPackage = 'postgres';
  }

  console.log(`\n✅ Selected: ${dbDialect === 'pg' ? 'PostgreSQL' : dbDialect === 'mysql' ? 'MySQL' : 'SQLite'}\n`);

  // Create drizzle directory if it doesn't exist
  const drizzleDir = join(process.cwd(), 'drizzle');
  if (!existsSync(drizzleDir)) {
    mkdirSync(drizzleDir, { recursive: true });
  }

  // Generate schema file based on database choice
  const schemaContent = generateSchemaFile(dbDialect);
  const schemaPath = join(drizzleDir, 'schema.ts');
  writeFileSync(schemaPath, schemaContent);
  console.log(`✅ Created schema file: ${schemaPath}`);

  // Generate drizzle config
  const configContent = generateDrizzleConfig(dbDialect);
  const configPath = join(process.cwd(), 'drizzle.config.ts');
  writeFileSync(configPath, configContent);
  console.log(`✅ Created Drizzle config: ${configPath}`);

  // Generate example usage file
  const exampleContent = generateExampleFile(dbDialect, driverPackage);
  const examplePath = join(process.cwd(), 'sms-agent-example.ts');
  writeFileSync(examplePath, exampleContent);
  console.log(`✅ Created example file: ${examplePath}`);

  // Print next steps
  console.log('\n📋 Next Steps:\n');
  console.log(`1. Install the required database driver:`);
  console.log(`   npm install ${driverPackage}\n`);
  console.log('2. Set up your database connection string in .env:');
  console.log(`   DATABASE_URL="your-connection-string"\n`);
  console.log('3. Run Drizzle migrations:');
  console.log('   npx drizzle-kit generate');
  console.log('   npx drizzle-kit migrate\n');
  console.log('4. Check out the example file for usage:');
  console.log(`   ${examplePath}\n`);
  console.log('5. Configure your Twilio webhook URL in the Twilio Console');

  rl.close();
}

function generateSchemaFile(dbDialect: 'pg' | 'mysql' | 'sqlite'): string {
  if (dbDialect === 'pg') {
    return `import { pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';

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
`;
  } else if (dbDialect === 'mysql') {
    return `import { mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';

/**
 * Chat history table schema
 * Stores all SMS conversations between users and the AI agent
 */
export const chatHistory = mysqlTable('chat_history', {
  id: varchar('id', { length: 255 }).primaryKey(),
  phoneNumber: varchar('phone_number', { length: 20 }).notNull(),
  message: text('message').notNull(),
  role: varchar('role', { length: 10, enum: ['user', 'assistant'] }).notNull(),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
});

export type ChatHistory = typeof chatHistory.$inferSelect;
export type NewChatHistory = typeof chatHistory.$inferInsert;
`;
  } else {
    return `import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

/**
 * Chat history table schema
 * Stores all SMS conversations between users and the AI agent
 */
export const chatHistory = sqliteTable('chat_history', {
  id: text('id').primaryKey(),
  phoneNumber: text('phone_number').notNull(),
  message: text('message').notNull(),
  role: text('role', { enum: ['user', 'assistant'] }).notNull(),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export type ChatHistory = typeof chatHistory.$inferSelect;
export type NewChatHistory = typeof chatHistory.$inferInsert;
`;
  }
}

function generateDrizzleConfig(dbDialect: 'pg' | 'mysql' | 'sqlite'): string {
  const driverMap = {
    pg: 'pg',
    mysql: 'mysql2',
    sqlite: 'better-sqlite3',
  };

  return `import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './drizzle/schema.ts',
  out: './drizzle/migrations',
  dialect: '${dbDialect === 'pg' ? 'postgresql' : dbDialect === 'mysql' ? 'mysql' : 'sqlite'}',
  dbCredentials: ${
    dbDialect === 'sqlite'
      ? `{
    url: './local.db',
  }`
      : `{
    url: process.env.DATABASE_URL!,
  }`
  },
});
`;
}

function generateExampleFile(dbDialect: 'pg' | 'mysql' | 'sqlite', driverPackage: string): string {
  const importMap = {
    pg: `import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';`,
    mysql: `import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';`,
    sqlite: `import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';`,
  };

  const dbInitMap = {
    pg: `const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);`,
    mysql: `const pool = mysql.createPool(process.env.DATABASE_URL!);
const db = drizzle(pool);`,
    sqlite: `const sqlite = new Database('./local.db');
const db = drizzle(sqlite);`,
  };

  return `import express from 'express';
import { SMSAgent, toNodeHandler } from '@text-library/sms-agent';
${importMap[dbDialect]}

// Initialize database
${dbInitMap[dbDialect]}

// Create SMS agent
const smsAgent = new SMSAgent({
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID!,
    authToken: process.env.TWILIO_AUTH_TOKEN!,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER!,
  },
  database: db,
  onText: async (messages) => {
    // Get the latest user message
    const latestMessage = messages[messages.length - 1];

    // TODO: Replace this with your actual AI logic
    // Example: Call OpenAI, Anthropic, or your custom AI endpoint
    const response = \`You said: "\${latestMessage.message}". I received your message!\`;

    return response;
  },
});

// Create Express app
const app = express();

// Mount the SMS webhook handler
app.post('/webhook/sms', toNodeHandler(smsAgent));

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`🚀 Server running on port \${PORT}\`);
  console.log(\`\n\${smsAgent.getSetupInstructions(\`http://localhost:\${PORT}\`)}\`);
});
`;
}

// Run the init script
const command = process.argv[2];

if (command === 'init') {
  init().catch((error) => {
    console.error('Error during initialization:', error);
    process.exit(1);
  });
} else {
  console.log('Usage: npx @text-library/sms-agent init');
  process.exit(1);
}
