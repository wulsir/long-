import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  Gamepad2,
  Github,
  Instagram,
  Link2,
  Mail,
  Moon,
  Play,
  Sparkles,
  Sun,
  Youtube,
} from "lucide-react";
import {
  experimentNote,
  gameOptions,
  links,
  nowChips,
  physicsPieces,
  profile,
  rhythm,
  slips,
  socials,
  taipeiDayNumber,
  taipeiWeekIndex,
  type LinkItem,
} from "@/data/site";
import { cn } from "@/lib/cn";
import { FxAddon } from "@/components/fx-addon";
import { LinkSheet } from "@/components/site/sheet";
import { QuizDialog } from "@/components/site/quiz";
import { PhysicsQuizDialog } from "@/components/site/physics-quiz";
import { Heatmap } from "@/components/site/heatmap";
import { ArticlesCard } from "@/components/site/articles";
import { RecentUpdates } from "@/components/recent-updates";

const iconButton =
  "flex size-11 items-center justify-center rounded-full bg-card text-ink shadow-card transition-[transform,box-shadow,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-card-hover hover:text-ink hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

const linkCard =
  "group flex min-h-14 w-full items-center gap-3 rounded-3xl bg-card p-3 text-left shadow-card transition-[transform,box-shadow,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-card-hover hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

type CategoryId = "all" | "teaching" | "notes" | "activity";

/* 女主角巡場經過時會停下來聊兩句的「景點」；id 對應 public/heroine/heroine.js 的 SPOTS。
   標了 data-fx-spot 的元素進入視野後，她下一次開口就會是該段落的台詞。 */
const FX_SPOTS: Record<string, string> = { 拉塞福散射: "rutherford" };

const categories: {
  id: CategoryId;
  label: string;
  hint: string;
  count: number;
}[] = [
  { id: "all", label: "全部", hint: "所有內容", count: 7 },
  { id: "teaching", label: "教學", hint: "正在合作與入口連結", count: 2 },
  { id: "notes", label: "筆記", hint: "今日物理箋與文章摘錄", count: 2 },
  { id: "activity", label: "動態", hint: "工作室節奏、貢獻與更新", count: 3 },
];

function CategoryBar({
  active,
  onPick,
}: {
  active: CategoryId;
  onPick: (id: CategoryId) => void;
}) {
  return (
    <div
      className="sticky top-0 z-20 -mx-2 bg-paper/92 px-2 backdrop-blur-md"
      style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))", paddingBottom: "0.5rem" }}
    >
      <div
        role="tablist"
        aria-label="內容分類"
        className="flex gap-1.5 overflow-x-auto py-1.5 pr-24 [scrollbar-width:none] sm:gap-2 sm:pr-0 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((cat) => {
          const on = cat.id === active;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={on}
              title={cat.hint}
              onClick={() => onPick(cat.id)}
              className={cn(
                "relative flex shrink-0 items-center gap-1 rounded-full px-2.5 py-2 text-[0.8rem] font-medium after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] transition-[background-color,transform,box-shadow] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                on
                  ? "bg-ink text-paper shadow-card"
                  : "bg-card text-muted hover:-translate-y-px hover:bg-card-hover hover:text-ink hover:shadow-card",
              )}
            >
              {cat.label}
              <span
                className={cn(
                  "text-[0.62rem] tabular-nums sm:text-[0.7rem]",
                  on ? "text-paper/55" : "text-subtle",
                )}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function HomePage() {
  const [videoOpen, setVideoOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [physicsQuizOpen, setPhysicsQuizOpen] = useState(false);
  const [category, setCategory] = useState<CategoryId>("all");
  const columnRef = useRef<HTMLDivElement>(null);

  const shows = (id: Exclude<CategoryId, "all">) =>
    category === "all" || category === id;

  function pickCategory(id: CategoryId) {
    setCategory(id);
    columnRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <FxAddon />
      <div
        className="fixed right-4 z-40 flex items-center gap-2 sm:right-6"
        style={{ top: "max(1rem, env(safe-area-inset-top))" }}
      >
        <ThemeButton />
      </div>
      <main
        className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8 lg:px-10"
        style={{ paddingTop: "max(5rem, calc(env(safe-area-inset-top) + 4rem))" }}
      >
        <div className="grid items-start gap-10 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-16">
          <Identity onPlay={() => setVideoOpen(true)} />
          <div ref={columnRef} className="flex min-w-0 scroll-mt-2 flex-col gap-6">
            <CategoryBar active={category} onPick={pickCategory} />
            <div key={category} className="fade-in flex min-w-0 flex-col gap-8">
              {shows("teaching") ? <Featured /> : null}
              {shows("teaching") ? (
                <LinkList onQuiz={() => setQuizOpen(true)} onPhysicsQuiz={() => setPhysicsQuizOpen(true)} />
              ) : null}
              {shows("notes") ? <SlipCard /> : null}
              {shows("activity") ? <Rhythm /> : null}
              {shows("activity") ? <Heatmap /> : null}
              {shows("notes") ? <ArticlesCard /> : null}
              {shows("activity") ? <RecentUpdates /> : null}
              <Footer />
            </div>
          </div>
        </div>
      </main>
      <VideoDialog open={videoOpen} onClose={() => setVideoOpen(false)} />
      <QuizDialog open={quizOpen} onClose={() => setQuizOpen(false)} />
      <PhysicsQuizDialog open={physicsQuizOpen} onClose={() => setPhysicsQuizOpen(false)} />
    </div>
  );
}

function Identity({ onPlay }: { onPlay: () => void }) {
  return (
    <header className="rise-in flex flex-col items-center text-center lg:sticky lg:top-24 lg:items-start lg:text-left">
      <button
        type="button"
        onClick={onPlay}
        aria-label="播放動態影像"
        className="relative rounded-full transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <span className="orbit-inner pointer-events-none absolute -inset-3 rounded-full border border-sage/40" aria-hidden="true">
          <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <span className="orbit-ball orbit-ball-inner flex size-8 items-center justify-center rounded-full bg-sage text-[11px] leading-none font-medium text-paper shadow-card">
              物理
            </span>
          </span>
        </span>
        <span className="orbit-outer pointer-events-none absolute -inset-9 rounded-full border border-maple-amber/40" aria-hidden="true">
          <span className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2">
            <span className="orbit-ball orbit-ball-outer flex size-8 items-center justify-center rounded-full bg-maple-amber text-[11px] leading-none font-semibold text-paper shadow-card">
              AI
            </span>
          </span>
        </span>
        <img
          src={profile.avatar}
          alt="physics long 的頭像"
          width={128}
          height={128}
          className="size-28 rounded-full object-cover shadow-avatar ring-4 ring-paper outline-1 -outline-offset-1 outline-ink/10 sm:size-32"
        />
        <span className="absolute right-0.5 bottom-0.5 flex size-9 items-center justify-center rounded-full bg-card text-ink shadow-card">
          <Play className="size-3.5 translate-x-px" strokeWidth={1.75} />
        </span>
      </button>
      <h1 className="mt-11 font-display text-4xl tracking-tight text-ink">{profile.name}</h1>
      <p className="mt-1 text-sm text-muted">{profile.handle}</p>
      <p className="mt-3 text-sm font-medium text-ink">{profile.role}</p>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{profile.bio}</p>
      <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink">{profile.now}</p>
      <QuickActions />
      <ul className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
        {nowChips.map((chip) => (
          <li key={chip} className="rounded-full bg-wash px-3 py-1 text-xs text-ink">
            {chip}
          </li>
        ))}
      </ul>
      <OrbitClock />
      <SocialRow />
    </header>
  );
}

function QuickActions() {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-medium text-ink shadow-card transition-[transform,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        {copied ? <Check className="size-3.5" strokeWidth={2} /> : <Link2 className="size-3.5" strokeWidth={1.75} />}
        {copied ? "已複製" : "分享頁面"}
      </button>
    </div>
  );
}

function OrbitClock() {
  const [label, setLabel] = useState("桃園 · --:--");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const clock = new Intl.DateTimeFormat("zh-Hant-TW", {
        timeZone: "Asia/Taipei",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(now);
      setLabel(clock);
      setSeconds(Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Taipei", second: "2-digit" }).format(now)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="mt-5 flex items-center gap-3 self-center rounded-3xl bg-card py-2 pr-4 pl-2 shadow-card lg:self-start">
      <svg viewBox="0 0 48 48" className="size-11 text-sage" aria-hidden="true">
        <circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.25" />
        <circle cx="24" cy="24" r="10" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
        <g style={{ transform: `rotate(${seconds * 6}deg)`, transformOrigin: "24px 24px" }}>
          <circle cx="24" cy="8" r="2.1" className="fill-sage" />
        </g>
        <circle cx="24" cy="24" r="1.5" className="fill-ink" />
      </svg>
      <div className="text-left">
        <p className="text-xs text-subtle">桃園時間</p>
        <p className="font-display text-lg text-ink tabular-nums">{label}</p>
      </div>
    </div>
  );
}

function SocialRow() {
  return (
    <ul className="mt-5 flex items-center justify-center gap-2.5 lg:justify-start">
      {socials.map((item) => (
        <li key={item.label}>
          <a href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer noopener" aria-label={item.label} className={iconButton}>
            <SocialIcon id={item.icon} />
          </a>
        </li>
      ))}
    </ul>
  );
}

function SlipCard() {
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

  return (
    <section
      className="rise-in rounded-3xl bg-card p-5 shadow-card"
      aria-label="今日物理箋"
      data-fx-spot="slip"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-subtle">今日物理箋</p>
        <p className="text-xs text-sage">{slip.field}</p>
      </div>
      <h2 className="mt-3 font-display text-3xl tracking-tight text-ink">{slip.formula}</h2>
      <p className="mt-2 text-sm font-medium text-ink">{slip.title}</p>
      <p className="mt-2 min-h-12 text-sm leading-relaxed text-muted">{showClass ? slip.classroom : slip.line}</p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setShowClass((value) => !value)}
          className="min-h-11 flex-1 rounded-2xl bg-ink px-3 text-sm font-medium text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {showClass ? "看式子" : "看課堂"}
        </button>
        <button
          type="button"
          onClick={nextSlip}
          className="min-h-11 flex-1 rounded-2xl bg-wash px-3 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          下一則
        </button>
      </div>
    </section>
  );
}

function Featured() {
  const [openNote, setOpenNote] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [openGames, setOpenGames] = useState(false);
  const remainingPieces = physicsPieces.slice(3);
  const visiblePieces = showAll ? physicsPieces : physicsPieces.slice(0, 3);

  return (
    <section className="rounded-3xl bg-card p-5 shadow-card">
      <p className="text-xs font-medium tracking-wide text-subtle">正在合作</p>
      <h2 className="mt-2 font-display text-2xl text-ink">物理與 AI</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        教學影片已經上線，六支實驗動畫也可以直接在站內操作。
      </p>
      <div className="mt-4">
        <button
          type="button"
          aria-expanded={openGames}
          aria-controls="physics-games-list"
          onClick={() => setOpenGames((value) => !value)}
          className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-sage px-4 py-3 text-left text-sm font-semibold text-paper shadow-card transition-[transform,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="flex min-w-0 items-center gap-3">
            <Gamepad2 className="size-5 shrink-0" strokeWidth={1.75} />
            <span>
              <span className="block">遊戲傳送門</span>
              <span className="mt-0.5 block text-xs font-normal text-paper/70">目前 {gameOptions.length} 款遊戲</span>
            </span>
          </span>
          <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", openGames && "rotate-180")} strokeWidth={1.75} />
        </button>
        {openGames ? (
          <div id="physics-games-list" className="mt-2 grid gap-2" aria-label="遊戲選項">
            {gameOptions.map((game) => (
              <a
                key={game.href}
                href={game.href}
                className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-wash px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="min-w-0">
                  <span className="block truncate">{game.title}</span>
                  <span className="mt-0.5 block text-xs font-normal text-subtle">{game.note}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0" strokeWidth={1.75} />
              </a>
            ))}
          </div>
        ) : null}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {visiblePieces.map((piece, index) => (
          <a
            key={piece.href}
            href={piece.href}
            target={piece.href.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer noopener"
            data-fx-spot={FX_SPOTS[piece.label]}
            className={cn(
              "flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
              index === 0 ? "bg-ink text-paper" : "bg-wash text-ink",
            )}
          >
            <span className="min-w-0">
              <span className="block truncate">{piece.label}</span>
              <span className={cn("mt-0.5 block text-xs", index === 0 ? "text-paper/70" : "text-subtle")}>
                {piece.note}
              </span>
            </span>
            <ArrowUpRight className="size-4 shrink-0" strokeWidth={1.75} />
          </a>
        ))}
      </div>
      <div className="mt-2 grid gap-2">
        {remainingPieces.length > 0 ? (
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll((value) => !value)}
            className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-wash px-4 text-left text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {showAll ? "收起延伸資源" : `展開其餘 ${remainingPieces.length} 個教學資源`}
            <ChevronDown className={cn("size-4 transition-transform duration-200", showAll && "rotate-180")} strokeWidth={1.75} />
          </button>
        ) : null}
        <button
          type="button"
          aria-expanded={openNote}
          onClick={() => setOpenNote((value) => !value)}
          className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-wash px-4 text-left text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          實驗動畫進度
          <ChevronDown className={cn("size-4 transition-transform duration-200", openNote && "rotate-180")} strokeWidth={1.75} />
        </button>
      </div>
      {openNote ? <p className="mt-3 text-sm leading-relaxed text-muted">{experimentNote}</p> : null}
    </section>
  );
}

function LinkList({ onQuiz, onPhysicsQuiz }: { onQuiz: () => void; onPhysicsQuiz: () => void }) {
  return (
    <nav aria-label="精選連結" className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
      <p className="text-xs font-medium tracking-wide text-subtle sm:col-span-2">延伸入口</p>
      {links.map((link) => (
        <LinkRow key={link.title} link={link} onQuiz={onQuiz} onPhysicsQuiz={onPhysicsQuiz} />
      ))}
    </nav>
  );
}

function LinkRow({ link, onQuiz, onPhysicsQuiz }: { link: LinkItem; onQuiz: () => void; onPhysicsQuiz: () => void }) {
  const [open, setOpen] = useState(false);
  const external = Boolean(link.href?.startsWith("http") || link.href?.startsWith("mailto"));
  const nested = Boolean(link.subLinks?.length);
  const body = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-wash text-ink">
        <LinkGlyph id={link.icon} />
      </span>
      <span className="min-w-0 flex-1 pr-1">
        <span className="block font-medium text-ink">{link.title}</span>
        <span className="mt-0.5 block text-sm text-muted">{link.subtitle}</span>
      </span>
      {link.action === "quiz" || link.action === "physicsQuiz" ? (
        <Play className="size-4 shrink-0 text-subtle group-hover:text-ink" strokeWidth={1.75} />
      ) : nested ? (
        <ChevronDown className="size-4 shrink-0 text-subtle" strokeWidth={1.75} />
      ) : (
        <ArrowUpRight className="size-4 shrink-0 text-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" strokeWidth={1.75} />
      )}
    </>
  );

  if (link.action === "quiz") {
    return (
      <button
        type="button"
        onClick={onQuiz}
        className={linkCard}
        aria-haspopup="dialog"
        data-fx-spot="logic"
      >
        {body}
      </button>
    );
  }

  if (link.action === "physicsQuiz") {
    return (
      <button type="button" onClick={onPhysicsQuiz} className={linkCard} aria-haspopup="dialog">
        {body}
      </button>
    );
  }

  if (nested && link.subLinks) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className={linkCard} aria-haspopup="dialog" aria-expanded={open}>
          {body}
        </button>
        <LinkSheet open={open} title={link.title} links={link.subLinks} onClose={() => setOpen(false)} />
      </>
    );
  }

  return (
    <a href={link.href} target={external ? "_blank" : undefined} rel={external ? "noreferrer noopener" : undefined} className={linkCard}>
      {body}
    </a>
  );
}

function Rhythm() {
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    setPicked(taipeiWeekIndex());
  }, []);

  const active = picked === null ? null : rhythm[picked];

  return (
    <section aria-label="工作室節奏">
      <p className="text-xs font-medium tracking-wide text-subtle">工作室節奏</p>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {rhythm.map((item, index) => {
          const selected = picked === index;
          return (
            <button
              key={item.day}
              type="button"
              aria-pressed={selected}
              onClick={() => setPicked(index)}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center rounded-2xl px-1 text-xs transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                selected ? "bg-ink text-paper" : "bg-card text-ink shadow-card",
              )}
            >
              <span className={selected ? "text-paper/70" : "text-subtle"}>{item.day}</span>
              <span className="mt-0.5 font-medium">{item.title}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 min-h-12 text-sm leading-relaxed text-muted">
        {active ? active.line : "點一天，看這間工作室怎麼排。"}
      </p>
    </section>
  );
}

function Footer() {
  return (
    <footer className="flex flex-col items-center gap-3 pb-[env(safe-area-inset-bottom)] text-center lg:items-start lg:text-left">
      <p className="text-xs text-subtle">© {new Date().getFullYear()} {profile.name}</p>
      <p className="text-xs leading-relaxed text-subtle">
        音樂：蕭邦〈練習曲 Op.10 No.3・離別〉
        <br />
        鋼琴：Edward Neeman（Musopen 公有領域演奏）
      </p>
    </footer>
  );
}

function VideoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => undefined);
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      videoRef.current?.pause();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      <button type="button" className="absolute inset-0 bg-ink/70" aria-label="關閉影片" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="動態影像" className="relative z-10 w-full max-w-lg overflow-hidden rounded-t-3xl bg-card shadow-card-hover sm:rounded-3xl">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-sm font-medium text-ink">動態影像</p>
          <button
            type="button"
            aria-label="關閉"
            onClick={onClose}
            className="inline-flex h-11 items-center rounded-full px-3 text-sm text-ink hover:bg-wash focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            關閉
          </button>
        </div>
        <video ref={videoRef} src={profile.video} className="aspect-square w-full bg-ink object-cover" playsInline controls />
      </div>
    </div>
  );
}

function ThemeButton() {
  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("physics-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }

  return (
    <button type="button" onClick={toggle} aria-label="切換主題" className={iconButton}>
      <Sun className="hidden size-4 dark:block" strokeWidth={1.75} />
      <Moon className="size-4 dark:hidden" strokeWidth={1.75} />
    </button>
  );
}

function LinkGlyph({ id }: { id: LinkItem["icon"] }) {
  const className = "size-4";
  if (id === "github") return <Github className={className} strokeWidth={1.75} />;
  if (id === "brain") return <Brain className={className} strokeWidth={1.75} />;
  if (id === "book") return <BookOpen className={className} strokeWidth={1.75} />;
  if (id === "mail") return <Mail className={className} strokeWidth={1.75} />;
  return <Sparkles className={className} strokeWidth={1.75} />;
}

function SocialIcon({ id }: { id: (typeof socials)[number]["icon"] }) {
  const className = "size-4";
  if (id === "instagram") return <Instagram className={className} strokeWidth={1.75} />;
  if (id === "youtube") return <Youtube className={className} strokeWidth={1.75} />;
  if (id === "mail") return <Mail className={className} strokeWidth={1.75} />;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}
