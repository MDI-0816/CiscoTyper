import { describe, it, expect } from 'vitest';
import { CiscoEngine } from '../src/model/cli/engines';

function run(cmds: string[]): string[] {
  const e = new CiscoEngine('Router', 'Router');
  let last: string[] = [];
  for (const c of cmds) last = e.execute('cli', c).output;
  return last;
}

describe('salidas de show', () => {
  const base = [
    'enable', 'configure terminal', 'hostname R1',
    'interface g0/0', 'ip address 192.168.10.1 255.255.255.0', 'no shutdown', 'exit',
    'interface g0/1', 'ip address 10.0.0.1 255.255.255.252', 'shutdown', 'exit',
    'ip route 0.0.0.0 0.0.0.0 10.0.0.2',
    'vlan 10', 'name VENTAS', 'exit',
    'end'
  ];

  it('show ip interface brief refleja IP y estado', () => {
    const out = run([...base, 'show ip interface brief']).join('\n');
    expect(out).toMatch(/GigabitEthernet0\/0\s+192\.168\.10\.1\s+YES manual up\s+up/);
    expect(out).toMatch(/GigabitEthernet0\/1\s+10\.0\.0\.1.*administratively down/);
  });

  it('show ip route muestra conectadas y ruta por defecto', () => {
    const out = run([...base, 'show ip route']).join('\n');
    expect(out).toContain('C    192.168.10.0/24 is directly connected, GigabitEthernet0/0');
    expect(out).toContain('Gateway of last resort is 10.0.0.2');
    expect(out).not.toContain('10.0.0.0/30'); // interfaz apagada
  });

  it('show running-config contiene lo escrito y no duplica', () => {
    const out = run([...base, 'configure terminal', 'interface g0/0', 'ip address 192.168.20.1 255.255.255.0', 'end', 'show running-config']);
    expect(out).toContain('hostname R1');
    expect(out).toContain(' ip address 192.168.20.1 255.255.255.0');
    expect(out).not.toContain(' ip address 192.168.10.1 255.255.255.0');
    expect(out).not.toContain(' no shutdown');
    expect(out.filter(l => l === 'interface g0/0')).toHaveLength(1);
  });

  it('show vlan brief lista las VLAN creadas', () => {
    expect(run([...base, 'show vlan brief']).join('\n')).toMatch(/10\s+VENTAS\s+active/);
  });

  it('startup-config solo existe tras guardar', () => {
    expect(run([...base, 'show startup-config'])).toEqual(['startup-config is not present']);
    expect(run([...base, 'copy running-config startup-config', 'show startup-config'])).toContain('hostname R1');
  });

  it('un show no simulado da un marcador', () => {
    expect(run(['enable', 'show spanning-tree'])[0]).toContain('no disponible');
  });
});
