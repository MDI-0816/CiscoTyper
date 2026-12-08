import type { Device } from '../model/devices/catalog';
import type { TypingSession } from '../model/game/TypingSession';
import { describe } from '../model/content/describe';
import { clear, h } from './dom';
import { TerminalView } from './TerminalView';
import { LEVELS, type LevelFilter } from '../model/content/types';

export class TestView {
  readonly terminal: TerminalView;
  private readonly lineEl: HTMLElement;
  private readonly descEl: HTMLElement;
  private readonly nextEl: HTMLElement;
  private readonly blockEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly wpmEl: HTMLElement;
  private readonly accEl: HTMLElement;
  private readonly root: HTMLElement;

  constructor(host: HTMLElement, private readonly session: TypingSession, device: Device, level: LevelFilter, private readonly showDescription: boolean, onRestart: () => void, onMenu: () => void) {
    clear(host);
    this.timerEl = h('div', { class: 'timer' }, session.progress);
    this.wpmEl = h('div', { class: 'live-stat', 'aria-label': 'palabras por minuto' }, '0');
    this.accEl = h('div', { class: 'live-stat' }, '100%');
    this.blockEl = h('div', { class: 'block-title' });
    this.lineEl = h('div', { class: 'line' });
    this.descEl = h('div', { class: 'desc', 'aria-live': 'polite' });
    this.nextEl = h('div', { class: 'next' });
    const termHost = h('div', { class: 'term' });

    this.root = h('div', { class: 'test' },
      h('div', { class: 'test-bar' },
        h('div', { class: 'test-info' },
          h('span', { class: 'pill' }, device.name),
          h('span', { class: 'pill dim' }, session.mode.label),
          level !== 'todas' ? h('span', { class: `pill dim lvl-${level}` }, `nivel ${LEVELS.find(l => l.id === level)?.name}`) : null,
          session.mode.tolerant ? h('span', { class: 'pill dim' }, 'abreviaturas ✓') : null),
        h('div', { class: 'test-actions' },
          h('button', { class: 'link', onclick: onRestart, title: 'esc' }, '↻ reiniciar'),
          h('button', { class: 'link', onclick: onMenu }, '☰ menú'))),
      h('div', { class: 'live' }, this.timerEl,
        h('div', { class: 'live-group' }, h('span', { class: 'live-label' }, 'wpm'), this.wpmEl),
        h('div', { class: 'live-group' }, h('span', { class: 'live-label' }, 'acc'), this.accEl)),
      h('div', { class: 'words' }, this.blockEl, this.lineEl, this.descEl, this.nextEl),
      termHost,
      h('div', { class: 'hint-bar' },
        h('kbd', {}, 'enter'), ' ejecutar  ', h('kbd', {}, 'esc'), ' reiniciar  ', h('kbd', {}, 'ctrl+⌫'), ' borrar palabra',
        session.mode.tolerant ? [' ', h('kbd', {}, 'tab'), ' autocompletar  ', h('kbd', {}, '?'), ' ver respuesta'] : null));

    host.append(this.root);
    this.terminal = new TerminalView(termHost);
  }

  render(): void {
    const s = this.session;
    const cur = s.current;
    if (!cur) return;
    this.timerEl.textContent = s.progress;
    this.timerEl.classList.toggle('running', s.started);
    this.wpmEl.textContent = String(s.liveWpm());
    this.accEl.textContent = `${s.liveAccuracy()}%`;
    this.blockEl.textContent = `${cur.category} · ${cur.blockTitle}`;
    this.blockEl.classList.toggle('problem', cur.blockTitle.startsWith('Problema:'));

    clear(this.lineEl);
    this.lineEl.append(h('span', { class: 'prompt' }, s.prompt()));
    const typed = s.typed;
    if (s.mode.hideCommand) {
      for (const ch of typed) this.lineEl.append(h('span', { class: 'ch typed' }, ch === ' ' ? ' ' : ch));
      this.lineEl.append(h('span', { class: 'caret' }));
      const shape = cur.text.split(' ').map(t => '·'.repeat(Math.min(t.length, 3))).join(' ');
      if (!typed) this.lineEl.append(h('span', { class: 'ch ghost' }, shape));
    } else {
      const exp = cur.text;
      const max = Math.max(exp.length, typed.length);
      for (let i = 0; i <= max; i++) {
        if (i === typed.length) this.lineEl.append(h('span', { class: 'caret' }));
        if (i >= max) break;
        const e = exp[i];
        const t = typed[i];
        let cls = 'ch';
        if (t === undefined) cls += ' untyped';
        else if (e === undefined) cls += ' extra';
        else cls += t === e ? ' correct' : ' incorrect';
        const shown = e ?? t;
        this.lineEl.append(h('span', { class: cls }, shown === ' ' ? ' ' : shown));
      }
    }

    const showDesc = s.mode.hideCommand || this.showDescription;
    this.descEl.textContent = showDesc ? cur.desc ?? describe(cur.text) : '';
    this.descEl.classList.toggle('task', s.mode.hideCommand);

    clear(this.nextEl);
    if (!s.mode.hideCommand) {
      for (const l of s.upcoming) this.nextEl.append(h('div', { class: 'next-line' }, l.text));
    } else {
      this.nextEl.append(h('div', { class: 'next-line' }, `${s.index + 1} de ${s.lines.length}`));
    }
    this.terminal.drawInput(s.prompt(), typed, s.mode.hideCommand ? null : cur.text);
  }

  dispose(): void {
    this.terminal.dispose();
  }
}
