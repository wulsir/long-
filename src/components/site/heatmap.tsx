import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  activityColors,
  activityLabel,
  activityTypes,
  addActivity,
  dateKey,
  formatDate,
  getYearStats,
  readAll,
  removeActivity,
  todayKey,
  type ActivityType,
  type DayRecord,
} from "@/data/contributions";
import { cn } from "@/lib/cn";

const YEAR = 2026;
const relatedByDate: Record<string, { label: string; href: string }[]> = {
  "2026-09-26": [{ label: "課程實錄 #02", href: "https://www.youtube.com/@Quantumlogic-rd1sv" }],
  "2026-09-27": [{ label: "AI 文章隨想", href: "https://docs.google.com/document/d/1ENKuMIIA1HyTDJHCnG4mq206ToJYElJZ/edit?usp=drive_link&ouid=104819613392939956914&rtpof=true&sd=true" }],
  "2026-10-19": [{ label: "密立根油滴實驗", href: "/物理實驗動畫/Millikan-Oil-Drop.html" }],
};

function getLevel(record: DayRecord | undefined, max: number): number {
  if (!record || record.activities.length === 0) return 0;
  const ratio = record.activities.length / Math.max(max, 1);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

const levelColors = ["bg-wash", "bg-sage/30", "bg-sage/60", "bg-sage/90", "bg-ink"];

export function Heatmap() {
  const [data, setData] = useState<Record<string, DayRecord>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setData(readAll());
  }, []);

  const maxPerDay = useMemo(() => {
    let max = 1;
    for (const key of Object.keys(data)) {
      const len = data[key]?.activities.length ?? 0;
      if (len > max) max = len;
    }
    return max;
  }, [data]);

  const stats = useMemo(() => getYearStats(), [data]);
  const today = todayKey();

  function toggleActivity(type: ActivityType) {
    if (!selected) return;
    const existing = data[selected];
    if (existing?.activities.includes(type)) removeActivity(selected, type);
    else addActivity(selected, type);
    setData(readAll());
  }

  function isSelected(type: ActivityType): boolean {
    if (!selected) return false;
    return data[selected]?.activities.includes(type) ?? false;
  }

  const selectedRecord = selected ? data[selected] : null;
  const selectedLevel = getLevel(selectedRecord ?? undefined, maxPerDay);

  const weeks = useMemo(() => {
    const result: { key: string; record: DayRecord | undefined; dayOfWeek: number }[][] = [];
    const firstDay = new Date(YEAR, 0, 1);
    const startOffset = firstDay.getDay();
    let week: { key: string; record: DayRecord | undefined; dayOfWeek: number }[] = [];

    for (let i = 0; i < startOffset; i += 1) week.push({ key: `empty-${i}`, record: undefined, dayOfWeek: i });
    for (let day = 0; day < 365; day += 1) {
      const key = dateKey(day);
      week.push({ key, record: data[key], dayOfWeek: new Date(YEAR, 0, 1 + day).getDay() });
      if (week.length === 7) {
        result.push(week);
        week = [];
      }
    }
    if (week.length > 0) {
      while (week.length < 7) week.push({ key: `tail-${week.length}`, record: undefined, dayOfWeek: week.length });
      result.push(week);
    }
    return result;
  }, [data]);

  const related = selected ? relatedByDate[selected] ?? [] : [];

  return (
    <section className="glass-surface scroll-reveal rounded-3xl p-5 sm:p-6" aria-label="每日貢獻熱圖" data-reveal>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">每日貢獻</p>
          <p className="mt-1 text-sm text-muted">點選格子查看那天的工作與相關內容。</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="上一年" disabled className="flex size-8 items-center justify-center rounded-full text-subtle opacity-45" title="目前顯示 2026 年">
            <ChevronLeft className="size-4" strokeWidth={1.75} />
          </button>
          <p className="min-w-14 text-center text-sm font-medium text-ink tabular-nums">{YEAR}</p>
          <button type="button" aria-label="下一年" disabled className="flex size-8 items-center justify-center rounded-full text-subtle opacity-45" title="目前顯示 2026 年">
            <ChevronRight className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-wash px-3 py-2.5"><p className="text-xs text-subtle">總活動</p><p className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{stats.total}</p></div>
        <div className="rounded-2xl bg-wash px-3 py-2.5"><p className="text-xs text-subtle">活躍天數</p><p className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{stats.activeDays}</p></div>
        <div className="rounded-2xl bg-wash px-3 py-2.5"><p className="text-xs text-subtle">連續天數</p><p className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{stats.streak}</p></div>
      </div>

      <div className="mt-5 overflow-x-auto pb-1" aria-label={`${YEAR} 年活動日曆`}>
        <div className="flex gap-1" style={{ minWidth: "max-content" }}>
          {weeks.map((week, wi) => (
            <div key={`w-${wi}`} className="flex flex-col gap-1">
              {week.map((cell) => {
                const level = getLevel(cell.record, maxPerDay);
                const isToday = cell.key === today;
                const isPicked = cell.key === selected;
                const empty = cell.key.startsWith("empty-") || cell.key.startsWith("tail-");
                const activitySummary = cell.record?.activities.join("、") ?? "尚無公開紀錄";
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={empty}
                    onClick={() => {
                      setSelected(cell.key === selected ? null : cell.key);
                      setPickerOpen(cell.key !== selected);
                    }}
                    aria-label={empty ? "" : `${formatDate(cell.key)}：${activitySummary}${isToday ? "，今天" : ""}`}
                    title={empty ? undefined : `${formatDate(cell.key)} · ${activitySummary}${isToday ? " · 今天" : ""}`}
                    className={cn(
                      "size-3 rounded-sm transition-transform duration-100 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:size-3.5",
                      levelColors[level],
                      isToday && "ring-2 ring-sage ring-offset-1 ring-offset-card",
                      isPicked && "ring-2 ring-maple-amber ring-offset-1 ring-offset-card",
                      empty ? "invisible" : "hover:scale-110",
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-1 text-[10px] text-subtle" style={{ minWidth: "max-content" }}>
          {weeks.map((week, wi) => (
            <div key={`lbl-${wi}`} className="flex flex-col gap-1">
              {week.map((cell, di) => (
                <span key={`lbl-${wi}-${di}`} className="flex size-3 items-center justify-center sm:size-3.5">
                  {wi === 0 && cell.dayOfWeek === 1 ? "一" : null}
                  {wi === 0 && cell.dayOfWeek === 3 ? "三" : null}
                  {wi === 0 && cell.dayOfWeek === 5 ? "五" : null}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-subtle">
        <span>少</span>{levelColors.map((color) => <span key={color} className={cn("size-3 rounded-sm", color)} />)}<span>多</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {activityTypes.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs" style={{ backgroundColor: `${activityColors[type]}1a`, color: activityColors[type] }}>
            <span className="size-2 rounded-full" style={{ backgroundColor: activityColors[type] }} />{type} {stats.byType[type]}
          </span>
        ))}
      </div>

      {selected && pickerOpen ? (
        <div className="heatmap-day-detail mt-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">{formatDate(selected)}{selected === today ? <span className="ml-2 rounded-full bg-sage/12 px-2 py-0.5 text-[10px] text-sage">今天</span> : null}</p>
            <span className="rounded-full bg-wash px-2.5 py-1 text-xs text-muted tabular-nums">活動強度 {selectedLevel}/4</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {activityTypes.map((type) => {
              const active = isSelected(type);
              return (
                <button key={type} type="button" onClick={() => toggleActivity(type)} aria-pressed={active} className={cn("min-h-9 rounded-full px-3 text-xs font-medium transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus", active ? "text-white shadow-card" : "bg-card text-ink hover:bg-card-hover")} style={active ? { backgroundColor: activityColors[type] } : undefined}>
                  {activityLabel(type)}
                </button>
              );
            })}
          </div>
          {selectedRecord && selectedRecord.activities.length > 0 ? (
            <p className="mt-3 text-sm text-muted">當天紀錄：{selectedRecord.activities.join("、")}</p>
          ) : (
            <p className="mt-3 text-sm text-muted">這天尚無公開紀錄；可以在上方補記活動。</p>
          )}
          {related.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="相關內容">
              {related.map((item) => {
                const external = item.href.startsWith("http");
                return <a key={item.href} href={item.href} target={external ? "_blank" : undefined} rel={external ? "noreferrer noopener" : undefined} className="heatmap-related-link">{item.label}<ArrowUpRight className="size-3" /></a>;
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
