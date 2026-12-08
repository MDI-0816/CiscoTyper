import type { TestResult } from '../model/game/TypingSession';
import type { UserCommandSet } from '../model/content/userCommands';
import type { Settings } from './StorageService';
import { sanitizeCommandSets, sanitizeHistory, sanitizeSettings } from './sanitize';

/**
 * Intercambio de datos con otros programas y otras computadoras (interoperabilidad):
 *  - Respaldo completo en JSON (exportar ↔ importar, también entre Mac y Windows).
 *  - Historial en CSV para abrirlo en Excel, Google Sheets o LibreOffice.
 * Todo lo importado pasa por sanitize.ts: un archivo dañado o malicioso no entra tal cual.
 */

export const BACKUP_MAX_CHARS = 5 * 1024 * 1024;

export interface Backup {
  settings: Settings;
  history: TestResult[];
  commands: UserCommandSet[];
}

export class BackupError extends Error {}

export function parseBackup(text: string, defaults: Settings): Backup {
  if (typeof text !== 'string' || !text.trim()) throw new BackupError('El respaldo está vacío.');
  if (text.length > BACKUP_MAX_CHARS) throw new BackupError('El respaldo es demasiado grande (máx. 5 MB).');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('No es un respaldo válido de CiscoTyper (JSON mal formado).');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || (raw as Record<string, unknown>).app !== 'CiscoTyper') {
    throw new BackupError('Ese archivo no es un respaldo de CiscoTyper.');
  }
  const r = raw as Record<string, unknown>;
  return {
    settings: sanitizeSettings(r.settings, defaults),
    history: sanitizeHistory(r.history),
    commands: sanitizeCommandSets(r.commands)
  };
}

/** Celda CSV: comillas escapadas y sin fórmulas (evita "inyección CSV" al abrirlo en una hoja de cálculo). */
export function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = `'${s}`;
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function historyToCsv(history: TestResult[]): string {
  const head = ['fecha', 'dispositivo', 'modo', 'wpm', 'raw', 'precision', 'consistencia', 'segundos', 'pulsaciones_correctas', 'pulsaciones_incorrectas', 'comandos_correctos', 'comandos_fallidos'];
  const rows = history.map(r => [r.date, r.deviceName, r.modeLabel, r.wpm, r.raw, r.accuracy, r.consistency, r.seconds, r.correctKeys, r.wrongKeys, r.commandsOk, r.commandsFailed].map(csvCell).join(','));
  // BOM para que Excel reconozca UTF-8 (tildes y ñ).
  return '﻿' + [head.join(','), ...rows].join('\r\n') + '\r\n';
}

/** Días seguidos con al menos una partida, contando hasta hoy (o ayer, si hoy aún no jugaste). */
export function dayStreak(history: { date: string }[], now = new Date()): number {
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const days = new Set(history.map(r => key(new Date(r.date))));
  const d = new Date(now);
  if (!days.has(key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(key(d)) && n < 3650) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
