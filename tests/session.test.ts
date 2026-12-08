import { afterEach, describe, expect, it, vi } from 'vitest';
import { LineSource } from '../src/model/game/LineSource';
import { createMode } from '../src/model/game/modes';
import { TypingSession, type TestResult } from '../src/model/game/TypingSession';
import { EngineFactory } from '../src/model/cli/EngineFactory';
import { device } from './helpers';

function session(mode: 'time' | 'commands' | 'scenario', amount: number, name = '2911') {
  const d = device(name);
  return new TypingSession(createMode(mode, amount), new LineSource(d, [], 'todas', false), EngineFactory.create(d), { deviceId: d.id, deviceName: d.name });
}
const typeLine = (s: TypingSession, text: string) => { for (const ch of text) s.input(ch); s.submit(); };

afterEach(() => vi.restoreAllMocks());

describe('sesión de tipeo (cálculos exactos)', () => {
  it('modo comandos: escribir todo bien da 100 % de precisión y 0 fallos', () => {
    const s = session('commands', 10);
    let result: TestResult | null = null;
    s.bus.on('finish', r => (result = r));
    while (!s.isFinished) typeLine(s, s.current.text);
    expect(result).not.toBeNull();
    const r = result as unknown as TestResult;
    expect(r.accuracy).toBe(100);
    expect(r.commandsOk).toBe(10);
    expect(r.commandsFailed).toBe(0);
    expect(r.chars.incorrect + r.chars.extra + r.chars.missed).toBe(0);
  });

  it('WPM = caracteres correctos ÷ 5 ÷ minutos', () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const s = session('commands', 25);
    s.input('e'); // empieza el reloj
    now += 60_000; // un minuto después
    for (const ch of s.current.text.slice(1)) s.input(ch);
    // (len de "enable") caracteres correctos en 1 minuto
    expect(s.liveWpm()).toBe(Math.round(s.current.text.length / 5));
  });

  it('un comando con error se cuenta como fallo y hay que reescribirlo', () => {
    const s = session('commands', 10);
    const first = s.current.text;
    typeLine(s, first + 'x');
    expect(s.index).toBe(0);
    expect(s.current.text).toBe(first);
    typeLine(s, first);
    expect(s.index).toBe(1);
  });

  it('modo escenario acepta abreviaturas', () => {
    const s = session('scenario', 1);
    typeLine(s, 'en'); // enable
    expect(s.index).toBe(1);
  });

  it('modo tiempo siempre tiene líneas suficientes (se rellena solo)', () => {
    const s = session('time', 15);
    for (let i = 0; i < 60; i++) typeLine(s, s.current.text);
    expect(s.lines.length - s.index).toBeGreaterThan(0);
  });

  it('las líneas de un dispositivo GUI no pasan por la CLI', () => {
    const s = session('commands', 10, 'WRT300N');
    typeLine(s, s.current.text);
    expect(s.index).toBe(1);
  });
});
