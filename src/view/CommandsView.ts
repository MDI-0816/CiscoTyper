import { clear, h } from './dom';
import { newSetId, normalizeCli, TARGETS, type TargetId, type UserCommandSet } from '../model/content/userCommands';
import { sanitizeCommandSets } from '../services/sanitize';

interface Draft {
  id: string | null;
  title: string;
  category: string;
  targets: TargetId[];
  text: string;
}

const EXAMPLE: Omit<Draft, 'id'> = {
  title: 'OSPF multiárea',
  category: 'Mis comandos',
  targets: ['router'],
  text: [
    'router ospf 1 // Activa OSPF con el proceso 1',
    'router-id 1.1.1.1 // ID fijo del router',
    'network 192.168.1.0 0.0.0.255 area 1 // LAN en el área 1',
    'network 10.0.0.0 0.0.0.3 area 0 // Enlace al backbone',
    'area 1 range 192.168.0.0 255.255.252.0 // Resume las redes del área 1',
    'show ip ospf neighbor'
  ].join('\n')
};

export class CommandsView {
  private draft: Draft | null = null;
  private importing = false;
  private message = '';

  constructor(
    private readonly host: HTMLElement,
    private sets: UserCommandSet[],
    private readonly onSave: (sets: UserCommandSet[]) => void,
    private readonly onPractice: (set: UserCommandSet) => void
  ) {
    this.render();
  }

  private commit(sets: UserCommandSet[], msg: string): void {
    this.sets = sets;
    this.message = msg;
    this.onSave(sets);
    this.render();
  }

  private render(): void {
    clear(this.host);
    const root = h('div', { class: 'settings commands' },
      h('div', { class: 'cmd-head' },
        h('div', {},
          h('div', { class: 'setting-title big' }, 'mis comandos'),
          h('p', { class: 'sub small' }, 'Agrega los comandos que quieras aprender. Luego elige un dispositivo en "jugar" y el nivel "mis comandos" (o el botón ▶ practicar). Funcionan en los modos tiempo, comandos y escenario.')),
        h('div', { class: 'editor-row' },
          h('button', { class: 'opt on', onclick: () => this.open(null) }, '＋ nuevo bloque'),
          h('button', { class: 'opt', onclick: () => { this.importing = !this.importing; this.draft = null; this.render(); } }, '⇩ importar'),
          this.sets.length ? h('button', { class: 'opt', onclick: () => this.copyAll() }, '⧉ copiar todo') : null)),
      this.message ? h('p', { class: 'sub small' }, this.message) : null,
      this.importing ? this.importBox() : null,
      this.draft ? this.editor() : null,
      this.sets.length
        ? h('div', { class: 'cmd-list' }, ...this.sets.map(s => this.card(s)))
        : this.draft ? null : h('div', { class: 'detail empty cmd-empty' },
          h('div', { class: 'empty-art' }, '✎'),
          h('p', {}, 'Todavía no agregaste comandos.'),
          h('p', { class: 'sub small' }, 'Crea un bloque con los comandos de tu laboratorio o de lo que estés estudiando.'),
          h('div', { class: 'editor-row', style: 'justify-content:center' },
            h('button', { class: 'opt on', onclick: () => this.open(null) }, '＋ nuevo bloque'),
            h('button', { class: 'opt', onclick: () => { this.draft = { id: null, ...EXAMPLE }; this.render(); } }, 'ver un ejemplo'))));
    this.host.append(root);
  }

  private card(s: UserCommandSet): HTMLElement {
    const cmds = s.lines.filter(l => l.trim());
    return h('div', { class: 'cmd-card' },
      h('div', { class: 'cmd-card-head' },
        h('div', {},
          h('div', { class: 'card-name' }, s.title || 'sin título'),
          h('div', { class: 'card-family' }, `${s.category} · ${cmds.length} comandos`)),
        h('div', { class: 'editor-row' },
          h('button', { class: 'opt on', disabled: !s.targets.length || !cmds.length, onclick: () => this.onPractice(s) }, '▶ practicar'),
          h('button', { class: 'opt', onclick: () => this.open(s) }, '✎ editar'),
          h('button', { class: 'opt', onclick: () => this.commit([...this.sets, { ...s, id: newSetId(), title: `${s.title} (copia)` }], '✓ bloque duplicado') }, '⧉ duplicar'),
          h('button', { class: 'opt danger', style: 'margin-top:0', onclick: () => this.remove(s), 'aria-label': 'eliminar bloque', title: 'eliminar bloque' }, '✕'))),
      h('div', { class: 'chips' }, ...s.targets.map(t => h('span', { class: 'chip on' }, TARGETS.find(x => x.id === t)?.name ?? t))),
      h('pre', { class: 'cmd-pre' }, cmds.slice(0, 6).map(l => l.split(' // ')[0]).join('\n') + (cmds.length > 6 ? `\n… (+${cmds.length - 6})` : '')));
  }

  private open(s: UserCommandSet | null): void {
    this.importing = false;
    this.message = '';
    this.draft = s
      ? { id: s.id, title: s.title, category: s.category, targets: [...s.targets], text: s.lines.join('\n') }
      : { id: null, title: '', category: 'Mis comandos', targets: ['router'], text: '' };
    this.render();
    this.host.querySelector<HTMLInputElement>('.cmd-title')?.focus();
  }

  private remove(s: UserCommandSet): void {
    if (!confirm(`¿Eliminar el bloque "${s.title}"? No se puede deshacer.`)) return;
    if (this.draft?.id === s.id) this.draft = null;
    this.commit(this.sets.filter(x => x.id !== s.id), '✓ bloque eliminado');
  }

  private editor(): HTMLElement {
    const d = this.draft as Draft;
    const title = h('input', { type: 'text', class: 'cmd-title', 'aria-label': 'título del bloque', value: d.title, maxlength: 60, placeholder: 'título (ej. VLANs del laboratorio 3)' });
    title.addEventListener('input', () => (d.title = title.value));
    const cats = [...new Set(['Mis comandos', ...this.sets.map(s => s.category)])];
    const cat = h('input', { type: 'text', 'aria-label': 'tema del bloque', value: d.category, maxlength: 30, list: 'cmd-cats', placeholder: 'tema' });
    cat.addEventListener('input', () => (d.category = cat.value));
    const area = h('textarea', { class: 'cmd-text', 'aria-label': 'comandos, uno por línea', spellcheck: 'false', placeholder: 'Un comando por línea, por ejemplo:\ninterface g0/0\nip address 192.168.1.1 255.255.255.0 // IP del gateway\nno shutdown\nshow ip interface brief' });
    area.value = d.text;
    const preview = h('div', { class: 'cmd-preview' });
    const paint = () => {
      clear(preview);
      const lines = d.text.split('\n').map(l => l.trim()).filter(Boolean);
      const cli = d.targets.some(t => TARGETS.find(x => x.id === t)?.kind === 'cli');
      if (!lines.length) return;
      if (cli) {
        const { lines: norm, added } = normalizeCli(lines);
        preview.append(h('div', { class: 'sub small' }, added.length
          ? `En la CLI se agregará automáticamente: ${added.join(' y ')} (los bloques empiezan y terminan en modo #).`
          : `${norm.length} comandos listos para la CLI.`));
      } else preview.append(h('div', { class: 'sub small' }, `${lines.length} pasos listos.`));
      const withDesc = lines.filter(l => l.includes(' // ')).length;
      preview.append(h('div', { class: 'sub small' }, withDesc ? `${withDesc} con descripción propia (se muestra como pista en modo escenario).` : 'Tip: agrega " // descripción" al final de una línea para que el modo escenario te muestre esa pista.'));
    };
    area.addEventListener('input', () => {
      d.text = area.value;
      paint();
    });
    paint();

    const save = () => {
      const lines = d.text.split('\n').map(l => l.trim()).filter(Boolean);
      if (!lines.length) {
        this.message = '✖ escribe al menos un comando';
        return this.render();
      }
      if (!d.targets.length) {
        this.message = '✖ elige al menos un tipo de dispositivo';
        return this.render();
      }
      const set: UserCommandSet = { id: d.id ?? newSetId(), title: d.title.trim() || 'Mis comandos', category: d.category.trim() || 'Mis comandos', targets: d.targets, lines };
      const exists = this.sets.some(s => s.id === set.id);
      this.draft = null;
      this.commit(exists ? this.sets.map(s => (s.id === set.id ? set : s)) : [...this.sets, set], `✓ "${set.title}" guardado`);
    };

    return h('div', { class: 'editor' },
      h('div', { class: 'setting-title' }, d.id ? 'editar bloque' : 'nuevo bloque'),
      h('div', { class: 'editor-row', style: 'margin:10px 0' }, title, cat, h('datalist', { id: 'cmd-cats' }, ...cats.map(c => h('option', { value: c })))),
      h('div', { class: 'sub small' }, 'dispositivos donde aparece'),
      h('div', { class: 'chips', style: 'margin:6px 0 12px' }, ...TARGETS.map(t => h('button', {
        class: `chip ${d.targets.includes(t.id) ? 'on' : ''}`,
        onclick: () => {
          d.targets = d.targets.includes(t.id) ? d.targets.filter(x => x !== t.id) : [...d.targets, t.id];
          this.render();
        }
      }, t.name))),
      area,
      preview,
      h('p', { class: 'sub small' }, 'Variables opcionales (se reemplazan por la interfaz real de cada modelo): {LAN} {LAN2} {SER} {ACC} {RANGE} {UP} {UPRANGE} {ROUTED} {HOST}. Si un modelo no tiene esa interfaz, el bloque no aparece en él.'),
      h('div', { class: 'editor-row', style: 'margin-top:10px' },
        h('button', { class: 'opt on', onclick: save }, '✓ guardar'),
        h('button', { class: 'opt', onclick: () => { this.draft = null; this.render(); } }, '✕ cancelar')));
  }

  private importBox(): HTMLElement {
    const area = h('textarea', { class: 'cmd-text', 'aria-label': 'código para importar', placeholder: 'Pega aquí el código copiado con "⧉ copiar todo"' });
    return h('div', { class: 'editor' },
      h('div', { class: 'setting-title' }, 'importar bloques'),
      h('div', { class: 'sub small' }, 'Para compartir tus comandos con compañeros: uno usa "⧉ copiar todo" y el otro lo pega aquí.'),
      area,
      h('div', { class: 'editor-row', style: 'margin-top:8px' },
        h('button', { class: 'opt on', onclick: () => {
          const sets = parseSets(area.value);
          if (!sets) {
            this.message = '✖ código no válido';
            return this.render();
          }
          this.importing = false;
          this.commit([...this.sets, ...sets], `✓ ${sets.length} bloque(s) importado(s)`);
        } }, '⇩ importar'),
        h('button', { class: 'opt', onclick: () => { this.importing = false; this.render(); } }, 'cancelar')));
  }

  private async copyAll(): Promise<void> {
    const code = JSON.stringify(this.sets.map(({ title, category, targets, lines }) => ({ title, category, targets, lines })));
    try {
      await navigator.clipboard.writeText(code);
      this.message = '✓ copiado al portapapeles';
    } catch {
      this.message = code;
    }
    this.render();
  }
}

function parseSets(code: string): UserCommandSet[] | null {
  if (code.length > 2_000_000) return null;
  try {
    const sets = sanitizeCommandSets(JSON.parse(code), false);
    return sets.length ? sets : null;
  } catch {
    return null;
  }
}
