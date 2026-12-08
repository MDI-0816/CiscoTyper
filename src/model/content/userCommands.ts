import type { Profile } from '../devices/catalog';
import type { LineKind } from '../cli/engines';
import type { Block } from './types';

/** Grupos de dispositivos a los que se puede asignar un bloque propio (disjuntos entre sí). */
export type TargetId = 'router' | 'switch' | 'l3' | 'asa' | 'pc-cmd' | 'host-gui' | 'wireless' | 'otros';

export const TARGETS: { id: TargetId; name: string; profiles: Profile[]; kind: LineKind }[] = [
  { id: 'router', name: 'Routers (IOS)', profiles: ['ios-router'], kind: 'cli' },
  { id: 'switch', name: 'Switches capa 2', profiles: ['ios-switch'], kind: 'cli' },
  { id: 'l3', name: 'Switches multicapa', profiles: ['ios-l3'], kind: 'cli' },
  { id: 'asa', name: 'Firewalls ASA', profiles: ['asa-5505', 'asa-5506'], kind: 'cli' },
  { id: 'pc-cmd', name: 'PC / Server (Command Prompt)', profiles: ['endpoint', 'server'], kind: 'pc' },
  { id: 'host-gui', name: 'PC / Server / móvil (GUI)', profiles: ['endpoint', 'server', 'mobile'], kind: 'gui' },
  { id: 'wireless', name: 'Inalámbricos (GUI)', profiles: ['gui-wireless', 'gui-ap', 'gui-wlc'], kind: 'gui' },
  { id: 'otros', name: 'Celular, Meraki, nube y físicos', profiles: ['gui-cell', 'gui-meraki', 'gui-cloud', 'physical'], kind: 'gui' }
];

export interface UserCommandSet {
  id: string;
  title: string;
  category: string;
  targets: TargetId[];
  /** Una línea por comando; opcionalmente "comando // descripción". */
  lines: string[];
}

const EXEC = /^(show|ping|traceroute|copy|write|wr|debug|undebug|clear|reload|disable|conf(igure)?\s+t(erminal)?|telnet|terminal|dir|more|erase|delete|clock set)\b/i;
const CONF_T = /^conf(igure)?\s+t(erminal)?$/i;

const cmdOf = (line: string) => line.split(' // ')[0].trim();

/**
 * Para la CLI de IOS/ASA los bloques deben empezar y terminar en modo privilegiado (#):
 * si escribes comandos de configuración sin "configure terminal" se agrega, y si falta "end" al final también.
 */
export function normalizeCli(lines: string[]): { lines: string[]; added: string[] } {
  const out = lines.map(l => l.trim()).filter(l => l && !/^en(able)?$/i.test(cmdOf(l)));
  const added: string[] = [];
  if (!out.length) return { lines: out, added };
  const firstConf = out.findIndex(l => CONF_T.test(cmdOf(l)));
  const firstConfigCmd = out.findIndex(l => !EXEC.test(cmdOf(l)));
  if (firstConfigCmd >= 0 && (firstConf < 0 || firstConf > firstConfigCmd)) {
    out.splice(firstConfigCmd, 0, 'configure terminal');
    added.push('configure terminal');
  }
  const lastConf = out.map(l => CONF_T.test(cmdOf(l))).lastIndexOf(true);
  if (lastConf >= 0 && !out.slice(lastConf).some(l => /^end$/i.test(cmdOf(l)))) {
    // "end" va antes de los show/copy finales, que se ejecutan en modo privilegiado.
    let k = out.length;
    while (k - 1 > lastConf && EXEC.test(cmdOf(out[k - 1])) && !CONF_T.test(cmdOf(out[k - 1]))) k--;
    out.splice(k, 0, 'end');
    added.push('end');
  }
  return { lines: out, added };
}

export function toBlocks(sets: UserCommandSet[]): Block[] {
  const blocks: Block[] = [];
  for (const s of sets) {
    const clean = s.lines.map(l => l.trim()).filter(Boolean);
    if (!clean.length) continue;
    for (const tid of s.targets) {
      const t = TARGETS.find(x => x.id === tid);
      if (!t) continue;
      const lines = t.kind === 'cli' ? normalizeCli(clean).lines : clean;
      blocks.push({ id: `u-${s.id}-${tid}`, title: s.title || 'Mis comandos', category: s.category || 'Mis comandos', profiles: t.profiles, kind: t.kind, lines, level: 'propios' });
    }
  }
  return blocks;
}

export function newSetId(): string {
  return `set-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}
