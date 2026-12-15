import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Compass,
  Footprints,
  Layers3,
  Map,
  Moon,
  Music2,
  Pause,
  Play,
  Route,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { PROFILE } from '../data/siteData';
import { guide } from '../three/Heroine';
import { STATIONS, TRAVEL_LABELS, backdrop, makeTrip, type TravelPref, type Trip } from '../three/stations';
import { StudioStage } from './StudioStage';

interface WorldProps {
  index: number;
  dark: boolean;
  children: ReactNode;
  modalOpen: boolean;
  onTheme: () => void;
  onVideo: () => void;
  onSelect: (index: number) => void;
  onExit: () => void;
}

const preferences = [
  { id: 'auto', icon: Route },
  { id: 'stairs', icon: Footprints },
  { id: 'swing', icon: Swing },
  { id: 'portal', icon: Sparkles },
] as const;

function Swing({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3h18M8 3 6 16m10-13 2 13M4 16h16l-1 3H5z" />
    </svg>
  );
}

function ObservatoryMark() {
  return (
    <svg
      className="observatory-mark"
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      aria-hidden="true"
    >
      <circle cx="30" cy="30" r="19.6" strokeWidth="1.1" />
      <ellipse cx="30" cy="30" rx="29" ry="10.5" transform="rotate(-34 30 30)" />
      <ellipse cx="30" cy="30" rx="13" ry="23" transform="rotate(-35 30 30)" strokeWidth="1.1" />
      <path
        d="M30 6c1.8 17.4 3.5 20.3 15.5 24C33.6 32.8 32 35 30 54c-2-19-3.6-21-15.5-24C26.4 26.3 28.2 23.5 30 6Z"
        fill="currentColor"
        stroke="none"
      />
      <circle cx="49" cy="12" r="2.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function MusicButton() {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const button = document.getElementById('fxFab');
    if (!button) return;
    const sync = () => setPlaying(button.classList.contains('playing'));
    const observer = new MutationObserver(sync);
    observer.observe(button, { attributes: true, attributeFilter: ['class'] });
    sync();
    return () => observer.disconnect();
  }, []);
  return (
    <button
      type="button"
      className="round-command"
      title={playing ? '暫停音樂' : '播放音樂'}
      aria-label={playing ? '暫停音樂' : '播放音樂'}
      aria-pressed={playing}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
      }}
      onClick={() => document.getElementById('fxPlay')?.click()}
    >
      {playing ? (
        <span className="now-playing" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : (
        <Music2 size={18} />
      )}
    </button>
  );
}

function StationNav({ index, select }: { index: number; select: (i: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const rail = track.current!;
    const button = rail.children[index] as HTMLElement;
    const move = () =>
      rail.scrollTo({
        left: button.offsetLeft - (rail.clientWidth - button.clientWidth) / 2,
        behavior: 'instant',
      });
    move();
    const ro = new ResizeObserver(move);
    ro.observe(rail);
    return () => ro.disconnect();
  }, [index]);
  return (
    <nav className="station-nav" aria-label="主題單元">
      <button className="step-arrow" type="button" aria-label="上一站" onClick={() => select(index - 1)}>
        <ChevronLeft />
      </button>
      <div className="station-track" ref={track}>
        {STATIONS.map(({ id, icon: Icon, label }, i) => (
          <button
            type="button"
            key={id}
            className="station-stop"
            aria-pressed={index === i}
            aria-current={index === i ? 'step' : undefined}
            onClick={() => select(i)}
          >
            <span className="stop-seal">
              <Icon size={23} strokeWidth={1.6} />
            </span>
            <span className="stop-label">{label}</span>
          </button>
        ))}
      </div>
      <button className="step-arrow" type="button" aria-label="下一站" onClick={() => select(index + 1)}>
        <ChevronRight />
      </button>
    </nav>
  );
}

function Welcome({
  index,
  open,
  select,
  video,
}: {
  index: number;
  open: () => void;
  select: (i: number) => void;
  video: () => void;
}) {
  const station = STATIONS[index];
  const isHome = index === 0;
  return (
    <section className="intro-plate" key={index} aria-labelledby="scene-title">
      {isHome ? (
        <button
          type="button"
          className="identity"
          onClick={open}
          title="個人簡介"
          aria-label="個人簡介 @physicslong"
        >
          <img src={PROFILE.avatar} alt="physics long 的頭像" />
          {PROFILE.handle}
          <span className="filigree" aria-hidden="true" />
        </button>
      ) : (
        <p className="unit-no">
          {String(index).padStart(2, '0')} / 07 <span className="filigree" aria-hidden="true" />
        </p>
      )}
      <h1 id="scene-title" className={isHome ? 'brand-display' : 'unit-display'}>
        {station.title}
      </h1>
      {isHome && <p className="vocation">{PROFILE.role}</p>}
      <p className="site-description">
        {station.description}
        {isHome && (
          <>
            <br />
            {PROFILE.now}
          </>
        )}
      </p>
      <div className="hero-commands">
        <button type="button" className="explore-button" onClick={() => (isHome ? select(1) : open())}>
          <Compass size={20} strokeWidth={1.7} />
          {isHome ? '開始探索' : '進入單元'}
          <ArrowRight size={18} />
        </button>
        {isHome ? (
          <button
            type="button"
            className="video-command"
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
            }}
            onClick={video}
          >
            <span>
              <Play size={15} strokeWidth={1.5} fill="currentColor" />
            </span>
            播放動態影像
          </button>
        ) : (
          <button type="button" className="video-command" onClick={() => select(index + 1)}>
            下一站
            <ArrowRight size={19} />
          </button>
        )}
      </div>
    </section>
  );
}

export function PhysicsWorld3D({
  index,
  children,
  dark,
  onTheme,
  onVideo,
  onSelect,
  onExit,
  modalOpen,
}: WorldProps) {
  const [map, setMap] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [detail, setDetail] = useState(index !== 0);
  const [menu, setMenu] = useState(false);
  const [tour, setTour] = useState(false);
  const [method, setMethod] = useState<TravelPref>('auto');
  const menuRef = useRef<HTMLDivElement>(null);
  const station = STATIONS[index];
  const MethodIcon = preferences.find((p) => p.id === (trip?.method ?? method))!.icon;

  const arrive = useCallback(() => {
    setTrip(null);
    setDetail(!tour && index !== 0);
  }, [tour, index]);

  const travel = useCallback(
    (n: number, automatic = false) => {
      const i = (n + STATIONS.length) % STATIONS.length;
      setMap(false);
      setMenu(false);
      if (!automatic) setTour(false);
      if (i === index) {
        setTrip(null);
        setDetail(map ? index !== 0 : !detail);
        return;
      }
      const cover = new Image();
      cover.src = backdrop(STATIONS[i]);
      const noAnimation = method === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTrip(noAnimation ? null : makeTrip(index, i, method));
      setDetail(noAnimation && !automatic && i !== 0);
      onSelect(i);
    },
    [index, onSelect, method, map, detail],
  );

  useLayoutEffect(() => {
    guide.next = () => travel(index + 1);
    return () => {
      guide.next = null;
    };
  }, [travel, index]);

  useEffect(() => {
    if (!trip) return;
    // Keep navigation usable in a throttled background tab, too.
    const timer = window.setTimeout(arrive, trip.duration + 300);
    return () => window.clearTimeout(timer);
  }, [trip, arrive]);

  useEffect(() => {
    if (!tour || map || trip || modalOpen || menu || detail) return;
    const timer = window.setTimeout(() => travel(index + 1, true), 6000);
    return () => window.clearTimeout(timer);
  }, [tour, modalOpen, menu, detail, map, index, trip, travel]);

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    function keyboard(e: KeyboardEvent) {
      if (modalOpen || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('#fxPanel.open')) return;
      const el = e.target as HTMLElement;
      if (el.closest('input,select,textarea,video,[contenteditable=true],#fxHero,#fxPanel')) return;
      if (e.key === 'Escape') {
        if (menu) setMenu(false);
        else if (trip) arrive();
        else if (map) setMap(false);
        else if (detail) setDetail(false);
        else if (tour) setTour(false);
      } else if (
        !menu &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
        !el.closest('.reading-panel')
      ) {
        e.preventDefault();
        travel(index + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    }
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', keyboard, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', keyboard, true);
    };
  }, [menu, tour, modalOpen, map, detail, trip, arrive, travel, index]);

  const home = () => {
    if (index) travel(0);
    else if (map) setMap(false);
    else travel(0);
  };

  return (
    <main
      className="studio"
      data-view={trip ? 'travel' : map ? 'map' : 'room'}
      data-unit={station.id}
      data-open={detail}
    >
      <StudioStage
        index={index}
        trip={trip}
        map={map}
        reading={detail}
        arrive={arrive}
        enter={travel}
        overview={() => {
          // Pulling back past the room's panorama lifts out to the all-units
          // overview of the archipelago.
          setMap(true);
          setTrip(null);
          setTour(false);
          setDetail(false);
        }}
      />
      <header className="sky-header">
        <button type="button" onClick={home} aria-label="physics long 首頁" className="sky-wordmark">
          <ObservatoryMark />
          <span>physics long</span>
        </button>
        <div className="sky-tools">
          <button
            type="button"
            className="text-command map-command"
            aria-label={map ? '返回單元' : '單元地圖'}
            aria-pressed={map}
            onClick={() => {
              setMap(!map);
              setTrip(null);
              setTour(false);
              setDetail(false);
            }}
          >
            <Map size={19} />
            <span>{map ? '返回單元' : '單元地圖'}</span>
          </button>
          <div ref={menuRef} className="route-picker">
            <button
              type="button"
              className="text-command"
              aria-label="巡場方式"
              aria-expanded={menu}
              aria-controls="route-list"
              onClick={() => setMenu(!menu)}
            >
              {tour ? <Pause size={17} /> : <Footprints size={19} />}
              <span>{tour ? '導覽中' : method === 'auto' ? '巡場方式' : TRAVEL_LABELS[method]}</span>
              <ChevronDown className="picker-arrow" size={14} />
            </button>
            {menu && (
              <div className="route-list" id="route-list" role="group" aria-label="前往方式">
                {preferences.map(({ id, icon: Icon }) => (
                  <button
                    type="button"
                    aria-pressed={id === method}
                    key={id}
                    onClick={() => {
                      setMethod(id);
                      setMenu(false);
                    }}
                  >
                    <Icon size={18} />
                    {TRAVEL_LABELS[id]}
                    {id === method && <Check size={16} />}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={tour}
                  className="tour-toggle"
                  onClick={() => {
                    setMenu(false);
                    if (!tour) {
                      setDetail(false);
                      setMap(false);
                      if (!trip) travel(index + 1, true);
                    }
                    setTour(!tour);
                  }}
                >
                  {tour ? <Pause size={17} /> : <Play size={17} />}
                  {tour ? '停止導覽' : '自動導覽'}
                </button>
              </div>
            )}
          </div>
          <span className="sky-separator" />
          <MusicButton />
          <button
            type="button"
            className="round-command"
            aria-label="切換主題"
            title="切換主題"
            onClick={onTheme}
          >
            {dark ? <Sun size={19} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className="edition"
            aria-label="返回 2D 網站"
            title="返回 2D 網站"
            onClick={onExit}
          >
            <Layers3 size={18} />
            <span>
              2D<span className="edition-tail"> 網站</span>
            </span>
          </button>
        </div>
      </header>

      {trip ? (
        <aside className="trip-indicator" data-method={trip.method}>
          <div aria-live="polite">
            <MethodIcon size={17} />
            {TRAVEL_LABELS[trip.method]}
            <span>/</span>
            {station.label}
          </div>
          <button type="button" onClick={arrive}>
            直接抵達
            <ChevronsRight size={16} />
          </button>
        </aside>
      ) : map ? (
        <div className="map-caption" aria-live="polite">
          按住左鍵或右鍵拖曳旋轉・滾輪縮放・點選單元前往
        </div>
      ) : detail ? (
        <div className="reading-panel" role="region" aria-label={`${station.label}內容`} key={station.id}>
          <button
            type="button"
            aria-label="收合單元"
            title="收合單元"
            className="fold-panel"
            onClick={() => setDetail(false)}
          >
            <X size={19} />
          </button>
          <div className="unit-scroll" tabIndex={0}>
            {children}
          </div>
        </div>
      ) : (
        <Welcome
          index={index}
          open={() => {
            setTour(false);
            setDetail(true);
          }}
          select={travel}
          video={onVideo}
        />
      )}
      <StationNav index={index} select={travel} />
    </main>
  );
}
