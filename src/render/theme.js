// Palettes match GitHub's own contribution graph so the SVGs sit naturally in a README.

export const THEMES = {
  light: {
    text: '#1f2328',
    muted: '#59636e',
    levels: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
    snake: '#8250df',
    eye: '#ffffff',
    pupil: '#1f2328',
    amber: '#bf8700',
    teal: '#0f8a8a',
  },
  dark: {
    text: '#e6edf3',
    muted: '#9198a1',
    levels: ['#21262d', '#0e4429', '#006d32', '#26a641', '#39d353'],
    snake: '#bc8cff',
    eye: '#ffffff',
    pupil: '#0d1117',
    amber: '#e3b341',
    teal: '#4fd1c5',
  },
};

export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";

export function theme(name) {
  const t = THEMES[name];
  if (!t) throw new Error(`unknown theme "${name}", expected one of ${Object.keys(THEMES).join(', ')}`);
  return t;
}

export function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
}

/** Multiply each RGB channel; used for the shaded sides of the 3D bars. */
export function shade(hex, factor) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (shift) => Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)));
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
}

/** Mix each RGB channel towards white by `amount` (0..1); used for bellies and highlights. */
export function tint(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (shift) => Math.round(((n >> shift) & 255) + (255 - ((n >> shift) & 255)) * amount);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Colours a snake look is drawn in. `override` replaces the theme's snake colour;
 * the outline and belly are derived from it so a custom colour stays coherent.
 */
export function snakePalette(themeName, override = '') {
  const t = theme(themeName);
  const snake = override || t.snake;
  if (!/^#[0-9a-f]{6}$/i.test(snake)) throw new Error(`snake colour must be #rrggbb (got "${override}")`);
  return {
    snake,
    ink: shade(snake, 0.66),
    belly: tint(snake, 0.45),
    eye: t.eye,
    pupil: t.pupil,
    amber: t.amber,
    teal: t.teal,
  };
}

export const fmt = (n) => Number(n).toLocaleString('en-US');

/**
 * Rough rendered width of a Latin label (system UI fonts average ~0.6em per
 * character). Narrow grids use it so their own headline isn't clipped.
 */
export const textWidth = (s, size) => Math.ceil(String(s).length * size * 0.6);

/** Root <svg> with an accessible name; reduced-motion users get a static image. */
export function svgDoc({ width, height, title, desc, style = '', body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${escapeXml(title)}</title>
<desc id="d">${escapeXml(desc)}</desc>
<style>text{font-family:${FONT}}${style}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${body}
</svg>
`;
}
