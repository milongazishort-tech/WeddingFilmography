import { Request, Response, NextFunction } from 'express';
import { SiteSettings } from '../models/SiteSettings.model.js';
import { PaymentMethod } from '../models/PaymentMethod.model.js';
import { ContactMessage } from '../models/ContactAndEmail.model.js';
import { EmailService } from '../services/email.service.js';
import { RevalidationService } from '../services/revalidation.service.js';
import { NotFoundError, BadRequestError } from '../utils/AppError.js';

export class SettingsAndContactsController {
  // ==========================================
  // Site Settings
  // ==========================================

  public static async getSettings(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await SiteSettings.findOne();
      if (!settings) {
        res.json({ success: true, data: null });
        return;
      }

      const obj = settings.toObject();
      const rawKey = obj.smtp_config?.api_key || '';
      const isConfigured = Boolean(rawKey && !rawKey.includes('placeholder') && !rawKey.includes('xxxx'));

      res.json({
        success: true,
        data: {
          ...obj,
          smtp_config: {
            provider: obj.smtp_config?.provider || 'resend',
            from_name: obj.smtp_config?.from_name || 'Wedding Filmography',
            from_email: obj.smtp_config?.from_email || 'bookings@weddingfilmography.com',
            api_key: '',
            api_key_configured: isConfigured
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async updateSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const existing = await SiteSettings.findOne();
      const {
        phone,
        email,
        address,
        whatsapp_number,
        social_links,
        logo_key,
        brand_colours,
        smtp_config,
        seasons,
        google_map_embed
      } = req.body;

      const updatePayload: any = {};
      if (phone !== undefined) updatePayload.phone = phone;
      if (email !== undefined) updatePayload.email = email;
      if (address !== undefined) updatePayload.address = address;
      if (whatsapp_number !== undefined) updatePayload.whatsapp_number = whatsapp_number;
      if (social_links !== undefined) updatePayload.social_links = social_links;
      if (logo_key !== undefined) updatePayload.logo_key = logo_key;
      if (brand_colours !== undefined) updatePayload.brand_colours = brand_colours;
      if (seasons !== undefined) updatePayload.seasons = seasons;
      if (google_map_embed !== undefined) updatePayload.google_map_embed = google_map_embed;

      if (smtp_config !== undefined) {
        const preservedKey =
          smtp_config.api_key && String(smtp_config.api_key).trim().length > 0
            ? String(smtp_config.api_key).trim()
            : existing?.smtp_config?.api_key || '';

        updatePayload.smtp_config = {
          provider: smtp_config.provider || existing?.smtp_config?.provider || 'resend',
          api_key: preservedKey,
          from_name: smtp_config.from_name || existing?.smtp_config?.from_name || 'Wedding Filmography',
          from_email: smtp_config.from_email || existing?.smtp_config?.from_email || 'bookings@weddingfilmography.com'
        };
      }

      const settings = await SiteSettings.findOneAndUpdate({}, updatePayload, {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true
      });

      // Purge public cache
      await RevalidationService.triggerNextRevalidation(['/', '/contact', '/about', '/packages']);

      const obj = settings.toObject();
      const rawKey = obj.smtp_config?.api_key || '';
      const isConfigured = Boolean(rawKey && !rawKey.includes('placeholder') && !rawKey.includes('xxxx'));

      res.json({
        success: true,
        message: 'Site settings updated and cache purged.',
        data: {
          ...obj,
          smtp_config: {
            provider: obj.smtp_config?.provider || 'resend',
            from_name: obj.smtp_config?.from_name || 'Wedding Filmography',
            from_email: obj.smtp_config?.from_email || 'bookings@weddingfilmography.com',
            api_key: '',
            api_key_configured: isConfigured
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async testEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const recipient = req.body.recipient || req.user?.email || 'admin@weddingfilmography.com';
      if (!recipient) {
        throw new BadRequestError('Recipient email is required for testing connection.');
      }

      const success = await EmailService.sendEmail({
        emailType: 'admin_notification',
        recipient,
        subject: '[Wedding Filmography] SMTP Connection Test',
        html: `
          <div style="font-family: sans-serif; line-height: 1.5; color: #111;">
            <h2>SMTP Configuration Verified</h2>
            <p>This is a live test email confirming that your email service and SMTP credentials are functional.</p>
            <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
          </div>
        `
      });

      if (!success) {
        throw new BadRequestError('Email test delivery failed. Please verify credentials.');
      }

      res.json({
        success: true,
        message: `Test email successfully dispatched to ${recipient}.`
      });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Payment Methods
  // ==========================================

  public static async getPaymentMethods(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const methods = await PaymentMethod.find().sort({ sort_order: 1, created_at: 1 });
      res.json({ success: true, data: methods });
    } catch (err) {
      next(err);
    }
  }

  public static async createPaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const method = await PaymentMethod.create(req.body);
      await RevalidationService.triggerNextRevalidation(['/book']);
      res.status(201).json({ success: true, data: method });
    } catch (err) {
      next(err);
    }
  }

  public static async updatePaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const method = await PaymentMethod.findByIdAndUpdate(req.params.id as string, req.body, {
        new: true,
        runValidators: true
      });
      if (!method) throw new NotFoundError('Payment method');
      await RevalidationService.triggerNextRevalidation(['/book']);
      res.json({ success: true, data: method });
    } catch (err) {
      next(err);
    }
  }

  public static async togglePaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const method = await PaymentMethod.findById(req.params.id as string);
      if (!method) throw new NotFoundError('Payment method');

      if (method.is_enabled) {
        const enabledCount = await PaymentMethod.countDocuments({ is_enabled: true });
        if (enabledCount <= 1) {
          throw new BadRequestError('At least one payment method must remain enabled for public checkout.');
        }
      }

      method.is_enabled = !method.is_enabled;
      await method.save();
      await RevalidationService.triggerNextRevalidation(['/book']);
      res.json({ success: true, message: 'Payment method status updated.', data: method });
    } catch (err) {
      next(err);
    }
  }

  public static async deletePaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const method = await PaymentMethod.findById(req.params.id as string);
      if (!method) throw new NotFoundError('Payment method');

      if (method.is_enabled) {
        const enabledCount = await PaymentMethod.countDocuments({ is_enabled: true });
        if (enabledCount <= 1) {
          throw new BadRequestError('Cannot delete the last enabled payment method.');
        }
      }

      await PaymentMethod.findByIdAndDelete(req.params.id as string);
      await RevalidationService.triggerNextRevalidation(['/book']);
      res.json({ success: true, message: 'Payment method deleted.' });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Contact Inquiries Inbox
  // ==========================================

  public static async getContacts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filter: any = {};
      if (req.query.is_read === 'true' || req.query.is_read === 'false') {
        filter.is_read = req.query.is_read === 'true';
      }

      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const skip = (page - 1) * limit;

      const [contacts, total] = await Promise.all([
        ContactMessage.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
        ContactMessage.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data: contacts,
        meta: { total, page, limit }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async toggleContactRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const contact = await ContactMessage.findById(req.params.id as string);
      if (!contact) throw new NotFoundError('Contact inquiry');

      contact.is_read = req.body.is_read !== undefined ? Boolean(req.body.is_read) : !contact.is_read;
      await contact.save();

      res.json({
        success: true,
        message: `Marked as ${contact.is_read ? 'read' : 'unread'}.`,
        data: contact
      });
    } catch (err) {
      next(err);
    }
  }

  public static async replyContact(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const contact = await ContactMessage.findById(req.params.id as string);
      if (!contact) throw new NotFoundError('Contact inquiry');

      const replyText = String(req.body?.message || '').trim();
      if (replyText.length < 2) {
        throw new BadRequestError('Reply message must be at least 2 characters.');
      }

      const subject = String(req.body?.subject || '').trim() || 'Re: Wedding Filmography Inquiry';
      const escapeHtml = (s: string) =>
        s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');

      const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px;">
          <h2 style="color: #D4AF37; margin-bottom: 12px;">Wedding Filmography</h2>
          <p>Dear ${escapeHtml(contact.name)},</p>
          <p>${escapeHtml(replyText)}</p>
          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">
            <strong>Your original message:</strong><br/>
            ${escapeHtml(contact.message)}
          </p>
        </div>
      `;

      const result = await EmailService.sendEmailDetailed({
        emailType: 'contact_reply',
        recipient: contact.email,
        subject,
        html
      });

      if (!result.success) {
        throw new BadRequestError(`Failed to send email: ${result.error || 'Unknown SMTP error'}`);
      }

      contact.is_read = true;
      contact.reply_message = replyText;
      contact.replied_at = new Date();
      await contact.save();

      res.json({
        success: true,
        message: `Reply sent to ${contact.email}.`,
        data: contact
      });
    } catch (err) {
      next(err);
    }
  }

  public static async deleteContact(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const contact = await ContactMessage.findByIdAndDelete(req.params.id as string);
      if (!contact) throw new NotFoundError('Contact inquiry');

      res.json({
        success: true,
        message: 'Inquiry deleted successfully.'
      });
    } catch (err) {
      next(err);
    }
  }
}
