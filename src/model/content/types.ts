import type { Profile } from '../devices/catalog';
import type { LineKind } from '../cli/engines';

/** Nivel de dificultad del bloque. */
export type Level = 'basica' | 'compleja' | 'problemas' | 'propios';
export type LevelFilter = Level | 'todas';

export const LEVELS: { id: LevelFilter; name: string; help: string }[] = [
  { id: 'todas', name: 'todas', help: 'Mezcla configuraciones básicas, complejas y problemas.' },
  { id: 'basica', name: 'básica', help: 'Lo esencial: nombre, contraseñas, IPs, interfaces, VLANs, rutas simples y verificación.' },
  { id: 'compleja', name: 'compleja', help: 'Protocolos y servicios: OSPF, EIGRP, NAT, ACL, STP, EtherChannel, HSRP, IPv6, AAA y más.' },
  { id: 'problemas', name: 'problemas', help: 'Tickets de fallas reales: diagnosticas con show/ping, corriges y vuelves a verificar.' },
  { id: 'propios', name: 'mis comandos', help: 'Los comandos que tú agregaste en "✎ mis comandos" para este tipo de dispositivo.' }
];

export interface Block {
  id: string;
  title: string;
  category: string;
  profiles: Profile[];
  kind: LineKind;
  lines: string[];
  /** Si falta, se toma de BASIC_IDS (básica) o se asume compleja. */
  level?: Level;
}

export interface ResolvedLine {
  text: string;
  kind: LineKind;
  blockTitle: string;
  category: string;
  /** Descripción propia ("comando // descripción" en mis comandos). */
  desc?: string;
}

export interface ResolvedBlock {
  id: string;
  level: Level;
  title: string;
  category: string;
  kind: LineKind;
  lines: ResolvedLine[];
}
