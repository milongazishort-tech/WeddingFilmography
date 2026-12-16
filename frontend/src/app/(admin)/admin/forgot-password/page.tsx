'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { api } from '@/lib/api';

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await api.post('/admin/auth/forgot-password', { email });
      setMessage(
        res.data?.message ||
          'If an account with that email exists, password reset instructions have been sent.'
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
        setError(err.response.data.error.message);
      } else {
        setError('Unable to process password reset request.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold">Studio Portal</span>
          <h1 className="text-2xl font-serif text-neutral-100 mt-1">Reset Admin Password</h1>
          <p className="text-xs text-neutral-400 mt-2">
            Enter your administrator email address and we will send a password reset link.
          </p>
        </div>

        {message && (
          <div className="mb-6 p-4 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-sm">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-950/60 border border-red-500/50 text-red-200 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-2 font-medium">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="admin@weddingfilmography.com"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold py-3 rounded-lg text-sm tracking-wide transition shadow-lg disabled:opacity-50"
          >
            {loading ? 'Sending Reset Link...' : 'Send Reset Instructions'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/admin/login" className="text-xs text-neutral-400 hover:text-amber-400 transition">
            &larr; Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
