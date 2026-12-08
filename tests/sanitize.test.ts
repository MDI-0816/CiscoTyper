import { describe, expect, it } from 'vitest';
import { sanitizeCommandSets, sanitizeHistory, sanitizeSettings } from '../src/services/sanitize';
import { DEFAULT_SETTINGS } from '../src/services/StorageService';
import { parseThemeCode } from '../src/view/themes';

describe('validación de datos (protección y seguridad)', () => {
  it('un archivo de ajustes dañado vuelve a los valores por defecto', () => {
    expect(sanitizeSettings(null, DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('basura', DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
  });

  it('fuerza rangos y opciones válidas', () => {
    const s = sanitizeSettings({ uiScale: 9999, termFontSize: -3, volume: 500, theme: 'no-existe', mode: 'x', soundPack: 'ruido' }, DEFAULT_SETTINGS);
    expect(s.uiScale).toBe(130);
    expect(s.termFontSize).toBe(11);
    expect(s.volume).toBe(100);
    expect(s.theme).toBe('serika');
    expect(s.mode).toBe('time');
    expect(s.soundPack).toBe('mecanico');
  });

  it('bloquea CSS inyectado en colores de temas', () => {
    const s = sanitizeSettings({ customThemes: [{ id: 'custom-x', name: 'a', colors: { bg: 'red;background:url(http://x)' } }] }, DEFAULT_SETTINGS);
    expect(s.customThemes[0].colors.bg).toMatch(/^#[0-9a-f]{6}$/);
    expect(parseThemeCode('{"colors":{"bg":"url(javascript:alert(1))"}}')?.colors.bg).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('quita caracteres de control (secuencias de escape de terminal)', () => {
    const [set] = sanitizeCommandSets([{ id: 'set-a', title: 't', targets: ['router'], lines: ['show run\u001b[2J'] }]);
    expect(set.lines[0]).toBe('show run[2J');
  });

  it('descarta entradas del historial inválidas y limita a 300', () => {
    const good = { date: '2026-01-01T00:00:00Z', wpm: 50 };
    const h = sanitizeHistory([null, 5, { date: 'no' }, ...Array(400).fill(good)]);
    expect(h.length).toBeLessThanOrEqual(300);
    expect(h.every(r => Number.isFinite(r.wpm))).toBe(true);
  });

  it('descarta destinos y bloques inválidos de mis comandos', () => {
    expect(sanitizeCommandSets([{ lines: ['a'], targets: ['hack'] }])).toEqual([]);
    expect(sanitizeCommandSets({ no: 'array' })).toEqual([]);
  });
});
