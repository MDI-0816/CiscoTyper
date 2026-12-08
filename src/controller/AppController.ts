import { StorageService, Settings } from '../services/StorageService';
import { MenuState, MenuView, StartRequest } from '../view/MenuView';
import { ResultView } from '../view/ResultView';
import { HistoryView } from '../view/HistoryView';
import { SettingsView } from '../view/SettingsView';
import { CommandsView } from '../view/CommandsView';
import { HelpView, showWelcome } from '../view/HelpView';
import { ContentRepository } from '../model/content/ContentRepository';
import { TARGETS, type UserCommandSet } from '../model/content/userCommands';
import { DEVICES } from '../model/devices/catalog';
import { toast } from '../core/ErrorGuard';
import { Sound } from '../services/SoundService';
import { DEFAULT_SETTINGS } from '../services/StorageService';
import { GameController } from './GameController';
import { clear, h } from '../view/dom';
import type { TestResult } from '../model/game/TypingSession';
import { allThemes, applyAppearance, RAINBOW } from '../view/themes';

const RAINBOW_DEFS = `<defs><linearGradient id="rainbow-stroke" x1="0" y1="0" x2="0" y2="1">${RAINBOW.map((c, i) => `<stop offset="${(i / RAINBOW.length).toFixed(3)}" stop-color="${c}"/><stop offset="${((i + 1) / RAINBOW.length).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
const PLANE_SVG = '<svg viewBox="200 210 630 620" width="30" height="30">' + RAINBOW_DEFS + '<g fill="none" stroke="currentColor" stroke-width="44" stroke-linejoin="round" stroke-linecap="round"><path d="M800 236 L226 492 L428 598 Z"/><path d="M800 236 L428 598 L462 806 L536 676 Z"/><path d="M800 236 L536 676 L700 772 Z"/></g></svg>';

type Route = 'menu' | 'test' | 'result' | 'history' | 'commands' | 'settings' | 'help';

/** Orden de los atajos Ctrl/⌘ + 1…5. */
const NAV_ROUTES: Route[] = ['menu', 'history', 'commands', 'settings', 'help'];

export class AppController {
  private readonly storage = new StorageService();
  private settings!: Settings;
  private userSets: UserCommandSet[] = [];
  private route: Route = 'menu';
  private game: GameController | null = null;
  private lastRequest: StartRequest | null = null;
  private menuState: MenuState = { category: 'all', deviceId: null, search: '', categories: [], level: 'todas', mode: 'time', amount: 30, layout: 'grid' };
  private menu: MenuView | null = null;
  private readonly view: HTMLElement;
  private readonly nav: HTMLElement;

  constructor(root: HTMLElement) {
    this.nav = h('nav', { class: 'nav' });
    this.view = h('main', { class: 'view', id: 'main', tabindex: '-1' });
    this.nav.setAttribute('aria-label', 'navegación principal');
    clear(root);
    root.append(
      h('header', { class: 'top' },
        h('button', { class: 'logo', 'aria-label': 'CiscoTyper, ir al menú', onclick: () => this.leaveTo('menu') },
          h('span', { class: 'logo-icon', html: PLANE_SVG }),
          h('span', { class: 'logo-sub' }, 'cisco'), h('span', { class: 'logo-main' }, 'typer')),
        this.nav),
      h('a', { class: 'skip', href: '#main' }, 'saltar al contenido'),
      this.view,
      h('footer', { class: 'foot' }, 'CiscoTyper · práctica de comandos de Cisco Packet Tracer · inspirado en monkeytype y 10fastfingers'));
    window.addEventListener('keydown', e => this.globalKey(e));
    this.watchScroll();
  }

  async init(): Promise<void> {
    if (window.api?.platform === 'darwin') document.body.classList.add('mac');
    this.settings = await this.storage.loadSettings();
    this.userSets = await this.storage.loadUserCommands();
    ContentRepository.setUserCommands(this.userSets);
    if (this.settings.randomTheme) {
      const list = allThemes(this.settings).filter(t => t.id !== this.settings.theme);
      if (list.length) {
        this.settings = { ...this.settings, theme: list[Math.floor(Math.random() * list.length)].id };
        this.storage.saveSettings(this.settings);
      }
    }
    this.menuState = { ...this.menuState, level: this.settings.level, mode: this.settings.mode, amount: this.settings.amount, layout: this.settings.layout };
    this.applyTheme();
    await this.go('menu');
    if (!this.settings.welcomed) this.welcome();
  }

  private welcome(): void {
    showWelcome(goHelp => {
      if (!this.settings.welcomed) {
        this.settings = { ...this.settings, welcomed: true };
        this.storage.saveSettings(this.settings);
      }
      if (goHelp) void this.go('help');
    });
  }

  /** Pide confirmación antes de abandonar una partida en curso. */
  private leaveTo(route: Route): void {
    if (this.route === 'test' && this.game?.inProgress && !confirm('¿Salir de la partida en curso? Se perderá el progreso.')) {
      this.game.focus();
      return;
    }
    void this.go(route);
  }

  private applyTheme(): void {
    applyAppearance(this.settings);
    Sound.configure(this.settings);
  }

  /** Un "tic" suave cada cierto tramo de scroll en cualquier lista o en la página (con límite de frecuencia). */
  private watchScroll(): void {
    const lastPos = new WeakMap<object, number>();
    const STEP = 90;
    document.addEventListener('scroll', e => {
      const t = e.target;
      const el = t instanceof Element ? t : document.scrollingElement;
      if (!el || el.closest('.xterm')) return;
      const pos = el.scrollTop;
      const prev = lastPos.get(el) ?? pos;
      if (Math.abs(pos - prev) >= STEP) {
        lastPos.set(el, pos);
        Sound.play('scroll');
      } else if (!lastPos.has(el)) lastPos.set(el, pos);
    }, { capture: true, passive: true });
  }

  private renderNav(): void {
    clear(this.nav);
    const mod = window.api?.platform === 'darwin' ? '⌘' : 'Ctrl+';
    const item = (r: Route, label: string, name: string) => {
      const active = this.route === r || (r === 'menu' && (this.route === 'test' || this.route === 'result'));
      const key = NAV_ROUTES.indexOf(r) + 1;
      return h('button', { class: `nav-item ${active ? 'active' : ''}`, 'aria-current': active ? 'page' : undefined, title: `${name} (${mod}${key})`, 'aria-label': name, onclick: () => this.leaveTo(r) }, label);
    };
    this.nav.append(item('menu', '⌨ jugar', 'jugar'), item('history', '♛ historial', 'historial'), item('commands', '✎ mis comandos', 'mis comandos'), item('settings', '⚙ ajustes', 'ajustes'), item('help', '? ayuda', 'ayuda'));
    if (window.api) this.nav.append(h('button', { class: 'nav-item', title: 'cerrar la aplicación', 'aria-label': 'salir', onclick: () => { if (!(this.route === 'test' && this.game?.inProgress) || confirm('¿Salir de CiscoTyper? La partida en curso se perderá.')) window.api?.quit(); } }, '⏻ salir'));
  }

  /** Navega a una pantalla; si algo falla al dibujarla, vuelve al menú en vez de quedar en blanco. */
  private async go(route: Route): Promise<void> {
    try {
      await this.render(route);
    } catch (err) {
      console.error(err);
      toast('No se pudo abrir esa pantalla; volviste al menú.');
      if (route !== 'menu') {
        await this.render('menu').catch(e => console.error(e));
      }
    }
  }

  private async render(route: Route): Promise<void> {
    this.menu?.dispose();
    this.menu = null;
    if (this.game) {
      this.game.dispose();
      this.game = null;
    }
    this.route = route;
    this.renderNav();
    if (route === 'menu') {
      this.menu = new MenuView(this.view, this.menuState, r => this.startGame(r), s => this.saveMenuState(s), () => this.go('commands'));
    } else if (route === 'help') {
      new HelpView(this.view, () => this.go('menu'), () => this.welcome());
    } else if (route === 'history') {
      new HistoryView(this.view, await this.storage.loadHistory(), async () => {
        await this.storage.clearHistory();
        this.go('history');
      });
    } else if (route === 'commands') {
      new CommandsView(this.view, this.userSets, sets => this.saveUserSets(sets), set => this.practice(set));
    } else if (route === 'settings') {
      new SettingsView(this.view, this.settings, s => this.updateSettings(s), {
        exportData: () => this.storage.exportAll(),
        clearHistory: () => this.storage.clearHistory(),
        wipeAll: () => this.wipeAll(),
        importData: async text => {
          this.settings = await this.storage.importAll(text);
        },
        historyCsv: () => this.storage.historyCsv(),
        saveFile: (name, text, mime) => StorageService.saveFile(name, text, mime)
      });
    }
  }

  private saveUserSets(sets: UserCommandSet[]): void {
    this.userSets = sets;
    ContentRepository.setUserCommands(sets);
    this.storage.saveUserCommands(sets);
  }

  /** Practica un bloque propio en el primer dispositivo que coincida con sus destinos. */
  private practice(set: UserCommandSet): void {
    const repo = new ContentRepository();
    const preferred = ['2911', '2960', '3560-24PS', 'ASA 5506-X', 'PC-PT', 'PC'];
    const profiles = set.targets.flatMap(t => TARGETS.find(x => x.id === t)?.profiles ?? []);
    const candidates = DEVICES.filter(d => profiles.includes(d.profile) && repo.blocksFor(d, 'propios').some(b => b.category === set.category));
    const device = candidates.find(d => preferred.includes(d.name)) ?? candidates[0];
    if (!device) {
      toast('Ningún dispositivo coincide con ese bloque (revisa las variables como {SER} o {ACC}).');
      return;
    }
    const blocked = this.menuState.mode === 'scenario' && device.interaction !== 'cli' && device.interaction !== 'mixed';
    const mode = blocked ? 'time' : this.menuState.mode;
    const amount = blocked ? 30 : this.menuState.amount;
    this.menuState = { ...this.menuState, deviceId: device.id, level: 'propios', categories: [set.category], mode, amount };
    this.startGame({ device, categories: [set.category], level: 'propios', mode, amount });
  }

  private saveMenuState(s: MenuState): void {
    this.menuState = s;
    if (s.level !== this.settings.level || s.mode !== this.settings.mode || s.amount !== this.settings.amount || s.layout !== this.settings.layout) {
      this.settings = { ...this.settings, level: s.level, mode: s.mode, amount: s.amount, layout: s.layout };
      this.storage.saveSettings(this.settings);
    }
  }

  private updateSettings(s: Settings): void {
    this.settings = s;
    this.applyTheme();
    this.storage.saveSettings(s);
  }

  private async wipeAll(): Promise<boolean> {
    const ok = await this.storage.wipeAll();
    if (ok) {
      this.settings = { ...DEFAULT_SETTINGS };
      this.userSets = [];
      ContentRepository.setUserCommands([]);
      this.menuState = { ...this.menuState, deviceId: null, categories: [], level: 'todas', mode: 'time', amount: 30, layout: 'grid' };
      this.applyTheme();
    }
    return ok;
  }

  private startGame(r: StartRequest): void {
    this.menu?.dispose();
    this.menu = null;
    this.lastRequest = r;
    if (this.game) this.game.dispose();
    this.game = null;
    this.route = 'test';
    this.renderNav();
    try {
      this.game = new GameController(this.view, { ...r, showDescription: this.settings.showDescription, variety: this.settings.variety }, res => this.showResult(res), () => this.go('menu'));
    } catch (err) {
      console.error(err);
      this.game?.dispose();
      this.game = null;
      this.lastRequest = null;
      toast(err instanceof Error && err.message.startsWith('No hay comandos') ? `${err.message}. Prueba otro nivel o tema.` : 'No se pudo iniciar la partida; volviste al menú.');
      void this.go('menu');
    }
  }

  private async showResult(r: TestResult): Promise<void> {
    if (this.game) {
      this.game.dispose();
      this.game = null;
    }
    let isBest = false;
    try {
      isBest = (await this.storage.addResult(r)).isBest;
    } catch (err) {
      console.error(err);
      toast('No se pudo guardar este resultado en el historial.');
    }
    this.route = 'result';
    this.renderNav();
    try {
      new ResultView(this.view, r, isBest, {
        next: () => this.lastRequest && this.startGame(this.lastRequest),
        repeat: () => this.lastRequest && this.startGame(this.lastRequest),
        menu: () => this.go('menu')
      });
    } catch (err) {
      console.error(err);
      toast('No se pudo mostrar el resultado; volviste al menú.');
      void this.go('menu');
    }
  }

  private globalKey(e: KeyboardEvent): void {
    if (document.querySelector('.welcome-back')) return;
    const n = Number(e.key);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && n >= 1 && n <= NAV_ROUTES.length) {
      e.preventDefault();
      this.leaveTo(NAV_ROUTES[n - 1]);
      return;
    }
    if (e.key === 'F1') {
      e.preventDefault();
      this.leaveTo('help');
      return;
    }
    if (this.route !== 'result') return;
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      if (this.lastRequest) this.startGame(this.lastRequest);
    } else if (e.key === 'Escape') {
      this.go('menu');
    }
  }
}
