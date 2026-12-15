/* physics long｜3D 女主角巡場。取代原本的小貓，由 fx-addon.js 在需要時才載入。
 * 依賴：同資料夾的 engine.js（three.js + GLTFLoader + meshopt，提供 window.PetEngine）。
 * 對外介面：window.__heroine = { ready, enable(), disable(), say(text, ms), react(text), onMusic() }
 *
 * 她的個性：喜歡拉著訪客一起做實驗，偶爾停下來偷聽鋼琴。台詞分成幾層——
 *   ・第一次遇見的招呼（由 fx-addon.js 傳入）
 *   ・巡場時自己找話說（PATROL，抽籤袋：同一輪不重複）
 *   ・「景點」：頁面段落進入視野時聊一句（data-fx-spot，見 SPOTS）
 *   ・音樂播放時停下來聽（api.onMusic，由 fx-addon.js 在播放時呼叫）
 *   ・走回訪客面前（遊標所在處）時認出對方
 *   ・點她一下：先問一題單擺，訪客選了再回應（TOPIC）
 */
(() => {
  if (window.__heroine) return;
  const E = window.PetEngine;
  const guide = E.guide;
  const BASE = '/heroine/';
  const AUDIO_VER = '?v=20261214a';   // 換錄音時更新，避免瀏覽器用到舊音檔

  const api = { ready: null, enable() {}, disable() {}, say() {}, react() {} };
  window.__heroine = api;
  if (!E) { api.ready = Promise.reject(new Error('PetEngine missing')); api.ready.catch(() => {}); return; }

  /* ---------- 樣式 ---------- */
  const st = document.createElement('style');
  st.id = 'fxHeroStyle';
  st.textContent = `
#fxHero{position:fixed;left:0;top:0;z-index:30;touch-action:none;user-select:none;-webkit-user-select:none;
  -webkit-tap-highlight-color:transparent;cursor:pointer;will-change:transform;opacity:0;transition:opacity .4s;display:none}
#fxHero.on{display:block}
#fxHero.ready{opacity:1}
#fxHero.dragging{cursor:grabbing}
#fxHero .stage{position:absolute;inset:0}
#fxHero canvas{position:absolute;pointer-events:none}
#fxHero .sh{position:absolute;left:50%;bottom:-4px;height:14px;
  background:radial-gradient(ellipse at center,rgba(0,0,0,.28),rgba(0,0,0,0) 70%);
  transition:opacity .2s;pointer-events:none}
#fxHero.dragging .sh,#fxHero.fall .sh{opacity:0}
#fxHero .bub{position:absolute;bottom:calc(100% + 2px);left:0;width:max-content;max-width:210px;padding:8px 12px;
  border-radius:14px;background:var(--fx-card,var(--card,#fffcf7));border:1px solid var(--fx-line,var(--line,#e4ddd3));
  box-shadow:0 10px 28px rgba(37,54,45,.12);color:var(--fx-ink,var(--ink,#1a1916));
  font:400 .86rem/1.5 system-ui,-apple-system,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;
  opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s;pointer-events:none}
#fxHero .bub.on{opacity:1;transform:none}
#fxHero .bub:after{content:"";position:absolute;top:100%;left:var(--tail,24px);margin-left:-6px;
  border:6px solid transparent;border-top-color:var(--fx-card,var(--card,#fffcf7))}
/* 有選項或連結的泡泡可以點；泡泡在 #fxHero 裡，點擊不會被當成「點她」或「拎她」 */
#fxHero .bub.ask{max-width:min(270px,calc(100vw - 24px));pointer-events:auto;cursor:default}
#fxHero .bub.link{pointer-events:auto}
#fxHero .bub .fxq{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#fxHero .bub .fxq button{font:inherit;font-size:.82rem;font-weight:600;line-height:1.3;padding:6px 12px;min-height:32px;
  border-radius:999px;border:1px solid var(--fx-line,var(--line,#e4ddd3));background:var(--fx-bg,var(--wash,#ebe6dc));
  color:var(--fx-ink,var(--ink,#1a1916));cursor:pointer;transition:background .15s,border-color .15s,color .15s}
#fxHero .bub .fxq button:hover{border-color:var(--fx-olive,var(--sage,#4f5f53));background:var(--fx-olive,var(--sage,#4f5f53));color:var(--fx-on,var(--card,#fffcf7))}
#fxHero .bub .fxq button:focus-visible,#fxHero .bub .fxgo:focus-visible{outline:2px solid var(--fx-olive,var(--sage,#4f5f53));outline-offset:2px}
#fxHero .bub .fxgo{display:inline-flex;align-items:center;gap:4px;margin-top:8px;font-size:.8rem;font-weight:600;
  color:var(--fx-olive,var(--sage,#4f5f53));text-decoration:none;border-bottom:1px solid currentColor;cursor:pointer}
#fxHero .bub .fxgo:hover{color:var(--fx-maple,var(--maple-rust,#b35a32))}
@media (prefers-reduced-motion:reduce){#fxHero .bub{transition:none}}
@media print{#fxHero{display:none!important}}
`;
  document.head.appendChild(st);

  /* ---------- 設定 ---------- */
  const small = innerWidth < 600;
  const CFG = {
    CHAR_PX: small ? 170 : 230,  // 角色站立時的高度（像素）；手機版縮小一點
    WALK_TIMESCALE: 0.65,        // 走路動畫速度；移動速度會自動配合，腳不會溜冰
    STRIDE_MPS: 1.49,            // 原動畫在 1x 速度下的步幅速度（公尺/秒）
    IDLE_T: 0.517,               // 走路動畫中「兩腳交會」的時間點，拿來當站姿
    WALK_YAW: 1.25,              // 走路時身體轉向的角度（弧度）
    SCALE: 0.0106                // 模型單位（公分）轉公尺
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SIZE_MIN = 100, SIZE_MAX = 380;
  let k, W, H, CW, CH, PAD, scale = 1;
  /* 依「站立高度（像素）」算出各部位尺寸；傳 0 / 空值 = 預設大小 */
  function dims(px) {
    H = px ? clamp(Math.round(px), SIZE_MIN, SIZE_MAX) : CFG.CHAR_PX;
    guide.height = H / CFG.CHAR_PX;
    k = H / 230;
    W = Math.round(90 * k);
    CW = Math.round(320 * k); CH = H + Math.round(60 * k); PAD = Math.round(12 * k);
  }
  dims(+window.__heroineSize || 0);
  /* 巡場時會自動開口說的句子（每一句都有對應的女聲音檔，維持同一個聲音） */
  const PATROL = [
    'F = ma', '你推牆，牆也推你，一樣大喔', '單擺的能量，動能和位能在互換',
    '今天看過實驗動畫了嗎？', '要不要聽一點音樂？', '牛頓說：慣性就是懶得改變',
    '把我拎起來看看吧',
    '落葉飄下來，是重力在拉著它喔', '摩擦力總是和運動方向相反',
    '能量不會消失，只會換一種樣子陪著你', '質量越大，要讓它動起來就越費力',
    '今天風有點涼，記得多穿一件喔', '我正在巡場，有問題就叫我'
  ];
  /* 滑鼠碰觸她時的短句 */
  const HOVER = ['咦？你叫我嗎？', '嗨～我在這裡喔', '怎麼啦？', '嚇我一跳！'];
  /* 點她一下、又還沒輪到「多聊一輪」時的短句 */
  const PHRASES = ['歡迎來到 physics long', '我回來囉～', ...PATROL];

  /* ---------- 個性台詞：依情境觸發（每句都有同一個女聲的錄音，見 VOICE_MAP） ---------- */
  const LINE = {
    /* 頁面段落（data-fx-spot）進入視野、她經過時 */
    slip: '先遮住標題！光看這行公式，你猜得到今天的主角是誰嗎？',
    rutherford: '幫我盯一下金箔。我剛才一眨眼，就錯過那顆往回飛的粒子了！',
    logic: '陪我做一題？我負責找反例，你負責提醒我別看漏那個「不」字。',
    /* 音樂開始播放時，她會停下來聽 */
    piano: '噓，這段鋼琴我很喜歡。等兩個小節再巡，好不好？',
    /* 走到畫面邊邊再折返回訪客（遊標）面前 */
    loop: '咦，又是你！我走了一整圈，位移是零，腳痠倒是真的。'
  };
  /* 頁面上會讓她停下來聊兩句的「景點」。React 頁面用 data-fx-spot="…" 標記元素，
     這裡只認 id → 台詞；段落被分類篩掉、重新掛載都會自動重新觀察。 */
  const SPOTS = {
    slip: { line: LINE.slip },
    rutherford: { line: LINE.rutherford },
    logic: { line: LINE.logic }
  };
  const SPOT_COOLDOWN = 75000;   // 同一個景點多久內不再聊
  const SPOT_GAP = 12000;        // 兩個景點的台詞之間至少隔多久（一次聊一句就好）
  /* 點她一下＝多聊一輪：先請訪客猜，再請對方去實驗裡試 */
  const TOPIC = {
    ask: '兩條擺一樣長，從同樣的角度放手。你猜，重的那顆會先回來嗎？',
    choices: [
      { label: '重的先！', say: '我第一次也押它。來，把一顆調重一點，盯著它們經過最低點的那一刻！' },
      { label: '一起回來！', say: '答對了！換你挑兩個差最多的質量，我們看它們還合不合拍。' }
    ],
    go: { href: '/物理實驗動畫/pendulum_energy.html', label: '去看單擺實驗 →' },
    cooldown: 120000,            // 聊過一輪後，隔多久才會再問
    timeout: 16000               // 訪客沒選的話，泡泡自己收起來
  };

  /* ---------- 抽籤袋：同一輪內不重複，抽完才重新洗牌；
     新一輪的第一句也不會剛好接著上一輪的最後一句 ---------- */
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function bag(list) {
    let pool = [], last = -1;
    return () => {
      if (!pool.length) {
        pool = shuffle(list.map((_, i) => i));
        if (list.length > 1 && pool[pool.length - 1] === last) {
          const k = Math.random() * (pool.length - 1) | 0;
          [pool[pool.length - 1], pool[k]] = [pool[k], pool[pool.length - 1]];
        }
      }
      last = pool.pop();
      return list[last];
    };
  }
  const drawPatrol = bag(PATROL), drawHover = bag(HOVER), drawReact = bag(PHRASES);

  /* ---------- DOM ---------- */
  const pet = document.createElement('div');
  pet.id = 'fxHero';
  /* 角色本體（3D 畫布、影子）純裝飾；對話泡泡保留給螢幕閱讀器，選項也能用鍵盤操作 */
  pet.innerHTML = '<div class="bub" id="fxHeroBub" role="status"><span class="txt"></span></div><div class="stage" aria-hidden="true"></div><div class="sh" aria-hidden="true"></div>';
  document.body.appendChild(pet);
  const stage = pet.querySelector('.stage'), bub = pet.querySelector('.bub'), txt = bub.querySelector('.txt'), shadow = pet.querySelector('.sh');
  /* 泡泡有選項或連結時才收得到點擊（平時 pointer-events:none）；擋掉冒泡，
     免得點選項被當成「點她一下」或「拎她」 */
  ['pointerdown', 'pointerup', 'pointercancel', 'click'].forEach(ev =>
    bub.addEventListener(ev, e => e.stopPropagation()));
  function layoutBox() {
    pet.style.width = W * scale + 'px';
    pet.style.height = H * scale + 'px';
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    stage.style.top = 'auto';
    stage.style.scale = String(scale);
    stage.style.transformOrigin = '0 100%';
    shadow.style.width = Math.round(78 * k * scale) + 'px';
    shadow.style.marginLeft = -Math.round(39 * k * scale) + 'px';
  }
  layoutBox();
  /* 載入完成前先只記錄大小；載入後由 init() 換成會即時調整畫布的版本 */
  api.setSize = px => { dims(px); layoutBox(); x = clamp(x, 0, Math.max(0, innerWidth - W)); y = floor(); };

  /* ---------- 狀態 ---------- */
  let enabled = false, loaded = false, raf = 0;
  let x = 0, y = 0, vy = 0;
  let dir = 1, state = 'idle', timer = 0, faceBack = false;
  let yaw = 0, blend = 1, swing = 0, grabDX = 0, grabDY = 0, lastPX = 0, lastPY = 0;
  let bubUntil = 0, last = 0, saidPickup = false, fallFrom = 0;
  let nextTalk = 0, lastHoverAt = 0, lastSayAt = -1e9;
  let mouseX = -1e9, mouseY = -1e9, mouseSeen = false, hoverInside = false;
  /* 「多聊一輪」：問題是否正等著訪客選；下一次可以再問的時間 */
  let askPending = false, topicReadyAt = 0;
  /* 「走回訪客面前」：這趟走了多少路、折返後要以哪個位置當訪客 */
  let walked = 0, loopPending = false, loopAnchor = 0, loopReadyAt = 0;
  let loopOwed = 0;       // 已經走回訪客面前、但手上那句還沒說完：稍後補一句
  let lastSpotAt = -1e9;
  /* 「停下來聽鋼琴」：上次是什麼時候、這次工作階段聽過幾次 */
  let pianoLast = -1e9, pianoCount = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    mouseX = e.clientX; mouseY = e.clientY; mouseSeen = true;
  }, { passive: true });
  addEventListener('pointerout', e => {
    if (!e.relatedTarget) { mouseSeen = false; hoverInside = false; }   // 游標離開視窗
  }, { passive: true });
  function hoverSay() {
    if (!loaded || !enabled || askPending || guide.pose?.travelling) return;
    if (state === 'drag' || state === 'fall') return;
    const now = performance.now();
    if (now - lastHoverAt < 4500) return;      // 別讓經過時一直連珠炮
    if (now < lastSayAt + 4500) return;        // 手上這句（或剛回完話）還沒說完，先不打斷
    lastHoverAt = now;
    say(drawHover());
  }
  const floor = () => (guide.pose?.y ?? innerHeight) - H * scale;
  x = Math.max(0, innerWidth / 2 - W / 2); y = floor();

  function setState(s) {
    state = s;
    pet.classList.toggle('dragging', s === 'drag');
    pet.classList.toggle('fall', s === 'fall');
    pet.dataset.state = s;
    if (s !== 'drag') stage.style.transform = '';
  }
  function pickAction() {
    const r = Math.random();
    if (r < 0.6) { dir = Math.random() < 0.5 ? -1 : 1; timer = 2.5 + Math.random() * 5; faceBack = false; setState('walk'); }
    else { timer = 2 + Math.random() * 4; faceBack = r > 0.85; setState('idle'); }
  }

  /* ---------- 對話泡泡 ---------- */
  function placeBubble() {
    const bw = bub.offsetWidth;
    const tip = x + W * scale / 2;
    const left = clamp(tip - bw / 2, 8, Math.max(8, innerWidth - bw - 8));
    bub.style.left = (left - x) + 'px';
    bub.style.setProperty('--tail', clamp(tip - left, 10, bw - 10) + 'px');
    bub.style.bottom = y < bub.offsetHeight + 12 ? 'auto' : '';
    bub.style.top = y < bub.offsetHeight + 12 ? '100%' : '';
  }
  /* ---------- 語音：只用同一女聲的錄音，不切換成各平台不同的合成聲 ---------- */
  const VOICE_MAP = {
    '歡迎來到 physics long': BASE + 'audio/welcome.mp3',
    '歡迎來到 physics long～': BASE + 'audio/welcome.mp3',
    '我回來囉～': BASE + 'audio/back.mp3',
    'F = ma': BASE + 'audio/f_ma.mp3',
    '你推牆，牆也推你，一樣大喔': BASE + 'audio/wall.mp3',
    '單擺的能量，動能和位能在互換': BASE + 'audio/pendulum.mp3',
    '今天看過實驗動畫了嗎？': BASE + 'audio/experiment.mp3',
    '要不要聽一點音樂？': BASE + 'audio/music.mp3',
    '牛頓說：慣性就是懶得改變': BASE + 'audio/newton.mp3',
    '把我拎起來看看吧': BASE + 'audio/pickup.mp3',
    '不要鬧了!': BASE + 'audio/stop.mp3',
    '給我記住,好痛!': BASE + 'audio/pain.mp3',
    '給我記住，好痛!': BASE + 'audio/pain.mp3',
    '落葉飄下來，是重力在拉著它喔': BASE + 'audio/leaf.mp3',
    '摩擦力總是和運動方向相反': BASE + 'audio/friction.mp3',
    '能量不會消失，只會換一種樣子陪著你': BASE + 'audio/energy.mp3',
    '質量越大，要讓它動起來就越費力': BASE + 'audio/mass.mp3',
    '今天風有點涼，記得多穿一件喔': BASE + 'audio/chilly.mp3',
    '我正在巡場，有問題就叫我': BASE + 'audio/patrol.mp3',
    '咦？你叫我嗎？': BASE + 'audio/hover_hi.mp3',
    '嗨～我在這裡喔': BASE + 'audio/hover_hey.mp3',
    '怎麼啦？': BASE + 'audio/hover_what.mp3',
    '嚇我一跳！': BASE + 'audio/hover_jump.mp3',
    /* 個性台詞（2026-12 錄）：字串直接引用上面的定義，改台詞時這裡會跟著變 */
    '你來得正好！我要去看一滴不肯落地的油。陪我去嗎？': BASE + 'audio/meet.mp3',
    [LINE.slip]: BASE + 'audio/slip.mp3',
    [LINE.rutherford]: BASE + 'audio/rutherford.mp3',
    [LINE.logic]: BASE + 'audio/logic.mp3',
    [LINE.piano]: BASE + 'audio/piano.mp3',
    [LINE.loop]: BASE + 'audio/loop.mp3',
    [TOPIC.ask]: BASE + 'audio/pendulum_ask.mp3',
    [TOPIC.choices[0].say]: BASE + 'audio/pendulum_heavy.mp3',
    [TOPIC.choices[1].say]: BASE + 'audio/pendulum_together.mp3'
  };

  let currentAudio = null;
  /* 行動裝置／瀏覽器會擋「還沒互動就自動播音」，所以先等第一次互動再開口，
     這樣才會用同一個女聲音檔，而不是臨時換成另一個合成聲音。 */
  let audioUnlocked = false;
  let pendingSpeak = null;
  let holdTalkUntil = 0;   // 補播招呼的那一下，先讓巡場台詞和景點台詞等等
  let quietUntil = 0;      // 停下來聽鋼琴的那幾秒，什麼都不說

  function stopVoice() {
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (_) {}
      currentAudio = null;
    }
  }

  function unlockVoice() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    const p = pendingSpeak;
    pendingSpeak = null;
    const fresh = p && performance.now() - p.at < 12000;
    if (fresh) holdTalkUntil = performance.now() + 1500;
    // 先讓「點她回話」之類的互動優先，沒有的話再補上剛剛被擋掉的那句
    setTimeout(() => {
      if (!enabled || !fresh || guide.pose?.map || document.querySelector('[aria-modal="true"]')) return;
      if (performance.now() - lastSayAt < 700) return;   // 已經有其他台詞正在說
      say(p.text, p.ms);
    }, 620);
    nextTalk = Math.min(nextTalk || Infinity, performance.now() + 6500);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    addEventListener(ev, unlockVoice, { capture: true, passive: true }));

  /* 沒有可用錄音時只留字幕，避免以不同裝置的聲音破壞一致性。
     keep＝泡泡不自己收（由呼叫端決定）；linger＝說完後多留幾秒 */
  function showTextOnlyFallback(text, ms, keep, linger) {
    const estimate = (text.length || 1) * 200;
    const dur = Math.max(1200, Math.min(12000, ms || estimate) + (linger || 0));
    bubUntil = performance.now() + dur;
    clearTimeout(say.t);
    if (!keep) say.t = setTimeout(() => hideBubble(), dur);
  }

  function hideBubble() { bub.classList.remove('on'); }
  function clearExtras() {
    bub.classList.remove('ask', 'link');
    bub.querySelectorAll('.fxq,.fxgo').forEach(n => n.remove());
  }
  function showBubbleText(text) {
    txt.textContent = text;
    clearExtras();
    bub.classList.add('on');
    placeBubble();
  }
  /* 回應底下附一個「去看實驗」的小連結 */
  function appendLink(go) {
    const a = document.createElement('a');
    a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.className = 'fxgo'; a.href = go.href; a.textContent = go.label;
    bub.append(a);
    bub.classList.add('link');
    placeBubble();
  }
  function trackBubble(audio, keep, linger) {
    const dur = Math.max(1600, ((audio.duration && !isNaN(audio.duration)) ? audio.duration : 2.4) * 1000 + 400) + (linger || 0);
    bubUntil = performance.now() + dur;
    clearTimeout(say.t);
    if (!keep) say.t = setTimeout(() => hideBubble(), dur);
  }
  /* 這句話對應的錄音（結尾的～！？有沒有都算）；沒錄過就回 undefined */
  function voiceUrl(text) {
    const k = String(text).trim();
    return VOICE_MAP[k] || VOICE_MAP[k.replace(/[～~！!？?]$/, '')];
  }

  /* 只負責「出聲」：有錄音就播同一個女聲的音檔，音檔不可用時只留字幕。
     keep＝泡泡不自己收（例如等訪客回答）；linger＝說完後泡泡多留幾秒（給訪客點連結） */
  function speakLine(text, seq, ms, keep, linger) {
    const audioUrl = voiceUrl(text);
    if (!audioUrl) {
      showTextOnlyFallback(text, ms, keep, linger);
      return;
    }
    const audio = new Audio(audioUrl + AUDIO_VER);
    currentAudio = audio;
    audio.play().then(() => {
      if (seq !== say.seq) return;
      audioUnlocked = true;
      trackBubble(audio, keep, linger);
    }).catch(() => {
      if (seq !== say.seq) return;
      if (!audioUnlocked) {
        // 瀏覽器還不允許自動播音：先排隊，等第一次互動再用同一個女聲音檔補播
        if (!keep) hideBubble();
        pendingSpeak = { text, ms, at: performance.now() };
        return;
      }
      // 音檔仍無法播放時保留字幕，不改播各平台不同的合成聲
      showTextOnlyFallback(text, ms, keep, linger);
    });
  }

  function say(text, ms = 2800, opts = {}) {
    if (!enabled || !loaded || !text) return;
    if (guide.pose && (!audioUnlocked || guide.pose.map) && text.startsWith('你來得正好')) {
      pendingSpeak = { text, ms, at: performance.now() };
      return;
    }
    if (askPending && !opts.fromAnswer) return;   // 等訪客回答時，其他台詞先排開
    /* 每一句都有自己的序號：上一句的音檔如果慢一步才播成功／失敗，不准回頭改泡泡 */
    const seq = ++say.seq;
    lastSayAt = performance.now();
    stopVoice(); clearTimeout(say.t);
    showBubbleText(text);
    if (opts.go) appendLink(opts.go);
    speakLine(text, seq, ms, false, opts.linger);
  }
  say.seq = 0;
  function patrolSay() {
    if (!PATROL.length) return;
    say(drawPatrol());
  }

  /* ---------- 點她一下＝多聊一輪：先問、等訪客選、再回應 ---------- */
  function cancelAsk() {
    if (!askPending) return;
    askPending = false;
    clearTimeout(askTopic.t);
    hideBubble();
    clearExtras();
    nextTalk = Math.max(nextTalk, performance.now() + 3500);   // 沒人理她：收起泡泡，隔一下再自己找話說
  }
  /* 回傳 true＝已經開口問了；false＝這次先不問（剛聊過或還沒載入） */
  function askTopic() {
    if (!enabled || !loaded || askPending) return false;
    if (performance.now() < topicReadyAt) return false;
    askPending = true;
    const seq = ++say.seq;               // 上一句音檔的結果一律作廢
    lastSayAt = performance.now();
    stopVoice(); clearTimeout(say.t);
    txt.textContent = TOPIC.ask;
    clearExtras();
    bub.classList.add('on', 'ask');
    const q = document.createElement('div');
    q.className = 'fxq';
    TOPIC.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = c.label;
      b.addEventListener('click', () => answer(i));
      q.append(b);
    });
    bub.append(q);
    placeBubble();
    bubUntil = performance.now() + Math.max(1200, Math.min(12000, TOPIC.ask.length * 200));   // 音檔開播後會以實際長度覆蓋
    speakLine(TOPIC.ask, seq, 0, true);        // keep：泡泡由下面的 timeout 負責收
    askTopic.t = setTimeout(cancelAsk, TOPIC.timeout);   // 訪客沒選：泡泡自己收起來，她繼續巡
    return true;
  }
  function answer(i) {
    const c = TOPIC.choices[i];
    if (!c || !askPending) return;
    askPending = false;
    clearTimeout(askTopic.t);
    const now = performance.now();
    topicReadyAt = now + TOPIC.cooldown;
    nextTalk = now + 9000 + Math.random() * 5000;
    say(c.say, 4200, { fromAnswer: true, go: TOPIC.go, linger: 3000 });   // 說完多留三秒，讓訪客點得到連結
  }
  function react(text) {
    if (!enabled || !loaded || askPending) return;
    if (!text && askTopic()) return;
    say(text || drawReact());
  }

  /* ---------- 景點：頁面段落進入視野，她經過時聊一句 ---------- */
  const spotEls = new Set(), spotVisible = new Set(), spotLast = {};
  const spotQueue = [];
  let spotIO = null, spotScanT = 0;
  function onSpot(entries) {
    const now = performance.now();
    for (const en of entries) {
      const id = en.target.dataset && en.target.dataset.fxSpot;
      if (!id || !SPOTS[id]) continue;
      if (en.isIntersecting) {
        spotVisible.add(id);
        if (now - (spotLast[id] ?? -1e9) > SPOT_COOLDOWN && !spotQueue.includes(id)) spotQueue.push(id);
      } else {
        spotVisible.delete(id);
      }
    }
  }
  function scanSpots() {
    if (!('IntersectionObserver' in window)) return;
    if (!spotIO) spotIO = new IntersectionObserver(onSpot, { threshold: 0.4 });
    /* 分類篩選會把段落卸載：已經離開文件的元素不用再觀察 */
    for (const el of spotEls) {
      if (!el.isConnected) { spotIO.unobserve(el); spotEls.delete(el); }
    }
    document.querySelectorAll('[data-fx-spot]').forEach(el => {
      if (spotEls.has(el)) return;
      spotEls.add(el);
      spotIO.observe(el);
    });
  }
  /* 內容換掉（分類切換、卡片重新掛載）時重新掃一次；捲動時也補掃，保險 */
  function scheduleScan() {
    if (spotScanT) return;
    spotScanT = setTimeout(() => { spotScanT = 0; scanSpots(); }, 250);
  }
  if ('MutationObserver' in window) {
    new MutationObserver(muts => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && (n.matches('[data-fx-spot]') || n.querySelector('[data-fx-spot]'))) { scheduleScan(); return; }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  addEventListener('scroll', scheduleScan, { passive: true });

  /* ---------- 停下來聽鋼琴：fx-addon.js 開始播放時呼叫 ---------- */
  function listenPiano() {
    if (!enabled || !loaded || askPending || document.hidden || guide.pose?.map) return;
    if (state === 'drag' || state === 'fall') return;
    const now = performance.now();
    if (now < bubUntil + 600 || now < lastSayAt + 3500) {   // 手上這句還沒說完：稍後再聽
      if ((listenPiano.tries = (listenPiano.tries || 0) + 1) < 8) setTimeout(listenPiano, 1800);
      return;
    }
    listenPiano.tries = 0;
    say(LINE.piano, 3800);
    /* 「等兩個小節再巡」：站著不動幾秒，面向訪客，這段時間也不再嘀嘀咕咕 */
    if (state !== 'idle') setState('idle');
    faceBack = false;
    timer = 8.5 + Math.random() * 2;
    quietUntil = now + 8000;
    nextTalk = now + 12000;
  }
  api.onMusic = () => {
    if (!enabled || !loaded) return;
    const now = performance.now();
    if (now - pianoLast < 150000) return;               // 別每首都停下來
    if (pianoCount > 0 && Math.random() < 0.5) return;  // 之後「偶爾」才會
    pianoLast = now; pianoCount++;
    /* 先讓音樂播幾秒、她聽一會兒才開口 */
    clearTimeout(api.onMusic.t);
    api.onMusic.t = setTimeout(listenPiano, 6000 + Math.random() * 2500);
  };

  /* ---------- 走回訪客面前：折返後經過遊標（沒有遊標就畫面中央）時認出對方 ---------- */
  const loopAnchorX = () => (mouseSeen && mouseX >= 0 && mouseX <= innerWidth) ? mouseX : innerWidth / 2;
  function onEdge() {
    loopPending = true;
    loopAnchor = loopAnchorX();
  }
  /* 走回訪客面前那一刻：真的走了一整圈、也隔夠久了，就記下來；她一有空（手上那句說完）就認人 */
  function onLoopArrive(now) {
    if (walked < innerWidth * 0.9 || now < loopReadyAt) return;   // 要真的走了一整圈
    loopOwed = now;
  }
  function sayLoopIfFree(now) {
    if (!loopOwed) return;
    if (now - loopOwed > 8000 || !audioUnlocked || askPending || document.hidden) { loopOwed = 0; return; }   // 太久了就算了
    if (now < bubUntil + 700 || now < lastSayAt + 3500) return;
    loopOwed = 0;
    walked = 0;
    loopReadyAt = now + 60000;
    say(LINE.loop, 3600);
    nextTalk = now + 9000 + Math.random() * 7000;
  }

  /* ---------- 載入模型（載入後才建立場景） ---------- */
  async function loadActor() {
    const surface = document.createElement('canvas');
    const context = surface.getContext('webgl2', { antialias: true, alpha: true });
    if (!context) throw new Error('WebGL unavailable');
    const loadTex = (url, srgb) => new Promise((res, rej) => {
      const t = new E.TextureLoader().load(url, () => res(t), undefined, rej);
      t.flipY = false; if (srgb) t.colorSpace = E.SRGBColorSpace;
    });
    const loader = new E.GLTFLoader().setMeshoptDecoder(E.MeshoptDecoder);
    const [buf, albedo, normal] = await Promise.all([
      fetch(BASE + 'hero.glb').then(r => { if (!r.ok) throw new Error('glb ' + r.status); return r.arrayBuffer(); }),
      loadTex(BASE + 'hero-albedo.jpg', true),
      loadTex(BASE + 'hero-normal.png', false)
    ]);
    const gltf = await new Promise((ok, ng) => loader.parse(buf, '', ok, ng));

    const model = gltf.scene;
    model.scale.setScalar(CFG.SCALE);
    const bones = [], skinned = [];
    model.traverse(o => {
      if (o.isBone) bones.push(o);
      if (o.isSkinnedMesh) {
        skinned.push(o); o.frustumCulled = false;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.map = albedo; m.normalMap = normal; m.needsUpdate = true; });
      }
    });
    const bone = n => bones.find(b => b.name === n);
    const hips = bone('Hips'), spine = bone('Spine01');

    const yawGroup = new E.Group(); yawGroup.add(model);
    const scene = new E.Scene(); scene.add(yawGroup);
    scene.add(new E.HemisphereLight(0xffffff, 0x9aa4b8, 2.2));
    const sun = new E.DirectionalLight(0xffffff, 2); sun.position.set(2, 4, 3); scene.add(sun);
    const rim = new E.DirectionalLight(0xffce87, 3.65); rim.position.set(2, 3, -5); scene.add(rim);

    /* 站姿：取走路動畫「兩腳交會」的一格，並讓右腿複製左腿 */
    const mixer = new E.AnimationMixer(model);
    const action = mixer.clipAction(gltf.animations[0]); action.play();
    mixer.setTime(CFG.IDLE_T);
    for (const n of ['UpLeg', 'Leg', 'Foot', 'ToeBase']) bone('Right' + n).quaternion.copy(bone('Left' + n).quaternion);
    const idlePose = bones.map(b => ({ b, p: b.position.clone(), q: b.quaternion.clone() }));

    /* 量出站姿的實際高度（含骨架變形），以腳底為地面 */
    model.updateMatrixWorld(true);
    let minY = 1e9, maxY = -1e9; const v = new E.Vector3();
    skinned.forEach(m => {
      m.skeleton.update();
      const n = m.geometry.attributes.position.count;
      for (let i = 0; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y; }
    });
    const hp = new E.Vector3(); hips.getWorldPosition(hp);
    model.position.set(-hp.x, -minY, -hp.z);
    const span = maxY - minY;
    let ppm = H / span;

    /* 渲染器（透明背景、正交鏡頭 → 像素大小精準） */
    const renderer = new E.WebGLRenderer({ canvas: surface, context, alpha: true, antialias: true });
    renderer.setPixelRatio(clamp(window.devicePixelRatio || 1, 1, 2));
    renderer.setSize(CW, CH); renderer.setClearColor(0x000000, 0);
    const cv = renderer.domElement;
    const placeCanvas = () => { cv.style.cssText = `left:${-(CW - W) / 2}px;bottom:${-PAD}px;width:${CW}px;height:${CH}px`; };
    /* 貼臉特寫時她會放大好幾倍：畫布解析度跟著提高，臉才不會糊掉 */
    let quality = 0;
    const fit = () => {
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
      const qMax = Math.max(1, Math.floor(3200 / (Math.max(CW, CH) * dpr)));
      const q = clamp(Math.round(scale / dpr / 1.4), 1, qMax);
      if (q === quality) return;
      quality = q;
      renderer.setSize(CW * q, CH * q, false);
      placeCanvas();
    };
    fit();
    stage.appendChild(cv);
    const cam = new E.OrthographicCamera(-CW / 2 / ppm, CW / 2 / ppm, (CH - PAD) / ppm, -PAD / ppm, 0.1, 50);
    cam.position.z = 10;

    const tmpQ = new E.Quaternion(), axisX = new E.Vector3(1, 0, 0);
    const axisZ = new E.Vector3(0,0,1);
    const raise = (b, z) => { tmpQ.setFromAxisAngle(axisZ, z); b.quaternion.multiply(tmpQ); };
    let lastPaint = -Infinity;
    return {
      span,
      resize() {
        ppm = H / span;
        lastPaint = -Infinity;
        quality = 0; fit();
        cam.left = -CW / 2 / ppm; cam.right = CW / 2 / ppm; cam.top = (CH - PAD) / ppm; cam.bottom = -PAD / ppm;
        cam.updateProjectionMatrix();
      },
      draw(dt, now, pace, pose) {
        if (!pace && blend >= .995 && now-lastPaint < 88) return;
        if (now-lastPaint < 23) return;
        dt = Math.min(.17, now-lastPaint > dt*1000 ? (now-lastPaint)/1000 : dt);
        lastPaint = now;
        rim.visible = !!pose;
        yawGroup.rotation.y = yaw;
        cam.rotation.x = -(pose?.tilt || 0);
        cam.position.set(0, Math.sin(-cam.rotation.x) * 10, Math.cos(cam.rotation.x) * 10);
        if (!pace && blend > 0.995) { blend = 1; action.time = CFG.IDLE_T; }
        action.timeScale = pace || CFG.WALK_TIMESCALE;
        mixer.update(dt);
        if (blend > 0) for (const s of idlePose) { s.b.quaternion.slerp(s.q, blend); s.b.position.lerp(s.p, blend); }
        if (blend > 0.5) { tmpQ.setFromAxisAngle(axisX, Math.sin(now / 1000 * 2.2) * 0.012 * blend); spine.quaternion.multiply(tmpQ); }
        if (pose?.swing) {
          raise(bone('LeftArm'), -2.36 * pose.swing);
          raise(bone('RightArm'), 2.36 * pose.swing);
          for (const side of ['Left', 'Right']) {
            tmpQ.setFromAxisAngle(axisX, -0.5 * pose.swing);
            bone(side + 'UpLeg').quaternion.multiply(tmpQ);
          }
        }
        renderer.render(scene, cam);
      }
    };
  }

  // Same rig, pre-rendered from its walk cycle for devices without WebGL.
  function spriteActor() {
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    const atlas = new Image();
    atlas.src = BASE + 'walk.webp';
    cv.width = 338; cv.height = 496;
    cv.style.cssText = 'height:106%;width:auto;max-width:none;bottom:-2%;left:50%;translate:-50% 0';
    stage.appendChild(cv);
    let phase = 0;
    let prevFrame = -1;
    return {span: 1.85, resize(){}, draw(dt, now, pace) {
      if (!atlas.naturalWidth) return;
      phase += dt * pace;
      const i = pace ? 1 + Math.floor(phase * 8) % 8 : 0;
      if (prevFrame === i) return;
      prevFrame = i;
      ctx.clearRect(0,0,338,496);
      ctx.drawImage(atlas, i%3*338, Math.floor(i/3)*496,338,496,0,0,338,496);
      cv.style.scale = yaw < -0.45 ? '-1 1' : '1';
    }};
  }

  async function init() {
    const actor = await loadActor().catch(spriteActor);
    let WALK_PX_PER_S = CFG.STRIDE_MPS * CFG.WALK_TIMESCALE * H / actor.span;
    let projected = false;
    let onMap = false;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = clamp((now - last) / 1000, 0, 0.1); last = now;
      const pose = guide.pose;
      if (pose?.map && !onMap && !askPending) hideBubble();
      onMap = !!pose?.map;
      const ratio = pose ? Math.max(.01, pose.height / CFG.CHAR_PX) : 1;
      if (scale !== ratio) { scale = ratio; layoutBox(); actor.resize(); }
      if (!pose && projected) {
        x = clamp(x, 0, innerWidth-W); y = floor(); setState('idle'); timer = 1.2;
        stage.style.transform = ''; pet.style.opacity = '';
      }
      projected = !!pose;

      if (pose && state !== 'drag' && state !== 'fall') {
        const desired = pose.pace ? 'walk' : 'idle';
        if (state !== desired) setState(desired);
        x = pose.x - W * scale / 2;
        y = floor();
        stage.style.transform = pose.roll ? `rotate(${pose.roll}rad)` : '';
        pet.style.opacity = String(pose.opacity ?? 1);
        shadow.style.opacity = pose.swing ? '0' : '';
      } else if (state === 'walk') {
        x += dir * WALK_PX_PER_S * dt;
        walked += WALK_PX_PER_S * dt;
        const maxX = innerWidth - W;
        if (x <= 0) { x = 0; dir = 1; onEdge(); }
        if (x >= maxX) { x = maxX; dir = -1; onEdge(); }
        /* 折返後走回訪客（遊標）面前：認出對方，偶爾吐槽一句 */
        if (loopPending && (dir > 0 ? x + W / 2 >= loopAnchor : x + W / 2 <= loopAnchor)) {
          loopPending = false;
          onLoopArrive(now);
        }
        if ((timer -= dt) <= 0) pickAction();
      } else if (state === 'idle') {
        if ((timer -= dt) <= 0) pickAction();
      } else if (state === 'fall') {
        vy += 2400 * dt; y += vy * dt;
        if (y >= floor()) {
          y = floor(); vy = 0;
          const drop = floor() - fallFrom;
          pickAction();
          if (drop > 36) say('給我記住,好痛!');   // 從高處摔下來才喊痛
        }
      } else if (state === 'drag') {
        swing *= Math.pow(0.02, dt);
        stage.style.transformOrigin = '50% 0';
        stage.style.transform = `rotate(${clamp(swing, -18, 18)}deg)`;
      }

      /* 她走到滑鼠指標底下時也算「碰到」，一樣會開口 */
      const overHero = mouseSeen && (state === 'walk' || state === 'idle') &&
        mouseX >= x && mouseX <= x + W*scale && mouseY >= y - 6 && mouseY <= y + H*scale;
      if (overHero && !hoverInside) hoverSay();
      hoverInside = overHero;

      /* 她自己會開口的時機：走動或站著、沒在等訪客回答、第一次互動之後（瀏覽器才准她出聲） */
      const canTalk = enabled && !document.hidden && audioUnlocked && !askPending && !pose?.map &&
        !document.querySelector('[aria-modal="true"]') &&
        now > holdTalkUntil && now > quietUntil && (state === 'walk' || state === 'idle');
      /* 經過某個段落：手上這句說完、隔一下就聊，不用等到下一次巡場；一次只聊一個景點 */
      if (canTalk && spotQueue.length && now > bubUntil + 700 && now > lastSayAt + 3500 && now > lastSpotAt + SPOT_GAP) {
        const id = spotQueue.shift();
        if (spotVisible.has(id) && SPOTS[id]) {
          spotLast[id] = now;
          lastSpotAt = now;
          say(SPOTS[id].line, 3600);
          nextTalk = now + 9000 + Math.random() * 7000;
        }
      }
      /* 剛走回訪客面前：比一般巡場台詞優先 */
      if (canTalk) sayLoopIfFree(now);
      /* 巡場時自己找話說：走動或站著時，每隔 9～16 秒開口一次 */
      if (canTalk && now > nextTalk && now > bubUntil + 900 && now > lastSayAt + 1500) {
        patrolSay();
        nextTalk = now + 9000 + Math.random() * 7000;
      }

      const target = pose?.yaw ?? (state === 'walk' ? dir * CFG.WALK_YAW : (state === 'idle' && faceBack ? Math.PI : 0));
      let d = target - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      yaw += d * Math.min(1, dt * 9);
      const pace = state === 'drag' ? 1.7 : (pose?.pace ?? (state === 'walk' ? CFG.WALK_TIMESCALE : 0));
      blend += ((pace ? 0 : 1) - blend) * Math.min(1, dt * 9);

      pet.style.transform = `translate(${x}px,${y}px)`;
      if (bub.classList.contains('on')) placeBubble();
      if (!document.hidden) actor.draw(dt, now, pace, pose);
    }

    /* 即時調整大小：畫布、鏡頭、走路速度（腳才不會滑）、位置一起更新 */
    api.setSize = px => {
      const grounded = state !== 'drag' && state !== 'fall';
      dims(px); layoutBox();
      WALK_PX_PER_S = CFG.STRIDE_MPS * CFG.WALK_TIMESCALE * H / actor.span;
      actor.resize();
      x = clamp(x, 0, Math.max(0, innerWidth - W));
      y = grounded ? floor() : Math.min(y, floor());
      if (bub.classList.contains('on')) placeBubble();
    };
    api.start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
    api.stop = () => cancelAnimationFrame(raf);
    loaded = true;
    setState('idle'); timer = 1.2;
  }

  /* ---------- 滑鼠碰觸 = 說話；長按左鍵 = 拎住；放開左鍵 = 自由掉落 ---------- */
  const HOLD_MS = 240;   // 按住超過這個時間才算「拎住她」
  let holdTimer = 0;

  /* 滑鼠一碰到她就自動說一句（觸控沒有 hover，改成點一下回話） */
  pet.addEventListener('pointerenter', e => {
    if (e.pointerType === 'touch') return;
    hoverSay();
  });

  pet.addEventListener('pointerdown', e => {
    if (!loaded || !enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;   // 只認滑鼠左鍵
    pet.setPointerCapture(e.pointerId);
    lastPX = e.clientX; lastPY = e.clientY;
    grabDX = e.clientX - x; grabDY = e.clientY - y;
    saidPickup = false;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      if (!enabled || state === 'drag') return;
      cancelAsk();                               // 被拎起來就不問了
      grabDX = lastPX - x; grabDY = lastPY - y;   // 以長按當下的指標位置為抓點
      setState('drag');
    }, HOLD_MS);
    e.preventDefault();
  });
  pet.addEventListener('pointermove', e => {
    if (state !== 'drag') { lastPX = e.clientX; lastPY = e.clientY; return; }
    swing -= (e.clientX - lastPX) * 0.7;
    lastPX = e.clientX; lastPY = e.clientY;
    x = clamp(e.clientX - grabDX, 0, innerWidth - W * scale);
    y = clamp(e.clientY - grabDY, 0, floor());
    // 一離開地面（被拎到半空中）就說「不要鬧了!」
    if (y < floor() - 1 && !saidPickup) { saidPickup = true; say('不要鬧了!'); }
  });
  const release = () => {
    clearTimeout(holdTimer);
    if (state === 'drag') {
      // 放開左鍵 = 解除拎住，交還重力自由掉落
      stage.style.transformOrigin = '0 100%';
      vy = 0; fallFrom = y;
      if (y < floor() - 1) setState('fall');
      else pickAction();
      return;
    }
    // 短按（還沒進入拎住）＝ 點一下，讓她回一句
    if (state !== 'fall') {
      if (guide.pose?.map && !guide.pose.travelling) guide.next?.();
      else react();
    }
  };
  pet.addEventListener('pointerup', release);
  pet.addEventListener('pointercancel', release);
  addEventListener('resize', () => {
    x = Math.min(x, Math.max(0, innerWidth - W));
    if (state !== 'drag' && state !== 'fall') y = floor();
  });
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  /* ---------- 對外介面 ---------- */
  api.enable = () => {
    if (!loaded) return;
    enabled = true;
    guide.enabled = true;
    if (state !== 'drag' && state !== 'fall') y = floor();
    fallFrom = y;
    nextTalk = performance.now() + 5000;   // 開場招呼之後，隔幾秒再自己開口
    clearTimeout(holdTimer);
    scanSpots();                           // 開始注意頁面上的「景點」
    pet.classList.add('on');
    void pet.offsetWidth;                 // 讓 opacity 轉場生效
    pet.classList.add('ready');
    api.start();
  };
  api.disable = () => {
    enabled = false;
    guide.enabled = false;
    clearTimeout(holdTimer);
    clearTimeout(api.onMusic.t);
    listenPiano.tries = 0;
    pendingSpeak = null;
    cancelAsk();
    hideBubble();
    if (api.stop) api.stop();
    stopVoice();
    pet.classList.remove('ready', 'on');
    if (state === 'drag') { setState('idle'); y = floor(); fallFrom = y; }
  };
  api.say = say;
  api.react = react;
  /* 只讀的狀態一覽，方便驗收時看看她注意到哪些景點 */
  api.spots = () => ({ visible: [...spotVisible], queued: [...spotQueue], last: { ...spotLast } });
  api.ready = init();
  api.ready.catch(err => console.error('女主角載入失敗', err));
})();
