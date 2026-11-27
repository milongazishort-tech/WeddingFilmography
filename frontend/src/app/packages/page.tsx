'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar, Footer } from '@/components/public/Layout';
import { Check, Calendar, ArrowRight, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { IPackageItem } from '@/types/public';

export default function PackagesPage() {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [packages, setPackages] = useState<IPackageItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchPackages() {
      try {
        setLoading(true);
        const url = selectedDate ? `/public/packages?date=${selectedDate}` : '/public/packages';
        const res = await api.get(url);
        if (res.data?.success) {
          setPackages(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load packages:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPackages();
  }, [selectedDate]);

  const filteredPackages = packages.filter((pkg) => {
    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Photography') return pkg.type === 'Photography';
    if (selectedCategory === 'Cinematography') return pkg.type === 'Cinematography';
    if (selectedCategory === 'Combined') return pkg.type === 'Combined';
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 w-full">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">Transparent Pricing</span>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold mt-2 text-white">Curated Wedding Packages</h1>
          <p className="mt-4 text-zinc-400">
            From intimate ceremonies to royal 3-day celebrations, explore our 16 specialized cinematography & photography packages.
          </p>

          {/* Date Selector */}
          <div className="mt-8 inline-flex items-center gap-3 bg-[#1A1A1A] px-5 py-3 rounded-full border border-zinc-700 shadow-md">
            <Calendar className="w-5 h-5 text-[#D4AF37]" />
            <span className="text-sm text-zinc-300">Choose Event Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-black/40 text-white text-sm px-3 py-1.5 rounded-lg border border-zinc-700 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {[
              { label: 'All Packages (16)', value: 'All' },
              { label: 'Photography Only', value: 'Photography' },
              { label: 'Cinematography Only', value: 'Cinematography' },
              { label: 'Combined & Luxury', value: 'Combined' }
            ].map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition ${
                  selectedCategory === cat.value
                    ? 'bg-[#D4AF37] text-black font-bold shadow-lg'
                    : 'bg-[#1A1A1A] border border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Packages Grid */}
        {loading ? (
          <div className="py-20 text-center text-zinc-500 text-sm">Checking seasonal packages...</div>
        ) : filteredPackages.length === 0 ? (
          <div className="py-20 text-center text-zinc-500 text-sm">No packages found for this category.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPackages.map((pkg) => (
              <div
                key={pkg._id}
                className="relative rounded-2xl bg-[#1A1A1A] border border-zinc-800 overflow-hidden flex flex-col justify-between hover:border-[#D4AF37]/50 transition duration-300 shadow-xl group"
              >
                {/* Optional Cover Banner Image */}
                {pkg.cover_image && (
                  <div className="relative w-full aspect-[16/10] bg-neutral-950 overflow-hidden">
                    <Image
                      src={pkg.cover_image}
                      alt={pkg.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-black/30" />
                  </div>
                )}

                {/* Season Badge */}
                {pkg.active_season && (
                  <div className="absolute top-4 right-4 z-10 px-3.5 py-1 rounded-full bg-[#D4AF37] text-black text-[11px] font-bold tracking-wide uppercase flex items-center gap-1 shadow-md">
                    <Sparkles className="w-3.5 h-3.5" /> {pkg.active_season}
                  </div>
                )}

                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-mono font-semibold block">
                      {pkg.type}
                    </span>
                    <h3 className="text-2xl font-serif font-bold text-white mt-1">{pkg.name}</h3>

                    {/* Strikethrough & Highlighted Pricing */}
                    <div className="mt-4 mb-5">
                      {pkg.original_price && Number(pkg.original_price) > Number(pkg.applied_price) && (
                        <div className="text-sm text-zinc-500 line-through font-mono">
                          TK-{Number(pkg.original_price).toLocaleString()}
                        </div>
                      )}
                      <div className="text-3xl font-serif font-bold text-[#D4AF37] tracking-tight">
                        TK-{Number(pkg.applied_price).toLocaleString()}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 font-mono">
                        Advance Booking Deposit: <strong className="text-zinc-200">TK-{Number(pkg.advance_amount).toLocaleString()}</strong>
                      </p>
                    </div>

                    <hr className="border-zinc-800/80 my-5" />

                    {/* Specifications */}
                    <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 font-mono mb-4 bg-black/40 p-3 rounded-lg border border-zinc-800/60">
                      <div>
                        Team: <strong className="text-zinc-200">{pkg.team_size} Shooters</strong>
                      </div>
                      <div>
                        Photos: <strong className="text-zinc-200">{pkg.edited_photos} Stills</strong>
                      </div>
                      <div className="col-span-2">
                        Film: <strong className="text-zinc-200">{pkg.video_length}</strong>
                      </div>
                    </div>

                    {/* Inclusions */}
                    <ul className="space-y-2 text-xs text-zinc-300">
                      {pkg.inclusions.split('\n').filter((l: string) => l.trim().length > 0).map((inc: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Reserve CTA */}
                  <div className="mt-8 pt-5 border-t border-zinc-800">
                    <Link
                      href={`/book?packageId=${pkg._id}${selectedDate ? `&date=${selectedDate}` : ''}`}
                      className="w-full py-3 rounded-xl bg-[#D4AF37] hover:bg-[#C59B27] text-black font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 shadow-lg"
                    >
                      Book This Experience <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
