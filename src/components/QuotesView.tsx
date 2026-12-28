import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  LIMITS,
  MEDIA_TYPE_LABELS,
  MediaItem,
  MediaType,
  QUOTE_KIND_LABELS,
  QuoteItem,
  QuoteItemInput,
  QuoteKind,
} from '../types/media';

interface QuotesViewProps {
  quotes: QuoteItem[];
  mediaItems: MediaItem[];
  onAdd: (input: QuoteItemInput) => Promise<void>;
  onUpdate: (id: string, input: QuoteItemInput) => Promise<void>;
  onToggleFavorite: (quote: QuoteItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function QuotesView({
  quotes,
  mediaItems,
  onAdd,
  onUpdate,
  onToggleFavorite,
  onDelete,
}: QuotesViewProps) {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'semua' | QuoteKind>('semua');
  const [typeFilter, setTypeFilter] = useState<'semua' | MediaType>('semua');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QuoteItem | null>(null);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<QuoteKind>('kutipan');
  const [mediaId, setMediaId] = useState('');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('book');
  const [creator, setCreator] = useState('');
  const [pageOrTimestamp, setPageOrTimestamp] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotes.filter((item) => {
      if (kindFilter !== 'semua' && item.kind !== kindFilter) return false;
      if (typeFilter !== 'semua' && item.mediaType !== typeFilter) return false;
      if (onlyFavorites && !item.isFavorite) return false;
      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        item.mediaTitle.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q)
      );
    });
  }, [quotes, search, kindFilter, typeFilter, onlyFavorites]);

  function openNewModal() {
    setEditing(null);
    setText('');
    setKind('kutipan');
    setMediaId('');
    setMediaTitle('');
    setMediaType('book');
    setCreator('');
    setPageOrTimestamp('');
    setIsFavorite(false);
    setModalOpen(true);
  }

  function openEditModal(item: QuoteItem) {
    setEditing(item);
    setText(item.text);
    setKind(item.kind);
    setMediaId(item.mediaId);
    setMediaTitle(item.mediaTitle);
    setMediaType(item.mediaType);
    setCreator(item.creator);
    setPageOrTimestamp(item.pageOrTimestamp);
    setIsFavorite(item.isFavorite);
    setModalOpen(true);
  }

  function handleSelectMedia(selectedId: string) {
    setMediaId(selectedId);
    const found = mediaItems.find((m) => m.id === selectedId);
    if (found) {
      setMediaTitle(found.title);
      setMediaType(found.type);
      setCreator(found.creator);
    }
  }

  async function handleCopy(item: QuoteItem) {
    try {
      const citation = item.mediaTitle
        ? ` — ${item.mediaTitle}${item.creator ? ` (${item.creator})` : ''}`
        : '';
      await navigator.clipboard.writeText(`"${item.text}"${citation}`);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSaving(true);
    try {
      const payload: QuoteItemInput = {
        text: text.trim(),
        kind,
        mediaId,
        mediaTitle: mediaTitle.trim(),
        mediaType,
        creator: creator.trim(),
        pageOrTimestamp: pageOrTimestamp.trim(),
        isFavorite,
      };
      if (editing) {
        await onUpdate(editing.id, payload);
      } else {
        await onAdd(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl sm:text-[42px] font-normal tracking-[-0.03em] leading-none text-[#0F0F0F] dark:text-[#F5F5F5]">
            Kutipan
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#8A8A8A]">
            Kalimat berkesan dan catatan penting dari buku, film, maupun video.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus size={14} />
          Tambah kutipan
        </button>
      </div>

      {/* Minimalist Filter Rail */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EAEAEA] dark:border-[#1E1E1E] pb-3.5">
        <div className="flex items-center gap-5">
          {(['semua', 'kutipan', 'catatan'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`text-[13px] pb-0.5 transition-colors whitespace-nowrap ${
                kindFilter === k
                  ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                  : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
              }`}
            >
              {k === 'semua' ? 'Semua' : QUOTE_KIND_LABELS[k]}
            </button>
          ))}
        </div>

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
              placeholder="Cari kutipan..."
              className="w-40 sm:w-48 pl-5 pr-2 py-1 text-[13px] bg-transparent border-b border-transparent focus:border-[#111111] dark:focus:border-[#F5F5F5] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none"
            />
          </div>

          <span className="hidden sm:inline text-[#E0E0E0] dark:text-[#2A2A2A]">|</span>

          <select
            aria-label="Filter jenis media"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'semua' | MediaType)}
            className="bg-transparent text-xs text-[#555555] dark:text-[#A3A3A3] focus:outline-none cursor-pointer"
          >
            <option value="semua" className="bg-white dark:bg-[#141414]">Semua media</option>
            <option value="film" className="bg-white dark:bg-[#141414]">Film</option>
            <option value="book" className="bg-white dark:bg-[#141414]">Buku</option>
            <option value="youtube" className="bg-white dark:bg-[#141414]">YouTube</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
              onlyFavorites
                ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5]'
                : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
            }`}
          >
            <Heart size={12} className={onlyFavorites ? 'fill-current' : ''} />
            Favorit
          </button>
        </div>
      </div>

      {/* Editorial Pull-Quote Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <h2 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
            {quotes.length === 0 ? 'Belum ada kutipan' : 'Tidak ada hasil'}
          </h2>
          <p className="text-sm text-[#737373] dark:text-[#8A8A8A] max-w-sm mx-auto">
            {quotes.length === 0
              ? 'Abadikan dialog film, paragraf buku, atau catatan penting pertamamu.'
              : 'Coba ubah kata kunci pencarian atau filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-0">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group py-8 border-b border-[#EAEAEA] dark:border-[#1E1E1E] flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8A8A8A]">
                  <span>
                    {QUOTE_KIND_LABELS[item.kind]} · {MEDIA_TYPE_LABELS[item.mediaType]}
                  </span>
                  {item.pageOrTimestamp && (
                    <span className="tabular-nums">{item.pageOrTimestamp}</span>
                  )}
                </div>

                <p className="font-display italic text-[22px] leading-[1.45] text-[#0F0F0F] dark:text-[#F5F5F5]">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#0F0F0F] dark:text-[#F5F5F5] truncate">
                    {item.mediaTitle || 'Tanpa judul sumber'}
                  </p>
                  {item.creator && (
                    <p className="text-xs text-[#8A8A8A] truncate">{item.creator}</p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="p-1.5 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]"
                    aria-label="Salin kutipan"
                  >
                    {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item)}
                    className={`p-1.5 rounded ${
                      item.isFavorite
                        ? 'text-[#0F0F0F] dark:text-[#F5F5F5]'
                        : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                    }`}
                    aria-label="Tandai kutipan favorit"
                  >
                    <Heart size={14} className={item.isFavorite ? 'fill-current' : ''} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]"
                    aria-label="Edit kutipan"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="p-1.5 rounded text-[#8A8A8A] hover:text-[#991B1B] dark:hover:text-[#FCA5A5]"
                    aria-label="Hapus kutipan"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#242424] rounded-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAEAEA] dark:border-[#242424]">
              <h2 className="font-display text-xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
                {editing ? 'Edit kutipan' : 'Tambah kutipan'}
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
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex gap-4 text-xs">
                  {(['kutipan', 'catatan'] as QuoteKind[]).map((k) => (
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
                      {QUOTE_KIND_LABELS[k]}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFavorite((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 text-xs ${
                    isFavorite ? 'text-[#0F0F0F] dark:text-[#F5F5F5] font-medium' : 'text-[#8A8A8A]'
                  }`}
                >
                  <Heart size={13} className={isFavorite ? 'fill-current' : ''} />
                  Favorit
                </button>
              </div>

              <div>
                <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                  Isi kutipan atau catatan
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={LIMITS.QUOTE_TEXT_MAX}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Tuliskan kalimat atau poin penting..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
                />
              </div>

              {mediaItems.length > 0 && (
                <div>
                  <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                    Hubungkan dengan koleksi (opsional)
                  </label>
                  <select
                    value={mediaId}
                    onChange={(e) => handleSelectMedia(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                  >
                    <option value="">Tulis manual sumber karya</option>
                    {mediaItems.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({MEDIA_TYPE_LABELS[m.type]})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                    Judul buku / film / video
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.TITLE_MAX}
                    value={mediaTitle}
                    onChange={(e) => setMediaTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                    Penulis / channel
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.CREATOR_MAX}
                    value={creator}
                    onChange={(e) => setCreator(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                    Jenis sumber
                  </label>
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as MediaType)}
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5]"
                  >
                    <option value="book">Buku</option>
                    <option value="film">Film</option>
                    <option value="youtube">YouTube</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5">
                    Halaman / menit
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.PAGE_MAX}
                    value={pageOrTimestamp}
                    onChange={(e) => setPageOrTimestamp(e.target.value)}
                    placeholder="Hlm. 45 / 01:12:04"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] tabular-nums"
                  />
                </div>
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
