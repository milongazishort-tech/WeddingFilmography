import Link from 'next/link';
import Image from 'next/image';
import { Navbar, Footer } from '@/components/public/Layout';
import { Award, Camera, Film, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'About Us | Wedding Filmography - Luxury Wedding Cinema & Photography',
  description: 'Learn about our passion, our master creative crew, and our documentary filmmaking philosophy capturing wedding stories across Bangladesh.'
};

export default function AboutPage() {
  const stats = [
    { number: '500+', label: 'Weddings Captured' },
    { number: '8+ Years', label: 'Artistic Experience' },
    { number: '100%', label: 'Five-Star Client Love' },
    { number: '16', label: 'Tailored Signature Packages' },
  ];

  const values = [
    {
      icon: Film,
      title: 'Cinematic Storytelling',
      desc: 'We do not just record events; we weave emotion, laughter, tearful vows, and cultural rituals into a breathtaking movie that stands the test of time.'
    },
    {
      icon: Camera,
      title: 'Documentary & Candid Soul',
      desc: 'Say goodbye to stiff, awkward poses. Our unobtrusive photojournalistic approach captures raw, genuine moments as they naturally unfold.'
    },
    {
      icon: Sparkles,
      title: 'Heirloom Color Grading',
      desc: 'Every still and cinematic frame is meticulously hand-graded with timeless, warm film tones that will look as fresh and royal 50 years from now.'
    },
    {
      icon: ShieldCheck,
      title: 'State-of-the-Art Gear',
      desc: 'Dual 4K cinema bodies (Sony FX / A7S III), Zeiss & G-Master prime glass, 32-bit float audio recorders, and licensed aerial 4K drones.'
    }
  ];

  const team = [
    {
      name: 'Milon Gazi',
      role: 'Founder & Chief Creative Director',
      bio: 'Visionary filmmaker and master visual storyteller dedicated to elevating Bangladeshi wedding cinema to international standards.',
      image: '/images/packages/pkg-royal-package.jpg'
    },
    {
      name: 'Rahat Chowdhury',
      role: 'Lead Cinematographer & Drone Ace',
      bio: 'Multi-angle motion specialist with expertise in gimbal movement, drone tracking, and Hollywood-grade lighting setups.',
      image: '/images/packages/pkg-gold-package.jpg'
    },
    {
      name: 'Nusrat Jahan',
      role: 'Head of Stills & Editorial Photography',
      bio: 'Fashion and documentary portrait photographer capturing soulful expressions, bridal couture details, and candid family bonds.',
      image: '/images/packages/pkg-silver-package.jpg'
    }
  ];

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex flex-col selection:bg-[#D4AF37]/30">
      <Navbar />

      {/* Hero Header */}
      <section className="relative py-24 md:py-32 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#141414] via-[#0D0D0D] to-[#0D0D0D] border-b border-zinc-800 text-center">
        <div className="max-w-4xl mx-auto">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
            Our Story & Craft
          </span>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold tracking-tight text-white leading-tight">
            We Don&apos;t Just Shoot Weddings. <br />
            <span className="text-[#D4AF37]">We Preserve History.</span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-zinc-400 leading-relaxed max-w-2xl mx-auto">
            Born out of a deep reverence for authentic human connections, Wedding Filmography is a Dhaka-based boutique visual studio curating extraordinary wedding memories.
          </p>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-b border-zinc-800 bg-[#111111]/80 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map((s, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-3xl sm:text-4xl font-serif font-bold text-[#D4AF37]">{s.number}</p>
              <p className="text-xs sm:text-sm text-zinc-400 uppercase tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Philosophy Section */}
      <section className="py-20 md:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">The Philosophy</span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white leading-snug">
              Every smile, whisper, and joyful tear deserves cinematic immortality.
            </h2>
            <p className="text-zinc-400 leading-relaxed text-base sm:text-lg">
              A wedding isn’t a commercial film set or a rigid checklist—it is an emotional whirlwind of heritage, blessings, tears from proud parents, and intimate glances between two souls stepping into eternity together.
            </p>
            <p className="text-zinc-400 leading-relaxed text-base sm:text-lg">
              Our directors and photographers blend into the celebration like cherished guests. We anticipate the moments before they happen, framing your most meaningful day with heart and artistic mastery.
            </p>
            <div className="pt-2 flex items-center gap-4 text-[#D4AF37] font-medium">
              <Award className="w-6 h-6 flex-shrink-0" />
              <span>Ranked among Bangladesh&apos;s top wedding visual artists</span>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl bg-[#141414] aspect-[4/3]">
            <Image
              src="/images/packages/pkg-platinum-package.jpg"
              alt="Cinematic Wedding Couple Portrait"
              fill
              className="object-cover hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-8">
              <div>
                <p className="text-[#D4AF37] text-xs uppercase tracking-widest font-semibold">Master Quality Guarantee</p>
                <p className="text-white font-serif text-lg font-bold">Documenting your most treasured day with royal elegance</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values / Features Grid */}
      <section className="py-20 bg-[#121212] border-y border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">Why Couples Choose Us</span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white mt-2">The Pillars of Our Craft</h2>
            <p className="mt-4 text-zinc-400 text-sm sm:text-base">We spare no effort or equipment to guarantee your wedding film looks like a high-budget theatrical masterpiece.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((v, i) => {
              const Icon = v.icon;
              return (
                <div key={i} className="p-8 rounded-2xl bg-[#181818] border border-zinc-800 hover:border-[#D4AF37]/50 transition-colors group">
                  <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center text-[#D4AF37] mb-6 group-hover:bg-[#D4AF37] group-hover:text-black transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-serif font-bold text-white mb-3">{v.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Meet The Directors / Crew */}
      <section className="py-20 md:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">The Artisans</span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white mt-2">Meet Our Lead Creative Crew</h2>
          <p className="mt-4 text-zinc-400 text-sm sm:text-base">A devoted team of visual storytellers, audio engineers, and colorists who bring heart to every production.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {team.map((member, i) => (
            <div key={i} className="rounded-2xl bg-[#161616] border border-zinc-800 overflow-hidden flex flex-col group hover:border-[#D4AF37]/40 transition">
              <div className="relative h-72 w-full bg-zinc-900 overflow-hidden">
                <Image
                  src={member.image}
                  alt={member.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-transparent to-transparent" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-serif font-bold text-white">{member.name}</h3>
                  <p className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold mt-1">{member.role}</p>
                  <p className="text-sm text-zinc-400 mt-4 leading-relaxed">{member.bio}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-t from-[#141414] to-[#0D0D0D] border-t border-zinc-800 text-center">
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-3xl sm:text-5xl font-serif font-bold text-white">
            Ready to Begin Your Cinematic Journey?
          </h2>
          <p className="text-zinc-400 text-base sm:text-lg">
            Dates during peak wedding seasons fill up months in advance. Browse our 16 tailored packages or get in touch for custom celebrations.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/packages"
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] text-black font-semibold text-base transition shadow-xl shadow-[#D4AF37]/20 flex items-center justify-center gap-2"
            >
              View All 16 Packages <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-semibold text-base transition flex items-center justify-center"
            >
              Contact Studio
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
