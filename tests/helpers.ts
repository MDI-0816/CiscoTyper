import type { TestResult } from '../src/model/game/TypingSession';
import { DEVICES, type Device } from '../src/model/devices/catalog';
import { ContentRepository } from '../src/model/content/ContentRepository';
import { CiscoEngine } from '../src/model/cli/engines';

export const repo = new ContentRepository();
export const device = (name: string): Device => {
  const d = DEVICES.find(x => x.name === name);
  if (!d) throw new Error(`no existe ${name}`);
  return d;
};
export const cliDevices = DEVICES.filter(d => d.interaction === 'cli');

/** Ejecuta líneas en un motor IOS/ASA empezando en modo privilegiado y devuelve el modo final. */
export function runCli(lines: string[]): string {
  const e = new CiscoEngine('Router', 'test');
  e.execute('cli', 'enable');
  for (const l of lines) e.execute('cli', l);
  return e.modeId;
}

export function makeResult(over: Partial<TestResult> = {}): TestResult {
  return {
    id: '1', date: '2026-06-10T10:00:00.000Z', deviceId: '2911', deviceName: '2911', mode: 'time', modeLabel: 'tiempo 30',
    wpm: 42, raw: 45, accuracy: 96, consistency: 80, seconds: 30, correctKeys: 200, wrongKeys: 8,
    chars: { correct: 200, incorrect: 8, extra: 0, missed: 0 }, commandsOk: 10, commandsFailed: 1, samples: [], failures: [],
    ...over
  };
}
