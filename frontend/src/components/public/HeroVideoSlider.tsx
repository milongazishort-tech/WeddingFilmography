'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';

export interface HeroSliderVideo {
  _id?: string;
  youtube_url: string;
  youtube_id: string;
  sort_order?: number;
}

export function HeroVideoSlider({ videos }: { videos: HeroSliderVideo[] }) {
  const validVideos = (videos || []).filter((v) => v.youtube_id);
  const [activeIndex, setActiveIndex] = useState(0);

  if (validVideos.length === 0) {
    return null;
  }

  const safeIndex = activeIndex < validVideos.length ? activeIndex : 0;
  const activeVideo = validVideos[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : validVideos.length - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev < validVideos.length - 1 ? prev + 1 : 0));
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">
            Featured Wedding Films
          </span>
          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white mt-1">
            Cinema Showcase
          </h2>
        </div>

        {validVideos.length > 1 && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-zinc-400">
              Film {safeIndex + 1} of {validVideos.length}
            </span>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous film"
              className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next film"
              className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main Embedded Player */}
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl">
        <iframe
          key={activeVideo.youtube_id}
          src={`https://www.youtube.com/embed/${activeVideo.youtube_id}?rel=0`}
          title={`Featured Wedding Film ${safeIndex + 1}`}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>

      {/* Video Switcher Thumbnails */}
      {validVideos.length > 1 && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {validVideos.map((vid, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`${vid.youtube_id}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group relative aspect-video rounded-xl overflow-hidden border transition text-left ${
                  isSelected
                    ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40'
                    : 'border-zinc-800 hover:border-zinc-600 opacity-75 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://img.youtube.com/vi/${vid.youtube_id}/hqdefault.jpg`}
                  alt={`Film thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                      isSelected ? 'bg-[#D4AF37] text-black' : 'bg-black/70 text-white'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                </div>
                <span className="absolute bottom-1.5 left-2 text-[10px] font-mono bg-black/70 text-zinc-200 px-1.5 py-0.5 rounded">
                  Film {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
