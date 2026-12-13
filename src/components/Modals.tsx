import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { PROFILE, type QuizQuestion, type SubLink } from '../data/siteData';
import { cn } from '../utils/cn';

// Let the page-level music controller see the pause event before React detaches
// the player. This also covers closing a video early with the Escape key.
function useDismissPlayer(onClose: () => void) {
  const ref = useRef<HTMLVideoElement>(null);
  const dismiss = useCallback(() => {
    const player = ref.current;
    if (!player || player.paused) return onClose();
    player.addEventListener('pause', onClose, { once: true });
    player.pause();
  }, [onClose]);
  return [ref, dismiss] as const;
}

/* =========================================================
   1. Dynamic Intro Video Modal (動態影像)
   ========================================================= */
export function VideoModal({ open, onClose: close }: { open: boolean; onClose: () => void }) {
  const [videoRef, onClose] = useDismissPlayer(close);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
      v.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      v?.pause();
    };
  }, [open, onClose, videoRef]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="關閉影片"
        onClick={onClose}
        className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="動態影像"
        className="modal-3d relative z-10 w-full max-w-lg overflow-hidden rounded-t-3xl border border-glass-edge bg-card shadow-card-hover sm:rounded-3xl"
      >
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-sm font-medium text-ink">動態影像</p>
          <button
            type="button"
            aria-label="關閉"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-full px-3 text-sm text-ink hover:bg-wash focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            關閉
          </button>
        </div>
        <video
          ref={videoRef}
          src={PROFILE.video}
          className="aspect-square max-h-[calc(100dvh-6rem)] w-full bg-black object-contain"
          playsInline
          controls
          poster={PROFILE.avatar}
        />
      </div>
    </div>
  );
}

export interface MediaEntry {
  title: string;
  url: string;
}

// Keep the original resource and the visitor's place in the 3D tour open together.
export function MediaViewer({ media, onClose: close }: { media: MediaEntry; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [ref, onClose] = useDismissPlayer(close);
  const isVideo = media.url.endsWith('.mp4');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={media.title}
      className="media-viewer"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <header className="flex items-center gap-4 py-2 pr-3 pl-5">
        <h2 className="flex-1 truncate text-sm font-medium">{media.title}</h2>
        <a
          href={media.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs"
        >
          新視窗開啟 <ArrowUpRight size={15} />
        </a>
        <button type="button" aria-label="關閉" className="grid size-10 place-items-center" onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      {isVideo ? (
        <video ref={ref} src={media.url} controls autoPlay playsInline />
      ) : (
        <iframe
          src={media.url}
          title={media.title}
          allow="fullscreen; autoplay; clipboard-write"
          allowFullScreen
        />
      )}
    </dialog>
  );
}

/* =========================================================
   2. Nested SubLinks Modal (作品集 / AI 寫作筆記 / 免費 AI 資源)
   ========================================================= */
export function SubLinksModal({
  open,
  title,
  links,
  onClose,
}: {
  open: boolean;
  title: string;
  links: SubLink[];
  onClose: () => void;
}) {
  const [stack, setStack] = useState<SubLink[]>([]);

  useEffect(() => {
    if (!open) setStack([]);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.media-viewer[open]')) return;
      if (e.key === 'Escape') {
        if (stack.length > 0) setStack((s) => s.slice(0, -1));
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, stack.length]);

  if (!open) return null;

  const current = stack[stack.length - 1];
  const items = current?.children ?? links;
  const heading = current?.label ?? title;

  const rowCls =
    'flex min-h-12 w-full items-center gap-3 rounded-2xl bg-wash px-4 py-3 text-left text-sm transition duration-200 hover:-translate-y-0.5 hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="關閉選單"
        onClick={onClose}
        className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="modal-3d relative z-10 w-full max-w-md rounded-t-3xl border border-glass-edge bg-card p-5 shadow-card-hover sm:max-w-sm sm:rounded-3xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            {stack.length > 0 && (
              <button
                type="button"
                aria-label="返回"
                onClick={() => setStack((s) => s.slice(0, -1))}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-wash text-ink hover:bg-card-hover"
              >
                <ChevronLeft className="size-4" strokeWidth={1.75} />
              </button>
            )}
            <h2 className="truncate font-display text-lg font-medium text-ink">{heading}</h2>
          </div>
          <button
            type="button"
            aria-label="關閉"
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-wash text-ink hover:bg-card-hover"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex max-h-[60dvh] flex-col gap-2 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          {items.map((item) =>
            item.children && item.children.length > 0 ? (
              <button
                key={item.label}
                type="button"
                className={rowCls}
                onClick={() => setStack((s) => [...s, item])}
              >
                <span className="flex-1 font-medium text-ink">{item.label}</span>
                <ChevronRight className="size-4 shrink-0 text-subtle" strokeWidth={1.75} />
              </button>
            ) : item.href ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer noopener"
                className={rowCls}
              >
                <span className="flex-1 font-medium text-ink">{item.label}</span>
                <ArrowUpRight className="size-4 shrink-0 text-subtle" strokeWidth={1.75} />
              </a>
            ) : (
              <div
                key={item.label}
                className={cn(rowCls, 'cursor-default hover:translate-y-0 hover:bg-wash')}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ink">{item.label}</span>
                  {item.note && (
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{item.note}</span>
                  )}
                </span>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   3. Interactive Quiz Modal (基礎邏輯 & 物理概念)
   ========================================================= */
function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildDeck(questions: QuizQuestion[]): QuizQuestion[] {
  return shuffle(questions).map((q) => {
    const order = shuffle(q.choices.map((_, idx) => idx));
    return {
      ...q,
      choices: order.map((idx) => q.choices[idx] ?? ''),
      answer: order.indexOf(q.answer),
    };
  });
}

function readBest(key: string): number {
  try {
    const v = Number.parseInt(localStorage.getItem(key) ?? '0', 10);
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0;
  } catch {
    return 0;
  }
}

export function QuizModal({
  open,
  title,
  ariaLabel,
  intro,
  storageKey,
  questions,
  grade,
  onClose,
}: {
  open: boolean;
  title: string;
  ariaLabel: string;
  intro: string;
  storageKey: string;
  questions: QuizQuestion[];
  grade: (score: number) => { title: string; note: string };
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
  const [deck, setDeck] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPhase('intro');
    setDeck([]);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setBest(readBest(storageKey));
    setHydrated(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, storageKey]);

  const current = deck[idx];
  const total = deck.length || 10;
  const answered = picked !== null;
  const correct = current ? picked === current.answer : false;
  const isLast = idx + 1 >= total;
  const verdict = useMemo(() => grade(score), [grade, score]);

  const start = () => {
    setDeck(buildDeck(questions));
    setIdx(0);
    setPicked(null);
    setScore(0);
    setPhase('play');
  };

  const choose = (i: number) => {
    if (answered || !current || i < 0 || i >= current.choices.length) return;
    setPicked(i);
    if (i === current.answer) setScore((s) => s + 10);
  };

  const next = () => {
    if (!answered) return;
    if (isLast) {
      setBest((prev) => {
        const nextBest = Math.max(prev, score);
        try {
          localStorage.setItem(storageKey, String(nextBest));
        } catch {
          // ignore
        }
        return nextBest;
      });
      setPhase('result');
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (phase === 'intro' || phase === 'result') start();
        else if (answered) next();
        return;
      }
      if (phase !== 'play' || answered) return;
      const n = Number.parseInt(e.key, 10);
      if (n >= 1 && n <= 4) choose(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const progress = ((idx + (answered ? 1 : 0)) / total) * 100;
  const primaryBtn =
    'mt-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-sm font-medium text-paper transition duration-200 hover:opacity-90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-35';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
      {phase === 'play' ? (
        <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" />
      ) : (
        <button
          type="button"
          aria-label="關閉測驗"
          onClick={onClose}
          className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
        />
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className="modal-3d relative z-10 flex h-[min(100dvh,46rem)] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-glass-edge bg-card shadow-card-hover sm:h-auto sm:max-h-[min(46rem,90dvh)] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted">AI 教育</p>
            <h2 className="font-display text-lg text-ink">{title}</h2>
          </div>
          <button
            type="button"
            aria-label="關閉"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full bg-wash text-ink hover:bg-card-hover"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </div>

        {phase === 'intro' && (
          <div className="flex flex-1 flex-col px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <p className="text-sm leading-relaxed text-muted">{intro}</p>
            <dl className="mt-6 grid grid-cols-3 gap-2">
              {[
                { label: '題數', value: '10' },
                { label: '每題', value: '10 分' },
                {
                  label: '最佳',
                  value: hydrated ? String(best) : '-',
                  suffix: hydrated ? ' / 100' : undefined,
                },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-wash px-3 py-3">
                  <dt className="text-xs text-subtle">{s.label}</dt>
                  <dd className="mt-1 font-medium text-ink tabular-nums">
                    {s.value}
                    {s.suffix && <span className="text-subtle">{s.suffix}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 mb-5 text-xs leading-relaxed text-subtle">
              作答可用 1–4 鍵，Enter 開始或進入下一題。
            </p>
            <button type="button" onClick={start} className={primaryBtn}>
              開始測驗
            </button>
          </div>
        )}

        {phase === 'play' && current && (
          <div className="flex min-h-0 flex-1 flex-col px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <div className="flex items-end justify-between gap-3">
              <p className="text-xs text-muted tabular-nums">
                第 {idx + 1} / {total} 題
              </p>
              <p className="text-sm font-medium text-ink tabular-nums">
                {score}
                <span className="text-subtle"> / 100</span>
              </p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-wash">
              <div
                className="h-full rounded-full bg-sage transition-[width] duration-200 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            {current.field && (
              <div className="mt-4">
                <span className="rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage">
                  {current.field}
                </span>
              </div>
            )}
            <p className={cn('font-medium leading-relaxed text-ink', current.field ? 'mt-3' : 'mt-5')}>
              {current.prompt}
            </p>
            <div className="mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-3">
              {current.choices.map((ch, i) => {
                const isPick = picked === i;
                const isAns = i === current.answer;
                const showRight = answered && isAns;
                const showWrong = answered && isPick && !isAns;
                return (
                  <button
                    key={`${current.id}-${ch}`}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(i)}
                    className={cn(
                      'flex min-h-12 items-center gap-3 rounded-2xl bg-wash px-4 py-3 text-left text-ink transition duration-200',
                      !answered && 'hover:-translate-y-0.5 hover:bg-card-hover',
                      showRight && 'bg-sage-tint shadow-card ring-1 ring-sage/40',
                      showWrong && 'opacity-55',
                    )}
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-card text-xs text-muted tabular-nums">
                      {i + 1}
                    </span>
                    <span className="flex-1 text-sm leading-snug">{ch}</span>
                    {showRight && <Check className="size-4 shrink-0 text-sage" strokeWidth={2} />}
                    {showWrong && <X className="size-4 shrink-0 text-subtle" strokeWidth={2} />}
                  </button>
                );
              })}
              {answered && (
                <div className="rounded-2xl bg-wash px-4 py-3">
                  <p className="text-xs font-medium text-sage">{correct ? '答對，加 10 分' : '這題 0 分'}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{current.explain}</p>
                </div>
              )}
            </div>
            <button type="button" disabled={!answered} onClick={next} className={primaryBtn}>
              {isLast ? '看分數' : '下一題'}
            </button>
          </div>
        )}

        {phase === 'result' && (
          <div className="flex flex-1 flex-col px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <div className="mx-auto flex size-36 items-center justify-center">
              <div
                className="flex size-full items-center justify-center rounded-full p-2"
                style={{ background: `conic-gradient(var(--sage) ${score}%, var(--wash) 0)` }}
              >
                <div className="flex size-full flex-col items-center justify-center rounded-full bg-card">
                  <p className="text-xs tracking-wide text-muted">本次得分</p>
                  <p className="font-display text-4xl text-ink tabular-nums">{score}</p>
                  <p className="text-xs text-subtle tabular-nums">/ 100</p>
                </div>
              </div>
            </div>
            <p className="mt-5 text-center font-display text-lg font-medium text-ink">{verdict.title}</p>
            <p className="mt-1 text-center text-sm leading-relaxed text-muted">{verdict.note}</p>
            <p className="mt-4 text-center text-sm text-muted tabular-nums">最佳紀錄 {best} / 100</p>
            <div className="mt-auto flex flex-col gap-2 pt-6">
              <button type="button" onClick={start} className={primaryBtn}>
                <RotateCcw className="size-4" strokeWidth={1.75} />
                再測一次
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-wash text-sm font-medium text-ink hover:bg-card-hover"
              >
                回到主頁
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
