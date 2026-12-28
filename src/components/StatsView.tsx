import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Pencil } from 'lucide-react';
import {
  formatMonthLong,
  formatMonthShort,
  MEDIA_TYPE_LABELS,
  MediaItem,
  MediaType,
  ThemeMode,
} from '../types/media';

interface StatsViewProps {
  items: MediaItem[];
  theme: ThemeMode;
  monthlyFilmGoal: number;
  monthlyBookGoal: number;
  onUpdateGoals: (filmGoal: number, bookGoal: number) => Promise<void>;
}

function getRecentMonths(count: number): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    result.push(`${y}-${m}`);
  }
  return result;
}

export function StatsView({
  items,
  theme,
  monthlyFilmGoal,
  monthlyBookGoal,
  onUpdateGoals,
}: StatsViewProps) {
  const [range, setRange] = useState<6 | 12>(6);
  const [editingGoals, setEditingGoals] = useState(false);
  const [filmGoalDraft, setFilmGoalDraft] = useState(String(monthlyFilmGoal));
  const [bookGoalDraft, setBookGoalDraft] = useState(String(monthlyBookGoal));
  const [savingGoals, setSavingGoals] = useState(false);

  const completedItems = useMemo(
    () => items.filter((item) => item.status === 'selesai'),
    [items],
  );

  const currentMonthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const currentMonthFilm = useMemo(
    () =>
      completedItems.filter(
        (i) => i.consumedMonth === currentMonthKey && i.type === 'film',
      ).length,
    [completedItems, currentMonthKey],
  );

  const currentMonthBook = useMemo(
    () =>
      completedItems.filter(
        (i) => i.consumedMonth === currentMonthKey && i.type === 'book',
      ).length,
    [completedItems, currentMonthKey],
  );

  const currentMonthYoutube = useMemo(
    () =>
      completedItems.filter(
        (i) => i.consumedMonth === currentMonthKey && i.type === 'youtube',
      ).length,
    [completedItems, currentMonthKey],
  );

  const avgRating = useMemo(() => {
    const rated = items.filter((i) => i.rating > 0);
    if (rated.length === 0) return 0;
    const sum = rated.reduce((acc, cur) => acc + cur.rating, 0);
    return sum / rated.length;
  }, [items]);

  const monthlyData = useMemo(() => {
    const months = getRecentMonths(range);
    return months.map((monthKey) => {
      const monthItems = completedItems.filter((i) => i.consumedMonth === monthKey);
      return {
        monthKey,
        label: formatMonthShort(monthKey),
        fullLabel: formatMonthLong(monthKey),
        film: monthItems.filter((i) => i.type === 'film').length,
        book: monthItems.filter((i) => i.type === 'book').length,
        youtube: monthItems.filter((i) => i.type === 'youtube').length,
      };
    });
  }, [completedItems, range]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of completedItems) {
      const key = item.category || 'Umum';
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
  }, [completedItems]);

  const maxCategoryCount = categoryBreakdown[0]?.[1] || 1;

  const typeAverages = useMemo(() => {
    return (['film', 'book', 'youtube'] as MediaType[]).map((t) => {
      const subset = completedItems.filter((i) => i.type === t);
      const rated = items.filter((i) => i.type === t && i.rating > 0);
      const avg =
        rated.length > 0
          ? rated.reduce((sum, cur) => sum + cur.rating, 0) / rated.length
          : 0;
      return {
        type: t,
        label: MEDIA_TYPE_LABELS[t],
        count: subset.length,
        avg,
      };
    });
  }, [completedItems, items]);

  async function handleSaveGoals() {
    const f = Math.min(100, Math.max(1, Number(filmGoalDraft) || monthlyFilmGoal));
    const b = Math.min(100, Math.max(1, Number(bookGoalDraft) || monthlyBookGoal));
    setSavingGoals(true);
    try {
      await onUpdateGoals(f, b);
      setFilmGoalDraft(String(f));
      setBookGoalDraft(String(b));
      setEditingGoals(false);
    } finally {
      setSavingGoals(false);
    }
  }

  const isDark = theme === 'dark';
  const colorFilm = isDark ? '#F5F5F5' : '#111111';
  const colorBook = isDark ? '#D4A359' : '#A16207';
  const colorYoutube = isDark ? '#666666' : '#A3A3A3';
  const gridColor = isDark ? '#1E1E1E' : '#EAEAEA';
  const axisColor = isDark ? '#8A8A8A' : '#737373';

  const filmPct = Math.min(100, Math.round((currentMonthFilm / Math.max(1, monthlyFilmGoal)) * 100));
  const bookPct = Math.min(100, Math.round((currentMonthBook / Math.max(1, monthlyBookGoal)) * 100));

  return (
    <div className="space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-4xl sm:text-[42px] font-normal tracking-[-0.03em] leading-none text-[#0F0F0F] dark:text-[#F5F5F5]">
            Statistik
          </h1>
          <p className="text-[13px] text-[#737373] dark:text-[#8A8A8A]">
            Ritme film, buku, dan video YouTube yang telah selesai setiap bulan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!editingGoals ? (
            <button
              type="button"
              onClick={() => {
                setFilmGoalDraft(String(monthlyFilmGoal));
                setBookGoalDraft(String(monthlyBookGoal));
                setEditingGoals(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] text-[#555555] dark:text-[#A3A3A3] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5] hover:border-[#111111] dark:hover:border-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              <Pencil size={12} />
              Atur target
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-full border border-[#DCDCDC] dark:border-[#2A2A2A] bg-white dark:bg-[#111111]">
              <label className="text-xs text-[#737373] dark:text-[#8A8A8A] flex items-center gap-1.5">
                Film
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={filmGoalDraft}
                  onChange={(e) => setFilmGoalDraft(e.target.value)}
                  className="w-12 px-1.5 py-0.5 text-xs text-center border-b border-[#CCCCCC] dark:border-[#333333] bg-transparent text-[#0F0F0F] dark:text-[#F5F5F5] tabular-nums focus:outline-none"
                />
              </label>
              <label className="text-xs text-[#737373] dark:text-[#8A8A8A] flex items-center gap-1.5">
                Buku
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={bookGoalDraft}
                  onChange={(e) => setBookGoalDraft(e.target.value)}
                  className="w-12 px-1.5 py-0.5 text-xs text-center border-b border-[#CCCCCC] dark:border-[#333333] bg-transparent text-[#0F0F0F] dark:text-[#F5F5F5] tabular-nums focus:outline-none"
                />
              </label>
              <button
                type="button"
                disabled={savingGoals}
                onClick={handleSaveGoals}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A]"
              >
                <Check size={12} />
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setEditingGoals(false)}
                className="text-xs text-[#8A8A8A]"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Minimalist Hairline KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#EAEAEA] dark:border-[#1E1E1E] divide-y lg:divide-y-0 lg:divide-x divide-[#EAEAEA] dark:divide-[#1E1E1E]">
        <div className="py-7 lg:pr-8">
          <p className="text-[11px] font-mono text-[#8A8A8A]">Total selesai</p>
          <p className="font-display text-4xl font-normal mt-2 tabular-nums text-[#0F0F0F] dark:text-[#F5F5F5]">
            {completedItems.length}
          </p>
          <p className="text-xs text-[#8A8A8A] mt-1 tabular-nums">
            Dari {items.length} arsip
          </p>
        </div>

        <div className="py-7 lg:px-8">
          <p className="text-[11px] font-mono text-[#8A8A8A]">Film bulan ini</p>
          <div className="flex items-baseline gap-2 mt-2 tabular-nums">
            <span className="font-display text-4xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
              {currentMonthFilm}
            </span>
            <span className="text-xs text-[#8A8A8A]">/ {monthlyFilmGoal}</span>
          </div>
          <div className="w-full h-[2px] bg-[#EAEAEA] dark:bg-[#1E1E1E] mt-4">
            <div
              className="h-full bg-[#111111] dark:bg-[#F5F5F5] transition-all duration-300"
              style={{ width: `${filmPct}%` }}
            />
          </div>
        </div>

        <div className="py-7 lg:px-8">
          <p className="text-[11px] font-mono text-[#8A8A8A]">Buku bulan ini</p>
          <div className="flex items-baseline gap-2 mt-2 tabular-nums">
            <span className="font-display text-4xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
              {currentMonthBook}
            </span>
            <span className="text-xs text-[#8A8A8A]">/ {monthlyBookGoal}</span>
          </div>
          <div className="w-full h-[2px] bg-[#EAEAEA] dark:bg-[#1E1E1E] mt-4">
            <div
              className="h-full bg-[#A16207] dark:bg-[#D4A359] transition-all duration-300"
              style={{ width: `${bookPct}%` }}
            />
          </div>
        </div>

        <div className="py-7 lg:pl-8">
          <p className="text-[11px] font-mono text-[#8A8A8A]">Rata-rata rating</p>
          <p className="font-display text-4xl font-normal mt-2 tabular-nums text-[#0F0F0F] dark:text-[#F5F5F5]">
            {avgRating > 0 ? avgRating.toFixed(1) : '—'}
          </p>
          <p className="text-xs text-[#8A8A8A] mt-1 tabular-nums">
            {currentMonthYoutube} YouTube bulan ini
          </p>
        </div>
      </div>

      {/* Main Chart */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
            Konsumsi per bulan
          </h2>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-4 text-xs text-[#737373] dark:text-[#8A8A8A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 bg-[#111111] dark:bg-[#F5F5F5]" />
                Film
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 bg-[#A16207] dark:bg-[#D4A359]" />
                Buku
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 bg-[#A3A3A3] dark:bg-[#666666]" />
                YouTube
              </span>
            </div>

            <div className="inline-flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setRange(6)}
                className={`pb-0.5 transition-colors whitespace-nowrap ${
                  range === 6
                    ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                    : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                }`}
              >
                6 Bulan
              </button>
              <button
                type="button"
                onClick={() => setRange(12)}
                className={`pb-0.5 transition-colors whitespace-nowrap ${
                  range === 12
                    ? 'font-medium text-[#0F0F0F] dark:text-[#F5F5F5] border-b border-[#0F0F0F] dark:border-[#F5F5F5]'
                    : 'text-[#8A8A8A] hover:text-[#0F0F0F] dark:hover:text-[#F5F5F5]'
                }`}
              >
                12 Bulan
              </button>
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyData}
              margin={{ top: 8, right: 0, left: -24, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="2 4" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisColor, fontSize: 12 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisColor, fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }}
                contentStyle={{
                  backgroundColor: isDark ? '#141414' : '#FFFFFF',
                  borderColor: isDark ? '#262626' : '#E5E5E5',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: isDark ? '#F5F5F5' : '#0F0F0F',
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullLabel || ''
                }
              />
              <Bar dataKey="film" name="Film" fill={colorFilm} radius={[2, 2, 0, 0]} maxBarSize={24} />
              <Bar dataKey="book" name="Buku" fill={colorBook} radius={[2, 2, 0, 0]} maxBarSize={24} />
              <Bar dataKey="youtube" name="YouTube" fill={colorYoutube} radius={[2, 2, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-8 border-t border-[#EAEAEA] dark:border-[#1E1E1E]">
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
            Kategori teratas
          </h2>
          {categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[#8A8A8A]">
              Belum ada data kategori.
            </p>
          ) : (
            <div className="space-y-4">
              {categoryBreakdown.map(([cat, count]) => (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#0F0F0F] dark:text-[#F5F5F5]">{cat}</span>
                    <span className="font-mono text-[#8A8A8A] tabular-nums">{count}</span>
                  </div>
                  <div className="w-full h-[2px] bg-[#EAEAEA] dark:bg-[#1E1E1E]">
                    <div
                      className="h-full bg-[#111111] dark:bg-[#F5F5F5]"
                      style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
            Per jenis media
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EAEAEA] dark:border-[#1E1E1E] text-[11px] font-mono text-[#8A8A8A]">
                  <th className="text-left font-normal py-2.5">Media</th>
                  <th className="text-right font-normal py-2.5">Selesai</th>
                  <th className="text-right font-normal py-2.5">Rata-rata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF] dark:divide-[#1A1A1A]">
                {typeAverages.map((row) => (
                  <tr key={row.type}>
                    <td className="py-3.5 text-[#0F0F0F] dark:text-[#F5F5F5]">
                      {row.label}
                    </td>
                    <td className="py-3.5 text-right font-mono tabular-nums text-[#737373] dark:text-[#8A8A8A]">
                      {row.count}
                    </td>
                    <td className="py-3.5 text-right font-mono tabular-nums text-[#0F0F0F] dark:text-[#F5F5F5]">
                      {row.avg > 0 ? row.avg.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
