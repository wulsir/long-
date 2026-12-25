#!/usr/bin/env node
// Keeps 「最近動態」 in step with the real commit history.
//
// Usage:  node scripts/sync-activity.mjs [--repo wulsir/long-] [--limit 12]
//         node scripts/sync-activity.mjs --allow-offline
//
// It asks GitHub for the newest commits and rewrites RECENT_ACTIVITY in
// src/data/siteData.ts from them. The build uses --allow-offline so a temporary
// network outage cannot prevent the site from being deployed.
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
const allowOffline = argv.includes('--allow-offline');
const repo = arg('repo', 'wulsir/long-');
const parsedLimit = Number(arg('limit', '12'));
const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.floor(parsedLimit) : 12;
// Skip merge commits and the sync tooling itself; those say little to a reader.
const SKIP = /^(Merge (pull request|branch)|chore: 原始素材包)/;
const endpoint = `repos/${repo}/commits?per_page=60`;

function parseCommits(raw) {
  const payload = JSON.parse(raw);
  if (!Array.isArray(payload)) throw new Error('GitHub commits response is not an array');
  return payload
    .map((commit) => ({
      sha: commit.sha,
      at: commit.commit?.author?.date || commit.commit?.committer?.date,
      // Use only the subject. Commit bodies often contain newlines and co-author
      // trailers, neither of which belongs in the activity list.
      message: String(commit.commit?.message || '').split(/\r?\n/, 1)[0].trim(),
    }))
    .filter((commit) => commit.sha && commit.at && commit.message && !SKIP.test(commit.message))
    .slice(0, limit);
}

function readCommits() {
  // Prefer the authenticated GitHub CLI when it is available (local releases,
  // CI with GH_TOKEN). Vercel does not necessarily provide the gh binary, so
  // fall back to the public REST endpoint with curl.
  try {
    const raw = execFileSync('gh', ['api', endpoint], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return parseCommits(raw);
  } catch (ghError) {
    try {
      const raw = execFileSync(
        'curl',
        ['-fsSL', '--max-time', '30', `https://api.github.com/${endpoint}`],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
      return parseCommits(raw);
    } catch (curlError) {
      throw new Error(`Could not read commits from GitHub (${ghError.message}; ${curlError.message})`);
    }
  }
}

let rows;
try {
  rows = readCommits();
  if (!rows.length) throw new Error('GitHub returned no readable commits');
} catch (error) {
  if (!allowOffline) throw error;
  console.warn(`RECENT_ACTIVITY sync skipped: ${error.message}`);
  // Keep the last known-good data and let the production build continue.
  process.exit(0);
}

// Commit subjects are already written as reader-facing titles in a Chinese
// conventional-commit style, so the subject is used as-is; only the `type:`
// prefix is stripped so the list reads like prose.
const title = (message) => message.replace(/^[a-z]+(\([^)]*\))?!?:\s*/i, '');
// `feat` reads as something shared, everything else as a site update.
const kind = (message) => (/^feat/i.test(message) ? '分享' : '更新');
const quote = (value) => `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const lines = rows
  .map(({ sha, at, message }) => {
    const taipei = new Date(at).toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }).slice(5);
    return [
      '  {',
      `    date: ${quote(taipei)},`,
      `    at: ${quote(at)},`,
      `    type: ${quote(kind(message))},`,
      `    title: ${quote(title(message))},`,
      `    href: ${quote(`https://github.com/${repo}/commit/${sha}`)},`,
      '  },',
    ].join('\n');
  })
  .join('\n');

const source = readFileSync(file, 'utf8');
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
const withSyncedDate = source.replace(
  /export const RECENT_ACTIVITY_SYNCED = '[^']*';/,
  `export const RECENT_ACTIVITY_SYNCED = '${today}';`,
);
const start = withSyncedDate.indexOf('export const RECENT_ACTIVITY: ActivityItem[] = [');
const end = withSyncedDate.indexOf('];', start);
if (start < 0 || end < 0) throw new Error('RECENT_ACTIVITY block not found');

const block = 'export const RECENT_ACTIVITY: ActivityItem[] = [\n' + lines + '\n' + '];';
const next = withSyncedDate.slice(0, start) + block + withSyncedDate.slice(end + 2);

if (next === source) {
  console.log(`RECENT_ACTIVITY already up to date (${rows.length} commits).`);
} else {
  writeFileSync(file, next);
  console.log(`RECENT_ACTIVITY updated: ${rows.length} commits, newest ${rows[0]?.at ?? '-'}.`);
}
