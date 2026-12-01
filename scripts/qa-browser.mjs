// 啟動 Chromium（@sparticuz/chromium 內建的 binary + 隨附的系統函式庫），回傳 puppeteer-core 的 browser。
// 這個沙箱沒辦法下載 Playwright 的瀏覽器、也裝不了系統套件，所以改用 npm 上內建 binary 的版本；
// 偽裝成 Lambda 環境是為了讓它順便解出隨附的 Amazon Linux 函式庫（libnss3、libnspr4…）並設好 LD_LIBRARY_PATH。
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.AWS_EXECUTION_ENV ??= "AWS_Lambda_nodejs22.x";
const { default: chromium } = await import("@sparticuz/chromium");
const { default: puppeteer } = await import("puppeteer-core");

const FONT_DIR = join(tmpdir(), "fonts", "fonts", "NotoSansTC");
const FONT_SRC = "node_modules/@fontsource/noto-sans-tc/files";
const FONT_TTFS = ["noto-sans-tc-chinese-traditional-400-normal.ttf", "noto-sans-tc-chinese-traditional-600-normal.ttf"];
/* 沙箱沒有中文字型，截圖會整片空白。借用 npm 上 @fontsource 的 Noto Sans TC（woff），
   用 fontTools 轉成 ttf 放進這個 Chromium 的 fontconfig 目錄；轉不了就直接放 woff 試試。 */
function ensureCjkFonts() {
  if (FONT_TTFS.every((f) => existsSync(join(FONT_DIR, f)))) return;
  mkdirSync(FONT_DIR, { recursive: true });
  const py = `
import glob, os, sys
from fontTools.ttLib import TTFont
out = sys.argv[1]
for f in sorted(glob.glob(os.path.join(sys.argv[2], '*chinese-traditional-[46]00-normal.woff'))):
    font = TTFont(f); font.flavor = None
    font.save(os.path.join(out, os.path.basename(f).replace('.woff', '.ttf')))
`;
  try {
    execFileSync("python3", ["-c", py, FONT_DIR, FONT_SRC], { stdio: "ignore" });
  } catch {
    for (const w of [400, 600]) {
      const src = join(FONT_SRC, `noto-sans-tc-chinese-traditional-${w}-normal.woff`);
      if (existsSync(src)) copyFileSync(src, join(FONT_DIR, `noto-sans-tc-chinese-traditional-${w}-normal.woff`));
    }
  }
}

export async function launch({ width = 1280, height = 800 } = {}) {
  ensureCjkFonts();
  const executablePath = await chromium.executablePath();
  const browser = await puppeteer.launch({
    executablePath,
    headless: "shell",
    args: [...chromium.args, `--window-size=${width},${height}`, "--lang=zh-TW"],
    defaultViewport: { width, height, deviceScaleFactor: 1 },
  });
  return browser;
}

/* 只留真正的程式錯誤：對外連線（字型、GitHub、grok.com）在沙箱裡一定失敗，不算 */
export function attachErrorCollector(page, errors) {
  const external = /fonts\.g|grok\.com|api\.github\.com|github\.com/;
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (external.test(t) || /Failed to load resource/.test(t)) return;
    errors.push("console.error: " + t);
  });
  page.on("requestfailed", (r) => {
    if (external.test(r.url())) return;
    errors.push("requestfailed: " + r.url() + " " + (r.failure()?.errorText || ""));
  });
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
