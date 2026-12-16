'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api } from '@/lib/api';

interface SeasonRange {
  name: string;
  start_mmdd: string;
  end_mmdd: string;
}

interface PaymentMethodItem {
  _id: string;
  method_name: string;
  account_number: string;
  account_name: string;
  bank_name?: string;
  branch?: string;
  routing_number?: string;
  instructions?: string;
  is_enabled: boolean;
  sort_order: number;
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'branding' | 'seasons' | 'smtp' | 'payments'>('branding');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>([]);
  const [pmModalOpen, setPmModalOpen] = useState(false);
  const [pmForm, setPmForm] = useState({
    method_name: '',
    account_number: '',
    account_name: 'Wedding Filmography Ltd',
    bank_name: '',
    branch: '',
    routing_number: '',
    instructions: '',
    is_enabled: true
  });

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
      { name: 'Winter Peak Season', start_mmdd: '11-01', end_mmdd: '02-28' },
      { name: 'Regular Season', start_mmdd: '03-01', end_mmdd: '10-31' }
    ] as SeasonRange[]
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, pmRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/payment-methods')
      ]);

      const d = settingsRes.data?.data;
      if (d) {
        setApiKeyConfigured(Boolean(d.smtp_config?.api_key_configured));
        setForm((prev) => ({
          phone: d.phone ?? prev.phone,
          email: d.email ?? prev.email,
          address: d.address ?? prev.address,
          whatsapp_number: d.whatsapp_number ?? prev.whatsapp_number,
          google_map_embed: d.google_map_embed ?? prev.google_map_embed,
          logo_key: d.logo_key ?? prev.logo_key,
          brand_colours: { ...prev.brand_colours, ...(d.brand_colours || {}) },
          social_links: { ...prev.social_links, ...(d.social_links || {}) },
          smtp_config: {
            provider: d.smtp_config?.provider || prev.smtp_config.provider,
            api_key: '',
            from_name: d.smtp_config?.from_name || prev.smtp_config.from_name,
            from_email: d.smtp_config?.from_email || prev.smtp_config.from_email
          },
          seasons: d.seasons?.length ? d.seasons : prev.seasons
        }));
      }

      setPaymentMethods(pmRes.data?.data || []);
    } catch (err) {
      console.error('Failed to load settings', err);
      setFeedback({ type: 'error', message: 'Failed to load site settings.' });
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
      const res = await api.put('/admin/settings', form);
      setApiKeyConfigured(Boolean(res.data?.data?.smtp_config?.api_key_configured));
      setForm((prev) => ({ ...prev, smtp_config: { ...prev.smtp_config, api_key: '' } }));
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

  const handleCreatePaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/payment-methods', {
        ...pmForm,
        sort_order: paymentMethods.length + 1
      });
      setPmModalOpen(false);
      setPmForm({
        method_name: '',
        account_number: '',
        account_name: 'Wedding Filmography Ltd',
        bank_name: '',
        branch: '',
        routing_number: '',
        instructions: '',
        is_enabled: true
      });
      await loadSettings();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to add payment channel.';
      alert(msg);
    }
  };

  const handleTogglePaymentMethod = async (id: string) => {
    try {
      await api.patch(`/admin/payment-methods/${id}/toggle`);
      await loadSettings();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to toggle payment channel.';
      alert(msg);
    }
  };

  const handleDeletePaymentMethod = async (id: string) => {
    if (!confirm('Delete this payment channel?')) return;
    try {
      await api.delete(`/admin/payment-methods/${id}`);
      await loadSettings();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to delete payment channel.';
      alert(msg);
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
          Manage branding palette, dynamic season date windows, transactional email, and payment channels.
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
      <div className="flex flex-wrap gap-2 border-b border-neutral-800 pb-3">
        {([
          { key: 'branding', label: 'Branding & Contact' },
          { key: 'seasons', label: 'Season Windows' },
          { key: 'smtp', label: 'SMTP & Gateway' },
          { key: 'payments', label: `Payment Channels (${paymentMethods.length})` }
        ] as const).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
              activeTab === tab.key
                ? 'bg-amber-400 text-neutral-950 font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'payments' ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-serif text-lg text-neutral-100">Checkout Payment Channels</h2>
              <p className="text-xs text-neutral-400 mt-1">Configure bKash, Nagad, or bank accounts displayed to clients on /book.</p>
            </div>
            <button
              type="button"
              onClick={() => setPmModalOpen(true)}
              className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
            >
              + Add Payment Channel
            </button>
          </div>

          <div className="space-y-3">
            {paymentMethods.map((pm) => (
              <div
                key={pm._id}
                className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-base text-neutral-100 font-medium">{pm.method_name}</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      pm.is_enabled ? 'bg-emerald-950 text-emerald-400' : 'bg-neutral-800 text-neutral-400'
                    }`}>
                      {pm.is_enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <div className="text-xs text-amber-400 font-mono mt-1">
                    {pm.account_number} · {pm.account_name}
                  </div>
                  {pm.instructions && <p className="text-xs text-neutral-400 mt-1">{pm.instructions}</p>}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePaymentMethod(pm._id)}
                    className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded text-xs transition"
                  >
                    {pm.is_enabled ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePaymentMethod(pm._id)}
                    className="text-xs text-red-400 hover:text-red-300 px-2 py-1"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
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
                <h3 className="font-serif text-sm text-neutral-200">Social Media & Maps</h3>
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
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">YouTube URL</label>
                    <input
                      type="url"
                      value={form.social_links.youtube || ''}
                      onChange={(e) =>
                        setForm({ ...form, social_links: { ...form.social_links, youtube: e.target.value } })
                      }
                      placeholder="https://youtube.com/..."
                      className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">TikTok URL</label>
                    <input
                      type="url"
                      value={form.social_links.tiktok || ''}
                      onChange={(e) =>
                        setForm({ ...form, social_links: { ...form.social_links, tiktok: e.target.value } })
                      }
                      placeholder="https://tiktok.com/..."
                      className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Google Map Embed URL</label>
                  <input
                    type="text"
                    value={form.google_map_embed || ''}
                    onChange={(e) => setForm({ ...form, google_map_embed: e.target.value })}
                    placeholder="https://www.google.com/maps/embed?..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Seasons & Pricing Windows Tab */}
          {activeTab === 'seasons' && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-serif text-lg text-neutral-100">Dynamic Season Date Windows</h2>
                  <p className="text-xs text-neutral-400 mt-1">
                    Configure MM-DD boundaries used by the pricing engine to calculate winter peak rates vs regular rates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      seasons: [...form.seasons, { name: 'New Season', start_mmdd: '01-01', end_mmdd: '01-31' }]
                    })
                  }
                  className="bg-neutral-800 hover:bg-neutral-700 text-amber-400 px-3 py-1.5 rounded text-xs"
                >
                  + Add Season
                </button>
              </div>

              <div className="space-y-4">
                {form.seasons.map((season, idx) => (
                  <div
                    key={idx}
                    className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
                  >
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">Season Name</label>
                      <input
                        type="text"
                        required
                        value={season.name}
                        onChange={(e) => {
                          const updated = [...form.seasons];
                          updated[idx] = { ...updated[idx], name: e.target.value };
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
                          updated[idx] = { ...updated[idx], start_mmdd: e.target.value };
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
                          updated[idx] = { ...updated[idx], end_mmdd: e.target.value };
                          setForm({ ...form, seasons: updated });
                        }}
                        placeholder="02-28"
                        className="w-full bg-neutral-900 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100 font-mono"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setForm({ ...form, seasons: form.seasons.filter((_, i) => i !== idx) })}
                      className="text-xs text-red-400 hover:text-red-300 py-2 text-left md:text-right"
                    >
                      Remove
                    </button>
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
                  <p className="text-xs text-neutral-400 mt-1">
                    Configure Resend API key or custom SMTP for automated receipts and alerts.
                    {apiKeyConfigured && (
                      <span className="ml-2 text-emerald-400 font-mono">[API Key Saved]</span>
                    )}
                  </p>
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
                  <label className="block text-xs text-neutral-400 mb-1">
                    API Key / SMTP Password {apiKeyConfigured ? '(leave blank to keep existing)' : ''}
                  </label>
                  <input
                    type="password"
                    value={form.smtp_config.api_key}
                    onChange={(e) =>
                      setForm({ ...form, smtp_config: { ...form.smtp_config, api_key: e.target.value } })
                    }
                    placeholder={apiKeyConfigured ? '•••••••••••• (saved)' : 're_xxxxxxxxxxxxxx'}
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
      )}

      {/* Add Payment Method Modal */}
      {pmModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">Add Payment Channel</h3>
              <button onClick={() => setPmModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={handleCreatePaymentMethod} className="space-y-3">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Method Name</label>
                <input
                  type="text"
                  required
                  value={pmForm.method_name}
                  onChange={(e) => setPmForm({ ...pmForm, method_name: e.target.value })}
                  placeholder="Nagad Merchant"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Account Number</label>
                  <input
                    type="text"
                    required
                    value={pmForm.account_number}
                    onChange={(e) => setPmForm({ ...pmForm, account_number: e.target.value })}
                    placeholder="01811223344"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Account Name</label>
                  <input
                    type="text"
                    required
                    value={pmForm.account_name}
                    onChange={(e) => setPmForm({ ...pmForm, account_name: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Instructions for Client</label>
                <textarea
                  rows={2}
                  value={pmForm.instructions}
                  onChange={(e) => setPmForm({ ...pmForm, instructions: e.target.value })}
                  placeholder="Send Money / Payment with your name as reference."
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition"
              >
                Save Payment Channel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
