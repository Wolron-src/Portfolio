// Palettes : trois couleurs (fond, texte, accent). Le mode sombre est dérivé automatiquement.
export const PRESETS = [
  { id: 'marine',   name: 'Marine',        bg: '#F4F6FA', ink: '#0F1B2D', accent: '#1F4E9E', dark: { bg: '#0A1A33', ink: '#E8EEF8', accent: '#6EA2FF' } },
  { id: 'acier',    name: 'Bleu acier',    bg: '#F3F5F7', ink: '#1B2733', accent: '#2F6F9F' },
  { id: 'cobalt',   name: 'Cobalt',        bg: '#F6F7FB', ink: '#101828', accent: '#2446C8' },
  { id: 'ardoise',  name: 'Ardoise & cuivre', bg: '#F5F4F1', ink: '#1E2530', accent: '#B4572B' },
  { id: 'petrole',  name: 'Pétrole',       bg: '#F2F6F6', ink: '#0F2A2E', accent: '#14707A' },
  { id: 'graphite', name: 'Graphite & bleu', bg: '#F5F5F6', ink: '#17181C', accent: '#3A63D8' }
];

function hexToRgb(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Dérive un mode sombre à partir des trois couleurs claires.
export function deriveDark({ bg, ink, accent }) {
  const B = hexToRgb(bg) || [244, 246, 250];
  const I = hexToRgb(ink) || [15, 27, 45];
  const A = hexToRgb(accent) || [31, 78, 158];
  const darkBg = mix(mix(A, [0, 0, 0], 0.80), I, 0.2);
  const darkInk = mix(B, [255, 255, 255], 0.35);
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  let darkAccent = A;
  const target = 140;
  if (lum(A) < target) darkAccent = mix(A, [255, 255, 255], (target - lum(A)) / (255 - lum(A)));
  return { bg: toHex(...darkBg), ink: toHex(...darkInk), accent: toHex(...darkAccent) };
}

export function getPalette(site) {
  const t = site?.theme || {};
  const light = t.light || PRESETS[0];
  const dark = t.dark || deriveDark(light);
  return { light, dark };
}

export function applyPalette(site, mode) {
  const { light, dark } = getPalette(site);
  const p = mode === 'dark' ? dark : light;
  const root = document.documentElement.style;
  root.setProperty('--c-bg', p.bg);
  root.setProperty('--c-ink', p.ink);
  root.setProperty('--c-accent', p.accent);
}
