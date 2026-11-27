import Link from 'next/link';

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full bg-[#0D0D0D]/90 backdrop-blur border-b border-[#27272A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl sm:text-2xl font-serif font-bold text-[#D4AF37] tracking-wider uppercase">
            Wedding Filmography
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-300">
          <Link href="/" className="hover:text-[#D4AF37] transition">Home</Link>
          <Link href="/packages" className="hover:text-[#D4AF37] transition">Packages</Link>
          <Link href="/portfolio" className="hover:text-[#D4AF37] transition">Portfolio</Link>
          <Link href="/about" className="hover:text-[#D4AF37] transition">About</Link>
          <Link href="/contact" className="hover:text-[#D4AF37] transition">Contact</Link>
        </nav>

        <div className="flex items-center gap-4">
          <Link
            href="/packages"
            className="px-5 py-2.5 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] text-black font-semibold text-sm transition shadow-lg shadow-[#D4AF37]/20"
          >
            Book Your Date
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="w-full bg-[#0A0A0A] border-t border-[#27272A] py-12 text-zinc-400 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <p className="text-lg font-serif font-bold text-[#D4AF37]">Wedding Filmography</p>
          <p className="mt-1 text-zinc-500">Dhaka, Bangladesh | Preserving unforgettable emotions.</p>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/packages" className="hover:text-white transition">Packages</Link>
          <Link href="/portfolio" className="hover:text-white transition">Portfolio</Link>
          <Link href="/contact" className="hover:text-white transition">Contact</Link>
          <Link href="/admin/login" className="hover:text-white transition text-xs text-zinc-600">Admin Portal</Link>
        </div>
        <p className="text-xs text-zinc-600">
          &copy; {new Date().getFullYear()} Wedding Filmography. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
