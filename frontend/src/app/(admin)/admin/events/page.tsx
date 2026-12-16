'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api, formatDecimalValue } from '@/lib/api';

interface CalendarEvent {
  _id: string;
  booking_id: string;
  order_id?: string;
  client_name?: string;
  phone?: string;
  event_status: string;
  event_date: string;
  event_type?: string;
  venue?: string;
  package_name?: string;
  payment_status?: string;
  remaining_balance?: string | number | { $numberDecimal: string };
  conflict_acknowledged: boolean;
  status_history?: Array<{ status: string; changed_at: string }>;
}

interface CalendarDateGroup {
  date: string;
  count: number;
  has_conflict: boolean;
  events: CalendarEvent[];
}

function buildDaysFromEvents(events: CalendarEvent[]): CalendarDateGroup[] {
  const map = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    const key = new Date(ev.event_date).toISOString().slice(0, 10);
    const list = map.get(key) || [];
    list.push(ev);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([date, dayEvents]) => ({
    date,
    count: dayEvents.length,
    has_conflict: dayEvents.length > 1,
    events: dayEvents
  }));
}

export default function AdminEventsPage() {
  const currentDate = new Date();
  const [year, setYear] = useState(currentDate.getFullYear());
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [calendarData, setCalendarData] = useState<{
    days: CalendarDateGroup[];
    date_conflicts: Array<{ date: string; count: number; events?: CalendarEvent[] }>;
    total_events: number;
  }>({ days: [], date_conflicts: [], total_events: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/admin/events/calendar?year=${year}&month=${month}`);
      const payload = res.data?.data || {};
      const eventsList: CalendarEvent[] = Array.isArray(payload.events) ? payload.events : [];
      const days: CalendarDateGroup[] = Array.isArray(payload.days)
        ? payload.days
        : buildDaysFromEvents(eventsList);

      setCalendarData({
        days,
        date_conflicts: Array.isArray(payload.date_conflicts) ? payload.date_conflicts : [],
        total_events: payload.total_events_in_month ?? payload.total_events ?? eventsList.length
      });
    } catch (err) {
      console.error('Failed to load calendar data', err);
      setError('Failed to load production calendar.');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else {
      setMonth(month - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else {
      setMonth(month + 1);
    }
  };

  const handleStatusUpdate = async (eventId: string, newStatus: string) => {
    try {
      await api.patch(`/admin/events/${eventId}/status`, { status: newStatus });
      await loadCalendar();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to update event status.';
      alert(message);
    }
  };

  const handleAcknowledgeConflict = async (eventId: string) => {
    try {
      await api.post(`/admin/events/${eventId}/acknowledge-conflict`);
      await loadCalendar();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to acknowledge conflict.';
      alert(message);
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const statusOptions = ['Pending', 'Confirmed', 'Shoot Done', 'Editing', 'Delivered'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Production</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">Monthly Production Calendar</h1>
          <p className="text-sm text-neutral-400 mt-1">Track wedding shoot schedules, prevent team overlap, and monitor post-production status.</p>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-3 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-2">
          <button
            onClick={handlePrevMonth}
            className="text-neutral-400 hover:text-neutral-100 p-1 font-bold text-lg"
          >
            &larr;
          </button>
          <span className="font-serif font-medium text-neutral-100 min-w-36 text-center">
            {monthNames[month - 1]} {year}
          </span>
          <button
            onClick={handleNextMonth}
            className="text-neutral-400 hover:text-neutral-100 p-1 font-bold text-lg"
          >
            &rarr;
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {error}
        </div>
      )}

      {/* Date Conflicts Alert Banner */}
      {calendarData.date_conflicts && calendarData.date_conflicts.length > 0 && (
        <div className="bg-red-950/60 border border-red-500/50 rounded-xl p-5 text-red-200">
          <div className="flex items-center gap-2 font-bold text-sm text-red-400 uppercase tracking-wider font-mono">
            <span>&#9888; Warning: Date Conflicts Detected</span>
          </div>
          <p className="text-xs text-neutral-300 mt-1">
            Multiple wedding events are scheduled on the same date. Ensure cinematography teams and gear are allocated accordingly.
          </p>
          <div className="mt-3 space-y-2">
            {calendarData.date_conflicts.map((conflict) => (
              <div key={conflict.date} className="bg-red-900/30 rounded-lg p-3 text-xs flex justify-between items-center">
                <div>
                  <span className="font-semibold text-neutral-100">{conflict.date}</span> — {conflict.count} Overlapping Events
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Calendar Grid / Event List */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
        {loading ? (
          <div className="text-center py-12 text-neutral-400 text-sm">Loading calendar events...</div>
        ) : calendarData.days.length === 0 ? (
          <div className="text-center py-12 text-neutral-400 text-sm">
            No approved events scheduled for {monthNames[month - 1]} {year}.
          </div>
        ) : (
          <div className="space-y-6">
            {calendarData.days.map((group) => (
              <div
                key={group.date}
                className={`border rounded-xl p-5 ${
                  group.has_conflict
                    ? 'border-red-500/40 bg-red-950/10'
                    : 'border-neutral-800 bg-neutral-950/50'
                }`}
              >
                <div className="flex justify-between items-center border-b border-neutral-800/80 pb-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-serif text-lg text-neutral-100 font-medium">
                      {new Date(`${group.date}T00:00:00`).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                    {group.has_conflict && (
                      <span className="bg-red-950 text-red-400 border border-red-500/40 text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                        Conflict: {group.count} Events
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-neutral-400 font-mono">{group.count} Shoot{group.count > 1 ? 's' : ''}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.events.map((ev) => (
                    <div
                      key={ev._id}
                      className="bg-neutral-900 border border-neutral-800/80 rounded-lg p-4 space-y-3"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          {ev.order_id && (
                            <span className="text-amber-400 font-mono text-xs font-bold block">{ev.order_id}</span>
                          )}
                          <div className="text-neutral-100 font-medium text-sm">{ev.client_name || 'Client Event'}</div>
                          <div className="text-xs text-neutral-400 mt-0.5">
                            {ev.event_type ? `${ev.event_type} · ` : ''}{ev.venue || 'Venue TBD'}
                          </div>
                          {ev.package_name && (
                            <div className="text-[11px] text-amber-400/80 mt-0.5">{ev.package_name}</div>
                          )}
                          {ev.remaining_balance !== undefined && (
                            <div className="text-[11px] text-neutral-400 font-mono mt-0.5">
                              {ev.payment_status} · Balance ৳{Number(formatDecimalValue(ev.remaining_balance)).toLocaleString()}
                            </div>
                          )}
                        </div>

                        {/* Status badge */}
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold font-mono ${
                          ev.event_status === 'Delivered'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                            : ev.event_status === 'Editing'
                            ? 'bg-purple-950 text-purple-400 border border-purple-500/30'
                            : ev.event_status === 'Shoot Done'
                            ? 'bg-sky-950 text-sky-400 border border-sky-500/30'
                            : 'bg-amber-950 text-amber-400 border border-amber-500/30'
                        }`}>
                          {ev.event_status}
                        </span>
                      </div>

                      {/* Status progression control */}
                      <div className="pt-2 border-t border-neutral-800 flex items-center justify-between">
                        <label className="text-[11px] text-neutral-400 uppercase tracking-wider font-mono">Progress Stage:</label>
                        <select
                          value={ev.event_status}
                          onChange={(e) => handleStatusUpdate(ev._id, e.target.value)}
                          className="bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-400"
                        >
                          {statusOptions.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>

                      {group.has_conflict && (
                        <div className="pt-2 flex justify-end">
                          {ev.conflict_acknowledged ? (
                            <span className="text-[11px] text-emerald-400 font-mono">✓ Conflict Acknowledged</span>
                          ) : (
                            <button
                              onClick={() => handleAcknowledgeConflict(ev._id)}
                              className="text-[11px] bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-500/30 px-2.5 py-1 rounded transition"
                            >
                              Acknowledge Conflict
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
