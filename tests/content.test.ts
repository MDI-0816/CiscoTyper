import { describe, expect, it } from 'vitest';
import { DEVICES } from '../src/model/devices/catalog';
import { describe as describeCmd } from '../src/model/content/describe';
import { cliDevices, repo, runCli } from './helpers';

describe('contenido (completitud y corrección funcional)', () => {
  it('hay 50 dispositivos en 7 categorías', () => {
    expect(DEVICES).toHaveLength(50);
    expect(new Set(DEVICES.map(d => d.category)).size).toBe(7);
  });

  it('cada dispositivo tiene contenido en los niveles básica, compleja y problemas', () => {
    for (const d of DEVICES) {
      const l = repo.linesByLevel(d);
      expect.soft(l.basica, `${d.name} básica`).toBeGreaterThan(0);
      expect.soft(l.compleja, `${d.name} compleja`).toBeGreaterThan(0);
      expect.soft(l.problemas, `${d.name} problemas`).toBeGreaterThan(0);
    }
  });

  it('ninguna línea queda con una variable {X} sin resolver ni vacía', () => {
    for (const d of DEVICES) {
      for (const b of repo.blocksFor(d)) {
        for (const l of b.lines) {
          expect.soft(l.text, `${d.name} · ${b.title}`).not.toMatch(/\{[A-Z0-9]+\}/);
          expect.soft(l.text.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('todo bloque CLI empieza y termina en modo privilegiado (#)', () => {
    for (const d of cliDevices) {
      for (const b of repo.blocksFor(d).filter(x => x.kind === 'cli')) {
        expect.soft(runCli(b.lines.map(l => l.text)), `${d.name} · ${b.title}`).toBe('priv');
      }
    }
  });

  it('los ids de bloque son únicos', () => {
    const seen = new Map<string, string>();
    for (const d of DEVICES) for (const b of repo.blocksFor(d)) seen.set(`${d.id}:${b.id}`, b.title);
    for (const d of DEVICES) {
      const ids = repo.blocksFor(d).map(b => b.id);
      expect(new Set(ids).size, d.name).toBe(ids.length);
    }
  });

  it('cada comando de los problemas tiene una descripción en español (pista del modo escenario)', () => {
    for (const d of cliDevices) {
      for (const b of repo.blocksFor(d, 'problemas')) {
        for (const l of b.lines) expect.soft(describeCmd(l.text), l.text).not.toBe('Comando de configuración');
      }
    }
  });

  it('los títulos de problemas empiezan con "Problema:"', () => {
    for (const d of DEVICES) for (const b of repo.blocksFor(d, 'problemas')) expect(b.title.startsWith('Problema:')).toBe(true);
  });
});
