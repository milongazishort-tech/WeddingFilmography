import { Types } from 'mongoose';
import { format } from 'date-fns';
import {
  Package,
  SiteSettings,
  PortfolioItem,
  Testimonial,
  AboutContent,
  TeamMember,
  HomePageContent,
  PaymentMethod,
  ContactMessage,
  Booking,
  IBooking
} from '../models/index.js';
import { NotFoundError, AppError, ConflictError } from '../utils/AppError.js';
import { EmailService } from './email.service.js';
import { logger } from '../utils/logger.js';

export class PublicService {
  /**
   * Resolve active season pricing for a date
   */
  public static resolveSeasonPrice(pkg: any, eventDate: Date, seasons: any[]): { appliedPrice: Types.Decimal128; activeSeason?: string } {
    const mmdd = format(eventDate, 'MM-dd');
    let matchedSeason: string | undefined = undefined;

    for (const season of seasons) {
      if (season.start_mmdd <= season.end_mmdd) {
        if (mmdd >= season.start_mmdd && mmdd <= season.end_mmdd) {
          matchedSeason = season.name;
          break;
        }
      } else {
        // Crosses year boundary (e.g. 10-01 to 02-28)
        if (mmdd >= season.start_mmdd || mmdd <= season.end_mmdd) {
          matchedSeason = season.name;
          break;
        }
      }
    }

    if (matchedSeason && pkg.season_prices && pkg.season_prices.has(matchedSeason)) {
      return {
        appliedPrice: pkg.season_prices.get(matchedSeason),
        activeSeason: matchedSeason
      };
    }

    return { appliedPrice: pkg.price };
  }

  /**
   * Get packages with dynamic seasonal pricing
   */
  public static async getPackages(targetDate?: string) {
    const packages = await Package.find({ is_visible: true }).sort({ sort_order: 1 });
    const settings = await SiteSettings.findOne();
    const seasons = settings?.seasons || [];

    const dateToEvaluate = targetDate ? new Date(targetDate) : new Date();

    return packages.map((pkg) => {
      const { appliedPrice, activeSeason } = this.resolveSeasonPrice(pkg, dateToEvaluate, seasons);
      return {
        _id: pkg._id,
        name: pkg.name,
        type: pkg.type,
        base_price: pkg.price.toString(),
        original_price: pkg.original_price ? pkg.original_price.toString() : null,
        applied_price: appliedPrice.toString(),
        active_season: activeSeason || null,
        inclusions: pkg.inclusions,
        edited_photos: pkg.edited_photos,
        video_length: pkg.video_length,
        team_size: pkg.team_size,
        advance_amount: pkg.advance_amount.toString(),
        cover_image: pkg.cover_image || null,
        sort_order: pkg.sort_order
      };
    });
  }

  /**
   * Submit new booking request (with Idempotency key)
   */
  public static async submitBooking(idempotencyKey: string, payload: any, screenshotKey?: string): Promise<IBooking> {
    // 1. Idempotency Check
    const existing = await Booking.findOne({ idempotency_key: idempotencyKey });
    if (existing) {
      logger.info(`[PublicService] Idempotency match found for key: ${idempotencyKey}. Returning existing booking.`);
      return existing;
    }

    // 2. Fetch Package & Settings
    const pkg = await Package.findById(payload.package_id);
    if (!pkg || !pkg.is_visible) {
      throw new NotFoundError('Selected package');
    }

    const settings = await SiteSettings.findOne();
    const eventDate = new Date(payload.event_date);
    const { appliedPrice, activeSeason } = this.resolveSeasonPrice(pkg, eventDate, settings?.seasons || []);

    // 3. Construct Package Snapshot
    const packageSnapshot = {
      package_id: pkg._id as Types.ObjectId,
      name: pkg.name,
      type: pkg.type,
      applied_price: appliedPrice,
      season: activeSeason,
      advance_amount: pkg.advance_amount
    };

    // 4. Construct Payments array if payment provided
    const payments = [];
    if (payload.payment) {
      payments.push({
        _id: new Types.ObjectId(),
        method: payload.payment.method,
        transaction_id: payload.payment.transaction_id,
        sender_number: payload.payment.sender_number,
        amount: Types.Decimal128.fromString(payload.payment.amount),
        screenshot_key: screenshotKey || undefined,
        status: 'Pending' as const,
        created_at: new Date()
      });
    }

    // 5. Create Booking document
    const newBooking = await Booking.create({
      idempotency_key: idempotencyKey,
      client_name: payload.client_name,
      phone: payload.phone,
      email: payload.email,
      package_id: pkg._id,
      package_snapshot: packageSnapshot,
      event_date: eventDate,
      event_type: payload.event_type,
      venue: payload.venue,
      special_requests: payload.special_requests,
      booking_status: 'Pending',
      payment_status: 'Unpaid',
      remaining_balance: appliedPrice,
      payments
    });

    logger.info(`[PublicService] Booking submitted successfully: ${newBooking._id}`);

    // 6. Asynchronous Emails
    const formattedDate = format(eventDate, 'dd MMMM yyyy');
    EmailService.sendEmail({
      bookingId: newBooking._id as Types.ObjectId,
      emailType: 'booking_received',
      recipient: newBooking.email,
      subject: 'Booking Request Received - Wedding Filmography',
      html: EmailService.getBookingReceivedHtml(newBooking.client_name, formattedDate, pkg.name)
    }).catch((err) => logger.error('[PublicService] Client email notification failed:', err));

    if (settings?.email) {
      EmailService.sendEmail({
        bookingId: newBooking._id as Types.ObjectId,
        emailType: 'admin_notification',
        recipient: settings.email,
        subject: `New Booking Request from ${newBooking.client_name} (${formattedDate})`,
        html: `<p>New booking submitted by <strong>${newBooking.client_name}</strong> for ${formattedDate} (${pkg.name}).</p>`
      }).catch((err) => logger.error('[PublicService] Admin email notification failed:', err));
    }

    return newBooking;
  }
}
