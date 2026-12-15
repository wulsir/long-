import avatarImg from '../assets/avatar.jpg';

// Same-origin now: the game, the lab animations and the AI films live in this
// project's public/ folder, so links stay relative and work on any host.
export const ORIGIN = '';

export function resolveUrl(href: string): string {
  if (!href) return href;
  if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('#')) {
    return href;
  }
  if (href.startsWith('/')) return href;
  return `/${href}`;
}

export const PROFILE = {
  name: 'physics long',
  handle: '@physicslong',
  role: '物理教師 · AI 設計師',
  bio: '用 AI 記錄日常，把想法做成可以分享的東西。',
  now: '此刻在剪物理實驗動畫，筆記和邏輯小測已經可以看。',
  email: 'wul@go.ymhs.tyc.edu.tw',
  avatar: avatarImg,
  video: '/intro.mp4',
  audio: '/audio/chopin-tristesse.mp3',
};

export const TAGS = ['力學演示', '實驗動畫', '邏輯小測'] as const;

export interface SubLink {
  label: string;
  href?: string;
  note?: string;
  children?: SubLink[];
}

export interface FeaturedLink {
  title: string;
  subtitle: string;
  href: string;
  icon: 'github' | 'brain' | 'book' | 'spark' | 'mail';
  action?: 'quiz' | 'physicsQuiz';
  subLinks?: SubLink[];
}

export const FEATURED_LINKS: FeaturedLink[] = [
  {
    title: '作品集',
    subtitle: 'AI 與設計選集',
    href: 'https://github.com/wulsir',
    icon: 'github',
    subLinks: [
      { label: 'GitHub 連結', href: 'https://github.com/wulsir' },
      {
        label: 'AI 歌曲',
        children: [
          { label: '天色已暗', href: resolveUrl('/ai-songs/tianse-yi-an-tu-pian-ban-mv.mp4') },
          { label: '隔著一場夢', href: resolveUrl('/ai-songs/ge-zhe-yi-chang-meng-mv.mp4') },
          { label: '第3首AI歌手歌曲', href: resolveUrl('/ai-songs/di-3-shou-ai-ge-shou-ge-qu.mp4') },
        ],
      },
      { label: 'AI 動畫製作', href: resolveUrl('/ai-animation/mi-gong-dong-hua-1.mp4') },
      { label: 'AI短劇', href: resolveUrl('/ai-short/en-qing-1ji.mp4') },
    ],
  },
  {
    title: '基礎邏輯',
    subtitle: 'AI 教育 · 互動測驗 · 滿分 100',
    href: '#logic-quiz',
    icon: 'brain',
    action: 'quiz',
  },
  {
    title: '物理概念',
    subtitle: '力學 · 波動 · 能量 · 互動答題',
    href: '#physics-quiz',
    icon: 'brain',
    action: 'physicsQuiz',
  },
  {
    title: 'AI 寫作筆記',
    subtitle: '文章隨想、影片與遊戲製作',
    href: '#notes',
    icon: 'book',
    subLinks: [
      {
        label: 'AI 文章隨想',
        href: 'https://docs.google.com/document/d/1ENKuMIIA1HyTDJHCnG4mq206ToJYElJZ/edit?usp=drive_link&ouid=104819613392939956914&rtpof=true&sd=true',
      },
      { label: '影片製作', note: '這一輯還在剪。想先看內容，從文章隨想開始。' },
      { label: '遊戲製作', note: '互動小遊戲還在排進站內，基礎邏輯可以先玩。' },
    ],
  },
  {
    title: '免費 AI 資源',
    subtitle: '五個常用 AI，兩個工作流助手',
    href: '#tools',
    icon: 'spark',
    subLinks: [
      { label: 'Claude', href: 'https://claude.ai/' },
      { label: 'ChatGPT', href: 'https://chatgpt.com/' },
      { label: 'Grok', href: 'https://grok.com/' },
      { label: 'Meta AI', href: 'https://www.meta.ai/' },
      { label: 'Gemini', href: 'https://gemini.google.com/' },
      {
        label: '工作流 AI',
        children: [
          { label: 'Hermes agent', href: 'https://hermes-agent.nousresearch.com/' },
          { label: 'Manus', href: 'https://manus.im/' },
        ],
      },
    ],
  },
  {
    title: '合作洽詢',
    subtitle: '品牌、AI 與設計案件',
    href: `mailto:${PROFILE.email}`,
    icon: 'mail',
  },
];

export const SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://instagram.com/physicslong', icon: 'instagram' as const },
  { label: 'X', href: 'https://x.com/physicslong', icon: 'x' as const },
  { label: 'YouTube', href: 'https://www.youtube.com/@Quantumlogic-rd1sv', icon: 'youtube' as const },
  { label: 'Email', href: `mailto:${PROFILE.email}`, icon: 'mail' as const },
];

export const GAMES = [
  {
    title: '原理之戰：物理法則 3D',
    href: resolveUrl('/physics-game/'),
    note: '3D 開放世界，用物理原理解任務。',
  },
];

export const LAB_LINKS = [
  {
    label: '教學影片',
    href: 'https://youtu.be/TmxfccWpFWo?si=-bvrT1cRg63NRD0K',
    note: '一堂已經上線的物理 AI 課。',
  },
  {
    label: '摩擦力觀察室',
    href: resolveUrl('/friction-experiment-learning.html'),
    note: '靜摩擦係數互動實驗與學習單。',
  },
  {
    label: '密立根油滴',
    href: resolveUrl('/物理實驗動畫/Millikan-Oil-Drop.html'),
    note: '油滴實驗互動模擬。',
  },
  {
    label: '拉塞福散射',
    href: resolveUrl('/物理實驗動畫/rutherford_scattering.html'),
    note: 'α 粒子散射動畫。',
  },
  {
    label: '湯姆射線管',
    href: resolveUrl('/物理實驗動畫/thomson_crt.html'),
    note: '陰極射線管動畫。',
  },
  {
    label: '單擺與能量',
    href: resolveUrl('/物理實驗動畫/pendulum_energy.html'),
    note: '週期、動能位能互換。',
  },
  {
    label: '牛頓三大定律',
    href: resolveUrl('/物理實驗動畫/newton_laws.html'),
    note: '慣性、F = ma、作用反作用。',
  },
  {
    label: '歐姆定律 V = IR',
    href: resolveUrl('/物理實驗動畫/ohms_law.html'),
    note: 'V–I 圖與斜率 1/R。',
  },
  {
    label: '全部動畫（目錄）',
    href: resolveUrl('/物理實驗動畫/'),
    note: '六支動畫的總覽頁。',
  },
];

export const PORTAL_HINTS: Record<string, string> = {
  '原理之戰：物理法則 3D': '把力學原理帶進任務情境，邊玩邊檢驗假設。',
  摩擦力觀察室: '改變法向力，觀察最大靜摩擦力如何改變。',
  密立根油滴: '調整電場，觀察油滴在重力與電力間的平衡。',
  拉塞福散射: '改變瞄準方向，觀察 α 粒子如何揭示原子核。',
  湯姆射線管: '追蹤陰極射線在電場中的偏轉方向。',
  單擺與能量: '看擺錘在最高點與最低點交換位能和動能。',
  牛頓三大定律: '從慣性、合力到作用力與反作用力看運動變化。',
  '歐姆定律 V = IR': '比較電壓與電流，從 V–I 圖讀出電阻。',
};

export const ANIMATION_PROGRESS_TEXT =
  '六支實驗動畫已上線：密立根油滴、拉塞福散射、湯姆射線管、單擺、牛頓定律、歐姆定律。';

export interface PhysicsSlip {
  field: string;
  formula: string;
  title: string;
  line: string;
  classroom: string;
}

export const PHYSICS_SLIPS: PhysicsSlip[] = [
  {
    field: '力學',
    formula: 'T = 2π√(L/g)',
    title: '單擺',
    line: '小角度時，週期幾乎只跟繩長有關。',
    classroom: '我會先問：換成更重的砝碼，會不會更快回到原點？多數人點頭，然後一起看它沒有。',
  },
  {
    field: '力學',
    formula: 's = ½gt²',
    title: '落體',
    line: '忽略空氣的時候，重的和輕的一起落地。',
    classroom: '兩張紙，一張揉成團。同時放手，團先到。不是因為比較重，是空氣來不及拖住它。',
  },
  {
    field: '力學',
    formula: 'F₁₂ = −F₂₁',
    title: '作用力',
    line: '你推牆的時候，牆也在推你，而且一樣大。',
    classroom: '力一定成對，但作用在不同物體上。所以「互相抵消」常常是受力圖畫錯的開始。',
  },
  {
    field: '電磁',
    formula: 'V = IR',
    title: '歐姆',
    line: '電壓、電流、電阻。先畫電路，再代這條。',
    classroom: '串聯先想分壓，並聯先想分流。公式很短，圖畫錯就全錯。',
  },
  {
    field: '波動',
    formula: 'v = fλ',
    title: '波速',
    line: '頻率變了，波長通常跟著變。波速先別急著改。',
    classroom: '同一條繩、同一種介質，速度多半先當常數。聲音是縱波，光是橫波，這條式子兩邊都用得上。',
  },
  {
    field: '能量',
    formula: 'mgh = ½mv²',
    title: '交換',
    line: '擺到最高點幾乎停住，最低點跑得最快。',
    classroom: '高度換成速度，中間沒有憑空消失。摩擦會偷走一點，所以它不會永遠擺下去。',
  },
  {
    field: '近代',
    formula: 'Δx·Δp ≥ ℏ/2',
    title: '測不準',
    line: '位置看得越準，動量就越糊。這不是儀器壞了。',
    classroom: '如果只先記一句：測量本身會打擾那個被測量的東西。數學可以晚一點再補。',
  },
];

export const WEEKLY_RHYTHM = [
  { day: '一', title: '備課', line: '把這週要演示的現象，收成課堂上一次做得完的步驟。' },
  { day: '二', title: '力學', line: '單擺、落體、受力圖。先看現象，再寫式子。' },
  { day: '三', title: '動畫', line: '把今天的演示拆成物理 AI 實驗動畫的鏡頭。' },
  { day: '四', title: '邏輯', line: '十分鐘基礎推論。充分條件和否定句最容易摔。' },
  { day: '五', title: '筆記', line: '把這週的想法收成可以分享的文章或影片。' },
  { day: '六', title: '寫作', line: '短篇與隨想。不一定跟物理有關，但跟把話說清楚有關。' },
  { day: '日', title: '留白', line: '不排進度。音樂開著就好。' },
] as const;

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  keywords: string[];
  href: string;
  date: string;
}

export const ARTICLES: Article[] = [
  {
    id: 'ai-reflections',
    title: 'AI 文章隨想',
    excerpt: '用 AI 記錄日常，把想法做成可以分享的東西。從物理教學到 AI 設計，記錄每個靈光乍現的瞬間。',
    keywords: ['AI', '隨想', '記錄', '分享', '教學'],
    href: 'https://docs.google.com/document/d/1ENKuMIIA1HyTDJHCnG4mq206ToJYElJZ/edit?usp=drive_link&ouid=104819613392939956914&rtpof=true&sd=true',
    date: '09-27',
  },
  {
    id: 'fate-awakening',
    title: '宿命的喚醒',
    excerpt: '短篇散文。關於記憶、時間，和那些以為忘記卻又想起的時刻。',
    keywords: ['散文', '宿命', '記憶', '時間'],
    href: 'https://docs.google.com/document/d/1ENKuMIIA1HyTDJHCnG4mq206ToJYElJZ/edit?usp=drive_link&ouid=104819613392939956914&rtpof=true&sd=true',
    date: '09-27',
  },
  {
    id: 'physics-teacher-daily-02',
    title: '物理教師日常 — 課程實錄 #02',
    excerpt: '備課、演示、學生提問。把一堂課的節奏記錄下來，回頭看哪些地方可以更好。',
    keywords: ['物理', '教學', '課程', '實錄', '教師'],
    href: 'https://www.youtube.com/@Quantumlogic-rd1sv',
    date: '09-26',
  },
  {
    id: 'physics-ai-teaching-video',
    title: '物理 AI 教學影片',
    excerpt: '一堂完整課程影片，用 AI 輔助說明物理概念，搭配實驗動畫。',
    keywords: ['物理', 'AI', '教學', '影片', '實驗'],
    href: 'https://youtu.be/TmxfccWpFWo?si=-bvrT1cRg63NRD0K',
    date: '09-25',
  },
];

export interface ActivityItem {
  date: string;
  /** Full ISO timestamp, so the list can show 「x 小時前」 and stay current. */
  at?: string;
  type: string;
  title: string;
  href?: string;
}

/** Last date the list was refreshed by scripts/sync-activity.mjs. */
export const RECENT_ACTIVITY_SYNCED = '2026-12-15';

export const RECENT_ACTIVITY: ActivityItem[] = [
  {
    date: '12-15',
    at: '2026-12-15T06:47:20Z',
    type: '更新',
    title: '作品集 AI 歌曲第一首更換為「天色已暗MV圖片版.mp4」',
    href: 'https://github.com/wulsir/long-/commit/d6de0d03ce70a04e7aee6799cc6ac7276d898ec2',
  },
  {
    date: '12-15',
    at: '2026-12-15T06:17:00Z',
    type: '分享',
    title: '視角上下 180 度、貼臉特寫與拉遠到所有單元全景',
    href: 'https://github.com/wulsir/long-/commit/e245989eb0d0964665e8d8b6aa0dbe76e21b1ffe',
  },
  {
    date: '12-14',
    at: '2026-12-14T14:16:32Z',
    type: '更新',
    title: '滑鼠按住左鍵或右鍵才能移動 3D 視角',
    href: 'https://github.com/wulsir/long-/commit/7c29fdb6eb6026478eda50576f1a02b2126a5848',
  },
  {
    date: '12-14',
    at: '2026-12-14T07:28:18Z',
    type: '分享',
    title: '還原全站 30 句氣音女聲音軌並更新快取版本',
    href: 'https://github.com/wulsir/long-/commit/5d3847926778f2ac407a1a2c5d6d53eef2b7f210',
  },
  {
    date: '12-14',
    at: '2026-12-14T05:27:07Z',
    type: '分享',
    title: '更新物理小遊戲為 1209 MP4 開場動畫版',
    href: 'https://github.com/wulsir/long-/commit/edfe49d9dfc67a23aecdb243947bd856360abe01',
  },
  {
    date: '12-13',
    at: '2026-12-13T15:07:02Z',
    type: '分享',
    title: '最近動態跟著日期走，並從 git 歷史自動同步',
    href: 'https://github.com/wulsir/long-/commit/3349ee27996badc247797f4334b915b1db8aaaa8',
  },
  {
    date: '12-13',
    at: '2026-12-13T14:50:19Z',
    type: '更新',
    title: '找回物理小遊戲與作品集內容，上下視角改為 ±45°（共 90°）',
    href: 'https://github.com/wulsir/long-/commit/9a017425c897d3a5c8d4e47192e48f5f7ec217f0',
  },
  {
    date: '12-13',
    at: '2026-12-13T14:29:23Z',
    type: '更新',
    title: '以 360° 版本取代整站，專案上移至 repo 根目錄',
    href: 'https://github.com/wulsir/long-/commit/a4a21ba723333ddf3f6e75fdb4853830526d543d',
  },
  {
    date: '12-13',
    at: '2026-12-13T13:39:47Z',
    type: '分享',
    title: '360° 全景房間、星空穹頂與臉部特寫鏡頭',
    href: 'https://github.com/wulsir/long-/commit/d447f794b962cb800f5b9e850445bace3d261616',
  },
  {
    date: '12-08',
    at: '2026-12-08T04:12:42Z',
    type: '分享',
    title: '統一全站 30 句女主角巡場台詞音軌為 zh-TW-HsiaoChenNeural',
    href: 'https://github.com/wulsir/long-/commit/5370212dc7b53d02440220d41890085d7cfdc200',
  },
  {
    date: '12-06',
    at: '2026-12-06T07:32:19Z',
    type: '更新',
    title: 'restore nested AI songs menu',
    href: 'https://github.com/wulsir/long-/commit/19cc2b012adad78b226308ebec51528c9dd947f0',
  },
  {
    date: '12-06',
    at: '2026-12-06T07:27:08Z',
    type: '分享',
    title: 'refresh homepage and fix recent activity dates (#11)',
    href: 'https://github.com/wulsir/long-/commit/ac1bbb352d45c194aa25fb67100039fa8d44c0ea',
  },
];

export interface QuizQuestion {
  id: string;
  field?: string;
  prompt: string;
  choices: string[];
  answer: number;
  explain: string;
}

export const LOGIC_QUIZ: QuizQuestion[] = [
  {
    id: 'modus-ponens',
    prompt: '若 P 為真，則 Q 為真。現在已知 P 為真。可以得出什麼？',
    choices: ['Q 必為真', 'Q 必為假', '無法判斷 Q', 'P 會變成假'],
    answer: 0,
    explain: '這是肯定前件（modus ponens）：由「若 P 則 Q」加上 P，可推出 Q。',
  },
  {
    id: 'syllogism',
    prompt: '所有金屬都會導電。銅是金屬。因此：',
    choices: ['銅會導電', '只有銅會導電', '金屬不一定導電', '還需要實驗才能判斷'],
    answer: 0,
    explain: '這是有效的定言三段論：所有 A 是 B，C 是 A，所以 C 是 B。',
  },
  {
    id: 'affirming-consequent',
    prompt: '「如果下雨，地面會濕。地面現在是濕的。」能推出一定下雨了嗎？',
    choices: ['能，地面濕就代表下雨', '不能，地面濕可能有別的原因', '能，因為兩句都提到濕', '不能，因為下雨和地面無關'],
    answer: 1,
    explain: '肯定後件是常見謬誤。地面濕也可能來自灑水，不能反推一定下雨。',
  },
  {
    id: 'negation',
    prompt: '否定「所有天鵝都是白色」等於哪一句？',
    choices: ['所有天鵝都不是白色', '存在一隻不是白色的天鵝', '沒有天鵝', '所有天鵝都是黑色'],
    answer: 1,
    explain: '「所有 A 都是 B」的否定是「至少有一個 A 不是 B」，不是改成全部相反。',
  },
  {
    id: 'disjunction',
    prompt: '要嘛去實驗室，要嘛去圖書館。小李沒有去圖書館。結論是？',
    choices: ['小李去了實驗室', '兩個地方都沒去', '還是可能去圖書館', '無法判斷'],
    answer: 0,
    explain: '選言三段論：P 或 Q，非 Q，所以 P。排除一個選項後，另一個成立。',
  },
  {
    id: 'comparison',
    prompt: 'A 比 B 高，B 比 C 高。三人裡誰最矮？',
    choices: ['A', 'B', 'C', '無法比較'],
    answer: 2,
    explain: '高矮關係可傳遞：A > B > C，所以 C 最矮。',
  },
  {
    id: 'sequence',
    prompt: '數列 3、6、12、24、？ 下一個數是？',
    choices: ['36', '48', '30', '42'],
    answer: 1,
    explain: '每一項都是前一項的兩倍，24 × 2 = 48。',
  },
  {
    id: 'sufficient',
    prompt: '「A 是 B 的充分條件」代表什麼？',
    choices: ['有 A 就一定有 B', '有 B 就一定有 A', '沒有 A 就一定沒有 B', 'A 和 B 互不相關'],
    answer: 0,
    explain: '充分條件是「有它就夠了」：A 成立則 B 成立。B 成立時，A 不一定成立。',
  },
  {
    id: 'and-gate',
    prompt: '條件：x > 0 且 x < 10。當 x = 10 時，這個條件為？',
    choices: ['真', '假', '有時真有時假', '無法運算'],
    answer: 1,
    explain: '「且」要兩邊都成立。x = 10 不小於 10，所以整個條件為假。',
  },
  {
    id: 'xor-liar',
    prompt: '兩人恰好一人說實話。A 說「B 在說謊」。B 說「我們都說實話」。誰說實話？',
    choices: ['A', 'B', '兩人都說謊', '無法判斷'],
    answer: 0,
    explain: '若 B 說實話，則兩人都說實話，與「恰好一人說實話」矛盾。所以 B 說謊、A 說實話。',
  },
];

export const PHYSICS_QUIZ: QuizQuestion[] = [
  {
    id: 'free-fall',
    field: '力學',
    prompt: '在忽略空氣阻力的情況下，一個鐵球和一顆羽毛從同一高度同時落下，哪一個先落地？',
    choices: ['鐵球先落地', '羽毛先落地', '同時落地', '要看兩者重量'],
    answer: 2,
    explain: '自由落體加速度 g 與質量無關。忽略空氣阻力時，兩者具有相同的加速度，因此同時落地。',
  },
  {
    id: 'pendulum-period',
    field: '力學',
    prompt: '單擺的週期 T = 2π√(L/g)。如果把擺繩長度 L 變為原來的 4 倍，週期會變成原來的幾倍？',
    choices: ['2 倍', '4 倍', '8 倍', '16 倍'],
    answer: 0,
    explain: '週期與擺繩長度的平方根成正比。L 變成 4 倍，√4 = 2，所以週期變為 2 倍。',
  },
  {
    id: 'newton-third-law',
    field: '力學',
    prompt: '你用手推牆壁，牆壁對你的反作用力方向為何？',
    choices: ['與你的推力同方向', '與你的推力反方向', '垂直向上', '沒有反作用力'],
    answer: 1,
    explain: '牛頓第三定律：作用力與反作用力大小相等、方向相反、作用在不同物體上。牆壁推你的方向與你推牆壁的方向相反。',
  },
  {
    id: 'ohm-series',
    field: '電磁',
    prompt: '兩個相同的電阻串聯，總電阻為 R1；並聯後總電阻為 R2。R1 與 R2 的比值為何？',
    choices: ['4:1', '2:1', '1:2', '1:4'],
    answer: 0,
    explain: '串聯總電阻為 2R，並聯總電阻為 R/2，比值為 2R : R/2 = 4:1。',
  },
  {
    id: 'wave-frequency',
    field: '波動',
    prompt: '聲波在空氣中傳播時，如果頻率變為 2 倍，波速會如何變化？',
    choices: ['變為 2 倍', '變為 1/2 倍', '不變', '變為 4 倍'],
    answer: 2,
    explain: '波速由介質決定。在同一種介質（空氣）中，波速是固定的，頻率變則波長變，波速不變。',
  },
  {
    id: 'energy-swap',
    field: '能量',
    prompt: '單擺從高點釋放，在最低點時能量主要為何種形式？',
    choices: ['重力位能', '動能', '熱能', '彈力位能'],
    answer: 1,
    explain: '高點時速度為零，能量以重力位能為主；落下過程中位能轉換為動能，在最低點時速度最大，動能最大。',
  },
  {
    id: 'projectile-horizontal',
    field: '力學',
    prompt: '一個球從水平桌面邊緣水平滾出，與另一個球同時從桌面邊緣自由落下，哪一個先落地？',
    choices: ['水平滾出的先落下的先落地', '同時落地', '要看球的質量', '要看桌子高度'],
    answer: 1,
    explain: '鉛直方向的運動與水平方向無關。兩球在鉛直方向都是自由落體，初始鉛直速度都是零，因此同時落地。',
  },
  {
    id: 'friction-static',
    field: '力學',
    prompt: '一個木箱靜止在地面上，你用水平力推它但推不動。此時木箱受到的摩擦力為何？',
    choices: ['零', '等於你的推力', '小於你的推力', '大於你的推力'],
    answer: 1,
    explain: '靜摩擦力會自動調整大小以抵抗外力。木箱靜止表示合力為零，因此靜摩擦力大小等於你的推力，方向相反。',
  },
  {
    id: 'momentum-collision',
    field: '力學',
    prompt: '兩個物體碰撞前後，系統的總動量會如何變化？',
    choices: ['增加', '減少', '不變', '要看碰撞種類'],
    answer: 2,
    explain: '動量守恒定律：若系統不受外力（或外力合力為零），碰撞前後總動量不變。彈性或非彈性碰撞都遵守。',
  },
  {
    id: 'doppler-approach',
    field: '波動',
    prompt: '一輛鳴笛的火車朝你接近，你聽到的聲波頻率與發出的頻率相比為何？',
    choices: ['較高', '較低', '相同', '要看火車速度'],
    answer: 0,
    explain: '都卜勒效應：當波源朝觀察者接近時，觀察者測得的波長被壓縮，頻率變高。遠離時則頻率變低。',
  },
];

export function gradeLogicQuiz(score: number) {
  if (score >= 100) return { title: '邏輯滿分', note: '十題全對，推論乾淨而穩定。' };
  if (score >= 80) return { title: '推理清晰', note: '大方向正確，再把謬誤題看一次就更穩。' };
  if (score >= 60) return { title: '基礎穩固', note: '已掌握核心規則，錯題解析值得再走一輪。' };
  if (score >= 40) return { title: '還在熱身', note: '先抓住充分條件與否定句，分數會很快上來。' };
  return { title: '從這題開始', note: '沒關係，每題都有解析。再測一次就熟了。' };
}

export function gradePhysicsQuiz(score: number) {
  if (score >= 100) return { title: '物理滿分', note: '十題全對，力學到波動都很穩。' };
  if (score >= 80) return { title: '概念清晰', note: '核心概念掌握得好，錯題再看一次會更穩。' };
  if (score >= 60) return { title: '基礎穩固', note: '已經掌握大部分觀念，值得再走一輪錯題。' };
  if (score >= 40) return { title: '還在熱身', note: '先把力學和能量守恒抓住，分數會很快上升。' };
  return { title: '從這題開始', note: '沒關係，每題都有解析。再測一次就熟了。' };
}

export type ActivityCategory = '剪片' | '寫字' | '上課' | '動畫' | '其他';

export const ACTIVITY_TYPES: ActivityCategory[] = ['剪片', '寫字', '上課', '動畫', '其他'];

export const ACTIVITY_COLORS: Record<ActivityCategory, string> = {
  剪片: '#22c55e',
  寫字: '#3b82f6',
  上課: '#f59e0b',
  動畫: '#8b5cf6',
  其他: '#64748b',
};

export const HEATMAP_YEAR = 2026;

export const SEED_CONTRIBUTIONS: Record<string, ActivityCategory[]> = {
  '2026-09-25': ['其他'],
  '2026-09-26': ['上課', '剪片'],
  '2026-09-27': ['寫字'],
  '2026-10-10': ['其他'],
  '2026-10-19': ['動畫'],
};

export const CONTRIBUTION_LINKS: Record<string, { label: string; href: string }[]> = {
  '2026-09-26': [
    { label: '課程實錄 #02', href: 'https://www.youtube.com/@Quantumlogic-rd1sv' },
  ],
  '2026-09-27': [
    {
      label: 'AI 文章隨想',
      href: 'https://docs.google.com/document/d/1ENKuMIIA1HyTDJHCnG4mq206ToJYElJZ/edit?usp=drive_link&ouid=104819613392939956914&rtpof=true&sd=true',
    },
  ],
  '2026-10-19': [
    { label: '密立根油滴實驗', href: resolveUrl('/物理實驗動畫/Millikan-Oil-Drop.html') },
  ],
};

export type CategoryId = 'all' | 'teaching' | 'notes' | 'activity';

export const CATEGORY_TABS: { id: CategoryId; label: string; hint: string; count: number }[] = [
  { id: 'all', label: '全部', hint: '所有內容', count: 7 },
  { id: 'teaching', label: '教學', hint: '正在合作與入口連結', count: 2 },
  { id: 'notes', label: '筆記', hint: '今日物理箋與文章摘錄', count: 2 },
  { id: 'activity', label: '動態', hint: '工作室節奏、貢獻與更新', count: 3 },
];

export function getTaipeiWeekdayIndex(date = new Date()): number {
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei',
    weekday: 'short',
  }).format(date);
  const map: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  return map[short] ?? 0;
}

export function getTaipeiDayOfYear(date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .split('-')
    .map(Number);
  const [y = 2026, m = 1, d = 1] = parts;
  const start = Date.UTC(y, 0, 0);
  const cur = Date.UTC(y, m - 1, d);
  return Math.floor((cur - start) / 86400000);
}

/** 「12-13」for an item, always in Taipei time. */
export function getActivityDate(item: ActivityItem): string {
  if (!item.at) return item.date;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date(item.at))
    .split('-');
  return `${parts[0]}-${parts[1]}`;
}

/**
 * How long ago an item happened, so the list keeps pace with today's date
 * instead of showing a frozen string. Falls back to the date past a week.
 */
export function getActivityAge(item: ActivityItem, now = new Date()): string {
  const ago = now.getTime() - new Date(item.at ?? `${item.date}T00:00:00+08:00`).getTime();
  if (Number.isNaN(ago)) return item.date;
  const mins = Math.floor(ago / 60000);
  if (mins < 1) return '剛剛';
  if (mins < 60) return `${mins} 分鐘前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小時前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  return getActivityDate(item);
}

export function getActivityBadge(item: ActivityItem): { label: string; tone: 'lab' | 'note' | 'default' } {
  if (item.title.includes('實驗動畫') || item.title.includes('油滴') || item.title.includes('拉塞福')) {
    return { label: '實驗動畫', tone: 'lab' };
  }
  if (item.type === '筆記' || item.title.includes('文章')) {
    return { label: '文章摘錄', tone: 'note' };
  }
  if (item.title.includes('課程') || item.title.includes('教師日常')) {
    return { label: '教學隨筆', tone: 'default' };
  }
  return { label: item.type === '更新' ? '站點更新' : item.type, tone: 'default' };
}

export function getActivitySummary(item: ActivityItem): string {
  const art = ARTICLES.find((a) => item.title.includes(a.title) || a.title.includes(item.title));
  if (art) return art.excerpt;
  const lab = LAB_LINKS.find((l) => item.title.includes(l.label));
  if (lab) return lab.note;
  if (item.title.includes('實驗動畫')) {
    return '六支物理實驗動畫已上線，包含油滴、散射、陰極射線、單擺、牛頓定律與歐姆定律。';
  }
  if (item.title.includes('360°')) {
    return '整站換成可自由轉動的 360° 環景：左右一圈、上下 90°，還能拉近到女主角的臉。';
  }
  if (item.title.includes('軌道時鐘')) {
    return '首頁新增桃園時間、今日物理箋與工作室節奏，讓個人網站多一點每日更新的感覺。';
  }
  return `這是 ${item.date} 的${item.type}紀錄。展開後可查看摘要${item.href ? '並前往完整內容' : '。'}`;
}
