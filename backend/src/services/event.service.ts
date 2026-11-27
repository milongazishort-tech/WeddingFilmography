import { Event, Booking } from '../models/index.js';
import { NotFoundError } from '../utils/AppError.js';
import { format, startOfMonth, endOfMonth } from 'date-fns';

export class EventService {
  /**
   * Get Monthly Calendar View with Event Count & Date Conflict Detection
   */
  public static async getMonthlyCalendar(year: number, month: number) {
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(new Date(year, month - 1));

    // Aggregate events with populated booking data within the target month
    const events = await Event.aggregate([
      {
        $lookup: {
          from: 'bookings',
          localField: 'booking_id',
          foreignField: '_id',
          as: 'booking'
        }
      },
      { $unwind: '$booking' },
      {
        $match: {
          'booking.event_date': { $gte: startDate, $lte: endDate },
          'booking.booking_status': 'Approved'
        }
      },
      {
        $project: {
          _id: 1,
          booking_id: '$booking._id',
          order_id: '$booking.order_id',
          client_name: '$booking.client_name',
          phone: '$booking.phone',
          event_date: '$booking.event_date',
          event_type: '$booking.event_type',
          venue: '$booking.venue',
          package_name: '$booking.package_snapshot.name',
          event_status: 1,
          payment_status: '$booking.payment_status',
          remaining_balance: '$booking.remaining_balance',
          conflict_acknowledged: 1
        }
      },
      { $sort: { event_date: 1 } }
    ]);

    // Detect multiple events on the same date (Date Conflicts)
    const dateMap = new Map<string, string[]>();
    for (const ev of events) {
      const dateKey = format(new Date(ev.event_date), 'yyyy-MM-dd');
      const existing = dateMap.get(dateKey) || [];
      existing.push(ev.booking_id.toString());
      dateMap.set(dateKey, existing);
    }

    const dateConflicts = [];
    for (const [date, ids] of dateMap.entries()) {
      if (ids.length > 1) {
        dateConflicts.push({
          date,
          count: ids.length,
          booking_ids: ids
        });
      }
    }

    return {
      year,
      month,
      total_events_in_month: events.length,
      events,
      date_conflicts: dateConflicts
    };
  }

  /**
   * Update production status milestone
   */
  public static async updateEventStatus(
    id: string,
    status: 'Pending' | 'Confirmed' | 'Shoot Done' | 'Editing' | 'Delivered',
    adminName = 'admin'
  ) {
    const event = await Event.findById(id);
    if (!event) {
      throw new NotFoundError('Event');
    }

    event.event_status = status;
    event.status_history.push({
      status,
      changed_at: new Date(),
      changed_by: adminName
    });

    await event.save();
    return event;
  }

  /**
   * Acknowledge event date conflict
   */
  public static async acknowledgeConflict(id: string) {
    const event = await Event.findByIdAndUpdate(
      id,
      { conflict_acknowledged: true },
      { new: true }
    );
    if (!event) {
      throw new NotFoundError('Event');
    }
    return event;
  }
}
