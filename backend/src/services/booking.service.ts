import mongoose, { Types } from 'mongoose';
import { format } from 'date-fns';
import { Booking, IBooking, Counter, Event, IPayment } from '../models/index.js';
import { NotFoundError, AppError } from '../utils/AppError.js';
import { PdfService } from './pdf.service.js';
import { EmailService } from './email.service.js';
import { logger } from '../utils/logger.js';

export class BookingService {
  /**
   * List and filter bookings with pagination & search
   */
  public static async getBookings(query: {
    status?: string;
    payment_status?: string;
    search?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Number(query.limit) || 20);
    const skip = (page - 1) * limit;

    const filter: any = {};

    if (query.status) {
      filter.booking_status = query.status;
    }
    if (query.payment_status) {
      filter.payment_status = query.payment_status;
    }
    if (query.start_date || query.end_date) {
      filter.event_date = {};
      if (query.start_date) filter.event_date.$gte = new Date(query.start_date);
      if (query.end_date) filter.event_date.$lte = new Date(query.end_date);
    }
    if (query.search) {
      const searchRegex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { client_name: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
        { order_id: searchRegex }
      ];
    }

    const [bookings, total] = await Promise.all([
      Booking.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
      Booking.countDocuments(filter)
    ]);

    return {
      bookings,
      meta: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get single booking by ID
   */
  public static async getBookingById(id: string): Promise<IBooking> {
    const booking = await Booking.findById(id);
    if (!booking) {
      throw new NotFoundError('Booking');
    }
    return booking;
  }

  /**
   * Approve or Reject Booking with MongoDB Session Transaction
   */
  public static async updateBookingStatus(
    id: string,
    status: 'Approved' | 'Rejected',
    reason?: string
  ): Promise<{ booking: IBooking; eventId?: string }> {
    const booking = await Booking.findById(id);
    if (!booking) {
      throw new NotFoundError('Booking');
    }

    if (status === 'Approved') {
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        // 1. Atomically increment order ID counter
        const counter = await Counter.findByIdAndUpdate(
          'order_id',
          { $inc: { seq: 1 } },
          { new: true, upsert: true, session }
        );

        const formattedOrderId = `${String(counter.seq).padStart(5, '0')} WFG`;

        // 2. Update booking document
        booking.booking_status = 'Approved';
        booking.order_id = formattedOrderId;
        await booking.save({ session });

        // 3. Create Event record (1:1 relation)
        const [newEvent] = await Event.create(
          [
            {
              booking_id: booking._id,
              event_status: 'Confirmed',
              status_history: [
                {
                  status: 'Confirmed',
                  changed_at: new Date(),
                  changed_by: 'admin'
                }
              ]
            }
          ],
          { session }
        );

        await session.commitTransaction();
        session.endSession();

        logger.info(`[BookingService] Booking ${id} approved with Order ID: ${formattedOrderId}`);

        // Outside transaction: Generate PDF receipt & enqueue email
        try {
          const receiptPdf = await PdfService.generatePaymentReceipt(booking);
          const formattedDate = format(new Date(booking.event_date), 'dd MMMM yyyy');

          await EmailService.sendEmail({
            bookingId: booking._id as Types.ObjectId,
            emailType: 'booking_confirmed',
            recipient: booking.email,
            subject: `Booking Confirmed (${formattedOrderId}) - Wedding Filmography`,
            html: EmailService.getBookingConfirmedHtml(booking.client_name, formattedOrderId, formattedDate),
            attachment: {
              filename: `Receipt-${formattedOrderId.replace(/\s+/g, '')}.pdf`,
              content: receiptPdf,
              contentType: 'application/pdf'
            }
          });
        } catch (emailErr) {
          logger.error('[BookingService] Failed to dispatch confirmation email/receipt:', emailErr);
        }

        return { booking, eventId: newEvent._id.toString() };
      } catch (error) {
        await session.abortTransaction();
        session.endSession();
        throw error;
      }
    } else {
      // Rejection flow
      booking.booking_status = 'Rejected';
      await booking.save();

      // Trigger rejection email
      EmailService.sendEmail({
        bookingId: booking._id as Types.ObjectId,
        emailType: 'booking_rejected',
        recipient: booking.email,
        subject: 'Update Regarding Your Booking Request - Wedding Filmography',
        html: `<p>Dear ${booking.client_name},</p><p>We regret to inform you that we are unable to accept your booking for ${format(new Date(booking.event_date), 'dd MMMM yyyy')}. ${reason ? `Reason: ${reason}` : ''}</p>`
      }).catch((err) => logger.error('[BookingService] Rejection email dispatch failed:', err));

      return { booking };
    }
  }

  /**
   * Recalculate remaining balance and payment status based on verified installments
   */
  public static recalculatePaymentStatus(booking: IBooking): void {
    const verifiedTotal = booking.payments
      .filter((p) => p.status === 'Verified')
      .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

    const totalContract = parseFloat(booking.package_snapshot.applied_price.toString());
    const remaining = Math.max(0, totalContract - verifiedTotal);

    booking.remaining_balance = Types.Decimal128.fromString(remaining.toFixed(2));

    if (verifiedTotal === 0) {
      booking.payment_status = 'Unpaid';
    } else if (remaining === 0) {
      booking.payment_status = 'Fully Paid';
    } else {
      booking.payment_status = 'Advance Paid';
    }
  }

  /**
   * Record installment payment
   */
  public static async addPaymentInstallment(
    bookingId: string,
    paymentData: {
      method: string;
      transaction_id: string;
      sender_number: string;
      amount: string;
      notes?: string;
      status?: 'Pending' | 'Verified' | 'Rejected';
    }
  ): Promise<IBooking> {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking');
    }

    const newPayment: IPayment = {
      _id: new Types.ObjectId(),
      method: paymentData.method,
      transaction_id: paymentData.transaction_id,
      sender_number: paymentData.sender_number,
      amount: Types.Decimal128.fromString(paymentData.amount),
      status: paymentData.status || 'Pending',
      verified_at: paymentData.status === 'Verified' ? new Date() : undefined,
      notes: paymentData.notes,
      created_at: new Date()
    };

    booking.payments.push(newPayment);
    this.recalculatePaymentStatus(booking);
    await booking.save();

    logger.info(`[BookingService] Installment recorded for Booking ${bookingId}: ${paymentData.amount} BDT`);
    return booking;
  }

  /**
   * Verify or Reject installment
   */
  public static async verifyPaymentInstallment(
    bookingId: string,
    paymentId: string,
    status: 'Verified' | 'Rejected',
    notes?: string
  ): Promise<IBooking> {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking');
    }

    const payment = booking.payments.find((p) => p._id.toString() === paymentId);
    if (!payment) {
      throw new NotFoundError('Payment installment');
    }

    payment.status = status;
    if (status === 'Verified') {
      payment.verified_at = new Date();
    }
    if (notes) {
      payment.notes = notes;
    }

    this.recalculatePaymentStatus(booking);
    await booking.save();

    logger.info(`[BookingService] Payment ${paymentId} updated to ${status} for Booking ${bookingId}`);
    return booking;
  }
}
