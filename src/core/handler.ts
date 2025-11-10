import type { SMSAgentConfig, TwilioWebhookBody } from './types';
import { TwilioWebhookSchema } from './types';
import { getChatHistory, saveMessage } from '../database/queries';
import { validateTwilioSignature, parseFormData, createTwiMLResponse } from '../providers/twilio';

/**
 * Core Fetch API-based handler for Twilio webhooks
 * This is framework-agnostic and can be adapted to any platform
 */
export function createHandler<TDatabase = any>(
  config: SMSAgentConfig<TDatabase>
) {
  return async (request: Request): Promise<Response> => {
    try {
      // Only accept POST requests
      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 });
      }

      // Parse the form data from Twilio
      const formData = await parseFormData(request);

      // Validate the request signature
      const twilioSignature = request.headers.get('x-twilio-signature');
      if (!twilioSignature) {
        return new Response('Missing Twilio signature', { status: 401 });
      }

      const url = request.url;
      const isValid = validateTwilioSignature(
        config.twilio.authToken,
        twilioSignature,
        url,
        formData
      );

      if (!isValid) {
        return new Response('Invalid Twilio signature', { status: 401 });
      }

      // Parse and validate the webhook body
      const webhookData = TwilioWebhookSchema.parse(formData);

      // Extract phone number and message
      const phoneNumber = webhookData.From;
      const userMessage = webhookData.Body;

      // Save user message to database
      await saveMessage(config.database, phoneNumber, userMessage, 'user');

      // Get full conversation history
      const conversationHistory = await getChatHistory(config.database, phoneNumber);

      // Call the user's onText callback with the conversation history
      const aiResponse = await config.onText(conversationHistory);

      // Save AI response to database
      await saveMessage(config.database, phoneNumber, aiResponse, 'assistant');

      // Return TwiML response
      const twiml = createTwiMLResponse(aiResponse);
      return new Response(twiml, {
        status: 200,
        headers: {
          'Content-Type': 'text/xml',
        },
      });
    } catch (error) {
      console.error('Error handling SMS webhook:', error);

      // Return a generic error response in TwiML format
      const errorTwiml = createTwiMLResponse('Sorry, something went wrong. Please try again later.');
      return new Response(errorTwiml, {
        status: 500,
        headers: {
          'Content-Type': 'text/xml',
        },
      });
    }
  };
}
