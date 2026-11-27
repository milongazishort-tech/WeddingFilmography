'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import axios from 'axios';
import { api } from '@/lib/api';

interface PackageItem {
  _id: string;
  name: string;
  service_type: string;
  price: number | string;
  season_prices?: Record<string, number | string>;
  inclusions: string[];
  advance_amount: number | string;
  is_visible: boolean;
}

interface PortfolioMedia {
  _id: string;
  title: string;
  category: string;
  media_type: 'Photo' | 'Video';
  thumbnail_url: string;
  media_url: string;
  tier: string;
  sort_order: number;
}

export default function AdminCmsPage() {
  const [activeTab, setActiveTab] = useState<'packages' | 'portfolio'>('packages');
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioMedia[]>([]);
  const [loading, setLoading] = useState(true);

  // Package Form Modal
  const [packageModalOpen, setPackageModalOpen] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    service_type: 'Photography & Cinematography',
    price: '',
    advance_amount: '',
    inclusions: '',
    is_visible: true
  });

  // Portfolio Form Modal
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [portfolioForm, setPortfolioForm] = useState({
    title: '',
    category: 'Wedding',
    media_type: 'Photo',
    thumbnail_url: '',
    media_url: '',
    tier: 'Signature',
    sort_order: '0'
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [pkgRes, portRes] = await Promise.all([
        api.get('/admin/cms/packages'),
        api.get('/admin/cms/portfolio')
      ]);
      setPackages(pkgRes.data?.data || []);
      setPortfolio(portRes.data?.data || []);
    } catch (err) {
      console.error('Failed to load CMS content', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: pkgForm.name,
        service_type: pkgForm.service_type,
        price: parseFloat(pkgForm.price),
        advance_amount: parseFloat(pkgForm.advance_amount),
        inclusions: pkgForm.inclusions.split('\n').filter((i) => i.trim().length > 0),
        is_visible: pkgForm.is_visible
      };

      if (editingPackageId) {
        await api.patch(`/admin/cms/packages/${editingPackageId}`, payload);
      } else {
        await api.post('/admin/cms/packages', payload);
      }
      setPackageModalOpen(false);
      setEditingPackageId(null);
      await loadData();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to save package.';
      alert(message);
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (!confirm('Are you sure you want to delete this package?')) return;
    try {
      await api.delete(`/admin/cms/packages/${id}`);
      await loadData();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to delete package.';
      alert(message);
    }
  };

  const handleSavePortfolioItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...portfolioForm,
        sort_order: parseInt(portfolioForm.sort_order, 10) || 0
      };
      await api.post('/admin/cms/portfolio', payload);
      setPortfolioModalOpen(false);
      setPortfolioForm({
        title: '',
        category: 'Wedding',
        media_type: 'Photo',
        thumbnail_url: '',
        media_url: '',
        tier: 'Signature',
        sort_order: '0'
      });
      await loadData();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to save portfolio item.';
      alert(message);
    }
  };

  const handleDeletePortfolioItem = async (id: string) => {
    if (!confirm('Delete this portfolio item?')) return;
    try {
      await api.delete(`/admin/cms/portfolio/${id}`);
      await loadData();
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) && err.response?.data?.error?.message
        ? err.response.data.error.message
        : 'Failed to delete portfolio item.';
      alert(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Content</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">CMS Management</h1>
          <p className="text-sm text-neutral-400 mt-1">Manage public packages and showcase portfolio media. Updates automatically trigger on-demand cache revalidation.</p>
        </div>

        {/* Action Button */}
        {activeTab === 'packages' ? (
          <button
            onClick={() => {
              setEditingPackageId(null);
              setPkgForm({
                name: '',
                service_type: 'Photography & Cinematography',
                price: '',
                advance_amount: '',
                inclusions: '',
                is_visible: true
              });
              setPackageModalOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
          >
            + Add New Package
          </button>
        ) : (
          <button
            onClick={() => setPortfolioModalOpen(true)}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
          >
            + Add Portfolio Item
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral-800 pb-3">
        <button
          onClick={() => setActiveTab('packages')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
            activeTab === 'packages'
              ? 'bg-amber-400 text-neutral-950'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Packages ({packages.length})
        </button>
        <button
          onClick={() => setActiveTab('portfolio')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
            activeTab === 'portfolio'
              ? 'bg-amber-400 text-neutral-950'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Portfolio Media ({portfolio.length})
        </button>
      </div>

      {/* Packages Tab Content */}
      {activeTab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">Loading packages...</div>
          ) : packages.map((pkg) => (
            <div key={pkg._id} className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="font-serif text-lg text-neutral-100 font-medium">{pkg.name}</h3>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    pkg.is_visible ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {pkg.is_visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <div className="text-xs text-neutral-400 mt-1">{pkg.service_type}</div>
                <div className="mt-4 font-serif text-2xl text-amber-400 font-bold">
                  ৳{pkg.price?.toString()}
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">
                  Advance Required: ৳{pkg.advance_amount?.toString()}
                </div>

                <div className="mt-4 space-y-1">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-mono font-semibold">Inclusions:</span>
                  <ul className="text-xs text-neutral-300 list-disc list-inside space-y-1">
                    {pkg.inclusions?.map((inc, i) => (
                      <li key={i}>{inc}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-6 border-t border-neutral-800 mt-6 flex justify-end gap-2">
                <button
                  onClick={() => {
                    setEditingPackageId(pkg._id);
                    setPkgForm({
                      name: pkg.name,
                      service_type: pkg.service_type,
                      price: pkg.price?.toString() || '',
                      advance_amount: pkg.advance_amount?.toString() || '',
                      inclusions: pkg.inclusions?.join('\n') || '',
                      is_visible: pkg.is_visible
                    });
                    setPackageModalOpen(true);
                  }}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded text-xs transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeletePackage(pkg._id)}
                  className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-500/30 px-3 py-1.5 rounded text-xs transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Portfolio Tab Content */}
      {activeTab === 'portfolio' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">Loading portfolio items...</div>
          ) : portfolio.map((item) => (
            <div key={item._id} className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden group">
              <div className="relative aspect-video bg-neutral-950">
                <Image
                  src={item.thumbnail_url}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover group-hover:scale-105 transition duration-300"
                />
                <span className="absolute top-2 right-2 bg-neutral-950/80 text-[10px] font-mono text-amber-400 px-2 py-0.5 rounded border border-neutral-800">
                  {item.media_type}
                </span>
              </div>
              <div className="p-4">
                <h4 className="font-medium text-sm text-neutral-100 truncate">{item.title}</h4>
                <div className="flex justify-between items-center text-xs text-neutral-400 mt-1 font-mono">
                  <span>{item.category}</span>
                  <span>{item.tier}</span>
                </div>
                <div className="pt-3 mt-3 border-t border-neutral-800 flex justify-end">
                  <button
                    onClick={() => handleDeletePortfolioItem(item._id)}
                    className="text-xs text-red-400 hover:text-red-300 transition"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Package Form Modal */}
      {packageModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">
                {editingPackageId ? 'Edit Package' : 'Create Package'}
              </h3>
              <button onClick={() => setPackageModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSavePackage} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Package Name</label>
                <input
                  type="text"
                  required
                  value={pkgForm.name}
                  onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  placeholder="Royal Heritage Wedding"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Price (৳)</label>
                  <input
                    type="number"
                    required
                    value={pkgForm.price}
                    onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="75000"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Advance Amount (৳)</label>
                  <input
                    type="number"
                    required
                    value={pkgForm.advance_amount}
                    onChange={(e) => setPkgForm({ ...pkgForm, advance_amount: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="25000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Inclusions (one per line)</label>
                <textarea
                  rows={4}
                  value={pkgForm.inclusions}
                  onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100 font-mono text-xs"
                  placeholder="2 Senior Cinematographers&#10;1 Drone Operator&#10;Full HD Teaser (3-5 min)"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_visible"
                  checked={pkgForm.is_visible}
                  onChange={(e) => setPkgForm({ ...pkgForm, is_visible: e.target.checked })}
                  className="rounded bg-neutral-950 border-neutral-800"
                />
                <label htmlFor="is_visible" className="text-xs text-neutral-300">Visible on public pricing page</label>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition mt-2"
              >
                Save Package & Trigger Revalidation
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Portfolio Item Modal */}
      {portfolioModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">Add Portfolio Item</h3>
              <button onClick={() => setPortfolioModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSavePortfolioItem} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={portfolioForm.title}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, title: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  placeholder="Zubair & Anika Wedding Highlights"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Category</label>
                  <select
                    value={portfolioForm.category}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, category: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  >
                    <option value="Wedding">Wedding</option>
                    <option value="Holud">Holud</option>
                    <option value="Reception">Reception</option>
                    <option value="Engagement">Engagement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Media Type</label>
                  <select
                    value={portfolioForm.media_type}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, media_type: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  >
                    <option value="Photo">Photo</option>
                    <option value="Video">Video</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Thumbnail URL</label>
                <input
                  type="url"
                  required
                  value={portfolioForm.thumbnail_url}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, thumbnail_url: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  placeholder="https://images.unsplash.com/photo-..."
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Media URL (Video Link or High-Res Image)</label>
                <input
                  type="url"
                  required
                  value={portfolioForm.media_url}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, media_url: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition mt-2"
              >
                Add Item & Revalidate Cache
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
