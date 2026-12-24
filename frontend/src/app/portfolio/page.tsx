'use client';

import { useState, useEffect } from 'react';
import { Navbar, Footer } from '@/components/public/Layout';
import { api } from '@/lib/api';

import { IPortfolioMediaItem } from '@/types/public';

export default function PortfolioPage() {
  const [activeTab, setActiveTab] = useState<'Photography' | 'Cinematography'>('Cinematography');
  const [items, setItems] = useState<IPortfolioMediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchItems() {
      try {
        setLoading(true);
        const res = await api.get(`/public/portfolio?category=${activeTab}`);
        if (res.data?.success) {
          setItems(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load portfolio:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchItems();
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">Visual Gallery</span>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold mt-2 text-white">Our Masterpieces</h1>
          <p className="mt-4 text-zinc-400">
            A glimpse into the authentic celebrations, vows, and grand cinematic wedding films created by our team.
          </p>

          {/* Category Tabs */}
          <div className="mt-8 flex justify-center gap-4">
            <button
              onClick={() => setActiveTab('Cinematography')}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition ${
                activeTab === 'Cinematography'
                  ? 'bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20'
                  : 'bg-[#1A1A1A] text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              Wedding Films
            </button>
            <button
              onClick={() => setActiveTab('Photography')}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition ${
                activeTab === 'Photography'
                  ? 'bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20'
                  : 'bg-[#1A1A1A] text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              Photography Stills
            </button>
          </div>
        </div>

        {/* Gallery Content */}
        {loading ? (
          <div className="py-24 text-center text-zinc-500">Loading gallery items...</div>
        ) : items.length === 0 ? (
          <div className="py-24 text-center text-zinc-500">No media items available under this category.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div key={item._id} className="rounded-xl overflow-hidden bg-[#1A1A1A] border border-zinc-800">
                {item.media_type === 'video' && item.youtube_id ? (
                  <div className="aspect-video w-full">
                    <iframe
                      src={`https://www.youtube.com/embed/${item.youtube_id}`}
                      title="Wedding Film"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="aspect-[4/5] w-full bg-zinc-900 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image_url || '/images/packages/pkg-wedding-photography.jpg'}
                      alt="Wedding still"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = '/images/packages/pkg-wedding-photography.jpg';
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4 flex items-center justify-between text-xs text-zinc-400">
                  <span className="uppercase tracking-wider font-semibold text-[#D4AF37]">{item.package_tier} Tier</span>
                  <span>{item.category}</span>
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
