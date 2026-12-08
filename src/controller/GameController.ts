import type { Device } from '../model/devices/catalog';
import { EngineFactory } from '../model/cli/EngineFactory';
import { LineSource } from '../model/game/LineSource';
import { createMode, ModeId } from '../model/game/modes';
import { TestResult, TypingSession } from '../model/game/TypingSession';
import { TestView } from '../view/TestView';
import { Sound } from '../services/SoundService';
import type { LevelFilter } from '../model/content/types';

export interface GameConfig {
  device: Device;
  categories: string[];
  level: LevelFilter;
  mode: ModeId;
  amount: number;
  showDescription: boolean;
  variety: boolean;
}

export class GameController {
  private session!: TypingSession;
  private view!: TestView;
  private timer = 0;
  private disposers: (() => void)[] = [];

  constructor(private readonly host: HTMLElement, private readonly config: GameConfig, private readonly onFinish: (r: TestResult) => void, private readonly onMenu: () => void) {
    this.start();
  }

  /** Hay una partida empezada y sin terminar. */
  get inProgress(): boolean {
    return this.session.started && !this.session.isFinished;
  }

  focus(): void {
    this.view.terminal.focus();
  }

  private start(): void {
    const { device, categories, level, mode, amount, showDescription, variety } = this.config;
    const engine = EngineFactory.create(device);
    const source = new LineSource(device, categories, level, variety);
    this.session = new TypingSession(createMode(mode, amount), source, engine, { deviceId: device.id, deviceName: device.name });
    this.view = new TestView(this.host, this.session, device, level, showDescription, () => this.restart(), () => this.exit());
    this.view.terminal.banner(this.bannerFor(device));
    this.view.render();
    this.bind();
    this.view.terminal.focus();
  }

  private bannerFor(d: Device): string[] {
    if (d.profile.startsWith('asa')) return [`Cisco Adaptive Security Appliance · ${d.name}`, 'Type help or \'?\' for a list of available commands.'];
    if (d.interaction === 'cli') return [`Cisco IOS · ${d.name} (${d.family})`, 'Press RETURN to get started!'];
    if (d.interaction === 'mixed') return ['Cisco Packet Tracer PC Command Line 1.0', `${d.name}: Desktop / Config / Services`];
    return [`${d.name} · configuración por interfaz gráfica`, 'Escribe cada ruta y valor tal como aparece en Packet Tracer.'];
  }

  private bind(): void {
    const s = this.session;
    const v = this.view;
    const term = v.terminal.term;

    this.disposers.push(s.bus.on('change', () => v.render()));
    this.disposers.push(s.bus.on('submit', o => {
      Sound.play(o.ok ? 'enter' : 'error');
      if (o.ok) v.terminal.commit(o.prompt, o.typed, o.output);
      else v.terminal.error(o.prompt, o.typed, o.errorPos, s.current.kind);
    }));
    this.disposers.push(s.bus.on('finish', r => {
      Sound.play('finish');
      this.stopTimer();
      setTimeout(() => this.onFinish(r), 250);
    }));
    this.disposers.push(s.bus.on('start', () => {
      this.timer = window.setInterval(() => {
        s.tick();
        v.render();
      }, 200);
    }));

    term.attachCustomKeyEventHandler(e => {
      if (e.type === 'keydown' && e.key === 'Escape') {
        e.preventDefault();
        this.restart();
        return false;
      }
      if (e.type === 'keydown' && e.key === 'Backspace' && (e.ctrlKey || e.altKey)) {
        e.preventDefault();
        Sound.play('back');
        s.deleteWord();
        return false;
      }
      return true;
    });

    const data = term.onData(d => {
      if (s.isFinished) return;
      if (d === '\r') return s.submit();
      if (d === '\x7f' || d === '\b' || d === '\x17') Sound.play('back');
      if (d === '\x7f' || d === '\b') return s.backspace();
      if (d === '\x17') return s.deleteWord();
      if (d === '\t') {
        Sound.play('key');
        s.tab();
        return;
      }
      if (d === '?' && s.mode.tolerant) {
        v.terminal.hint(s.hint());
        v.render();
        return;
      }
      if (d.startsWith('\x1b') || d.length !== 1 || d < ' ') return;
      Sound.play(d === ' ' ? 'space' : 'key');
      s.input(d);
    });
    this.disposers.push(() => data.dispose());
  }

  private stopTimer(): void {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
  }

  restart(): void {
    this.dispose();
    this.start();
  }

  private exit(): void {
    this.dispose();
    this.onMenu();
  }

  dispose(): void {
    this.stopTimer();
    this.disposers.forEach(d => d());
    this.disposers = [];
    this.session?.dispose();
    this.view?.dispose();
  }
}
