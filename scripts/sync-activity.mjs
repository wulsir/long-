#!/usr/bin/env node
// Keeps 「最近動態」 in step with the real commit history.
//
// Usage:  node scripts/sync-activity.mjs [--repo wulsir/long-] [--limit 12]
//
// It asks `gh` for the newest commits and rewrites the RECENT_ACTIVITY array in
// src/data/siteData.ts from them, then prints what changed. Run it before a
// release (or from a hook) so the list never freezes on an old date.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'src/data/siteData.ts');

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const repo = arg('repo', 'wulsir/long-');
const limit = Number(arg('limit', '12'));
// Skip merge commits and the sync tooling itself; those say little to a reader.
const SKIP = /^(Merge (pull request|branch)|chore: 原始素材包)/;

const raw = execFileSync(
  'gh',
  ['api', `repos/${repo}/commits?per_page=60`, '--jq', '.[] | [.sha, .commit.author.date, (.commit.message | split("\\n")[0])] | @tsv'],
  { encoding: 'utf8' },
);

const rows = raw
  .trim()
  .split('\n')
  .map((line) => {
    const [sha, at, message] = line.split('\t');
    return { sha, at, message: message.trim() };
  })
  .filter((c) => c.sha && c.message && !SKIP.test(c.message))
  .slice(0, limit);

// Commit subjects are already written as reader-facing titles in a Chinese
// conventional-commit style, so the subject is used as-is; only the `type:`
// prefix is stripped so the list reads like prose.
const title = (message) => message.replace(/^[a-z]+(\([^)]*\))?!?:\s*/i, '');
// `feat` reads as something shared, everything else as a site update.
const kind = (message) => (/^feat/i.test(message) ? '分享' : '更新');

const lines = rows
  .map(({ sha, at, message }) => {
    const taipei = new Date(at).toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }).slice(5);
    const t = title(message).replace(/'/g, "\\'");
    return [
      '  {',
      `    date: '${taipei}',`,
      `    at: '${at}',`,
      `    type: '${kind(message)}',`,
      `    title: '${t}',`,
      `    href: 'https://github.com/${repo}/commit/${sha}',`,
      '  },',
    ].join('\n');
  })
  .join('\n');

const source = readFileSync(file, 'utf8');
const start = source.indexOf('export const RECENT_ACTIVITY: ActivityItem[] = [');
const end = source.indexOf('];', start);
if (start < 0 || end < 0) throw new Error('RECENT_ACTIVITY block not found');

const block =
  'export const RECENT_ACTIVITY: ActivityItem[] = [\n' + lines + '\n' + '];';
const next = source.slice(0, start) + block + source.slice(end + 2);

if (next === source) {
  console.log(`RECENT_ACTIVITY already up to date (${rows.length} commits).`);
} else {
  writeFileSync(file, next);
  console.log(`RECENT_ACTIVITY updated: ${rows.length} commits, newest ${rows[0]?.at ?? '-'}.`);
}
