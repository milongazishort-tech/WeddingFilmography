'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api, formatDecimalValue } from '@/lib/api';

interface Payment {
  _id: string;
  method: string;
  transaction_id: string;
  sender_number?: string;
  amount: number | string | { $numberDecimal: string };
  status: string;
  notes?: string;
  created_at: string;
}

interface Booking {
  _id: string;
  order_id?: string;
  client_name: string;
  phone: string;
  email: string;
  event_date: string;
  event_type: string;
  venue?: string;
  special_requests?: string;
  package_snapshot: {
    name: string;
    type?: string;
    applied_price: number | string | { $numberDecimal: string };
    season?: string;
    advance_amount: number | string | { $numberDecimal: string };
  };
  booking_status: string;
  payment_status: string;
  remaining_balance: number | string | { $numberDecimal: string };
  payments: Payment[];
  created_at: string;
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Selected booking for payments modal
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    method: 'bKash',
    transaction_id: '',
    sender_number: '',
    amount: '',
    status: 'Verified' as 'Verified' | 'Pending',
    notes: ''
  });

  // Rejection reason modal
  const [rejectModalBooking, setRejectModalBooking] = useState<Booking | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      params.set('limit', '50');

      const res = await api.get(`/admin/bookings?${params.toString()}`);
      const list: Booking[] = res.data?.data || [];
      setBookings(list);
      setSelectedBooking((prev) => (prev ? list.find((item) => item._id === prev._id) || null : null));
    } catch (err) {
      console.error('Failed to load bookings', err);
      setError('Failed to load bookings from server.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBookings();
  };

  const handleStatusChange = async (id: string, status: 'Approved' | 'Rejected', reason?: string) => {
    if (status === 'Approved' && !confirm('Approve this booking, generate Order ID, and notify the client?')) return;
    setActionLoading(id);
    try {
      await api.patch(`/admin/bookings/${id}/status`, { status, reason });
      setRejectModalBooking(null);
      setRejectReason('');
      await loadBookings();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Status update failed.';
      alert(message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDownloadReceipt = async (id: string, orderId?: string) => {
    try {
      const res = await api.get(`/admin/bookings/${id}/receipt`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Receipt-${(orderId || 'Booking').replace(/\s+/g, '')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Could not generate receipt PDF.');
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;
    try {
      const res = await api.post(`/admin/bookings/${selectedBooking._id}/payments`, {
        method: paymentForm.method,
        transaction_id: paymentForm.transaction_id,
        sender_number: paymentForm.sender_number || 'N/A',
        amount: paymentForm.amount,
        status: paymentForm.status,
        notes: paymentForm.notes || undefined
      });
      const updatedBooking: Booking | undefined = res.data?.data?.booking;
      if (updatedBooking) {
        setSelectedBooking(updatedBooking);
      }
      setPaymentForm({
        method: 'bKash',
        transaction_id: '',
        sender_number: '',
        amount: '',
        status: 'Verified',
        notes: ''
      });
      await loadBookings();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Payment submission failed.';
      alert(message);
    }
  };

  const handleVerifyPayment = async (bookingId: string, paymentId: string, status: 'Verified' | 'Rejected') => {
    try {
      const res = await api.patch(`/admin/bookings/${bookingId}/payments/${paymentId}`, { status });
      const updatedBooking: Booking | undefined = res.data?.data?.booking;
      if (updatedBooking) {
        setSelectedBooking(updatedBooking);
      }
      await loadBookings();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Payment verification failed.';
      alert(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Operations</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">Bookings & Orders</h1>
          <p className="text-sm text-neutral-400 mt-1">Review bookings, approve client dates, track installment payments, and issue receipts.</p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-auto flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, phone, email, or order ID..."
            className="bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:border-amber-400 flex-1 max-w-md"
          />
          <button
            type="submit"
            className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-4 py-2 rounded-lg text-sm transition"
          >
            Search
          </button>
        </form>

        <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
          {['', 'Pending', 'Approved', 'Rejected'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-amber-400 text-neutral-950 font-bold'
                  : 'bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {status || 'All Statuses'}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-neutral-300">
            <thead className="bg-neutral-950/80 text-xs uppercase tracking-wider text-neutral-400 border-b border-neutral-800 font-mono">
              <tr>
                <th className="px-6 py-4">Order / Client</th>
                <th className="px-6 py-4">Event Details</th>
                <th className="px-6 py-4">Package</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Remaining</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">Loading bookings...</td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">No bookings match the criteria.</td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-neutral-800/40 transition">
                    <td className="px-6 py-4">
                      {b.order_id && (
                        <div className="text-amber-400 font-mono font-bold text-xs">{b.order_id}</div>
                      )}
                      <div className="text-neutral-100 font-medium">{b.client_name}</div>
                      <div className="text-xs text-neutral-400 font-mono">{b.phone}</div>
                      <div className="text-[11px] text-neutral-500">{b.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-200">{new Date(b.event_date).toLocaleDateString()}</div>
                      <div className="text-[11px] text-amber-400/80 font-mono">{b.event_type}</div>
                      <div className="text-xs text-neutral-400 truncate max-w-xs">{b.venue || 'Venue TBD'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-200">{b.package_snapshot?.name || 'Custom'}</div>
                      <div className="text-xs text-amber-400/80 font-mono">
                        ৳{Number(formatDecimalValue(b.package_snapshot?.applied_price)).toLocaleString()} ({b.package_snapshot?.season || 'Regular'})
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        b.booking_status === 'Approved'
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                          : b.booking_status === 'Rejected'
                          ? 'bg-red-950/60 text-red-400 border border-red-500/30'
                          : 'bg-amber-950/60 text-amber-400 border border-amber-500/30'
                      }`}>
                        {b.booking_status}
                      </span>
                      <div>
                        <span className="text-[11px] text-neutral-400 block font-mono">{b.payment_status}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono font-medium text-neutral-200">
                      ৳{Number(formatDecimalValue(b.remaining_balance)).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      {b.booking_status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(b._id, 'Approved')}
                            disabled={actionLoading === b._id}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 rounded text-xs transition disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              setRejectModalBooking(b);
                              setRejectReason('');
                            }}
                            disabled={actionLoading === b._id}
                            className="bg-red-900/60 hover:bg-red-800 text-red-200 px-2.5 py-1 rounded text-xs transition disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {b.booking_status === 'Approved' && (
                        <button
                          onClick={() => handleDownloadReceipt(b._id, b.order_id)}
                          className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 rounded text-xs transition"
                        >
                          Receipt
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedBooking(b)}
                        className="bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 px-2.5 py-1 rounded text-xs transition"
                      >
                        Payments ({b.payments?.length || 0})
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rejection Reason Modal */}
      {rejectModalBooking && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="text-lg font-serif text-neutral-100">Reject Booking Request</h3>
              <button
                onClick={() => setRejectModalBooking(null)}
                className="text-neutral-400 hover:text-neutral-100 text-xl font-bold"
              >
                &times;
              </button>
            </div>
            <p className="text-xs text-neutral-400">
              Optionally provide a reason for <strong className="text-neutral-200">{rejectModalBooking.client_name}</strong> (included in the notification email):
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Selected date is unavailable or advance Transaction ID could not be verified."
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectModalBooking(null)}
                className="px-4 py-2 rounded-lg text-xs text-neutral-400 hover:text-neutral-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleStatusChange(rejectModalBooking._id, 'Rejected', rejectReason)}
                disabled={actionLoading === rejectModalBooking._id}
                className="bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 rounded-lg text-xs transition disabled:opacity-50"
              >
                {actionLoading === rejectModalBooking._id ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payments Drawer / Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-4">
              <div>
                <h3 className="text-lg font-serif text-neutral-100">
                  Payments: {selectedBooking.order_id || selectedBooking.client_name}
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Remaining Balance: ৳{Number(formatDecimalValue(selectedBooking.remaining_balance)).toLocaleString()} ({selectedBooking.payment_status})
                </p>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="text-neutral-400 hover:text-neutral-100 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            {selectedBooking.special_requests && (
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs text-neutral-300">
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-mono block mb-1">Client Requests:</span>
                {selectedBooking.special_requests}
              </div>
            )}

            {/* List Existing Payments */}
            <div className="space-y-3">
              <h4 className="text-xs uppercase tracking-wider text-neutral-400 font-semibold font-mono">Payment History</h4>
              {selectedBooking.payments?.length === 0 ? (
                <p className="text-xs text-neutral-400">No recorded payments.</p>
              ) : (
                selectedBooking.payments.map((p) => (
                  <div key={p._id} className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 flex justify-between items-center text-xs gap-3">
                    <div>
                      <div className="font-medium text-neutral-200">
                        {p.method} — <span className="text-amber-400 font-mono">৳{Number(formatDecimalValue(p.amount)).toLocaleString()}</span>
                      </div>
                      <div className="text-neutral-400 font-mono mt-0.5">
                        TxID: {p.transaction_id} {p.sender_number && p.sender_number !== 'N/A' ? `(${p.sender_number})` : ''}
                      </div>
                      {p.notes && <div className="text-neutral-400 text-[11px] mt-0.5">{p.notes}</div>}
                      <div className="text-neutral-500 text-[10px]">{new Date(p.created_at).toLocaleString()}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        p.status === 'Verified'
                          ? 'bg-emerald-950 text-emerald-400'
                          : p.status === 'Rejected'
                          ? 'bg-red-950 text-red-400'
                          : 'bg-amber-950 text-amber-400'
                      }`}>
                        {p.status}
                      </span>
                      {p.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleVerifyPayment(selectedBooking._id, p._id, 'Verified')}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 rounded text-[10px] transition"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => handleVerifyPayment(selectedBooking._id, p._id, 'Rejected')}
                            className="bg-red-900/70 hover:bg-red-800 text-red-200 px-2 py-1 rounded text-[10px] transition"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add Installment Form */}
            <form onSubmit={handleAddPayment} className="space-y-4 border-t border-neutral-800 pt-4">
              <h4 className="text-xs uppercase tracking-wider text-neutral-400 font-semibold font-mono">Record Installment</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Method</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Amount (৳)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                    placeholder="5000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Transaction ID</label>
                  <input
                    type="text"
                    required
                    value={paymentForm.transaction_id}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transaction_id: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                    placeholder="8N76AS21"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Sender Number (Optional)</label>
                  <input
                    type="text"
                    value={paymentForm.sender_number}
                    onChange={(e) => setPaymentForm({ ...paymentForm, sender_number: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                    placeholder="017XXXXXXXX"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Initial Verification Status</label>
                  <select
                    value={paymentForm.status}
                    onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value as 'Verified' | 'Pending' })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                  >
                    <option value="Verified">Verified (Update Balance Now)</option>
                    <option value="Pending">Pending Verification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Notes (Optional)</label>
                  <input
                    type="text"
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                    placeholder="Second installment"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2 rounded text-xs transition"
              >
                Record Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
