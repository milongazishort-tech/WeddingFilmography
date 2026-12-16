'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface BookingItem {
  _id: string;
  booking_status: string;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    pendingBookings: 0,
    approvedBookings: 0,
    totalBookings: 0,
    upcomingEvents: 0,
    activeConflicts: 0,
    unreadContacts: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      setError(null);
      try {
        const now = new Date();
        const [bookingsRes, calendarRes, contactsRes] = await Promise.all([
          api.get('/admin/bookings?limit=100'),
          api.get(`/admin/events/calendar?year=${now.getFullYear()}&month=${now.getMonth() + 1}`),
          api.get('/admin/contacts?is_read=false&limit=1')
        ]);

        const bookings: BookingItem[] = bookingsRes.data?.data || [];
        const pending = bookings.filter((b) => b.booking_status === 'Pending').length;
        const approved = bookings.filter((b) => b.booking_status === 'Approved').length;
        const calendar = calendarRes.data?.data || {};

        setStats({
          pendingBookings: pending,
          approvedBookings: approved,
          totalBookings: bookingsRes.data?.meta?.total ?? bookings.length,
          upcomingEvents: calendar.total_events_in_month ?? calendar.total_events ?? 0,
          activeConflicts: calendar.date_conflicts?.length || 0,
          unreadContacts: contactsRes.data?.meta?.total ?? 0
        });
      } catch (err) {
        console.error('Failed to load dashboard statistics', err);
        setError('Unable to load live dashboard metrics. Please check backend connectivity.');
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Overview</span>
        <h1 className="text-3xl font-serif text-neutral-100 mt-1">Operational Dashboard</h1>
        <p className="text-sm text-neutral-400 mt-1">Real-time status of bookings, production pipeline, and studio management.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {error}
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">Pending Approvals</span>
          <div className="text-3xl font-serif font-bold text-amber-400 mt-2">
            {loading ? '—' : stats.pendingBookings}
          </div>
          <p className="text-xs text-neutral-400 mt-2">Bookings awaiting verification & counter lock</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">Approved Orders</span>
          <div className="text-3xl font-serif font-bold text-emerald-400 mt-2">
            {loading ? '—' : stats.approvedBookings}
          </div>
          <p className="text-xs text-neutral-400 mt-2">Orders actively in production schedule</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">This Month Events</span>
          <div className="text-3xl font-serif font-bold text-sky-400 mt-2">
            {loading ? '—' : stats.upcomingEvents}
          </div>
          <p className="text-xs text-neutral-400 mt-2">Events scheduled in current calendar month</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">Date Conflicts</span>
          <div className={`text-3xl font-serif font-bold mt-2 ${stats.activeConflicts > 0 ? 'text-red-400' : 'text-neutral-400'}`}>
            {loading ? '—' : stats.activeConflicts}
          </div>
          <p className="text-xs text-neutral-400 mt-2">
            Dates with 2+ overlapping shoots ({loading ? '—' : stats.unreadContacts} unread inquiries)
          </p>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <Link
          href="/admin/bookings"
          className="bg-neutral-900/60 hover:bg-neutral-900 border border-neutral-800 hover:border-amber-400/40 rounded-xl p-6 transition group"
        >
          <h2 className="text-lg font-serif text-neutral-100 group-hover:text-amber-400 transition">Manage Bookings &rarr;</h2>
          <p className="text-xs text-neutral-400 mt-2">Review pending checkout submissions, confirm advances, approve orders, and generate PDF invoices.</p>
        </Link>

        <Link
          href="/admin/events"
          className="bg-neutral-900/60 hover:bg-neutral-900 border border-neutral-800 hover:border-amber-400/40 rounded-xl p-6 transition group"
        >
          <h2 className="text-lg font-serif text-neutral-100 group-hover:text-amber-400 transition">Production Calendar &rarr;</h2>
          <p className="text-xs text-neutral-400 mt-2">View monthly aggregated event schedules, identify date conflicts, and update shoot delivery stages.</p>
        </Link>

        <Link
          href="/admin/cms"
          className="bg-neutral-900/60 hover:bg-neutral-900 border border-neutral-800 hover:border-amber-400/40 rounded-xl p-6 transition group"
        >
          <h2 className="text-lg font-serif text-neutral-100 group-hover:text-amber-400 transition">CMS & Content &rarr;</h2>
          <p className="text-xs text-neutral-400 mt-2">Update packages, portfolio items, homepage, testimonials, and about content with instant cache revalidation.</p>
        </Link>
      </div>
    </div>
  );
}
