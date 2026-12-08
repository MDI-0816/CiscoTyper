import type { Block, Level } from './types';

/** Bloques existentes que forman el nivel básico; el resto es complejo salvo que el bloque diga otra cosa. */
const BASIC_IDS = new Set([
  'basic', 'verify', 'r-if', 'r-serial', 'r-static', 'r-dhcp', 's-mgmt', 's-vlan', 's-access', 's-range', 's-verify', 'l3-svi',
  'asa-basic', 'asa-5505-if', 'asa-5506-if', 'asa-route', 'asa-verify',
  'pc-ipgui', 'pc-dhcp-gui', 'pc-diag', 'pc-dhcp', 'pc-wifi', 'srv-dns', 'srv-http',
  'wrt-internet', 'wrt-lan', 'wrt-wifi', 'ap-port', 'ap-global', 'wlc-mgmt', 'cell', 'cloud-dsl', 'hub-phys', 'modem-phys'
]);

export function levelOf(b: Block): Level {
  return b.level ?? (BASIC_IDS.has(b.id) ? 'basica' : 'compleja');
}
