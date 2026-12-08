import type { TestResult } from '../model/game/TypingSession';
import { TARGETS, type TargetId, type UserCommandSet } from '../model/content/userCommands';
import { COLOR_KEYS, DEFAULT_APPEARANCE, FONTS, PRESETS, type CustomTheme, type ThemeColors } from '../view/themes';
import { LEVELS } from '../model/content/types';
import { MODE_OPTIONS } from '../model/game/modes';
import type { Settings } from './StorageService';

/**
 * Todo lo que se lee del disco (o de un código importado) pasa por aquí: tipos, rangos, longitudes y
 * cantidades se fuerzan a valores válidos. Un archivo dañado o manipulado nunca rompe la app ni inyecta
 * HTML/CSS: solo se conservan los campos esperados.
 */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-f]{6}$/i;
// Sin caracteres de control (\x00-\x1f, \x7f): evita secuencias de escape en la terminal y basura invisible.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\x00-\x1f\x7f]/g;

export function cleanText(v: unknown, max: number, fallback = ''): string {
  if (typeof v !== 'string') return fallback;
  return v.replace(CONTROL, '').slice(0, max);
}

const num = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback);

export function sanitizeColors(v: unknown): ThemeColors | null {
  if (!isObj(v)) return null;
  const base = { ...PRESETS[0].colors };
  for (const k of COLOR_KEYS) {
    const c = v[k];
    if (typeof c === 'string' && HEX.test(c)) base[k] = c.toLowerCase();
  }
  return base;
}

function sanitizeCustomThemes(v: unknown): CustomTheme[] {
  if (!Array.isArray(v)) return [];
  const out: CustomTheme[] = [];
  const ids = new Set<string>();
  for (const t of v.slice(0, 50)) {
    if (!isObj(t)) continue;
    const colors = sanitizeColors(t.colors);
    const id = cleanText(t.id, 40);
    if (!colors || !/^custom-[a-z0-9]+$/.test(id) || ids.has(id)) continue;
    ids.add(id);
    out.push({ id, name: cleanText(t.name, 24, 'mi tema') || 'mi tema', colors, rainbow: bool(t.rainbow, false) });
  }
  return out;
}

export function sanitizeSettings(raw: unknown, defaults: Settings): Settings {
  const r = isObj(raw) ? raw : {};
  const customThemes = sanitizeCustomThemes(r.customThemes);
  const themeIds = [...PRESETS.map(p => p.id), ...customThemes.map(t => t.id)];
  const mode = oneOf(r.mode, ['time', 'commands', 'scenario'] as const, defaults.mode);
  const amount = MODE_OPTIONS[mode].includes(r.amount as number) ? (r.amount as number) : MODE_OPTIONS[mode][1] ?? MODE_OPTIONS[mode][0];
  const d = DEFAULT_APPEARANCE;
  return {
    theme: oneOf(r.theme, themeIds, d.theme),
    customThemes,
    font: oneOf(r.font, FONTS.map(f => f.id), d.font),
    uiScale: num(r.uiScale, 80, 130, d.uiScale),
    termFontSize: num(r.termFontSize, 11, 24, d.termFontSize),
    radius: oneOf(r.radius, ['square', 'normal', 'round'] as const, d.radius),
    caret: oneOf(r.caret, ['bar', 'block', 'underline'] as const, d.caret),
    caretBlink: bool(r.caretBlink, d.caretBlink),
    rainbow: oneOf(r.rainbow, ['theme', 'on', 'off'] as const, d.rainbow),
    effect: oneOf(r.effect, ['theme', 'none', 'scanlines', 'grid', 'dots', 'glow'] as const, d.effect),
    animations: bool(r.animations, d.animations),
    randomTheme: bool(r.randomTheme, d.randomTheme),
    sound: bool(r.sound, defaults.sound),
    volume: Math.round(num(r.volume, 0, 100, defaults.volume)),
    soundPack: oneOf(r.soundPack, ['mecanico', 'suave', 'maquina', 'retro'] as const, defaults.soundPack),
    uiSound: bool(r.uiSound, defaults.uiSound),
    errorSound: bool(r.errorSound, defaults.errorSound),
    showDescription: bool(r.showDescription, defaults.showDescription),
    variety: bool(r.variety, defaults.variety),
    welcomed: bool(r.welcomed, defaults.welcomed),
    level: oneOf(r.level, LEVELS.map(l => l.id), defaults.level),
    mode,
    amount,
    layout: oneOf(r.layout, ['grid', 'list', 'wheel'] as const, defaults.layout)
  };
}

export function sanitizeHistory(raw: unknown): TestResult[] {
  if (!Array.isArray(raw)) return [];
  const out: TestResult[] = [];
  for (const r of raw.slice(0, 300)) {
    if (!isObj(r)) continue;
    const date = cleanText(r.date, 40);
    if (!date || Number.isNaN(Date.parse(date))) continue;
    const chars = isObj(r.chars) ? r.chars : {};
    out.push({
      id: cleanText(r.id, 60, String(Date.parse(date))),
      date,
      deviceId: cleanText(r.deviceId, 60),
      deviceName: cleanText(r.deviceName, 60, '?'),
      mode: cleanText(r.mode, 20),
      modeLabel: cleanText(r.modeLabel, 40),
      wpm: num(r.wpm, 0, 400, 0),
      raw: num(r.raw, 0, 400, 0),
      accuracy: num(r.accuracy, 0, 100, 0),
      consistency: num(r.consistency, 0, 100, 0),
      seconds: num(r.seconds, 0, 36000, 0),
      correctKeys: num(r.correctKeys, 0, 1e6, 0),
      wrongKeys: num(r.wrongKeys, 0, 1e6, 0),
      chars: { correct: num(chars.correct, 0, 1e6, 0), incorrect: num(chars.incorrect, 0, 1e6, 0), extra: num(chars.extra, 0, 1e6, 0), missed: num(chars.missed, 0, 1e6, 0) },
      commandsOk: num(r.commandsOk, 0, 1e5, 0),
      commandsFailed: num(r.commandsFailed, 0, 1e5, 0),
      samples: Array.isArray(r.samples) ? (r.samples.slice(0, 180).filter(isObj) as unknown as TestResult['samples']) : [],
      failures: Array.isArray(r.failures) ? (r.failures.slice(0, 200).filter(isObj) as unknown as TestResult['failures']) : []
    });
  }
  return out;
}

const TARGET_IDS = new Set<string>(TARGETS.map(t => t.id));

/** Valida bloques de "mis comandos" (del disco o de un código importado). */
export function sanitizeCommandSets(raw: unknown, keepIds = true): UserCommandSet[] {
  if (!Array.isArray(raw)) return [];
  const out: UserCommandSet[] = [];
  const ids = new Set<string>();
  for (const o of raw.slice(0, 200)) {
    if (!isObj(o) || !Array.isArray(o.lines)) continue;
    const lines = o.lines.map(l => cleanText(l, 200).trim()).filter(Boolean).slice(0, 300);
    const targets = (Array.isArray(o.targets) ? o.targets : []).filter((t): t is TargetId => typeof t === 'string' && TARGET_IDS.has(t));
    if (!lines.length || !targets.length) continue;
    let id = keepIds ? cleanText(o.id, 40) : '';
    if (!/^set-[a-z0-9]+$/.test(id) || ids.has(id)) id = `set-${Date.now().toString(36)}${out.length}${Math.floor(Math.random() * 1e4)}`;
    ids.add(id);
    out.push({
      id,
      title: cleanText(o.title, 60, 'Mis comandos').trim() || 'Mis comandos',
      category: cleanText(o.category, 30, 'Mis comandos').trim() || 'Mis comandos',
      targets: [...new Set(targets)],
      lines
    });
  }
  return out;
}
