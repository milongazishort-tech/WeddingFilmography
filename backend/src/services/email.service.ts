import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { SiteSettings } from '../models/SiteSettings.model.js';
import { EmailLog } from '../models/ContactAndEmail.model.js';
import { logger } from '../utils/logger.js';
import { Types } from 'mongoose';

export interface ISendEmailOptions {
  bookingId?: Types.ObjectId | null;
  emailType: 'booking_received' | 'booking_confirmed' | 'booking_rejected' | 'admin_notification' | 'room_link';
  recipient: string;
  subject: string;
  html: string;
  attachment?: {
    filename: string;
    content: Buffer;
    contentType?: string;
  };
}

export class EmailService {
  /**
   * Dispatch transactional email with Resend API or SMTP fallback
   */
  public static async sendEmail(options: ISendEmailOptions): Promise<boolean> {
    const { bookingId, emailType, recipient, subject, html, attachment } = options;
    logger.info(`[Email Service] Attempting to send '${emailType}' email to ${recipient}...`);

    try {
      const settings = await SiteSettings.findOne();
      const smtpConfig = settings?.smtp_config;
      const fromEmail = smtpConfig?.from_email || 'bookings@weddingfilmography.com';
      const fromName = smtpConfig?.from_name || 'Wedding Filmography';
      const from = `${fromName} <${fromEmail}>`;

      // 1. Try Resend if configured
      const resendApiKey =
        (smtpConfig?.api_key && !smtpConfig.api_key.includes('placeholder') && !smtpConfig.api_key.includes('xxxx')
          ? smtpConfig.api_key
          : undefined) ||
        (process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('xxxx')
          ? process.env.RESEND_API_KEY
          : undefined);

      if (smtpConfig?.provider === 'resend' && resendApiKey) {
        const resend = new Resend(resendApiKey);
        await resend.emails.send({
          from,
          to: recipient,
          subject,
          html,
          attachments: attachment
            ? [
                {
                  filename: attachment.filename,
                  content: attachment.content
                }
              ]
            : undefined
        });
      } else {
        // 2. Nodemailer SMTP Fallback / Custom SMTP
        const smtpPass =
          (smtpConfig?.provider === 'smtp' && smtpConfig?.api_key && !smtpConfig.api_key.includes('placeholder')
            ? smtpConfig.api_key
            : undefined) ||
          process.env.SMTP_PASS ||
          'secret';

        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.ethereal.email',
          port: parseInt(process.env.SMTP_PORT || '587', 10),
          secure: false,
          auth: {
            user: process.env.SMTP_USER || 'dev@weddingfilmography.com',
            pass: smtpPass
          }
        });

        await transporter.sendMail({
          from,
          to: recipient,
          subject,
          html,
          attachments: attachment
            ? [
                {
                  filename: attachment.filename,
                  content: attachment.content,
                  contentType: attachment.contentType || 'application/pdf'
                }
              ]
            : undefined
        });
      }

      // Record successful dispatch in EmailLog
      await EmailLog.create({
        booking_id: bookingId || null,
        email_type: emailType,
        recipient,
        status: 'sent',
        sent_at: new Date()
      });

      logger.info(`[Email Service] Email '${emailType}' successfully sent to ${recipient}`);
      return true;
    } catch (error: any) {
      logger.error(`[Email Service] Failed to send '${emailType}' email to ${recipient}:`, error);

      // Record failed dispatch in EmailLog without blocking calling code
      try {
        await EmailLog.create({
          booking_id: bookingId || null,
          email_type: emailType,
          recipient,
          status: 'failed',
          error: error.message || 'Unknown email dispatch error',
          sent_at: new Date()
        });
      } catch (logErr) {
        logger.error('[Email Service] Failed to write to email_logs:', logErr);
      }

      return false;
    }
  }

  /**
   * Templates
   */
  public static getBookingReceivedHtml(clientName: string, eventDate: string, packageName: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1F2937;">
        <h2 style="color: #D4AF37;">Booking Request Received</h2>
        <p>Dear ${clientName},</p>
        <p>Thank you for choosing <strong>Wedding Filmography</strong>. We have received your reservation request for your special day on <strong>${eventDate}</strong>.</p>
        <p><strong>Package:</strong> ${packageName}</p>
        <p>Our accounts team is currently verifying your advance payment installment. Once verified, you will receive a booking confirmation email along with your official PDF receipt.</p>
        <br/>
        <p>Warm regards,</p>
        <p><strong>Wedding Filmography Team</strong><br/>Dhaka, Bangladesh</p>
      </div>
    `;
  }

  public static getBookingConfirmedHtml(clientName: string, orderId: string, eventDate: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1F2937;">
        <h2 style="color: #15803D;">Booking Confirmed! (Order: ${orderId})</h2>
        <p>Dear ${clientName},</p>
        <p>Congratulations! Your wedding photography and filmography reservation for <strong>${eventDate}</strong> has been officially approved and locked.</p>
        <p>Please find your official payment receipt attached as a PDF to this email.</p>
        <br/>
        <p>Warm regards,</p>
        <p><strong>Wedding Filmography Team</strong><br/>Dhaka, Bangladesh</p>
      </div>
    `;
  }
}
