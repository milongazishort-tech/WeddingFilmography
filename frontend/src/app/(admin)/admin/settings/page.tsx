'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api } from '@/lib/api';

interface SeasonRange {
  name: string;
  start_mmdd: string;
  end_mmdd: string;
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'branding' | 'seasons' | 'smtp'>('branding');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [form, setForm] = useState({
    phone: '',
    email: '',
    address: '',
    whatsapp_number: '',
    google_map_embed: '',
    logo_key: 'branding/logo.png',
    brand_colours: {
      primary: '#000000',
      secondary: '#D4AF37'
    },
    social_links: {
      facebook: '',
      instagram: '',
      youtube: '',
      tiktok: ''
    },
    smtp_config: {
      provider: 'resend',
      api_key: '',
      from_name: 'Wedding Filmography',
      from_email: 'bookings@weddingfilmography.com'
    },
    seasons: [
      { name: 'Peak Season', start_mmdd: '11-01', end_mmdd: '02-28' },
      { name: 'Regular Season', start_mmdd: '03-01', end_mmdd: '04-30' },
      { name: 'Off-Peak Season', start_mmdd: '05-01', end_mmdd: '10-31' }
    ] as SeasonRange[]
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      if (res.data?.data) {
        setForm((prev) => ({
          ...prev,
          ...res.data.data,
          brand_colours: { ...prev.brand_colours, ...(res.data.data.brand_colours || {}) },
          social_links: { ...prev.social_links, ...(res.data.data.social_links || {}) },
          smtp_config: { ...prev.smtp_config, ...(res.data.data.smtp_config || {}) },
          seasons: res.data.data.seasons?.length ? res.data.data.seasons : prev.seasons
        }));
      }
    } catch (err) {
      console.error('Failed to load settings', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await api.put('/admin/settings', form);
      setFeedback({ type: 'success', message: 'Settings saved and public cache revalidated.' });
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to update settings.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    setTestingEmail(true);
    setFeedback(null);
    try {
      const res = await api.post('/admin/settings/test-email', {
        recipient: form.email || undefined
      });
      setFeedback({ type: 'success', message: res.data?.message || 'Test email dispatched successfully.' });
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'SMTP test failed. Please check credentials.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setTestingEmail(false);
    }
  };

  if (loading) {
    return <div className="text-center py-24 text-neutral-400 text-sm">Loading studio settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Configuration</span>
        <h1 className="text-3xl font-serif text-neutral-100 mt-1">Site & Studio Settings</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Manage branding palette, dynamic season date windows, and transactional email infrastructure.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs font-mono ${
            feedback.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/60 border-red-500/40 text-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral-800 pb-3">
        {(['branding', 'seasons', 'smtp'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
              activeTab === tab
                ? 'bg-amber-400 text-neutral-950 font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {tab === 'branding' ? 'Branding & Contact' : tab === 'seasons' ? 'Season Windows' : 'SMTP & Gateway'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Branding & Contact Details Tab */}
        {activeTab === 'branding' && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-6">
            <h2 className="font-serif text-lg text-neutral-100">Studio Contact & Branding Palette</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Studio Phone</label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+880 1711 002233"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Inquiry Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="bookings@weddingfilmography.com"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">WhatsApp Hot-line</label>
                <input
                  type="text"
                  required
                  value={form.whatsapp_number}
                  onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                  placeholder="+880 1711 002233"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Physical Studio Address</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Road 11, Banani, Dhaka, Bangladesh"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-neutral-800">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Primary Color (Hex)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={form.brand_colours.primary}
                    onChange={(e) =>
                      setForm({ ...form, brand_colours: { ...form.brand_colours, primary: e.target.value } })
                    }
                    className="w-10 h-10 rounded border border-neutral-800 bg-neutral-950 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={form.brand_colours.primary}
                    onChange={(e) =>
                      setForm({ ...form, brand_colours: { ...form.brand_colours, primary: e.target.value } })
                    }
                    className="w-32 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs font-mono text-neutral-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Secondary / Gold Accent (Hex)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={form.brand_colours.secondary}
                    onChange={(e) =>
                      setForm({ ...form, brand_colours: { ...form.brand_colours, secondary: e.target.value } })
                    }
                    className="w-10 h-10 rounded border border-neutral-800 bg-neutral-950 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={form.brand_colours.secondary}
                    onChange={(e) =>
                      setForm({ ...form, brand_colours: { ...form.brand_colours, secondary: e.target.value } })
                    }
                    className="w-32 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs font-mono text-neutral-100"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800 space-y-4">
              <h3 className="font-serif text-sm text-neutral-200">Social Media Channels</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Facebook URL</label>
                  <input
                    type="url"
                    value={form.social_links.facebook || ''}
                    onChange={(e) =>
                      setForm({ ...form, social_links: { ...form.social_links, facebook: e.target.value } })
                    }
                    placeholder="https://facebook.com/..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Instagram URL</label>
                  <input
                    type="url"
                    value={form.social_links.instagram || ''}
                    onChange={(e) =>
                      setForm({ ...form, social_links: { ...form.social_links, instagram: e.target.value } })
                    }
                    placeholder="https://instagram.com/..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Seasons & Pricing Windows Tab */}
        {activeTab === 'seasons' && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="font-serif text-lg text-neutral-100">Dynamic Season Date Windows</h2>
              <p className="text-xs text-neutral-400 mt-1">
                Configure MM-DD boundaries used by the pricing engine to calculate winter peak rates vs regular rates.
              </p>
            </div>

            <div className="space-y-4">
              {form.seasons.map((season, idx) => (
                <div
                  key={idx}
                  className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center"
                >
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">Season Name</label>
                    <input
                      type="text"
                      required
                      value={season.name}
                      onChange={(e) => {
                        const updated = [...form.seasons];
                        updated[idx].name = e.target.value;
                        setForm({ ...form, seasons: updated });
                      }}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">Start Date (MM-DD)</label>
                    <input
                      type="text"
                      required
                      pattern="^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$"
                      value={season.start_mmdd}
                      onChange={(e) => {
                        const updated = [...form.seasons];
                        updated[idx].start_mmdd = e.target.value;
                        setForm({ ...form, seasons: updated });
                      }}
                      placeholder="11-01"
                      className="w-full bg-neutral-900 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">End Date (MM-DD)</label>
                    <input
                      type="text"
                      required
                      pattern="^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$"
                      value={season.end_mmdd}
                      onChange={(e) => {
                        const updated = [...form.seasons];
                        updated[idx].end_mmdd = e.target.value;
                        setForm({ ...form, seasons: updated });
                      }}
                      placeholder="02-28"
                      className="w-full bg-neutral-900 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100 font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SMTP Gateway Tab */}
        {activeTab === 'smtp' && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="font-serif text-lg text-neutral-100">Transactional Email Credentials</h2>
                <p className="text-xs text-neutral-400 mt-1">Configure Resend API key or custom SMTP for automated receipts and alerts.</p>
              </div>

              <button
                type="button"
                onClick={handleTestEmail}
                disabled={testingEmail}
                className="bg-neutral-800 hover:bg-neutral-700 text-amber-400 border border-amber-400/30 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition disabled:opacity-50"
              >
                {testingEmail ? 'Sending Test...' : '⚡ Test Connection'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Provider</label>
                <select
                  value={form.smtp_config.provider}
                  onChange={(e) =>
                    setForm({ ...form, smtp_config: { ...form.smtp_config, provider: e.target.value } })
                  }
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                >
                  <option value="resend">Resend API</option>
                  <option value="smtp">Standard SMTP Transporter</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">API Key / SMTP Password</label>
                <input
                  type="password"
                  value={form.smtp_config.api_key}
                  onChange={(e) =>
                    setForm({ ...form, smtp_config: { ...form.smtp_config, api_key: e.target.value } })
                  }
                  placeholder="re_xxxxxxxxxxxxxx"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Sender Name</label>
                <input
                  type="text"
                  required
                  value={form.smtp_config.from_name}
                  onChange={(e) =>
                    setForm({ ...form, smtp_config: { ...form.smtp_config, from_name: e.target.value } })
                  }
                  placeholder="Wedding Filmography"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Sender Email Address</label>
                <input
                  type="email"
                  required
                  value={form.smtp_config.from_email}
                  onChange={(e) =>
                    setForm({ ...form, smtp_config: { ...form.smtp_config, from_email: e.target.value } })
                  }
                  placeholder="bookings@weddingfilmography.com"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-8 py-3 rounded-xl text-sm transition shadow-lg disabled:opacity-50 uppercase tracking-wider font-mono"
        >
          {saving ? 'Saving...' : 'Save Configuration & Purge Cache'}
        </button>
      </form>
    </div>
  );
}
