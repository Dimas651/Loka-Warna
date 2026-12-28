import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  Heart,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatIndonesianDate,
  LIMITS,
  MEDIA_STATUS_LABELS,
  MEDIA_TYPE_LABELS,
  MediaItem,
  MediaStatus,
  QuoteItem,
  QuoteItemInput,
  QuoteKind,
} from '../types/media';
import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
} from '../lib/youtube';
import { requestYouTubeSummary } from '../lib/youtubeApi';
import { MediaCover } from './MediaCover';
import { StarRating } from './StarRating';

interface MediaDetailDrawerProps {
  item: MediaItem | null;
  quotes: QuoteItem[];
  onClose: () => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onRatingChange: (item: MediaItem, rating: number) => void;
  onStatusChange: (item: MediaItem, status: MediaStatus) => void;
  onUpdateAiSummary: (item: MediaItem, aiSummary: string) => Promise<void>;
  onAddQuote: (input: QuoteItemInput) => Promise<void>;
  onDeleteQuote: (quoteId: string) => Promise<void>;
}

function SummaryContent({ text }: { text: string }) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return (
    <div className="space-y-2.5 text-[14px] leading-relaxed text-[#262626] dark:text-[#D4D4D4]">
      {lines.map((line, idx) => {
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              <span className="mt-2 w-1 h-1 rounded-full bg-[#111111] dark:bg-[#F5F5F5] shrink-0" aria-hidden="true" />
              <span>{line.slice(2)}</span>
            </div>
          );
        }
        return <p key={idx}>{line}</p>;
      })}
    </div>
  );
}

export function MediaDetailDrawer({
  item,
  quotes,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  onRatingChange,
  onStatusChange,
  onUpdateAiSummary,
  onAddQuote,
  onDeleteQuote,
}: MediaDetailDrawerProps) {
  const [quoteText, setQuoteText] = useState('');
  const [quoteKind, setQuoteKind] = useState<QuoteKind>('kutipan');
  const [quotePage, setQuotePage] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  const [showPlayer, setShowPlayer] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    setShowPlayer(false);
    setSummaryError('');
  }, [item?.id]);

  if (!item) return null;

  const linkedQuotes = quotes.filter((q) => q.mediaId === item.id);
  const youtubeId = item.type === 'youtube' ? extractYouTubeVideoId(item.url) : null;

  async function handleGenerateAiSummary() {
    if (!item || !youtubeId) return;
    setGeneratingSummary(true);
    setSummaryError('');
    try {
      const result = await requestYouTubeSummary({
        url: item.url,
        title: item.title,
        creator: item.creator,
      });
      await onUpdateAiSummary(item, result.summary);
    } catch (err) {
      setSummaryError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat ringkasan AI. Silakan coba lagi.',
      );
    } finally {
      setGeneratingSummary(false);
    }
  }

  async function handleSubmitQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !quoteText.trim()) return;
    setSubmittingQuote(true);
    try {
      await onAddQuote({
        text: quoteText.trim(),
        kind: quoteKind,
        mediaId: item.id,
        mediaTitle: item.title,
        mediaType: item.type,
        creator: item.creator,
        pageOrTimestamp: quotePage.trim(),
        isFavorite: false,
      });
      setQuoteText('');
      setQuotePage('');
    } finally {
      setSubmittingQuote(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Detail ${item.title}`}
    >
      <div
        className="w-full max-w-xl h-full overflow-y-auto bg-white dark:bg-[#0D0D0D] border-l border-[#EAEAEA] dark:border-[#1E1E1E] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#0D0D0D]/95 backdrop-blur border-b border-[#EAEAEA] dark:border-[#1E1E1E]">
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#8A8A8A]">
            <span>{MEDIA_TYPE_LABELS[item.type]}</span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleFavorite(item)}
              className={`p-2 rounded transition-colors ${
                item.isFavorite
                  ? 'text-[#0F0F0F] dark:text-[#F5F5F5]'
                  : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
              }`}
              aria-label={item.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
            >
              <Heart size={15} className={item.isFavorite ? 'fill-current' : ''} />
            </button>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="p-2 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors"
              aria-label="Edit entri"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item)}
              className="p-2 rounded text-[#8A8A8A] hover:text-[#991B1B] dark:hover:text-[#FCA5A5] transition-colors"
              aria-label="Hapus entri"
            >
              <Trash2 size={15} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] transition-colors"
              aria-label="Tutup panel"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8 flex-1">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <MediaCover
              title={item.title}
              type={item.type}
              coverKey={item.coverKey}
              youtubeUrl={item.url}
              className={
                youtubeId
                  ? 'w-full sm:w-44 aspect-video rounded-md shrink-0'
                  : 'w-28 sm:w-32 aspect-[2/3] rounded-md shrink-0'
              }
            />
            <div className="space-y-3 min-w-0 flex-1">
              <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5] leading-tight">
                {item.title}
              </h2>
              <p className="text-sm text-[#737373] dark:text-[#8A8A8A]">
                {item.creator || '—'}
              </p>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#8A8A8A] tabular-nums">
                {item.year > 0 && (
                  <>
                    <span>{item.year}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                {item.durationOrPages && (
                  <>
                    <span>{item.durationOrPages}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{formatIndonesianDate(item.consumedDate)}</span>
              </div>

              <div className="pt-1 flex items-center gap-3">
                <StarRating
                  value={item.rating}
                  onChange={(r) => onRatingChange(item, r)}
                  size="md"
                />
                <span className="text-xs font-mono text-[#8A8A8A] tabular-nums">
                  {item.rating}/5
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <select
                  aria-label="Status konsumsi"
                  value={item.status}
                  onChange={(e) => onStatusChange(item, e.target.value as MediaStatus)}
                  className="bg-transparent text-xs font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#DCDCDC] dark:border-[#2A2A2A] pb-0.5 focus:outline-none cursor-pointer"
                >
                  {(['selesai', 'sedang', 'daftar'] as MediaStatus[]).map((st) => (
                    <option key={st} value={st} className="bg-white dark:bg-[#141414]">
                      {MEDIA_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>

                {youtubeId && (
                  <button
                    type="button"
                    onClick={() => setShowPlayer((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F0F0F] dark:text-[#F5F5F5] underline underline-offset-4 whitespace-nowrap"
                  >
                    <Play size={11} />
                    {showPlayer ? 'Tutup pemutar' : 'Putar video'}
                  </button>
                )}

                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#737373] dark:text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] whitespace-nowrap"
                  >
                    {youtubeId ? 'YouTube' : 'Tautan'}
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </div>
          </div>

          {youtubeId && showPlayer && (
            <div className="aspect-video w-full rounded-md overflow-hidden border border-[#EAEAEA] dark:border-[#242424] bg-black">
              <iframe
                src={getYouTubeEmbedUrl(youtubeId)}
                title={item.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {item.type === 'youtube' && (
            <section className="pt-6 border-t border-[#EAEAEA] dark:border-[#1E1E1E] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[11px] font-mono text-[#8A8A8A]">Ringkasan AI</h3>
                {youtubeId && (
                  <button
                    type="button"
                    disabled={generatingSummary}
                    onClick={handleGenerateAiSummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] text-[#0F0F0F] dark:text-[#F5F5F5] hover:border-[#111111] dark:hover:border-[#F5F5F5] disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {generatingSummary ? (
                      <>
                        <Loader2 size={11} className="animate-spin" />
                        Meringkas...
                      </>
                    ) : item.aiSummary ? (
                      <>
                        <RefreshCw size={11} />
                        Buat ulang
                      </>
                    ) : (
                      'Ringkas dengan AI'
                    )}
                  </button>
                )}
              </div>

              {summaryError && (
                <div className="px-3.5 py-2.5 text-xs rounded-md bg-[#FEF2F2] dark:bg-[#221212] border border-[#FECACA] dark:border-[#4A1D1D] text-[#991B1B] dark:text-[#FCA5A5]">
                  {summaryError}
                </div>
              )}

              {item.aiSummary ? (
                <div className="p-4 rounded-md bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222222]">
                  <SummaryContent text={item.aiSummary} />
                </div>
              ) : (
                <p className="text-sm italic text-[#8A8A8A]">
                  {youtubeId
                    ? 'Belum ada ringkasan AI. Klik "Ringkas dengan AI" untuk membuatnya.'
                    : 'Tambahkan tautan YouTube lewat Edit untuk mengaktifkan ringkasan AI.'}
                </p>
              )}
            </section>
          )}

          <section className="pt-6 border-t border-[#EAEAEA] dark:border-[#1E1E1E]">
            <h3 className="text-[11px] font-mono text-[#8A8A8A] mb-3">Ulasan pribadi</h3>
            {item.review ? (
              <p className="text-[15px] leading-relaxed text-[#262626] dark:text-[#D4D4D4] whitespace-pre-wrap max-w-prose">
                {item.review}
              </p>
            ) : (
              <p className="text-sm italic text-[#8A8A8A]">
                Belum ada ulasan tertulis.
              </p>
            )}
          </section>

          <section className="pt-6 border-t border-[#EAEAEA] dark:border-[#1E1E1E] space-y-5">
            <h3 className="text-[11px] font-mono text-[#8A8A8A]">
              Kutipan &amp; catatan ({linkedQuotes.length})
            </h3>

            {linkedQuotes.length > 0 && (
              <div className="divide-y divide-[#EAEAEA] dark:divide-[#1E1E1E]">
                {linkedQuotes.map((q) => (
                  <div
                    key={q.id}
                    className="py-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="font-display italic text-[18px] leading-relaxed text-[#0F0F0F] dark:text-[#F5F5F5]">
                        &ldquo;{q.text}&rdquo;
                      </p>
                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#8A8A8A]">
                        <span>{q.kind === 'kutipan' ? 'Kutipan' : 'Catatan'}</span>
                        {q.pageOrTimestamp && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{q.pageOrTimestamp}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteQuote(q.id)}
                      className="p-1.5 rounded text-[#8A8A8A] hover:text-[#991B1B] dark:hover:text-[#FCA5A5] shrink-0"
                      aria-label="Hapus kutipan"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmitQuote}
              className="p-4 rounded-md bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222222] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setQuoteKind('kutipan')}
                    className={`pb-0.5 ${
                      quoteKind === 'kutipan'
                        ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                        : 'text-[#8A8A8A]'
                    }`}
                  >
                    Kutipan
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuoteKind('catatan')}
                    className={`pb-0.5 ${
                      quoteKind === 'catatan'
                        ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                        : 'text-[#8A8A8A]'
                    }`}
                  >
                    Catatan
                  </button>
                </div>

                <input
                  type="text"
                  maxLength={LIMITS.PAGE_MAX}
                  value={quotePage}
                  onChange={(e) => setQuotePage(e.target.value)}
                  placeholder={item.type === 'book' ? 'Hlm. 114' : '01:12:40'}
                  className="w-24 px-2 py-1 text-xs rounded bg-white dark:bg-[#0D0D0D] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none tabular-nums"
                />
              </div>

              <textarea
                rows={2}
                maxLength={LIMITS.QUOTE_TEXT_MAX}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Catat kutipan atau poin penting..."
                className="w-full px-3 py-2 text-sm rounded bg-white dark:bg-[#0D0D0D] border border-[#E5E5E5] dark:border-[#242424] text-[#0F0F0F] dark:text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#111111] dark:focus:border-[#F5F5F5] resize-none"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingQuote || !quoteText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 disabled:opacity-40 transition-opacity whitespace-nowrap"
                >
                  <Plus size={13} />
                  Simpan
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
