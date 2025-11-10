import type { SMSAgentConfig } from './types';
import { createHandler } from './handler';

/**
 * Main SMS Agent client
 * Framework-agnostic core that handles SMS webhooks from Twilio
 */
export class SMSAgent<TDatabase = any> {
  private config: SMSAgentConfig<TDatabase>;
  public handler: (request: Request) => Promise<Response>;

  constructor(config: SMSAgentConfig<TDatabase>) {
    this.config = config;
    this.handler = this.createHandler();
  }

  /**
   * Create the Fetch API handler
   */
  private createHandler() {
    return createHandler(this.config);
  }

  /**
   * Get the webhook URL path
   */
  get webhookPath(): string {
    return this.config.webhookPath || '/webhook/sms';
  }

  /**
   * Get setup instructions for the user
   */
  getSetupInstructions(baseUrl: string): string {
    const fullWebhookUrl = `${baseUrl}${this.webhookPath}`;

    return `
📱 SMS Agent Setup Instructions

1. Log in to your Twilio Console: https://console.twilio.com
2. Navigate to Phone Numbers → Manage → Active Numbers
3. Select your phone number: ${this.config.twilio.phoneNumber}
4. Scroll to "Messaging Configuration"
5. Under "A MESSAGE COMES IN":
   - Set Webhook URL to: ${fullWebhookUrl}
   - Set HTTP method to: POST
6. Click "Save"

Your SMS agent is now ready to receive messages!
    `.trim();
  }
}
