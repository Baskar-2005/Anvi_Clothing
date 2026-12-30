// Notification orchestration service.
// Never reports an email as DELIVERED unless a configured external provider explicitly confirms it.

import { db } from '../db/index.ts';
import { notifications } from '../db/schema.ts';

export interface NotificationInput {
  recipient: string;
  channel: 'DASHBOARD' | 'EMAIL' | 'WHATSAPP_FUTURE';
  type: string;
  subject: string;
  message: string;
  referenceId?: string;
}

export async function recordNotification(input: NotificationInput): Promise<void> {
  try {
    let status: 'RECORDED' | 'DELIVERED' | 'UNCONFIGURED' | 'FAILED' = 'RECORDED';
    let sentAt: Date | null = null;

    if (input.channel === 'EMAIL') {
      const emailProvider = (process.env['EMAIL_PROVIDER'] || 'none').toLowerCase();
      if (emailProvider === 'none' || !process.env['RESEND_API_KEY']) {
        status = 'UNCONFIGURED';
      } else {
        // Provider hook ready for Resend/SMTP activation when credentials are supplied.
        status = 'UNCONFIGURED';
      }
    } else if (input.channel === 'WHATSAPP_FUTURE') {
      status = 'UNCONFIGURED';
    } else {
      status = 'RECORDED';
      sentAt = new Date();
    }

    await db.insert(notifications).values({
      recipient: input.recipient,
      channel: input.channel,
      type: input.type,
      subject: input.subject,
      message: input.message,
      status,
      referenceId: input.referenceId ?? '',
      sentAt,
    });
  } catch (error) {
    console.error('Failed to record notification:', error);
  }
}
