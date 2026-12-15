import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadCounts } from '../bin/showcase.mjs';

const BIN = fileURLToPath(new URL('../bin/showcase.mjs', import.meta.url));

function gitRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'repo-'));
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
  git('init', '-q');
  const today = new Date().toISOString().slice(0, 10);
  for (const date of [today, today, '2001-01-01']) git('commit', '-q', '--allow-empty', '-m', 'x', `--date=${date}T12:00:00Z`);
  return { dir, today };
}

test('loadCounts reads local git history inside the window', async () => {
  const { dir, today } = gitRepo();
  const counts = await loadCounts({ source: 'repo', target: 'x', git: dir });
  assert.equal(counts.get(today), 2); // --since filters by committer date; buildGrid drops the rest
});

test('loadCounts routes repo / org / user to the right API', async () => {
  const calls = [];
  const client = {
    commitActivity: async (r) => (calls.push(r), [{ week: 0, days: [1, 0, 0, 0, 0, 0, 0] }]),
    ownerRepos: async () => [{ full_name: 'o/a' }, { full_name: 'o/b' }],
    contributionCalendar: async () => ({ weeks: [{ contributionDays: [{ date: '2026-01-01', contributionCount: 2 }] }] }),
  };
  assert.deepEqual([...(await loadCounts({ source: 'repo', target: 'o/r', client }))], [['1970-01-01', 1]]);
  assert.deepEqual([...(await loadCounts({ source: 'org', target: 'o', client }))], [['1970-01-01', 2]]);
  assert.deepEqual(calls, ['o/r', 'o/a', 'o/b']);
  assert.deepEqual([...(await loadCounts({ source: 'user', target: 'u', client }))], [['2026-01-01', 2]]);
  await assert.rejects(loadCounts({ source: 'team', client }), /--source must be/);
});

test('org mode skips .github, survives one cold repo, fails only when all do', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const seen = [];
  const client = {
    ownerRepos: async () => [{ name: '.github', full_name: 'o/.github' }, { name: 'a', full_name: 'o/a' }, { name: 'b', full_name: 'o/b' }],
    commitActivity: async (r) => {
      seen.push(r);
      if (r === 'o/b') throw new Error('still computing');
      return [{ week: 0, days: [3, 0, 0, 0, 0, 0, 0] }];
    },
  };
  assert.deepEqual([...(await loadCounts({ source: 'org', target: 'o', client }))], [['1970-01-01', 3]]);
  assert.deepEqual(seen, ['o/a', 'o/b']);
  assert.equal(console.warn.mock.callCount(), 1);
  const cold = { ...client, commitActivity: async () => { throw new Error('still computing'); } };
  await assert.rejects(loadCounts({ source: 'org', target: 'o', client: cold }), /no commit stats for any repo in o/);
});

test('CLI art end to end on a local repo', () => {
  const { dir } = gitRepo();
  const out = join(dir, 'dist');
  const log = execFileSync('node', [BIN, 'art', '--source', 'repo', '--target', 'o/r', '--git', dir, '--out', out], { encoding: 'utf8' });
  assert.match(log, /repo o\/r: 2 commits, 1 active days, 53 weeks from \d{4}-\d{2}-\d{2}, activity=card -> 9 files/);
  assert.equal(readdirSync(out).length, 9);
  const auto = execFileSync('node', [BIN, 'art', '--source', 'repo', '--target', 'o/r', '--git', dir, '--out', out, '--window', 'auto', '--min-weeks', '6', '--min-days', '1'], { encoding: 'utf8' });
  assert.match(auto, /6 weeks from .* activity=snake/);
});

test('CLI passes the snake look, colours and custom head through to the SVGs', () => {
  const { dir } = gitRepo();
  const out = join(dir, 'snake-dist');
  const art = (...a) => execFileSync('node', [BIN, 'art', '--source', 'repo', '--target', 'o/r', '--git', dir, '--out', out, ...a], { encoding: 'utf8' });
  art('--snake', 'ghost', '--snake-color', '#ff0000', '--snake-color-dark', '#0000ff', '--snake-head', '<circle r="4"/>');
  const light = readFileSync(join(out, 'snake.svg'), 'utf8');
  const dark = readFileSync(join(out, 'snake-dark.svg'), 'utf8');
  assert.ok(light.includes('#ff0000') && !light.includes('#0000ff'));
  assert.ok(dark.includes('#0000ff') && !dark.includes('#ff0000'));
  assert.ok(light.includes('<circle r="4"/>'));
  assert.throws(() => art('--snake', 'nope'), (err) => String(err.stderr).includes('unknown snake "nope"'));
  assert.throws(() => art('--snake-color', 'red'), (err) => String(err.stderr).includes('snake colour must be #rrggbb'));
  assert.throws(() => art('--snake-head', '<script>x</script>'), (err) => String(err.stderr).includes('snake-head contains a forbidden construct'));
});

test('CLI fails loudly with a GitHub Actions error annotation', () => {
  assert.throws(() => execFileSync('node', [BIN, 'dance'], { stdio: 'pipe' }), (err) => String(err.stderr).includes('::error::first argument must be'));
  assert.throws(() => execFileSync('node', [BIN, 'art'], { stdio: 'pipe' }), (err) => String(err.stderr).includes('--target is required'));
  const { dir } = gitRepo();
  const art = (...a) => execFileSync('node', [BIN, 'art', '--source', 'repo', '--target', 'o/r', '--git', dir, '--out', join(dir, 'd'), ...a], { stdio: 'pipe' });
  assert.throws(() => art('--min-days', 'ten'), (err) => String(err.stderr).includes('--min-days must be a whole number'));
  assert.throws(() => art('--window', 'month'), (err) => String(err.stderr).includes('window must be year or auto'));
  assert.throws(() => art('--timezone', 'Mars/Olympus'), (err) => String(err.stderr).includes('--timezone must be an IANA time zone'));
  assert.throws(() => art('--timezone', '+08:00'), (err) => String(err.stderr).includes('--timezone must be an IANA time zone'));
});

test('CLI --timezone picks which day counts as today and records it in stats.json', () => {
  const { dir } = gitRepo();
  const out = join(dir, 'tz-dist');
  const dayIn = (tz) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const p = (type) => parts.find((x) => x.type === type).value;
    return `${p('year')}-${p('month')}-${p('day')}`;
  };
  const art = (...a) => execFileSync('node', [BIN, 'art', '--source', 'repo', '--target', 'o/r', '--git', dir, '--out', out, ...a], { encoding: 'utf8' });
  art('--timezone', 'Asia/Tokyo');
  const tokyo = JSON.parse(readFileSync(join(out, 'stats.json'), 'utf8'));
  assert.equal(tokyo.timezone, 'Asia/Tokyo');
  assert.equal(tokyo.end, dayIn('Asia/Tokyo'));
  art();
  const utc = JSON.parse(readFileSync(join(out, 'stats.json'), 'utf8'));
  assert.equal(utc.timezone, 'UTC');
  assert.equal(utc.end, new Date().toISOString().slice(0, 10));
});

test('CLI readme leaves files without markers untouched', () => {
  const dir = mkdtempSync(join(tmpdir(), 'md-'));
  const file = join(dir, 'README.md');
  writeFileSync(file, '# hi\n');
  execFileSync('node', [BIN, 'readme', '--file', file], { encoding: 'utf8' });
  assert.equal(readFileSync(file, 'utf8'), '# hi\n');
  writeFileSync(file, '<!-- SHOWCASE:ACTIVITY:START -->\n<!-- SHOWCASE:ACTIVITY:END -->\n');
  assert.throws(() => execFileSync('node', [BIN, 'readme', '--file', file], { stdio: 'pipe' }), (err) => String(err.stderr).includes('--activity must look like'));
});
