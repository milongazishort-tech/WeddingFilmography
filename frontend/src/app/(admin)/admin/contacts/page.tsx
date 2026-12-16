'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api } from '@/lib/api';

interface ContactItem {
  _id: string;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function AdminContactsPage() {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>(''); // '' | 'true' | 'false'

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter) params.set('is_read', filter);

      const res = await api.get(`/admin/contacts?${params.toString()}`);
      setContacts(res.data?.data || []);
    } catch (err) {
      console.error('Failed to load contacts', err);
      setError('Failed to load client inquiries.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const handleToggleRead = async (id: string, currentRead: boolean) => {
    try {
      await api.patch(`/admin/contacts/${id}/read`, { is_read: !currentRead });
      await loadContacts();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to update read status.';
      alert(msg);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this inquiry?')) return;
    try {
      await api.delete(`/admin/contacts/${id}`);
      await loadContacts();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to delete message.';
      alert(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Inbox</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">Client Inquiries</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Review and respond to messages submitted through the public website contact form.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-1 bg-neutral-900 border border-neutral-800 rounded-xl p-1">
          {[
            { label: 'All Inquiries', value: '' },
            { label: 'Unread Only', value: 'false' },
            { label: 'Read', value: 'true' }
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => setFilter(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === t.value
                  ? 'bg-amber-400 text-neutral-950 font-bold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inquiries Table */}
      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {error}
        </div>
      )}

      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-neutral-300">
            <thead className="bg-neutral-950/80 text-xs uppercase tracking-wider text-neutral-400 border-b border-neutral-800 font-mono">
              <tr>
                <th className="px-6 py-4">Sender</th>
                <th className="px-6 py-4">Message</th>
                <th className="px-6 py-4">Received</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-400">Loading inquiries...</td>
                </tr>
              ) : contacts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-400">
                    No client inquiries in inbox.
                  </td>
                </tr>
              ) : (
                contacts.map((c) => (
                  <tr key={c._id} className="hover:bg-neutral-800/40 transition">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-neutral-100 font-medium">{c.name}</div>
                      <a
                        href={`mailto:${c.email}`}
                        className="text-xs text-amber-400 hover:text-amber-300 font-mono underline"
                      >
                        {c.email}
                      </a>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs text-neutral-300 line-clamp-3 max-w-xl leading-relaxed whitespace-pre-wrap">
                        {c.message}
                      </p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs font-mono text-neutral-400">
                      {new Date(c.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        c.is_read
                          ? 'bg-neutral-800 text-neutral-400'
                          : 'bg-amber-950 text-amber-400 border border-amber-500/30'
                      }`}>
                        {c.is_read ? 'Read' : 'Unread'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => handleToggleRead(c._id, c.is_read)}
                        className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 rounded text-xs transition"
                      >
                        {c.is_read ? 'Mark Unread' : 'Mark Read'}
                      </button>

                      <a
                        href={`mailto:${c.email}?subject=Re:%20Wedding%20Filmography%20Inquiry`}
                        className="bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 px-2.5 py-1 rounded text-xs transition inline-block"
                      >
                        Reply
                      </a>

                      <button
                        onClick={() => handleDelete(c._id)}
                        className="text-xs text-red-400 hover:text-red-300 transition px-2 py-1"
                      >
                        Delete
                      </button>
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
