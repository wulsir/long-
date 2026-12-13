import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Box, Moon, Sun } from 'lucide-react';
import {
  CATEGORY_TABS,
  getTaipeiWeekdayIndex,
  gradeLogicQuiz,
  gradePhysicsQuiz,
  LOGIC_QUIZ,
  PHYSICS_QUIZ,
  PROFILE,
  type CategoryId,
  type FeaturedLink,
} from './data/siteData';
import { STATIONS, type StationId } from './three/stations';
import { PhysicsWorld3D } from './components/PhysicsWorld3D';
import { AtmosphereDock } from './components/AtmosphereDock';
import { Heatmap3D } from './components/Heatmap3D';
import { HeroSection } from './components/HeroSection';
import { MediaViewer, QuizModal, SubLinksModal, VideoModal, type MediaEntry } from './components/Modals';
import {
  ArticlesSection,
  FeaturedLinksSection,
  PhysicsPortalSection,
  PhysicsSlipSection,
  RecentActivitySection,
  WeeklyRhythmSection,
} from './components/Units';

type Dialog = 'video' | 'logic' | 'physics' | FeaturedLink | null;

function Credits() {
  return (
    <footer className="site-credits">
      <p>
        © {new Date().getFullYear()} {PROFILE.name}
      </p>
      <p>
        音樂：蕭邦〈練習曲 Op.10 No.3・離別〉
        <br />
        鋼琴：Edward Neeman（Musopen 公有領域演奏）
      </p>
    </footer>
  );
}

export function App() {
  const [immersive, setImmersive] = useState(() => new URLSearchParams(location.search).get('mode') !== '2d');
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [active, setActive] = useState(0);
  const [category, setCategory] = useState<CategoryId>('all');
  const [modal, setModal] = useState<Dialog>(null);
  const [viewer, setViewer] = useState<MediaEntry | null>(null);
  const [frequency, setFrequency] = useState(0.75);
  const [wavelength, setWavelength] = useState(8);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [today, setToday] = useState(() => getTaipeiWeekdayIndex());
  const resume = useRef<StationId | null>(null);
  const openIntro = useCallback(() => setModal('video'), []);
  const closeModal = useCallback(() => setModal(null), []);

  useEffect(() => {
    const timer = window.setInterval(() => setToday(getTaipeiWeekdayIndex()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', immersive ? '#070e20' : dark ? '#12110f' : '#f4f1ec');
  }, [immersive, dark]);

  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem('physics-theme', dark ? 'light' : 'dark');
    } catch {
      /* private browsing */
    }
  }

  // Mount only one copy of each unit. The 3D reading surface and the 2D list
  // share the same components and actions, including nested menus and quizzes.
  function unit(id: StationId) {
    switch (id) {
      case 'hero':
        return (
          <>
            <HeroSection onPlayVideo={openIntro} />
            {immersive && <Credits />}
          </>
        );
      case 'lab':
        return <PhysicsPortalSection />;
      case 'links':
        return (
          <FeaturedLinksSection
            onQuiz={() => setModal('logic')}
            onPhysicsQuiz={() => setModal('physics')}
            onOpenSubLinks={setModal}
          />
        );
      case 'slip':
        return (
          <PhysicsSlipSection
            freq={frequency}
            wavelength={wavelength}
            onChangeFreq={setFrequency}
            onChangeWavelength={setWavelength}
            dark={dark}
          />
        );
      case 'rhythm':
        return (
          <WeeklyRhythmSection selectedDay={pickedDay ?? today} todayIdx={today} onSelectDay={setPickedDay} />
        );
      case 'heatmap':
        return <Heatmap3D />;
      case 'archive':
        return <ArticlesSection />;
      case 'activity':
        return <RecentActivitySection />;
    }
  }

  useEffect(() => {
    if (!immersive) return;
    // Original labs and the game run in a viewer over the scene. Modified
    // clicks, downloads, mail and third-party links keep their native behavior.
    const handleMedia = (e: MouseEvent) => {
      if (e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || !(e.target instanceof Element))
        return;
      const a = e.target.closest<HTMLAnchorElement>('a[href]');
      if (!a || a.origin !== location.origin || a.closest('.media-viewer') || a.hasAttribute('download'))
        return;
      e.preventDefault();
      const title = a.dataset.title ?? a.textContent?.trim() ?? PROFILE.name;
      setViewer({ title, url: a.href });
    };
    document.addEventListener('click', handleMedia, true);
    return () => document.removeEventListener('click', handleMedia, true);
  }, [immersive]);

  const returnToReading = () => {
    const destination = STATIONS[active];
    if (category !== 'all' && category !== destination.category) setCategory('all');
    resume.current = destination.id;
    setImmersive(false);
  };

  function enterWorld() {
    const readingLine = Math.min(innerHeight * 0.36, 250);
    let current = 0;
    if (scrollY > 5 || category !== 'all') {
      STATIONS.forEach(({ id }, i) => {
        const el = document.getElementById(`section-${id}`);
        if (el && el.getBoundingClientRect().top < readingLine) current = i;
      });
    }
    setActive(current);
    setImmersive(true);
  }

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('in-world', immersive);
    if (immersive) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (resume.current) {
      const id = resume.current;
      resume.current = null;
      if (id === 'hero') window.scrollTo({ top: 0, behavior: 'instant' });
      else document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    return () => document.documentElement.classList.remove('in-world');
  }, [immersive]);

  const sub = modal && typeof modal === 'object' ? modal : null;
  return (
    <>
      <AtmosphereDock />
      {immersive ? (
        <PhysicsWorld3D
          index={active}
          dark={dark}
          onSelect={setActive}
          onTheme={toggleTheme}
          onExit={returnToReading}
          onVideo={openIntro}
          modalOpen={!!modal || !!viewer}
        >
          {unit(STATIONS[active].id)}
        </PhysicsWorld3D>
      ) : (
        <div className="paper-mode">
          <div className="paper-tools">
            <button type="button" onClick={enterWorld} aria-label="切換 3D 網站">
              <Box size={17} />
              3D 網站
            </button>
            <button type="button" aria-label="切換主題" onClick={toggleTheme}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          <main className="paper-layout">
            {unit('hero')}
            <div className="paper-content">
              <div role="tablist" aria-label="內容分類" className="paper-filter">
                {CATEGORY_TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    title={t.hint}
                    aria-selected={category === t.id}
                    onClick={() => {
                      setCategory(t.id);
                      document
                        .querySelector('.paper-content')
                        ?.scrollIntoView({ behavior: 'instant', block: 'start' });
                    }}
                  >
                    {t.label} <span>{t.count}</span>
                  </button>
                ))}
              </div>
              {STATIONS.slice(1)
                .filter((s) => category === 'all' || s.category === category)
                .map((s) => (
                  <div className="reading-unit" key={s.id}>
                    {unit(s.id)}
                  </div>
                ))}
              <Credits />
            </div>
          </main>
        </div>
      )}
      <VideoModal open={modal === 'video'} onClose={closeModal} />
      <SubLinksModal open={!!sub} title={sub?.title ?? ''} links={sub?.subLinks ?? []} onClose={closeModal} />
      <QuizModal
        open={modal === 'logic'}
        title="基礎邏輯"
        ariaLabel="基礎邏輯測驗"
        intro="十題基礎推論，每題 10 分，滿分 100。選完立刻看到對錯與解析，再進入下一題。"
        questions={LOGIC_QUIZ}
        grade={gradeLogicQuiz}
        storageKey="physics-logic-quiz-best"
        onClose={closeModal}
      />
      <QuizModal
        open={modal === 'physics'}
        title="物理概念"
        ariaLabel="物理概念測驗"
        intro="十題物理核心概念，每題 10 分，滿分 100。選完立刻看到對錯與解析，再進入下一題。"
        questions={PHYSICS_QUIZ}
        grade={gradePhysicsQuiz}
        storageKey="physics-physics-quiz-best"
        onClose={closeModal}
      />
      {viewer && <MediaViewer media={viewer} onClose={() => setViewer(null)} />}
    </>
  );
}

export default App;
