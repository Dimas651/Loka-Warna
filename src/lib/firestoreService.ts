import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  CoverKey,
  FavoriteCreatorInput,
  getDefaultCoverKey,
  LIMITS,
  MediaItemInput,
  MediaStatus,
  MediaType,
  QuoteItemInput,
  ThemeMode,
} from '../types/media';

function cleanStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function cleanUrl(value: string): string {
  const trimmed = value.trim().slice(0, LIMITS.URL_MAX);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`.slice(0, LIMITS.URL_MAX);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function normalizeDate(value: string): string {
  const trimmed = value.trim();
  if (LIMITS.DATE_PATTERN.test(trimmed)) return trimmed;
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function normalizeYear(value: number): number {
  const num = Math.round(value);
  if (!Number.isFinite(num) || num === 0) return 0;
  if (num < LIMITS.YEAR_MIN || num > LIMITS.YEAR_MAX) return 0;
  return num;
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

// --- Media CRUD ---
export async function createMediaItem(uid: string, input: MediaItemInput): Promise<string> {
  const id = generateDocId('med');
  const path = `users/${uid}/media/${id}`;
  const consumedDate = normalizeDate(input.consumedDate);
  const payload = {
    ownerId: uid,
    title: cleanStr(input.title, LIMITS.TITLE_MAX) || 'Tanpa judul',
    type: input.type,
    creator: cleanStr(input.creator, LIMITS.CREATOR_MAX),
    category: cleanStr(input.category, LIMITS.CATEGORY_MAX) || 'Umum',
    status: input.status,
    rating: clampNumber(input.rating, 0, 5),
    review: cleanStr(input.review, LIMITS.REVIEW_MAX),
    aiSummary: cleanStr(input.aiSummary || '', LIMITS.AI_SUMMARY_MAX),
    consumedDate,
    consumedMonth: consumedDate.slice(0, 7),
    year: normalizeYear(input.year),
    durationOrPages: cleanStr(input.durationOrPages, LIMITS.DURATION_MAX),
    url: cleanUrl(input.url),
    coverKey: input.coverKey || getDefaultCoverKey(input.type),
    isFavorite: Boolean(input.isFavorite),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'media', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMediaItem(uid: string, id: string, input: MediaItemInput): Promise<void> {
  const path = `users/${uid}/media/${id}`;
  const consumedDate = normalizeDate(input.consumedDate);
  try {
    await updateDoc(doc(db, 'users', uid, 'media', id), {
      title: cleanStr(input.title, LIMITS.TITLE_MAX) || 'Tanpa judul',
      type: input.type,
      creator: cleanStr(input.creator, LIMITS.CREATOR_MAX),
      category: cleanStr(input.category, LIMITS.CATEGORY_MAX) || 'Umum',
      status: input.status,
      rating: clampNumber(input.rating, 0, 5),
      review: cleanStr(input.review, LIMITS.REVIEW_MAX),
      aiSummary: cleanStr(input.aiSummary || '', LIMITS.AI_SUMMARY_MAX),
      consumedDate,
      consumedMonth: consumedDate.slice(0, 7),
      year: normalizeYear(input.year),
      durationOrPages: cleanStr(input.durationOrPages, LIMITS.DURATION_MAX),
      url: cleanUrl(input.url),
      coverKey: input.coverKey || getDefaultCoverKey(input.type),
      isFavorite: Boolean(input.isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMediaFavorite(uid: string, id: string, isFavorite: boolean): Promise<void> {
  const path = `users/${uid}/media/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'media', id), {
      isFavorite: Boolean(isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMediaRating(uid: string, id: string, rating: number): Promise<void> {
  const path = `users/${uid}/media/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'media', id), {
      rating: clampNumber(rating, 0, 5),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMediaAiSummary(uid: string, id: string, aiSummary: string): Promise<void> {
  const path = `users/${uid}/media/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'media', id), {
      aiSummary: cleanStr(aiSummary, LIMITS.AI_SUMMARY_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMediaStatus(
  uid: string,
  id: string,
  status: MediaStatus,
  consumedDate: string,
): Promise<void> {
  const path = `users/${uid}/media/${id}`;
  const validDate = normalizeDate(consumedDate);
  try {
    await updateDoc(doc(db, 'users', uid, 'media', id), {
      status,
      consumedDate: validDate,
      consumedMonth: validDate.slice(0, 7),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMediaItem(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/media/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'media', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Quotes CRUD ---
export async function createQuoteItem(uid: string, input: QuoteItemInput): Promise<string> {
  const id = generateDocId('qt');
  const path = `users/${uid}/quotes/${id}`;
  const validMediaId =
    input.mediaId && LIMITS.ID_PATTERN.test(input.mediaId)
      ? input.mediaId.slice(0, LIMITS.ID_MAX)
      : '';
  try {
    await setDoc(doc(db, 'users', uid, 'quotes', id), {
      ownerId: uid,
      text: cleanStr(input.text, LIMITS.QUOTE_TEXT_MAX) || '-',
      kind: input.kind,
      mediaId: validMediaId,
      mediaTitle: cleanStr(input.mediaTitle, LIMITS.TITLE_MAX),
      mediaType: input.mediaType,
      creator: cleanStr(input.creator, LIMITS.CREATOR_MAX),
      pageOrTimestamp: cleanStr(input.pageOrTimestamp, LIMITS.PAGE_MAX),
      isFavorite: Boolean(input.isFavorite),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuoteItem(uid: string, id: string, input: QuoteItemInput): Promise<void> {
  const path = `users/${uid}/quotes/${id}`;
  const validMediaId =
    input.mediaId && LIMITS.ID_PATTERN.test(input.mediaId)
      ? input.mediaId.slice(0, LIMITS.ID_MAX)
      : '';
  try {
    await updateDoc(doc(db, 'users', uid, 'quotes', id), {
      text: cleanStr(input.text, LIMITS.QUOTE_TEXT_MAX) || '-',
      kind: input.kind,
      mediaId: validMediaId,
      mediaTitle: cleanStr(input.mediaTitle, LIMITS.TITLE_MAX),
      mediaType: input.mediaType,
      creator: cleanStr(input.creator, LIMITS.CREATOR_MAX),
      pageOrTimestamp: cleanStr(input.pageOrTimestamp, LIMITS.PAGE_MAX),
      isFavorite: Boolean(input.isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleQuoteFavorite(uid: string, id: string, isFavorite: boolean): Promise<void> {
  const path = `users/${uid}/quotes/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'quotes', id), {
      isFavorite: Boolean(isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuoteItem(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/quotes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'quotes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Favorite Creators CRUD ---
export async function createFavoriteCreator(uid: string, input: FavoriteCreatorInput): Promise<string> {
  const id = generateDocId('fav');
  const path = `users/${uid}/favorites/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'favorites', id), {
      ownerId: uid,
      name: cleanStr(input.name, LIMITS.FAV_NAME_MAX) || '-',
      kind: input.kind,
      genre: cleanStr(input.genre, LIMITS.FAV_GENRE_MAX),
      note: cleanStr(input.note, LIMITS.FAV_NOTE_MAX),
      url: cleanUrl(input.url),
      rating: clampNumber(input.rating, 0, 5),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFavoriteCreator(
  uid: string,
  id: string,
  input: FavoriteCreatorInput,
): Promise<void> {
  const path = `users/${uid}/favorites/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'favorites', id), {
      name: cleanStr(input.name, LIMITS.FAV_NAME_MAX) || '-',
      kind: input.kind,
      genre: cleanStr(input.genre, LIMITS.FAV_GENRE_MAX),
      note: cleanStr(input.note, LIMITS.FAV_NOTE_MAX),
      url: cleanUrl(input.url),
      rating: clampNumber(input.rating, 0, 5),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFavoriteCreator(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/favorites/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Preferences ---
export async function saveUserPreferences(
  uid: string,
  prefs: { theme: ThemeMode; monthlyFilmGoal: number; monthlyBookGoal: number },
  exists: boolean,
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const payload = {
    theme: prefs.theme,
    monthlyFilmGoal: clampNumber(prefs.monthlyFilmGoal, LIMITS.GOAL_MIN, LIMITS.GOAL_MAX),
    monthlyBookGoal: clampNumber(prefs.monthlyBookGoal, LIMITS.GOAL_MIN, LIMITS.GOAL_MAX),
    updatedAt: serverTimestamp(),
  };
  try {
    if (exists) {
      await updateDoc(doc(db, 'users', uid, 'settings', 'preferences'), payload);
    } else {
      await setDoc(doc(db, 'users', uid, 'settings', 'preferences'), {
        ownerId: uid,
        ...payload,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Explicit One-Click Sample Seeding (<= 10 media docs, guarded by user click) ---
function monthOffsetDate(monthsAgo: number, day: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export async function seedSampleLibrary(uid: string): Promise<void> {
  const batch = writeBatch(db);

  const sampleMedia: Array<{
    id: string;
    title: string;
    type: MediaType;
    creator: string;
    category: string;
    status: MediaStatus;
    rating: number;
    review: string;
    consumedDate: string;
    year: number;
    durationOrPages: string;
    url: string;
    coverKey: CoverKey;
    isFavorite: boolean;
  }> = [
    {
      id: 'sample_film_1',
      title: 'Past Lives',
      type: 'film',
      creator: 'Celine Song',
      category: 'Drama',
      status: 'selesai',
      rating: 5,
      review: 'Film yang sangat sunyi dan jujur tentang pilihan hidup, jarak, dan konsep in-yun. Adegan perpisahan di trotoar malam hari terasa begitu dewasa tanpa dramatisasi berlebihan.',
      consumedDate: monthOffsetDate(0, 12),
      year: 2023,
      durationOrPages: '106 menit',
      url: '',
      coverKey: 'cinema',
      isFavorite: true,
    },
    {
      id: 'sample_book_1',
      title: 'Atomic Habits',
      type: 'book',
      creator: 'James Clear',
      category: 'Pengembangan Diri',
      status: 'selesai',
      rating: 4,
      review: 'Kerangka kerja perubahan kebiasaan yang praktis dan mudah langsung diterapkan. Bagian terpentingnya adalah fokus pada sistem harian, bukan sekadar target akhir.',
      consumedDate: monthOffsetDate(0, 6),
      year: 2018,
      durationOrPages: '320 hlm',
      url: '',
      coverKey: 'book',
      isFavorite: true,
    },
    {
      id: 'sample_yt_1',
      title: 'How Cinema Uses Silence',
      type: 'youtube',
      creator: 'Every Frame a Painting',
      category: 'Sinematografi',
      status: 'selesai',
      rating: 5,
      review: 'Analisis tajam bagaimana sutradara membangun ketegangan emosional lewat jeda suara dan komposisi ruang kosong.',
      consumedDate: monthOffsetDate(0, 19),
      year: 2024,
      durationOrPages: '14 menit',
      url: 'https://www.youtube.com',
      coverKey: 'youtube',
      isFavorite: false,
    },
    {
      id: 'sample_film_2',
      title: 'Aftersun',
      type: 'film',
      creator: 'Charlotte Wells',
      category: 'Drama',
      status: 'selesai',
      rating: 5,
      review: 'Menyusun memori masa kecil lewat rekaman MiniDV yang puitis. Setelah kredit selesai, banyak detail kecil yang baru terasa maknanya.',
      consumedDate: monthOffsetDate(1, 18),
      year: 2022,
      durationOrPages: '102 menit',
      url: '',
      coverKey: 'coastal',
      isFavorite: true,
    },
    {
      id: 'sample_book_2',
      title: 'Laut Bercerita',
      type: 'book',
      creator: 'Leila S. Chudori',
      category: 'Fiksi',
      status: 'selesai',
      rating: 5,
      review: 'Narasi yang menyayat dan puitis tentang kehilangan serta ketabahan keluarga yang ditinggalkan. Sulit melepaskan bagian sudut pandang Asmara Jati.',
      consumedDate: monthOffsetDate(1, 9),
      year: 2017,
      durationOrPages: '379 hlm',
      url: '',
      coverKey: 'book',
      isFavorite: true,
    },
    {
      id: 'sample_film_3',
      title: 'Arrival',
      type: 'film',
      creator: 'Denis Villeneuve',
      category: 'Sci-Fi',
      status: 'selesai',
      rating: 5,
      review: 'Fiksi ilmiah yang menjadikan bahasa dan empati sebagai pusat konflik. Skor musik Jóhann Jóhannsson luar biasa menghipnotis.',
      consumedDate: monthOffsetDate(2, 22),
      year: 2016,
      durationOrPages: '116 menit',
      url: '',
      coverKey: 'coastal',
      isFavorite: true,
    },
    {
      id: 'sample_book_3',
      title: 'Filosofi Teras',
      type: 'book',
      creator: 'Henry Manampiring',
      category: 'Filsafat',
      status: 'selesai',
      rating: 4,
      review: 'Pengantar Stoikisme yang membumi dan relevan dengan kecemasan modern. Penjelasan dikotomi kendali membantu menjernihkan pikiran.',
      consumedDate: monthOffsetDate(2, 4),
      year: 2018,
      durationOrPages: '346 hlm',
      url: '',
      coverKey: 'book',
      isFavorite: false,
    },
    {
      id: 'sample_book_4',
      title: 'Slow Productivity',
      type: 'book',
      creator: 'Cal Newport',
      category: 'Pengembangan Diri',
      status: 'sedang',
      rating: 4,
      review: 'Sedang membaca bab kedua tentang bekerja dengan ritme alami dan membatasi proyek aktif.',
      consumedDate: monthOffsetDate(0, 21),
      year: 2024,
      durationOrPages: '256 hlm',
      url: '',
      coverKey: 'book',
      isFavorite: false,
    },
  ];

  for (const item of sampleMedia) {
    batch.set(doc(db, 'users', uid, 'media', item.id), {
      ownerId: uid,
      title: item.title,
      type: item.type,
      creator: item.creator,
      category: item.category,
      status: item.status,
      rating: item.rating,
      review: item.review,
      consumedDate: item.consumedDate,
      consumedMonth: item.consumedDate.slice(0, 7),
      year: item.year,
      durationOrPages: item.durationOrPages,
      url: item.url,
      coverKey: item.coverKey,
      isFavorite: item.isFavorite,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const sampleQuotes = [
    {
      id: 'sample_qt_1',
      text: 'Kamu tidak naik ke level tujuanmu. Kamu jatuh ke level sistemmu.',
      kind: 'kutipan',
      mediaId: 'sample_book_1',
      mediaTitle: 'Atomic Habits',
      mediaType: 'book',
      creator: 'James Clear',
      pageOrTimestamp: 'Hlm. 27',
      isFavorite: true,
    },
    {
      id: 'sample_qt_2',
      text: 'Kematian adalah sesuatu yang pasti, namun kenangan yang kita rawat membuat seseorang tidak benar-benar pergi.',
      kind: 'catatan',
      mediaId: 'sample_book_2',
      mediaTitle: 'Laut Bercerita',
      mediaType: 'book',
      creator: 'Leila S. Chudori',
      pageOrTimestamp: 'Bagian II',
      isFavorite: true,
    },
    {
      id: 'sample_qt_3',
      text: 'Jika kamu bisa melihat seluruh hidupmu sejak awal sampai akhir, apakah kamu akan mengubah sesuatu?',
      kind: 'kutipan',
      mediaId: 'sample_film_3',
      mediaTitle: 'Arrival',
      mediaType: 'film',
      creator: 'Denis Villeneuve',
      pageOrTimestamp: '01:38:12',
      isFavorite: true,
    },
  ];

  for (const q of sampleQuotes) {
    batch.set(doc(db, 'users', uid, 'quotes', q.id), {
      ownerId: uid,
      ...q,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const sampleFavorites = [
    {
      id: 'sample_fav_1',
      name: 'Leila S. Chudori',
      kind: 'penulis',
      genre: 'Fiksi Sejarah',
      note: 'Bahasa sastra yang hangat, detail riset sejarah kuat, dan karakterisasi emosional yang menempel lama.',
      url: '',
      rating: 5,
    },
    {
      id: 'sample_fav_2',
      name: 'Every Frame a Painting',
      kind: 'channel',
      genre: 'Esai Film',
      note: 'Esai visual paling jernih untuk memahami editing, ritme komedi, dan bahasa kamera.',
      url: 'https://www.youtube.com',
      rating: 5,
    },
    {
      id: 'sample_fav_3',
      name: 'Arrival',
      kind: 'sutradara',
      genre: 'Sci-Fi & Drama',
      note: 'Film fiksi ilmiah yang hangat, cerdas, dan selalu terasa dalam setiap kali ditonton ulang.',
      url: '',
      rating: 5,
    },
    {
      id: 'sample_fav_4',
      name: 'Kurzgesagt – In a Nutshell',
      kind: 'channel',
      genre: 'Sains',
      note: 'Animasi dan riset ilmiah yang membuat topik rumit terasa mudah dicerna dan menginspirasi.',
      url: 'https://www.youtube.com',
      rating: 5,
    },
  ];

  for (const fav of sampleFavorites) {
    batch.set(doc(db, 'users', uid, 'favorites', fav.id), {
      ownerId: uid,
      ...fav,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}
