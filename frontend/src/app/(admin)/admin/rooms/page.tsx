'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api } from '@/lib/api';

interface PhotoRoomItem {
  _id: string;
  room_name: string;
  watermark_text: string;
  description: string;
  selection_limit: number;
  expiry_date?: string | null;
  private_link_token: string;
  is_locked: boolean;
  has_password: boolean;
  submitted_at?: string | null;
  total_photos: number;
  ready_photos: number;
  selected_photos: number;
  created_at: string;
}

interface SelectedPhotoItem {
  _id: string;
  filename: string;
  original_key: string;
  watermarked_url: string;
  client_comment: string;
  sort_order: number;
}

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<PhotoRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create Room Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    room_name: '',
    watermark_text: 'WEDDING FILMOGRAPHY',
    description: 'Please select your favorite photos for album and retouching.',
    selection_limit: '50',
    password: '',
    expiry_date: ''
  });

  // Direct Upload State
  const [uploadRoom, setUploadRoom] = useState<PhotoRoomItem | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number; statusText: string }>({
    current: 0,
    total: 0,
    statusText: ''
  });

  // Post-Upload Shareable Link Modal
  const [shareRoom, setShareRoom] = useState<{ room: PhotoRoomItem; count: number } | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Selected Photos Preview & Download Modal
  const [selectionsModal, setSelectionsModal] = useState<{
    room: PhotoRoomItem;
    photos: SelectedPhotoItem[];
    loading: boolean;
  } | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);

  // Edit Expiry Modal
  const [expiryModal, setExpiryModal] = useState<{ room: PhotoRoomItem; expiry_date: string } | null>(null);

  const loadRooms = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await api.get('/admin/rooms');
      setRooms(res.data?.data || []);
    } catch (err) {
      console.error('Failed to load photo rooms', err);
      if (!silent) setError('Failed to load photo selection rooms.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  // Poll watermark progress when any room still has pending photos
  useEffect(() => {
    const hasPending = rooms.some((r) => r.total_photos > 0 && r.ready_photos < r.total_photos);
    if (!hasPending) return;

    const timer = setInterval(() => {
      loadRooms(true);
    }, 4000);

    const handleOpenSelections = async (room: PhotoRoomItem) => {
    setSelectionsModal({ room, photos: [], loading: true });
    try {
      const res = await api.get(`/admin/rooms/${room._id}/selected-photos`);
      setSelectionsModal({
        room,
        photos: res.data?.data?.photos || [],
        loading: false
      });
    } catch {
      alert('Failed to load selected photos.');
      setSelectionsModal(null);
    }
  };

  const handleDownloadPhoto = async (roomId: string, photoId: string, filename: string) => {
    try {
      const res = await api.get(`/admin/rooms/${roomId}/photos/${photoId}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert(`Failed to download ${filename}.`);
    }
  };

  const handleDownloadAllSelected = async () => {
    if (!selectionsModal || selectionsModal.photos.length === 0) return;
    setDownloadingAll(true);
    try {
      for (const p of selectionsModal.photos) {
        await handleDownloadPhoto(selectionsModal.room._id, p._id, p.filename);
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleSaveExpiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expiryModal) return;
    try {
      await api.patch(`/admin/rooms/${expiryModal.room._id}`, {
        expiry_date: expiryModal.expiry_date || null
      });
      setExpiryModal(null);
      await loadRooms();
    } catch {
      alert('Failed to update expiry date.');
    }
  };

  return () => clearInterval(timer);
  }, [rooms, loadRooms]);

  const handleCopyLink = (room: PhotoRoomItem) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${origin}/gallery/${room.private_link_token}`;
    navigator.clipboard.writeText(link);
    setCopiedId(room._id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/rooms', {
        ...createForm,
        selection_limit: parseInt(createForm.selection_limit, 10) || 50,
        expiry_date: createForm.expiry_date || undefined,
        password: createForm.password || undefined
      });
      setCreateModalOpen(false);
      setCreateForm({
        room_name: '',
        watermark_text: 'WEDDING FILMOGRAPHY',
        description: 'Please select your favorite photos for album and retouching.',
        selection_limit: '50',
        password: '',
        expiry_date: ''
      });
      await loadRooms();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to create room.';
      alert(msg);
    }
  };

  const handleToggleLock = async (roomId: string, currentLock: boolean) => {
    try {
      await api.patch(`/admin/rooms/${roomId}/lock`, { is_locked: !currentLock });
      await loadRooms();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to update lock status.';
      alert(msg);
    }
  };

  const handleDeleteRoom = async (room: PhotoRoomItem) => {
    if (!confirm(`Delete "${room.room_name}" and all its photos permanently?`)) return;
    try {
      await api.delete(`/admin/rooms/${room._id}`);
      await loadRooms();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to delete room.';
      alert(msg);
    }
  };

  const handleExportSelections = async (roomId: string, roomName: string, format: 'csv' | 'txt') => {
    try {
      const res = await api.get(`/admin/rooms/${roomId}/export-selections?format=${format}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${roomName.replace(/\s+/g, '_')}-selections.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to export selections.');
    }
  };

  // Direct Browser-to-R2 Presigned Upload
  const handleStartUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadRoom || !selectedFiles || selectedFiles.length === 0) return;

    setUploading(true);
    setUploadProgress({ current: 0, total: selectedFiles.length, statusText: 'Requesting R2 presigned URLs...' });

    try {
      const fileList = Array.from(selectedFiles);
      const fileMetadata = fileList.map((f) => ({
        filename: f.name,
        contentType: f.type || 'image/jpeg'
      }));

      const presignRes = await api.post(`/admin/rooms/${uploadRoom._id}/photos/presign`, {
        files: fileMetadata
      });
      const presignedData: Array<{ filename: string; original_key: string; upload_url: string }> =
        presignRes.data?.data || [];

      const uploadedPhotos: Array<{ original_key: string }> = [];

      for (let i = 0; i < presignedData.length; i++) {
        const item = presignedData[i];
        const file = fileList[i];

        setUploadProgress({
          current: i + 1,
          total: fileList.length,
          statusText: `Uploading ${file.name} directly to R2 (${i + 1}/${fileList.length})...`
        });

        let uploadResponse: Response;
        try {
          uploadResponse = await fetch(item.upload_url, {
            method: 'PUT',
            body: file,
            headers: {
              'Content-Type': file.type || 'image/jpeg'
            }
          });
        } catch {
          throw new Error(
            `Could not reach R2 storage while uploading ${file.name}. Check that the R2 credentials in backend/.env are correct and that the R2 bucket CORS policy allows PUT from ${window.location.origin}.`
          );
        }

        if (!uploadResponse.ok) {
          throw new Error(`Failed to upload ${file.name} to R2 storage (HTTP ${uploadResponse.status}).`);
        }

        uploadedPhotos.push({ original_key: item.original_key });
      }

      setUploadProgress({
        current: fileList.length,
        total: fileList.length,
        statusText: 'Confirming uploads and enqueuing background watermarking...'
      });

      await api.post(`/admin/rooms/${uploadRoom._id}/photos/uploaded`, {
        photos: uploadedPhotos
      });

      const finishedRoom = uploadRoom;
      setUploadRoom(null);
      setSelectedFiles(null);
      setShareCopied(false);
      setShareRoom({ room: finishedRoom, count: uploadedPhotos.length });
      await loadRooms();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : err instanceof Error
        ? err.message
        : 'Upload failed.';
      alert(`Upload error: ${msg}`);
    } finally {
      setUploading(false);
    }
  };

  const handleOpenSelections = async (room: PhotoRoomItem) => {
    setSelectionsModal({ room, photos: [], loading: true });
    try {
      const res = await api.get(`/admin/rooms/${room._id}/selected-photos`);
      setSelectionsModal({
        room,
        photos: res.data?.data?.photos || [],
        loading: false
      });
    } catch {
      alert('Failed to load selected photos.');
      setSelectionsModal(null);
    }
  };

  const handleDownloadPhoto = async (roomId: string, photoId: string, filename: string) => {
    try {
      const res = await api.get(`/admin/rooms/${roomId}/photos/${photoId}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert(`Failed to download ${filename}.`);
    }
  };

  const handleDownloadAllSelected = async () => {
    if (!selectionsModal || selectionsModal.photos.length === 0) return;
    setDownloadingAll(true);
    try {
      for (const p of selectionsModal.photos) {
        await handleDownloadPhoto(selectionsModal.room._id, p._id, p.filename);
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleSaveExpiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expiryModal) return;
    try {
      await api.patch(`/admin/rooms/${expiryModal.room._id}`, {
        expiry_date: expiryModal.expiry_date || null
      });
      setExpiryModal(null);
      await loadRooms();
    } catch {
      alert('Failed to update expiry date.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Proofing</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">Photo Selection Rooms</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Create client proofing galleries, direct-upload high-res originals to R2, track watermarking, and export selections.
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider transition"
        >
          + Create Selection Room
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {error}
        </div>
      )}

      {/* Rooms Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-neutral-300">
            <thead className="bg-neutral-950/80 text-xs uppercase tracking-wider text-neutral-400 border-b border-neutral-800 font-mono">
              <tr>
                <th className="px-6 py-4">Room / Client</th>
                <th className="px-6 py-4">Photos Status</th>
                <th className="px-6 py-4">Selected / Target</th>
                <th className="px-6 py-4">Security / Expiry</th>
                <th className="px-6 py-4">Lock Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">Loading photo rooms...</td>
                </tr>
              ) : rooms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">
                    No photo selection rooms found. Click &quot;+ Create Selection Room&quot; to begin.
                  </td>
                </tr>
              ) : (
                rooms.map((room) => (
                  <tr key={room._id} className="hover:bg-neutral-800/40 transition">
                    <td className="px-6 py-4">
                      <div className="text-neutral-100 font-medium">{room.room_name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <a
                          href={`/gallery/${room.private_link_token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-amber-400/80 hover:text-amber-300 font-mono underline"
                        >
                          /gallery/{room.private_link_token.slice(0, 10)}... &rarr;
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(room)}
                          className="text-[10px] bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-1.5 py-0.5 rounded font-mono"
                        >
                          {copiedId === room._id ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-mono text-xs text-neutral-200">
                        {room.ready_photos} / {room.total_photos} Ready
                      </div>
                      <div className="text-[10px] text-neutral-400 font-mono">
                        Watermark: {room.watermark_text}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-serif text-amber-400 font-bold">
                        {room.selected_photos} <span className="text-neutral-400 font-normal">/ {room.selection_limit}</span>
                      </div>
                      {room.submitted_at && (
                        <div className="text-[10px] text-emerald-400 font-mono">
                          Submitted on {new Date(room.submitted_at).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono">
                      <div>{room.has_password ? '🔒 Password Protected' : '🌐 Open Link'}</div>
                      <div className="text-neutral-400 text-[10px] flex items-center gap-1.5 flex-wrap">
                        <span>{room.expiry_date ? `Expires: ${new Date(room.expiry_date).toLocaleDateString()}` : 'No Expiry'}</span>
                        {room.expiry_date && new Date(room.expiry_date) < new Date() && (
                          <button
                            type="button"
                            onClick={async () => {
                              await api.patch(`/admin/rooms/${room._id}`, { expiry_date: null });
                              await loadRooms();
                            }}
                            className="bg-red-500/20 text-red-300 border border-red-500/40 px-1.5 py-0.5 rounded hover:bg-red-500/30"
                          >
                            Expired &middot; Click to Activate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpiryModal({
                              room,
                              expiry_date: room.expiry_date ? room.expiry_date.slice(0, 10) : ''
                            })
                          }
                          className="text-amber-400 hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        room.is_locked
                          ? 'bg-red-950/60 text-red-400 border border-red-500/30'
                          : 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {room.is_locked ? 'Locked' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => setUploadRoom(room)}
                        className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 rounded text-xs transition"
                      >
                        + Upload
                      </button>

                      <button
                        onClick={() => handleToggleLock(room._id, room.is_locked)}
                        className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 rounded text-xs transition"
                      >
                        {room.is_locked ? 'Unlock' : 'Lock'}
                      </button>

                      <button
                        onClick={() => handleOpenSelections(room)}
                        disabled={room.selected_photos === 0}
                        className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded text-xs transition disabled:opacity-40"
                      >
                        View ({room.selected_photos})
                      </button>

                      <button
                        onClick={() => handleExportSelections(room._id, room.room_name, 'csv')}
                        disabled={room.selected_photos === 0}
                        className="bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 px-2.5 py-1 rounded text-xs transition disabled:opacity-40"
                      >
                        CSV
                      </button>

                      <button
                        onClick={() => handleExportSelections(room._id, room.room_name, 'txt')}
                        disabled={room.selected_photos === 0}
                        className="bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 px-2.5 py-1 rounded text-xs transition disabled:opacity-40"
                      >
                        TXT
                      </button>

                      <button
                        onClick={() => handleDeleteRoom(room)}
                        className="text-xs text-red-400 hover:text-red-300 px-2 py-1 transition"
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

      {/* Create Room Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">Create Photo Selection Room</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Room / Event Name</label>
                <input
                  type="text"
                  required
                  value={createForm.room_name}
                  onChange={(e) => setCreateForm({ ...createForm, room_name: e.target.value })}
                  placeholder="Zubair & Anika Wedding Proofing"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Selection Target Limit</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={createForm.selection_limit}
                    onChange={(e) => setCreateForm({ ...createForm, selection_limit: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Watermark Overlay Text</label>
                  <input
                    type="text"
                    required
                    value={createForm.watermark_text}
                    onChange={(e) => setCreateForm({ ...createForm, watermark_text: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Gallery Password (Optional)</label>
                  <input
                    type="password"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="Leave blank for public link"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={createForm.expiry_date}
                    onChange={(e) => setCreateForm({ ...createForm, expiry_date: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Instructions for Client</label>
                <textarea
                  rows={2}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition mt-2"
              >
                Create Room & Generate Private Token
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Direct R2 Upload Modal */}
      {uploadRoom && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <div>
                <h3 className="font-serif text-lg text-neutral-100">Upload Photos</h3>
                <p className="text-xs text-neutral-400">{uploadRoom.room_name}</p>
              </div>
              <button
                onClick={() => !uploading && setUploadRoom(null)}
                disabled={uploading}
                className="text-neutral-400 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleStartUpload} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-2">
                  Select Original High-Res Images (Browser Direct to R2)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(e) => setSelectedFiles(e.target.files)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs text-neutral-300 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-amber-400 file:text-neutral-950 hover:file:bg-amber-300 cursor-pointer"
                />
              </div>

              {selectedFiles && (
                <div className="text-xs text-neutral-300 font-mono bg-neutral-950 p-3 rounded-lg border border-neutral-800">
                  {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected ready for upload.
                </div>
              )}

              {uploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-neutral-400 font-mono">
                    <span>{uploadProgress.statusText}</span>
                    <span>
                      {uploadProgress.current} / {uploadProgress.total}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{
                        width: `${Math.round((uploadProgress.current / Math.max(1, uploadProgress.total)) * 100)}%`
                      }}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading || !selectedFiles || selectedFiles.length === 0}
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition shadow-lg disabled:opacity-50"
              >
                {uploading ? 'Uploading to R2...' : `Start Direct Upload (${selectedFiles?.length || 0})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Share Client Link Modal after Upload */}
      {shareRoom && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <div>
                <h3 className="font-serif text-lg text-emerald-400">Upload Complete!</h3>
                <p className="text-xs text-neutral-400">
                  {shareRoom.count} photo{shareRoom.count > 1 ? 's' : ''} uploaded to {shareRoom.room.room_name}.
                </p>
              </div>
              <button onClick={() => setShareRoom(null)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <p className="text-xs text-neutral-300">
              Copy and send this private link to your client. They can view the watermarked photos, select their favorites, and submit:
            </p>

            <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-800 rounded-lg p-2.5">
              <input
                type="text"
                readOnly
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}/gallery/${shareRoom.room.private_link_token}`}
                className="flex-1 bg-transparent text-xs font-mono text-amber-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/gallery/${shareRoom.room.private_link_token}`;
                  navigator.clipboard.writeText(url);
                  setShareCopied(true);
                  setTimeout(() => setShareCopied(false), 2000);
                }}
                className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-3 py-1.5 rounded text-xs"
              >
                {shareCopied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <a
                href={`/gallery/${shareRoom.room.private_link_token}`}
                target="_blank"
                rel="noreferrer"
                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-4 py-2 rounded text-xs font-semibold"
              >
                Open Client Gallery &rarr;
              </a>
              <button
                type="button"
                onClick={() => setShareRoom(null)}
                className="bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 px-4 py-2 rounded text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Photos Preview & Download Modal */}
      {selectionsModal && (
        <div className="fixed inset-0 z-50 bg-neutral-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 p-5">
              <div>
                <h3 className="font-serif text-lg text-neutral-100">
                  Selected Photos &mdash; {selectionsModal.room.room_name}
                </h3>
                <p className="text-xs text-neutral-400">
                  {selectionsModal.photos.length} photo{selectionsModal.photos.length === 1 ? '' : 's'} selected by client
                </p>
              </div>
              <div className="flex items-center gap-3">
                {selectionsModal.photos.length > 0 && (
                  <button
                    type="button"
                    disabled={downloadingAll}
                    onClick={handleDownloadAllSelected}
                    className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-3.5 py-2 rounded text-xs disabled:opacity-50"
                  >
                    {downloadingAll ? 'Downloading...' : `Download All (${selectionsModal.photos.length})`}
                  </button>
                )}
                <button
                  onClick={() => setSelectionsModal(null)}
                  className="text-neutral-400 hover:text-white text-xl font-bold"
                >
                  &times;
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {selectionsModal.loading ? (
                <p className="text-center text-neutral-400 text-sm py-12">Loading selected photos...</p>
              ) : selectionsModal.photos.length === 0 ? (
                <p className="text-center text-neutral-400 text-sm py-12">No photos selected yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {selectionsModal.photos.map((photo) => (
                    <div
                      key={photo._id}
                      className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[4/5] bg-neutral-900">
                        <img
                          src={photo.watermarked_url}
                          alt={photo.filename}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-[11px] font-mono text-neutral-300 truncate">{photo.filename}</p>
                          {photo.client_comment && (
                            <p className="text-[11px] text-amber-300 mt-1 line-clamp-2">
                              &ldquo;{photo.client_comment}&rdquo;
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadPhoto(selectionsModal.room._id, photo._id, photo.filename)}
                          className="w-full bg-neutral-800 hover:bg-amber-400 hover:text-neutral-950 text-neutral-200 text-xs font-semibold py-1.5 rounded transition"
                        >
                          Download Original
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Expiry Modal */}
      {expiryModal && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-base text-neutral-100">Update Expiry Date</h3>
              <button onClick={() => setExpiryModal(null)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={handleSaveExpiry} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Expiry Date (leave blank for No Expiry)</label>
                <input
                  type="date"
                  value={expiryModal.expiry_date}
                  onChange={(e) => setExpiryModal({ ...expiryModal, expiry_date: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div className="flex justify-between gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await api.patch(`/admin/rooms/${expiryModal.room._id}`, { expiry_date: null });
                    setExpiryModal(null);
                    await loadRooms();
                  }}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-2 rounded text-xs"
                >
                  Remove Expiry
                </button>
                <button
                  type="submit"
                  className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-4 py-2 rounded text-xs"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
