import { Request, Response, NextFunction } from 'express';
import { SiteSettings } from '../models/SiteSettings.model.js';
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
      res.json({ success: true, data: settings });
    } catch (err) {
      next(err);
    }
  }

  public static async updateSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await SiteSettings.findOneAndUpdate({}, req.body, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      });

      // Purge public cache
      await RevalidationService.triggerNextRevalidation(['/', '/contact', '/about', '/packages']);

      res.json({
        success: true,
        message: 'Site settings updated and cache purged.',
        data: settings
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
  // Contact Inquiries Inbox
  // ==========================================

  public static async getContacts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filter: any = {};
      if (req.query.is_read !== undefined) {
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
