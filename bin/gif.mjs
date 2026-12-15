#!/usr/bin/env node
// Rasterises an animated SVG to a looping GIF with headless Chrome + ffmpeg.
// Usage: node bin/gif.mjs <in.svg> <out.gif> [--fps 8] [--frames 120] [--scale 1]
// Chrome comes from CHROME_PATH or a usual install path; ffmpeg must be on PATH.
// One Chrome launch renders every frame into a single sheet, so the cost is the
// sheet, not one browser start per frame.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

const CHROME_PATHS = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function chrome() {
  const found = CHROME_PATHS.find((p) => existsSync(p));
  if (!found) throw new Error('no Chrome found; set CHROME_PATH to a Chrome or Chromium binary');
  return found;
}

/** Fail with a readable message instead of a spawnSync ENOENT stack. */
function ffmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'pipe' });
  } catch {
    throw new Error('ffmpeg not found on PATH; install it (apt-get install -y ffmpeg, brew install ffmpeg)');
  }
  return 'ffmpeg';
}

/** N frames laid out in a grid, each paused at its own point in the loop. */
function sheet(svg, { frames, dur, scale, cols, cellW, cellH }) {
  const cells = [];
  for (let i = 0; i < frames; i++) {
    const t = ((i * dur) / frames).toFixed(4);
    cells.push(`<div class="c" data-t="${t}">${svg}</div>`);
  }
  return `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:${cols * cellW}px;display:grid;grid-template-columns:repeat(${cols},${cellW}px)}
.c{width:${cellW}px;height:${cellH}px;overflow:hidden}
.c svg{display:block;width:${cellW}px;height:${cellH}px}
</style>${cells.join('')}
<script>
for (const c of document.querySelectorAll('.c')) {
  const s = c.querySelector('svg');
  s.pauseAnimations();
  s.setCurrentTime(Number(c.dataset.t));
}
</script>`;
}

export function svgToGif(input, output, { fps = 8, frames = 120, scale = 1 } = {}) {
  const svg = readFileSync(input, 'utf8');
  const width = Number(svg.match(/<svg[^>]*\swidth="(\d+)"/)[1]);
  const height = Number(svg.match(/<svg[^>]*\sheight="(\d+)"/)[1]);
  const dur = Number(svg.match(/\sdur="([\d.]+)s"/)[1]);
  if (!Number.isFinite(dur) || dur <= 0) throw new Error(`${input} has no animation duration`);
  const cellW = Math.round(width * scale);
  const cellH = Math.round(height * scale);
  const cols = Math.max(1, Math.min(frames, Math.floor(4000 / cellW)));
  const rows = Math.ceil(frames / cols);

  const dir = mkdtempSync(join(tmpdir(), 'gif-'));
  const ff = ffmpeg();
  try {
    const page = join(dir, 'sheet.html');
    writeFileSync(page, sheet(svg, { frames, dur, scale, cols, cellW, cellH }));
    const png = join(dir, 'sheet.png');
    execFileSync(chrome(), [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      `--window-size=${cols * cellW},${rows * cellH}`, `--screenshot=${png}`, '--virtual-time-budget=3000',
      pathToFileURL(page).href,
    ], { stdio: 'pipe' });
    for (let i = 0; i < frames; i++) {
      const x = (i % cols) * cellW;
      const y = Math.floor(i / cols) * cellH;
      execFileSync(ff, ['-v', 'error', '-y', '-i', png, '-vf', `crop=${cellW}:${cellH}:${x}:${y}`, '-frames:v', '1',
        join(dir, `f${String(i).padStart(4, '0')}.png`)], { stdio: 'pipe' });
    }
    execFileSync(ff, ['-v', 'error', '-y', '-framerate', String(fps), '-i', join(dir, 'f%04d.png'),
      '-vf', 'split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5',
      '-loop', '0', output], { stdio: 'pipe' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return { frames, fps, width: cellW, height: cellH, dur };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      fps: { type: 'string', default: '8' },
      frames: { type: 'string', default: '120' },
      scale: { type: 'string', default: '1' },
    },
  });
  const [input, output] = positionals;
  if (!input || !output) throw new Error('usage: gif.mjs <in.svg> <out.gif> [--fps 8] [--frames 120] [--scale 1]');
  try {
    const info = svgToGif(input, output, { fps: Number(values.fps), frames: Number(values.frames), scale: Number(values.scale) });
    console.log(`${input} -> ${output}: ${info.frames} frames at ${info.fps} fps, ${info.width}x${info.height}, ${info.dur}s loop`);
  } catch (err) {
    console.error(`gif.mjs: ${err.message}`);
    process.exit(1);
  }
}
