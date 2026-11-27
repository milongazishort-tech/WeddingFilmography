'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  // On login or reset pages, do not render admin chrome
  const isAuthPage = pathname === '/admin/login' || pathname === '/admin/forgot-password' || pathname === '/admin/reset-password';

  if (isAuthPage) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    try {
      await api.post('/admin/auth/logout');
    } catch {
      // ignore
    } finally {
      router.push('/admin/login');
    }
  };

  const navItems = [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Bookings & Orders', href: '/admin/bookings' },
    { label: 'Production Calendar', href: '/admin/events' },
    { label: 'Selection Rooms', href: '/admin/rooms' },
    { label: 'Financial Reports', href: '/admin/reports' },
    { label: 'Contact Inbox', href: '/admin/contacts' },
    { label: 'CMS & Content', href: '/admin/cms' },
    { label: 'Site Settings', href: '/admin/settings' },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-neutral-900 border-r border-neutral-800 flex flex-col shrink-0">
        <div className="p-6 border-b border-neutral-800">
          <Link href="/" className="font-serif text-lg tracking-wider text-neutral-100 block">
            WEDDING <span className="text-amber-400">FILMOGRAPHY</span>
          </Link>
          <span className="text-[10px] tracking-widest uppercase text-neutral-400 block mt-1 font-mono">
            Back-Office Control
          </span>
        </div>

        <nav className="p-4 flex-1 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-400/10 text-amber-400 border border-amber-400/20'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-800">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-red-400 hover:bg-neutral-800/60 rounded-lg transition text-left"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 min-w-0 bg-neutral-950 p-6 md:p-10 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
