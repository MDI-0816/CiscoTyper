/**
 * Configuración en ejecución simulada (running-config).
 * Guarda lo que el jugador escribió para que los comandos `show` muestren
 * una salida coherente con su propia partida. Tamaño acotado: una partida
 * nunca supera unos cientos de líneas.
 */
export interface Section {
  header: string;
  lines: string[];
}

const MAX_LINES = 2000;

export class RunningConfig {
  readonly global: string[] = [];
  readonly sections: Section[] = [];
  private size = 0;

  /** Abre (o reutiliza) una sección como `interface g0/0` o `router ospf 1`. */
  open(header: string): Section {
    const key = header.toLowerCase();
    let sec = this.sections.find(s => s.header.toLowerCase() === key);
    if (!sec) {
      sec = { header, lines: [] };
      this.sections.push(sec);
    }
    return sec;
  }

  addGlobal(cmd: string): void {
    this.put(this.global, cmd);
  }

  addTo(sec: Section, cmd: string): void {
    this.put(sec.lines, cmd);
  }

  /** `no X` borra `X`; `X` reemplaza un `no X` previo. Sin duplicados. */
  private put(list: string[], cmd: string): void {
    if (this.size >= MAX_LINES) return;
    const neg = cmd.match(/^no (.+)$/i);
    if (neg) {
      const target = neg[1].toLowerCase();
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].toLowerCase() === target) list.splice(i, 1);
      }
      if (/^shut(down)?$/i.test(neg[1])) return; // `no shutdown` no se muestra en running-config
    } else {
      const negated = `no ${cmd}`.toLowerCase();
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].toLowerCase() === negated) list.splice(i, 1);
      }
    }
    if (list.some(l => l.toLowerCase() === cmd.toLowerCase())) return;
    // Un solo valor para ciertos comandos (ip address, description, hostname…).
    const single = cmd.match(/^(ip address|description|switchport mode|switchport access vlan|name|encapsulation|clock rate|bandwidth|router-id|default-router)\b/i);
    if (single) {
      const p = single[1].toLowerCase();
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].toLowerCase().startsWith(p)) list.splice(i, 1);
      }
    }
    list.push(cmd);
    this.size++;
  }

  interfaces(): Section[] {
    return this.sections.filter(s => /^interface (?!range)/i.test(s.header));
  }

  lines(host: string): string[] {
    const out = ['Building configuration...', '', `Current configuration : ${800 + this.size * 24} bytes`, '!', 'version 15.1', 'no service timestamps log datetime msec', 'no service timestamps debug datetime msec', 'no service password-encryption', '!', `hostname ${host}`, '!'];
    for (const g of this.global) {
      if (/^hostname /i.test(g)) continue;
      out.push(g);
    }
    if (this.global.length) out.push('!');
    for (const s of this.sections) {
      out.push(s.header);
      for (const l of s.lines) out.push(` ${l}`);
      out.push('!');
    }
    if (!this.sections.some(s => /^line /i.test(s.header))) out.push('line con 0', '!', 'line vty 0 4', ' login', '!');
    out.push('end');
    return out;
  }

  snapshot(host: string): string[] {
    return this.lines(host);
  }
}
