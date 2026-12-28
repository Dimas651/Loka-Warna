/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Heart,
  LayoutGrid,
  List,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  createFavoriteCreator,
  createMediaItem,
  createQuoteItem,
  deleteFavoriteCreator,
  deleteMediaItem,
  deleteQuoteItem,
  saveUserPreferences,
  seedSampleLibrary,
  toggleMediaFavorite,
  toggleQuoteFavorite,
  updateFavoriteCreator,
  updateMediaItem,
  updateMediaRating,
  updateMediaStatus,
  updateQuoteItem,
} from './lib/firestoreService';
import {
  FavoriteCreator,
  FavoriteCreatorInput,
  formatIndonesianDate,
  MEDIA_STATUS_LABELS,
  MEDIA_TYPE_LABELS,
  MediaItem,
  MediaItemInput,
  MediaStatus,
  MediaType,
  NavTab,
  QuoteItem,
  QuoteItemInput,
  ThemeMode,
} from './types/media';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MediaCover } from './components/MediaCover';
import { StarRating } from './components/StarRating';
import { MediaModal } from './components/MediaModal';
import { MediaDetailDrawer } from './components/MediaDetailDrawer';
import { StatsView } from './components/StatsView';
import { QuotesView } from './components/QuotesView';
import { FavoritesView } from './components/FavoritesView';

type SortOption = 'terbaru' | 'rating' | 'judul';
type LayoutMode = 'grid' | 'list';

function KatalogaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('kataloga-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('koleksi');
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [favoriteCreators, setFavoriteCreators] = useState<FavoriteCreator[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [prefsExists, setPrefsExists] = useState(false);
  const [monthlyFilmGoal, setMonthlyFilmGoal] = useState(6);
  const [monthlyBookGoal, setMonthlyBookGoal] = useState(2);

  // Collection filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'semua' | MediaType>('semua');
  const [categoryFilter, setCategoryFilter] = useState('semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | MediaStatus>('semua');
  const [sortBy, setSortBy] = useState<SortOption>('terbaru');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('grid');

  // Modals & Drawers
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<MediaItem | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('kataloga-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) {
      setMediaItems([]);
      setQuotes([]);
      setFavoriteCreators([]);
      setPrefsExists(false);
      return;
    }

    setDataLoading(true);
    let mediaReady = false;
    let quotesReady = false;
    let favsReady = false;
    const markReady = () => {
      if (mediaReady && quotesReady && favsReady) {
        setDataLoading(false);
      }
    };

    const mediaPath = `users/${uid}/media`;
    const mediaQuery = query(
      collection(db, 'users', uid, 'media'),
      where('ownerId', '==', uid),
      limit(150),
    );
    const unsubMedia = onSnapshot(
      mediaQuery,
      (snapshot) => {
        const list: MediaItem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MediaItem, 'id'>),
        }));
        setMediaItems(list);
        mediaReady = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, mediaPath);
      },
    );

    const quotesPath = `users/${uid}/quotes`;
    const quotesQuery = query(
      collection(db, 'users', uid, 'quotes'),
      where('ownerId', '==', uid),
      limit(150),
    );
    const unsubQuotes = onSnapshot(
      quotesQuery,
      (snapshot) => {
        const list: QuoteItem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuoteItem, 'id'>),
        }));
        list.sort((a, b) => {
          const at = a.createdAt?.toMillis?.() ?? 0;
          const bt = b.createdAt?.toMillis?.() ?? 0;
          return bt - at;
        });
        setQuotes(list);
        quotesReady = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, quotesPath);
      },
    );

    const favsPath = `users/${uid}/favorites`;
    const favsQuery = query(
      collection(db, 'users', uid, 'favorites'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubFavs = onSnapshot(
      favsQuery,
      (snapshot) => {
        const list: FavoriteCreator[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FavoriteCreator, 'id'>),
        }));
        list.sort((a, b) => a.name.localeCompare(b.name, 'id'));
        setFavoriteCreators(list);
        favsReady = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, favsPath);
      },
    );

    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
        if (snap.exists()) {
          const data = snap.data();
          setPrefsExists(true);
          if (data.theme === 'dark' || data.theme === 'light') {
            setTheme(data.theme);
          }
          if (typeof data.monthlyFilmGoal === 'number') {
            setMonthlyFilmGoal(data.monthlyFilmGoal);
          }
          if (typeof data.monthlyBookGoal === 'number') {
            setMonthlyBookGoal(data.monthlyBookGoal);
          }
        }
      } catch {
        // non-blocking
      }
    })();

    return () => {
      unsubMedia();
      unsubQuotes();
      unsubFavs();
    };
  }, [authReady, uid]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error(error);
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setAuthError(
          `Domain "${host}" belum diizinkan di Firebase Authentication. Tambahkan domain ini ke Authorized domains di Firebase Console (project: fifth-pager-16t0w).`,
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup Google diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Proses masuk dibatalkan sebelum selesai.');
      } else {
        setAuthError(
          code
            ? `Gagal masuk dengan Google (${code}).`
            : 'Gagal masuk dengan Google. Periksa konfigurasi Firebase dan popup browser.',
        );
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    setSelectedItemId(null);
    await signOutUser();
  }

  async function handleToggleTheme() {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (uid) {
      try {
        await saveUserPreferences(
          uid,
          { theme: nextTheme, monthlyFilmGoal, monthlyBookGoal },
          prefsExists,
        );
        setPrefsExists(true);
      } catch {
        // keep local theme responsive
      }
    }
  }

  async function handleUpdateGoals(filmGoal: number, bookGoal: number) {
    if (!uid) return;
    setMonthlyFilmGoal(filmGoal);
    setMonthlyBookGoal(bookGoal);
    await saveUserPreferences(
      uid,
      { theme, monthlyFilmGoal: filmGoal, monthlyBookGoal: bookGoal },
      prefsExists,
    );
    setPrefsExists(true);
    showToast('Target bulanan diperbarui');
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of mediaItems) {
      if (typeFilter === 'semua' || item.type === typeFilter) {
        if (item.category) set.add(item.category);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [mediaItems, typeFilter]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = mediaItems.filter((item) => {
      if (typeFilter !== 'semua' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'semua' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'semua' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.review.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'rating') {
        return b.rating - a.rating || b.consumedDate.localeCompare(a.consumedDate);
      }
      if (sortBy === 'judul') {
        return a.title.localeCompare(b.title, 'id');
      }
      return b.consumedDate.localeCompare(a.consumedDate);
    });
    return list;
  }, [mediaItems, search, typeFilter, categoryFilter, statusFilter, sortBy]);

  const selectedItem = useMemo(
    () => mediaItems.find((m) => m.id === selectedItemId) || null,
    [mediaItems, selectedItemId],
  );

  async function handleSaveMedia(input: MediaItemInput, existingId?: string) {
    if (!uid) return;
    if (existingId) {
      await updateMediaItem(uid, existingId, input);
      showToast('Entri diperbarui');
    } else {
      await createMediaItem(uid, input);
      showToast('Tersimpan ke arsip');
    }
  }

  async function handleConfirmDeleteMedia() {
    if (!uid || !pendingDeleteItem) return;
    const id = pendingDeleteItem.id;
    setPendingDeleteItem(null);
    if (selectedItemId === id) setSelectedItemId(null);
    await deleteMediaItem(uid, id);
    showToast('Entri dihapus');
  }

  async function handleToggleMediaFavorite(item: MediaItem) {
    if (!uid) return;
    await toggleMediaFavorite(uid, item.id, !item.isFavorite);
    showToast(!item.isFavorite ? 'Masuk favorit' : 'Dihapus dari favorit');
  }

  async function handleRatingChange(item: MediaItem, rating: number) {
    if (!uid) return;
    await updateMediaRating(uid, item.id, rating);
  }

  async function handleStatusChange(item: MediaItem, status: MediaStatus) {
    if (!uid) return;
    await updateMediaStatus(uid, item.id, status, item.consumedDate);
    showToast(`Status: ${MEDIA_STATUS_LABELS[status]}`);
  }

  async function handleAddQuote(input: QuoteItemInput) {
    if (!uid) return;
    await createQuoteItem(uid, input);
    showToast('Kutipan disimpan');
  }

  async function handleUpdateQuote(id: string, input: QuoteItemInput) {
    if (!uid) return;
    await updateQuoteItem(uid, id, input);
    showToast('Kutipan diperbarui');
  }

  async function handleToggleQuoteFavorite(quote: QuoteItem) {
    if (!uid) return;
    await toggleQuoteFavorite(uid, quote.id, !quote.isFavorite);
  }

  async function handleDeleteQuote(id: string) {
    if (!uid) return;
    await deleteQuoteItem(uid, id);
    showToast('Kutipan dihapus');
  }

  async function handleAddCreator(input: FavoriteCreatorInput) {
    if (!uid) return;
    await createFavoriteCreator(uid, input);
    showToast('Ditambahkan ke favorit');
  }

  async function handleUpdateCreator(id: string, input: FavoriteCreatorInput) {
    if (!uid) return;
    await updateFavoriteCreator(uid, id, input);
    showToast('Favorit diperbarui');
  }

  async function handleDeleteCreator(id: string) {
    if (!uid) return;
    await deleteFavoriteCreator(uid, id);
    showToast('Dihapus dari favorit');
  }

  async function handleSeedSample() {
    if (!uid) return;
    setSeeding(true);
    try {
      await seedSampleLibrary(uid);
      showToast('Koleksi contoh dimuat');
    } finally {
      setSeeding(false);
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0A0A]">
        <span className="font-display text-lg tracking-[-0.03em] text-[#737373] dark:text-[#8A8A8A]">
          Loka Warna
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <WelcomeScreen
        theme={theme}
        signingIn={signingIn}
        authError={authError}
        onToggleTheme={handleToggleTheme}
        onSignIn={handleSignIn}
      />
    );
  }

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'koleksi', label: 'Koleksi' },
    { id: 'statistik', label: 'Statistik' },
    { id: 'kutipan', label: 'Kutipan' },
    { id: 'favorit', label: 'Favorit' },
  ];

  const filmCount = mediaItems.filter((i) => i.type === 'film').length;
  const bookCount = mediaItems.filter((i) => i.type === 'book').length;
  const ytCount = mediaItems.filter((i) => i.type === 'youtube').length;

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0F0F0F] dark:text-[#F5F5F5] transition-colors flex flex-col">
      {/* Ultra-Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAFAFA]/90 dark:bg-[#0A0A0A]/90 backdrop-blur-md border-b border-[#EAEAEA] dark:border-[#1E1E1E]">
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-8 px-6 sm:px-10 h-14">
          <button
            type="button"
            onClick={() => setActiveTab('koleksi')}
            className="font-display text-[17px] font-medium tracking-[-0.03em] text-[#0F0F0F] dark:text-[#F5F5F5] whitespace-nowrap shrink-0"
          >
            Loka Warna
          </button>

          <nav className="hidden md:flex items-center gap-8" aria-label="Navigasi utama">
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative h-14 text-[13px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5]'
                      : 'text-[#737373] dark:text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#111111] dark:bg-[#F5F5F5]" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus size={14} strokeWidth={2} />
            Catat
          </button>
        </div>
      </header>

      {/* Mobile Nav */}
      <nav
        className="md:hidden flex items-center gap-6 px-6 py-2.5 border-b border-[#EAEAEA] dark:border-[#1E1E1E] overflow-x-auto bg-[#FAFAFA] dark:bg-[#0A0A0A]"
        aria-label="Navigasi seluler"
      >
        {navItems.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`text-[13px] whitespace-nowrap shrink-0 pb-1 border-b transition-colors ${
                active
                  ? 'border-[#111111] dark:border-[#F5F5F5] font-medium text-[#0F0F0F] dark:text-[#F5F5F5]'
                  : 'border-transparent text-[#737373] dark:text-[#8A8A8A]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-10 sm:py-12 space-y-10">
        {activeTab === 'koleksi' && (
          <div className="space-y-8">
            {/* Minimal Editorial Heading + Quiet Controls */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h1 className="font-display text-4xl sm:text-[42px] font-normal tracking-[-0.03em] leading-none text-[#0F0F0F] dark:text-[#F5F5F5]">
                  Koleksi
                </h1>
                <p className="text-[13px] text-[#737373] dark:text-[#8A8A8A] tabular-nums">
                  {filmCount} film · {bookCount} buku · {ytCount} YouTube
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#737373] dark:text-[#8A8A8A]">
                {typeFilter === 'youtube' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#111111] dark:border-[#F5F5F5] text-[#111111] dark:text-[#F5F5F5] font-medium hover:bg-[#111111] hover:text-[#FAFAFA] dark:hover:bg-[#F5F5F5] dark:hover:text-[#0A0A0A] transition-colors whitespace-nowrap"
                  >
                    <Plus size={12} />
                    Tambah link YouTube
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleTheme}
                  className="inline-flex items-center gap-1.5 hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
                  aria-label="Ubah tema"
                >
                  {theme === 'dark' ? <Sun size={14} strokeWidth={1.6} /> : <Moon size={14} strokeWidth={1.6} />}
                  {theme === 'dark' ? 'Terang' : 'Gelap'}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 hover:text-[#991B1B] dark:hover:text-[#FCA5A5] transition-colors whitespace-nowrap"
                  title={user.email || ''}
                >
                  <LogOut size={14} strokeWidth={1.6} />
                  Keluar
                </button>
              </div>
            </div>

            {/* Minimalist Single-Line Filter Rail */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EAEAEA] dark:border-[#1E1E1E] pb-3.5">
              {/* Type Tabs */}
              <div className="flex items-center gap-5 overflow-x-auto">
                {(['semua', 'film', 'book', 'youtube'] as const).map((t) => {
                  const active = typeFilter === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTypeFilter(t);
                        setCategoryFilter('semua');
                      }}
                      className={`text-[13px] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                        active
                          ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                          : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                      }`}
                    >
                      {t === 'semua' ? 'Semua' : MEDIA_TYPE_LABELS[t]}
                    </button>
                  );
                })}
              </div>

              {/* Search & Quiet Selects */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search
                    size={14}
                    strokeWidth={1.75}
                    className="absolute left-0 top-1/2 -translate-y-1/2 text-[#8A8A8A]"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari arsip..."
                    className="w-40 sm:w-48 pl-5 pr-2 py-1 text-[13px] bg-transparent border-b border-transparent focus:border-[#111111] dark:focus:border-[#F5F5F5] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none transition-colors"
                  />
                </div>

                <span className="hidden sm:inline text-[#E0E0E0] dark:text-[#2A2A2A]">|</span>

                <select
                  aria-label="Filter kategori"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent text-xs text-[#555555] dark:text-[#A3A3A3] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] focus:outline-none cursor-pointer"
                >
                  <option value="semua" className="bg-white dark:bg-[#141414]">Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat} className="bg-white dark:bg-[#141414]">
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'semua' | MediaStatus)}
                  className="bg-transparent text-xs text-[#555555] dark:text-[#A3A3A3] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] focus:outline-none cursor-pointer"
                >
                  <option value="semua" className="bg-white dark:bg-[#141414]">Status</option>
                  <option value="selesai" className="bg-white dark:bg-[#141414]">Selesai</option>
                  <option value="sedang" className="bg-white dark:bg-[#141414]">Berjalan</option>
                  <option value="daftar" className="bg-white dark:bg-[#141414]">Antrean</option>
                </select>

                <select
                  aria-label="Urutkan"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-xs text-[#555555] dark:text-[#A3A3A3] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] focus:outline-none cursor-pointer"
                >
                  <option value="terbaru" className="bg-white dark:bg-[#141414]">Terbaru</option>
                  <option value="rating" className="bg-white dark:bg-[#141414]">Rating</option>
                  <option value="judul" className="bg-white dark:bg-[#141414]">A–Z</option>
                </select>

                <div className="inline-flex items-center gap-1 ml-1">
                  <button
                    type="button"
                    onClick={() => setLayoutMode('grid')}
                    className={`p-1 rounded transition-colors ${
                      layoutMode === 'grid'
                        ? 'text-[#0F0F0F] dark:text-[#F5F5F5]'
                        : 'text-[#A3A3A3] dark:text-[#555555] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                    }`}
                    aria-label="Tampilan grid"
                  >
                    <LayoutGrid size={14} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('list')}
                    className={`p-1 rounded transition-colors ${
                      layoutMode === 'list'
                        ? 'text-[#0F0F0F] dark:text-[#F5F5F5]'
                        : 'text-[#A3A3A3] dark:text-[#555555] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                    }`}
                    aria-label="Tampilan daftar"
                  >
                    <List size={14} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>

            {/* Loading Skeleton */}
            {dataLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="space-y-3 animate-pulse">
                    <div className="aspect-[2/3] rounded-md bg-[#EFEFEF] dark:bg-[#161616]" />
                    <div className="h-4 w-3/4 rounded bg-[#EFEFEF] dark:bg-[#161616]" />
                    <div className="h-3 w-1/2 rounded bg-[#EFEFEF] dark:bg-[#161616]" />
                  </div>
                ))}
              </div>
            ) : mediaItems.length === 0 ? (
              <div className="py-20 text-center space-y-5">
                <h2 className="font-display text-3xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
                  Arsip masih kosong
                </h2>
                <p className="text-sm text-[#737373] dark:text-[#8A8A8A] max-w-sm mx-auto leading-relaxed">
                  Mulai dengan mencatat film, buku, atau video YouTube pertama, atau muat contoh koleksi untuk mencoba semua fitur.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setModalOpen(true);
                    }}
                    className="px-5 py-2.5 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 transition-opacity whitespace-nowrap"
                  >
                    Catat pertama
                  </button>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedSample}
                    className="px-5 py-2.5 text-xs font-medium rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] text-[#0F0F0F] dark:text-[#F5F5F5] hover:border-[#111111] dark:hover:border-[#F5F5F5] disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {seeding ? 'Memuat...' : 'Isi contoh koleksi'}
                  </button>
                </div>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <p className="text-sm text-[#737373] dark:text-[#8A8A8A]">
                  Tidak ada karya yang cocok dengan filter saat ini.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('semua');
                    setCategoryFilter('semua');
                    setStatusFilter('semua');
                  }}
                  className="text-xs font-medium underline underline-offset-4 text-[#0F0F0F] dark:text-[#F5F5F5]"
                >
                  Atur ulang filter
                </button>
              </div>
            ) : layoutMode === 'grid' ? (
              /* Gallery Poster Grid — frameless photography directly on canvas */
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
                {filteredItems.map((item) => (
                  <article key={item.id} className="group flex flex-col gap-3">
                    <div className="relative rounded-md overflow-hidden bg-[#EFEFEF] dark:bg-[#161616]">
                      <button
                        type="button"
                        onClick={() => setSelectedItemId(item.id)}
                        className="block w-full text-left"
                      >
                        <MediaCover
                          title={item.title}
                          type={item.type}
                          coverKey={item.coverKey}
                          youtubeUrl={item.url}
                          className={
                            typeFilter === 'youtube'
                              ? 'aspect-video w-full'
                              : 'aspect-[2/3] w-full'
                          }
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMediaFavorite(item)}
                        className={`absolute top-2.5 right-2.5 p-2 rounded-full bg-black/50 backdrop-blur-sm text-white transition-opacity ${
                          item.isFavorite
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                        }`}
                        aria-label={item.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
                      >
                        <Heart
                          size={13}
                          className={item.isFavorite ? 'fill-white text-white' : ''}
                        />
                      </button>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedItemId(item.id)}
                        className="font-display text-[17px] font-normal text-[#0F0F0F] dark:text-[#F5F5F5] leading-snug hover:opacity-70 transition-opacity block text-left truncate w-full"
                      >
                        {item.title}
                      </button>
                      <p className="text-xs text-[#737373] dark:text-[#8A8A8A] truncate">
                        {item.creator || item.category}
                        <span aria-hidden="true"> · </span>
                        {MEDIA_TYPE_LABELS[item.type]}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <StarRating value={item.rating} readOnly size="sm" />
                        <span className="text-[11px] font-mono text-[#9A9A9A] dark:text-[#666666] tabular-nums">
                          {item.consumedDate.slice(0, 4)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              /* Minimalist Hairline Ledger List */
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#EAEAEA] dark:border-[#1E1E1E] text-[11px] font-mono text-[#8A8A8A]">
                      <th className="text-left font-normal py-3 pr-4">Judul</th>
                      <th className="text-left font-normal py-3 px-4">Media</th>
                      <th className="text-left font-normal py-3 px-4">Kategori</th>
                      <th className="text-left font-normal py-3 px-4">Status</th>
                      <th className="text-left font-normal py-3 px-4">Rating</th>
                      <th className="text-right font-normal py-3 pl-4">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEFEF] dark:divide-[#1A1A1A]">
                    {filteredItems.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedItemId(item.id)}
                        className="group cursor-pointer hover:bg-[#F3F3F3] dark:hover:bg-[#121212] transition-colors"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3.5 min-w-[220px]">
                            <MediaCover
                              title={item.title}
                              type={item.type}
                              coverKey={item.coverKey}
                              youtubeUrl={item.url}
                              className="w-8 h-12 rounded-xs shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-display text-[15px] text-[#0F0F0F] dark:text-[#F5F5F5] truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-[#8A8A8A] truncate">
                                {item.creator || '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#737373] dark:text-[#8A8A8A] whitespace-nowrap">
                          {MEDIA_TYPE_LABELS[item.type]}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#737373] dark:text-[#8A8A8A] whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#737373] dark:text-[#8A8A8A] whitespace-nowrap">
                          {MEDIA_STATUS_LABELS[item.status]}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StarRating value={item.rating} readOnly size="sm" />
                        </td>
                        <td className="py-3.5 pl-4 text-right text-xs font-mono text-[#8A8A8A] tabular-nums whitespace-nowrap">
                          {formatIndonesianDate(item.consumedDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab !== 'koleksi' && (
          <div className="flex items-center justify-end gap-4 text-xs text-[#737373] dark:text-[#8A8A8A] -mb-4">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? <Sun size={14} strokeWidth={1.6} /> : <Moon size={14} strokeWidth={1.6} />}
              {theme === 'dark' ? 'Terang' : 'Gelap'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 hover:text-[#991B1B] dark:hover:text-[#FCA5A5] transition-colors whitespace-nowrap"
              title={user.email || ''}
            >
              <LogOut size={14} strokeWidth={1.6} />
              Keluar
            </button>
          </div>
        )}

        {activeTab === 'statistik' && (
          <StatsView
            items={mediaItems}
            theme={theme}
            monthlyFilmGoal={monthlyFilmGoal}
            monthlyBookGoal={monthlyBookGoal}
            onUpdateGoals={handleUpdateGoals}
          />
        )}

        {activeTab === 'kutipan' && (
          <QuotesView
            quotes={quotes}
            mediaItems={mediaItems}
            onAdd={handleAddQuote}
            onUpdate={handleUpdateQuote}
            onToggleFavorite={handleToggleQuoteFavorite}
            onDelete={handleDeleteQuote}
          />
        )}

        {activeTab === 'favorit' && (
          <FavoritesView
            mediaItems={mediaItems}
            favoriteCreators={favoriteCreators}
            onSelectMedia={(item) => setSelectedItemId(item.id)}
            onToggleMediaFavorite={handleToggleMediaFavorite}
            onAddCreator={handleAddCreator}
            onUpdateCreator={handleUpdateCreator}
            onDeleteCreator={handleDeleteCreator}
          />
        )}
      </main>

      {/* Modals & Drawer */}
      <MediaModal
        open={modalOpen}
        editingItem={editingItem}
        defaultType={typeFilter === 'semua' ? 'film' : typeFilter}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveMedia}
      />

      <MediaDetailDrawer
        item={selectedItem}
        quotes={quotes}
        onClose={() => setSelectedItemId(null)}
        onEdit={(item) => {
          setEditingItem(item);
          setModalOpen(true);
        }}
        onDelete={(item) => setPendingDeleteItem(item)}
        onToggleFavorite={handleToggleMediaFavorite}
        onRatingChange={handleRatingChange}
        onStatusChange={handleStatusChange}
        onAddQuote={handleAddQuote}
        onDeleteQuote={handleDeleteQuote}
      />

      {pendingDeleteItem && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setPendingDeleteItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#242424] rounded-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
              Hapus entri ini?
            </h2>
            <p className="text-sm text-[#737373] dark:text-[#8A8A8A] leading-relaxed">
              &ldquo;{pendingDeleteItem.title}&rdquo; akan dihapus permanen dari arsip cloud kamu.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteItem(null)}
                className="px-4 py-2 text-xs font-medium rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] text-[#666666] dark:text-[#A3A3A3]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteMedia}
                className="px-4 py-2 text-xs font-medium rounded-full bg-[#991B1B] text-white hover:opacity-90"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KatalogaApp />
    </ErrorBoundary>
  );
}
