import { describe, it, expect } from 'vitest';
import { BackupError, csvCell, dayStreak, historyToCsv, parseBackup } from '../src/services/backup';
import { DEFAULT_SETTINGS } from '../src/services/StorageService';
import { makeResult } from './helpers';

describe('respaldo e interoperabilidad', () => {
  it('importa un respaldo válido y limpia lo que no sirve', () => {
    const text = JSON.stringify({ app: 'CiscoTyper', settings: { volume: 9999, theme: 'paper' }, history: [makeResult(), { basura: true }], commands: 'x' });
    const b = parseBackup(text, DEFAULT_SETTINGS);
    expect(b.settings.volume).toBeLessThanOrEqual(100);
    expect(b.settings.theme).toBe('paper');
    expect(b.history).toHaveLength(1);
    expect(b.commands).toEqual([]);
  });

  it('rechaza archivos que no son respaldos', () => {
    expect(() => parseBackup('', DEFAULT_SETTINGS)).toThrow(BackupError);
    expect(() => parseBackup('{mal', DEFAULT_SETTINGS)).toThrow(/JSON/);
    expect(() => parseBackup('{"app":"Otra"}', DEFAULT_SETTINGS)).toThrow(/no es un respaldo/);
    expect(() => parseBackup('[]', DEFAULT_SETTINGS)).toThrow(BackupError);
  });

  it('CSV escapa comillas y neutraliza fórmulas', () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell(-5)).toBe('-5');
    const csv = historyToCsv([makeResult()]);
    expect(csv.startsWith('﻿fecha,dispositivo')).toBe(true);
    expect(csv.trim().split('\r\n')).toHaveLength(2);
  });

  it('cuenta la racha de días', () => {
    const now = new Date(2026, 5, 10, 12);
    const day = (d: number) => ({ date: new Date(2026, 5, d, 9).toISOString() });
    expect(dayStreak([day(10), day(9), day(8), day(6)], now)).toBe(3);
    expect(dayStreak([day(9), day(8)], now)).toBe(2); // hoy aún no jugó
    expect(dayStreak([day(7)], now)).toBe(0);
  });
});
