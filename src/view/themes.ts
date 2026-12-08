/**
 * Registro de temas (presets) + aplicación de la apariencia a la raíz del documento.
 * Cada tema define colores como variables CSS; algunos activan decoraciones extra
 * (barra estilo Packet Tracer, franjas arcoíris, efecto CRT) mediante data-theme / clases.
 */

export const COLOR_KEYS = ['bg', 'main', 'caret', 'sub', 'subAlt', 'text', 'error', 'errorExtra', 'ok', 'termBg', 'termText', 'termPrompt'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];
export type ThemeColors = Record<ColorKey, string>;

export const COLOR_LABELS: Record<ColorKey, string> = {
  bg: 'fondo',
  main: 'acento',
  caret: 'cursor',
  sub: 'texto secundario',
  subAlt: 'paneles',
  text: 'texto',
  error: 'error',
  errorExtra: 'error (suave)',
  ok: 'correcto',
  termBg: 'terminal: fondo',
  termText: 'terminal: texto',
  termPrompt: 'terminal: prompt'
};

export interface ThemePreset {
  id: string;
  name: string;
  group: 'oscuro' | 'claro' | 'retro' | 'personalizado';
  colors: ThemeColors;
  /** Activa franjas arcoíris por defecto. */
  rainbow?: boolean;
  /** Fuente propia de la terminal. */
  termFont?: string;
  /** Fuente propia de la interfaz. */
  uiFont?: string;
  /** Efecto de fondo por defecto. */
  effect?: BgEffect;
}

export type BgEffect = 'none' | 'scanlines' | 'grid' | 'dots' | 'glow';
export type FontId = 'theme' | 'jetbrains' | 'roboto' | 'menlo' | 'courier' | 'sf' | 'georgia' | 'comic';
export type RadiusId = 'square' | 'normal' | 'round';
export type CaretId = 'bar' | 'block' | 'underline';
export type RainbowMode = 'theme' | 'on' | 'off';

export interface CustomTheme {
  id: string;
  name: string;
  colors: ThemeColors;
  rainbow?: boolean;
}

export interface Appearance {
  theme: string;
  customThemes: CustomTheme[];
  font: FontId;
  uiScale: number;
  termFontSize: number;
  radius: RadiusId;
  caret: CaretId;
  caretBlink: boolean;
  rainbow: RainbowMode;
  effect: BgEffect | 'theme';
  animations: boolean;
  randomTheme: boolean;
}

const c = (bg: string, main: string, caret: string, sub: string, subAlt: string, text: string, error: string, errorExtra: string, ok: string, termBg = subAlt, termText = text, termPrompt = main): ThemeColors =>
  ({ bg, main, caret, sub, subAlt, text, error, errorExtra, ok, termBg, termText, termPrompt });

/** Colores del logo arcoíris clásico (verde, amarillo, naranja, rojo, púrpura, azul). */
export const RAINBOW = ['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'];

export const PRESETS: ThemePreset[] = [
  // ── oscuros ──
  { id: 'serika', name: 'serika dark', group: 'oscuro', colors: c('#323437', '#e2b714', '#e2b714', '#646669', '#2c2e31', '#d1d0c5', '#ca4754', '#7e2a33', '#8fbf6a') },
  { id: 'cisco', name: 'cisco blue', group: 'oscuro', colors: c('#0d1b2a', '#049fd9', '#6cc3ec', '#5b7083', '#13263a', '#e6edf3', '#ff5c5c', '#8a2f2f', '#6fd08c') },
  { id: 'matrix', name: 'matrix', group: 'oscuro', colors: c('#000000', '#15ff00', '#15ff00', '#0a7a00', '#041204', '#d1ffcd', '#da3333', '#791717', '#15ff00'), effect: 'scanlines' },
  { id: 'medianoche', name: 'medianoche', group: 'oscuro', colors: c('#1b1d2b', '#bd93f9', '#ff79c6', '#6272a4', '#24273a', '#f8f8f2', '#ff5555', '#8b2d3a', '#50fa7b') },
  { id: 'nordico', name: 'nórdico', group: 'oscuro', colors: c('#2e3440', '#88c0d0', '#d8dee9', '#616e88', '#3b4252', '#eceff4', '#bf616a', '#6e3b40', '#a3be8c') },
  { id: 'synthwave', name: 'synthwave', group: 'oscuro', colors: c('#241b2f', '#ff7edb', '#36f9f6', '#848bbd', '#2b213a', '#f4eee4', '#fe4450', '#8a2340', '#72f1b8', '#1a1225', '#f4eee4', '#36f9f6'), effect: 'glow', rainbow: false },
  { id: 'oceano', name: 'océano', group: 'oscuro', colors: c('#0b2027', '#40c9a2', '#7fe7cc', '#4f7a80', '#10303a', '#d9f2ec', '#ff6b6b', '#7d3236', '#a8e063') },
  { id: 'volcan', name: 'volcán', group: 'oscuro', colors: c('#1c1414', '#ff6a3d', '#ffb347', '#7a5c55', '#261b1a', '#f2e6e1', '#ff3b3b', '#7a1f1f', '#c3e88d') },
  { id: 'cafe', name: 'café', group: 'oscuro', colors: c('#2b211c', '#d4a373', '#e9c46a', '#7f6a5d', '#352923', '#efe2d3', '#e76f51', '#7d3a2b', '#a7c957') },
  // ── claros ──
  // Alto contraste (accesibilidad): contraste de texto ≥ 7:1 (WCAG AAA).
  { id: 'contraste', name: 'alto contraste', group: 'oscuro', colors: c('#000000', '#ffff00', '#ffff00', '#d0d0d0', '#1a1a1a', '#ffffff', '#ff6b6b', '#ff6b6b', '#5dff7a', '#000000', '#ffffff', '#ffff00') },
  { id: 'contraste-claro', name: 'alto contraste claro', group: 'claro', colors: c('#ffffff', '#0000b3', '#000000', '#333333', '#ebebeb', '#000000', '#b00000', '#b00000', '#005c13', '#ffffff', '#000000', '#0000b3') },
  { id: 'packet', name: 'packet tracer', group: 'claro', colors: c('#e9e9e9', '#1a5fb4', '#000000', '#6b6b6b', '#f7f7f7', '#1e1e1e', '#d01716', '#f08c8c', '#2e7d32', '#ffffff', '#000000', '#000000'), termFont: "'Courier New', Courier, monospace" },
  { id: 'paper', name: 'paper', group: 'claro', colors: c('#eeeeee', '#444444', '#444444', '#a0a0a0', '#dddddd', '#444444', '#d70000', '#f08080', '#2e7d32') },
  { id: 'sakura', name: 'sakura', group: 'claro', colors: c('#fff5f7', '#e75480', '#e75480', '#c497a8', '#ffe3ea', '#5a3a46', '#d7263d', '#f4a3b0', '#3a9d5d') },
  { id: 'menta', name: 'menta', group: 'claro', colors: c('#f0faf6', '#1f9e7a', '#1f9e7a', '#86a99c', '#dcf2ea', '#24433a', '#d64545', '#f0a3a3', '#2e8b57') },
  { id: 'solar', name: 'solar claro', group: 'claro', colors: c('#fdf6e3', '#268bd2', '#cb4b16', '#93a1a1', '#eee8d5', '#586e75', '#dc322f', '#f2a7a4', '#859900') },
  // ── retro ──
  {
    id: 'macretro', name: 'mac retro 🌈', group: 'retro', rainbow: true,
    colors: c('#f4f1ea', '#009ddc', '#e03a3e', '#8c877c', '#ffffff', '#2b2b2b', '#e03a3e', '#f3b2b3', '#61bb46', '#ffffff', '#1a1a1a', '#963d97'),
    termFont: "Monaco, Menlo, 'Courier New', monospace",
    uiFont: "'Chicago', 'Charcoal', Geneva, 'Helvetica Neue', -apple-system, sans-serif"
  },
  { id: 'platino', name: 'platino 9', group: 'retro', colors: c('#dddddd', '#3a5ccc', '#000000', '#777777', '#eeeeee', '#111111', '#cc0000', '#f0a0a0', '#007700', '#ffffff', '#000000', '#3a5ccc'), termFont: "Monaco, Menlo, monospace", uiFont: "Geneva, 'Helvetica Neue', Arial, sans-serif" },
  { id: 'win95', name: 'escritorio 95', group: 'retro', colors: c('#008080', '#000080', '#000000', '#404040', '#c0c0c0', '#000000', '#aa0000', '#e08080', '#006400', '#000000', '#c0c0c0', '#ffffff'), termFont: "'Lucida Console', 'Courier New', monospace", uiFont: "Tahoma, 'MS Sans Serif', Arial, sans-serif" },
  { id: 'ambar', name: 'CRT ámbar', group: 'retro', colors: c('#140c00', '#ffb000', '#ffcc00', '#8a5c00', '#1d1200', '#ffcf70', '#ff5a36', '#7a2a10', '#ffe08a'), effect: 'scanlines' },
  { id: 'gameboy', name: 'consola 4 tonos', group: 'retro', colors: c('#9bbc0f', '#0f380f', '#0f380f', '#306230', '#8bac0f', '#0f380f', '#702000', '#c08040', '#306230'), effect: 'dots' },
  { id: 'terminal80', name: 'terminal 80s', group: 'retro', colors: c('#0a0a0a', '#33ff66', '#33ff66', '#1f7a3a', '#101410', '#b6ffc8', '#ff4040', '#802020', '#33ff66'), effect: 'scanlines' }
];

export const FONTS: { id: FontId; name: string; css: string }[] = [
  { id: 'theme', name: 'la del tema', css: '' },
  { id: 'jetbrains', name: 'jetbrains mono', css: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace" },
  { id: 'roboto', name: 'roboto mono', css: "'Roboto Mono', 'SF Mono', Consolas, monospace" },
  { id: 'menlo', name: 'menlo / monaco', css: "Menlo, Monaco, Consolas, monospace" },
  { id: 'courier', name: 'courier', css: "'Courier New', Courier, monospace" },
  { id: 'sf', name: 'sistema (sans)', css: "-apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif" },
  { id: 'georgia', name: 'serif', css: "Georgia, 'Times New Roman', serif" },
  { id: 'comic', name: 'divertida', css: "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive" }
];

const DEFAULT_UI_FONT = "'JetBrains Mono', 'Roboto Mono', 'Cascadia Code', Consolas, monospace";
const DEFAULT_TERM_FONT = "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace";

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'serika',
  customThemes: [],
  font: 'theme',
  uiScale: 100,
  termFontSize: 15,
  radius: 'normal',
  caret: 'bar',
  caretBlink: true,
  rainbow: 'theme',
  effect: 'theme',
  animations: true,
  randomTheme: false
};

export function allThemes(a: Appearance): ThemePreset[] {
  return [...PRESETS, ...a.customThemes.map(t => ({ id: t.id, name: t.name, group: 'personalizado' as const, colors: t.colors, rainbow: t.rainbow }))];
}

export function findTheme(a: Appearance, id = a.theme): ThemePreset {
  return allThemes(a).find(t => t.id === id) ?? PRESETS[0];
}

const VAR: Record<ColorKey, string> = {
  bg: '--bg', main: '--main', caret: '--caret', sub: '--sub', subAlt: '--sub-alt', text: '--text',
  error: '--error', errorExtra: '--error-extra', ok: '--ok', termBg: '--term-bg', termText: '--term-text', termPrompt: '--term-prompt'
};

/** Aplica tema + personalización a <html> y <body>. */
export function applyAppearance(a: Appearance, override?: ThemeColors): void {
  const root = document.documentElement;
  const theme = findTheme(a);
  const colors = override ?? theme.colors;
  for (const k of COLOR_KEYS) root.style.setProperty(VAR[k], colors[k]);

  const font = FONTS.find(f => f.id === a.font);
  const uiFont = (font && font.css) || theme.uiFont || DEFAULT_UI_FONT;
  const termFont = (font && font.css) || theme.termFont || DEFAULT_TERM_FONT;
  root.style.setProperty('--ui-font', uiFont);
  root.style.setProperty('--term-font', termFont);
  root.style.setProperty('--term-size', String(a.termFontSize));
  root.style.setProperty('--term-cursor', a.caret);
  root.style.setProperty('--term-blink', a.caretBlink ? '1' : '0');
  root.style.setProperty('--r', a.radius === 'square' ? '0' : a.radius === 'round' ? '1.8' : '1');
  root.style.fontSize = `${a.uiScale}%`;

  // data-theme mantiene las decoraciones especiales (packet, mac retro, etc.).
  root.dataset.theme = theme.id;
  const rainbow = a.rainbow === 'on' || (a.rainbow === 'theme' && !!theme.rainbow);
  const effect = a.effect === 'theme' ? theme.effect ?? 'none' : a.effect;
  document.body.classList.toggle('rainbow', rainbow);
  document.body.classList.toggle('no-anim', !a.animations);
  document.body.classList.toggle('caret-static', !a.caretBlink);
  document.body.dataset.caret = a.caret;
  document.body.dataset.effect = effect;
}

export function newCustomId(): string {
  return `custom-${Date.now().toString(36)}`;
}

const HEX = /^#[0-9a-f]{6}$/i;

/** Convierte un código compartido (JSON) en un tema personalizado válido. */
export function parseThemeCode(code: string): CustomTheme | null {
  if (code.length > 10_000) return null;
  try {
    const raw = JSON.parse(code) as Partial<CustomTheme> & { colors?: Partial<ThemeColors> };
    if (!raw || typeof raw !== 'object' || !raw.colors) return null;
    const base = PRESETS[0].colors;
    const colors = { ...base } as ThemeColors;
    for (const k of COLOR_KEYS) {
      const v = raw.colors[k];
      if (typeof v === 'string' && HEX.test(v)) colors[k] = v.toLowerCase();
    }
    // eslint-disable-next-line no-control-regex
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 24) || 'importado' : 'importado';
    return { id: newCustomId(), name, colors, rainbow: !!raw.rainbow };
  } catch {
    return null;
  }
}

export function themeCode(t: { name: string; colors: ThemeColors; rainbow?: boolean }): string {
  return JSON.stringify({ name: t.name, colors: t.colors, rainbow: !!t.rainbow });
}
