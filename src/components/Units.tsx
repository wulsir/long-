import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Brain,
  ChevronDown,
  ChevronRight,
  Mail,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  ANIMATION_PROGRESS_TEXT,
  ARTICLES,
  FEATURED_LINKS,
  GAMES,
  LAB_LINKS,
  PHYSICS_SLIPS,
  PORTAL_HINTS,
  PROFILE,
  RECENT_ACTIVITY,
  WEEKLY_RHYTHM,
  getActivityAge,
  getActivityBadge,
  getActivityDate,
  getActivitySummary,
  getTaipeiDayOfYear,
  type FeaturedLink,
} from '../data/siteData';
import { TiltCard3D } from './TiltCard3D';
import { PortalDioramaArt } from './PortalDioramaArt';
import { SlipDiorama3D } from './SlipDiorama3D';
import { cn } from '../utils/cn';

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkIcon({ id }: { id: FeaturedLink['icon'] }) {
  const cls = 'size-4';
  if (id === 'github') return <GithubIcon className={cls} />;
  if (id === 'brain') return <Brain className={cls} strokeWidth={1.75} />;
  if (id === 'book') return <BookOpen className={cls} strokeWidth={1.75} />;
  if (id === 'mail') return <Mail className={cls} strokeWidth={1.75} />;
  return <Sparkles className={cls} strokeWidth={1.75} />;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'ig'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={`${i}-${part}`} className="article-highlight">
            {part}
          </mark>
        ) : (
          <span key={`${i}-${part}`}>{part}</span>
        ),
      )}
    </>
  );
}

/* =========================================================
   Section 1: 物理與 AI
   ========================================================= */
type PortalFilter = 'all' | 'game' | 'animation' | 'developing';
type PortalKind = 'game' | 'animation' | 'developing' | 'resource';

interface PortalEntry {
  id: string;
  kind: PortalKind;
  title: string;
  note: string;
  hint: string;
  href?: string;
  worksheet?: boolean;
}

const ANIMATION_LINKS = LAB_LINKS.filter(
  (l) => l.label !== '教學影片' && l.label !== '摩擦力觀察室' && l.label !== '全部動畫（目錄）',
);
const FRICTION_LINK = LAB_LINKS.find((l) => l.label === '摩擦力觀察室');
const CLASS_VIDEO_LINK = LAB_LINKS.find((l) => l.label === '教學影片');
const DIRECTORY_LINK = LAB_LINKS.find((l) => l.label === '全部動畫（目錄）');
const CLASS_LOG_ARTICLE = ARTICLES.find((a) => a.id === 'physics-teacher-daily-02');

export function PhysicsPortalSection() {
  const [filter, setFilter] = useState<PortalFilter>('all');
  const [showProgress, setShowProgress] = useState(false);

  const coreEntries: PortalEntry[] = [
    ...GAMES.map((g, i) => ({
      id: `game-${i}`,
      kind: 'game' as const,
      title: g.title,
      note: g.note,
      hint: PORTAL_HINTS[g.title] ?? g.note,
      href: g.href,
    })),
    ...ANIMATION_LINKS.map((a) => ({
      id: a.label,
      kind: 'animation' as const,
      title: a.label,
      note: a.note,
      hint: PORTAL_HINTS[a.label] ?? a.note,
      href: a.href,
    })),
    {
      id: 'developing-next',
      kind: 'developing',
      title: '實驗動畫進度',
      note: '六支已上線，實驗動畫仍持續製作中。',
      hint: '查看已上線清單與目前製作方向。',
    },
  ];

  const frictionEntry: PortalEntry | null = FRICTION_LINK
    ? {
        id: 'friction-resource',
        kind: 'resource',
        title: FRICTION_LINK.label,
        note: FRICTION_LINK.note,
        hint: PORTAL_HINTS[FRICTION_LINK.label] ?? FRICTION_LINK.note,
        href: FRICTION_LINK.href,
        worksheet: true,
      }
    : null;

  const visible = coreEntries.filter((e) => (filter === 'all' ? true : e.kind === filter));

  const filterTabs: { id: PortalFilter; label: string; count: number }[] = [
    { id: 'all', label: '全部', count: coreEntries.length + (frictionEntry ? 1 : 0) },
    { id: 'game', label: '互動遊戲', count: GAMES.length },
    { id: 'animation', label: '實驗動畫', count: ANIMATION_LINKS.length },
    { id: 'developing', label: '開發中', count: 1 },
  ];

  const renderCard = (entry: PortalEntry) => {
    const statusLabel =
      entry.kind === 'developing'
        ? '開發中'
        : entry.kind === 'game'
          ? '互動遊戲'
          : entry.kind === 'resource'
            ? '互動實驗'
            : '已上線';
    const ctaLabel =
      entry.kind === 'game' ? '開始遊玩' : entry.kind === 'resource' ? '進入互動實驗' : '進入實驗';

    const inner = (
      <div
        data-fx-spot={entry.title.includes('拉塞福') ? 'rutherford' : undefined}
        className="flex h-full flex-col gap-3 p-3.5"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="depth-layer-1">
          <PortalDioramaArt title={entry.title} kind={entry.kind} />
        </div>
        <div className="depth-layer-2 flex flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink">{entry.title}</h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{entry.note}</p>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                entry.kind === 'developing'
                  ? 'bg-maple-amber/18 text-maple-rust dark:text-maple-amber'
                  : 'bg-sage-tint text-sage',
              )}
            >
              {statusLabel}
            </span>
          </div>

          {entry.worksheet && (
            <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-wash px-2 py-0.5 text-[11px] text-ink">
              <BookOpen className="size-3" />
              學習單
            </span>
          )}

          <p className="mt-2.5 text-xs leading-relaxed text-subtle">{entry.hint}</p>

          <div className="mt-auto pt-3">
            {entry.kind === 'developing' ? (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowProgress((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-maple-rust transition hover:text-ink dark:text-maple-amber"
              >
                查看進度 <ArrowUpRight className="size-3.5" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition group-hover:text-maple-amber">
                {ctaLabel}
                <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            )}
          </div>
        </div>
      </div>
    );

    return (
      <TiltCard3D
        key={entry.id}
        maxTilt={6.5}
        lift={10}
        className="group rounded-3xl border border-glass-edge bg-card/78 shadow-card backdrop-blur-md hover:shadow-card-hover"
      >
        {entry.href ? (
          <a
            data-title={entry.title}
            href={entry.href}
            target="_blank"
            rel="noreferrer noopener"
            className="block h-full rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {inner}
          </a>
        ) : (
          <article className="h-full">{inner}</article>
        )}
      </TiltCard3D>
    );
  };

  return (
    <section
      id="section-lab"
      aria-label="物理與 AI 實驗室入口"
      data-reveal
      className="slab-3d reveal-3d rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">正在合作・延伸入口</p>
          <h2 className="mt-2 font-display text-2xl text-ink sm:text-3xl">物理與 AI</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            從互動遊戲到實驗動畫，把物理現象做成可以親手探索的入口。
          </p>
        </div>
        <div
          aria-label={`${GAMES.length} 款遊戲、${ANIMATION_LINKS.length} 支實驗動畫`}
          className="flex items-center gap-3 rounded-2xl border border-glass-edge bg-card/70 px-4 py-2.5 text-xs text-muted shadow-card"
        >
          <span>
            <b className="mr-1 font-display text-xl text-ink tabular-nums">
              {String(GAMES.length).padStart(2, '0')}
            </b>
            款遊戲
          </span>
          <span className="h-5 w-px bg-line" aria-hidden="true" />
          <span>
            <b className="mr-1 font-display text-xl text-ink tabular-nums">
              {String(ANIMATION_LINKS.length).padStart(2, '0')}
            </b>
            支動畫
          </span>
        </div>
      </div>

      <div role="group" aria-label="篩選實驗室入口" className="mt-5 flex flex-wrap gap-2">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setShowProgress(false);
                setFilter(tab.id);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                active
                  ? 'bg-ink text-paper shadow-card'
                  : 'bg-wash/85 text-muted hover:-translate-y-px hover:bg-card-hover hover:text-ink',
              )}
            >
              {tab.label}
              <span className={cn('tabular-nums', active ? 'text-paper/65' : 'text-subtle')}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="lab-entries mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {visible.map(renderCard)}
        {filter === 'all' && frictionEntry ? renderCard(frictionEntry) : null}
      </div>

      {showProgress && (
        <div
          ref={(el) => {
            el?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
          }}
          aria-live="polite"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-maple-amber/30 bg-card/85 p-4 shadow-card"
        >
          <Sparkles className="mt-0.5 size-4 shrink-0 text-maple-amber" />
          <p className="text-sm leading-relaxed text-muted">
            {ANIMATION_PROGRESS_TEXT} {PROFILE.now}
          </p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {CLASS_VIDEO_LINK && (
          <a
            href={CLASS_VIDEO_LINK.href}
            target="_blank"
            rel="noreferrer noopener"
            className="group flex items-center gap-3 rounded-2xl border border-glass-edge bg-card/75 p-3 shadow-card transition duration-200 hover:-translate-y-0.5 hover:bg-card hover:shadow-card-hover"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-wash text-ink transition group-hover:bg-maple-amber group-hover:text-paper">
              <Play className="size-4 translate-x-px" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-sm font-semibold text-ink">看課堂</b>
              <small className="block truncate text-xs text-muted">{CLASS_VIDEO_LINK.note}</small>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
          </a>
        )}
        {CLASS_LOG_ARTICLE && (
          <a
            href={CLASS_LOG_ARTICLE.href}
            target="_blank"
            rel="noreferrer noopener"
            className="group flex items-center gap-3 rounded-2xl border border-glass-edge bg-card/75 p-3 shadow-card transition duration-200 hover:-translate-y-0.5 hover:bg-card hover:shadow-card-hover"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-wash text-ink transition group-hover:bg-sage group-hover:text-paper">
              <BookOpen className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-sm font-semibold text-ink">課堂實錄 #02</b>
              <small className="block truncate text-xs text-muted">備課、演示與學生提問紀錄</small>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
          </a>
        )}
      </div>

      {DIRECTORY_LINK && (
        <div className="mt-3 flex justify-end">
          <a
            href={DIRECTORY_LINK.href}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-muted transition hover:bg-wash hover:text-ink"
          >
            全部動畫總覽 <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      )}
    </section>
  );
}

/* =========================================================
   Section 2: 延伸入口
   ========================================================= */
export function FeaturedLinksSection({
  onQuiz,
  onPhysicsQuiz,
  onOpenSubLinks,
}: {
  onQuiz: () => void;
  onPhysicsQuiz: () => void;
  onOpenSubLinks: (link: FeaturedLink) => void;
}) {
  return (
    <nav id="section-links" aria-label="精選連結" data-reveal className="reveal-3d">
      <p className="mb-3 px-1 text-xs font-medium tracking-wide text-subtle">延伸入口</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FEATURED_LINKS.map((link) => {
          const isExternal = link.href.startsWith('http') || link.href.startsWith('mailto:');
          const hasSub = Boolean(link.subLinks && link.subLinks.length > 0);
          const content = (
            <>
              <span className="depth-layer-1 flex size-11 shrink-0 items-center justify-center rounded-2xl bg-wash text-ink transition group-hover:bg-sage group-hover:text-paper">
                <LinkIcon id={link.icon} />
              </span>
              <span className="depth-layer-2 min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{link.title}</span>
                <span className="mt-0.5 block truncate text-xs text-muted">{link.subtitle}</span>
              </span>
              {link.action ? (
                <Play
                  className="size-4 shrink-0 text-subtle transition group-hover:text-maple-amber"
                  strokeWidth={1.75}
                />
              ) : hasSub ? (
                <ChevronRight
                  className="size-4 shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                />
              ) : (
                <ArrowUpRight
                  className="size-4 shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                />
              )}
            </>
          );

          const btnCls =
            'group flex min-h-16 w-full items-center gap-3.5 rounded-3xl p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus';

          return (
            <TiltCard3D
              key={link.title}
              maxTilt={6}
              lift={9}
              className="rounded-3xl border border-glass-edge bg-card/78 shadow-card backdrop-blur-md hover:shadow-card-hover"
            >
              {link.action === 'quiz' ? (
                <button
                  type="button"
                  data-fx-spot="logic"
                  onClick={onQuiz}
                  aria-haspopup="dialog"
                  className={btnCls}
                >
                  {content}
                </button>
              ) : link.action === 'physicsQuiz' ? (
                <button type="button" onClick={onPhysicsQuiz} aria-haspopup="dialog" className={btnCls}>
                  {content}
                </button>
              ) : hasSub ? (
                <button
                  type="button"
                  onClick={() => onOpenSubLinks(link)}
                  aria-haspopup="dialog"
                  className={btnCls}
                >
                  {content}
                </button>
              ) : (
                <a
                  href={link.href}
                  target={isExternal ? '_blank' : undefined}
                  rel="noreferrer noopener"
                  className={btnCls}
                >
                  {content}
                </a>
              )}
            </TiltCard3D>
          );
        })}
      </div>
    </nav>
  );
}

/* =========================================================
   Section 3: 今日物理箋 (with interactive 3D WebGL Diorama)
   ========================================================= */
export function PhysicsSlipSection({
  dark,
  freq,
  wavelength,
  onChangeFreq,
  onChangeWavelength,
}: {
  dark: boolean;
  freq: number;
  wavelength: number;
  onChangeFreq: (v: number) => void;
  onChangeWavelength: (v: number) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [showClassroom, setShowClassroom] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [preset, setPreset] = useState<'low' | 'high' | null>('low');

  useEffect(() => {
    try {
      const saved = Number.parseInt(localStorage.getItem('physics-slip-offset') ?? '0', 10);
      if (Number.isFinite(saved)) setOffset(saved);
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  const slip =
    PHYSICS_SLIPS[
      (getTaipeiDayOfYear() + (hydrated ? offset : 0) + PHYSICS_SLIPS.length * 8) % PHYSICS_SLIPS.length
    ] ?? PHYSICS_SLIPS[0];

  const isWave = slip.formula === 'v = fλ';
  const speed = freq * wavelength;

  const nextSlip = () => {
    const next = offset + 1;
    setOffset(next);
    setShowClassroom(false);
    try {
      localStorage.setItem('physics-slip-offset', String(next));
    } catch {
      // ignore
    }
  };

  const applyPreset = (p: 'low' | 'high') => {
    setPreset(p);
    if (p === 'low') {
      onChangeFreq(0.75);
      onChangeWavelength(8);
    } else {
      onChangeFreq(3);
      onChangeWavelength(2);
    }
  };

  return (
    <section
      id="section-slip"
      aria-label="今日物理箋"
      data-fx-spot="slip"
      data-reveal
      className="slab-3d reveal-3d rounded-3xl p-5 sm:p-7 "
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-subtle">
          今日物理箋 <span className="mx-1 text-line">/</span>
          <span>{slip.field}</span>
        </p>
        <span className="rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage">每日一式</span>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl tracking-tight text-ink tabular-nums sm:text-4xl">
            {slip.formula}
          </h2>
          <p className="mt-1 text-sm font-medium text-ink">{slip.title}</p>
        </div>
        {!isWave && (
          <p className="max-w-xs text-right text-xs leading-relaxed text-subtle">
            一個公式，一個可以在課堂上看見的現象。
          </p>
        )}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted">{showClassroom ? slip.classroom : slip.line}</p>

      {/* Embedded interactive 3D WebGL Physics Diorama */}
      <div className="mt-4" aria-label={isWave ? '波速互動實驗' : `${slip.title} 3D 演示`}>
        {isWave && (
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs text-subtle">即時波速</p>
              <p className="mt-0.5 text-lg font-semibold text-ink tabular-nums" aria-live="polite">
                v = fλ <span className="ml-1 font-display text-2xl">{speed.toFixed(2)}</span>{' '}
                <span className="text-sm font-medium">m/s</span>
              </p>
            </div>
            <div role="group" aria-label="波形情境" className="flex gap-1.5">
              <button
                type="button"
                aria-pressed={preset === 'low'}
                onClick={() => applyPreset('low')}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-medium transition',
                  preset === 'low'
                    ? 'bg-ink text-paper shadow-card'
                    : 'bg-wash text-muted hover:bg-card-hover hover:text-ink',
                )}
              >
                低頻・長波
              </button>
              <button
                type="button"
                aria-pressed={preset === 'high'}
                onClick={() => applyPreset('high')}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-medium transition',
                  preset === 'high'
                    ? 'bg-ink text-paper shadow-card'
                    : 'bg-wash text-muted hover:bg-card-hover hover:text-ink',
                )}
              >
                高頻・短波
              </button>
            </div>
          </div>
        )}

        <SlipDiorama3D formula={slip.formula} freq={freq} wavelength={wavelength} dark={dark} />

        {isWave && (
          <>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-3 text-sm text-muted">
                  <span>
                    頻率 <i>f</i>
                  </span>
                  <strong className="text-ink tabular-nums">{freq.toFixed(2)} Hz</strong>
                </span>
                <input
                  type="range"
                  min="0.5"
                  max="4"
                  step="0.05"
                  value={freq}
                  aria-label="頻率 f"
                  onChange={(e) => {
                    onChangeFreq(Number(e.target.value));
                    setPreset(null);
                  }}
                  className="physics-slider"
                />
                <span className="flex justify-between text-[10px] text-subtle tabular-nums">
                  <span>0.5 Hz</span>
                  <span>4.0 Hz</span>
                </span>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-3 text-sm text-muted">
                  <span>
                    波長 <i>λ</i>
                  </span>
                  <strong className="text-ink tabular-nums">{wavelength.toFixed(2)} m</strong>
                </span>
                <input
                  type="range"
                  min="1.5"
                  max="8"
                  step="0.1"
                  value={wavelength}
                  aria-label="波長 λ"
                  onChange={(e) => {
                    onChangeWavelength(Number(e.target.value));
                    setPreset(null);
                  }}
                  className="physics-slider"
                />
                <span className="flex justify-between text-[10px] text-subtle tabular-nums">
                  <span>1.5 m</span>
                  <span>8.0 m</span>
                </span>
              </label>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-subtle">
              兩種情境近似同一介質：頻率提高時波長縮短，波速維持約 6 m/s。拖曳滑桿可自由探索 v = fλ。
            </p>
          </>
        )}
      </div>

      <div className="mt-5 flex gap-2.5">
        {isWave ? (
          <button
            type="button"
            onClick={() => setShowClassroom((v) => !v)}
            className="min-h-11 flex-1 rounded-2xl bg-wash px-3 text-sm font-medium text-ink transition hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {showClassroom ? '回到波形說明' : '看課堂例子'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowClassroom((v) => !v)}
            className="min-h-11 flex-1 rounded-2xl bg-ink px-3 text-sm font-medium text-paper transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {showClassroom ? '看式子' : '看課堂'}
          </button>
        )}
        <button
          type="button"
          onClick={nextSlip}
          className="min-h-11 flex-1 rounded-2xl bg-wash px-3 text-sm font-medium text-ink transition hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          下一則
        </button>
      </div>
    </section>
  );
}

/* =========================================================
   Section 4: 工作室節奏
   ========================================================= */
export function WeeklyRhythmSection({
  selectedDay,
  todayIdx,
  onSelectDay,
}: {
  selectedDay: number;
  todayIdx: number;
  onSelectDay: (i: number) => void;
}) {
  const active = WEEKLY_RHYTHM[selectedDay];

  return (
    <section
      id="section-rhythm"
      aria-label="工作室節奏"
      data-reveal
      className="slab-3d reveal-3d rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">工作室節奏</p>
          <h2 className="mt-1 font-display text-xl text-ink sm:text-2xl">一週七拍，留一點空白</h2>
        </div>
        <span className="rounded-full bg-sage-tint px-3 py-1 text-xs font-medium text-sage">
          桃園時間・{WEEKLY_RHYTHM[todayIdx]?.day ?? '?'}｜今天
        </span>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-7">
        {WEEKLY_RHYTHM.map((item, i) => {
          const isSel = selectedDay === i;
          const isToday = todayIdx === i;
          return (
            <button
              key={item.day}
              type="button"
              aria-pressed={isSel}
              aria-label={`${item.day}・${item.title}${isToday ? '，今天' : ''}`}
              onClick={() => onSelectDay(i)}
              className={cn(
                'rhythm-key flex flex-col items-center justify-center rounded-2xl border px-2 py-3.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                isSel
                  ? 'is-selected border-maple-amber/50 bg-ink text-paper shadow-card-hover'
                  : 'border-glass-edge bg-card/75 text-ink shadow-card hover:bg-card',
              )}
            >
              <span className="relative font-display text-lg">
                {item.day}
                {isToday && (
                  <i
                    aria-hidden="true"
                    className={cn(
                      'absolute -top-0.5 -right-2 size-1.5 rounded-full',
                      isSel ? 'bg-maple-amber' : 'bg-sage',
                    )}
                  />
                )}
              </span>
              <span className={cn('mt-1 text-xs', isSel ? 'text-paper/80' : 'text-muted')}>{item.title}</span>
            </button>
          );
        })}
      </div>

      <div
        aria-live="polite"
        className="mt-4 rounded-2xl border border-glass-edge bg-card/70 px-4 py-3.5 shadow-card"
      >
        <span className="text-xs font-semibold text-maple-rust dark:text-maple-amber">
          {active?.day}・{active?.title}
        </span>
        <p className="mt-1 text-sm leading-relaxed text-ink">
          {active?.line ?? '點一天，看這間工作室怎麼排。'}
        </p>
      </div>
    </section>
  );
}

/* =========================================================
   Section 6: 文章摘錄
   ========================================================= */
const ALL_ARTICLE_TAGS = ['全部', ...Array.from(new Set(ARTICLES.flatMap((a) => a.keywords)))];

export function ArticlesSection() {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('全部');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARTICLES.filter((a) => {
      const matchQ = !q || `${a.title} ${a.excerpt} ${a.keywords.join(' ')}`.toLowerCase().includes(q);
      const matchT = tag === '全部' || a.keywords.includes(tag);
      return matchQ && matchT;
    });
  }, [query, tag]);

  return (
    <section
      id="section-archive"
      aria-label="文章摘錄"
      data-reveal
      className="slab-3d reveal-3d rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">文章摘錄</p>
          <p className="mt-1 text-sm text-muted">用關鍵字和標籤，找到想讀的那一篇。</p>
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-subtle"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋文章…"
            aria-label="搜尋文章標題、摘要或標籤"
            className="h-10 w-44 rounded-full border border-glass-edge bg-card/85 pr-3 pl-9 text-sm text-ink placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:w-56"
          />
        </div>
      </div>

      <div role="group" aria-label="依文章標籤篩選" className="mt-4 flex flex-wrap items-center gap-1.5">
        {ALL_ARTICLE_TAGS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tag === t}
            onClick={() => setTag(t)}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-medium transition',
              tag === t
                ? 'bg-sage text-paper shadow-card'
                : 'bg-wash/80 text-muted hover:bg-card-hover hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
        <span className="ml-auto text-xs text-subtle tabular-nums">符合 {filtered.length} 篇</span>
      </div>

      <ul className="mt-4 flex flex-col gap-2.5">
        {filtered.length === 0 ? (
          <li className="rounded-2xl bg-wash px-4 py-6 text-center text-sm text-muted">
            找不到「{query}」與「{tag}」同時符合的文章。
          </li>
        ) : (
          filtered.map((art) => (
            <li key={art.id}>
              <TiltCard3D
                maxTilt={3.5}
                lift={5}
                className="rounded-2xl border border-glass-edge bg-card/72 shadow-card hover:bg-card hover:shadow-card-hover"
              >
                <a
                  href={art.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group flex min-h-14 items-start gap-3 rounded-2xl px-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-xs text-subtle tabular-nums">{art.date}</span>
                      <span className="text-sm font-semibold text-ink">
                        <HighlightText text={art.title} query={query} />
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      <HighlightText text={art.excerpt} query={query} />
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {art.keywords.map((kw) => (
                        <span key={kw} className="rounded-full bg-wash px-2 py-0.5 text-[11px] text-muted">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ArrowUpRight
                    className="mt-1 size-4 shrink-0 text-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                    strokeWidth={1.75}
                  />
                </a>
              </TiltCard3D>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

/* =========================================================
   Section 7: 最近動態
   ========================================================= */
export function RecentActivitySection() {
  const [expanded, setExpanded] = useState<string | null>(null);
  // Re-render once a minute so 「x 小時前」 tracks the wall clock, including the
  // moment the date rolls over in Taipei.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      id="section-activity"
      aria-label="最近動態"
      data-reveal
      className="slab-3d reveal-3d rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">最近動態</p>
          <h2 className="mt-1 font-display text-xl text-ink sm:text-2xl">工作室留下的痕跡</h2>
        </div>
        <span className="text-xs text-subtle tabular-nums">
          {RECENT_ACTIVITY.length} 則紀錄 · 最新 {getActivityAge(RECENT_ACTIVITY[0], now)}
        </span>
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {RECENT_ACTIVITY.map((item, i) => {
          const key = `${item.date}-${i}`;
          const isOpen = expanded === key;
          const badge = getActivityBadge(item);
          return (
            <li
              key={key}
              className="overflow-hidden rounded-2xl border border-glass-edge bg-card/70 shadow-card transition hover:bg-card"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpanded((prev) => (prev === key ? null : key))}
                className="flex w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span
                  className="w-14 shrink-0 text-xs text-subtle tabular-nums"
                  title={item.at ?? item.date}
                >
                  {getActivityDate(item)}
                </span>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                    badge.tone === 'lab'
                      ? 'bg-sage-tint text-sage'
                      : badge.tone === 'note'
                        ? 'bg-maple-amber/18 text-maple-rust dark:text-maple-amber'
                        : 'bg-wash text-muted',
                  )}
                >
                  {badge.label}
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-ink">{item.title}</span>
                <ChevronDown
                  className={cn(
                    'size-4 shrink-0 text-subtle transition-transform duration-200',
                    isOpen && 'rotate-180 text-ink',
                  )}
                  strokeWidth={1.75}
                />
              </button>
              {isOpen && (
                <div className="border-t border-line/70 px-4 py-3">
                  <p className="text-sm leading-relaxed text-muted">{getActivitySummary(item)}</p>
                  {item.href && (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-wash px-3 text-xs font-medium text-ink transition hover:bg-card-hover"
                    >
                      前往完整內容 <ArrowUpRight className="size-3.5" />
                    </a>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
