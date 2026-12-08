import { CATEGORIES, DEVICES, Device, devicesByCategory, CategoryId } from '../model/devices/catalog';
import { ContentRepository } from '../model/content/ContentRepository';
import { MODE_OPTIONS, ModeId } from '../model/game/modes';
import { LEVELS, type LevelFilter } from '../model/content/types';
import { clear, h } from './dom';
import { WheelView } from './WheelView';


/** Avión de papel del logo (constante propia, no datos del usuario). */
const PLANE = '<svg viewBox="200 210 630 620"><g fill="none" stroke="currentColor" stroke-width="44" stroke-linejoin="round" stroke-linecap="round"><path d="M800 236 L226 492 L428 598 Z"/><path d="M800 236 L428 598 L462 806 L536 676 Z"/><path d="M800 236 L536 676 L700 772 Z"/></g></svg>';

export interface StartRequest {
  device: Device;
  categories: string[];
  level: LevelFilter;
  mode: ModeId;
  amount: number;
}

export type MenuLayout = 'grid' | 'list' | 'wheel';

export interface MenuState {
  category: CategoryId | 'all';
  deviceId: string | null;
  search: string;
  categories: string[];
  level: LevelFilter;
  mode: ModeId;
  amount: number;
  layout: MenuLayout;
}

export const BADGE: Record<Device['interaction'], string> = { cli: 'CLI', gui: 'GUI', mixed: 'CLI + GUI', none: 'Físico' };
const MODE_NAMES: Record<ModeId, string> = { time: 'tiempo', commands: 'comandos', scenario: 'escenario' };
const LAYOUTS: { id: MenuLayout; icon: string; title: string }[] = [
  { id: 'grid', icon: '▦', title: 'cuadrícula' },
  { id: 'list', icon: '☰', title: 'lista' },
  { id: 'wheel', icon: '◐', title: 'rueda' }
];

export class MenuView {
  private readonly repo = new ContentRepository();
  private wheel: WheelView | null = null;
  private detailHost: HTMLElement | null = null;
  private readonly keyHandler = (e: KeyboardEvent) => this.onKey(e);

  constructor(private readonly root: HTMLElement, private state: MenuState, private readonly onStart: (r: StartRequest) => void, private readonly onState: (s: MenuState) => void, private readonly onCommands: () => void = () => undefined) {
    window.addEventListener('keydown', this.keyHandler);
    this.render();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.keyHandler);
    this.wheel?.dispose();
    this.wheel = null;
  }

  private set(patch: Partial<MenuState>): void {
    this.state = { ...this.state, ...patch };
    this.onState(this.state);
    this.render();
  }

  private visibleDevices(): Device[] {
    const base = this.state.category === 'all' ? DEVICES : devicesByCategory(this.state.category);
    const q = this.state.search.trim().toLowerCase();
    return q ? base.filter(d => `${d.name} ${d.family}`.toLowerCase().includes(q)) : base;
  }

  private selectDevice(d: Device): void {
    const blocked = this.state.mode === 'scenario' && d.interaction !== 'cli' && d.interaction !== 'mixed';
    this.set({ deviceId: d.id, categories: [], mode: blocked ? 'time' : this.state.mode, amount: blocked ? 30 : this.state.amount });
  }

  private startSelected(): void {
    const d = DEVICES.find(x => x.id === this.state.deviceId);
    if (d) this.onStart({ device: d, categories: this.state.categories, level: this.state.level, mode: this.state.mode, amount: this.state.amount });
  }

  private layoutSwitch(): HTMLElement {
    return h('div', { class: 'layout-switch' }, ...LAYOUTS.map(l =>
      h('button', { class: `opt ${this.state.layout === l.id ? 'on' : ''}`, title: l.title, onclick: () => this.set({ layout: l.id }) }, `${l.icon} ${l.title}`)));
  }

  private searchBox(onInput: () => void): HTMLInputElement {
    const search = h('input', { class: 'search', type: 'search', 'aria-label': 'buscar dispositivo', placeholder: 'buscar dispositivo… (2960, ASA, ISR)', value: this.state.search }) as HTMLInputElement;
    search.addEventListener('input', () => {
      this.state = { ...this.state, search: search.value };
      this.onState(this.state);
      onInput();
    });
    search.addEventListener('keydown', e => e.stopPropagation());
    return search;
  }

  render(): void {
    this.wheel?.dispose();
    this.wheel = null;
    clear(this.root);
    if (this.state.layout === 'wheel') return this.renderWheel();
    const selected = DEVICES.find(d => d.id === this.state.deviceId) ?? null;
    const sidebar = h('aside', { class: 'sidebar' },
      h('div', { class: 'side-title' }, 'categorías'),
      h('button', { class: `side-item ${this.state.category === 'all' ? 'active' : ''}`, onclick: () => this.set({ category: 'all' }) },
        h('span', { class: 'tag' }, '∗'), 'Todos', h('span', { class: 'count' }, String(DEVICES.length))),
      ...CATEGORIES.map(c => h('button', { class: `side-item ${this.state.category === c.id ? 'active' : ''}`, onclick: () => this.set({ category: c.id }) },
        h('span', { class: 'tag' }, c.short), c.name, h('span', { class: 'count' }, String(devicesByCategory(c.id).length)))));

    const body = () => (this.state.layout === 'list' ? this.list() : this.grid());
    const search = this.searchBox(() => {
      const el = this.root.querySelector('.devices');
      if (el) el.replaceWith(body());
    });
    const main = h('section', { class: 'catalog' }, h('div', { class: 'catalog-head' }, search, this.layoutSwitch()), body());
    const panel = selected ? this.detail(selected) : this.emptyDetail();
    this.root.append(h('div', { class: 'menu' }, sidebar, main, panel));
  }

  private emptyDetail(): HTMLElement {
    return h('section', { class: 'detail empty' },
      h('div', { class: 'empty-art', 'aria-hidden': 'true', html: PLANE }),
      h('p', {}, 'Elige un dispositivo de Packet Tracer para practicar sus comandos.'),
      h('p', { class: 'sub' }, `${ContentRepository.totalLines} comandos y pasos de configuración en ${DEVICES.length} dispositivos.`));
  }

  private grid(): HTMLElement {
    return h('div', { class: 'grid devices' }, ...this.visibleDevices().map(d => {
      const cat = CATEGORIES.find(c => c.id === d.category)!;
      return h('button', { class: `card ${d.id === this.state.deviceId ? 'active' : ''}`, onclick: () => this.selectDevice(d), ondblclick: () => this.startSelected() },
        h('div', { class: 'card-top' }, h('span', { class: 'tag' }, cat.short), h('span', { class: `badge b-${d.interaction}` }, BADGE[d.interaction])),
        h('div', { class: 'card-name' }, d.name),
        h('div', { class: 'card-family' }, d.family),
        d.version ? h('div', { class: 'card-version' }, d.version) : null);
    }));
  }

  private list(): HTMLElement {
    const rows = this.visibleDevices().map(d => {
      const cat = CATEGORIES.find(c => c.id === d.category)!;
      const lines = this.repo.blocksFor(d).reduce((n, b) => n + b.lines.length, 0);
      return h('tr', { class: d.id === this.state.deviceId ? 'active' : '', onclick: () => this.selectDevice(d), ondblclick: () => this.startSelected() },
        h('td', {}, h('span', { class: 'tag' }, cat.short)),
        h('td', { class: 'list-name' }, d.name),
        h('td', { class: 'sub' }, d.family),
        h('td', {}, h('span', { class: `badge b-${d.interaction}` }, BADGE[d.interaction])),
        h('td', { class: 'num' }, String(lines)),
        h('td', { class: 'list-version' }, d.version ?? ''));
    });
    return h('div', { class: 'devices list-wrap' },
      h('table', { class: 'device-list' },
        h('tr', {}, h('th', {}, ''), h('th', {}, 'modelo'), h('th', {}, 'familia'), h('th', {}, 'tipo'), h('th', { class: 'num' }, 'líneas'), h('th', {}, '')),
        ...rows));
  }

  private renderWheel(): void {
    const devices = this.visibleDevices();
    if (devices.length && !devices.some(d => d.id === this.state.deviceId)) {
      this.state = { ...this.state, deviceId: devices[0].id };
      this.onState(this.state);
    }
    const chips = h('div', { class: 'wheel-cats' },
      h('button', { class: `chip ${this.state.category === 'all' ? 'on' : ''}`, onclick: () => this.set({ category: 'all' }) }, 'Todos'),
      ...CATEGORIES.map(c => h('button', { class: `chip ${this.state.category === c.id ? 'on' : ''}`, onclick: () => this.set({ category: c.id }) }, c.name.split(' –')[0])));
    const search = this.searchBox(() => {
      const list = this.visibleDevices();
      if (list.length && !list.some(d => d.id === this.state.deviceId)) this.state = { ...this.state, deviceId: list[0].id };
      this.wheel?.setItems(list, this.state.deviceId);
      this.refreshDetail();
    });
    this.detailHost = h('div', { class: 'wheel-detail' });
    const wheelHost = h('div', { class: 'wheel' });
    this.root.append(h('div', { class: 'menu-wheel' },
      h('div', { class: 'wheel-head' }, search, this.layoutSwitch()),
      chips,
      h('div', { class: 'wheel-body' }, this.detailHost, wheelHost)));
    this.wheel = new WheelView(wheelHost, devices, this.state.deviceId, d => this.wheelSelect(d), () => this.startSelected());
    this.refreshDetail();
  }

  private wheelSelect(d: Device): void {
    const blocked = this.state.mode === 'scenario' && d.interaction !== 'cli' && d.interaction !== 'mixed';
    this.state = { ...this.state, deviceId: d.id, categories: [], mode: blocked ? 'time' : this.state.mode, amount: blocked ? 30 : this.state.amount };
    this.onState(this.state);
    this.refreshDetail();
  }

  private refreshDetail(): void {
    if (!this.detailHost) return;
    clear(this.detailHost);
    const d = DEVICES.find(x => x.id === this.state.deviceId);
    this.detailHost.append(d ? this.detail(d, true) : this.emptyDetail());
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.root.isConnected || this.state.layout !== 'wheel' || !this.wheel) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.wheel.move(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      this.wheel.move(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      this.startSelected();
    }
  }

  private detail(d: Device, inWheel = false): HTMLElement {
    const cats = this.repo.categoriesFor(d, this.state.level);
    const byLevel = this.repo.linesByLevel(d);
    const lines = byLevel.todas;
    const scenarioOk = d.interaction === 'cli' || d.interaction === 'mixed';
    const modes = (Object.keys(MODE_OPTIONS) as ModeId[]).filter(m => m !== 'scenario' || scenarioOk);
    const patch = (p: Partial<MenuState>) => {
      if (inWheel) {
        this.state = { ...this.state, ...p };
        this.onState(this.state);
        this.refreshDetail();
      } else this.set(p);
    };
    const toggleCat = (c: string) => {
      const set = new Set(this.state.categories);
      if (set.has(c)) set.delete(c);
      else set.add(c);
      patch({ categories: [...set] });
    };

    return h('section', { class: 'detail' },
      h('div', { class: 'detail-head' },
        h('h2', {}, d.name),
        h('span', { class: `badge b-${d.interaction}` }, BADGE[d.interaction])),
      h('div', { class: 'sub' }, `${d.family} · ${lines} líneas de práctica`),
      d.version ? h('div', { class: 'warn' }, `Disponible ${d.version}`) : null,
      h('div', { class: 'section-title' }, 'particularidades en packet tracer'),
      h('ul', { class: 'quirks' }, ...d.quirks.map(q => h('li', {}, q))),
      h('div', { class: 'section-title' }, 'nivel de configuración'),
      h('div', { class: 'group levels' }, ...LEVELS.map(l => h('button', {
        class: `opt lvl lvl-${l.id} ${this.state.level === l.id ? 'on' : ''}`,
        disabled: byLevel[l.id] === 0,
        title: l.help,
        onclick: () => patch({ level: l.id, categories: [] })
      }, `${l.name} `, h('span', { class: 'lvl-count' }, String(byLevel[l.id]))))),
      h('p', { class: 'sub small mode-help' }, LEVELS.find(l => l.id === this.state.level)?.help ?? '',
        byLevel.propios === 0 ? [' ', h('button', { class: 'link', onclick: () => this.onCommands() }, '✎ agregar mis comandos')] : null),
      h('div', { class: 'section-title' }, 'temas', h('span', { class: 'sub small' }, this.state.categories.length ? '' : ' (todos)')),
      h('div', { class: 'chips' }, ...cats.map(c => h('button', { class: `chip ${this.state.categories.includes(c) ? 'on' : ''}`, onclick: () => toggleCat(c) }, c))),
      h('div', { class: 'section-title' }, 'modo'),
      h('div', { class: 'modebar' },
        h('div', { class: 'group' }, ...modes.map(m => h('button', { class: `opt ${this.state.mode === m ? 'on' : ''}`, onclick: () => patch({ mode: m, amount: MODE_OPTIONS[m][1] ?? MODE_OPTIONS[m][0] }) }, MODE_NAMES[m]))),
        h('div', { class: 'sep' }),
        h('div', { class: 'group' }, ...MODE_OPTIONS[this.state.mode].map(a => h('button', { class: `opt ${this.state.amount === a ? 'on' : ''}`, onclick: () => patch({ amount: a }) }, this.state.mode === 'scenario' ? `×${a}` : `${a}`)))),
      h('p', { class: 'sub small mode-help' }, this.modeHelp()),
      h('button', { class: 'start', onclick: () => this.startSelected() }, '▶  empezar'),
      inWheel ? h('p', { class: 'sub small center' }, '↑ ↓ o rueda del mouse para girar · enter para empezar') : null);
  }

  private modeHelp(): string {
    if (this.state.mode === 'time') return 'Escribe tantos comandos como puedas antes de que acabe el tiempo. El comando debe ser exacto.';
    if (this.state.mode === 'commands') return 'Escribe una cantidad fija de comandos lo más rápido posible.';
    return 'Ves solo la tarea: escribes el comando de memoria. Se aceptan abreviaturas Cisco (conf t, int g0/0), Tab autocompleta y ? muestra la respuesta (cuenta como error).';
  }
}
