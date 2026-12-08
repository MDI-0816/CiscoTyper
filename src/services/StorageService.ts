import type { TestResult } from '../model/game/TypingSession';
import type { ModeId } from '../model/game/modes';
import type { LevelFilter } from '../model/content/types';
import { DEFAULT_APPEARANCE, type Appearance } from '../view/themes';
import type { UserCommandSet } from '../model/content/userCommands';
import type { SoundSettings } from './SoundService';
import { sanitizeCommandSets, sanitizeHistory, sanitizeSettings } from './sanitize';
import { historyToCsv, parseBackup } from './backup';

export interface Settings extends Appearance, SoundSettings {
  showDescription: boolean;
  /** Cambia valores y orden de las secciones en cada partida. */
  variety: boolean;
  /** Ya vio la bienvenida de la primera vez. */
  welcomed: boolean;
  level: LevelFilter;
  mode: ModeId;
  amount: number;
  layout: 'grid' | 'list' | 'wheel';
}

interface Bridge {
  load(name: string): Promise<unknown>;
  save(name: string, data: unknown): Promise<boolean>;
  wipe?(): Promise<boolean>;
  saveFile?(name: string, text: string): Promise<boolean>;
  quit(): Promise<void>;
  platform?: string;
}

declare global {
  interface Window {
    api?: Bridge;
  }
}

export const DEFAULT_SETTINGS: Settings = { ...DEFAULT_APPEARANCE, sound: true, volume: 40, soundPack: 'mecanico', uiSound: true, errorSound: true, showDescription: true, variety: true, welcomed: false, level: 'todas', mode: 'time', amount: 30, layout: 'grid' };
const STORES = ['settings', 'history', 'commands'] as const;
type StoreName = (typeof STORES)[number];

/**
 * Acceso a los datos locales. Todo se guarda solo en esta computadora (archivo JSON en la carpeta de la app,
 * o localStorage en la versión web). Lo leído se valida con sanitize.ts y las escrituras se hacen en cola
 * para que dos guardados seguidos no se pisen (por ejemplo, el historial al terminar dos partidas rápido).
 */
export class StorageService {
  private static queue: Promise<unknown> = Promise.resolve();
  /** Se llama si un guardado falla, para avisar en pantalla. */
  static onError: (msg: string) => void = () => undefined;

  private async load(name: StoreName): Promise<unknown> {
    try {
      if (window.api) return await window.api.load(name);
      const raw = localStorage.getItem(`ciscotyper:${name}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private save(name: StoreName, data: unknown): Promise<void> {
    const job = StorageService.queue.then(async () => {
      try {
        let ok = true;
        if (window.api) ok = await window.api.save(name, data);
        else localStorage.setItem(`ciscotyper:${name}`, JSON.stringify(data));
        if (!ok) StorageService.onError('No se pudo guardar. Tus datos anteriores siguen a salvo.');
      } catch {
        StorageService.onError('No se pudo guardar (¿disco lleno?). Tus datos anteriores siguen a salvo.');
      }
    });
    StorageService.queue = job;
    return job;
  }

  async loadSettings(): Promise<Settings> {
    return sanitizeSettings(await this.load('settings'), DEFAULT_SETTINGS);
  }

  saveSettings(s: Settings): Promise<void> {
    return this.save('settings', s);
  }

  async loadHistory(): Promise<TestResult[]> {
    return sanitizeHistory(await this.load('history'));
  }

  async addResult(r: TestResult): Promise<{ history: TestResult[]; isBest: boolean }> {
    await StorageService.queue;
    const history = await this.loadHistory();
    const prevBest = history.filter(h => h.deviceId === r.deviceId && h.mode === r.mode).reduce((m, h) => Math.max(m, h.wpm), 0);
    const slim = { ...r, samples: r.samples.slice(0, 180), failures: r.failures.slice(0, 200) };
    const next = [slim, ...history].slice(0, 300);
    await this.save('history', next);
    return { history: next, isBest: r.wpm > prevBest };
  }

  async loadUserCommands(): Promise<UserCommandSet[]> {
    return sanitizeCommandSets(await this.load('commands'));
  }

  saveUserCommands(sets: UserCommandSet[]): Promise<void> {
    return this.save('commands', sets);
  }

  clearHistory(): Promise<void> {
    return this.save('history', []);
  }

  /** Todos tus datos en un solo JSON (para que hagas tu propia copia). */
  async exportAll(): Promise<string> {
    const [settings, history, commands] = await Promise.all([this.loadSettings(), this.loadHistory(), this.loadUserCommands()]);
    return JSON.stringify({ app: 'CiscoTyper', exported: new Date().toISOString(), settings, history, commands }, null, 2);
  }

  /** Reemplaza ajustes, historial y mis comandos con un respaldo (validado). Lanza BackupError si no sirve. */
  async importAll(text: string): Promise<Settings> {
    const b = parseBackup(text, DEFAULT_SETTINGS);
    const settings = { ...b.settings, welcomed: true };
    await Promise.all([this.save('settings', settings), this.save('history', b.history), this.save('commands', b.commands)]);
    return settings;
  }

  async historyCsv(): Promise<string> {
    return historyToCsv(await this.loadHistory());
  }

  /** Guarda un archivo donde el usuario elija (app de escritorio) o lo descarga (versión web). */
  static async saveFile(name: string, text: string, mime: string): Promise<boolean> {
    if (window.api) return window.api.saveFile ? window.api.saveFile(name, text) : false;
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  /** Borra todo: ajustes, historial, mis comandos, respaldos y registro de errores. */
  async wipeAll(): Promise<boolean> {
    await StorageService.queue;
    try {
      if (window.api?.wipe) return await window.api.wipe();
      for (const n of STORES) localStorage.removeItem(`ciscotyper:${n}`);
      return true;
    } catch {
      return false;
    }
  }
}
