'use client';

import { useState } from 'react';
import { Navbar, Footer } from '@/components/public/Layout';
import { api } from '@/lib/api';
import { Phone, Mail, MapPin, Send, MessageSquare } from 'lucide-react';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim()
    };

    // Client-side validation (mirrors backend rules)
    if (payload.name.length < 2) {
      setErrorMsg('Name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
      setErrorMsg('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (payload.message.length < 5) {
      setErrorMsg('Message must be at least 5 characters.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      const res = await api.post('/public/contact', payload);
      if (res.data?.success) {
        setSubmitted(true);
        setForm({ name: '', email: '', message: '' });
      }
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { error?: { message?: string; details?: { field?: string; message?: string }[] } } };
      };
      const apiError = error.response?.data?.error;
      const detailMsg = apiError?.details?.map((d) => d.message).filter(Boolean).join(' ');
      setErrorMsg(detailMsg || apiError?.message || 'Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 w-full">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">Get In Touch</span>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold mt-2 text-white">Let’s Connect</h1>
          <p className="mt-4 text-zinc-400">
            Have questions about dates, custom requirements, or destination weddings? Reach out to our studio directors.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Details */}
          <div className="space-y-8">
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-[#1A1A1A] border border-zinc-800">
              <Phone className="w-6 h-6 text-[#D4AF37] shrink-0 mt-1" />
              <div>
                <h4 className="font-semibold text-white">Phone & WhatsApp</h4>
                <p className="text-sm text-zinc-400 mt-1">+880 1711 002233</p>
                <a
                  href="https://wa.me/8801711002233"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] hover:underline mt-2 font-semibold"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-[#1A1A1A] border border-zinc-800">
              <Mail className="w-6 h-6 text-[#D4AF37] shrink-0 mt-1" />
              <div>
                <h4 className="font-semibold text-white">Email Inquiries</h4>
                <p className="text-sm text-zinc-400 mt-1">bookings@weddingfilmography.com</p>
                <p className="text-xs text-zinc-500 mt-1">Typical reply time: within 2 hours</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-[#1A1A1A] border border-zinc-800">
              <MapPin className="w-6 h-6 text-[#D4AF37] shrink-0 mt-1" />
              <div>
                <h4 className="font-semibold text-white">Studio Address</h4>
                <p className="text-sm text-zinc-400 mt-1">
                  House 12, Road 4, Dhanmondi, Dhaka 1209, Bangladesh
                </p>
                <p className="text-xs text-zinc-500 mt-1">Visits by appointment only</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-zinc-800">
            {submitted ? (
              <div className="text-center py-12">
                <h3 className="text-2xl font-serif font-bold text-[#D4AF37]">Message Received!</h3>
                <p className="text-zinc-400 mt-2 text-sm">
                  Thank you for reaching out. One of our producers will contact you shortly.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-6 px-6 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs text-white"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="p-3.5 rounded-lg bg-red-900/30 border border-red-700 text-red-200 text-xs">
                    {errorMsg}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">Your Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-black/50 border border-zinc-700 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    placeholder="e.g. Tanzid Hossain"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">Email Address</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-black/50 border border-zinc-700 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    placeholder="e.g. tanzid@example.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">Message</label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full bg-black/50 border border-zinc-700 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    placeholder="Tell us about your event date, venue, and vision..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] disabled:opacity-50 text-black font-semibold text-sm transition flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
