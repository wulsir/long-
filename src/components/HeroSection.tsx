import { useEffect, useState } from 'react';
import { Check, Mail, Play, Share2 } from 'lucide-react';
import { PROFILE, SOCIAL_LINKS, TAGS } from '../data/siteData';

function InstagramIcon({ className }: { className?: string }) {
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
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function YoutubeIcon({ className }: { className?: string }) {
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
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TaoyuanClock() {
  const [label, setLabel] = useState('桃園 · --:--');
  const [sec, setSec] = useState(0);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setLabel(
        new Intl.DateTimeFormat('zh-Hant-TW', {
          timeZone: 'Asia/Taipei',
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(now),
      );
      setSec(
        Number(
          new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Taipei',
            second: '2-digit',
          }).format(now),
        ),
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="inline-flex items-center gap-3 rounded-3xl border border-glass-edge bg-card/80 py-2 pr-4 pl-2 shadow-card backdrop-blur-md">
      <svg viewBox="0 0 48 48" className="size-11 text-sage" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r="16"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.38"
          strokeWidth="1.25"
        />
        <circle
          cx="24"
          cy="24"
          r="10"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="1"
        />
        <g style={{ transform: `rotate(${sec * 6}deg)`, transformOrigin: '24px 24px' }}>
          <circle cx="24" cy="8" r="2.4" className="fill-maple-amber" />
        </g>
        <circle cx="24" cy="24" r="1.7" className="fill-ink" />
      </svg>
      <div className="text-left">
        <p className="text-xs text-subtle">桃園時間</p>
        <p className="font-display text-lg text-ink tabular-nums">{label}</p>
      </div>
    </div>
  );
}

export function HeroSection({ onPlayVideo }: { onPlayVideo: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      const input = document.createElement('textarea');
      input.value = window.location.href;
      input.style.position = 'fixed';
      document.body.append(input);
      input.select();
      const copied = document.execCommand('copy');
      input.remove();
      if (!copied) {
        window.prompt('分享頁面', window.location.href);
        return;
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <header id="section-hero" className="profile-page">
      <div className="hero-rise flex flex-col items-center text-center lg:items-start lg:text-left">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
          }}
          onClick={onPlayVideo}
          aria-label="播放動態影像"
          className="profile-orbit group relative my-10 rounded-full lg:ml-9"
        >
          <span className="orbit-cw absolute -inset-3 rounded-full border border-sage/50">
            <span className="orbit-counter-cw absolute -top-3.5 left-1/2 grid size-8 place-items-center rounded-full bg-sage text-xs text-paper">
              物理
            </span>
          </span>
          <span className="orbit-ccw absolute -inset-9 rounded-full border border-maple-amber/60">
            <span className="orbit-counter-ccw absolute top-1/2 -left-4 grid size-8 place-items-center rounded-full bg-maple-amber text-xs text-paper">
              AI
            </span>
          </span>
          <img
            src={PROFILE.avatar}
            alt="physics long 的頭像"
            className="size-32 rounded-full object-cover shadow-card-hover ring-4 ring-paper"
          />
          <span className="absolute right-1 bottom-0 flex size-9 items-center justify-center rounded-full bg-card text-ink shadow-card transition group-hover:bg-maple-amber">
            <Play className="size-4 translate-x-px" strokeWidth={2} />
          </span>
        </button>

        <h1 className="font-display text-4xl tracking-tight text-ink">{PROFILE.name}</h1>
        <p className="mt-2 text-sm text-muted">{PROFILE.handle}</p>
        <p className="mt-3 text-base font-medium text-ink">{PROFILE.role}</p>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">{PROFILE.bio}</p>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink">{PROFILE.now}</p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-glass-edge bg-card/85 px-4 text-sm font-medium text-ink shadow-card backdrop-blur-md transition duration-200 hover:-translate-y-px hover:bg-card-hover hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {copied ? (
              <Check className="size-3.5 text-sage" strokeWidth={2} />
            ) : (
              <Share2 className="size-3.5" strokeWidth={1.75} />
            )}
            {copied ? '已複製' : '分享頁面'}
          </button>
        </div>

        <ul className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
          {TAGS.map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-glass-edge bg-wash/80 px-3 py-1 text-xs font-medium text-ink backdrop-blur-sm"
            >
              {tag}
            </li>
          ))}
        </ul>

        <div className="mt-5">
          <TaoyuanClock />
        </div>

        <ul className="mt-5 flex items-center justify-center gap-2.5 lg:justify-start">
          {SOCIAL_LINKS.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target={s.href.startsWith('http') ? '_blank' : undefined}
                rel="noreferrer noopener"
                aria-label={s.label}
                className="flex size-11 items-center justify-center rounded-full border border-glass-edge bg-card/85 text-ink shadow-card backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-card-hover hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                {s.icon === 'instagram' && <InstagramIcon className="size-4" />}
                {s.icon === 'youtube' && <YoutubeIcon className="size-4" />}
                {s.icon === 'mail' && <Mail className="size-4" strokeWidth={1.75} />}
                {s.icon === 'x' && <XIcon className="size-4" />}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
