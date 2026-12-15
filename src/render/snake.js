import { period } from '../calendar.js';
import { DEFAULT_SNAKE, resolvePreset, sanitizeHead, sprite } from './sprites.js';
import { escapeXml, fmt, snakePalette, svgDoc, textWidth, theme } from './theme.js';

const CELL = 11;
const GAP = 3;
const PITCH = CELL + GAP;
const LENGTH = 5; // snake segments
const BASE_STEP_S = 0.1; // seconds per cell
const MIN_LOOP_S = 8; // sparse grids shouldn't flash by
const MAX_LOOP_S = 30; // dense grids shouldn't drag on
const PAUSE_S = 1.5; // offscreen rest before the next loop
const FADE = 0.11; // opacity lost per trailing segment

const dist = (a, b) => Math.abs(a.week - b.week) + Math.abs(a.weekday - b.weekday);

/** One-cell steps from `from` to `to`: horizontal first, then vertical. Excludes `from`. */
export function walk(from, to) {
  const steps = [];
  let { week, weekday } = from;
  while (week !== to.week) {
    week += Math.sign(to.week - week);
    steps.push({ week, weekday });
  }
  while (weekday !== to.weekday) {
    weekday += Math.sign(to.weekday - weekday);
    steps.push({ week, weekday });
  }
  return steps;
}

/**
 * Greedy nearest-target route, like Platane/snk on a profile: enter from the
 * top-left, always head for the closest uneaten square (ties: leftmost, then
 * topmost), leave through the nearer side. Every step moves exactly one cell,
 * so a step index is also a time slot.
 * `visibleCols` is how many columns the canvas shows (wider than the grid when a
 * narrow grid's headline needs the room), so the snake leaves the picture.
 * Returns { points, eatenAt: Map<cell, stepIndex> }.
 */
export function planRoute(grid, { visibleCols = grid.weeks.length } = {}) {
  const cols = grid.weeks.length;
  const offRight = Math.max(cols, visibleCols) + LENGTH + 1;
  const targets = grid.cells.filter((c) => c.count > 0);
  const start = { week: -2, weekday: 0 };
  const points = [start];
  const eatenAt = new Map();
  let head = start;

  if (targets.length === 0) {
    // nothing to eat: cross the middle row once
    points.push(...walk(head, { week: -2, weekday: 3 }), ...walk({ week: -2, weekday: 3 }, { week: offRight, weekday: 3 }));
    return { points, eatenAt };
  }

  const left = new Set(targets);
  while (left.size > 0) {
    let best = null;
    for (const c of left) {
      const d = dist(head, c);
      if (!best || d < best.d || (d === best.d && (c.week < best.c.week || (c.week === best.c.week && c.weekday < best.c.weekday)))) best = { c, d };
    }
    points.push(...walk(head, best.c));
    eatenAt.set(best.c, points.length - 1);
    left.delete(best.c);
    head = best.c;
  }

  const exit = head.week < cols / 2 ? { week: -LENGTH - 2, weekday: head.weekday } : { week: offRight, weekday: head.weekday };
  points.push(...walk(head, exit));
  return { points, eatenAt };
}

/** Seconds per step, so the moving part of the loop lands inside [MIN, MAX]. */
export function stepSeconds(moves) {
  const s = moves * BASE_STEP_S;
  if (s < MIN_LOOP_S) return MIN_LOOP_S / moves;
  if (s > MAX_LOOP_S) return MAX_LOOP_S / moves;
  return BASE_STEP_S;
}

// ---- head turning ----------------------------------------------------------
// State is (θ, sy): transform = rotate(θ) · scale(1, sy). Moving left is a
// mirror, never a 180° spin, so the belly stays down. Vertical moves inherit sy,
// which is why a mirror can only happen while the head points straight up or
// down. Each turn starts on the step that reaches the corner, not before.
const BASE = { '1,0': 0, '0,1': 90, '-1,0': 180, '0,-1': -90 };
const turnWindow = (deg) => 0.25 + (0.4 * Math.abs(deg)) / 180; // 90° → 0.45 step, 180° → 0.65 step
const bellyDown = (deg, sy) => Math.abs(Math.cos((deg * Math.PI) / 180) - sy) < 1e-9;

/** Where in a turn from `a` to `b` the head first points straight up or down (0..1). */
function verticalCross(a, b) {
  let best = null;
  for (const v of [90, -90]) {
    for (let k = -3; k <= 3; k++) {
      const f = (v + 360 * k - a) / (b - a);
      if (f >= -1e-9 && f <= 1 + 1e-9) {
        const c = Math.min(1, Math.max(0, f));
        if (best === null || c < best) best = c;
      }
    }
  }
  return best ?? 0;
}

/**
 * Keyframes for the head's rotate (linear) and mirror (discrete) animations.
 * `dirs` is one { week, weekday } step per time slot, zero steps while the snake
 * rests offscreen; `steps` is the loop length in slots. Times come back in steps.
 */
export function turnTimeline(dirs, steps) {
  let th = 0;
  let sy = 1;
  const rotT = [0];
  const rotV = [0];
  const flipT = [0];
  const flipV = [1];
  for (let j = 0; j < dirs.length; j++) {
    const d = dirs[j];
    const key = `${d.week},${d.weekday}`;
    if (key === '0,0') continue; // resting offscreen: keep the last heading
    const want = BASE[key];
    let diff = ((((want - th) % 360) + 540) % 360) - 180; // shortest way round
    if (Math.abs(Math.abs(diff) - 180) < 1e-9) {
      // 180°: prefer the side that keeps the belly down mid-turn; a level
      // U-turn is vertical on both sides, so go clockwise (through down)
      diff = bellyDown(th + 90, sy) ? 180 : bellyDown(th - 90, sy) ? -180 : 180;
    }
    const nsy = d.week < 0 ? -1 : d.week > 0 ? 1 : sy; // vertical moves keep sy
    if (diff === 0 && nsy === sy) continue;
    const W = diff !== 0 ? turnWindow(diff) : 0;
    const flipAt = nsy !== sy ? (diff !== 0 ? verticalCross(th, th + diff) : 0) : null;
    if (diff !== 0) {
      rotT.push(j, j + W);
      rotV.push(th, th + diff);
    }
    if (flipAt !== null) {
      flipT.push(j + flipAt * W);
      flipV.push(nsy);
    }
    th += diff;
    sy = nsy;
  }
  rotT.push(steps);
  rotV.push(th);
  flipT.push(steps);
  flipV.push(sy);
  return { rotT, rotV, flipT, flipV };
}

export function renderSnake(grid, {
  theme: themeName = 'light',
  label = 'contributions',
  snake = DEFAULT_SNAKE,
  snakeColor = '',
  snakeColorDark = '',
  snakeHead = '',
} = {}) {
  const t = theme(themeName);
  const palette = snakePalette(themeName, themeName === 'dark' ? snakeColorDark : snakeColor);
  const look = sprite(resolvePreset(snake, grid.end), palette);
  const headShape = snakeHead ? sanitizeHead(snakeHead) : look.head;
  const left = 6;
  const top = 34;
  const cols = grid.weeks.length;
  const headline = grid.cropped ? `${fmt(grid.total)} ${label} ${period(grid)}` : `${fmt(grid.total)} ${label}, eaten one square at a time`;
  const width = Math.max(left + cols * PITCH + 6, left + textWidth(headline, 13) + 6);
  const height = top + 7 * PITCH + 8;

  const route = planRoute(grid, { visibleCols: Math.ceil((width - left) / PITCH) });
  const moves = route.points.length - 1;
  const stepS = stepSeconds(moves);
  // rest offscreen: repeat the exit point so the tail follows the head out
  const pause = Math.max(LENGTH + 1, Math.ceil(PAUSE_S / stepS));
  const points = [...route.points, ...Array(pause).fill(route.points.at(-1))];
  const steps = points.length - 1;
  const dur = +(steps * stepS).toFixed(3);
  const xy = (p) => [left + p.week * PITCH, top + p.weekday * PITCH];
  const values = points.map((p) => xy(p).join(',')).join(';');
  const kt = (time) => (time / steps).toFixed(5);
  const motion = (k) => `<animateMotion values="${values}" dur="${dur}s" begin="${k === 0 ? '0s' : `-${(dur - k * stepS).toFixed(3)}s`}" repeatCount="indefinite" calcMode="linear"/>`;

  const cells = grid.cells.map((c) => {
    const [x, y] = xy(c);
    const base = `x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2"`;
    const at = route.eatenAt.get(c);
    if (at === undefined) return `<rect ${base} fill="${t.levels[c.level]}"/>`;
    return `<rect ${base} fill="${t.levels[c.level]}"><animate attributeName="fill" calcMode="discrete" values="${t.levels[c.level]};${t.levels[0]}" keyTimes="0;${kt(at)}" dur="${dur}s" repeatCount="indefinite"/></rect>`;
  });

  // segments never turn: legs, wheels and windows stay upright
  const segments = [];
  for (let k = LENGTH - 1; k >= 1; k--) {
    const size = look.taper ? CELL - k * 1.2 : 10;
    segments.push(`<g opacity="${(1 - k * FADE).toFixed(2)}">${look.seg(size, k === LENGTH - 1, k)}${motion(k)}</g>`);
  }

  let head = `<g>${motion(0)}${headShape}</g>`;
  if (look.spin !== false) {
    const dirs = points.slice(1).map((p, i) => ({ week: p.week - points[i].week, weekday: p.weekday - points[i].weekday }));
    const turns = turnTimeline(dirs, steps);
    head = `<g>${motion(0)}<g>` +
      `<animateTransform attributeName="transform" type="rotate" calcMode="linear" values="${turns.rotV.join(';')}" keyTimes="${turns.rotT.map(kt).join(';')}" dur="${dur}s" repeatCount="indefinite"/>` +
      `<g><animateTransform attributeName="transform" type="scale" calcMode="discrete" values="${turns.flipV.map((v) => `1 ${v}`).join(';')}" keyTimes="${turns.flipT.map(kt).join(';')}" dur="${dur}s" repeatCount="indefinite"/>` +
      `${headShape}</g></g></g>`;
  }

  return svgDoc({
    width,
    height,
    title: headline,
    desc: `Animated snake heading for the nearest active day on the ${label} grid from ${grid.start} to ${grid.end}.`,
    body: [`<text x="${left}" y="20" font-size="13" font-weight="600" fill="${t.text}">${escapeXml(headline)}</text>`, ...cells, ...segments, head].join('\n'),
  });
}
