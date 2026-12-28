import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import {
  COVER_IMAGES,
  HERO_IMAGE,
  ThemeMode,
} from '../types/media';

interface WelcomeScreenProps {
  theme: ThemeMode;
  signingIn: boolean;
  authError: string;
  onToggleTheme: () => void;
  onSignIn: () => void;
}

export function WelcomeScreen({
  theme,
  signingIn,
  authError,
  onToggleTheme,
  onSignIn,
}: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0F0F0F] dark:text-[#F5F5F5] transition-colors">
      {/* Ultra-Minimal 3-Zone Top Bar */}
      <header className="max-w-[1280px] mx-auto flex items-center justify-between gap-8 px-6 sm:px-10 h-16 border-b border-[#EAEAEA] dark:border-[#1E1E1E]">
        <span className="font-display text-lg font-medium tracking-[-0.03em] whitespace-nowrap shrink-0">
          Loka Warna
        </span>

        <nav className="hidden md:flex items-center gap-8 text-[13px] text-[#737373] dark:text-[#8A8A8A]">
          <a href="#koleksi" className="hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap shrink-0">
            Koleksi
          </a>
          <a href="#statistik" className="hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap shrink-0">
            Statistik
          </a>
          <a href="#kutipan" className="hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap shrink-0">
            Kutipan
          </a>
          <a href="#favorit" className="hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap shrink-0">
            Favorit
          </a>
        </nav>

        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
        >
          {signingIn ? 'Memuat...' : 'Masuk'}
        </button>
      </header>

      <main className="max-w-[1280px] mx-auto px-6 sm:px-10">
        {/* Editorial Hero */}
        <section className="py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-end">
          <div className="lg:col-span-7 space-y-8">
            <h1 className="font-display text-[clamp(2.6rem,5.4vw,4.5rem)] font-normal leading-[1.03] tracking-[-0.035em] text-balance">
              Ruang tenang untuk film, buku, dan tontonan pilihan.
            </h1>

            <p className="text-[15px] sm:text-base text-[#666666] dark:text-[#8F8F8F] leading-relaxed max-w-lg">
              Catat ulasan pribadi, kutipan penting, tautan video YouTube favorit, dan lihat ritme konsumsimu setiap bulan dalam satu arsip cloud yang rapi.
            </p>

            {authError && (
              <div className="px-4 py-3 text-sm rounded-md bg-[#FEF2F2] dark:bg-[#221212] border border-[#FECACA] dark:border-[#4A1D1D] text-[#991B1B] dark:text-[#FCA5A5]">
                {authError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 disabled:opacity-50 transition-opacity whitespace-nowrap"
              >
                {signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
                <ArrowUpRight size={15} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm text-[#666666] dark:text-[#8F8F8F] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
              >
                {theme === 'dark' ? <Sun size={15} strokeWidth={1.6} /> : <Moon size={15} strokeWidth={1.6} />}
                {theme === 'dark' ? 'Terang' : 'Gelap'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-md aspect-[4/3] bg-[#EAEAEA] dark:bg-[#141414]">
              <img
                src={HERO_IMAGE}
                alt="Meja kerja minimalis dengan buku dan kamera film"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Minimalist 3-Column Editorial Index */}
        <section
          id="koleksi"
          className="py-16 border-t border-[#EAEAEA] dark:border-[#1E1E1E] grid grid-cols-1 md:grid-cols-3 gap-10"
        >
          <article className="space-y-4">
            <div className="overflow-hidden rounded-md aspect-[4/3] bg-[#EAEAEA] dark:bg-[#141414]">
              <img
                src={COVER_IMAGES.cinema}
                alt="Film & ulasan"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono text-[#8A8A8A] tabular-nums">01</p>
              <h2 className="font-display text-xl font-normal">Film &amp; series</h2>
              <p className="text-sm text-[#666666] dark:text-[#8F8F8F] leading-relaxed">
                Arsipkan tontonan lengkap dengan genre, rating bintang, ulasan jujur, dan daftar favorit.
              </p>
            </div>
          </article>

          <article id="kutipan" className="space-y-4">
            <div className="overflow-hidden rounded-md aspect-[4/3] bg-[#EAEAEA] dark:bg-[#141414]">
              <img
                src={COVER_IMAGES.book}
                alt="Buku & kutipan"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono text-[#8A8A8A] tabular-nums">02</p>
              <h2 className="font-display text-xl font-normal">Buku &amp; kutipan</h2>
              <p className="text-sm text-[#666666] dark:text-[#8F8F8F] leading-relaxed">
                Simpan kalimat terbaik beserta nomor halaman dan catatan penting yang mudah dicari ulang.
              </p>
            </div>
          </article>

          <article id="favorit" className="space-y-4">
            <div className="overflow-hidden rounded-md aspect-[4/3] bg-[#EAEAEA] dark:bg-[#141414]">
              <img
                src={COVER_IMAGES.youtube}
                alt="YouTube & esai video"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono text-[#8A8A8A] tabular-nums">03</p>
              <h2 className="font-display text-xl font-normal">YouTube &amp; esai video</h2>
              <p className="text-sm text-[#666666] dark:text-[#8F8F8F] leading-relaxed">
                Tempel tautan video favoritmu lengkap dengan pratinjau sampul dan pemutar langsung di dalam jurnal.
              </p>
            </div>
          </article>
        </section>

        {/* Quiet Footer */}
        <footer
          id="statistik"
          className="py-10 border-t border-[#EAEAEA] dark:border-[#1E1E1E] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#737373] dark:text-[#8A8A8A]"
        >
          <span>Statistik konsumsi bulanan · Mode gelap · Sinkronisasi cloud privat</span>
          <span className="font-mono">Loka Warna</span>
        </footer>
      </main>
    </div>
  );
}
