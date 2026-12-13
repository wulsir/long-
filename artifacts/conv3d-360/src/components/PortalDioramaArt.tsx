import { cn } from '../utils/cn';

type PortalKind = 'game' | 'animation' | 'developing' | 'resource';

function getArtType(title: string) {
  if (title.includes('油滴')) return 'oil';
  if (title.includes('拉塞福')) return 'rutherford';
  if (title.includes('湯姆')) return 'beam';
  if (title.includes('單擺')) return 'pendulum';
  if (title.includes('牛頓')) return 'force';
  if (title.includes('歐姆')) return 'circuit';
  if (title.includes('摩擦')) return 'friction';
  if (title.includes('進度')) return 'developing';
  return 'orbit';
}

export function PortalDioramaArt({ title, kind }: { title: string; kind: PortalKind }) {
  const type = getArtType(title);
  const eyebrow =
    kind === 'game'
      ? 'PHYSICS / PLAY'
      : kind === 'developing'
        ? 'IN PROGRESS'
        : kind === 'resource'
          ? 'INTERACTIVE'
          : 'LAB / SIMULATION';

  const toneBg =
    kind === 'game'
      ? 'from-maple-amber/22 via-wash/70 to-sage/16'
      : kind === 'developing'
        ? 'from-maple-rust/18 via-wash/65 to-maple-amber/12'
        : kind === 'resource'
          ? 'from-sage/22 via-wash/70 to-maple-amber/12'
          : 'from-sage/18 via-wash/65 to-maple-amber/10';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'diorama-stage relative h-28 w-full rounded-2xl border border-glass-edge bg-gradient-to-br',
        toneBg
      )}
    >
      {/* Perspective 3D floor grid */}
      <div className="diorama-grid" />

      {/* Soft ambient volumetric glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--card) 55%, transparent), transparent 65%)',
        }}
      />

      {/* Floating 3D-layered apparatus */}
      <div
        className="relative flex h-full w-full items-center justify-center"
        style={{ transform: 'translateZ(20px)', transformStyle: 'preserve-3d' }}
      >
        {type === 'orbit' && (
          <div className="relative flex size-20 items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
            <div
              className="absolute inset-0 rounded-full border-2 border-sage/60"
              style={{ animation: 'dioramaSpin3D 9s linear infinite' }}
            />
            <div
              className="absolute inset-2 rounded-full border-2 border-maple-amber/70"
              style={{ transform: 'rotateY(62deg) rotateX(22deg)', animation: 'dioramaSpin 12s linear infinite reverse' }}
            />
            <div
              className="size-7 rounded-full shadow-lg"
              style={{
                background: 'radial-gradient(circle at 32% 30%, #f3d2a2, #c47a3a 65%, #7c421b)',
                animation: 'dioramaFloat 3.4s ease-in-out infinite',
              }}
            />
          </div>
        )}

        {type === 'oil' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <rect x="34" y="12" width="152" height="5" rx="2.5" className="fill-sage/75" />
            <rect x="34" y="79" width="152" height="5" rx="2.5" className="fill-maple-amber/75" />
            {[56, 86, 134, 164].map((x) => (
              <path
                key={x}
                d={`M${x} 20v56`}
                stroke="currentColor"
                className="text-sage/40"
                strokeDasharray="4 4"
                strokeWidth="1.3"
              />
            ))}
            <g style={{ transformOrigin: '110px 48px', animation: 'dioramaFloat 2.8s ease-in-out infinite' }}>
              <circle cx="110" cy="48" r="9" fill="url(#oilGrad)" />
              <path d="M110 21v14m0 26v14" stroke="var(--maple-amber)" strokeWidth="2" strokeLinecap="round" />
              <path d="m106 26 4-5 4 5m-8 44 4 5 4-5" stroke="var(--maple-amber)" strokeWidth="1.8" strokeLinecap="round" />
            </g>
            <defs>
              <radialGradient id="oilGrad" cx="35%" cy="32%">
                <stop offset="0%" stopColor="#f8e0b8" />
                <stop offset="65%" stopColor="#c47a3a" />
                <stop offset="100%" stopColor="#7a3e19" />
              </radialGradient>
            </defs>
          </svg>
        )}

        {type === 'rutherford' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <path
              d="M20 42 C 70 42, 92 22, 128 18 C 158 15, 180 28, 200 20"
              stroke="var(--sage)"
              strokeWidth="1.8"
              strokeDasharray="6 4"
              style={{ animation: 'dioramaDash 2.2s linear infinite' }}
            />
            <path
              d="M20 58 C 72 58, 92 68, 120 76 C 148 84, 174 68, 200 74"
              stroke="var(--maple-amber)"
              strokeWidth="1.8"
              strokeDasharray="6 4"
              style={{ animation: 'dioramaDash 2.6s linear infinite' }}
            />
            <circle
              cx="112"
              cy="48"
              r="11"
              fill="url(#nucGrad)"
              style={{ transformOrigin: '112px 48px', animation: 'dioramaPulse 2.4s ease-in-out infinite' }}
            />
            <circle cx="112" cy="48" r="20" stroke="var(--maple-amber)" strokeOpacity="0.3" strokeWidth="1" />
            <defs>
              <radialGradient id="nucGrad" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#f5cfa0" />
                <stop offset="60%" stopColor="#b35a32" />
                <stop offset="100%" stopColor="#5e2715" />
              </radialGradient>
            </defs>
          </svg>
        )}

        {type === 'beam' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <rect x="44" y="18" width="132" height="6" rx="3" className="fill-sage/75" />
            <rect x="44" y="72" width="132" height="6" rx="3" className="fill-ink/30" />
            <path
              d="M26 50 H 86 C 118 50, 126 30, 158 30 H 192"
              stroke="var(--maple-amber)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="10 5"
              style={{ animation: 'dioramaDash 1.4s linear infinite' }}
            />
            <circle cx="28" cy="50" r="5.5" className="fill-sage" />
            <circle cx="192" cy="30" r="6" className="fill-maple-amber" />
          </svg>
        )}

        {type === 'pendulum' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <path d="M62 20 A 56 56 0 0 0 158 20" stroke="var(--sage)" strokeOpacity="0.3" strokeDasharray="3 4" />
            <line x1="80" y1="14" x2="140" y2="14" stroke="var(--ink)" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
            <g style={{ transformOrigin: '110px 14px', animation: 'dioramaSwing 2.6s ease-in-out infinite' }}>
              <line x1="110" y1="14" x2="110" y2="68" stroke="var(--sage)" strokeWidth="2" />
              <circle cx="110" cy="70" r="10.5" fill="url(#pendGrad)" />
            </g>
            <defs>
              <radialGradient id="pendGrad" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#f5dfb6" />
                <stop offset="65%" stopColor="#c9a66b" />
                <stop offset="100%" stopColor="#7a5e2d" />
              </radialGradient>
            </defs>
          </svg>
        )}

        {type === 'force' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <line x1="24" y1="74" x2="196" y2="74" stroke="var(--ink)" strokeOpacity="0.28" strokeWidth="2" />
            <g style={{ animation: 'dioramaSlide 3s ease-in-out infinite' }}>
              {/* 3D isometric-ish block */}
              <polygon points="84,42 96,32 142,32 130,42" className="fill-sage/45" />
              <polygon points="130,42 142,32 142,64 130,74" className="fill-sage/75" />
              <rect x="84" y="42" width="46" height="32" rx="3" className="fill-sage" />
              <path d="M40 58 H 76" stroke="var(--maple-amber)" strokeWidth="2.6" strokeLinecap="round" />
              <path d="m70 53 7 5-7 5" stroke="var(--maple-amber)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M148 58 H 180" stroke="var(--maple-rust)" strokeWidth="2.2" strokeLinecap="round" />
              <path d="m174 53 7 5-7 5" stroke="var(--maple-rust)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        )}

        {type === 'circuit' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <rect
              x="44"
              y="22"
              width="132"
              height="52"
              rx="10"
              stroke="var(--sage)"
              strokeWidth="2.2"
              strokeDasharray="8 5"
              style={{ animation: 'dioramaDash 1.8s linear infinite' }}
            />
            <rect x="86" y="15" width="48" height="14" rx="4" className="fill-maple-amber" />
            <rect x="96" y="67" width="28" height="14" rx="3" className="fill-sage" />
            <circle cx="44" cy="48" r="4.5" className="fill-maple-amber" />
            <circle cx="176" cy="48" r="4.5" className="fill-maple-amber" />
          </svg>
        )}

        {type === 'friction' && (
          <svg viewBox="0 0 220 96" className="h-24 w-full" fill="none">
            <line x1="26" y1="72" x2="194" y2="72" stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="2.4" />
            {[36, 56, 76, 96, 116, 136, 156, 176].map((x) => (
              <line key={x} x1={x} y1="72" x2={x - 6} y2="80" stroke="var(--ink)" strokeOpacity="0.2" strokeWidth="1.5" />
            ))}
            <polygon points="82,40 94,30 140,30 128,40" className="fill-maple-amber/50" />
            <polygon points="128,40 140,30 140,62 128,72" className="fill-maple-amber/80" />
            <rect x="82" y="40" width="46" height="32" rx="3" className="fill-maple-amber" />
            {/* Normal force arrow */}
            <path d="M108 36 V 14" stroke="var(--sage)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="m103 20 5-6 5 6" stroke="var(--sage)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            {/* Friction arrow */}
            <path d="M80 68 H 48" stroke="var(--maple-rust)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="m54 63-6 5 6 5" stroke="var(--maple-rust)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}

        {type === 'developing' && (
          <div className="relative flex size-16 items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
            <div
              className="absolute inset-0 rounded-xl border-2 border-dashed border-maple-amber/70"
              style={{ animation: 'dioramaSpin 14s linear infinite' }}
            />
            <div
              className="absolute inset-3 rounded-lg border-2 border-sage/60"
              style={{ animation: 'dioramaSpin 9s linear infinite reverse' }}
            />
            <div className="size-3 rounded-full bg-maple-amber" style={{ animation: 'dioramaPulse 2s ease-in-out infinite' }} />
          </div>
        )}
      </div>

      <span className="absolute top-2.5 left-3 rounded-full bg-card/80 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-subtle backdrop-blur-sm">
        {eyebrow}
      </span>
    </div>
  );
}
