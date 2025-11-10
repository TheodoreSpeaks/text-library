# @text-library/sms-agent

A framework-agnostic TypeScript library for connecting SMS to AI agents via Twilio. Inspired by Better Auth's design philosophy.

## Features

- 🚀 **Framework-agnostic** - Works with Express, Fastify, and any Node.js framework
- 🗄️ **Database-agnostic** - Uses Drizzle ORM (supports PostgreSQL, MySQL, SQLite, and more)
- 🔒 **Secure** - Built-in Twilio webhook validation
- 💬 **Conversation history** - Automatically stores and retrieves chat history
- 📱 **TypeScript-first** - Fully typed API for excellent DX
- ⚡ **Simple API** - Just define your `onText` callback and go

## Installation

```bash
npm install @text-library/sms-agent drizzle-orm
```

## Quick Start

### 1. Initialize your project

```bash
npx @text-library/sms-agent init
```

This will:
- Prompt you to select a database (PostgreSQL, MySQL, or SQLite)
- Generate Drizzle schema file (`drizzle/schema.ts`)
- Generate Drizzle config (`drizzle.config.ts`)
- Create an example usage file (`sms-agent-example.ts`)

### 2. Install database driver

```bash
# PostgreSQL
npm install postgres

# MySQL
npm install mysql2

# SQLite
npm install better-sqlite3
```

### 3. Set up environment variables

Create a `.env` file:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
TWILIO_ACCOUNT_SID="your-account-sid"
TWILIO_AUTH_TOKEN="your-auth-token"
TWILIO_PHONE_NUMBER="+1234567890"
```

### 4. Run Drizzle migrations

```bash
npx drizzle-kit generate
npx drizzle-kit migrate
```

### 5. Create your SMS agent

```typescript
import express from 'express';
import { SMSAgent, toNodeHandler } from '@text-library/sms-agent';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// Initialize database
const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

// Create SMS agent
const smsAgent = new SMSAgent({
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID!,
    authToken: process.env.TWILIO_AUTH_TOKEN!,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER!,
  },
  database: db,
  onText: async (messages) => {
    // messages contains full conversation history
    const latestMessage = messages[messages.length - 1];

    // Call your AI here (OpenAI, Anthropic, etc.)
    const response = await callYourAI(messages);

    return response;
  },
});

// Express
const app = express();
app.post('/webhook/sms', toNodeHandler(smsAgent));

app.listen(3000, () => {
  console.log('Server running on port 3000');
  console.log(smsAgent.getSetupInstructions('http://your-domain.com'));
});
```

## Framework Examples

### Express

```typescript
import express from 'express';
import { toNodeHandler } from '@text-library/sms-agent';

const app = express();
app.post('/webhook/sms', toNodeHandler(smsAgent));
```

### Fastify

```typescript
import Fastify from 'fastify';
import { toNodeHandler } from '@text-library/sms-agent';

const fastify = Fastify();

fastify.post('/webhook/sms', (req, res) => {
  return toNodeHandler(smsAgent)(req.raw, res.raw);
});
```

### Any Node.js Server

```typescript
import { createServer } from 'http';
import { toNodeHandler } from '@text-library/sms-agent';

const handler = toNodeHandler(smsAgent);

createServer((req, res) => {
  if (req.url === '/webhook/sms' && req.method === 'POST') {
    handler(req, res);
  }
}).listen(3000);
```

## Database Examples

### PostgreSQL

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);
```

### MySQL

```typescript
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';

const pool = mysql.createPool(process.env.DATABASE_URL!);
const db = drizzle(pool);
```

### SQLite

```typescript
import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';

const sqlite = new Database('./local.db');
const db = drizzle(sqlite);
```

## API Reference

### `SMSAgent`

The main client class.

```typescript
const smsAgent = new SMSAgent({
  twilio: {
    accountSid: string;
    authToken: string;
    phoneNumber: string;
  },
  database: DrizzleDB; // Any Drizzle database instance
  onText: (messages: Message[]) => Promise<string> | string;
  webhookPath?: string; // Optional, defaults to '/webhook/sms'
});
```

### `Message`

Type definition for a message in the conversation.

```typescript
interface Message {
  id: string;
  phoneNumber: string;
  message: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}
```

### `toNodeHandler`

Adapter that converts the SMS agent to a Node.js request handler.

```typescript
function toNodeHandler(agent: SMSAgent): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
```

## Twilio Setup

After starting your server, configure your Twilio webhook:

1. Go to [Twilio Console](https://console.twilio.com)
2. Navigate to Phone Numbers → Manage → Active Numbers
3. Select your phone number
4. Under "Messaging Configuration" → "A MESSAGE COMES IN":
   - Set webhook URL to: `https://your-domain.com/webhook/sms`
   - Set HTTP method to: `POST`
5. Save

You can also call `smsAgent.getSetupInstructions('https://your-domain.com')` to get these instructions.

## Example: OpenAI Integration

```typescript
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const smsAgent = new SMSAgent({
  // ... config
  onText: async (messages) => {
    const chatMessages = messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.message,
    }));

    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: chatMessages,
    });

    return completion.choices[0].message.content || 'Sorry, I could not generate a response.';
  },
});
```

## Example: Anthropic Integration

```typescript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const smsAgent = new SMSAgent({
  // ... config
  onText: async (messages) => {
    const chatMessages = messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.message,
    }));

    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: chatMessages,
    });

    return message.content[0].text;
  },
});
```

## Architecture

This library is designed following Better Auth's framework-agnostic pattern:

- **Core**: Built on Fetch API (Web Standard)
- **Adapters**: `toNodeHandler` for Node.js frameworks
- **Database**: Drizzle ORM for database flexibility
- **Type-safe**: Full TypeScript support throughout

## License

MIT
