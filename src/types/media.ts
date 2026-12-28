import { Timestamp } from 'firebase/firestore';

export type MediaType = 'film' | 'book' | 'youtube';
export type MediaStatus = 'selesai' | 'sedang' | 'daftar';
export type CoverKey = 'cinema' | 'book' | 'youtube' | 'coastal' | 'none';
export type QuoteKind = 'kutipan' | 'catatan';
export type FavoriteKind = 'penulis' | 'channel' | 'sutradara';
export type ThemeMode = 'light' | 'dark';
export type NavTab = 'koleksi' | 'statistik' | 'kutipan' | 'favorit';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TITLE_MAX: 200,
  CREATOR_MAX: 160,
  CATEGORY_MAX: 80,
  REVIEW_MAX: 4000,
  AI_SUMMARY_MAX: 4000,
  DURATION_MAX: 60,
  URL_MAX: 500,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  MONTH_PATTERN: /^[0-9]{4}-[0-9]{2}$/,
  QUOTE_TEXT_MAX: 2000,
  PAGE_MAX: 60,
  FAV_NAME_MAX: 160,
  FAV_GENRE_MAX: 80,
  FAV_NOTE_MAX: 1000,
  YEAR_MIN: 1800,
  YEAR_MAX: 2100,
  GOAL_MIN: 1,
  GOAL_MAX: 100,
} as const;

export interface MediaItem {
  id: string;
  ownerId: string;
  title: string;
  type: MediaType;
  creator: string;
  category: string;
  status: MediaStatus;
  rating: number;
  review: string;
  aiSummary?: string;
  consumedDate: string; // YYYY-MM-DD
  consumedMonth: string; // YYYY-MM
  year: number;
  durationOrPages: string;
  url: string;
  coverKey: CoverKey;
  isFavorite: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MediaItemInput {
  title: string;
  type: MediaType;
  creator: string;
  category: string;
  status: MediaStatus;
  rating: number;
  review: string;
  aiSummary?: string;
  consumedDate: string;
  year: number;
  durationOrPages: string;
  url: string;
  coverKey: CoverKey;
  isFavorite: boolean;
}

export interface QuoteItem {
  id: string;
  ownerId: string;
  text: string;
  kind: QuoteKind;
  mediaId: string;
  mediaTitle: string;
  mediaType: MediaType;
  creator: string;
  pageOrTimestamp: string;
  isFavorite: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuoteItemInput {
  text: string;
  kind: QuoteKind;
  mediaId: string;
  mediaTitle: string;
  mediaType: MediaType;
  creator: string;
  pageOrTimestamp: string;
  isFavorite: boolean;
}

export interface FavoriteCreator {
  id: string;
  ownerId: string;
  name: string;
  kind: FavoriteKind;
  genre: string;
  note: string;
  url: string;
  rating: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FavoriteCreatorInput {
  name: string;
  kind: FavoriteKind;
  genre: string;
  note: string;
  url: string;
  rating: number;
}

export interface UserPreferences {
  ownerId: string;
  theme: ThemeMode;
  monthlyFilmGoal: number;
  monthlyBookGoal: number;
  updatedAt?: Timestamp | null;
}

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  film: 'Film',
  book: 'Buku',
  youtube: 'YouTube',
};

export const MEDIA_STATUS_LABELS: Record<MediaStatus, string> = {
  selesai: 'Selesai',
  sedang: 'Sedang dinikmati',
  daftar: 'Daftar tunggu',
};

export const FAVORITE_KIND_LABELS: Record<FavoriteKind, string> = {
  penulis: 'Penulis',
  channel: 'Channel YouTube',
  sutradara: 'Film / Series',
};

export const QUOTE_KIND_LABELS: Record<QuoteKind, string> = {
  kutipan: 'Kutipan',
  catatan: 'Catatan penting',
};

export const CATEGORY_PRESETS: Record<MediaType, string[]> = {
  film: ['Drama', 'Sci-Fi', 'Dokumenter', 'Thriller', 'Animasi', 'Komedi', 'Klasik'],
  book: ['Fiksi', 'Non-Fiksi', 'Pengembangan Diri', 'Sejarah', 'Filsafat', 'Biografi', 'Sains'],
  youtube: ['Esai Video', 'Sains & Teknologi', 'Sejarah', 'Sinematografi', 'Desain', 'Podcast', 'Produktivitas'],
};

export const COVER_IMAGES: Record<Exclude<CoverKey, 'none'>, string> = {
  cinema: '/src/assets/images/cover_film_cinema_1798436615078.jpg',
  book: '/src/assets/images/cover_book_library_1798436616949.jpg',
  youtube: '/src/assets/images/cover_youtube_studio_1798436618580.jpg',
  coastal: '/src/assets/images/cover_film_coastal_1798436618204.jpg',
};

export const HERO_IMAGE = '/src/assets/images/hero_journal_desk_1798436616663.jpg';

export function getDefaultCoverKey(type: MediaType): Exclude<CoverKey, 'none'> {
  if (type === 'film') return 'cinema';
  if (type === 'book') return 'book';
  return 'youtube';
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatIndonesianDate(dateStr: string): string {
  if (!LIMITS.DATE_PATTERN.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthShort(monthStr: string): string {
  if (!LIMITS.MONTH_PATTERN.test(monthStr)) return monthStr;
  const [y, m] = monthStr.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'short' });
}

export function formatMonthLong(monthStr: string): string {
  if (!LIMITS.MONTH_PATTERN.test(monthStr)) return monthStr;
  const [y, m] = monthStr.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}
