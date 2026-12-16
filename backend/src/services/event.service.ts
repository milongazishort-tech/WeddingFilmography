import { Event } from '../models/index.js';
import { NotFoundError, BadRequestError } from '../utils/AppError.js';

const VALID_EVENT_STATUSES = ['Pending', 'Confirmed', 'Shoot Done', 'Editing', 'Delivered'] as const;

export class EventService {
  /**
   * Get Monthly Calendar View with Event Count & Date Conflict Detection
   */
  public static async getMonthlyCalendar(year: number, month: number) {
    const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    // Aggregate events with populated booking data within the target month
    const rawEvents = await Event.aggregate([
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
          status_history: 1,
          payment_status: '$booking.payment_status',
          remaining_balance: '$booking.remaining_balance',
          conflict_acknowledged: 1
        }
      },
      { $sort: { event_date: 1 } }
    ]);

    const events = rawEvents.map((ev: any) => ({
      ...ev,
      remaining_balance: ev.remaining_balance != null ? ev.remaining_balance.toString() : '0'
    }));

    // Group events by YYYY-MM-DD (UTC date key) and detect date conflicts
    const dateEventsMap = new Map<string, any[]>();
    for (const ev of events) {
      const dateKey = new Date(ev.event_date).toISOString().slice(0, 10);
      const list = dateEventsMap.get(dateKey) || [];
      list.push(ev);
      dateEventsMap.set(dateKey, list);
    }

    const days = Array.from(dateEventsMap.entries()).map(([date, dayEvents]) => ({
      date,
      count: dayEvents.length,
      has_conflict: dayEvents.length > 1,
      events: dayEvents
    }));

    const dateConflicts = days
      .filter((d) => d.has_conflict)
      .map((d) => ({
        date: d.date,
        count: d.count,
        booking_ids: d.events.map((e: any) => e.booking_id.toString()),
        events: d.events
      }));

    return {
      year,
      month,
      total_events: events.length,
      total_events_in_month: events.length,
      events,
      days,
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
    if (!VALID_EVENT_STATUSES.includes(status)) {
      throw new BadRequestError(`Invalid event status. Expected one of: ${VALID_EVENT_STATUSES.join(', ')}`);
    }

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
