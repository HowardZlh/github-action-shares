// Snake looks: a head fragment plus one fragment per trailing segment.
// Every fragment is drawn in a local box centred on (0,0): the head faces +x with
// its belly down, a segment is drawn square. Colours come from a palette so a
// theme or a `snake-color` override recolours the whole look.

/** Every built-in look. `classic` is the original top-down block, kept for old configs. */
export const PRESETS = [
  'classic',
  'dragon',
  'caterpillar',
  'robot',
  'dino',
  'ghost',
  'centipede',
  'shrimp',
  'locomotive',
  'rocket',
  'beetle',
  'tank',
  'snail',
];

/** The twelve side-view looks `snake: daily` rotates through, one per day. */
export const DAILY = PRESETS.filter((n) => n !== 'classic');

export const DEFAULT_SNAKE = 'ghost';

/** Whole days since the epoch for an ISO date; `daily` uses it to pick a look. */
export function dayNumber(isoDate) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.floor(ms / 86_400_000) : 0;
}

/** `daily` -> today's look (by the grid's end date), anything else -> itself. */
export function resolvePreset(name, endDate) {
  if (name === 'daily') return DAILY[((dayNumber(endDate) % DAILY.length) + DAILY.length) % DAILY.length];
  if (!PRESETS.includes(name)) {
    throw new Error(`unknown snake "${name}", expected daily or one of ${PRESETS.join(', ')}`);
  }
  return name;
}

function build(c) {
  const { snake: S, ink: INK, belly: BELLY, eye: EYE, pupil: PUPIL, amber: AMBER, teal: TEAL } = c;
  const body = (s, rx) =>
    `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${rx}" fill="${S}" stroke="${INK}" stroke-width="0.5"/>`;
  const belly = (s) =>
    `<rect x="${-s / 2 + 0.9}" y="${s / 2 - 2.7}" width="${s - 1.8}" height="2" rx="1" fill="${BELLY}"/>`;
  const legs = (s, len = 3, dx = 1.4) =>
    `<path d="M${-s / 4} ${s / 2 - 0.4}L${-s / 4 - dx} ${s / 2 + len}M${s / 4} ${s / 2 - 0.4}L${s / 4 + dx} ${s / 2 + len}" stroke="${S}" stroke-width="1" stroke-linecap="round" fill="none"/>`;
  const wheels = (y, r, dx) =>
    `<circle cx="${-dx}" cy="${y}" r="${r}" fill="${PUPIL}"/><circle cx="${dx}" cy="${y}" r="${r}" fill="${PUPIL}"/>` +
    `<circle cx="${-dx}" cy="${y}" r="${r * 0.35}" fill="${S}"/><circle cx="${dx}" cy="${y}" r="${r * 0.35}" fill="${S}"/>`;
  const dome = (s, flat = 1) =>
    `<path d="M${-s / 2} ${s / 2 - flat}L${-s / 2} ${-s / 6}Q${-s / 2} ${-s / 2} 0 ${-s / 2}Q${s / 2} ${-s / 2} ${s / 2} ${-s / 6}L${s / 2} ${s / 2 - flat}Z" fill="${S}" stroke="${INK}" stroke-width="0.5"/>`;

  return {
    // The pre-sprite look: a plain rounded block. Never rotates, so it renders
    // exactly like it did before looks existed.
    classic: {
      spin: false,
      head: `<rect x="-5.5" y="-5.5" width="11" height="11" rx="4.2" fill="${S}"/>`,
      seg: (s) => `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s / 2.6}" fill="${S}"/>`,
      taper: true,
    },
    dragon: {
      head: `<path d="M-0.5 -5L-5.5 -8.5L-2 -4Z" fill="${S}" opacity=".55"/>
<path d="M-2 -4L-8 -8L-3.5 -2.5Z" fill="${S}" opacity=".8"/>
<path d="M-6 -3Q-6 -5.5 -3 -5.5L2 -5.5Q5 -5.5 6 -3L8.5 -1.2Q9.5 0 8.5 1.2L6 3Q5 5 2 5L-3 5Q-6 5 -6 3Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M-5 2.4Q1 4.6 6 2.6Q5 5 2 5Q-3.5 5 -5 2.4Z" fill="${BELLY}"/>
<path d="M1 1.4L8.6 0.6" stroke="${PUPIL}" stroke-width=".8" opacity=".5" fill="none" stroke-linecap="round"/>
<circle cx="2.2" cy="-2.2" r="1.7" fill="${AMBER}"/><circle cx="2.8" cy="-2.2" r=".8" fill="${PUPIL}"/>
<circle cx="7.5" cy="-.6" r=".5" fill="${PUPIL}"/>`,
      seg: (s) => body(s, s / 3.2) + belly(s),
      taper: true,
    },
    caterpillar: {
      head: `<path d="M2 -4.5Q3 -8 5.5 -8.5M0 -5Q0 -8.5 -2 -9" stroke="${S}" stroke-width="1" stroke-linecap="round" fill="none"/>
<circle cx="5.5" cy="-8.5" r="1" fill="${S}"/><circle cx="-2" cy="-9" r="1" fill="${S}"/>
<circle cx="1" cy="0" r="5.6" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M-3.5 2.5Q1 5.5 5.5 2.2Q4.5 5.6 1 5.6Q-2.8 5.6 -3.5 2.5Z" fill="${BELLY}"/>
<circle cx="3" cy="-1.5" r="2.4" fill="${EYE}"/><circle cx="3.8" cy="-1.5" r="1.1" fill="${PUPIL}"/>
<path d="M2.5 2.2Q4.5 3.2 6 1.6" stroke="${PUPIL}" stroke-width=".9" opacity=".6" fill="none" stroke-linecap="round"/>`,
      seg: (s) => `<circle r="${s / 2}" fill="${S}" stroke="${INK}" stroke-width=".5"/>` + belly(s),
      taper: true,
    },
    robot: {
      head: `<path d="M-1 -5.5L-1 -8.5" stroke="${S}" stroke-width="1" stroke-linecap="round" fill="none"/>
<circle cx="-1" cy="-9" r="1.1" fill="${TEAL}"/>
<rect x="-6.5" y="-5.5" width="13" height="11" rx="2.5" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<rect x="-6.5" y="2.2" width="13" height="3.3" rx="1.5" fill="${BELLY}"/>
<rect x="0.5" y="-3.8" width="5.2" height="5" rx="1.2" fill="${PUPIL}"/>
<circle cx="3.2" cy="-1.3" r="1.6" fill="${TEAL}"/>
<circle cx="-3.5" cy="-2.5" r=".8" fill="${BELLY}"/>`,
      seg: (s) => body(s, s / 6) + `<rect x="${-s / 2 + 0.5}" y="${s / 2 - 2.6}" width="${s - 1}" height="2.1" rx=".8" fill="${BELLY}"/>`,
      taper: true,
    },
    dino: {
      head: `<path d="M-6 -3L-7.5 -7.5L-4 -4.5ZM-3 -4.6L-3.5 -8.8L-0.5 -5ZM0 -5L0.5 -8.2L2.5 -5Z" fill="${S}" opacity=".8"/>
<path d="M-7 -2Q-7 -5.5 -3.5 -5.5L2 -5.5Q6.5 -5 7.5 -1.5Q8 1.5 5.5 3.2L2 5Q-2 5.5 -5 5Q-7 4 -7 -2Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M-5.5 2.5Q0 4.8 5.8 2.2Q4.5 5 2 5Q-3 5.5 -5.5 2.5Z" fill="${BELLY}"/>
<path d="M3 1.6L7.4 0.8" stroke="${PUPIL}" stroke-width=".8" opacity=".45" fill="none" stroke-linecap="round"/>
<circle cx="2.6" cy="-2.2" r="1.9" fill="${EYE}"/><circle cx="3.3" cy="-2.2" r=".9" fill="${PUPIL}"/>
<circle cx="6.6" cy="-1" r=".5" fill="${PUPIL}"/>`,
      seg: (s) => `<path d="M-1.3 ${-s / 2 + 0.3}L0 ${-s / 2 - 2.3}L1.3 ${-s / 2 + 0.3}Z" fill="${S}" opacity=".8"/>` + body(s, s / 3.2) + belly(s),
      taper: true,
    },
    ghost: {
      head: `<path d="M-6.5 5.5L-6.5 -1Q-6.5 -6 0 -6Q6.5 -6 6.5 -1L6.5 5.5L4.2 3.8L2 5.5L0 3.8L-2.2 5.5L-4.4 3.8Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<ellipse cx="2" cy="-1.6" rx="1.6" ry="2.2" fill="${PUPIL}"/>
<ellipse cx="5.2" cy="-1.6" rx="1.2" ry="1.8" fill="${PUPIL}"/>
<ellipse cx="3.7" cy="2.4" rx="1.2" ry="1.4" fill="${PUPIL}" opacity=".8"/>`,
      seg: (s) => `<path d="M${-s / 2} ${s / 2}L${-s / 2} ${-s / 6}Q${-s / 2} ${-s / 2} 0 ${-s / 2}Q${s / 2} ${-s / 2} ${s / 2} ${-s / 6}L${s / 2} ${s / 2}L${s / 4} ${s / 2 - 1.7}L0 ${s / 2}L${-s / 4} ${s / 2 - 1.7}Z" fill="${S}" stroke="${INK}" stroke-width=".5"/>`,
      taper: true,
    },
    centipede: {
      head: `<path d="M4 -3Q8 -7.5 11.5 -6.5M4.5 -1.5Q9 -4 12 -2.5" stroke="${S}" stroke-width="1" stroke-linecap="round" fill="none"/>
<path d="M6 1.2Q9 2 8.6 4.8M6.2 0.2Q9.8 0.4 10.2 3" stroke="${PUPIL}" stroke-width="1.1" stroke-linecap="round" fill="none"/>
<path d="M-6 -3.5Q-6 -5.5 -3 -5.5L3 -5.5Q6.5 -5 7 -1Q7 3 4 4.5L-3 4.5Q-6 4.5 -6 2Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M-4.5 3Q0 4.6 5.5 2.8Q4.5 4.5 2 4.5L-3 4.5Q-4.5 4.4 -4.5 3Z" fill="${BELLY}"/>
<circle cx="2.8" cy="-1.8" r="1.7" fill="${EYE}"/><circle cx="3.4" cy="-1.8" r=".8" fill="${PUPIL}"/>`,
      seg: (s) => legs(s, 3, 1.5) + body(s, s / 3),
      taper: true,
    },
    shrimp: {
      head: `<path d="M6 -2Q10.5 -4.5 13 -2M6 -0.8Q10.5 -0.5 12.5 2.5" stroke="${S}" stroke-width=".9" stroke-linecap="round" fill="none"/>
<path d="M3.5 -4.8L10.5 -6.8L5.5 -2.6Z" fill="${S}"/>
<path d="M-6.5 -2Q-6.5 -5.2 -3 -5.2L2 -5.2Q6 -4.5 6.5 -1Q6.5 2.5 3.5 4.2L-3 4.8Q-6.5 4.8 -6.5 2Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M-5 2.6Q0 4.4 5.2 2.4Q4 4.2 2 4.3L-3 4.8Q-5 4.6 -5 2.6Z" fill="${BELLY}"/>
<path d="M-1 4.8L-1.5 7.2M2 4.6L2.6 7.2M4.5 4L5.6 6.6" stroke="${S}" stroke-width=".9" stroke-linecap="round" fill="none"/>
<circle cx="4.4" cy="-2.2" r="1.9" fill="${EYE}"/><circle cx="5.1" cy="-2.2" r=".9" fill="${PUPIL}"/>`,
      seg: (s) => `<path d="M${-s / 4} ${s / 2 - 1}L${-s / 4 - 1} ${s / 2 + 2.4}M${s / 4} ${s / 2 - 1}L${s / 4 + 1} ${s / 2 + 2.4}" stroke="${S}" stroke-width=".9" stroke-linecap="round" fill="none"/>` +
        `<path d="M${-s / 2} ${s / 2 - 2}Q${-s / 2} ${-s / 2} 0 ${-s / 2}Q${s / 2} ${-s / 2} ${s / 2} ${s / 2 - 2}Q${s / 2} ${s / 2 - 0.8} ${s / 2 - 2} ${s / 2 - 0.8}L${-s / 2 + 2} ${s / 2 - 0.8}Q${-s / 2} ${s / 2 - 0.8} ${-s / 2} ${s / 2 - 2}Z" fill="${S}" stroke="${INK}" stroke-width=".5"/>` +
        `<rect x="${-s / 2 + 1.2}" y="${s / 2 - 2.9}" width="${s - 2.4}" height="1.8" rx=".9" fill="${BELLY}"/>`,
      taper: true,
    },
    locomotive: {
      head: `<circle cx="4" cy="-10.5" r="1.3" fill="${BELLY}"/><circle cx="6.2" cy="-12" r=".9" fill="${BELLY}"/>
<path d="M2.5 -3.5L2 -8L5.5 -8L5 -3.5Z" fill="${S}"/>
<rect x="1.4" y="-9" width="4.7" height="1.4" rx=".5" fill="${S}"/>
<rect x="-6.5" y="-5.5" width="5.2" height="9.2" rx="1" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<rect x="-5.5" y="-4" width="3.2" height="2.8" rx=".5" fill="${EYE}"/>
<rect x="-3" y="-3.6" width="10" height="8" rx="3.6" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<circle cx="-0.5" cy="-3.8" r="1.4" fill="${S}"/>
<path d="M6.8 2.2L10.6 5.6L6.8 5.6Z" fill="${S}"/>
<rect x="-6.5" y="3" width="13.4" height="1.6" fill="${S}"/>
<circle cx="6.6" cy="-.6" r="1.6" fill="${AMBER}"/>
${wheels(5.2, 2, 2.5)}`,
      seg: (s) => `<rect x="${-s / 2}" y="${-s / 2 + 0.6}" width="${s}" height="${s - 2}" rx="1" fill="${S}" stroke="${INK}" stroke-width=".5"/>` +
        `<rect x="${-s / 2 + 1.6}" y="${-s / 2 + 2}" width="${s - 3.2}" height="2.6" rx=".5" fill="${EYE}"/>` +
        `<rect x="${-s / 2 + 0.5}" y="${s / 2 - 2.6}" width="${s - 1}" height="1.4" fill="${BELLY}"/>` + wheels(s / 2 + 0.4, 1.6, s / 4),
      taper: false,
    },
    rocket: {
      head: `<path d="M-6 -5L-6 5L2 5Q8 4.6 9.6 0Q8 -4.6 2 -5Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<rect x="-6" y="-5" width="2.2" height="10" fill="${BELLY}"/>
<circle cx="1" cy="0" r="2.3" fill="${EYE}"/><circle cx="1.6" cy="0" r="1.1" fill="${TEAL}"/>`,
      seg: (s, tail) => (tail
        ? `<path d="M${-s / 2} -2.4L${-s / 2 - 5.5} 0L${-s / 2} 2.4Z" fill="${AMBER}"/>
<path d="M${-s / 2} ${-s / 2}L${-s / 2 - 3.4} ${-s / 2 - 3.4}L${-s / 2 + 3.4} ${-s / 2}Z" fill="${S}" opacity=".8"/>
<path d="M${-s / 2} ${s / 2}L${-s / 2 - 3.4} ${s / 2 + 3.4}L${-s / 2 + 3.4} ${s / 2}Z" fill="${S}" opacity=".8"/>`
        : '') +
        `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="1.5" fill="${S}" stroke="${INK}" stroke-width=".5"/>` +
        `<rect x="${-s / 2}" y="${-s / 2}" width="2" height="${s}" fill="${BELLY}"/>`,
      taper: false,
    },
    beetle: {
      head: `<path d="M3 -4.5Q9 -9.2 12.2 -5.6Q9.6 -6.6 6.6 -3Z" fill="${S}"/>
<path d="M-2.5 -5L-0.5 -8.4L1.2 -5Z" fill="${S}" opacity=".72"/>
<path d="M-6.5 -1.5Q-6.5 -5 -3 -5L2 -5Q5.5 -4.5 6 -1Q6 2.5 3 4L-3 4.5Q-6.5 4.5 -6.5 2Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M-5 2.6Q0 4.4 5 2.6Q4 4 2.5 4L-3 4.5Q-5 4.4 -5 2.6Z" fill="${BELLY}"/>
<path d="M-2 4.5L-2.8 7.2M2 4.3L2.8 7.2" stroke="${S}" stroke-width="1" stroke-linecap="round" fill="none"/>
<circle cx="2.6" cy="-1.2" r="1.5" fill="${EYE}"/><circle cx="3.2" cy="-1.2" r=".7" fill="${PUPIL}"/>`,
      seg: (s) => legs(s, 3, 1.2) + dome(s) + `<rect x="${-s / 2 + 0.8}" y="${s / 2 - 3}" width="${s - 1.6}" height="1.6" rx=".6" fill="${BELLY}"/>`,
      taper: true,
    },
    tank: {
      head: `<path d="M-2 -5L-2.6 -8.2" stroke="${S}" stroke-width=".9" stroke-linecap="round" fill="none"/>
<circle cx="-2.6" cy="-8.6" r=".9" fill="${AMBER}"/>
<rect x="3" y="-2.2" width="7.6" height="2.2" rx="1" fill="${S}"/>
<rect x="9.8" y="-2.8" width="1.8" height="3.4" rx=".6" fill="${S}"/>
<path d="M-4.6 -1.4Q-4.6 -5 -1 -5L2 -5Q4.6 -5 4.6 -1.4Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<rect x="-6.5" y="-1.5" width="13.2" height="4.6" rx="1" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<rect x="-6.5" y="3" width="13.4" height="3.6" rx="1.8" fill="${PUPIL}"/>
<circle cx="-3.6" cy="4.8" r="1.1" fill="${S}"/><circle cx="0" cy="4.8" r="1.1" fill="${S}"/><circle cx="3.6" cy="4.8" r="1.1" fill="${S}"/>
<circle cx="6" cy=".6" r=".9" fill="${AMBER}"/>`,
      seg: (s) => `<rect x="${-s / 2}" y="${-s / 2 + 1.4}" width="${s}" height="${s - 3.4}" rx="1" fill="${S}" stroke="${INK}" stroke-width=".5"/>` +
        `<rect x="${-s / 2}" y="${s / 2 - 2.4}" width="${s}" height="3.2" rx="1.6" fill="${PUPIL}"/>` +
        `<circle cx="${-s / 4}" cy="${s / 2 - 0.8}" r="1" fill="${S}"/><circle cx="${s / 4}" cy="${s / 2 - 0.8}" r="1" fill="${S}"/>`,
      taper: false,
    },
    snail: {
      head: `<path d="M4 -3.5L7 -8M2.5 -4.5L4 -9" stroke="${S}" stroke-width="1" stroke-linecap="round" fill="none"/>
<circle cx="7" cy="-8.4" r="1.2" fill="${EYE}"/><circle cx="7.4" cy="-8.4" r=".55" fill="${PUPIL}"/>
<circle cx="4" cy="-9.4" r="1.2" fill="${EYE}"/><circle cx="4.4" cy="-9.4" r=".55" fill="${PUPIL}"/>
<path d="M-6 -2Q-6 -5 -3 -5L3 -5Q6.5 -4.5 7 -1Q7 2.5 4 4.2L-3 4.6Q-6 4.6 -6 2Z" fill="${S}" stroke="${INK}" stroke-width=".7"/>
<path d="M3.4 1.5Q5 2.7 6.4 1.4" stroke="${PUPIL}" stroke-width=".8" opacity=".6" fill="none" stroke-linecap="round"/>`,
      // every segment: a shell that shrinks towards the tail, cradled by a foot
      seg: (s, tail, k) => {
        const r = 5.2 - (k - 1) * 0.6; // 5.2 / 4.6 / 4.0 / 3.4
        const fw = s - (k - 1) * 0.8; // 10 / 9.2 / 8.4 / 7.6
        const shell = `<circle cy="-0.4" r="${r.toFixed(2)}" fill="${BELLY}" stroke="${INK}" stroke-width=".5"/>` +
          `<g transform="scale(${(r / 5.2).toFixed(3)})"><path d="M-2.6 0a2.6 2.6 0 1 1 5.2 0a2 2 0 1 1 -4 0" stroke="${PUPIL}" stroke-width=".8" opacity=".5" fill="none"/></g>`;
        const foot = `<path d="M${(-fw / 2).toFixed(2)} ${s / 2 - 0.6}Q${(-fw / 2).toFixed(2)} ${s / 2 - 3} ${(-fw / 2 + 2).toFixed(2)} ${s / 2 - 3}L${(fw / 2 - 2).toFixed(2)} ${s / 2 - 3}Q${(fw / 2).toFixed(2)} ${s / 2 - 3} ${(fw / 2).toFixed(2)} ${s / 2 - 0.6}Z" fill="${S}" stroke="${INK}" stroke-width=".5"/>`;
        return shell + foot;
      },
      taper: false,
    },
  };
}

/**
 * The look called `name`, drawn in `palette`:
 * { snake, ink, belly, eye, pupil, amber, teal }. `spin` is false for looks that
 * must not turn with the path.
 */
export function sprite(name, palette) {
  const all = build(palette);
  const p = all[name];
  if (!p) throw new Error(`unknown snake "${name}", expected daily or one of ${PRESETS.join(', ')}`);
  return p;
}

const ALLOWED_TAGS = new Set(['rect', 'circle', 'ellipse', 'path', 'polygon', 'g']);
const FORBIDDEN = /<\s*(script|foreignObject|iframe|style|image|use|a)\b|\son[a-z]+\s*=|\bhref\s*=|url\s*\(|<\!|&#|javascript:|data:/i;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[a-zA-Z][-a-zA-Z0-9]*\s*=\s*"[^<>]*")*)\s*(\/?)>/g;

/**
 * Validates a user-supplied `snake-head` fragment without an XML parser: only
 * whitelisted tags, only quoted plain attributes, no scripts, handlers, links or
 * `url()` references. Throws on anything else instead of dropping it silently.
 */
export function sanitizeHead(fragment) {
  const s = String(fragment ?? '').trim();
  TAG.lastIndex = 0;
  if (!s) throw new Error('snake-head must not be empty');
  if (FORBIDDEN.test(s)) {
    throw new Error('snake-head contains a forbidden construct (script, event handler, href, url(), entity or data: URI)');
  }
  let depth = 0;
  let last = 0;
  for (let m = TAG.exec(s); m; m = TAG.exec(s)) {
    if (s.slice(last, m.index).trim()) throw new Error('snake-head may only contain tags, no text or comments');
    last = TAG.lastIndex;
    const [, closing, tag, , selfClosing] = m;
    if (!ALLOWED_TAGS.has(tag)) {
      throw new Error(`snake-head tag <${tag}> is not allowed (use ${[...ALLOWED_TAGS].join(', ')})`);
    }
    if (closing) {
      if (tag !== 'g') throw new Error(`snake-head: </${tag}> cannot be closed, only <g> may wrap other shapes`);
      depth -= 1;
    } else if (tag === 'g' && !selfClosing) {
      depth += 1;
    }
    if (depth < 0) throw new Error('snake-head has an unbalanced </g>');
  }
  TAG.lastIndex = 0;
  TAG.lastIndex = 0;
  if (s.slice(last).trim()) throw new Error('snake-head may only contain tags, no text or comments');
  if (depth !== 0) throw new Error('snake-head has an unclosed <g>');
  return s;
}
