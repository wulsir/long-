import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ArrowUpRight, Box, ChevronLeft, ChevronRight, Grid3x3 } from 'lucide-react';
import {
  ACTIVITY_COLORS,
  ACTIVITY_TYPES,
  CONTRIBUTION_LINKS,
  HEATMAP_YEAR,
  SEED_CONTRIBUTIONS,
  type ActivityCategory,
} from '../data/siteData';
import { cn } from '../utils/cn';

const STORAGE_KEY = 'physics-contributions';

interface DayRecord {
  date: string;
  activities: ActivityCategory[];
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dateKeyForOffset(offset: number): string {
  const d = new Date(HEATMAP_YEAR, 0, 1 + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateZh(key: string): string {
  const [y, m, d] = key.split('-');
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
}

function readCustom(): Record<string, DayRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const days: Record<string, DayRecord> = {};
    for (const [date, entry] of Object.entries(parsed)) {
      if (
        !date.startsWith(`${HEATMAP_YEAR}-`) ||
        !entry ||
        typeof entry !== 'object' ||
        !('activities' in entry)
      )
        continue;
      const activities = entry.activities;
      if (Array.isArray(activities))
        days[date] = { date, activities: ACTIVITY_TYPES.filter((type) => activities.includes(type)) };
    }
    return days;
  } catch {
    return {};
  }
}

function writeCustom(data: Record<string, DayRecord>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

function loadMerged(): Record<string, DayRecord> {
  const merged: Record<string, DayRecord> = {};
  for (const [date, acts] of Object.entries(SEED_CONTRIBUTIONS)) {
    merged[date] = { date, activities: [...acts] };
  }
  const custom = readCustom();
  for (const date of Object.keys(custom)) {
    const rec = custom[date];
    if (!rec) continue;
    const list = [...(merged[date]?.activities ?? [])];
    for (const a of rec.activities) {
      if (!list.includes(a)) list.push(a);
    }
    if (list.length > 0) merged[date] = { date, activities: list };
  }
  return merged;
}

function getLevel(rec: DayRecord | undefined, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (!rec || rec.activities.length === 0) return 0;
  const ratio = rec.activities.length / Math.max(maxCount, 1);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

const LEVEL_CLASSES = ['bg-wash', 'bg-sage/40', 'bg-sage/65', 'bg-sage/90', 'bg-ink'];
const LEVEL_HEIGHTS = [0, 12, 22, 32, 42];

export function Heatmap3D() {
  const [records, setRecords] = useState<Record<string, DayRecord>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [is3D, setIs3D] = useState(true);
  const [tilt, setTilt] = useState({ rx: 38, rz: -4 });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRecords(loadMerged());
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
    }
  }, []);

  const todayKey = getTodayKey();

  const maxCount = useMemo(() => {
    let m = 1;
    for (const k of Object.keys(records)) {
      const len = records[k]?.activities.length ?? 0;
      if (len > m) m = len;
    }
    return m;
  }, [records]);

  const stats = useMemo(() => {
    let total = 0;
    let activeDays = 0;
    const byType: Record<ActivityCategory, number> = { 剪片: 0, 寫字: 0, 上課: 0, 動畫: 0, 其他: 0 };
    for (const k of Object.keys(records)) {
      const rec = records[k];
      if (rec.activities.length > 0) {
        activeDays += 1;
        total += rec.activities.length;
        for (const a of rec.activities) byType[a] += 1;
      }
    }
    let streak = 0;
    for (let i = 364; i >= 0; i--) {
      const k = dateKeyForOffset(i);
      if (records[k] && records[k].activities.length > 0) streak += 1;
      else break;
    }
    return { total, activeDays, streak, byType };
  }, [records]);

  const weeks = useMemo(() => {
    const cols: { key: string; record?: DayRecord; dayOfWeek: number; empty?: boolean }[][] = [];
    const firstDow = new Date(HEATMAP_YEAR, 0, 1).getDay();
    let col: { key: string; record?: DayRecord; dayOfWeek: number; empty?: boolean }[] = [];
    for (let i = 0; i < firstDow; i++) {
      col.push({ key: `empty-${i}`, dayOfWeek: i, empty: true });
    }
    for (let i = 0; i < 365; i++) {
      const key = dateKeyForOffset(i);
      col.push({ key, record: records[key], dayOfWeek: new Date(HEATMAP_YEAR, 0, 1 + i).getDay() });
      if (col.length === 7) {
        cols.push(col);
        col = [];
      }
    }
    if (col.length > 0) {
      while (col.length < 7) {
        col.push({ key: `tail-${col.length}`, dayOfWeek: col.length, empty: true });
      }
      cols.push(col);
    }
    return cols;
  }, [records]);

  const toggleActivity = (act: ActivityCategory) => {
    if (!selected) return;
    const custom = readCustom();
    const cur = custom[selected];
    const has = records[selected]?.activities.includes(act);
    if (has) {
      if (cur) {
        cur.activities = cur.activities.filter((x) => x !== act);
        if (cur.activities.length === 0) delete custom[selected];
        writeCustom(custom);
      }
    } else {
      if (cur) {
        if (!cur.activities.includes(act)) cur.activities.push(act);
      } else {
        custom[selected] = { date: selected, activities: [act] };
      }
      writeCustom(custom);
    }
    setRecords(loadMerged());
  };

  const handleBoardMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!is3D || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: 38 - py * 12, rz: -4 + px * 8 });
  };

  const selectedRec = selected ? records[selected] : undefined;
  const selectedLevel = getLevel(selectedRec, maxCount);
  const related = selected ? (CONTRIBUTION_LINKS[selected] ?? []) : [];

  return (
    <section
      id="section-heatmap"
      aria-label="每日貢獻熱圖"
      data-reveal
      className="slab-3d reveal-3d rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">每日貢獻</p>
          <p className="mt-1 text-sm text-muted">點選格子查看那天的工作與相關內容。</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIs3D((v) => !v)}
            aria-pressed={is3D}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-glass-edge bg-card/80 px-3 text-xs font-medium text-ink shadow-card transition hover:bg-card-hover"
          >
            {is3D ? (
              <Box className="size-3.5 text-maple-amber" />
            ) : (
              <Grid3x3 className="size-3.5 text-sage" />
            )}
            {is3D ? '3D' : '平面'}
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="上一年"
              disabled
              title="目前顯示 2026 年"
              className="flex size-8 items-center justify-center rounded-full text-subtle opacity-45"
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} />
            </button>
            <p className="min-w-12 text-center text-sm font-medium text-ink tabular-nums">{HEATMAP_YEAR}</p>
            <button
              type="button"
              aria-label="下一年"
              disabled
              title="目前顯示 2026 年"
              className="flex size-8 items-center justify-center rounded-full text-subtle opacity-45"
            >
              <ChevronRight className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {[
          { label: '總活動', value: stats.total },
          { label: '活躍天數', value: stats.activeDays },
          { label: '連續天數', value: stats.streak },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-glass-edge bg-card/65 px-3.5 py-3 shadow-card"
          >
            <p className="text-xs text-subtle">{s.label}</p>
            <p className="mt-1 font-display text-2xl text-ink tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {/* 3D Extruded Calendar */}
      <div
        ref={scrollRef}
        aria-label="2026 年活動日曆"
        onPointerMove={handleBoardMove}
        onPointerLeave={() => setTilt({ rx: 38, rz: -4 })}
        className={cn(
          'heatmap-stage mt-5 overflow-x-auto rounded-2xl border border-glass-edge bg-card/45 px-4',
          is3D ? 'py-12 sm:py-14' : 'py-4',
        )}
      >
        <div
          className="heatmap-board-3d mx-auto flex gap-1"
          style={{
            minWidth: 'max-content',
            width: 'max-content',
            transform: is3D
              ? `rotateX(${tilt.rx.toFixed(1)}deg) rotateZ(${tilt.rz.toFixed(1)}deg)`
              : 'rotateX(0deg) rotateZ(0deg)',
          }}
        >
          {/* Weekday labels */}
          <div className="mr-1 flex flex-col gap-1 text-[10px] text-subtle">
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <span key={d} className="flex size-3 items-center justify-center sm:size-3.5">
                {d === 1 ? '一' : d === 3 ? '三' : d === 5 ? '五' : ''}
              </span>
            ))}
          </div>

          {weeks.map((week, wi) => (
            <div key={`w-${wi}`} className="flex flex-col gap-1" style={{ transformStyle: 'preserve-3d' }}>
              {week.map((cell) => {
                if (cell.empty) {
                  return <span key={cell.key} className="invisible size-3 sm:size-3.5" />;
                }
                const lvl = getLevel(cell.record, maxCount);
                const h = is3D ? LEVEL_HEIGHTS[lvl] : 0;
                const isSel = selected === cell.key;
                const isToday = cell.key === todayKey;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    aria-label={`${formatDateZh(cell.key)}，${cell.record?.activities.length ?? 0} 項活動`}
                    onClick={() => setSelected((prev) => (prev === cell.key ? null : cell.key))}
                    style={
                      {
                        '--h': `${h}px`,
                        transform: h ? `translateZ(${h}px)` : 'none',
                        transformStyle: h ? 'preserve-3d' : 'flat',
                      } as React.CSSProperties
                    }
                    className={cn(
                      'heatmap-cell-3d size-3 rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maple-amber sm:size-3.5',
                      LEVEL_CLASSES[lvl],
                      isSel && 'ring-2 ring-maple-amber ring-offset-1 ring-offset-card',
                      isToday && !isSel && 'ring-1 ring-sage',
                    )}
                  >
                    {is3D && h > 0 && (
                      <>
                        <span className={cn('hm-front', LEVEL_CLASSES[lvl])} aria-hidden="true" />
                        <span className={cn('hm-side', LEVEL_CLASSES[lvl])} aria-hidden="true" />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-subtle">
        <span>少</span>
        {LEVEL_CLASSES.map((cls) => (
          <span key={cls} className={cn('size-3 rounded-sm', cls)} />
        ))}
        <span>多</span>
      </div>

      {/* Category counts */}
      <div className="mt-4 flex flex-wrap gap-2">
        {ACTIVITY_TYPES.map((type) => (
          <span
            key={type}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums"
            style={{ backgroundColor: `${ACTIVITY_COLORS[type]}1a`, color: ACTIVITY_COLORS[type] }}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: ACTIVITY_COLORS[type] }} />
            {type} {stats.byType[type]}
          </span>
        ))}
      </div>

      {/* Selected day detail */}
      {selected && (
        <div
          aria-live="polite"
          className="mt-4 rounded-2xl border border-glass-edge bg-card/80 p-4 shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              {formatDateZh(selected)}
              {selected === todayKey && (
                <span className="ml-2 rounded-full bg-sage-tint px-2 py-0.5 text-[10px] text-sage">今天</span>
              )}
            </p>
            <span className="rounded-full bg-wash px-2.5 py-1 text-xs text-muted tabular-nums">
              活動強度 {selectedLevel}/4
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {ACTIVITY_TYPES.map((type) => {
              const active = selectedRec?.activities.includes(type) ?? false;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  disabled={SEED_CONTRIBUTIONS[selected]?.includes(type)}
                  title={SEED_CONTRIBUTIONS[selected]?.includes(type) ? '原始紀錄' : undefined}
                  onClick={() => toggleActivity(type)}
                  style={active ? { backgroundColor: ACTIVITY_COLORS[type] } : undefined}
                  className={cn(
                    'min-h-9 rounded-full px-3 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                    active ? 'text-white shadow-card' : 'bg-wash text-ink hover:bg-card-hover',
                  )}
                >
                  {type}
                </button>
              );
            })}
          </div>

          {selectedRec && selectedRec.activities.length > 0 ? (
            <p className="mt-3 text-sm text-muted">當天紀錄：{selectedRec.activities.join('、')}</p>
          ) : (
            <p className="mt-3 text-sm text-muted">這天尚無公開紀錄；可以在上方補記活動。</p>
          )}

          {related.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="相關內容">
              {related.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-full bg-sage-tint px-3 py-1.5 text-xs font-medium text-sage transition hover:bg-sage hover:text-paper"
                >
                  {item.label}
                  <ArrowUpRight className="size-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
