import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, Gamepad2, Play, Sparkles } from "lucide-react";
import { experimentNote, gameOptions, physicsPieces, profile, rhythm, slips, taipeiDayNumber, taipeiWeekIndex } from "@/data/site";
import { articles } from "@/data/articles";
import { cn } from "@/lib/cn";
import { WaveLab } from "@/components/site/wave-lab";

type PortalKind = "game" | "animation" | "resource" | "developing";
type PortalFilter = "all" | "game" | "animation" | "developing";

type PortalEntry = {
  id: string;
  kind: PortalKind;
  title: string;
  note: string;
  hint: string;
  href?: string;
  worksheet?: boolean;
};

const animationPieces = physicsPieces.filter(
  (piece) => piece.label !== "教學影片" && piece.label !== "摩擦力觀察室" && piece.label !== "全部動畫（目錄）",
);
const frictionPiece = physicsPieces.find((piece) => piece.label === "摩擦力觀察室");
const coursePiece = physicsPieces.find((piece) => piece.label === "教學影片");
const animationDirectory = physicsPieces.find((piece) => piece.label === "全部動畫（目錄）");
const classroomRecord = articles.find((article) => article.id === "physics-teacher-daily-02");

const physicsHints: Record<string, string> = {
  "原理之戰：物理法則 3D": "把力學原理帶進任務情境，邊玩邊檢驗假設。",
  摩擦力觀察室: "改變法向力，觀察最大靜摩擦力如何改變。",
  密立根油滴: "調整電場，觀察油滴在重力與電力間的平衡。",
  拉塞福散射: "改變瞄準方向，觀察 α 粒子如何揭示原子核。",
  湯姆射線管: "追蹤陰極射線在電場中的偏轉方向。",
  單擺與能量: "看擺錘在最高點與最低點交換位能和動能。",
  牛頓三大定律: "從慣性、合力到作用力與反作用力看運動變化。",
  "歐姆定律 V = IR": "比較電壓與電流，從 V–I 圖讀出電阻。",
};

function getSketchKind(title: string) {
  if (title.includes("油滴")) return "oil";
  if (title.includes("拉塞福")) return "rutherford";
  if (title.includes("湯姆")) return "beam";
  if (title.includes("單擺")) return "pendulum";
  if (title.includes("牛頓")) return "force";
  if (title.includes("歐姆")) return "circuit";
  if (title.includes("摩擦")) return "friction";
  return "orbit";
}

function PortalSketch({ title, kind }: { title: string; kind: PortalKind }) {
  const sketch = getSketchKind(title);
  return (
    <div className={cn("portal-art", `portal-art-${kind}`)} aria-hidden="true">
      <svg viewBox="0 0 220 96" className="portal-sketch" fill="none">
        {sketch === "oil" ? (
          <>
            {[46, 87, 128, 169].map((x) => <path key={x} d={`M${x} 15v66`} className="sketch-field" />)}
            <circle cx="110" cy="49" r="7" className="sketch-particle" />
            <path d="M110 18v18m0 27v16" className="sketch-force" />
            <path d="m106 31 4-5 4 5m-8 34 4 5 4-5" className="sketch-force" />
          </>
        ) : sketch === "rutherford" ? (
          <>
            <path d="M28 48c26-31 67-37 91-14 22 21 49 26 74 4" className="sketch-orbit" />
            <path d="M24 66c41 19 72 6 86-14 20-29 45-33 78-18" className="sketch-orbit-alt" />
            <circle cx="110" cy="48" r="9" className="sketch-nucleus" />
            <circle cx="54" cy="32" r="4" className="sketch-particle" />
          </>
        ) : sketch === "beam" ? (
          <>
            <path d="M32 21h156M32 75h156" className="sketch-plate" />
            <path d="M38 49h52c24 0 32-20 55-20h34" className="sketch-force" />
            <circle cx="42" cy="49" r="4" className="sketch-particle" />
            <circle cx="178" cy="29" r="5" className="sketch-nucleus" />
          </>
        ) : sketch === "pendulum" ? (
          <>
            <path d="M56 19a60 60 0 0 0 108 0" className="sketch-orbit" />
            <circle cx="110" cy="18" r="4" className="sketch-nucleus" />
            <path d="M110 18 72 67" className="sketch-force" />
            <circle cx="72" cy="67" r="9" className="sketch-particle" />
            <path d="M110 18v56" className="sketch-guide" />
          </>
        ) : sketch === "force" ? (
          <>
            <path d="M28 72h164" className="sketch-guide" />
            <rect x="88" y="42" width="48" height="30" rx="5" className="sketch-block" />
            <path d="M45 57h35m56 0h38" className="sketch-force" />
            <path d="m72 52 8 5-8 5m94-10 8 5-8 5" className="sketch-force" />
          </>
        ) : sketch === "circuit" ? (
          <>
            <path d="M42 48h25m86 0h25v27H42V48m0 0V21h43" className="sketch-circuit" />
            <rect x="86" y="34" width="28" height="28" rx="3" className="sketch-block" />
            <path d="M98 48h5m-2-11v22" className="sketch-force" />
            <circle cx="165" cy="48" r="5" className="sketch-particle" />
          </>
        ) : sketch === "friction" ? (
          <>
            <path d="M32 72h156" className="sketch-guide" />
            <rect x="82" y="42" width="52" height="30" rx="5" className="sketch-block" />
            <path d="M44 55h32m64 0h35" className="sketch-force" />
            <path d="m68 50 8 5-8 5m99-10 8 5-8 5" className="sketch-force" />
          </>
        ) : (
          <>
            <circle cx="110" cy="48" r="31" className="sketch-orbit" />
            <circle cx="110" cy="48" r="18" className="sketch-orbit-alt" />
            <circle cx="110" cy="48" r="6" className="sketch-nucleus" />
            <circle cx="139" cy="48" r="4" className="sketch-particle" />
          </>
        )}
      </svg>
      <span className="portal-art-caption">{kind === "game" ? "PHYSICS / PLAY" : kind === "developing" ? "IN PROGRESS" : kind === "resource" ? "INTERACTIVE" : "LAB / SIMULATION"}</span>
    </div>
  );
}

function PortalTile({ entry, onProgress }: { entry: PortalEntry; onProgress?: () => void }) {
  const body = (
    <>
      <PortalSketch title={entry.title} kind={entry.kind} />
      <div className="portal-copy">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-ink">{entry.title}</h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{entry.note}</p>
          </div>
          <span className={cn("portal-status", entry.kind === "developing" ? "portal-status-warm" : "portal-status-live")}>
            {entry.kind === "developing" ? "開發中" : entry.kind === "game" ? "互動遊戲" : entry.kind === "resource" ? "互動實驗" : "已上線"}
          </span>
        </div>
        {entry.worksheet ? <span className="portal-chip"><BookOpen className="size-3" />學習單</span> : null}
        <p className="portal-hint">{entry.hint}</p>
        {entry.kind === "developing" ? (
          <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onProgress?.(); }} className="portal-cta">
            查看進度 <ArrowUpRight className="size-3.5" />
          </button>
        ) : (
          <span className="portal-cta">{entry.kind === "game" ? "開始遊玩" : entry.kind === "resource" ? "進入互動實驗" : "進入實驗"}<ArrowUpRight className="size-3.5" /></span>
        )}
      </div>
    </>
  );

  if (entry.href) {
    return <a href={entry.href} className="portal-tile glass-surface">{body}</a>;
  }
  return <article className="portal-tile glass-surface">{body}</article>;
}

export function Featured() {
  const [filter, setFilter] = useState<PortalFilter>("all");
  const [progressOpen, setProgressOpen] = useState(false);

  const entries: PortalEntry[] = [
    ...gameOptions.map((game, index) => ({
      id: `game-${index}`,
      kind: "game" as const,
      title: game.title,
      note: game.note,
      hint: physicsHints[game.title] ?? game.note,
      href: game.href,
    })),
    ...animationPieces.map((piece) => ({
      id: piece.label,
      kind: "animation" as const,
      title: piece.label,
      note: piece.note,
      hint: physicsHints[piece.label] ?? piece.note,
      href: piece.href,
    })),
    {
      id: "developing-next",
      kind: "developing" as const,
      title: "實驗動畫進度",
      note: "六支已上線，實驗動畫仍持續製作中。",
      hint: "查看已上線清單與目前製作方向。",
    },
  ];
  const frictionEntry: PortalEntry | null = frictionPiece ? {
    id: "friction-resource",
    kind: "resource",
    title: frictionPiece.label,
    note: frictionPiece.note,
    hint: physicsHints[frictionPiece.label] ?? frictionPiece.note,
    href: frictionPiece.href,
    worksheet: true,
  } : null;
  const visibleEntries = entries.filter((entry) => {
    if (filter === "all") return true;
    if (filter === "game") return entry.kind === "game";
    if (filter === "animation") return entry.kind === "animation";
    return entry.kind === "developing";
  });
  const courseHref = coursePiece?.href ?? "#";
  const courseExternal = courseHref.startsWith("http");
  const recordExternal = classroomRecord?.href.startsWith("http") ?? false;

  const filters: { id: PortalFilter; label: string; count: number }[] = [
    { id: "all", label: "全部", count: entries.length + (frictionEntry ? 1 : 0) },
    { id: "game", label: "互動遊戲", count: gameOptions.length },
    { id: "animation", label: "實驗動畫", count: animationPieces.length },
    { id: "developing", label: "開發中", count: 1 },
  ];

  return (
    <section className="glass-surface scroll-reveal rounded-3xl p-5 sm:p-6" data-reveal aria-label="物理與 AI 實驗室入口">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">正在合作・延伸入口</p>
          <h2 className="mt-2 font-display text-2xl text-ink">物理與 AI</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">從互動遊戲到實驗動畫，把物理現象做成可以親手探索的入口。</p>
        </div>
        <div className="portal-totals" aria-label={`${gameOptions.length} 款遊戲、${animationPieces.length} 支實驗動畫`}>
          <span><b className="tabular-nums">{String(gameOptions.length).padStart(2, "0")}</b> 款遊戲</span>
          <span><b className="tabular-nums">{String(animationPieces.length).padStart(2, "0")}</b> 支動畫</span>
        </div>
      </div>

      <div className="portal-filters" role="group" aria-label="篩選實驗室入口">
        {filters.map((item) => (
          <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={cn("portal-filter", filter === item.id && "is-active")}>
            {item.label}<span className="tabular-nums">{item.count}</span>
          </button>
        ))}
      </div>

      <div className="portal-grid" aria-live="polite">
        {visibleEntries.map((entry) => <PortalTile key={entry.id} entry={entry} onProgress={() => setProgressOpen((value) => !value)} />)}
        {filter === "all" && frictionEntry ? <PortalTile key={frictionEntry.id} entry={frictionEntry} /> : null}
      </div>

      {progressOpen ? (
        <div className="portal-progress" aria-live="polite">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-maple-amber" />
          <p className="text-sm leading-relaxed text-muted">{experimentNote} {profile.now}</p>
        </div>
      ) : null}

      <div className="portal-links">
        {coursePiece ? (
          <a href={courseHref} target={courseExternal ? "_blank" : undefined} rel={courseExternal ? "noreferrer noopener" : undefined} className="portal-link-row">
            <span className="flex size-9 items-center justify-center rounded-xl bg-wash text-ink"><Play className="size-4" /></span>
            <span className="min-w-0 flex-1"><b>看課堂</b><small>{coursePiece.note}</small></span>
            <ArrowUpRight className="size-4 shrink-0 text-subtle" />
          </a>
        ) : null}
        {classroomRecord ? (
          <a href={classroomRecord.href} target={recordExternal ? "_blank" : undefined} rel={recordExternal ? "noreferrer noopener" : undefined} className="portal-link-row">
            <span className="flex size-9 items-center justify-center rounded-xl bg-wash text-ink"><BookOpen className="size-4" /></span>
            <span className="min-w-0 flex-1"><b>課堂實錄 #02</b><small>備課、演示與學生提問紀錄</small></span>
            <ArrowUpRight className="size-4 shrink-0 text-subtle" />
          </a>
        ) : null}
        {animationDirectory ? (
          <a href={animationDirectory.href} className="portal-directory-link">全部動畫總覽 <ArrowUpRight className="size-3.5" /></a>
        ) : null}
      </div>
    </section>
  );
}

export function SlipCard() {
  const [offset, setOffset] = useState(0);
  const [showClass, setShowClass] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = Number.parseInt(localStorage.getItem("physics-slip-offset") ?? "0", 10);
      if (Number.isFinite(stored)) setOffset(stored);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const index = (taipeiDayNumber() + (ready ? offset : 0) + slips.length * 8) % slips.length;
  const slip = slips[index] ?? slips[0];
  if (!slip) return null;

  function nextSlip() {
    const next = offset + 1;
    setOffset(next);
    setShowClass(false);
    try {
      localStorage.setItem("physics-slip-offset", String(next));
    } catch {
      /* ignore */
    }
  }

  const isWave = slip.formula === "v = fλ";

  return (
    <section className="glass-surface scroll-reveal rounded-3xl p-5 sm:p-6" aria-label="今日物理箋" data-fx-spot="slip" data-reveal>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-subtle">今日物理箋 <span className="mx-1 text-line">/</span><span>{slip.field}</span></p>
        <span className="rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage">每日一式</span>
      </div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl tracking-tight text-ink tabular-nums">{slip.formula}</h2>
          <p className="mt-1 text-sm font-medium text-ink">{slip.title}</p>
        </div>
        {!isWave ? <p className="max-w-xs text-right text-xs leading-relaxed text-subtle">一個公式，一個可以在課堂上看見的現象。</p> : null}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{showClass ? slip.classroom : slip.line}</p>
      {isWave ? <WaveLab /> : null}
      <div className="mt-4 flex gap-2">
        {!isWave ? (
          <button type="button" onClick={() => setShowClass((value) => !value)} className="min-h-11 flex-1 rounded-2xl bg-ink px-3 text-sm font-medium text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
            {showClass ? "看式子" : "看課堂"}
          </button>
        ) : (
          <button type="button" onClick={() => setShowClass((value) => !value)} className="min-h-11 flex-1 rounded-2xl bg-wash px-3 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
            {showClass ? "回到波形說明" : "看課堂例子"}
          </button>
        )}
        <button type="button" onClick={nextSlip} className="min-h-11 flex-1 rounded-2xl bg-wash px-3 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          下一則
        </button>
      </div>
    </section>
  );
}

export function Rhythm() {
  const [picked, setPicked] = useState<number | null>(null);
  const [todayIndex, setTodayIndex] = useState(() => taipeiWeekIndex());

  useEffect(() => {
    const update = () => setTodayIndex(taipeiWeekIndex());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeIndex = picked ?? todayIndex;
  const active = rhythm[activeIndex];

  return (
    <section className="glass-surface scroll-reveal rounded-3xl p-5 sm:p-6" aria-label="工作室節奏" data-reveal>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">工作室節奏</p>
          <h2 className="mt-1 font-display text-lg text-ink">一週七拍，留一點空白</h2>
        </div>
        <span className="today-pill">桃園時間・{rhythm[todayIndex]?.day ?? "?"}｜今天</span>
      </div>
      <div className="rhythm-grid mt-4">
        {rhythm.map((item, index) => {
          const selected = activeIndex === index;
          const today = todayIndex === index;
          return (
            <button key={item.day} type="button" aria-pressed={selected} aria-label={`${item.day}・${item.title}${today ? "，今天" : ""}`} onClick={() => setPicked(index)} className={cn("rhythm-item", selected && "is-selected", today && "is-today")}>
              <span className="rhythm-day">{item.day}{today ? <i aria-hidden="true" /> : null}</span>
              <span className="rhythm-title">{item.title}</span>
            </button>
          );
        })}
      </div>
      <div className="rhythm-summary" aria-live="polite">
        <span className="rhythm-summary-label">{active?.day}・{active?.title}</span>
        <p>{active?.line ?? "點一天，看這間工作室怎麼排。"}</p>
      </div>
    </section>
  );
}
