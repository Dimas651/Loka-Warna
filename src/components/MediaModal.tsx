import React, { useEffect, useState } from 'react';
import { Heart, Loader2, PlayCircle, X } from 'lucide-react';
import {
  CATEGORY_PRESETS,
  COVER_IMAGES,
  CoverKey,
  getDefaultCoverKey,
  getTodayDateString,
  LIMITS,
  MEDIA_STATUS_LABELS,
  MEDIA_TYPE_LABELS,
  MediaItem,
  MediaItemInput,
  MediaStatus,
  MediaType,
} from '../types/media';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
} from '../lib/youtube';
import { requestYouTubeSummary } from '../lib/youtubeApi';
import { StarRating } from './StarRating';

interface MediaModalProps {
  open: boolean;
  editingItem?: MediaItem | null;
  defaultType?: MediaType;
  onClose: () => void;
  onSave: (input: MediaItemInput, existingId?: string) => Promise<void>;
}

const COVER_CHOICES: { key: Exclude<CoverKey, 'none'>; label: string }[] = [
  { key: 'cinema', label: 'Sinema' },
  { key: 'coastal', label: 'Pesisir' },
  { key: 'book', label: 'Pustaka' },
  { key: 'youtube', label: 'Studio' },
];

export function MediaModal({
  open,
  editingItem,
  defaultType = 'film',
  onClose,
  onSave,
}: MediaModalProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<MediaType>(defaultType);
  const [creator, setCreator] = useState('');
  const [category, setCategory] = useState('Drama');
  const [status, setStatus] = useState<MediaStatus>('selesai');
  const [rating, setRating] = useState(4);
  const [review, setReview] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [consumedDate, setConsumedDate] = useState(getTodayDateString());
  const [year, setYear] = useState('');
  const [durationOrPages, setDurationOrPages] = useState('');
  const [url, setUrl] = useState('');
  const [coverKey, setCoverKey] = useState<CoverKey>(getDefaultCoverKey(defaultType));
  const [isFavorite, setIsFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [summaryMessage, setSummaryMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setType(editingItem.type);
      setCreator(editingItem.creator);
      setCategory(editingItem.category);
      setStatus(editingItem.status);
      setRating(editingItem.rating);
      setReview(editingItem.review);
      setAiSummary(editingItem.aiSummary || '');
      setConsumedDate(editingItem.consumedDate);
      setYear(editingItem.year > 0 ? String(editingItem.year) : '');
      setDurationOrPages(editingItem.durationOrPages);
      setUrl(editingItem.url);
      setCoverKey(editingItem.coverKey);
      setIsFavorite(editingItem.isFavorite);
    } else {
      setTitle('');
      setType(defaultType);
      setCreator('');
      setCategory(CATEGORY_PRESETS[defaultType][0]);
      setStatus('selesai');
      setRating(4);
      setReview('');
      setAiSummary('');
      setConsumedDate(getTodayDateString());
      setYear('');
      setDurationOrPages('');
      setUrl('');
      setCoverKey(getDefaultCoverKey(defaultType));
      setIsFavorite(false);
    }
    setSummaryMessage('');
    setError('');
  }, [open, editingItem, defaultType]);

  if (!open) return null;

  const creatorLabel =
    type === 'film' ? 'Sutradara' : type === 'book' ? 'Penulis' : 'Nama channel';
  const durationLabel =
    type === 'film' ? 'Durasi (mis. 118 menit)' : type === 'book' ? 'Halaman (mis. 320 hlm)' : 'Durasi (mis. 24 menit)';
  const youtubeId = type === 'youtube' ? extractYouTubeVideoId(url) : null;

  function handleTypeChange(nextType: MediaType) {
    setType(nextType);
    setSummaryMessage('');
    if (!editingItem) {
      setCategory(CATEGORY_PRESETS[nextType][0]);
      setCoverKey(getDefaultCoverKey(nextType));
    }
  }

  async function handleGenerateSummary() {
    if (!url.trim()) {
      setError('Tempel tautan video YouTube terlebih dahulu.');
      return;
    }
    if (!extractYouTubeVideoId(url)) {
      setError('Tautan belum dikenali sebagai video YouTube yang valid (contoh: youtube.com/watch?v=... atau youtu.be/...).');
      return;
    }

    setSummarizing(true);
    setError('');
    setSummaryMessage('');
    try {
      const result = await requestYouTubeSummary({
        url: url.trim(),
        title: title.trim(),
        creator: creator.trim(),
      });
      setUrl(result.canonicalUrl);
      if (result.title && !title.trim()) {
        setTitle(result.title);
      }
      if (result.channelName && !creator.trim()) {
        setCreator(result.channelName);
      }
      if (result.category && (!category.trim() || category === CATEGORY_PRESETS.youtube[0])) {
        setCategory(result.category);
      }
      setAiSummary(result.summary);
      setSummaryMessage('Ringkasan AI siap. Kamu bisa menyuntingnya sebelum menyimpan.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat ringkasan AI. Silakan coba lagi.',
      );
    } finally {
      setSummarizing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Judul wajib diisi.');
      return;
    }
    const parsedYear = year.trim() ? Number(year.trim()) : 0;
    if (
      year.trim() &&
      (!Number.isFinite(parsedYear) || parsedYear < LIMITS.YEAR_MIN || parsedYear > LIMITS.YEAR_MAX)
    ) {
      setError(`Tahun rilis harus antara ${LIMITS.YEAR_MIN} dan ${LIMITS.YEAR_MAX}.`);
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          title: cleanTitle,
          type,
          creator: creator.trim(),
          category: category.trim() || CATEGORY_PRESETS[type][0],
          status,
          rating,
          review: review.trim(),
          aiSummary: aiSummary.trim(),
          consumedDate,
          year: parsedYear,
          durationOrPages: durationOrPages.trim(),
          url: url.trim(),
          coverKey,
          isFavorite,
        },
        editingItem?.id,
      );
      onClose();
    } catch {
      setError('Gagal menyimpan perubahan. Periksa koneksi Anda lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#242424] rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#111111]/95 backdrop-blur border-b border-[#EAEAEA] dark:border-[#242424]">
          <h2
            id="media-modal-title"
            className="font-display text-xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]"
          >
            {editingItem ? 'Edit arsip' : 'Catat baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="px-4 py-3 text-xs rounded-md bg-[#FEF2F2] dark:bg-[#221212] border border-[#FECACA] dark:border-[#4A1D1D] text-[#991B1B] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {/* Type Underline Selector */}
          <div className="flex items-center gap-6 border-b border-[#EAEAEA] dark:border-[#1E1E1E] pb-2.5">
            {(['film', 'book', 'youtube'] as MediaType[]).map((itemType) => (
              <button
                key={itemType}
                type="button"
                onClick={() => handleTypeChange(itemType)}
                className={`text-[13px] pb-1 transition-colors whitespace-nowrap shrink-0 ${
                  type === itemType
                    ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                    : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                }`}
              >
                {MEDIA_TYPE_LABELS[itemType]}
              </button>
            ))}
          </div>

          {/* Dedicated YouTube Link & AI Summary */}
          {type === 'youtube' && (
            <div className="rounded-md p-4 bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#EAEAEA] dark:border-[#242424] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="youtube-link-input"
                    className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
                  >
                    Tautan video YouTube
                  </label>
                  <input
                    id="youtube-link-input"
                    type="url"
                    maxLength={LIMITS.URL_MAX}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-3.5 py-2 text-sm rounded-md bg-white dark:bg-[#111111] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGenerateSummary}
                  disabled={summarizing || !url.trim()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
                >
                  {summarizing ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Meringkas...
                    </>
                  ) : (
                    'Ringkas dengan AI'
                  )}
                </button>
              </div>

              {youtubeId && (
                <div className="flex items-center gap-3 pt-1">
                  <div className="w-28 aspect-video rounded-xs overflow-hidden bg-[#EAEAEA] dark:bg-[#161616] shrink-0">
                    <img
                      src={getYouTubeThumbnailUrl(youtubeId)}
                      alt="Pratinjau thumbnail YouTube"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 text-xs text-[#737373] dark:text-[#8A8A8A] space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 font-medium text-[#0F0F0F] dark:text-[#F5F5F5]">
                      <PlayCircle size={12} />
                      Video terdeteksi
                    </div>
                    <p className="truncate font-mono text-[11px]">{youtubeId}</p>
                  </div>
                </div>
              )}

              {summaryMessage && (
                <p className="text-xs text-[#0F0F0F] dark:text-[#F5F5F5]">{summaryMessage}</p>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="media-ai-summary"
                    className="block text-xs text-[#737373] dark:text-[#8A8A8A]"
                  >
                    Ringkasan AI
                  </label>
                  <span className="text-[11px] font-mono text-[#9A9A9A] tabular-nums">
                    {aiSummary.length}/{LIMITS.AI_SUMMARY_MAX}
                  </span>
                </div>
                <textarea
                  id="media-ai-summary"
                  rows={4}
                  maxLength={LIMITS.AI_SUMMARY_MAX}
                  value={aiSummary}
                  onChange={(e) => setAiSummary(e.target.value)}
                  placeholder="Ringkasan otomatis akan muncul di sini..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-white dark:bg-[#111111] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5] leading-relaxed resize-y"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="media-title"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                Judul
              </label>
              <input
                id="media-title"
                type="text"
                required
                maxLength={LIMITS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === 'film'
                    ? 'Past Lives'
                    : type === 'book'
                      ? 'Laut Bercerita'
                      : 'How Cinema Uses Silence'
                }
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
              />
            </div>

            <div>
              <label
                htmlFor="media-creator"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                {creatorLabel}
              </label>
              <input
                id="media-creator"
                type="text"
                maxLength={LIMITS.CREATOR_MAX}
                value={creator}
                onChange={(e) => setCreator(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
              />
            </div>

            <div>
              <label
                htmlFor="media-category"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                Kategori / Genre
              </label>
              <input
                id="media-category"
                type="text"
                list="category-presets"
                maxLength={LIMITS.CATEGORY_MAX}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
              />
              <datalist id="category-presets">
                {CATEGORY_PRESETS[type].map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="media-status"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                Status
              </label>
              <select
                id="media-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as MediaStatus)}
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
              >
                {(['selesai', 'sedang', 'daftar'] as MediaStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {MEDIA_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="media-date"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                Tanggal
              </label>
              <input
                id="media-date"
                type="date"
                required
                value={consumedDate}
                onChange={(e) => setConsumedDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="media-year"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                Tahun rilis (opsional)
              </label>
              <input
                id="media-year"
                type="number"
                min={LIMITS.YEAR_MIN}
                max={LIMITS.YEAR_MAX}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2024"
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="media-duration"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                {durationLabel}
              </label>
              <input
                id="media-duration"
                type="text"
                maxLength={LIMITS.DURATION_MAX}
                value={durationOrPages}
                onChange={(e) => setDurationOrPages(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-[#EAEAEA] dark:border-[#1E1E1E]">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#737373] dark:text-[#8A8A8A]">Rating</span>
              <StarRating value={rating} onChange={setRating} size="lg" />
              <span className="text-xs font-mono text-[#0F0F0F] dark:text-[#F5F5F5] tabular-nums">
                {rating}/5
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsFavorite((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                isFavorite
                  ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5]'
                  : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
              }`}
            >
              <Heart size={14} className={isFavorite ? 'fill-current' : ''} />
              {isFavorite ? 'Favorit' : 'Tandai favorit'}
            </button>
          </div>

          {/* Cover Mood Picker */}
          <div>
            <span className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-2">
              {youtubeId ? 'Sampul cadangan' : 'Sampul editorial'}
            </span>
            <div className="grid grid-cols-4 gap-3">
              {COVER_CHOICES.map((choice) => {
                const selected = coverKey === choice.key;
                return (
                  <button
                    key={choice.key}
                    type="button"
                    onClick={() => setCoverKey(choice.key)}
                    className={`rounded-md overflow-hidden border transition-all text-left ${
                      selected
                        ? 'border-[#111111] dark:border-[#F5F5F5] opacity-100'
                        : 'border-[#EAEAEA] dark:border-[#242424] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#EAEAEA] dark:bg-[#161616]">
                      <img
                        src={COVER_IMAGES[choice.key]}
                        alt={choice.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="block px-2 py-1 text-[11px] text-[#0F0F0F] dark:text-[#F5F5F5]">
                      {choice.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {type !== 'youtube' && (
            <div>
              <label
                htmlFor="media-url"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A] mb-1.5"
              >
                Tautan referensi (opsional)
              </label>
              <input
                id="media-url"
                type="url"
                maxLength={LIMITS.URL_MAX}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5]"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="media-review"
                className="block text-xs text-[#737373] dark:text-[#8A8A8A]"
              >
                Ulasan pribadi
              </label>
              <span className="text-[11px] font-mono text-[#9A9A9A] tabular-nums">
                {review.length}/{LIMITS.REVIEW_MAX}
              </span>
            </div>
            <textarea
              id="media-review"
              rows={4}
              maxLength={LIMITS.REVIEW_MAX}
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Tuliskan kesan atau bagian paling berkesan..."
              className="w-full px-3.5 py-2.5 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5] leading-relaxed resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] text-[#666666] dark:text-[#A3A3A3]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 disabled:opacity-50 transition-opacity whitespace-nowrap"
            >
              {saving ? 'Menyimpan...' : editingItem ? 'Simpan perubahan' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
