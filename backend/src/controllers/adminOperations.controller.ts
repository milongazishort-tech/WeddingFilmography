import { Request, Response, NextFunction } from 'express';
import { BookingService } from '../services/booking.service.js';
import { EventService } from '../services/event.service.js';
import { PdfService } from '../services/pdf.service.js';

export class AdminOperationsController {
  // Bookings
  public static async getBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await BookingService.getBookings(req.query);
      res.json({ success: true, data: result.bookings, meta: result.meta });
    } catch (err) {
      next(err);
    }
  }

  public static async getBookingById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await BookingService.getBookingById(req.params.id as string);
      res.json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }

  public static async updateBookingStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, reason } = req.body;
      const result = await BookingService.updateBookingStatus(req.params.id as string, status, reason);
      res.json({
        success: true,
        message: `Booking ${status.toLowerCase()} successfully.`,
        data: {
          booking_id: result.booking._id,
          order_id: result.booking.order_id,
          booking_status: result.booking.booking_status,
          event_id: result.eventId
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async addPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await BookingService.addPaymentInstallment(req.params.id as string, req.body);
      res.status(201).json({
        success: true,
        message: 'Installment payment recorded.',
        data: {
          booking,
          remaining_balance: booking.remaining_balance.toString(),
          payment_status: booking.payment_status
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async verifyPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, notes } = req.body;
      const booking = await BookingService.verifyPaymentInstallment(
        req.params.id as string,
        req.params.paymentId as string,
        status,
        notes
      );
      res.json({
        success: true,
        message: 'Payment status updated.',
        data: {
          booking,
          remaining_balance: booking.remaining_balance.toString(),
          payment_status: booking.payment_status
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async downloadReceipt(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await BookingService.getBookingById(req.params.id as string);
      const pdfBuffer = await PdfService.generatePaymentReceipt(booking);

      const filename = `Receipt-${(booking.order_id || 'Booking').replace(/\s+/g, '')}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
    } catch (err) {
      next(err);
    }
  }

  // Events & Calendar
  public static async getCalendar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const year = parseInt(req.query.year as string, 10) || new Date().getFullYear();
      const month = parseInt(req.query.month as string, 10) || new Date().getMonth() + 1;
      const calendar = await EventService.getMonthlyCalendar(year, month);
      res.json({ success: true, data: calendar });
    } catch (err) {
      next(err);
    }
  }

  public static async updateEventStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body;
      const event = await EventService.updateEventStatus(req.params.id as string, status);
      res.json({ success: true, message: 'Event status updated.', data: event });
    } catch (err) {
      next(err);
    }
  }

  public static async acknowledgeConflict(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await EventService.acknowledgeConflict(req.params.id as string);
      res.json({ success: true, message: 'Date conflict acknowledged.' });
    } catch (err) {
      next(err);
    }
  }
}
