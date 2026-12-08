import { describe, expect, it } from 'vitest';
import { Variator } from '../src/model/game/Variator';
import { cliDevices, device, repo, runCli } from './helpers';

const block = (name: string, id: string) => {
  const b = repo.blocksFor(device(name)).find(x => x.id === id);
  if (!b) throw new Error(id);
  return b;
};

describe('variedad de partidas (coherente)', () => {
  it('desactivado no cambia nada', () => {
    const b = block('2960', 's-vlan');
    expect(new Variator(false).apply(b)).toBe(b);
  });

  it('la misma VLAN tiene el mismo número en todos los bloques de una partida', () => {
    for (let i = 0; i < 30; i++) {
      const v = new Variator();
      const vlans = v.apply(block('2960', 's-vlan')).lines.map(l => l.text);
      const access = v.apply(block('2960', 's-access')).lines.map(l => l.text);
      const created = vlans.filter(t => /^vlan \d+$/.test(t)).map(t => t.split(' ')[1]);
      const assigned = access.find(t => t.startsWith('switchport access vlan'))!.split(' ').pop()!;
      expect(created).toContain(assigned);
    }
  });

  it('la red 192.168.X sigue a su VLAN X en router-on-a-stick', () => {
    for (let i = 0; i < 30; i++) {
      const lines = new Variator().apply(block('2911', 'r-roas')).lines.map(l => l.text);
      for (let k = 0; k < lines.length; k++) {
        const m = lines[k].match(/^encapsulation dot1Q (\d+)/);
        if (m) expect(lines[k + 1]).toContain(`192.168.${m[1]}.1`);
      }
    }
  });

  it('cambia el orden y los valores pero no la cantidad de líneas, y siempre termina en #', () => {
    for (const d of cliDevices) {
      const v = new Variator();
      for (const b of repo.blocksFor(d).filter(x => x.kind === 'cli')) {
        const out = v.apply(b);
        expect(out.lines.length).toBe(b.lines.length);
        expect.soft(runCli(out.lines.map(l => l.text)), `${d.name} · ${b.title}`).toBe('priv');
      }
    }
  });

  it('los problemas conservan su orden diagnosticar → corregir → verificar', () => {
    for (let i = 0; i < 20; i++) {
      const b = block('2911', 'p-r-shutdown');
      const out = new Variator().apply(b).lines.map(l => l.text);
      expect(out).toEqual(b.lines.map(l => l.text));
    }
  });

  it('"mis comandos" nunca se modifican', () => {
    const b = { ...block('2911', 'basic'), level: 'propios' as const };
    expect(new Variator().apply(b)).toBe(b);
  });

  it('con varias partidas aparecen valores distintos', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) seen.add(new Variator().apply(block('2960', 's-vlan')).lines[1].text);
    expect(seen.size).toBeGreaterThan(1);
  });
});
