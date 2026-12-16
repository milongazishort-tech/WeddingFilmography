'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api, toNumericValue } from '@/lib/api';

interface OverallTotals {
  total_contract_value: number;
  total_collected_cash: number;
  total_outstanding_balance: number;
  total_bookings: number;
}

interface PaymentMethodSummary {
  _id: string;
  total_collected: number;
  transaction_count: number;
}

interface BookingRow {
  _id: string;
  order_id?: string;
  client_name: string;
  phone: string;
  event_date: string;
  booking_status: string;
  payment_status: string;
  contract_value: number;
  remaining_balance: number;
}

export default function AdminReportsPage() {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [overall, setOverall] = useState<OverallTotals>({
    total_contract_value: 0,
    total_collected_cash: 0,
    total_outstanding_balance: 0,
    total_bookings: 0
  });
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodSummary[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedYear) params.set('year', String(selectedYear));
      if (selectedMonth) params.set('month', selectedMonth);

      const res = await api.get(`/admin/reports/payments?${params.toString()}`);
      const data = res.data?.data || {};

      setOverall(data.overall || {
        total_contract_value: 0,
        total_collected_cash: 0,
        total_outstanding_balance: 0,
        total_bookings: 0
      });
      setPaymentMethods(data.payments_by_method || []);
      setBookings(data.bookings || []);
    } catch (err) {
      console.error('Failed to load financial report', err);
    } finally {
      setLoading(false);
    }
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      const params = new URLSearchParams();
      if (selectedYear) params.set('year', String(selectedYear));
      if (selectedMonth) params.set('month', selectedMonth);
      params.set('format', format);

      const res = await api.get(`/admin/reports/payments/export?${params.toString()}`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Financial-Report-${selectedYear}${selectedMonth ? `-${selectedMonth}` : ''}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert(`Failed to export ${format.toUpperCase()} report.`);
    }
  };

  const monthOptions = [
    { value: '', label: 'Full Year' },
    { value: '1', label: 'January' },
    { value: '2', label: 'February' },
    { value: '3', label: 'March' },
    { value: '4', label: 'April' },
    { value: '5', label: 'May' },
    { value: '6', label: 'June' },
    { value: '7', label: 'July' },
    { value: '8', label: 'August' },
    { value: '9', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Analytics</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">Financial Statements</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Track gross contracted value, verified collected cash, accounts receivable, and channel performance.
          </p>
        </div>

        {/* Filter Controls & Exports */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-100 font-mono"
          >
            {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-100 font-mono"
          >
            {monthOptions.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => handleExport('csv')}
            className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition"
          >
            Export CSV
          </button>

          <button
            onClick={() => handleExport('pdf')}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition shadow-lg"
          >
            Download PDF Statement
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-mono">Gross Contract Value</span>
          <div className="text-3xl font-serif font-bold text-neutral-100 mt-2">
            ৳{loading ? '—' : overall.total_contract_value.toLocaleString()}
          </div>
          <p className="text-xs text-neutral-400 mt-1">Total revenue committed for booked dates</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-mono">Collected Cash</span>
          <div className="text-3xl font-serif font-bold text-emerald-400 mt-2">
            ৳{loading ? '—' : overall.total_collected_cash.toLocaleString()}
          </div>
          <p className="text-xs text-neutral-400 mt-1">Verified advances and installments</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-mono">Accounts Receivable</span>
          <div className="text-3xl font-serif font-bold text-amber-400 mt-2">
            ৳{loading ? '—' : overall.total_outstanding_balance.toLocaleString()}
          </div>
          <p className="text-xs text-neutral-400 mt-1">Remaining balances due upon delivery</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <span className="text-xs uppercase tracking-wider text-neutral-400 font-mono">Bookings Count</span>
          <div className="text-3xl font-serif font-bold text-sky-400 mt-2">
            {loading ? '—' : overall.total_bookings}
          </div>
          <p className="text-xs text-neutral-400 mt-1">Total weddings and events in period</p>
        </div>
      </div>

      {/* Payment Channel Collections Breakdown */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
        <h2 className="font-serif text-lg text-neutral-100">Collections by Payment Channel</h2>
        <p className="text-xs text-neutral-400 mt-1 mb-6">Audited breakdown of cash inflows across payment gateways.</p>

        {loading ? (
          <div className="text-center py-6 text-neutral-400 text-xs">Loading channel telemetry...</div>
        ) : paymentMethods.length === 0 ? (
          <div className="text-center py-6 text-neutral-400 text-xs">No verified transactions recorded in this period.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {paymentMethods.map((pm) => {
              const channelPercentage =
                overall.total_collected_cash > 0
                  ? Math.round((pm.total_collected / overall.total_collected_cash) * 100)
                  : 0;

              return (
                <div key={pm._id} className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs text-neutral-200 font-bold">{pm._id}</span>
                    <span className="text-[10px] text-neutral-400 font-mono">{pm.transaction_count} txns</span>
                  </div>
                  <div className="font-serif text-xl font-bold text-amber-400">
                    ৳{pm.total_collected.toLocaleString()}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-neutral-400 font-mono">
                      <span>Share of Cash</span>
                      <span>{channelPercentage}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-900 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${channelPercentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bookings Ledger Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-neutral-800 flex justify-between items-center">
          <h3 className="font-serif text-base text-neutral-100">Bookings Financial Ledger</h3>
          <span className="text-xs text-neutral-400 font-mono">Showing {bookings.length} bookings</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-neutral-300">
            <thead className="bg-neutral-950/80 text-xs uppercase tracking-wider text-neutral-400 border-b border-neutral-800 font-mono">
              <tr>
                <th className="px-6 py-4">Order / Client</th>
                <th className="px-6 py-4">Event Date</th>
                <th className="px-6 py-4">Booking Status</th>
                <th className="px-6 py-4">Payment Status</th>
                <th className="px-6 py-4 text-right">Contract Value</th>
                <th className="px-6 py-4 text-right">Remaining Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">Loading ledger data...</td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">No bookings found for the selected period.</td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-neutral-800/40 transition font-mono text-xs">
                    <td className="px-6 py-4">
                      {b.order_id && <div className="text-amber-400 font-bold">{b.order_id}</div>}
                      <div className="text-neutral-100 font-sans text-sm font-medium">{b.client_name}</div>
                      <div className="text-[11px] text-neutral-400">{b.phone}</div>
                    </td>
                    <td className="px-6 py-4 text-neutral-300">
                      {b.event_date ? new Date(b.event_date).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        b.booking_status === 'Approved'
                          ? 'bg-emerald-950 text-emerald-400'
                          : b.booking_status === 'Rejected'
                          ? 'bg-red-950 text-red-400'
                          : 'bg-amber-950 text-amber-400'
                      }`}>
                        {b.booking_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-neutral-300">{b.payment_status}</td>
                    <td className="px-6 py-4 text-right text-neutral-100 font-bold">
                      ৳{toNumericValue(b.contract_value).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-amber-400 font-bold">
                      ৳{toNumericValue(b.remaining_balance).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
