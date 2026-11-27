'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar, Footer } from '@/components/public/Layout';
import { api } from '@/lib/api';
import { IPackageItem, IPaymentMethodItem, IBookingResponseData } from '@/types/public';
import { Check, ShieldCheck, Copy, CheckCircle2 } from 'lucide-react';

function BookForm() {
  const searchParams = useSearchParams();
  const packageIdParam = searchParams.get('packageId') || '';
  const dateParam = searchParams.get('date') || '';

  const [packages, setPackages] = useState<IPackageItem[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<IPaymentMethodItem[]>([]);
  const [selectedPkgId] = useState<string>(packageIdParam);
  const [eventDate, setEventDate] = useState<string>(dateParam);
  const [eventType, setEventType] = useState<string>('Wedding');
  const [venue, setVenue] = useState<string>('');
  const [specialRequests, setSpecialRequests] = useState<string>('');

  const [clientName, setClientName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');

  // Payment form
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [trxId, setTrxId] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState<string>('');
  const [paidAmount, setPaidAmount] = useState<string>('');

  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] = useState<IBookingResponseData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Generate idempotency key on mount
  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, []);

  // Fetch packages & payment methods
  useEffect(() => {
    async function loadData() {
      try {
        const [pkgRes, pmRes] = await Promise.all([
          api.get('/public/packages'),
          api.get('/public/payment-methods')
        ]);
        if (pkgRes.data?.success) setPackages(pkgRes.data.data);
        if (pmRes.data?.success) {
          setPaymentMethods(pmRes.data.data);
          if (pmRes.data.data.length > 0) {
            setSelectedMethod(pmRes.data.data[0].method_name);
          }
        }
      } catch (err) {
        console.error('Error loading checkout resources:', err);
      }
    }
    loadData();
  }, []);

  const selectedPkg = packages.find((p) => p._id === selectedPkgId) || packages[0];

  useEffect(() => {
    if (selectedPkg) {
      setPaidAmount(selectedPkg.advance_amount);
    }
  }, [selectedPkg]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount(text);
    setTimeout(() => setCopiedAccount(null), 2000);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;

    try {
      setSubmitting(true);
      setErrorMsg('');

      const payload = {
        client_name: clientName,
        phone,
        email,
        package_id: selectedPkg._id,
        event_date: new Date(eventDate || Date.now()).toISOString(),
        event_type: eventType,
        venue,
        special_requests: specialRequests,
        payment: trxId
          ? {
              method: selectedMethod,
              transaction_id: trxId,
              sender_number: senderNumber || phone,
              amount: paidAmount || selectedPkg.advance_amount
            }
          : undefined
      };

      const res = await api.post('/public/bookings', payload, {
        headers: {
          'x-idempotency-key': idempotencyKey
        }
      });

      if (res.data?.success) {
        setConfirmedBooking(res.data.data);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: { message?: string } } } };
      setErrorMsg(error.response?.data?.error?.message || 'Failed to submit booking. Please review your entries.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-[#1A1A1A] border border-green-800/60 text-center max-w-2xl mx-auto my-12">
        <div className="w-16 h-16 rounded-full bg-green-950 border border-green-600 flex items-center justify-center mx-auto text-green-400 mb-6">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-serif font-bold text-white">Booking Request Placed!</h2>
        <p className="mt-3 text-zinc-300 text-sm">
          Thank you, <strong className="text-white">{confirmedBooking.client_name}</strong>. We have received your reservation for{' '}
          <strong className="text-[#D4AF37]">{confirmedBooking.package_name}</strong>.
        </p>
        <div className="mt-6 p-4 rounded-xl bg-black/40 border border-zinc-800 text-xs text-zinc-400 space-y-2">
          <p>Booking Status: <span className="text-yellow-400 font-semibold">{confirmedBooking.booking_status}</span></p>
          <p>Payment Verification: <span className="text-zinc-200 font-semibold">{confirmedBooking.payment_status}</span></p>
          <p>Remaining Balance: <span className="text-[#D4AF37] font-semibold">BDT {Number(confirmedBooking.remaining_balance).toLocaleString()}</span></p>
        </div>
        <p className="mt-6 text-xs text-zinc-500">
          A confirmation email has been dispatched to {email}. Our team will contact you once the advance payment is verified.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleBookingSubmit} className="space-y-12">
      <div className="text-center">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">Checkout & Reserve</span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold mt-2 text-white">Finalize Your Booking</h1>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Client & Event Information */}
        <div className="lg:col-span-2 space-y-8">
          <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-zinc-800 space-y-5">
            <h3 className="text-lg font-serif font-bold text-white border-b border-zinc-800 pb-3">1. Client Contact Info</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Tanzid Hossain"
                  className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Phone Number (11 digits)</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01711002233"
                  className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tanzid@example.com"
                className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-zinc-800 space-y-5">
            <h3 className="text-lg font-serif font-bold text-white border-b border-zinc-800 pb-3">2. Event Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Event Date</label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Event Type</label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="Wedding">Wedding Ceremony</option>
                  <option value="Reception">Reception</option>
                  <option value="Engagement">Engagement</option>
                  <option value="Haldi">Gaye Holud / Mehendi</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Ceremony Venue</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Sena Kunja Hall, Dhaka Cantonment"
                className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Special Requests / Remarks</label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Any customized rituals or special moments to prioritize..."
                className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Payment Channel Accordion */}
          <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-zinc-800 space-y-5">
            <h3 className="text-lg font-serif font-bold text-white border-b border-zinc-800 pb-3 flex items-center justify-between">
              <span>3. Advance Payment Channels</span>
              <ShieldCheck className="w-5 h-5 text-green-400" />
            </h3>

            <div className="space-y-4">
              {paymentMethods.map((pm) => (
                <div
                  key={pm._id}
                  onClick={() => setSelectedMethod(pm.method_name)}
                  className={`p-4 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                    selectedMethod === pm.method_name
                      ? 'bg-[#D4AF37]/10 border-[#D4AF37]'
                      : 'bg-black/40 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-sm text-white">{pm.method_name}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">{pm.instructions || 'Direct transfer'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-xs font-mono bg-black/60 px-2.5 py-1 rounded border border-zinc-700 text-[#D4AF37]">
                      {pm.account_number}
                    </code>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyToClipboard(pm.account_number);
                      }}
                      className="p-1 rounded text-zinc-400 hover:text-white"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {copiedAccount && (
                <p className="text-xs text-green-400 text-right">Account number copied!</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-800">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Transaction ID (TRX)</label>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="e.g. 9J28A771BC"
                  className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Sender Mobile / Account</label>
                <input
                  type="text"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="Account sent from"
                  className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary & Action */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#1A1A1A] border border-zinc-800 space-y-4">
            <h4 className="text-base font-serif font-bold text-white border-b border-zinc-800 pb-2">Order Summary</h4>

            {selectedPkg && (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-zinc-300">
                  <span>Package:</span>
                  <span className="font-semibold text-white">{selectedPkg.name}</span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Total Price:</span>
                  <span className="font-bold text-white">BDT {Number(selectedPkg.applied_price).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[#D4AF37]">
                  <span>Required Advance:</span>
                  <span className="font-bold">BDT {Number(selectedPkg.advance_amount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-zinc-400 text-xs border-t border-zinc-800 pt-3">
                  <span>Remaining Balance:</span>
                  <span>BDT {(Number(selectedPkg.applied_price) - Number(selectedPkg.advance_amount)).toLocaleString()}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-6 py-3.5 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] disabled:opacity-50 text-black font-semibold text-sm transition shadow-lg shadow-[#D4AF37]/20 flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" /> {submitting ? 'Confirming...' : 'Submit Reservation'}
            </button>
            <p className="text-[11px] text-zinc-500 text-center">
              Protected by atomic idempotency. Payments are verified manually before contract lock.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function BookPage() {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex flex-col">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 w-full">
        <Suspense fallback={<div className="text-center py-20 text-zinc-500">Loading booking checkout...</div>}>
          <BookForm />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
