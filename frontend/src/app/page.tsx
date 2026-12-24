import Link from 'next/link';
import Image from 'next/image';
import { Navbar, Footer } from '@/components/public/Layout';
import { HeroVideoSlider, HeroSliderVideo } from '@/components/public/HeroVideoSlider';
import { Camera, Film, Heart, ArrowRight, CheckCircle2, Star } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface HomeCmsResponse {
  slider_videos?: HeroSliderVideo[];
  intro_heading?: string;
  intro_text?: string;
  cta_book_label?: string;
  cta_packages_label?: string;
  cta_book_visible?: boolean;
  cta_packages_visible?: boolean;
}

interface PublicTestimonial {
  _id: string;
  client_name: string;
  quote: string;
  rating: number;
}

async function getHomeData(): Promise<{ home: HomeCmsResponse | null; testimonials: PublicTestimonial[] }> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

  try {
    const [homeRes, testRes] = await Promise.all([
      fetch(`${apiUrl}/public/home`, { cache: 'no-store' }),
      fetch(`${apiUrl}/public/testimonials`, { cache: 'no-store' })
    ]);

    const homeJson = homeRes.ok ? await homeRes.json() : null;
    const testJson = testRes.ok ? await testRes.json() : null;

    return {
      home: homeJson?.data || null,
      testimonials: Array.isArray(testJson?.data) ? testJson.data : []
    };
  } catch {
    return { home: null, testimonials: [] };
  }
}

export default async function HomePage() {
  const { home, testimonials } = await getHomeData();

  const sliderVideos = [...(home?.slider_videos || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  const introHeading =
    home?.intro_heading || 'Capturing Timeless Love Stories in Pure Cinematic Brilliance';
  const introText =
    home?.intro_text ||
    'We combine documentary realism with luxury film color-grading to preserve the raw, genuine emotions of your special day.';
  const ctaPackagesLabel = home?.cta_packages_label || 'Explore 16 Packages';
  const ctaBookLabel = home?.cta_book_label || 'Book Your Date';
  const showPackagesCta = home?.cta_packages_visible ?? true;
  const showBookCta = home?.cta_book_visible ?? true;

  const highlights = [
    {
      icon: Film,
      title: 'Cinematic 4K Storytelling',
      desc: 'Multicam cinematographers, high-fidelity audio recording, and color grading tuned for timeless emotional impact.'
    },
    {
      icon: Camera,
      title: 'Candid & Editorial Stills',
      desc: 'Unobtrusive documentary coverage capturing candid laughs, spontaneous tears, and magazine-worthy couple portraits.'
    },
    {
      icon: Heart,
      title: 'Private Selection Room',
      desc: 'Select your favorite album photos in an interactive, password-protected private gallery with instant auto-save.'
    }
  ];

  const packagesPreview = [
    {
      name: 'Platinum Package',
      price: 'TK-60,000',
      oldPrice: 'TK-72,000',
      tag: 'Most Popular',
      image: '/images/packages/pkg-platinum-package.jpg',
      features: ['2 Senior Photographers + 1 Photographer', '2 Senior Cinematographers + 1 Cinematographer', 'Drone Shoot & 400 Special Edits', 'Premium 30-Page Album']
    },
    {
      name: 'Gold Package',
      price: 'TK-45,000',
      oldPrice: 'TK-55,000',
      tag: 'Grand Value',
      image: '/images/packages/pkg-gold-package.jpg',
      features: ['1 Senior Photographer + 1 Photographer', '1 Senior Cinematographer + 1 Cinematographer', 'Drone Shoot & 300 Special Edits', 'Cover Album (20 Page)']
    },
    {
      name: 'Imperial Signature',
      price: 'TK-95,000',
      oldPrice: 'TK-1,15,000',
      tag: 'Ultra Luxury',
      image: '/images/packages/pkg-royal-package.jpg',
      features: ['Chief Creative Directors + 8 Crew Members', '4K Drone Aerial Coverage & 500 Edits', 'Master Velvet Boxed Album', 'Full Raw Footage on Portable SSD']
    }
  ];

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex flex-col selection:bg-[#D4AF37]/30">
      <Navbar />

      {/* Hero Cinematic Section */}
      <section className="relative w-full py-24 md:py-32 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center bg-gradient-to-b from-[#141414] via-[#0D0D0D] to-[#0D0D0D] border-b border-zinc-800">
        <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
          Premium Wedding Cinema & Photography
        </span>
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif font-bold tracking-tight text-white max-w-4xl leading-tight">
          {introHeading}
        </h1>
        <p className="mt-6 text-lg sm:text-xl text-zinc-400 max-w-2xl leading-relaxed">
          {introText}
        </p>

        <div className="mt-10 flex flex-col sm:flex-row gap-4">
          {showPackagesCta && (
            <Link
              href="/packages"
              className="px-8 py-3.5 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] text-black font-semibold text-base transition shadow-xl shadow-[#D4AF37]/20 flex items-center justify-center gap-2"
            >
              {ctaPackagesLabel} <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          {showBookCta && (
            <Link
              href="/book"
              className="px-8 py-3.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-semibold text-base transition flex items-center justify-center"
            >
              {ctaBookLabel}
            </Link>
          )}
          <Link
            href="/portfolio"
            className="px-8 py-3.5 rounded-full bg-zinc-900/60 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 font-semibold text-base transition flex items-center justify-center"
          >
            Watch Films
          </Link>
        </div>
      </section>

      {/* Dynamic CMS YouTube Slider Showcase */}
      {sliderVideos.length > 0 && <HeroVideoSlider videos={sliderVideos} />}

      {/* Highlights / Features */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {highlights.map((h, i) => {
          const Icon = h.icon;
          return (
            <div key={i} className="p-8 rounded-2xl bg-[#1A1A1A] border border-zinc-800 hover:border-[#D4AF37]/40 transition">
              <Icon className="w-10 h-10 text-[#D4AF37] mb-4" />
              <h3 className="text-xl font-serif font-bold text-white mb-2">{h.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{h.desc}</p>
            </div>
          );
        })}
      </section>

      {/* About Us Spotlight Section */}
      <section className="py-20 md:py-28 bg-[#121212] border-y border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="relative rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl bg-zinc-900 aspect-[4/3] group">
              <Image
                src="/images/packages/pkg-senior-photo-cinema.jpg"
                alt="About Wedding Filmography Studio"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-8">
                <div>
                  <span className="text-[#D4AF37] text-xs uppercase tracking-widest font-semibold">About Our Studio</span>
                  <p className="text-white font-serif text-xl font-bold mt-1">Preserving 500+ Unforgettable Weddings Across Bangladesh</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">Who We Are</span>
              <h2 className="text-3xl sm:text-5xl font-serif font-bold text-white leading-tight">
                Crafting Timeless Heirlooms, Not Just Photographs.
              </h2>
              <p className="text-zinc-400 leading-relaxed text-base sm:text-lg">
                At Wedding Filmography, we believe a wedding is one of life’s most profound milestones. Our team of seasoned directors, documentary photographers, and master colorists works harmoniously to capture every laugh, tear, and royal ritual.
              </p>
              <div className="grid grid-cols-2 gap-6 pt-2">
                <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
                  <p className="text-2xl sm:text-3xl font-serif font-bold text-[#D4AF37]">500+</p>
                  <p className="text-xs text-zinc-400 mt-1 uppercase tracking-wider">Couples Celebrated</p>
                </div>
                <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
                  <p className="text-2xl sm:text-3xl font-serif font-bold text-[#D4AF37]">8+ Years</p>
                  <p className="text-xs text-zinc-400 mt-1 uppercase tracking-wider">Master Craftsmanship</p>
                </div>
              </div>
              <div className="pt-4">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-[#D4AF37] hover:text-[#C59B27] font-semibold text-base group"
                >
                  Read Our Full Story & Meet The Crew <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Packages Preview */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">Tailored Collections</span>
          <h2 className="text-3xl sm:text-5xl font-serif font-bold text-white mt-2">Signature Wedding Packages</h2>
          <p className="mt-4 text-zinc-400 text-base">From intimate 1-person shoots to 3-day royal multi-camera productions, find your ideal match.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {packagesPreview.map((pkg, i) => (
            <div key={i} className="rounded-2xl bg-[#161616] border border-zinc-800 overflow-hidden flex flex-col group hover:border-[#D4AF37]/50 transition shadow-xl">
              <div className="relative h-64 w-full bg-zinc-900 overflow-hidden">
                <Image
                  src={pkg.image}
                  alt={pkg.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#D4AF37] text-black shadow">
                  {pkg.tag}
                </span>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-serif font-bold text-white">{pkg.name}</h3>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="text-2xl font-bold text-[#D4AF37]">{pkg.price}</span>
                    <span className="text-sm line-through text-zinc-500">{pkg.oldPrice}</span>
                  </div>
                  <ul className="mt-6 space-y-2.5">
                    {pkg.features.map((f, fi) => (
                      <li key={fi} className="text-xs text-zinc-400 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#D4AF37] flex-shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-6 mt-6 border-t border-zinc-800">
                  <Link
                    href="/packages"
                    className="w-full py-2.5 rounded-full bg-zinc-900 hover:bg-[#D4AF37] hover:text-black border border-zinc-700 text-white font-medium text-sm transition flex items-center justify-center gap-1.5"
                  >
                    View Package Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] text-black font-semibold text-base transition shadow-lg shadow-[#D4AF37]/20"
          >
            Explore All 16 Signature Packages <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Dynamic Client Testimonials */}
      {testimonials.length > 0 && (
        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#121212] border-t border-zinc-800">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">Client Love</span>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white mt-2">Words From Our Couples</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <div key={t._id} className="p-6 rounded-2xl bg-[#1A1A1A] border border-zinc-800 space-y-4">
                  <div className="flex gap-1 text-[#D4AF37]">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <p className="text-xs font-serif font-bold text-white uppercase tracking-wider">{t.client_name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}
