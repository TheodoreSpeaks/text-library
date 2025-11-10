import type { IncomingMessage, ServerResponse } from 'http';
import type { SMSAgent } from '../core/client';

/**
 * Convert Node.js request to Fetch API Request
 */
async function nodeRequestToFetchRequest(req: IncomingMessage): Promise<Request> {
  // Get the protocol (http or https)
  const protocol = (req.socket as any).encrypted ? 'https' : 'http';

  // Get the host from headers
  const host = req.headers.host || 'localhost';

  // Construct the full URL
  const url = `${protocol}://${host}${req.url}`;

  // Read the body
  const body = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

  // Convert headers
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value) {
      if (Array.isArray(value)) {
        for (const v of value) {
          headers.append(key, v);
        }
      } else {
        headers.set(key, value);
      }
    }
  }

  // Create Fetch API Request
  return new Request(url, {
    method: req.method || 'GET',
    headers,
    body: body.length > 0 ? body : undefined,
  });
}

/**
 * Write Fetch API Response to Node.js ServerResponse
 */
async function writeFetchResponseToNode(
  fetchResponse: Response,
  res: ServerResponse
): Promise<void> {
  // Set status code
  res.statusCode = fetchResponse.status;

  // Set headers
  fetchResponse.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  // Write body
  if (fetchResponse.body) {
    const reader = fetchResponse.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
  }

  res.end();
}

/**
 * Adapter to convert SMS Agent handler to Node.js request handler
 * Works with Express, Fastify, and other Node.js frameworks
 *
 * @example Express
 * ```ts
 * app.post('/webhook/sms', toNodeHandler(smsAgent));
 * ```
 *
 * @example Fastify
 * ```ts
 * fastify.post('/webhook/sms', (req, res) => {
 *   return toNodeHandler(smsAgent)(req.raw, res.raw);
 * });
 * ```
 */
export function toNodeHandler(
  agent: SMSAgent
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      // Convert Node.js request to Fetch API Request
      const fetchRequest = await nodeRequestToFetchRequest(req);

      // Call the agent's handler
      const fetchResponse = await agent.handler(fetchRequest);

      // Write the response back to Node.js
      await writeFetchResponseToNode(fetchResponse, res);
    } catch (error) {
      console.error('Error in toNodeHandler:', error);

      // Send error response
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/xml');
      res.end(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>Sorry, something went wrong. Please try again later.</Message>
</Response>`);
    }
  };
}
