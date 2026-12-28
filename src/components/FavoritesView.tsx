import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Heart,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  FAVORITE_KIND_LABELS,
  FavoriteCreator,
  FavoriteCreatorInput,
  FavoriteKind,
  LIMITS,
  MEDIA_TYPE_LABELS,
  MediaItem,
  MediaType,
} from '../types/media';
import { MediaCover } from './MediaCover';
import { StarRating } from './StarRating';

interface FavoritesViewProps {
  mediaItems: MediaItem[];
  favoriteCreators: FavoriteCreator[];
  onSelectMedia: (item: MediaItem) => void;
  onToggleMediaFavorite: (item: MediaItem) => Promise<void>;
  onAddCreator: (input: FavoriteCreatorInput) => Promise<void>;
  onUpdateCreator: (id: string, input: FavoriteCreatorInput) => Promise<void>;
  onDeleteCreator: (id: string) => Promise<void>;
}

export function FavoritesView({
  mediaItems,
  favoriteCreators,
  onSelectMedia,
  onToggleMediaFavorite,
  onAddCreator,
  onUpdateCreator,
  onDeleteCreator,
}: FavoritesViewProps) {
  const [mediaFilter, setMediaFilter] = useState<'film' | 'book' | 'youtube'>('film');
  const [creatorFilter, setCreatorFilter] = useState<'semua' | FavoriteKind>('semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FavoriteCreator | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<FavoriteKind>('penulis');
  const [genre, setGenre] = useState('');
  const [note, setNote] = useState('');
  const [url, setUrl] = useState('');
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);

  const favoriteMedia = useMemo(
    () => mediaItems.filter((item) => item.isFavorite && item.type === mediaFilter),
    [mediaItems, mediaFilter],
  );

  const filteredCreators = useMemo(() => {
    if (creatorFilter === 'semua') return favoriteCreators;
    return favoriteCreators.filter((c) => c.kind === creatorFilter);
  }, [favoriteCreators, creatorFilter]);

  function openNewCreator(defaultKind: FavoriteKind = 'penulis') {
    setEditing(null);
    setName('');
    setKind(defaultKind);
    setGenre('');
    setNote('');
    setUrl('');
    setRating(5);
    setModalOpen(true);
  }

  function openEditCreator(c: FavoriteCreator) {
    setEditing(c);
    setName(c.name);
    setKind(c.kind);
    setGenre(c.genre);
    setNote(c.note);
    setUrl(c.url);
    setRating(c.rating);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload: FavoriteCreatorInput = {
        name: name.trim(),
        kind,
        genre: genre.trim(),
        note: note.trim(),
        url: url.trim(),
        rating,
      };
      if (editing) {
        await onUpdateCreator(editing.id, payload);
      } else {
        await onAddCreator(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-14">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl sm:text-[42px] font-normal tracking-[-0.03em] leading-none text-[#0F0F0F] dark:text-[#F5F5F5]">
            Favorit
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#8A8A8A]">
            Karya, penulis, channel YouTube, serta film atau series pilihan terbaik.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNewCreator('penulis')}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus size={14} />
          Tambah favorit
        </button>
      </div>

      {/* Section 1: Karya Pilihan */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] dark:border-[#1E1E1E] pb-3.5">
          <h2 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
            Karya pilihan
          </h2>
          <div className="flex items-center gap-5">
            {(['film', 'book', 'youtube'] as MediaType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setMediaFilter(t)}
                className={`text-[13px] pb-0.5 transition-colors whitespace-nowrap ${
                  mediaFilter === t
                    ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                    : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                }`}
              >
                {MEDIA_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        {favoriteMedia.length === 0 ? (
          <p className="text-sm text-[#8A8A8A] py-6">
            Belum ada {MEDIA_TYPE_LABELS[mediaFilter].toLowerCase()} yang ditandai favorit.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8">
            {favoriteMedia.map((item) => (
              <article key={item.id} className="group flex flex-col gap-3">
                <div className="relative rounded-md overflow-hidden bg-[#EFEFEF] dark:bg-[#161616]">
                  <button
                    type="button"
                    onClick={() => onSelectMedia(item)}
                    className="block w-full text-left"
                  >
                    <MediaCover
                      title={item.title}
                      type={item.type}
                      coverKey={item.coverKey}
                      youtubeUrl={item.url}
                      className={item.type === 'youtube' ? 'aspect-video w-full' : 'aspect-[2/3] w-full'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleMediaFavorite(item)}
                    className="absolute top-2.5 right-2.5 p-2 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-colors"
                    aria-label="Hapus dari favorit"
                  >
                    <Heart size={13} className="fill-white text-white" />
                  </button>
                </div>

                <div className="space-y-0.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectMedia(item)}
                    className="font-display text-[17px] font-normal text-[#0F0F0F] dark:text-[#F5F5F5] hover:opacity-70 transition-opacity truncate block w-full text-left"
                  >
                    {item.title}
                  </button>
                  <p className="text-xs text-[#737373] dark:text-[#8A8A8A] truncate">
                    {item.creator || item.category}
                  </p>
                  <div className="pt-0.5">
                    <StarRating value={item.rating} readOnly size="sm" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Minimalist Hairline Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] dark:border-[#1E1E1E] pb-3.5">
          <h2 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
            Penulis, channel &amp; film / series
          </h2>

          <div className="flex items-center gap-5 overflow-x-auto">
            {(['semua', 'penulis', 'channel', 'sutradara'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setCreatorFilter(k)}
                className={`text-[13px] pb-0.5 transition-colors whitespace-nowrap shrink-0 ${
                  creatorFilter === k
                    ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                    : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                }`}
              >
                {k === 'semua' ? 'Semua' : k === 'channel' ? 'Channel' : FAVORITE_KIND_LABELS[k]}
              </button>
            ))}
          </div>
        </div>

        {filteredCreators.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-[#8A8A8A]">Belum ada item dalam daftar favorit ini.</p>
            <button
              type="button"
              onClick={() => openNewCreator(creatorFilter === 'semua' ? 'penulis' : creatorFilter)}
              className="mt-4 px-4 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] whitespace-nowrap"
            >
              Tambahkan sekarang
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EAEAEA] dark:divide-[#1E1E1E]">
            {filteredCreators.map((creator) => (
              <article
                key={creator.id}
                className="group py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-4 space-y-1 min-w-0">
                  <p className="text-[11px] font-mono text-[#8A8A8A]">
                    {FAVORITE_KIND_LABELS[creator.kind]}
                    {creator.genre ? ` · ${creator.genre}` : ''}
                  </p>
                  <h3 className="font-display text-xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5] truncate">
                    {creator.name}
                  </h3>
                </div>

                <div className="md:col-span-5 text-sm text-[#666666] dark:text-[#8F8F8F] leading-relaxed">
                  {creator.note || '—'}
                </div>

                <div className="md:col-span-3 flex items-center md:justify-end gap-3">
                  <StarRating value={creator.rating} readOnly size="sm" />
                  <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    {creator.url && (
                      <a
                        href={creator.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]"
                        aria-label="Kunjungi tautan"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditCreator(creator)}
                      className="p-1.5 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]"
                      aria-label="Edit item favorit"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCreator(creator.id)}
                      className="p-1.5 rounded text-[#8A8A8A] hover:text-[#991B1B] dark:hover:text-[#FCA5A5]"
                      aria-label="Hapus item favorit"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#242424] rounded-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAEAEA] dark:border-[#242424]">
              <h2 className="font-display text-xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
                {editing ? 'Edit item favorit' : 'Tambah ke favorit'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <span className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-2">
                  Kategori
                </span>
                <div className="inline-flex gap-4 text-xs">
                  {(['penulis', 'channel', 'sutradara'] as FavoriteKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKind(k)}
                      className={`pb-0.5 transition-colors whitespace-nowrap ${
                        kind === k
                          ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                          : 'text-[#8A8A8A]'
                      }`}
                    >
                      {k === 'channel' ? 'Channel' : FAVORITE_KIND_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                  {kind === 'sutradara' ? 'Nama film / series' : 'Nama'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.FAV_NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    kind === 'penulis'
                      ? 'Pramoedya Ananta Toer'
                      : kind === 'channel'
                        ? 'Every Frame a Painting'
                        : 'Past Lives / Breaking Bad'
                  }
                  className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                  Genre (opsional)
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.FAV_GENRE_MAX}
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="Drama, Sci-Fi, Esai Film..."
                  className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                  Catatan singkat
                </label>
                <textarea
                  rows={3}
                  maxLength={LIMITS.FAV_NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Kenapa karya ini spesial bagimu?"
                  className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                  Tautan (opsional)
                </label>
                <input
                  type="url"
                  maxLength={LIMITS.URL_MAX}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-xs text-[#737373] dark:text-[#8A8A8A]">Penilaian</span>
                <StarRating value={rating} onChange={setRating} size="md" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] text-[#666666] dark:text-[#A3A3A3]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
