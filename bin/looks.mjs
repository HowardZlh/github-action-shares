#!/usr/bin/env node
// Renders the twelve snake looks into one gallery SVG per theme, for the README.
// Usage: node bin/looks.mjs [--out docs/images]
// Each tile is the real renderer output (src/render/sprites.js + snake.js's
// turnTimeline) on a 7x3 grid, drawn at 2x. The path walks right, makes a 180°
// U-turn back over its own body, then turns down and up, so the turning shows.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { turnTimeline } from '../src/render/snake.js';
import { DAILY, sprite } from '../src/render/sprites.js';
import { escapeXml, snakePalette, svgDoc, theme } from '../src/render/theme.js';

const CELL = 11;
const PITCH = 14;
const LEN = 5;
const FADE = 0.11;
const COLS = 7;
const ROWS = 3;
const LEFT = 8;
const TOP = 8;
const PAUSE = 6; // offscreen rest, in steps
const STEP_S = 0.42;
const SCALE = 2;
// Start the loop 12 steps in, where the head has just come down and turned right
// with its body still bent round the corner: a static rasteriser (or a paused
// viewer) then shows the turning, not twelve empty grids.
const OFFSET_STEPS = 12;
const OFFSET_S = OFFSET_STEPS * STEP_S;

const GRID_W = LEFT + COLS * PITCH + 6;
const GRID_H = TOP + ROWS * PITCH + 8;
const TILE_W = GRID_W * SCALE;
const TILE_H = GRID_H * SCALE;
const LABEL_H = 20;
const GAP_X = 16;
const GAP_Y = 16;
const PAD = 12;
const PER_ROW = 3;

// right → 180° U-turn over its own body → down → right → up → out to the right
const POINTS = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [2, 0], [1, 0], [1, 1], [1, 2],
  [2, 2], [3, 2], [4, 2], [4, 1], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0]];
const points = [...POINTS, ...Array(PAUSE).fill(POINTS.at(-1))];
const steps = points.length - 1;
const dur = +(steps * STEP_S).toFixed(3);
const dirs = points.slice(1).map((p, i) => ({ week: p[0] - points[i][0], weekday: p[1] - points[i][1] }));
const turns = turnTimeline(dirs, steps);
const X = (w) => LEFT + w * PITCH;
const Y = (d) => TOP + d * PITCH;
const kt = (time) => (time / steps).toFixed(5);
const values = points.map(([w, d]) => `${X(w)},${Y(d)}`).join(';');

const firstVisit = new Map();
POINTS.slice(1).forEach(([w, d], i) => {
  const key = `${w},${d}`;
  if (!firstVisit.has(key)) firstVisit.set(key, i + 1);
});
const level = (w, d) => (w * 3 + d * 5 + ((w * d) % 3)) % 5;

/** One look on its own grid, in grid coordinates. */
function tile(name, themeName) {
  const t = theme(themeName);
  const look = sprite(name, snakePalette(themeName));
  // segment k trails the head by k steps, and the whole loop starts OFFSET_S in
  const motion = (k) => `<animateMotion values="${values}" dur="${dur}s" begin="-${(OFFSET_S - k * STEP_S).toFixed(3)}s" repeatCount="indefinite" calcMode="linear"/>`;
  const phase = `begin="-${OFFSET_S.toFixed(3)}s"`;

  const cells = [];
  for (let w = 0; w < COLS; w++) {
    for (let d = 0; d < ROWS; d++) {
      const at = firstVisit.get(`${w},${d}`);
      const fill = t.levels[level(w, d)];
      const base = `x="${X(w)}" y="${Y(d)}" width="${CELL}" height="${CELL}" rx="2"`;
      cells.push(at === undefined
        ? `<rect ${base} fill="${fill}"/>`
        : `<rect ${base} fill="${fill}"><animate attributeName="fill" calcMode="discrete" values="${fill};${t.levels[0]}" keyTimes="0;${kt(at)}" dur="${dur}s" ${phase} repeatCount="indefinite"/></rect>`);
    }
  }

  const segments = [];
  for (let k = LEN - 1; k >= 1; k--) {
    const size = look.taper ? CELL - k * 1.2 : 10;
    segments.push(`<g opacity="${(1 - k * FADE).toFixed(2)}">${look.seg(size, k === LEN - 1, k)}${motion(k)}</g>`);
  }

  const head = `<g>${motion(0)}` +
    `<g><animateTransform attributeName="transform" type="rotate" calcMode="linear" values="${turns.rotV.join(';')}" keyTimes="${turns.rotT.map(kt).join(';')}" dur="${dur}s" ${phase} repeatCount="indefinite"/>` +
    `<g><animateTransform attributeName="transform" type="scale" calcMode="discrete" values="${turns.flipV.map((v) => `1 ${v}`).join(';')}" keyTimes="${turns.flipT.map(kt).join(';')}" dur="${dur}s" ${phase} repeatCount="indefinite"/>` +
    `${look.head}</g></g></g>`;

  return [...cells, ...segments, head].join('');
}

export function renderLooks(themeName) {
  const t = theme(themeName);
  const rows = Math.ceil(DAILY.length / PER_ROW);
  const width = PAD * 2 + PER_ROW * TILE_W + (PER_ROW - 1) * GAP_X;
  const height = PAD * 2 + rows * (LABEL_H + TILE_H) + (rows - 1) * GAP_Y + 18;

  const body = [`<defs><clipPath id="tile"><rect width="${TILE_W}" height="${TILE_H}"/></clipPath></defs>`];
  DAILY.forEach((name, i) => {
    const x = PAD + (i % PER_ROW) * (TILE_W + GAP_X);
    const y = PAD + Math.floor(i / PER_ROW) * (LABEL_H + TILE_H + GAP_Y);
    const tag = name === 'ghost' ? ' · default' : '';
    body.push(
      `<text x="${x}" y="${y + 13}" font-size="13" font-weight="600" fill="${t.text}">${escapeXml(name)}<tspan font-weight="400" fill="${t.muted}">${tag}</tspan></text>`,
      `<g transform="translate(${x},${y + LABEL_H})" clip-path="url(#tile)"><g transform="scale(${SCALE})">${tile(name, themeName)}</g></g>`,
    );
  });
  body.push(`<text x="${PAD}" y="${height - PAD + 2}" font-size="11" fill="${t.muted}">Drawn at 2×. Each one walks right, makes a 180° U-turn over its own body, then turns down and up.</text>`);

  return svgDoc({
    width,
    height,
    title: 'The twelve snake looks',
    desc: 'Twelve side-view snake looks crawling over a small contribution grid: dragon, caterpillar, robot, dino, ghost, centipede, shrimp, locomotive, rocket, beetle, tank and snail.',
    body: body.join('\n'),
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values: opts } = parseArgs({ options: { out: { type: 'string', default: 'docs/images' } } });
  mkdirSync(opts.out, { recursive: true });
  for (const [name, file] of [['light', 'snake-looks.svg'], ['dark', 'snake-looks-dark.svg']]) {
    const path = join(opts.out, file);
    writeFileSync(path, renderLooks(name));
    console.log(`${path}: ${DAILY.length} looks`);
  }
}
