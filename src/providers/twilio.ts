import { createHmac } from 'crypto';

/**
 * Validate that a request actually came from Twilio
 * https://www.twilio.com/docs/usage/security#validating-requests
 */
export function validateTwilioSignature(
  authToken: string,
  twilioSignature: string,
  url: string,
  params: Record<string, string>
): boolean {
  // Create the signature
  const data = Object.keys(params)
    .sort()
    .reduce((acc, key) => acc + key + params[key], url);

  const hmac = createHmac('sha1', authToken);
  hmac.update(Buffer.from(data, 'utf-8'));
  const expectedSignature = hmac.digest('base64');

  return expectedSignature === twilioSignature;
}

/**
 * Parse form-urlencoded body from request
 */
export async function parseFormData(request: Request): Promise<Record<string, string>> {
  const contentType = request.headers.get('content-type');

  if (!contentType?.includes('application/x-www-form-urlencoded')) {
    throw new Error('Expected application/x-www-form-urlencoded content type');
  }

  const text = await request.text();
  const params: Record<string, string> = {};

  for (const pair of text.split('&')) {
    const [key, value] = pair.split('=');
    if (key && value) {
      params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
    }
  }

  return params;
}

/**
 * Create TwiML response for SMS
 */
export function createTwiMLResponse(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${escapeXml(message)}</Message>
</Response>`;
}

/**
 * Escape XML special characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
