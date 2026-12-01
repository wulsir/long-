// 女主角台詞的瀏覽器驗收：第一次遇見、經過景點、音樂播放時停下來、點她多聊一輪、走回訪客面前、同一輪不重複。
// 用法：開發伺服器先跑起來（npm run dev），再 `node scripts/qa-heroine.mjs [desktop|mobile|visual]`。截圖寫到 screenshots/。
// 需要 puppeteer-core 與 @sparticuz/chromium（見 qa-browser.mjs 的說明），不在 package.json 裡：
//   npm install --no-save puppeteer-core @sparticuz/chromium @fontsource/noto-sans-tc
import { launch, attachErrorCollector, sleep } from "./qa-browser.mjs";

const URL = process.env.QA_URL || "http://127.0.0.1:8080/";
const SHOT = (name) => `screenshots/${name}.png`;

const MEET = "你來得正好！我要去看一滴不肯落地的油。陪我去嗎？";
const SLIP = "先遮住標題！光看這行公式，你猜得到今天的主角是誰嗎？";
const RUTHERFORD = "幫我盯一下金箔。我剛才一眨眼，就錯過那顆往回飛的粒子了！";
const LOGIC = "陪我做一題？我負責找反例，你負責提醒我別看漏那個「不」字。";
const PIANO = "噓，這段鋼琴我很喜歡。等兩個小節再巡，好不好？";
const LOOP = "咦，又是你！我走了一整圈，位移是零，腳痠倒是真的。";
const ASK = "兩條擺一樣長，從同樣的角度放手。你猜，重的那顆會先回來嗎？";
const ANSWER_HEAVY = "我第一次也押它。來，把一顆調重一點，盯著它們經過最低點的那一刻！";
const ANSWER_TOGETHER = "答對了！換你挑兩個差最多的質量，我們看它們還合不合拍。";

const errors = [];
const results = [];
const ok = (name, detail = "") => { results.push({ name, pass: true, detail }); console.log("✓", name, detail); };
const fail = (name, detail = "") => { results.push({ name, pass: false, detail }); console.log("✗", name, detail); };

const bubbleText = (page) => page.evaluate(() => {
  const b = document.getElementById("fxHeroBub");
  return b && b.classList.contains("on") ? (b.querySelector(".txt")?.textContent || "") : "";
});
const heroState = (page) => page.evaluate(() => ({
  state: document.getElementById("fxHero")?.dataset.state || "",
  playing: document.getElementById("fxFab")?.classList.contains("playing") || false,
  overflow: document.documentElement.scrollWidth - window.innerWidth,
}));
const spots = (page) => page.evaluate(() => JSON.stringify(window.__heroine.spots()));

/* 這個環境的 WebGL 很慢，一張截圖要好幾秒。
   snap：不等它寫完（避免錯過接下來的台詞），最後再一起等；
   snapFrozen：先暫停她的動畫再拍，泡泡一定在畫面裡——只用在「後面沒有別句要等」的時候。 */
const snaps = [];
const snap = (page, name) => { snaps.push(page.screenshot({ path: SHOT(name) }).catch((e) => fail("截圖 " + name, e.message))); };
async function snapFrozen(page, name) {
  await page.evaluate(() => window.__heroine.stop());
  await page.screenshot({ path: SHOT(name), optimizeForSpeed: true });
  await page.evaluate(() => window.__heroine.start());
}

/* 輪詢等泡泡說出指定句子；onSeen 會在每句第一次出現時被呼叫 */
async function waitAll(page, wants, timeout, label, onSeen) {
  const t0 = Date.now();
  const seen = [];
  while (Date.now() - t0 < timeout) {
    const t = await bubbleText(page);
    if (t && !seen.includes(t)) { seen.push(t); onSeen?.(t); }
    if (wants.every((w) => seen.includes(w))) return { ms: Date.now() - t0, seen };
    await sleep(100);
  }
  throw new Error(`${label}：${timeout}ms 內沒齊（缺少：${wants.filter((w) => !seen.includes(w)).join(" | ") || "無"}；看過：${seen.join(" | ") || "無"}）`);
}
const waitBubble = (page, want, timeout, label, onSeen) => waitAll(page, [want], timeout, label, onSeen);
async function waitReady(page) {
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) {
    if (await page.evaluate(() => !!document.getElementById("fxHero")?.classList.contains("ready"))) return;
    await sleep(200);
  }
  throw new Error("女主角沒有載入完成（#fxHero.ready）");
}
async function clickHero(page) {
  const box = await (await page.$("#fxHero")).boundingBox();
  const px = box.x + box.width / 2, py = box.y + box.height * 0.75;   // 點她身體，不是頭頂
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.mouse.up();
}
/* 點一下頁面左邊的空白處：瀏覽器要第一次互動才准她出聲，音樂也會在這時自動開始播 */
const firstInteraction = (page) => page.mouse.click(6, 400);
const scrollToSpot = (page, id, block = "center") =>
  page.evaluate((id, block) => document.querySelector(`[data-fx-spot="${id}"]`).scrollIntoView({ block }), id, block);
/* 記錄她走過的狀態（idle／walk…）與水平位置範圍，證明巡場動畫還在 */
async function recordMotion(page) {
  await page.evaluate(() => {
    const el = document.getElementById("fxHero");
    const rec = { states: new Set(), minX: 1e9, maxX: -1e9 };
    window.__qaMotion = rec;
    new MutationObserver(() => rec.states.add(el.dataset.state)).observe(el, { attributes: true, attributeFilter: ["data-state"] });
    (function tick() {
      const m = /translate\(([-\d.]+)px/.exec(el.style.transform || "");
      if (m) { const px = +m[1]; rec.minX = Math.min(rec.minX, px); rec.maxX = Math.max(rec.maxX, px); }
      requestAnimationFrame(tick);
    })();
  });
}
const readMotion = (page) => page.evaluate(() => ({ states: [...window.__qaMotion.states], travel: Math.round(window.__qaMotion.maxX - window.__qaMotion.minX) }));

/* ---------- 桌面：遇見 → 景點 → 鋼琴 → 點她多聊一輪 → 捲到邏輯小測 ---------- */
async function desktop() {
  const browser = await launch({ width: 1280, height: 800 });
  const page = await browser.newPage();
  attachErrorCollector(page, errors);
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
  await waitReady(page);
  await recordMotion(page);   // 在頁面裡記下她每一刻的狀態與位置

  const before = await bubbleText(page);
  if (before === "") ok("第一次互動前她先不出聲（瀏覽器限制）"); else fail("第一次互動前她先不出聲", before);

  /* 一開始就在視野裡的有今日物理箋和拉塞福散射；音樂在第一次互動時自動播放 */
  await firstInteraction(page);
  const meet = await waitBubble(page, MEET, 6000, "第一次遇見").catch((e) => ({ error: e }));
  if (meet.error) fail("第一次遇見的台詞", meet.error.message); else ok("第一次遇見的台詞", `${meet.ms}ms`);
  snap(page, "qa-heroine-01-meet");

  /* 若瀏覽器播不了 mp3（面板沒亮），改用面板切到合成曲目，確保 onMusic 有被呼叫 */
  if (!(await heroState(page)).playing) {
    await page.evaluate(() => {
      document.getElementById("fxFab").click();
      document.querySelector("#fxList button[data-i='1']").click();
      document.getElementById("fxClose").click();
    });
    if (!(await heroState(page)).playing) fail("音樂播放中", "面板顯示沒在播");
  }
  let pianoState = "";
  const trio = await waitAll(page, [SLIP, PIANO, RUTHERFORD], 60000, "開場三句", async (t) => {
    if (t === PIANO) { pianoState = (await heroState(page)).state; snap(page, "qa-heroine-02-piano"); }
    if (t === RUTHERFORD) snap(page, "qa-heroine-03-rutherford");
  }).catch((e) => ({ error: e }));
  if (trio.error) fail("開場三句（物理箋・鋼琴・拉塞福）", trio.error.message + " " + (await spots(page)));
  else ok("開場三句（物理箋・鋼琴・拉塞福）", `${trio.ms}ms，順序：${trio.seen.map((x) => x.slice(0, 5)).join(" → ")}`);
  if (pianoState && pianoState !== "idle") fail("聽鋼琴時站著不動", `狀態=${pianoState}`);
  else if (pianoState) ok("聽鋼琴時站著不動", `泡泡出現時狀態=${pianoState}`);

  /* 點她一下 → 問單擺；選「重的先！」→ 回應 + 去看實驗的連結 */
  await sleep(1000);
  await clickHero(page);
  const ask = await waitBubble(page, ASK, 4000, "點她多聊一輪", () => snap(page, "qa-heroine-04-ask")).catch((e) => ({ error: e }));
  const choices = await page.evaluate(() => [...document.querySelectorAll("#fxHeroBub .fxq button")].map((b) => b.textContent));
  if (ask.error) fail("點她一下會先問一題", ask.error.message);
  else if (choices.join(",") !== "重的先！,一起回來！") fail("問題附兩個選項", choices.join(","));
  else ok("點她一下會先問一題（附兩個選項）");

  await page.evaluate(() => [...document.querySelectorAll("#fxHeroBub .fxq button")].find((b) => b.textContent === "重的先！").click());
  await sleep(250);
  const heavy = await bubbleText(page);
  const goHref = await page.evaluate(() => document.querySelector("#fxHeroBub .fxgo")?.getAttribute("href") || "");
  if (heavy === ANSWER_HEAVY && goHref === "/物理實驗動畫/pendulum_energy.html") ok("選「重的先！」的回應（含單擺實驗連結）");
  else fail("選「重的先！」的回應", `${heavy} / ${goHref}`);
  snap(page, "qa-heroine-05-answer");

  /* 再點她：剛聊過一輪，先不問，改說短句；連點五次同一輪內不重複 */
  const said = [];
  for (let i = 0; i < 5; i++) {
    await sleep(1300);
    await clickHero(page);
    await sleep(200);
    said.push(await bubbleText(page));
  }
  const dup = said.find((s, i) => said.indexOf(s) !== i);
  if (dup) fail("同一輪隨機台詞不重複", said.join(" | "));
  else if (said.includes(ASK)) fail("剛聊過一輪，先不再問", said.join(" | "));
  else if (said.some((s) => !s)) fail("點她會回話", said.join(" | "));
  else ok("同一輪隨機台詞不重複（連點五次）", said.map((s) => s.slice(0, 8)).join(" | "));

  /* 邏輯小測在首屏之下：捲過去，她「經過」時聊一句 */
  await scrollToSpot(page, "logic");
  const logic = await waitBubble(page, LOGIC, 45000, "經過邏輯小測").catch((e) => ({ error: e }));
  if (!logic.error) await snapFrozen(page, "qa-heroine-06-logic");
  if (logic.error) fail("經過邏輯小測", logic.error.message + " " + (await spots(page))); else ok("經過邏輯小測", `${logic.ms}ms`);

  const overflow = (await heroState(page)).overflow;
  if (overflow > 0) fail("桌面沒有橫向溢位", `${overflow}px`); else ok("桌面沒有橫向溢位");
  /* 桌面這一段她大多在「停下來聽鋼琴」（慢動作環境會放大成整段測試），走動的驗證留給手機流程 */
  console.log("ℹ 桌面期間她的狀態：", JSON.stringify(await readMotion(page)));
  await Promise.all(snaps.splice(0));
  await browser.close();
}

/* ---------- 手機：走回訪客面前 + 問題泡泡不超出畫面 ---------- */
async function mobile() {
  const browser = await launch({ width: 390, height: 844 });
  const page = await browser.newPage();
  attachErrorCollector(page, errors);
  /* 這一關先把音樂關掉：她停下來聽鋼琴的幾秒，在這個慢速的軟體渲染環境裡會放大成一分鐘 */
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("physics-music", "off"); } catch { /* 沒有 localStorage 就算了 */ } });
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
  await waitReady(page);
  await recordMotion(page);
  await firstInteraction(page);
  await page.mouse.move(195, 420);   // 「訪客」在畫面中央
  /* 軟體渲染只有幾 fps，她的腳步（每幀最多推進 50ms）會變成慢動作，所以給她四分鐘走完一整圈 */
  const loop = await waitBubble(page, LOOP, 240000, "走回訪客面前").catch((e) => ({ error: e }));
  if (loop.error) fail("再次走回訪客面前", loop.error.message); else ok("再次走回訪客面前", `${loop.ms}ms`);
  if (!loop.error) await snapFrozen(page, "qa-heroine-07-loop-mobile");
  const motion = await readMotion(page);
  if (!motion.states.includes("walk") || motion.travel < 150) fail("手機：巡場動畫保留", JSON.stringify(motion));
  else ok("手機：巡場動畫保留", `狀態=${motion.states.join(",")}，走動範圍 ${motion.travel}px`);

  await sleep(1500);
  await clickHero(page);
  const ask = await waitBubble(page, ASK, 4000, "手機點她").catch((e) => ({ error: e }));
  if (ask.error) fail("手機：點她會問一題", ask.error.message); else ok("手機：點她會問一題");
  if (!ask.error) await snapFrozen(page, "qa-heroine-08-ask-mobile");
  const rect = await page.evaluate(() => { const r = document.getElementById("fxHeroBub").getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: innerWidth, ov: document.documentElement.scrollWidth - innerWidth }; });
  if (rect.l < 0 || rect.r > rect.w + 1 || rect.t < 0 || rect.ov > 0) fail("手機：問題泡泡在畫面內", JSON.stringify(rect));
  else ok("手機：問題泡泡在畫面內", `${Math.round(rect.r - rect.l)}px 寬`);

  await page.evaluate(() => [...document.querySelectorAll("#fxHeroBub .fxq button")].find((b) => b.textContent === "一起回來！").click());
  await sleep(250);
  const together = await bubbleText(page);
  if (together === ANSWER_TOGETHER) ok("選「一起回來！」的回應"); else fail("選「一起回來！」的回應", together);
  await Promise.all(snaps.splice(0));
  await browser.close();
}

/* ---------- 截圖專用：這個環境一張截圖要好幾秒，泡泡早就不見了，所以先暫停她的動畫再拍 ---------- */
async function visual() {
  const browser = await launch({ width: 1280, height: 800 });
  const page = await browser.newPage();
  attachErrorCollector(page, errors);
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
  await waitReady(page);
  await firstInteraction(page);
  await waitBubble(page, MEET, 6000, "第一次遇見").catch(() => {});
  await page.evaluate(() => window.__heroine.stop());
  await page.screenshot({ path: SHOT("qa-heroine-01-meet"), optimizeForSpeed: true });
  await page.evaluate(() => window.__heroine.start());
  await sleep(1500);
  await clickHero(page);
  const ask = await waitBubble(page, ASK, 4000, "點她多聊一輪").catch((e) => ({ error: e }));
  await page.evaluate(() => window.__heroine.stop());
  await page.screenshot({ path: SHOT("qa-heroine-04-ask"), optimizeForSpeed: true });
  if (ask.error) { fail("截圖：問題泡泡", ask.error.message); await browser.close(); return; }
  await page.evaluate(() => window.__heroine.start());
  await page.evaluate(() => [...document.querySelectorAll("#fxHeroBub .fxq button")].find((b) => b.textContent === "一起回來！").click());
  await sleep(100);
  await page.evaluate(() => window.__heroine.stop());
  await page.screenshot({ path: SHOT("qa-heroine-05-answer"), optimizeForSpeed: true });
  const t = await bubbleText(page);
  ok("截圖：問題與回應的泡泡", t.slice(0, 12) + "…");
  await browser.close();
}

const only = process.argv[2];
try {
  if (only === "visual") { try { await visual(); } catch (e) { fail("截圖流程例外", e.stack || e.message); } }
  else {
    if (only !== "mobile") { try { await desktop(); } catch (e) { fail("桌面流程例外", e.stack || e.message); } }
    if (only !== "desktop") { try { await mobile(); } catch (e) { fail("手機流程例外", e.stack || e.message); } }
  }
} catch (e) { fail("流程例外", e.stack || e.message); }

console.log("\n==== 瀏覽器錯誤（已排除對外連線）====");
console.log(errors.length ? errors.join("\n") : "（無）");
const failed = results.filter((r) => !r.pass);
console.log(`\n==== 結果：${results.length - failed.length}/${results.length} 通過 ====`);
process.exit(failed.length || errors.length ? 1 : 0);
