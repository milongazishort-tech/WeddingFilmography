'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { api, formatDecimalValue } from '@/lib/api';

interface PackageItem {
  _id: string;
  name: string;
  type: 'Photography' | 'Cinematography' | 'Editing' | 'Combined';
  price: number | string | { $numberDecimal: string };
  original_price?: number | string | { $numberDecimal: string } | null;
  season_prices?: Record<string, string>;
  inclusions: string | string[];
  edited_photos: number;
  video_length: string;
  team_size: number;
  advance_amount: number | string | { $numberDecimal: string };
  cover_image?: string | null;
  is_visible: boolean;
  sort_order: number;
}

interface PortfolioMedia {
  _id: string;
  media_type: 'photo' | 'video';
  category: 'Photography' | 'Cinematography';
  image_key?: string;
  image_url?: string | null;
  youtube_url?: string;
  youtube_id?: string;
  package_tier: string;
  is_featured: boolean;
  sort_order: number;
}

interface TestimonialItem {
  _id: string;
  client_name: string;
  photo_key?: string;
  quote: string;
  rating: number;
  is_visible: boolean;
  sort_order: number;
}

interface TeamMemberItem {
  _id: string;
  name: string;
  role: string;
  photo_key: string;
  sort_order: number;
  is_visible: boolean;
}

interface SliderVideo {
  youtube_url: string;
  youtube_id?: string;
  sort_order: number;
}

function getAxiosErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
    const details = err.response.data.error.details;
    if (Array.isArray(details) && details.length > 0) {
      return `${err.response.data.error.message} (${details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join(', ')})`;
    }
    return err.response.data.error.message;
  }
  return fallback;
}

function parseInclusionsList(inclusions: string | string[] | undefined): string[] {
  if (Array.isArray(inclusions)) return inclusions;
  if (typeof inclusions === 'string') {
    return inclusions.split('\n').map((l) => l.trim()).filter(Boolean);
  }
  return [];
}

export default function AdminCmsPage() {
  const [activeTab, setActiveTab] = useState<'packages' | 'portfolio' | 'home' | 'testimonials' | 'about'>('packages');
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioMedia[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [team, setTeam] = useState<TeamMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Package Modal
  const [packageModalOpen, setPackageModalOpen] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    type: 'Combined' as 'Photography' | 'Cinematography' | 'Editing' | 'Combined',
    price: '',
    original_price: '',
    advance_amount: '',
    team_size: '2',
    edited_photos: '100',
    video_length: '1 Trailer, 1 Full Video & 1 Reel',
    cover_image: '',
    sort_order: '0',
    inclusions: '',
    is_visible: true
  });

  // Portfolio Modal
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolioId, setEditingPortfolioId] = useState<string | null>(null);
  const [portfolioForm, setPortfolioForm] = useState({
    media_type: 'video' as 'photo' | 'video',
    category: 'Cinematography' as 'Photography' | 'Cinematography',
    image_key: '',
    youtube_url: '',
    package_tier: 'Signature',
    is_featured: false,
    sort_order: '0'
  });

  // Home CMS Form
  const [homeForm, setHomeForm] = useState({
    intro_heading: '',
    intro_text: '',
    cta_book_label: 'Book Your Date',
    cta_packages_label: 'Explore Packages',
    cta_book_visible: true,
    cta_packages_visible: true,
    slider_videos: [] as SliderVideo[]
  });
  const [savingHome, setSavingHome] = useState(false);

  // Testimonial Modal
  const [testimonialModalOpen, setTestimonialModalOpen] = useState(false);
  const [editingTestimonialId, setEditingTestimonialId] = useState<string | null>(null);
  const [testimonialForm, setTestimonialForm] = useState({
    client_name: '',
    quote: '',
    rating: '5',
    photo_key: '',
    is_visible: true,
    sort_order: '0'
  });

  // About & Team Form
  const [aboutForm, setAboutForm] = useState({
    story_text: '',
    why_choose_us: '',
    achievements: [] as Array<{ title: string; description: string; year: number }>
  });
  const [savingAbout, setSavingAbout] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamForm, setTeamForm] = useState({
    name: '',
    role: '',
    photo_key: '',
    sort_order: '0',
    is_visible: true
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pkgRes, portRes, homeRes, testRes, aboutRes] = await Promise.all([
        api.get('/admin/cms/packages'),
        api.get('/admin/cms/portfolio'),
        api.get('/admin/cms/home'),
        api.get('/admin/cms/testimonials'),
        api.get('/admin/cms/about')
      ]);

      setPackages(pkgRes.data?.data || []);
      setPortfolio(portRes.data?.data || []);
      setTestimonials(testRes.data?.data || []);

      const homeData = homeRes.data?.data;
      if (homeData) {
        setHomeForm({
          intro_heading: homeData.intro_heading || '',
          intro_text: homeData.intro_text || '',
          cta_book_label: homeData.cta_book_label || 'Book Your Date',
          cta_packages_label: homeData.cta_packages_label || 'Explore Packages',
          cta_book_visible: homeData.cta_book_visible ?? true,
          cta_packages_visible: homeData.cta_packages_visible ?? true,
          slider_videos: homeData.slider_videos || []
        });
      }

      const aboutData = aboutRes.data?.data;
      if (aboutData) {
        setAboutForm({
          story_text: aboutData.story_text || '',
          why_choose_us: aboutData.why_choose_us || '',
          achievements: aboutData.achievements || []
        });
        setTeam(aboutData.team_members || []);
      }
    } catch (err) {
      console.error('Failed to load CMS content', err);
      setError('Failed to load CMS content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Packages Handlers
  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: pkgForm.name.trim(),
        type: pkgForm.type,
        price: pkgForm.price.trim(),
        original_price: pkgForm.original_price.trim() || null,
        advance_amount: pkgForm.advance_amount.trim(),
        team_size: Math.max(1, parseInt(pkgForm.team_size, 10) || 1),
        edited_photos: Math.max(0, parseInt(pkgForm.edited_photos, 10) || 0),
        video_length: pkgForm.video_length.trim() || 'N/A',
        cover_image: pkgForm.cover_image.trim() || null,
        sort_order: parseInt(pkgForm.sort_order, 10) || 0,
        inclusions: pkgForm.inclusions.trim(),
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
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to save package.'));
    }
  };

  const handleTogglePackageVisibility = async (id: string) => {
    try {
      await api.patch(`/admin/cms/packages/${id}/toggle-visibility`);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to toggle visibility.'));
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (!confirm('Are you sure you want to delete this package?')) return;
    try {
      await api.delete(`/admin/cms/packages/${id}`);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to delete package.'));
    }
  };

  // Portfolio Handlers
  const handleSavePortfolioItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        media_type: portfolioForm.media_type,
        category: portfolioForm.category,
        package_tier: portfolioForm.package_tier.trim(),
        is_featured: portfolioForm.is_featured,
        sort_order: parseInt(portfolioForm.sort_order, 10) || 0
      };
      if (portfolioForm.media_type === 'photo') {
        payload.image_key = portfolioForm.image_key.trim();
      } else {
        payload.youtube_url = portfolioForm.youtube_url.trim();
      }

      if (editingPortfolioId) {
        await api.put(`/admin/cms/portfolio/${editingPortfolioId}`, payload);
      } else {
        await api.post('/admin/cms/portfolio', payload);
      }
      setPortfolioModalOpen(false);
      setEditingPortfolioId(null);
      setPortfolioForm({
        media_type: 'video',
        category: 'Cinematography',
        image_key: '',
        youtube_url: '',
        package_tier: 'Signature',
        is_featured: false,
        sort_order: '0'
      });
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to save portfolio item.'));
    }
  };

  const handleDeletePortfolioItem = async (id: string) => {
    if (!confirm('Delete this portfolio item?')) return;
    try {
      await api.delete(`/admin/cms/portfolio/${id}`);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to delete portfolio item.'));
    }
  };

  // Home CMS Handler
  const handleSaveHome = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHome(true);
    try {
      await api.put('/admin/cms/home', homeForm);
      alert('Homepage CMS updated and cache revalidated.');
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to save homepage content.'));
    } finally {
      setSavingHome(false);
    }
  };

  // Testimonials Handlers
  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        client_name: testimonialForm.client_name.trim(),
        quote: testimonialForm.quote.trim(),
        rating: Math.min(5, Math.max(1, parseInt(testimonialForm.rating, 10) || 5)),
        photo_key: testimonialForm.photo_key.trim() || undefined,
        is_visible: testimonialForm.is_visible,
        sort_order: parseInt(testimonialForm.sort_order, 10) || 0
      };
      if (editingTestimonialId) {
        await api.put(`/admin/cms/testimonials/${editingTestimonialId}`, payload);
      } else {
        await api.post('/admin/cms/testimonials', payload);
      }
      setTestimonialModalOpen(false);
      setEditingTestimonialId(null);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to save testimonial.'));
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!confirm('Delete this testimonial?')) return;
    try {
      await api.delete(`/admin/cms/testimonials/${id}`);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to delete testimonial.'));
    }
  };

  // About & Team Handlers
  const handleSaveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAbout(true);
    try {
      await api.put('/admin/cms/about', aboutForm);
      alert('About content saved and cache revalidated.');
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to save About content.'));
    } finally {
      setSavingAbout(false);
    }
  };

  const handleSaveTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: teamForm.name.trim(),
        role: teamForm.role.trim(),
        photo_key: teamForm.photo_key.trim(),
        sort_order: parseInt(teamForm.sort_order, 10) || 0,
        is_visible: teamForm.is_visible
      };
      if (editingTeamId) {
        await api.put(`/admin/cms/team/${editingTeamId}`, payload);
      } else {
        await api.post('/admin/cms/team', payload);
      }
      setTeamModalOpen(false);
      setEditingTeamId(null);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to save team member.'));
    }
  };

  const handleDeleteTeamMember = async (id: string) => {
    if (!confirm('Remove this team member?')) return;
    try {
      await api.delete(`/admin/cms/team/${id}`);
      await loadData();
    } catch (err) {
      alert(getAxiosErrorMessage(err, 'Failed to delete team member.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold font-mono">Content</span>
          <h1 className="text-3xl font-serif text-neutral-100 mt-1">CMS Management</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Manage packages, portfolio media, homepage content, testimonials, and studio team with instant cache revalidation.
          </p>
        </div>

        {activeTab === 'packages' && (
          <button
            onClick={() => {
              setEditingPackageId(null);
              setPkgForm({
                name: '',
                type: 'Combined',
                price: '',
                original_price: '',
                advance_amount: '',
                team_size: '2',
                edited_photos: '100',
                video_length: '1 Trailer, 1 Full Video & 1 Reel',
                cover_image: '',
                sort_order: String(packages.length + 1),
                inclusions: '',
                is_visible: true
              });
              setPackageModalOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
          >
            + Add New Package
          </button>
        )}

        {activeTab === 'portfolio' && (
          <button
            onClick={() => {
              setEditingPortfolioId(null);
              setPortfolioForm({
                media_type: 'video',
                category: 'Cinematography',
                image_key: '',
                youtube_url: '',
                package_tier: 'Signature',
                is_featured: false,
                sort_order: String(portfolio.length + 1)
              });
              setPortfolioModalOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
          >
            + Add Portfolio Item
          </button>
        )}

        {activeTab === 'testimonials' && (
          <button
            onClick={() => {
              setEditingTestimonialId(null);
              setTestimonialForm({
                client_name: '',
                quote: '',
                rating: '5',
                photo_key: '',
                is_visible: true,
                sort_order: String(testimonials.length + 1)
              });
              setTestimonialModalOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
          >
            + Add Testimonial
          </button>
        )}

        {activeTab === 'about' && (
          <button
            onClick={() => {
              setEditingTeamId(null);
              setTeamForm({
                name: '',
                role: '',
                photo_key: '',
                sort_order: String(team.length + 1),
                is_visible: true
              });
              setTeamModalOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition"
          >
            + Add Team Member
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-800 pb-3">
        {[
          { key: 'packages', label: `Packages (${packages.length})` },
          { key: 'portfolio', label: `Portfolio (${portfolio.length})` },
          { key: 'home', label: 'Homepage' },
          { key: 'testimonials', label: `Testimonials (${testimonials.length})` },
          { key: 'about', label: `About & Team (${team.length})` }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
              activeTab === tab.key
                ? 'bg-amber-400 text-neutral-950'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Packages Tab */}
      {activeTab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">Loading packages...</div>
          ) : packages.length === 0 ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">No packages found.</div>
          ) : (
            packages.map((pkg) => {
              const inclusionsList = parseInclusionsList(pkg.inclusions);
              const priceStr = formatDecimalValue(pkg.price);
              const advanceStr = formatDecimalValue(pkg.advance_amount);

              return (
                <div key={pkg._id} className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-serif text-lg text-neutral-100 font-medium">{pkg.name}</h3>
                      <button
                        type="button"
                        onClick={() => handleTogglePackageVisibility(pkg._id)}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                          pkg.is_visible
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {pkg.is_visible ? 'Visible' : 'Hidden'}
                      </button>
                    </div>
                    <div className="text-xs text-neutral-400 mt-1">{pkg.type}</div>
                    <div className="mt-4 font-serif text-2xl text-amber-400 font-bold">
                      ৳{Number(priceStr).toLocaleString()}
                    </div>
                    <div className="text-xs text-neutral-400 mt-0.5">
                      Advance Required: ৳{Number(advanceStr).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-neutral-400 font-mono mt-2">
                      Team: {pkg.team_size} · Photos: {pkg.edited_photos} · {pkg.video_length}
                    </div>

                    <div className="mt-4 space-y-1">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-mono font-semibold">Inclusions:</span>
                      <ul className="text-xs text-neutral-300 list-disc list-inside space-y-1 max-h-36 overflow-y-auto">
                        {inclusionsList.map((inc, i) => (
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
                          type: pkg.type || 'Combined',
                          price: formatDecimalValue(pkg.price),
                          original_price: pkg.original_price ? formatDecimalValue(pkg.original_price, '') : '',
                          advance_amount: formatDecimalValue(pkg.advance_amount),
                          team_size: String(pkg.team_size ?? 1),
                          edited_photos: String(pkg.edited_photos ?? 0),
                          video_length: pkg.video_length || 'N/A',
                          cover_image: pkg.cover_image || '',
                          sort_order: String(pkg.sort_order ?? 0),
                          inclusions: parseInclusionsList(pkg.inclusions).join('\n'),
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
              );
            })
          )}
        </div>
      )}

      {/* Portfolio Tab */}
      {activeTab === 'portfolio' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">Loading portfolio items...</div>
          ) : portfolio.length === 0 ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">No portfolio items yet.</div>
          ) : (
            portfolio.map((item) => {
              const previewUrl =
                item.media_type === 'video' && item.youtube_id
                  ? `https://img.youtube.com/vi/${item.youtube_id}/hqdefault.jpg`
                  : item.image_url || item.image_key || '';

              return (
                <div key={item._id} className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden group">
                  <div className="relative aspect-video bg-neutral-950 flex items-center justify-center">
                    {previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewUrl}
                        alt={`${item.category} ${item.package_tier}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <span className="text-xs text-neutral-500 font-mono">No Preview</span>
                    )}
                    <span className="absolute top-2 right-2 bg-neutral-950/80 text-[10px] font-mono text-amber-400 px-2 py-0.5 rounded border border-neutral-800 uppercase">
                      {item.media_type}
                    </span>
                    {item.is_featured && (
                      <span className="absolute top-2 left-2 bg-amber-400 text-neutral-950 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-center text-xs text-neutral-300 font-mono">
                      <span>{item.category}</span>
                      <span className="text-amber-400">{item.package_tier}</span>
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate mt-1 font-mono">
                      {item.youtube_url || item.image_key}
                    </div>
                    <div className="pt-3 mt-3 border-t border-neutral-800 flex justify-end gap-3">
                      <button
                        onClick={() => {
                          setEditingPortfolioId(item._id);
                          setPortfolioForm({
                            media_type: item.media_type,
                            category: item.category,
                            image_key: item.image_key || '',
                            youtube_url: item.youtube_url || '',
                            package_tier: item.package_tier,
                            is_featured: item.is_featured,
                            sort_order: String(item.sort_order ?? 0)
                          });
                          setPortfolioModalOpen(true);
                        }}
                        className="text-xs text-neutral-300 hover:text-amber-400 transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePortfolioItem(item._id)}
                        className="text-xs text-red-400 hover:text-red-300 transition"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Homepage Tab */}
      {activeTab === 'home' && (
        <form onSubmit={handleSaveHome} className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-serif text-lg text-neutral-100">Homepage Hero & Intro Content</h2>

          <div>
            <label className="block text-xs text-neutral-400 mb-1">Intro Heading</label>
            <input
              type="text"
              required
              value={homeForm.intro_heading}
              onChange={(e) => setHomeForm({ ...homeForm, intro_heading: e.target.value })}
              className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
            />
          </div>

          <div>
            <label className="block text-xs text-neutral-400 mb-1">Intro Description</label>
            <textarea
              rows={3}
              required
              value={homeForm.intro_text}
              onChange={(e) => setHomeForm({ ...homeForm, intro_text: e.target.value })}
              className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Book CTA Label</label>
              <input
                type="text"
                value={homeForm.cta_book_label}
                onChange={(e) => setHomeForm({ ...homeForm, cta_book_label: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Packages CTA Label</label>
              <input
                type="text"
                value={homeForm.cta_packages_label}
                onChange={(e) => setHomeForm({ ...homeForm, cta_packages_label: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-neutral-800">
            <div className="flex justify-between items-center">
              <span className="text-xs uppercase tracking-wider text-neutral-400 font-mono">Hero Slider YouTube Videos</span>
              <button
                type="button"
                onClick={() =>
                  setHomeForm({
                    ...homeForm,
                    slider_videos: [
                      ...homeForm.slider_videos,
                      { youtube_url: '', sort_order: homeForm.slider_videos.length + 1 }
                    ]
                  })
                }
                className="text-xs bg-neutral-800 hover:bg-neutral-700 text-amber-400 px-3 py-1 rounded"
              >
                + Add Video
              </button>
            </div>

            {homeForm.slider_videos.map((sv, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="url"
                  required
                  value={sv.youtube_url}
                  onChange={(e) => {
                    const updated = [...homeForm.slider_videos];
                    updated[idx] = { ...updated[idx], youtube_url: e.target.value, youtube_id: undefined };
                    setHomeForm({ ...homeForm, slider_videos: updated });
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    const updated = homeForm.slider_videos.filter((_, i) => i !== idx);
                    setHomeForm({ ...homeForm, slider_videos: updated });
                  }}
                  className="text-xs text-red-400 hover:text-red-300 px-2 py-1"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingHome}
            className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-6 py-2.5 rounded-lg text-xs uppercase tracking-wider transition disabled:opacity-50"
          >
            {savingHome ? 'Saving...' : 'Save Homepage & Revalidate'}
          </button>
        </form>
      )}

      {/* Testimonials Tab */}
      {activeTab === 'testimonials' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.length === 0 ? (
            <div className="col-span-full text-center py-12 text-neutral-400 text-sm">No testimonials yet.</div>
          ) : (
            testimonials.map((t) => (
              <div key={t._id} className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex justify-between items-center">
                    <h3 className="font-serif text-base text-neutral-100">{t.client_name}</h3>
                    <span className="text-amber-400 text-xs font-mono">{'★'.repeat(t.rating)}</span>
                  </div>
                  <p className="text-xs text-neutral-300 mt-3 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <div className="pt-4 border-t border-neutral-800 flex justify-between items-center">
                  <span className="text-[10px] font-mono text-neutral-400">{t.is_visible ? 'Visible' : 'Hidden'}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingTestimonialId(t._id);
                        setTestimonialForm({
                          client_name: t.client_name,
                          quote: t.quote,
                          rating: String(t.rating),
                          photo_key: t.photo_key || '',
                          is_visible: t.is_visible,
                          sort_order: String(t.sort_order ?? 0)
                        });
                        setTestimonialModalOpen(true);
                      }}
                      className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 rounded"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteTestimonial(t._id)}
                      className="text-xs text-red-400 hover:text-red-300 px-2 py-1"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* About & Team Tab */}
      {activeTab === 'about' && (
        <div className="space-y-8">
          <form onSubmit={handleSaveAbout} className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-4 max-w-3xl">
            <h2 className="font-serif text-lg text-neutral-100">Studio Story & Philosophy</h2>
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Our Story</label>
              <textarea
                rows={4}
                required
                value={aboutForm.story_text}
                onChange={(e) => setAboutForm({ ...aboutForm, story_text: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Why Choose Us</label>
              <textarea
                rows={3}
                required
                value={aboutForm.why_choose_us}
                onChange={(e) => setAboutForm({ ...aboutForm, why_choose_us: e.target.value })}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <button
              type="submit"
              disabled={savingAbout}
              className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold px-6 py-2.5 rounded-lg text-xs uppercase tracking-wider transition disabled:opacity-50"
            >
              {savingAbout ? 'Saving...' : 'Save About Page'}
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {team.map((m) => (
              <div key={m._id} className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-serif text-base text-neutral-100">{m.name}</h3>
                  <p className="text-xs text-amber-400">{m.role}</p>
                  <p className="text-[11px] text-neutral-500 font-mono mt-1 truncate">{m.photo_key}</p>
                </div>
                <div className="pt-3 border-t border-neutral-800 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setEditingTeamId(m._id);
                      setTeamForm({
                        name: m.name,
                        role: m.role,
                        photo_key: m.photo_key,
                        sort_order: String(m.sort_order ?? 0),
                        is_visible: m.is_visible
                      });
                      setTeamModalOpen(true);
                    }}
                    className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1 rounded"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteTeamMember(m._id)}
                    className="text-xs text-red-400 hover:text-red-300 px-2 py-1"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Package Form Modal */}
      {packageModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">
                {editingPackageId ? 'Edit Package' : 'Create Package'}
              </h3>
              <button onClick={() => setPackageModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSavePackage} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Package Type</label>
                  <select
                    value={pkgForm.type}
                    onChange={(e) =>
                      setPkgForm({
                        ...pkgForm,
                        type: e.target.value as 'Photography' | 'Cinematography' | 'Editing' | 'Combined'
                      })
                    }
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  >
                    <option value="Combined">Combined</option>
                    <option value="Photography">Photography</option>
                    <option value="Cinematography">Cinematography</option>
                    <option value="Editing">Editing</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Price (৳)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={pkgForm.price}
                    onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="75000"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Original Price (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={pkgForm.original_price}
                    onChange={(e) => setPkgForm({ ...pkgForm, original_price: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="90000"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Advance (৳)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={pkgForm.advance_amount}
                    onChange={(e) => setPkgForm({ ...pkgForm, advance_amount: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="25000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Team Size</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={pkgForm.team_size}
                    onChange={(e) => setPkgForm({ ...pkgForm, team_size: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Edited Photos</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={pkgForm.edited_photos}
                    onChange={(e) => setPkgForm({ ...pkgForm, edited_photos: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={pkgForm.sort_order}
                    onChange={(e) => setPkgForm({ ...pkgForm, sort_order: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Video Deliverables</label>
                  <input
                    type="text"
                    required
                    value={pkgForm.video_length}
                    onChange={(e) => setPkgForm({ ...pkgForm, video_length: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="1 Trailer, 1 Full Video & 1 Reel"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Cover Image Path / URL</label>
                  <input
                    type="text"
                    value={pkgForm.cover_image}
                    onChange={(e) => setPkgForm({ ...pkgForm, cover_image: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="/images/packages/pkg-gold.jpg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Inclusions (one per line)</label>
                <textarea
                  rows={4}
                  required
                  value={pkgForm.inclusions}
                  onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-100 font-mono text-xs"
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
              <h3 className="font-serif text-lg text-neutral-100">
                {editingPortfolioId ? 'Edit Portfolio Item' : 'Add Portfolio Item'}
              </h3>
              <button onClick={() => setPortfolioModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSavePortfolioItem} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Media Type</label>
                  <select
                    value={portfolioForm.media_type}
                    onChange={(e) => {
                      const nextType = e.target.value as 'photo' | 'video';
                      setPortfolioForm({
                        ...portfolioForm,
                        media_type: nextType,
                        category: nextType === 'photo' ? 'Photography' : 'Cinematography'
                      });
                    }}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  >
                    <option value="video">Video (YouTube)</option>
                    <option value="photo">Photo (Upload / URL / Key)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Category</label>
                  <select
                    value={portfolioForm.category}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        category: e.target.value as 'Photography' | 'Cinematography'
                      })
                    }
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  >
                    <option value="Cinematography">Cinematography</option>
                    <option value="Photography">Photography</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Package Tier</label>
                  <input
                    type="text"
                    required
                    value={portfolioForm.package_tier}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, package_tier: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="Signature / Platinum / Royal"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={portfolioForm.sort_order}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, sort_order: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
              </div>

              {portfolioForm.media_type === 'video' ? (
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">YouTube Video URL</label>
                  <input
                    type="url"
                    required
                    value={portfolioForm.youtube_url}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, youtube_url: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs text-neutral-400">Upload Photo or Paste Image URL / Key</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const res = await api.post(
                          `/admin/cms/portfolio/upload?filename=${encodeURIComponent(file.name)}`,
                          file,
                          {
                            headers: {
                              'Content-Type': file.type || 'image/jpeg'
                            }
                          }
                        );
                        if (res.data?.data?.image_key) {
                          setPortfolioForm((prev) => ({ ...prev, image_key: res.data.data.image_key }));
                        }
                      } catch (err) {
                        alert(getAxiosErrorMessage(err, 'Failed to upload portfolio photo.'));
                      }
                    }}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-300 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-amber-400 file:text-neutral-950 cursor-pointer"
                  />
                  <input
                    type="text"
                    required
                    value={portfolioForm.image_key}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, image_key: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                    placeholder="Auto-filled after upload, or paste https://... image link"
                  />
                  {portfolioForm.image_key && /^https?:\/\//i.test(portfolioForm.image_key) && (
                    <div className="mt-2 rounded border border-neutral-800 bg-neutral-950 p-2 flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={portfolioForm.image_key}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 object-cover rounded"
                      />
                      <span className="text-[11px] text-neutral-400">
                        Preview (chobi ekhane dekhale public page eo dekhabe)
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="portfolio_featured"
                  checked={portfolioForm.is_featured}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, is_featured: e.target.checked })}
                  className="rounded bg-neutral-950 border-neutral-800"
                />
                <label htmlFor="portfolio_featured" className="text-xs text-neutral-300">Feature on Homepage</label>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition mt-2"
              >
                Save Portfolio Item & Revalidate Cache
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Testimonial Modal */}
      {testimonialModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">
                {editingTestimonialId ? 'Edit Testimonial' : 'Add Testimonial'}
              </h3>
              <button onClick={() => setTestimonialModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSaveTestimonial} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  value={testimonialForm.client_name}
                  onChange={(e) => setTestimonialForm({ ...testimonialForm, client_name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  placeholder="Arif & Sanjida"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Rating (1-5)</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    required
                    value={testimonialForm.rating}
                    onChange={(e) => setTestimonialForm({ ...testimonialForm, rating: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={testimonialForm.sort_order}
                    onChange={(e) => setTestimonialForm({ ...testimonialForm, sort_order: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Client Quote</label>
                <textarea
                  rows={3}
                  required
                  value={testimonialForm.quote}
                  onChange={(e) => setTestimonialForm({ ...testimonialForm, quote: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="testimonial_visible"
                  checked={testimonialForm.is_visible}
                  onChange={(e) => setTestimonialForm({ ...testimonialForm, is_visible: e.target.checked })}
                  className="rounded bg-neutral-950 border-neutral-800"
                />
                <label htmlFor="testimonial_visible" className="text-xs text-neutral-300">Visible on website</label>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition"
              >
                Save Testimonial
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Team Member Modal */}
      {teamModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
              <h3 className="font-serif text-lg text-neutral-100">
                {editingTeamId ? 'Edit Team Member' : 'Add Team Member'}
              </h3>
              <button onClick={() => setTeamModalOpen(false)} className="text-neutral-400 text-xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSaveTeamMember} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={teamForm.name}
                  onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Role / Title</label>
                <input
                  type="text"
                  required
                  value={teamForm.role}
                  onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Photo Key / Path</label>
                <input
                  type="text"
                  required
                  value={teamForm.photo_key}
                  onChange={(e) => setTeamForm({ ...teamForm, photo_key: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-100"
                  placeholder="team/member.webp"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold py-2.5 rounded text-sm transition"
              >
                Save Team Member
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
