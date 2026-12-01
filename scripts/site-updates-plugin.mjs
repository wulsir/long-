/**
 * 「最近動態」的資料來源：打包時就從 git 歷史整理出最新幾筆 commit，包進
 * `virtual:site-updates` 模組，讓伺服器渲染出來的 HTML 直接帶著正確的清單。
 *
 * 以前這個區塊是在瀏覽器裡即時打 GitHub API；抓不到（未登入每小時 60 次的限流、
 * 網路擋掉）就退回 `src/data/site.ts` 的策展清單——結果正式站看起來像「沒跟上更新、
 * 日期倒退」。改成打包時產生之後，清單一定對應到「這次部屬的 commit」。
 *
 * 來源順序：
 *   1. `git log`（本機 / 部屬環境的克隆，略過 merge commit）
 *   2. 筆數不足時（例如淺層克隆只有一兩筆）改抓 GitHub API，同一個 repo
 *   3. API 也沒有更多 → 用 git 的（連 merge commit 都算，只剩一筆 merge 時至少日期是對的）
 *   4. 什麼都沒有 → 空陣列，元件改用策展清單
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const VIRTUAL_MODULE_ID = "virtual:site-updates";
export const DEFAULT_REPO = "wulsir/long-";
export const MAX_ITEMS = 8;
/** 清單日期以台灣時間顯示；固定時區讓伺服器輸出和瀏覽器看到的一致，不會有 hydration 差異。 */
export const DISPLAY_TIME_ZONE = "Asia/Taipei";

// %H sha、%aI 作者時間（ISO）、%s 標題、%P 父 commit（兩個以上＝merge）
const GIT_LOG_ARGS = ["log", "-n", "60", "--format=%H%x1f%aI%x1f%s%x1f%P%x1e", "HEAD"];
const RECORD_SEP = "\x1e";
const UNIT_SEP = "\x1f";

/** 把 commit 標題轉成站上看得懂的類型與標題：去掉 feat: / fix: 這類前綴。 */
export function parseCommit(message) {
  const firstLine = String(message ?? "").split("\n")[0]?.trim() ?? "";
  const lower = firstLine.toLowerCase();
  const cleaned = firstLine.replace(/^(feat|fix|chore|docs|refactor|style|test|perf)(\([^)]*\))?:\s*/i, "");

  if (lower.startsWith("fix") || firstLine.includes("修復") || firstLine.includes("修補")) {
    return { type: "更新", title: cleaned };
  }
  if (lower.startsWith("feat") || firstLine.includes("新增") || firstLine.includes("加入")) {
    return { type: "分享", title: cleaned };
  }
  if (firstLine.includes("筆記") || firstLine.includes("文章") || firstLine.includes("散文")) {
    return { type: "筆記", title: cleaned };
  }
  return { type: "更新", title: cleaned };
}

/** ISO 時間 → `MM-DD`（以 DISPLAY_TIME_ZONE 計算）；無法解析回空字串。 */
export function formatDate(iso, timeZone = DISPLAY_TIME_ZONE) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("month")}-${pick("day")}`;
}

/** 一筆 commit → 元件吃的項目。 */
export function toUpdateItem(commit, repo = DEFAULT_REPO) {
  const { type, title } = parseCommit(commit.message);
  const sha = String(commit.sha ?? "").trim();
  return {
    date: formatDate(commit.date),
    type,
    title,
    ...(sha ? { href: `https://github.com/${repo}/commit/${sha}` } : {}),
  };
}

/** `git log --format` 的輸出（以 \x1e 分紀錄、\x1f 分欄位）→ commit 清單。 */
export function parseGitLog(stdout) {
  return String(stdout ?? "")
    .split(RECORD_SEP)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((record) => {
      const [sha = "", date = "", message = "", parents = ""] = record.split(UNIT_SEP);
      return { sha: sha.trim(), date: date.trim(), message, merge: parents.trim().split(/\s+/).filter(Boolean).length > 1 };
    });
}

export async function readGitCommits(root, execFileImpl = execFileAsync) {
  try {
    const { stdout } = await execFileImpl("git", GIT_LOG_ARGS, {
      cwd: root,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
    return parseGitLog(stdout);
  } catch {
    return []; // 沒有 git、不是 repo、或 HEAD 不存在
  }
}

/** 從 origin 網址推 GitHub repo（`wulsir/long-`）；推不出來用預設值。 */
export async function readRepoSlug(root, execFileImpl = execFileAsync) {
  try {
    const { stdout } = await execFileImpl("git", ["remote", "get-url", "origin"], { cwd: root });
    const match = String(stdout).trim().match(/github\.com[:/]([^/:]+)\/([^/]+?)(?:\.git)?\/?$/);
    return match ? `${match[1]}/${match[2]}` : DEFAULT_REPO;
  } catch {
    return DEFAULT_REPO;
  }
}

/** GitHub API 的 commits（略過 merge commit）；任何失敗都回空陣列。 */
export async function readApiCommits(repo, fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== "function") return [];
  try {
    const response = await fetchImpl(`https://api.github.com/repos/${repo}/commits?per_page=30`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "long-site-build" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return [];
    const list = await response.json();
    if (!Array.isArray(list)) return [];
    return list
      .filter((commit) => !Array.isArray(commit.parents) || commit.parents.length < 2)
      .map((commit) => ({
        sha: String(commit.sha ?? ""),
        date: commit.commit?.author?.date ?? commit.commit?.committer?.date ?? "",
        message: String(commit.commit?.message ?? ""),
      }));
  } catch {
    return [];
  }
}

/**
 * 決定最後要顯示的 commit：git 歷史夠多就直接用；不夠（淺層克隆）再問 GitHub API，
 * API 比較多筆才改用 API。回傳 `{ commits, source }`，source 是給建置紀錄看的一句話。
 */
export async function collectCommits({ root, repo = DEFAULT_REPO, maxItems = MAX_ITEMS, deps = {} }) {
  const execFileImpl = deps.execFile ?? execFileAsync;
  const fetchImpl = deps.fetch ?? globalThis.fetch;

  const fromGitAll = await readGitCommits(root, execFileImpl);
  const fromGit = fromGitAll.filter((commit) => !commit.merge);
  let commits = fromGit;
  let source = `git 歷史 ${fromGit.length} 筆`;
  if (fromGit.length < maxItems) {
    const fromApi = await readApiCommits(repo, fetchImpl);
    if (fromApi.length > fromGit.length) {
      commits = fromApi;
      source = `GitHub API ${fromApi.length} 筆（git 只有 ${fromGit.length} 筆）`;
    } else if (fromGit.length === 0 && fromGitAll.length > 0) {
      commits = fromGitAll;
      source = `git 歷史含 merge ${fromGitAll.length} 筆（只剩 merge commit）`;
    }
  }
  return { commits: commits.slice(0, maxItems), source };
}

/**
 * Vite plugin：`import { SITE_UPDATES } from "virtual:site-updates"`。
 * 內容在第一次被載入時算一次（dev server 重啟或重新 build 才會更新）。
 */
export function siteUpdatesPlugin({ execFile: execFileImpl, fetch: fetchImpl } = {}) {
  const resolvedId = "\0" + VIRTUAL_MODULE_ID;
  let root = process.cwd();
  let pending = null;

  return {
    name: "app-builder:site-updates",
    configResolved(config) {
      root = config.root;
      pending = null;
    },
    resolveId(id) {
      return id === VIRTUAL_MODULE_ID ? resolvedId : undefined;
    },
    async load(id) {
      if (id !== resolvedId) return undefined;
      pending ??= (async () => {
        const repo = await readRepoSlug(root, execFileImpl);
        const { commits, source } = await collectCommits({ root, repo, deps: { execFile: execFileImpl, fetch: fetchImpl } });
        console.info(`[site-updates] 最近動態：${source}`);
        return commits.map((commit) => toUpdateItem(commit, repo));
      })();
      return `export const SITE_UPDATES = ${JSON.stringify(await pending)};\n`;
    },
  };
}
