import { Request, Response, NextFunction } from 'express';
import { PublicService } from '../services/public.service.js';
import {
  HomePageContent,
  PortfolioItem,
  Testimonial,
  AboutContent,
  TeamMember,
  SiteSettings,
  PaymentMethod,
  ContactMessage
} from '../models/index.js';
import { StorageService } from '../services/storage.service.js';

export class PublicController {
  public static async getHome(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const home = await HomePageContent.findOne();
      res.json({ success: true, data: home });
    } catch (err) {
      next(err);
    }
  }

  public static async getPackages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetDate = req.query.date as string | undefined;
      const packages = await PublicService.getPackages(targetDate);
      res.json({ success: true, data: packages });
    } catch (err) {
      next(err);
    }
  }

  public static async getPortfolio(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { category, package_tier, is_featured } = req.query;
      const query: any = {};

      if (category) query.category = category;
      if (package_tier) query.package_tier = package_tier;
      if (is_featured !== undefined) query.is_featured = is_featured === 'true';

      const items = await PortfolioItem.find(query).sort({ sort_order: 1 });
      const mapped = items.map((item) => ({
        _id: item._id,
        media_type: item.media_type,
        category: item.category,
        image_url: item.image_key ? StorageService.getPublicUrl(item.image_key) : null,
        youtube_url: item.youtube_url,
        youtube_id: item.youtube_id,
        package_tier: item.package_tier,
        is_featured: item.is_featured,
        sort_order: item.sort_order
      }));

      res.json({ success: true, data: mapped });
    } catch (err) {
      next(err);
    }
  }

  public static async getTestimonials(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await Testimonial.find({ is_visible: true }).sort({ sort_order: 1 });
      const mapped = items.map((t) => ({
        _id: t._id,
        client_name: t.client_name,
        photo_url: t.photo_key ? StorageService.getPublicUrl(t.photo_key) : null,
        quote: t.quote,
        rating: t.rating,
        sort_order: t.sort_order
      }));
      res.json({ success: true, data: mapped });
    } catch (err) {
      next(err);
    }
  }

  public static async getAbout(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const about = await AboutContent.findOne();
      const team = await TeamMember.find({ is_visible: true }).sort({ sort_order: 1 });

      const mappedTeam = team.map((m) => ({
        _id: m._id,
        name: m.name,
        role: m.role,
        photo_url: m.photo_key ? StorageService.getPublicUrl(m.photo_key) : null,
        sort_order: m.sort_order
      }));

      res.json({
        success: true,
        data: {
          story_text: about?.story_text || '',
          why_choose_us: about?.why_choose_us || '',
          achievements: about?.achievements || [],
          team_members: mappedTeam
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getContactInfo(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const s = await SiteSettings.findOne();
      res.json({
        success: true,
        data: {
          phone: s?.phone || '',
          email: s?.email || '',
          address: s?.address || '',
          whatsapp_number: s?.whatsapp_number || '',
          social_links: s?.social_links || {},
          brand_colours: s?.brand_colours || { primary: '#0D0D0D', secondary: '#D4AF37' },
          logo_url: s?.logo_key ? StorageService.getPublicUrl(s?.logo_key) : null,
          google_map_embed: s?.google_map_embed || ''
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getPaymentMethods(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const methods = await PaymentMethod.find({ is_enabled: true }).sort({ sort_order: 1 });
      res.json({ success: true, data: methods });
    } catch (err) {
      next(err);
    }
  }

  public static async submitContact(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await ContactMessage.create(req.body);
      res.status(201).json({
        success: true,
        message: 'Thank you for reaching out. Your message has been sent successfully.'
      });
    } catch (err) {
      next(err);
    }
  }

  public static async submitBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const idempotencyKey = req.headers['x-idempotency-key'] as string;
      const booking = await PublicService.submitBooking(idempotencyKey, req.body);

      res.status(201).json({
        success: true,
        message: 'Booking request received successfully. Our team will verify your payment and contact you shortly.',
        data: {
          booking_id: booking._id,
          client_name: booking.client_name,
          event_date: booking.event_date,
          booking_status: booking.booking_status,
          payment_status: booking.payment_status,
          package_name: booking.package_snapshot.name,
          applied_price: booking.package_snapshot.applied_price.toString(),
          advance_required: booking.package_snapshot.advance_amount.toString(),
          remaining_balance: booking.remaining_balance.toString()
        }
      });
    } catch (err) {
      next(err);
    }
  }
}
