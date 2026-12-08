import { describe, expect, it } from 'vitest';
import { DEVICES } from '../src/model/devices/catalog';
import { LineSource } from '../src/model/game/LineSource';
import { sanitizeHistory } from '../src/services/sanitize';
import { repo } from './helpers';
import { CiscoEngine } from '../src/model/cli/engines';

/** Límites holgados: verifican que nada crezca de forma descontrolada (eficiencia de desempeño). */
describe('desempeño', () => {
  it('resolver el contenido de los 50 dispositivos tarda menos de 300 ms', () => {
    const t = performance.now();
    for (const d of DEVICES) repo.blocksFor(d);
    expect(performance.now() - t).toBeLessThan(300);
  });

  it('generar 1000 bloques variados tarda menos de 500 ms', () => {
    const src = new LineSource(DEVICES.find(d => d.name === '2911')!, [], 'todas', true);
    const t = performance.now();
    for (let i = 0; i < 1000; i++) src.nextBlock();
    expect(performance.now() - t).toBeLessThan(500);
  });

  it('validar un historial lleno (300 partidas) tarda menos de 100 ms', () => {
    const entry = { date: '2026-01-01T00:00:00Z', wpm: 60, samples: Array(180).fill({ second: 1, wpm: 60, raw: 60, errors: 0 }) };
    const t = performance.now();
    sanitizeHistory(Array(300).fill(entry));
    expect(performance.now() - t).toBeLessThan(100);
  });

  it('la configuración simulada tiene tope de memoria y los show son rápidos', () => {
    const e = new CiscoEngine('R', 'R');
    e.execute('cli', 'enable');
    e.execute('cli', 'configure terminal');
    const t = performance.now();
    for (let i = 0; i < 5000; i++) e.execute('cli', `access-list ${i % 99 + 1} permit host 10.0.${i % 250}.${i % 200}`);
    e.execute('cli', 'end');
    const out = e.execute('cli', 'show running-config').output;
    expect(out.length).toBeLessThan(2100);
    expect(performance.now() - t).toBeLessThan(1500);
  });
});
