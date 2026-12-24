'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import axios from 'axios';
import { api } from '@/lib/api';

interface PhotoItem {
  _id: string;
  watermarked_url: string;
  is_selected: boolean;
  client_comment?: string;
  sort_order: number;
}

interface RoomMeta {
  room_name: string;
  watermark_text: string;
  description: string;
  selection_limit: number;
  selected_count: number;
  total_photos: number;
  is_locked: boolean;
  has_password: boolean;
  expiry_date?: string | null;
  submitted_at?: string | null;
}

export default function ClientGalleryPage({ params }: { params: { token: string } }) {
  const { token } = params;

  const [room, setRoom] = useState<RoomMeta | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'selected' | 'unselected'>('all');

  // Password Gate
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  // Lightbox Modal
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Comment Modal
  const [commentModal, setCommentModal] = useState<{ photoId: string; comment: string } | null>(null);

  // Submit Modal
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      // 1. Fetch Room Metadata
      const metaRes = await api.get(`/rooms/${token}`);
      setRoom(metaRes.data?.data);
      setRequiresPassword(false);

      // 2. Fetch Photos
      const photosRes = await api.get(`/rooms/${token}/photos?limit=200&filter=${filter}`);
      setPhotos(photosRes.data?.data || []);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 403 && err.response?.data?.requires_password) {
          setRequiresPassword(true);
          setRoom({
            room_name: err.response.data.data?.room_name || 'Private Client Gallery',
            watermark_text: '',
            description: '',
            selection_limit: 0,
            selected_count: 0,
            total_photos: 0,
            is_locked: false,
            has_password: true
          });
        } else {
          setErrorBanner(err.response?.data?.error?.message || err.response?.data?.message || 'Failed to load gallery.');
        }
      } else {
        setErrorBanner('An unexpected error occurred while loading the gallery.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setVerifyingPassword(true);
    try {
      await api.post(`/rooms/${token}/verify-password`, { password: passwordInput });
      await loadGallery();
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setPasswordError(err.response.data.message);
      } else {
        setPasswordError('Invalid gallery password. Please try again.');
      }
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleToggleSelect = useCallback(
    async (photoId: string) => {
      if (!room || room.is_locked) return;

      // Optimistic UI update
      setPhotos((prev) =>
        prev.map((p) => {
          if (p._id === photoId) {
            const nextState = !p.is_selected;
            return { ...p, is_selected: nextState };
          }
          return p;
        })
      );

      try {
        const res = await api.patch(`/rooms/${token}/photos/${photoId}/select`);
        const { is_selected, selected_count } = res.data?.data || {};

        setRoom((prev) => (prev ? { ...prev, selected_count } : prev));
        setPhotos((prev) =>
          prev.map((p) => (p._id === photoId ? { ...p, is_selected } : p))
        );
      } catch (err: unknown) {
        // Revert optimistic update
        setPhotos((prev) =>
          prev.map((p) => {
            if (p._id === photoId) {
              return { ...p, is_selected: !p.is_selected };
            }
            return p;
          })
        );
        const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
          ? err.response.data.error.message
          : 'Selection limit reached or gallery locked.';
        alert(msg);
      }
    },
    [room, token]
  );

  const handleSaveComment = async (photoId: string, commentText: string) => {
    try {
      await api.patch(`/rooms/${token}/photos/${photoId}/comment`, { comment: commentText });
      setPhotos((prev) =>
        prev.map((p) => (p._id === photoId ? { ...p, client_comment: commentText } : p))
      );
      setCommentModal(null);
    } catch {
      alert('Failed to save retouching comment.');
    }
  };

  const handleSubmitSelections = async () => {
    setSubmitting(true);
    try {
      const res = await api.post(`/rooms/${token}/submit`);
      const { submitted_at } = res.data?.data || {};

      setRoom((prev) => (prev ? { ...prev, is_locked: true, submitted_at } : prev));
      setSubmitModalOpen(false);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Submission failed.';
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Lightbox Keyboard Shortcuts
  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;

      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev !== null && prev < photos.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : photos.length - 1));
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (activePhoto) {
          handleToggleSelect(activePhoto._id);
        }
      } else if (e.key === 'Escape') {
        setLightboxIndex(null);
      }
    },
    [lightboxIndex, photos, activePhoto, handleToggleSelect]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // 1. Password Protection Gate
  if (requiresPassword) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl text-center">
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">
            Client Proofing Portal
          </span>
          <h1 className="text-2xl font-serif text-neutral-100 mt-2">{room?.room_name}</h1>
          <p className="text-xs text-neutral-400 mt-2">
            This private selection room is protected. Please enter your studio-provided access password.
          </p>

          {passwordError && (
            <div className="mt-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
              {passwordError}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
            <input
              type="password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter Gallery Password"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:border-amber-400 text-center tracking-widest"
            />
            <button
              type="submit"
              disabled={verifyingPassword}
              className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold py-3 rounded-lg text-sm tracking-wide transition shadow-lg disabled:opacity-50"
            >
              {verifyingPassword ? 'Verifying...' : 'Unlock Gallery'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Error Banner View
  if (errorBanner && !room) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-neutral-900 border border-red-500/30 rounded-2xl p-8 shadow-2xl text-center">
          <h2 className="text-xl font-serif text-red-400">Access Restricted</h2>
          <p className="text-sm text-neutral-300 mt-3">{errorBanner}</p>
        </div>
      </div>
    );
  }

  const selectedCount = room?.selected_count || 0;
  const selectionLimit = room?.selection_limit || 1;
  const progressPercent = Math.min(100, Math.round((selectedCount / selectionLimit) * 100));

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col pb-28">
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-30 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-semibold">
                Photo Proofing
              </span>
              {room?.is_locked && (
                <span className="bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                  &#10003; Selections Finalized & Locked
                </span>
              )}
            </div>
            <h1 className="text-xl font-serif text-neutral-100 mt-0.5">{room?.room_name}</h1>
            <p className="text-xs text-neutral-400 mt-0.5">{room?.description}</p>
          </div>

          {/* Counter and Filter Tabs */}
          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end">
            <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-2">
              <span className="text-xs text-neutral-400 font-mono">Selected:</span>
              <span className="text-sm font-bold text-amber-400 font-mono">
                {selectedCount} / {selectionLimit}
              </span>
            </div>

            <div className="flex gap-1 bg-neutral-900 border border-neutral-800 rounded-xl p-1">
              {(['all', 'selected', 'unselected'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilter(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition ${
                    filter === t
                      ? 'bg-amber-400 text-neutral-950 font-bold'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {t === 'all' ? 'All' : t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Locked Notification Banner */}
      {room?.is_locked && (
        <div className="bg-emerald-950/40 border-b border-emerald-500/30 px-6 py-3 text-center text-xs text-emerald-300">
          Selections finalized on {room.submitted_at ? new Date(room.submitted_at).toLocaleDateString() : 'recent date'}. 
          Your photo room is now locked for color grading and album production.
        </div>
      )}

      {/* Main Gallery Masonry Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {loading ? (
          <div className="text-center py-24 text-neutral-400 text-sm">Loading gallery images...</div>
        ) : photos.length === 0 ? (
          <div className="text-center py-24 text-neutral-400 text-sm">
            {filter === 'selected'
              ? 'No photos selected yet. Browse all photos and click the heart icon to add selections.'
              : 'No photos match the selected filter.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {photos.map((photo, index) => (
              <div
                key={photo._id}
                className={`group relative aspect-[4/5] bg-neutral-900 rounded-xl overflow-hidden border transition duration-200 ${
                  photo.is_selected
                    ? 'border-amber-400 ring-2 ring-amber-400/30'
                    : 'border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {/* Photo Thumbnail */}
                <div
                  className="w-full h-full cursor-pointer relative"
                  onClick={() => setLightboxIndex(index)}
                >
                  <Image
                    src={photo.watermarked_url}
                    alt={`Photo ${photo.sort_order + 1}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-neutral-950/10 group-hover:bg-neutral-950/30 transition" />
                </div>

                {/* Selection Checkmark / Heart Toggle Button */}
                <button
                  type="button"
                  disabled={room?.is_locked}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleSelect(photo._id);
                  }}
                  className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition shadow-lg ${
                    photo.is_selected
                      ? 'bg-amber-400 text-neutral-950 font-bold scale-105'
                      : 'bg-neutral-950/70 text-neutral-300 hover:text-amber-400 hover:bg-neutral-950 border border-neutral-700'
                  } ${room?.is_locked ? 'opacity-80 cursor-not-allowed' : ''}`}
                  title={photo.is_selected ? 'Deselect photo' : 'Select photo'}
                >
                  {photo.is_selected ? '✓' : '♥'}
                </button>

                {/* Comment Indicator & Trigger */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCommentModal({ photoId: photo._id, comment: photo.client_comment || '' });
                  }}
                  className={`absolute bottom-2.5 left-2.5 px-2 py-1 rounded text-[11px] flex items-center gap-1 shadow-md transition ${
                    photo.client_comment
                      ? 'bg-neutral-900/90 text-amber-300 border border-amber-400/40'
                      : 'bg-neutral-950/70 text-neutral-400 hover:text-neutral-200 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  <span>💬</span>
                  {photo.client_comment && (
                    <span className="truncate max-w-[80px] font-mono text-[10px]">
                      {photo.client_comment}
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Floating Bottom Sticky Bar */}
      {!room?.is_locked && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-neutral-900/95 backdrop-blur-md border-t border-neutral-800 p-4 shadow-2xl">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
            {/* Progress Bar & Details */}
            <div className="w-full sm:w-1/2 space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-neutral-400">Selection Target:</span>
                <span className="text-amber-400 font-bold">
                  {selectedCount} of {selectionLimit} Selected ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Finalize Button */}
            <button
              onClick={() => setSubmitModalOpen(true)}
              disabled={selectedCount === 0}
              className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-8 py-3 rounded-xl text-sm transition shadow-lg disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wider font-mono"
            >
              Lock & Finalize Selections &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Lightbox Modal */}
      {lightboxIndex !== null && activePhoto && (
        <div className="fixed inset-0 z-50 bg-neutral-950/95 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6">
          {/* Lightbox Header */}
          <div className="flex justify-between items-center text-xs text-neutral-400 font-mono">
            <div>
              <span>Photo {lightboxIndex + 1} of {photos.length}</span>
              <span className="ml-4 text-neutral-500 hidden sm:inline">
                (Press Space to select, Left/Right arrows to navigate, Esc to close)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleToggleSelect(activePhoto._id)}
                disabled={room?.is_locked}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                  activePhoto.is_selected
                    ? 'bg-amber-400 text-neutral-950'
                    : 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700'
                }`}
              >
                <span>{activePhoto.is_selected ? '✓ Selected' : '+ Select'}</span>
              </button>
              <button
                onClick={() => setLightboxIndex(null)}
                className="text-neutral-400 hover:text-neutral-100 text-2xl font-bold p-1"
              >
                &times;
              </button>
            </div>
          </div>

          {/* Lightbox Center Image with Navigation Arrows */}
          <div className="relative flex-1 flex items-center justify-center my-4">
            <button
              onClick={() =>
                setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : photos.length - 1))
              }
              className="absolute left-2 z-10 bg-neutral-900/80 hover:bg-neutral-900 text-neutral-200 hover:text-white p-3 rounded-full border border-neutral-800 transition"
            >
              &larr;
            </button>

            <div className="relative w-full h-full max-h-[75vh]">
              <Image
                src={activePhoto.watermarked_url}
                alt="Selected preview"
                fill
                unoptimized
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>

            <button
              onClick={() =>
                setLightboxIndex((prev) => (prev !== null && prev < photos.length - 1 ? prev + 1 : 0))
              }
              className="absolute right-2 z-10 bg-neutral-900/80 hover:bg-neutral-900 text-neutral-200 hover:text-white p-3 rounded-full border border-neutral-800 transition"
            >
              &rarr;
            </button>
          </div>

          {/* Lightbox Footer Retouching Comment */}
          <div className="max-w-2xl mx-auto w-full bg-neutral-900 border border-neutral-800 rounded-xl p-3 flex items-center gap-3">
            <input
              type="text"
              value={activePhoto.client_comment || ''}
              disabled={room?.is_locked}
              onChange={(e) => {
                const val = e.target.value;
                setPhotos((prev) =>
                  prev.map((p) => (p._id === activePhoto._id ? { ...p, client_comment: val } : p))
                );
              }}
              onBlur={(e) => handleSaveComment(activePhoto._id, e.target.value)}
              placeholder="Add retouching notes for editor (e.g. skin smoothing, remove background object)..."
              className="bg-transparent border-none text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none flex-1"
            />
            <span className="text-[10px] text-neutral-500 font-mono">Auto-saved</span>
          </div>
        </div>
      )}

      {/* Retouching Comment Dialog */}
      {commentModal && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-base text-neutral-100">Retouching Instructions</h3>
              <button
                onClick={() => setCommentModal(null)}
                className="text-neutral-400 hover:text-neutral-100 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <textarea
              rows={4}
              value={commentModal.comment}
              disabled={room?.is_locked}
              onChange={(e) => setCommentModal({ ...commentModal, comment: e.target.value })}
              placeholder="Add specific instructions for this photo (e.g., please remove glare from glasses, brighten shadows)..."
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs text-neutral-100 placeholder-neutral-600 focus:outline-none focus:border-amber-400"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCommentModal(null)}
                className="px-4 py-2 rounded-lg text-xs text-neutral-400 hover:text-neutral-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSaveComment(commentModal.photoId, commentModal.comment)}
                disabled={room?.is_locked}
                className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-4 py-2 rounded-lg text-xs transition"
              >
                Save Comment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal Before Permanent Submission */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="text-center space-y-2">
              <span className="text-amber-400 text-3xl">&#9888;</span>
              <h3 className="font-serif text-xl text-neutral-100">Lock & Finalize Selections?</h3>
              <p className="text-xs text-neutral-300 leading-relaxed">
                You have chosen <strong className="text-amber-400">{selectedCount}</strong> photos. 
                Submitting will permanently lock this gallery and notify our post-production team to begin editing and album compilation. 
                Further changes cannot be made after submission.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setSubmitModalOpen(false)}
                className="w-1/2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold py-2.5 rounded-lg text-xs transition"
              >
                Review More
              </button>
              <button
                onClick={handleSubmitSelections}
                disabled={submitting}
                className="w-1/2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-lg text-xs transition shadow-lg disabled:opacity-50"
              >
                {submitting ? 'Locking...' : 'Yes, Finalize Selections'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
