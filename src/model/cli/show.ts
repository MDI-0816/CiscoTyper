import type { CliContext } from './states';
import type { Section } from './running';

/**
 * Salidas simuladas de `show`, generadas a partir de la configuración que el
 * jugador escribió en la partida. Formato parecido al de Packet Tracer.
 * Si el comando no está simulado se muestra un marcador atenuado.
 */

const MASK_BITS: Record<string, number> = {};
for (let b = 0; b <= 32; b++) {
  const n = b === 0 ? 0 : (0xffffffff << (32 - b)) >>> 0;
  MASK_BITS[[n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')] = b;
}

function network(ip: string, mask: string): string {
  const a = ip.split('.').map(Number);
  const m = mask.split('.').map(Number);
  if (a.length !== 4 || m.length !== 4 || a.some(isNaN) || m.some(isNaN)) return ip;
  return a.map((v, i) => v & m[i]).join('.');
}

const pad = (s: string, n: number): string => (s.length >= n ? s + ' ' : s + ' '.repeat(n - s.length));

/** Nombre largo de interfaz: g0/0 → GigabitEthernet0/0. */
export function longIf(name: string): string {
  const m = name.trim().match(/^([a-z-]+)\s*([\d/.:]+)$/i);
  if (!m) return name;
  const t = m[1].toLowerCase();
  const full =
    t.startsWith('g') ? 'GigabitEthernet' :
    t.startsWith('f') ? 'FastEthernet' :
    t.startsWith('s') ? 'Serial' :
    t.startsWith('v') ? 'Vlan' :
    t.startsWith('po') ? 'Port-channel' :
    t.startsWith('lo') ? 'Loopback' :
    t.startsWith('e') ? 'Ethernet' : m[1];
  return full + m[2];
}

interface IfInfo {
  name: string;
  ip: string;
  mask: string;
  up: boolean;
  mode: string;
  vlan: string;
}

function ifInfo(s: Section): IfInfo {
  const name = longIf(s.header.replace(/^interface /i, ''));
  let ip = 'unassigned';
  let mask = '';
  let up = !s.lines.some(l => /^shut(down)?$/i.test(l));
  let mode = '';
  let vlan = '1';
  for (const l of s.lines) {
    const a = l.match(/^ip address (\d+\.\d+\.\d+\.\d+) (\d+\.\d+\.\d+\.\d+)/i);
    if (a) [ip, mask] = [a[1], a[2]];
    if (/^ip address dhcp/i.test(l)) ip = '0.0.0.0';
    const m = l.match(/^switchport mode (\S+)/i);
    if (m) mode = m[1].toLowerCase();
    const v = l.match(/^switchport access vlan (\d+)/i);
    if (v) vlan = v[1];
  }
  if (/^Loopback/i.test(name)) up = true;
  return { name, ip, mask, up, mode, vlan };
}

function ipBrief(ctx: CliContext): string[] {
  const out = ['Interface              IP-Address      OK? Method Status                Protocol'];
  const list = ctx.cfg.interfaces().map(ifInfo);
  if (!list.length) list.push({ name: 'GigabitEthernet0/0', ip: 'unassigned', mask: '', up: false, mode: '', vlan: '1' });
  for (const i of list) {
    const status = i.up ? 'up' : 'administratively down';
    const proto = i.up ? 'up' : 'down';
    out.push(pad(i.name, 23) + pad(i.ip, 16) + 'YES ' + pad(i.ip === 'unassigned' ? 'unset' : 'manual', 7) + pad(status, 22) + proto);
  }
  return out;
}

function ipRoute(ctx: CliContext): string[] {
  const out = [
    'Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP',
    '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area',
    '       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2',
    '       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP',
    '       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area',
    '       * - candidate default, U - per-user static route, o - ODR',
    '       P - periodic downloaded static route',
    ''
  ];
  const statics = ctx.cfg.global.map(g => g.match(/^ip route (\S+) (\S+) (\S+)/i)).filter((m): m is RegExpMatchArray => !!m);
  const def = statics.find(m => m[1] === '0.0.0.0');
  out.push(def ? `Gateway of last resort is ${def[3]} to network 0.0.0.0` : 'Gateway of last resort is not set', '');
  for (const i of ctx.cfg.interfaces().map(ifInfo)) {
    if (!i.up || !MASK_BITS[i.mask]) continue;
    const bits = MASK_BITS[i.mask];
    out.push(`C    ${network(i.ip, i.mask)}/${bits} is directly connected, ${i.name}`);
    out.push(`L    ${i.ip}/32 is directly connected, ${i.name}`);
  }
  for (const m of statics) {
    const bits = MASK_BITS[m[2]] ?? 24;
    out.push(`S${m[1] === '0.0.0.0' ? '*' : ' '}   ${m[1]}/${bits} [1/0] via ${m[3]}`);
  }
  return out;
}

function vlanBrief(ctx: CliContext): string[] {
  const out = [
    'VLAN Name                             Status    Ports',
    '---- -------------------------------- --------- -------------------------------'
  ];
  const ports = new Map<string, string[]>();
  for (const i of ctx.cfg.interfaces().map(ifInfo)) {
    if (i.mode === 'trunk' || /^Vlan/i.test(i.name)) continue;
    const short = i.name.replace(/^FastEthernet/, 'Fa').replace(/^GigabitEthernet/, 'Gig');
    ports.set(i.vlan, [...(ports.get(i.vlan) ?? []), short]);
  }
  out.push(pad('1', 5) + pad('default', 33) + pad('active', 10) + (ports.get('1') ?? ['Fa0/1, Fa0/2, Fa0/3, Fa0/4']).join(', '));
  for (const s of ctx.cfg.sections) {
    const v = s.header.match(/^vlan (\d+)$/i);
    if (!v || v[1] === '1') continue;
    const nm = s.lines.find(l => /^name /i.test(l))?.replace(/^name /i, '') ?? `VLAN${v[1].padStart(4, '0')}`;
    out.push(pad(v[1], 5) + pad(nm, 33) + pad('active', 10) + (ports.get(v[1]) ?? []).join(', '));
  }
  out.push('1002 fddi-default                     act/unsup', '1003 token-ring-default               act/unsup', '1004 fddinet-default                  act/unsup', '1005 trnet-default                    act/unsup');
  return out;
}

function trunks(ctx: CliContext): string[] {
  const t = ctx.cfg.interfaces().map(ifInfo).filter(i => i.mode === 'trunk');
  if (!t.length) return [];
  const out = ['Port        Mode         Encapsulation  Status        Native vlan'];
  for (const i of t) out.push(pad(i.name.replace(/^GigabitEthernet/, 'Gig').replace(/^FastEthernet/, 'Fa'), 12) + pad('on', 13) + pad('802.1q', 15) + pad('trunking', 14) + '1');
  return out;
}

function version(ctx: CliContext): string[] {
  return [
    'Cisco IOS Software, Version 15.1(4)M4, RELEASE SOFTWARE (fc2)',
    'Technical Support: http://www.cisco.com/techsupport',
    'Copyright (c) 1986-2012 by Cisco Systems, Inc.',
    '',
    'ROM: System Bootstrap, Version 15.1(4)M4',
    '',
    `${ctx.host} uptime is 0 minutes`,
    'System image file is "flash0:packet-tracer-simulado.bin"',
    '',
    'Configuration register is 0x2102'
  ];
}

function acls(ctx: CliContext): string[] {
  const out: string[] = [];
  const std = new Map<string, string[]>();
  for (const g of ctx.cfg.global) {
    const m = g.match(/^access-list (\d+) (.+)$/i);
    if (m) std.set(m[1], [...(std.get(m[1]) ?? []), m[2]]);
  }
  for (const [n, rules] of std) {
    out.push(`${Number(n) < 100 ? 'Standard' : 'Extended'} IP access list ${n}`);
    rules.forEach((r, i) => out.push(`    ${(i + 1) * 10} ${r}`));
  }
  for (const s of ctx.cfg.sections) {
    const m = s.header.match(/^ip access-list (standard|extended) (\S+)/i);
    if (!m) continue;
    out.push(`${m[1][0].toUpperCase() + m[1].slice(1)} IP access list ${m[2]}`);
    s.lines.forEach((r, i) => out.push(`    ${(i + 1) * 10} ${r}`));
  }
  return out;
}

function protocols(ctx: CliContext): string[] {
  const out: string[] = [];
  for (const s of ctx.cfg.sections) {
    const m = s.header.match(/^router (\S+)\s*(\S*)/i);
    if (!m) continue;
    out.push(`Routing Protocol is "${m[1].toLowerCase()}${m[2] ? ' ' + m[2] : ''}"`);
    out.push('  Outgoing update filter list for all interfaces is not set');
    out.push('  Incoming update filter list for all interfaces is not set');
    const rid = s.lines.find(l => /^router-id /i.test(l));
    if (rid) out.push(`  Router ID ${rid.split(' ')[1]}`);
    out.push('  Routing for Networks:');
    for (const l of s.lines.filter(x => /^network /i.test(x))) out.push(`    ${l.replace(/^network /i, '')}`);
    out.push('  Distance: (default is ' + (/ospf/i.test(m[1]) ? '110' : /eigrp/i.test(m[1]) ? '90' : '120') + ')', '');
  }
  return out;
}

function dhcpPools(ctx: CliContext): string[] {
  const out: string[] = [];
  for (const s of ctx.cfg.sections) {
    const m = s.header.match(/^ip dhcp pool (\S+)/i);
    if (!m) continue;
    const net = s.lines.find(l => /^network /i.test(l))?.split(' ') ?? [];
    out.push('', `Pool ${m[1]} :`, ' Utilization mark (high/low)    : 100 / 0', ' Subnet size (first/next)       : 0 / 0', ' Total addresses                : 254', ' Leased addresses               : 0', ' Excluded addresses             : 0', ' Pending event                  : none');
    if (net[1]) out.push(` 1 subnet is currently in the pool`, ` Current index        IP address range                    Leased/Excluded/Total`, ` ${pad(net[1], 21)}${net[1]} - ${net[1].replace(/\d+$/, '254')}   0    / 0     / 254`);
  }
  return out;
}

/** Devuelve las líneas de salida para un `show`, o null si no está simulado. */
export function renderShow(cmd: string, ctx: CliContext): string[] | null {
  const c = cmd.toLowerCase().replace(/\s+/g, ' ').trim();
  if (/^show run(ning-config)?$/.test(c)) return ctx.cfg.lines(ctx.host);
  if (/^show start(up-config)?$/.test(c)) return ctx.saved ?? ['startup-config is not present'];
  if (/^show ip int(erface)? br(ief)?$/.test(c)) return ipBrief(ctx);
  if (/^show ip route$/.test(c)) return ipRoute(ctx);
  if (/^show vlan( brief)?$/.test(c)) return vlanBrief(ctx);
  if (/^show int(erfaces)? trunk$/.test(c)) return trunks(ctx);
  if (/^show ver(sion)?$/.test(c)) return version(ctx);
  if (/^show (ip )?access-lists?$/.test(c)) return acls(ctx);
  if (/^show ip protocols$/.test(c)) return protocols(ctx);
  if (/^show ip dhcp pool$/.test(c)) return dhcpPools(ctx);
  if (/^show ip dhcp binding$/.test(c)) return ['IP address       Client-ID/              Lease expiration        Type', '                 Hardware address'];
  if (/^show history$/.test(c)) return ctx.history.slice(-10).map(h => `  ${h}`);
  if (/^show clock$/.test(c)) return ['*0:0:0.000 UTC Mon Mar 1 1993'];
  if (/^show users$/.test(c)) return ['    Line       User       Host(s)              Idle       Location', '*  0 con 0                idle                 00:00:00'];
  if (/^show flash:?$/.test(c)) return ['System flash directory:', 'File  Length   Name/status', '  1   33591768 c1900-universalk9-mz.SPA.151-4.M4.bin', '[33591768 bytes used, 221896232 available, 255488000 total]'];
  if (/^show ip ssh$/.test(c)) {
    const on = ctx.cfg.global.some(g => /^ip ssh version 2|^crypto key/i.test(g));
    return [on ? 'SSH Enabled - version 2.0' : 'SSH Disabled - version 1.99', 'Authentication timeout: 120 secs; Authentication retries: 3'];
  }
  return null;
}
