import type { ResolvedBlock, ResolvedLine } from '../content/types';

/**
 * Hace que cada partida sea distinta sin perder coherencia:
 *  - Cambia valores (VLANs/subredes, contraseñas, departamentos, IDs de OSPF/EIGRP, ACLs, router-id)
 *    con un mapeo fijo durante toda la partida: si la VLAN 10 pasa a ser la 40, su red 192.168.10.0
 *    pasa a ser 192.168.40.0 en todos los bloques.
 *  - Reordena secciones independientes dentro de un bloque (varias interfaces, VLANs, líneas,
 *    sentencias network o rutas estáticas), dejando el cierre (exit/end) en su lugar.
 * Los bloques de "problemas" solo cambian valores (su orden diagnosticar → corregir → verificar se respeta)
 * y los de "mis comandos" no se tocan.
 */

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Valores de red/VLAN que se pueden reasignar y de qué grupo se toma el reemplazo. */
const NET_POOLS: Record<number, number[]> = {
  1: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  2: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  3: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  4: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  10: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120],
  20: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120],
  99: [99, 88, 77, 66, 55, 199],
  150: [150, 140, 160, 170, 180, 130],
  999: [999, 998, 900, 666]
};

const SECRETS: Record<string, string[]> = {
  cisco: ['cisco', 'redes', 'ccna', 'ucsm1', 'consola'],
  class: ['class', 'clase', 'privado', 'enable1'],
  cisco123: ['cisco123', 'redes2025', 'ccna2025', 'ucsm2025'],
  Admin12345: ['Admin12345', 'Redes2025x', 'UcsmAdmin1', 'Segura2025'],
  Admin123: ['Admin123', 'Root2025', 'Jefe2025'],
  Clave12345: ['Clave12345', 'WifiUcsm25', 'Aula2025ok', 'Lab2025wifi'],
  Clase123: ['Clase123', 'Asa2025', 'Firewall1'],
  radiuskey: ['radiuskey', 'radius2025', 'aaakey']
};

const DEPTS = ['Ventas', 'Contabilidad', 'Sistemas', 'Marketing', 'Logistica', 'Finanzas', 'Soporte', 'Gerencia', 'Docentes', 'Alumnos', 'Biblioteca', 'Laboratorio', 'Compras'];

const SECTION_START = /^(interface |line |vlan \d+$|router (ospf|rip|eigrp)\b|ipv6 router )/i;
const COMMUTATIVE = [/^network /i, /^ip route /i, /^ipv6 route /i];

export class Variator {
  private readonly net = new Map<number, number>();
  private readonly usedNet = new Set<number>();
  private readonly maps = new Map<string, Map<string, string>>();

  constructor(private readonly enabled = true) {}

  apply(block: ResolvedBlock): ResolvedBlock {
    if (!this.enabled || block.level === 'propios') return block;
    const texts = block.level === 'problemas' || block.kind === 'gui' ? block.lines.map(l => l.text) : this.reorder(block.lines.map(l => l.text));
    const title = this.values(block.title);
    const lines: ResolvedLine[] = texts.map((t, i) => ({ ...block.lines[i], text: this.values(t), blockTitle: title }));
    return { ...block, title, lines };
  }

  // ───── valores ─────

  private netValue(n: number): number {
    const pool = NET_POOLS[n];
    if (!pool) return n;
    let v = this.net.get(n);
    if (v === undefined) {
      const free = pool.filter(x => !this.usedNet.has(x));
      v = free.length ? pick(free) : n;
      this.net.set(n, v);
      this.usedNet.add(v);
    }
    return v;
  }

  private mapped(kind: string, key: string, make: (used: Set<string>) => string): string {
    let m = this.maps.get(kind);
    if (!m) this.maps.set(kind, (m = new Map()));
    let v = m.get(key);
    if (v === undefined) {
      const used = new Set(m.values());
      v = make(used);
      m.set(key, v);
    }
    return v;
  }

  private freeFrom(options: string[], used: Set<string>, fallback: string): string {
    const free = options.filter(o => !used.has(o));
    return free.length ? pick(free) : fallback;
  }

  private values(text: string): string {
    const vlanNum = (s: string) => (s === '1' ? s : String(this.netValue(Number(s))));
    let t = text;
    // redes 192.168.X.0 ↔ VLAN X
    t = t.replace(/\b192\.168\.(\d+)\./g, (_m, x: string) => `192.168.${this.netValue(Number(x))}.`);
    // listas y números de VLAN
    t = t.replace(/\b(vlan(?: add)?) (\d+(?:,\d+)*)\b/gi, (_m, kw: string, list: string) => `${kw} ${list.split(',').map(vlanNum).join(',')}`);
    t = t.replace(/\bvlan(\d+)\b/g, (_m, n: string) => `vlan${vlanNum(n)}`);
    t = t.replace(/\bVLAN Id: (\d+)/g, (_m, n: string) => `VLAN Id: ${vlanNum(n)}`);
    t = t.replace(/\bdot1Q (\d+)/g, (_m, n: string) => `dot1Q ${vlanNum(n)}`);
    t = t.replace(/^((?:no )?interface \S+)\.(\d+)$/i, (_m, base: string, n: string) => `${base}.${vlanNum(n)}`);
    t = t.replace(/(subinterfaz )\.(\d+)/g, (_m, kw: string, n: string) => `${kw}.${vlanNum(n)}`);
    // procesos de enrutamiento y ACL estándar
    t = t.replace(/\b((?:ipv6 )?router ospf|ipv6 ospf) (\d+)/g, (_m, kw: string, n: string) =>
      `${kw} ${this.mapped(kw.includes('ipv6') ? 'ospf6' : 'ospf', n, u => this.freeFrom(['1', '5', '10', '20', '50', '100'], u, n))}`);
    t = t.replace(/\b(router eigrp) (\d+)/g, (_m, kw: string, n: string) =>
      `${kw} ${this.mapped('eigrp', n, u => this.freeFrom(['10', '100', '200', '300', '777', '1000'], u, n))}`);
    t = t.replace(/\b(access-list|access-class|source list) (\d{1,2})\b/g, (_m, kw: string, n: string) =>
      `${kw} ${this.mapped('acl', n, u => this.freeFrom(['1', '2', '5', '10', '15', '20', '25', '30', '50', '99'], u, n))}`);
    if (/router-id/.test(t)) {
      t = t.replace(/\b([1-9])\.\1\.\1\.\1\b/g, (_m, d: string) => this.mapped('rid', d, u => this.freeFrom(['1.1.1.1', '2.2.2.2', '3.3.3.3', '4.4.4.4', '5.5.5.5', '9.9.9.9', '10.10.10.10'], u, `${d}.${d}.${d}.${d}`)));
    }
    // contraseñas
    t = t.replace(/(?<![\w-])(cisco123|cisco|class|Admin12345|Admin123|Clave12345|Clase123|radiuskey)(?![\w-])/g, (_m, s: string) =>
      this.mapped('secret', s, u => this.freeFrom(SECRETS[s], u, s)));
    // departamentos (respeta mayúsculas)
    t = t.replace(/\b(Ventas|VENTAS|Contabilidad|CONTABILIDAD|Sistemas|SISTEMAS)\b/g, (m: string) => {
      const key = m[0] + m.slice(1).toLowerCase();
      const v = this.mapped('dept', key, u => this.freeFrom(DEPTS, u, key));
      return m === m.toUpperCase() ? v.toUpperCase() : v;
    });
    return t;
  }

  // ───── orden ─────

  private reorder(lines: string[]): string[] {
    let out = this.shuffleSections(lines);
    for (const re of COMMUTATIVE) out = this.shuffleRuns(out, re);
    return out;
  }

  /** Mezcla rachas de líneas consecutivas que no dependen entre sí (network, ip route). */
  private shuffleRuns(lines: string[], re: RegExp): string[] {
    const out: string[] = [];
    let run: string[] = [];
    const flush = () => {
      out.push(...(run.length > 1 ? shuffle(run) : run));
      run = [];
    };
    for (const l of lines) {
      if (re.test(l)) run.push(l);
      else {
        flush();
        out.push(l);
      }
    }
    flush();
    return out;
  }

  /**
   * Busca secciones hermanas consecutivas (interface …/exit, vlan …/exit, line …/exit) y las mezcla.
   * La última puede cerrar con "end": al mezclar, todas cierran con exit y la última conserva su cierre.
   */
  private shuffleSections(lines: string[]): string[] {
    const out: string[] = [];
    let i = 0;
    while (i < lines.length) {
      const sections: { body: string[]; close: string }[] = [];
      let j = i;
      while (j < lines.length && SECTION_START.test(lines[j])) {
        let k = j + 1;
        while (k < lines.length && !/^(exit|end)$/i.test(lines[k]) && !SECTION_START.test(lines[k])) k++;
        if (k >= lines.length || !/^(exit|end)$/i.test(lines[k])) break;
        sections.push({ body: lines.slice(j, k), close: lines[k] });
        j = k + 1;
        if (lines[k].toLowerCase() === 'end') break;
      }
      if (sections.length > 1) {
        const lastClose = sections[sections.length - 1].close;
        const mixed = shuffle(sections);
        mixed.forEach((s, idx) => out.push(...s.body, idx === mixed.length - 1 ? lastClose : 'exit'));
        i = j;
      } else {
        out.push(lines[i]);
        i++;
      }
    }
    return out;
  }
}
