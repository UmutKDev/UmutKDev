#!/usr/bin/env node
// Rewrites the "releases" block of README.md with the latest version of each
// project. GitHub releases are read through the REST API (GITHUB_TOKEN is used
// when present), Python packages through the PyPI JSON API.
//
// If a source fails, its previous line is kept, so a flaky API never wipes the
// block. A project without any release yet is simply left out.
//
// Usage: node scripts/update-readme.mjs   (no dependencies, Node 18+)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCES = [
  { name: 'Lanes', type: 'github', repo: 'UmutKDev/Lanes' },
  { name: 'Slipstream', type: 'github', repo: 'UmutKDev/Slipstream' },
  { name: 'myanimelist-mcp', type: 'pypi', pkg: 'myanimelist-mcp', repo: 'UmutKDev/myanimelist-mcp' },
  { name: 'enabiz-mcp', type: 'pypi', pkg: 'enabiz-mcp', repo: 'UmutKDev/enabiz-mcp' },
];

const START = '<!-- releases:start -->';
const END = '<!-- releases:end -->';
const readmePath = join(dirname(fileURLToPath(import.meta.url)), '..', 'README.md');

class NoRelease extends Error {}

async function getJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: { 'user-agent': 'profile-readme-updater', accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 404) throw new NoRelease(`404 ${url}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

async function fromGitHub({ repo }) {
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const rel = await getJson(`https://api.github.com/repos/${repo}/releases/latest`, headers);
  return { version: rel.tag_name, date: rel.published_at, url: rel.html_url, via: 'github' };
}

async function fromPyPI({ pkg }) {
  const data = await getJson(`https://pypi.org/pypi/${pkg}/json`);
  const version = data.info.version;
  // `urls` lists the files of info.version. (`releases` is a deprecated key.)
  const date = (data.urls ?? []).map((f) => f.upload_time_iso_8601).sort()[0];
  // A plain Error, not NoRelease: an unexpected response keeps the previous line.
  if (!date) throw new Error(`no files listed for ${pkg} ${version}`);
  return { version, date, url: `https://pypi.org/project/${pkg}/${version}/`, via: 'pypi' };
}

const tag = (v) => (/^v/i.test(v) ? v : `v${v}`);

function render(source, rel) {
  const day = rel.date.slice(0, 10);
  return (
    `<samp>${day}</samp> &nbsp; ` +
    `**[${source.name}](https://github.com/${source.repo})** &nbsp; ` +
    `[\`${tag(rel.version)}\`](${rel.url}) <sub>${rel.via}</sub>` +
    // The key goes at the end: a line that starts with "<!--" would be parsed
    // as a raw HTML block, and its markdown would not render.
    `<!-- r:${source.name} -->`
  );
}

function previousLines(block) {
  const lines = new Map();
  for (const line of block.split('\n')) {
    const m = line.match(/<!-- r:([^ ]+) -->/);
    if (m) lines.set(m[1], line.replace(/<br>\s*$/, ''));
  }
  return lines;
}

const readme = readFileSync(readmePath, 'utf8');
const startAt = readme.indexOf(START);
const endAt = readme.indexOf(END);
if (startAt === -1 || endAt === -1 || endAt < startAt) {
  console.error('README.md has no releases block markers.');
  process.exit(1);
}
const oldBlock = readme.slice(startAt + START.length, endAt);
const previous = previousLines(oldBlock);

const entries = [];
for (const [order, source] of SOURCES.entries()) {
  try {
    const rel = await (source.type === 'github' ? fromGitHub(source) : fromPyPI(source));
    entries.push({ date: rel.date.slice(0, 10), order, line: render(source, rel) });
    console.log(`ok    ${source.name} ${rel.version} (${rel.date.slice(0, 10)})`);
  } catch (err) {
    if (err instanceof NoRelease) {
      console.log(`none  ${source.name}: no published release`);
      continue;
    }
    const kept = previous.get(source.name);
    console.warn(`warn  ${source.name}: ${err.message}${kept ? ' (keeping previous line)' : ''}`);
    if (kept) entries.push({ date: kept.match(/<samp>([\d-]+)<\/samp>/)?.[1] ?? '', order, line: kept });
  }
}

if (entries.length === 0) {
  console.log('Nothing to write; leaving the block untouched.');
  process.exit(0);
}

// Day precision for every entry (a kept line only knows its day), then the
// fixed SOURCES order, so the block only changes when a release changes.
entries.sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);
const block = `\n${entries.map((e) => e.line).join('<br>\n')}\n`;
if (block === oldBlock) {
  console.log('Releases block is already up to date.');
} else {
  writeFileSync(readmePath, readme.slice(0, startAt + START.length) + block + readme.slice(endAt));
  console.log('Releases block updated.');
}
