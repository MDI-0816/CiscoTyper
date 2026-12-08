import { describe, expect, it } from 'vitest';
import { normalizeCli, toBlocks } from '../src/model/content/userCommands';
import { ContentRepository } from '../src/model/content/ContentRepository';
import { device, runCli } from './helpers';

describe('mis comandos', () => {
  it('agrega configure terminal y end cuando faltan', () => {
    const { lines, added } = normalizeCli(['interface g0/0', 'ip address 10.0.0.1 255.0.0.0', 'no shutdown', 'show ip interface brief']);
    expect(lines).toEqual(['configure terminal', 'interface g0/0', 'ip address 10.0.0.1 255.0.0.0', 'no shutdown', 'end', 'show ip interface brief']);
    expect(added).toEqual(['configure terminal', 'end']);
    expect(runCli(lines)).toBe('priv');
  });

  it('no toca bloques que ya están bien y quita un "enable" inicial', () => {
    expect(normalizeCli(['enable', 'show version']).lines).toEqual(['show version']);
    expect(normalizeCli(['conf t', 'hostname R9', 'end']).added).toEqual([]);
  });

  it('crea un bloque por grupo de dispositivos con el tipo correcto', () => {
    const blocks = toBlocks([{ id: 'set-a', title: 'T', category: 'C', targets: ['router', 'pc-cmd'], lines: ['ping 1.1.1.1 // prueba'] }]);
    expect(blocks.map(b => b.kind)).toEqual(['cli', 'pc']);
    expect(blocks.every(b => b.level === 'propios')).toBe(true);
  });

  it('la descripción "// texto" llega a la línea resuelta', () => {
    ContentRepository.setUserCommands([{ id: 'set-b', title: 'T', category: 'C', targets: ['router'], lines: ['show clock // ver la hora'] }]);
    const b = new ContentRepository().blocksFor(device('2911'), 'propios')[0];
    expect(b.lines.find(l => l.text === 'show clock')?.desc).toBe('ver la hora');
    ContentRepository.setUserCommands([]);
  });
});
