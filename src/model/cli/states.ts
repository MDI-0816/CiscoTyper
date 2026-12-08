import { RunningConfig, Section } from './running';
import { renderShow } from './show';

export interface CliContext {
  host: string;
  currentIf: string;
  output: string[];
  /** Configuración escrita en la partida (para las salidas de `show`). */
  cfg: RunningConfig;
  /** Copia guardada con `copy run start` / `write`. */
  saved: string[] | null;
  /** Sección abierta (interface, router, vlan…). */
  section: Section | null;
  history: string[];
}

export function newContext(host: string): CliContext {
  return { host, currentIf: '', output: [], cfg: new RunningConfig(), saved: null, section: null, history: [] };
}

export abstract class CliState {
  abstract readonly id: string;
  abstract prompt(host: string): string;
  abstract handle(cmd: string, ctx: CliContext): CliState;
}

export class UserExecState extends CliState {
  readonly id = 'user';
  prompt(host: string): string {
    return `${host}>`;
  }
  handle(cmd: string, ctx: CliContext): CliState {
    if (/^en(able)?$/i.test(cmd)) {
      if (ctx.host.toLowerCase().includes('asa')) ctx.output.push('Password: ');
      return PRIV;
    }
    return this;
  }
}

export class PrivExecState extends CliState {
  readonly id = 'priv';
  prompt(host: string): string {
    return `${host}#`;
  }
  handle(cmd: string, ctx: CliContext): CliState {
    if (/^conf(igure)?\s+t(erminal)?$/i.test(cmd)) {
      ctx.output.push('Enter configuration commands, one per line.  End with CNTL/Z.');
      return GLOBAL;
    }
    if (/^(disable|exit)$/i.test(cmd)) return USER;
    if (/^copy running-config startup-config$/i.test(cmd) || /^wr(ite)?( memory)?$/i.test(cmd)) {
      ctx.output.push('Destination filename [startup-config]? ', 'Building configuration...', '[OK]');
      ctx.saved = ctx.cfg.lines(ctx.host);
    } else if (/^reload$/i.test(cmd)) {
      ctx.output.push('Proceed with reload? [confirm]');
    } else if (/^show /i.test(cmd)) {
      const out = renderShow(cmd, ctx);
      if (out) ctx.output.push(...out);
      else ctx.output.push(`\x1b[2m(${cmd}: salida simulada no disponible)\x1b[0m`);
    }
    return this;
  }
}

interface SubModeDef {
  id: string;
  suffix: string;
  test: RegExp;
}

const SUB_MODES: SubModeDef[] = [
  { id: 'if-range', suffix: 'config-if-range', test: /^interface range /i },
  { id: 'subif', suffix: 'config-subif', test: /^interface \S+\.\d+$/i },
  { id: 'if', suffix: 'config-if', test: /^interface /i },
  { id: 'router', suffix: 'config-router', test: /^router (ospf|rip|eigrp|bgp)\b/i },
  { id: 'rtr', suffix: 'config-rtr', test: /^ipv6 router /i },
  { id: 'line', suffix: 'config-line', test: /^line /i },
  { id: 'vlan', suffix: 'config-vlan', test: /^vlan \d+$/i },
  { id: 'dhcp', suffix: 'dhcp-config', test: /^ip dhcp pool /i },
  { id: 'ext-nacl', suffix: 'config-ext-nacl', test: /^ip access-list extended /i },
  { id: 'std-nacl', suffix: 'config-std-nacl', test: /^ip access-list standard /i },
  { id: 'netobj', suffix: 'config-network-object', test: /^object network /i },
  { id: 'cmap', suffix: 'config-cmap', test: /^class-map /i },
  { id: 'pmap', suffix: 'config-pmap', test: /^policy-map /i }
];

export class GlobalConfigState extends CliState {
  readonly id = 'config';
  prompt(host: string): string {
    return `${host}(config)#`;
  }
  enterSubMode(cmd: string, ctx: CliContext): CliState | null {
    for (const def of SUB_MODES) {
      if (def.test.test(cmd)) {
        if (def.id === 'if' || def.id === 'subif' || def.id === 'if-range') ctx.currentIf = cmd.replace(/^interface (range )?/i, '');
        ctx.section = ctx.cfg.open(cmd);
        return new SubConfigState(def.id, def.suffix, GLOBAL);
      }
    }
    return null;
  }
  handle(cmd: string, ctx: CliContext): CliState {
    if (/^(end|exit)$/i.test(cmd)) {
      ctx.output.push('%SYS-5-CONFIG_I: Configured from console by console');
      return PRIV;
    }
    const host = cmd.match(/^hostname (\S+)$/i);
    if (host) {
      ctx.host = host[1];
      return this;
    }
    const sub = this.enterSubMode(cmd, ctx);
    if (sub) return sub;
    ctx.section = null;
    ctx.cfg.addGlobal(cmd);
    return this;
  }
}

export class SubConfigState extends CliState {
  constructor(readonly id: string, private readonly suffix: string, private readonly parent: CliState) {
    super();
  }
  prompt(host: string): string {
    return `${host}(${this.suffix})#`;
  }
  handle(cmd: string, ctx: CliContext): CliState {
    if (/^exit$/i.test(cmd)) return this.parent;
    const next = this.route(cmd, ctx);
    // Lo que no abre otra sección es configuración de la sección actual.
    if ((next === this || (next instanceof SubConfigState && next.id === 'pmap-c')) && ctx.section && !/^(end|do )/i.test(cmd)) ctx.cfg.addTo(ctx.section, cmd);
    else if (next !== this && next instanceof GlobalConfigState) ctx.section = null;
    return next;
  }

  private route(cmd: string, ctx: CliContext): CliState {
    if (/^end$/i.test(cmd)) {
      ctx.output.push('%SYS-5-CONFIG_I: Configured from console by console');
      return PRIV;
    }
    if (this.id === 'pmap' && /^class /i.test(cmd)) return new SubConfigState('pmap-c', 'config-pmap-c', this);
    if ((this.id === 'if' || this.id === 'subif') && /^no shut(down)?$/i.test(cmd)) {
      ctx.output.push(`%LINK-5-CHANGED: Interface ${ctx.currentIf}, changed state to up`);
    }
    if (this.id === 'line' || this.id === 'vlan' || this.id === 'pmap-c' || this.id === 'cmap') {
      if (this.id !== 'pmap-c') {
        const sub = GLOBAL.enterSubMode(cmd, ctx);
        if (sub) return sub;
      }
      return this;
    }
    if (/^(ip|ipv6) /i.test(cmd) && this.id !== 'if' && this.id !== 'subif' && this.id !== 'if-range') {
      const sub = GLOBAL.enterSubMode(cmd, ctx);
      return sub ?? this;
    }
    if (/^(interface|router|line|vlan|object|class-map|policy-map) /i.test(cmd)) {
      return GLOBAL.enterSubMode(cmd, ctx) ?? this;
    }
    return this;
  }
}

export const USER = new UserExecState();
export const PRIV = new PrivExecState();
export const GLOBAL = new GlobalConfigState();
