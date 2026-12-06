import assert from "node:assert/strict";
import { test } from "node:test";
import {
  collectCommits,
  formatDate,
  parseCommit,
  parseGitLog,
  readApiCommits,
  readRepoSlug,
  siteUpdatesPlugin,
  toUpdateItem,
  VIRTUAL_MODULE_ID,
} from "./site-updates-plugin.mjs";

const ok = (value) => ({ stdout: value });
const fail = () => {
  throw new Error("git unavailable");
};
const fakeCommits = (count) =>
  Array.from({ length: count }, (_, i) => ({
    sha: `sha${i}`,
    parents: [{ sha: "p" }],
    commit: { author: { date: `2026-11-${String(30 - i).padStart(2, "0")}T10:00:00Z` }, message: `feat: 第 ${i} 筆` },
  }));
const fakeFetch = (commits, calls = { n: 0 }) => async () => {
  calls.n += 1;
  return { ok: true, json: async () => commits };
};

test("parseCommit 去掉前綴並分類", () => {
  assert.deepEqual(parseCommit("feat(heroine): 加上情境台詞"), { type: "分享", title: "加上情境台詞" });
  assert.deepEqual(parseCommit("fix: 修復泡泡位置\n\n細節"), { type: "更新", title: "修復泡泡位置" });
  assert.deepEqual(parseCommit("物理小遊戲を v13 に更新"), { type: "更新", title: "物理小遊戲を v13 に更新" });
  assert.deepEqual(parseCommit("新增筆記：慣性"), { type: "分享", title: "新增筆記：慣性" });
  assert.deepEqual(parseCommit("散文：宿命的喚醒"), { type: "筆記", title: "散文：宿命的喚醒" });
  assert.deepEqual(parseCommit(""), { type: "更新", title: "" });
});

test("formatDate 以台灣時間輸出 MM-DD；解析不了回空字串", () => {
  assert.equal(formatDate("2026-12-01T15:28:07Z"), "12-01");
  assert.equal(formatDate("2026-12-01T17:30:00Z"), "12-02"); // 台灣已經是隔天凌晨
  assert.equal(formatDate("2026-01-05T00:00:00+08:00"), "01-05");
  assert.equal(formatDate("not a date"), "");
});

test("parseGitLog 解析 git log --format 的紀錄", () => {
  const commits = parseGitLog(
    `abc123\x1f2026-12-01T15:08:56Z\x1ffeat: 第一筆\x1fp1\x1e\ndef456\x1f2026-11-30T13:56:00+08:00\x1fMerge pull request #5\x1fp1 p2\x1e\n`,
  );
  assert.deepEqual(commits, [
    { sha: "abc123", date: "2026-12-01T15:08:56Z", message: "feat: 第一筆", merge: false },
    { sha: "def456", date: "2026-11-30T13:56:00+08:00", message: "Merge pull request #5", merge: true },
  ]);
  assert.deepEqual(parseGitLog(""), []);
});

test("toUpdateItem 組出日期、類型、標題與 commit 連結", () => {
  assert.deepEqual(toUpdateItem({ sha: "abc123", date: "2026-12-01T15:08:56Z", message: "feat(x): 加台詞" }, "wulsir/long-"), {
    date: "12-01",
    type: "分享",
    title: "加台詞",
    href: "https://github.com/wulsir/long-/commit/abc123",
  });
  assert.deepEqual(toUpdateItem({ sha: "", date: "", message: "沒有 sha" }), { date: "", type: "更新", title: "沒有 sha" });
});

test("readRepoSlug 從 origin 網址推 GitHub repo", async () => {
  assert.equal(await readRepoSlug(".", async () => ok("https://github.com/wulsir/long-.git\n")), "wulsir/long-");
  assert.equal(await readRepoSlug(".", async () => ok("git@github.com:wulsir/long-.git")), "wulsir/long-");
  assert.equal(await readRepoSlug(".", async () => ok("https://gitlab.com/x/y.git")), "wulsir/long-");
  assert.equal(await readRepoSlug(".", async () => fail()), "wulsir/long-");
});

test("readApiCommits 略過 merge commit，失敗回空陣列", async () => {
  const list = [
    ...fakeCommits(2),
    { sha: "merge1", parents: [{ sha: "a" }, { sha: "b" }], commit: { author: { date: "2026-12-01T00:00:00Z" }, message: "Merge pull request #5" } },
  ];
  const commits = await readApiCommits("wulsir/long-", async () => ({ ok: true, json: async () => list }));
  assert.deepEqual(commits.map((c) => c.sha), ["sha0", "sha1"]);
  assert.deepEqual(await readApiCommits("wulsir/long-", async () => ({ ok: false, json: async () => [] })), []);
  assert.deepEqual(await readApiCommits("wulsir/long-", async () => { throw new Error("offline"); }), []);
  assert.deepEqual(await readApiCommits("wulsir/long-", null), []);
});

test("collectCommits：本機歷史充足但 GitHub 更新較新時採用遠端", async () => {
  const calls = { n: 0 };
  const gitOut = Array.from({ length: 8 }, (_, i) => `local${i}\x1f2026-12-02T10:00:00Z\x1ffeat: 本機 ${i}\x1fp\x1e`).join("");
  const apiCommits = [{ sha: "remote", parents: [{ sha: "p" }], commit: { author: { date: "2026-12-05T15:24:34Z" }, message: "feat: 遠端最新" } }];
  const { commits, source } = await collectCommits({ root: ".", repo: "wulsir/long-", deps: { execFile: async () => ok(gitOut), fetch: fakeFetch(apiCommits, calls) } });
  assert.deepEqual(commits.map((commit) => commit.sha), ["remote"]);
  assert.equal(source, "GitHub API 1 筆（最新日期不早於本機）");
  assert.equal(calls.n, 1);
});

test("collectCommits：git 筆數不足（淺層克隆）時改用比較多的 API 結果", async () => {
  const gitOut = `only\x1f2026-11-28T00:00:00Z\x1ffeat: 唯一一筆\x1fp\x1e`;
  const { commits, source } = await collectCommits({ root: ".", repo: "wulsir/long-", deps: { execFile: async () => ok(gitOut), fetch: fakeFetch(fakeCommits(6)) } });
  assert.equal(commits.length, 6);
  assert.equal(commits[0].sha, "sha0");
  assert.equal(source, "GitHub API 6 筆（最新日期不早於本機）");
});

test("collectCommits：GitHub API 比本機舊時保留較新的 git 歷史", async () => {
  const calls = { n: 0 };
  const gitOut = `local\x1f2026-12-02T14:16:14+08:00\x1ffeat: 本機較新\x1fp\x1e`;
  const api = [{ sha: "old", parents: [{ sha: "p" }], commit: { author: { date: "2026-12-01T10:00:00Z" }, message: "feat: 遠端舊資料" } }];
  const { commits, source } = await collectCommits({ root: ".", repo: "wulsir/long-", deps: { execFile: async () => ok(gitOut), fetch: fakeFetch(api, calls) } });
  assert.deepEqual(commits.map((commit) => commit.sha), ["local"]);
  assert.equal(source, "git 歷史 1 筆");
  assert.equal(calls.n, 1);
});

test("collectCommits：API 沒有比較多就保留 git 的結果；兩者皆無回空陣列", async () => {
  const gitOut = `a\x1f2026-12-01T00:00:00Z\x1ffeat: a\x1fp\x1eb\x1f2026-12-01T00:00:00Z\x1ffeat: b\x1fp\x1e`;
  assert.equal((await collectCommits({ root: ".", deps: { execFile: async () => ok(gitOut), fetch: async () => ({ ok: false }) } })).commits.length, 2);
  assert.deepEqual(await collectCommits({ root: ".", deps: { execFile: async () => fail(), fetch: async () => { throw new Error("offline"); } } }), {
    commits: [],
    source: "git 歷史 0 筆",
  });
});

test("collectCommits：git 只剩 merge commit、API 也不通時，至少顯示 merge 那筆（日期正確）", async () => {
  const gitOut = `m1\x1f2026-12-01T15:28:07Z\x1fMerge pull request #5 from wulsir/arena/ee48cb18-long\x1fp1 p2\x1e`;
  const { commits, source } = await collectCommits({ root: ".", deps: { execFile: async () => ok(gitOut), fetch: async () => { throw new Error("offline"); } } });
  assert.equal(commits.length, 1);
  assert.equal(commits[0].sha, "m1");
  assert.equal(source, "git 歷史含 merge 1 筆（只剩 merge commit）");
});

test("siteUpdatesPlugin 提供 virtual:site-updates 模組，內容是打包時的 commit 清單", async () => {
  const gitOut = `abc123\x1f2026-12-01T15:08:56Z\x1ffeat(heroine): 加台詞\x1fp\x1e`;
  const plugin = siteUpdatesPlugin({ execFile: async (_bin, args) => (args[0] === "remote" ? ok("https://github.com/wulsir/long-.git") : ok(gitOut)), fetch: async () => ({ ok: false }) });
  plugin.configResolved({ root: "/tmp/anywhere" });
  assert.equal(plugin.resolveId("react"), undefined);
  const resolved = plugin.resolveId(VIRTUAL_MODULE_ID);
  assert.notEqual(resolved, undefined);
  const code = await plugin.load(resolved);
  assert.match(code, /^export const SITE_UPDATES = \[/);
  const items = JSON.parse(code.slice(code.indexOf("["), code.lastIndexOf("]") + 1));
  assert.deepEqual(items, [
    { date: "12-01", type: "分享", title: "加台詞", href: "https://github.com/wulsir/long-/commit/abc123" },
  ]);
});
