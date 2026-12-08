import { describe, expect, it } from 'vitest';
import { autocomplete, matchesWithAbbrev } from '../src/model/cli/abbrev';
import { DEVICES } from '../src/model/devices/catalog';
import { repo } from './helpers';

describe('abreviaturas Cisco', () => {
  it.each([
    ['conf t', 'configure terminal'],
    ['int g0/0', 'interface GigabitEthernet0/0'],
    ['sh ip int br', 'show ip interface brief'],
    ['no shut', 'no shutdown'],
    ['sw mo acc', 'switchport mode access'],
    ['undeb all', 'undebug all'],
    ['sh access-l', 'show access-lists']
  ])('"%s" equivale a "%s"', (typed, expected) => {
    expect(matchesWithAbbrev(typed, expected)).toBe(true);
  });

  it.each([
    ['c t', 'configure terminal'], // el primer token necesita al menos 2 letras
    ['int g0/1', 'interface GigabitEthernet0/0'], // el número de interfaz debe ser exacto
    ['ip address 192.168.1.2 255.255.255.0', 'ip address 192.168.1.1 255.255.255.0'], // los valores no se abrevian
    ['show', 'show ip interface brief']
  ])('"%s" NO equivale a "%s"', (typed, expected) => {
    expect(matchesWithAbbrev(typed, expected)).toBe(false);
  });

  it('Tab completa palabras clave e interfaces', () => {
    expect(autocomplete('conf', 'configure terminal')).toBe('configure ');
    expect(autocomplete('interface Gig', 'interface GigabitEthernet0/0')).toBe('interface GigabitEthernet0/0');
    expect(autocomplete('hostname R', 'hostname R1')).toBeNull();
  });

  it('todas las palabras clave de los comandos CLI se pueden abreviar', () => {
    const values = new Set(['admin', 'administrador', 'cisco', 'hacia', 'solo']);
    const missing = new Set<string>();
    for (const d of DEVICES) {
      for (const b of repo.blocksFor(d)) {
        for (const l of b.lines) {
          if (l.kind !== 'cli') continue;
          const toks = l.text.split(' ');
          toks.forEach((t, i) => {
            if (!/^[a-z][a-z0-9-]*[a-z]$/.test(t) || t.length < 4 || values.has(t)) return;
            const ab = toks.map((x, j) => (j === i ? x.slice(0, 3) : x)).join(' ');
            if (!matchesWithAbbrev(ab, l.text)) missing.add(t);
          });
        }
      }
    }
    expect([...missing]).toEqual([]);
  });
});
