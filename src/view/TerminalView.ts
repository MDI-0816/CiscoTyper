import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { cssVar } from './dom';
import type { LineKind } from '../model/cli/engines';

const RESET = '\x1b[0m';

function hexToAnsi(hex: string): string {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return '';
  return `\x1b[38;2;${parseInt(m[1], 16)};${parseInt(m[2], 16)};${parseInt(m[3], 16)}m`;
}

export class TerminalView {
  readonly term: Terminal;
  private readonly fit = new FitAddon();
  private readonly onResize = () => this.safeFit();
  private colors = { text: '', sub: '', error: '', main: '' };

  constructor(private readonly host: HTMLElement) {
    this.term = new Terminal({
      fontFamily: cssVar('--term-font') || "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace",
      fontSize: Number(cssVar('--term-size')) || 15,
      lineHeight: 1.25,
      cursorBlink: cssVar('--term-blink') !== '0',
      cursorStyle: (['bar', 'block', 'underline'].includes(cssVar('--term-cursor')) ? cssVar('--term-cursor') : 'bar') as 'bar' | 'block' | 'underline',
      scrollback: 400,
      allowProposedApi: false,
      theme: this.theme()
    });
    this.term.loadAddon(this.fit);
    this.term.open(host);
    this.safeFit();
    window.addEventListener('resize', this.onResize);
  }

  private theme() {
    const bg = cssVar('--term-bg') || cssVar('--sub-alt') || '#2c2e31';
    this.colors = {
      text: hexToAnsi(cssVar('--term-text') || cssVar('--text') || '#d1d0c5'),
      sub: hexToAnsi(cssVar('--sub') || '#646669'),
      error: hexToAnsi(cssVar('--error') || '#ca4754'),
      main: hexToAnsi(cssVar('--term-prompt')) || hexToAnsi(cssVar('--main') || '#e2b714')
    };
    return {
      background: bg,
      foreground: cssVar('--term-text') || cssVar('--text') || '#d1d0c5',
      cursor: cssVar('--caret') || '#e2b714',
      selectionBackground: cssVar('--sub') || '#646669'
    };
  }

  private safeFit(): void {
    try {
      this.fit.fit();
    } catch {
      return;
    }
  }

  focus(): void {
    this.term.focus();
  }

  banner(lines: string[]): void {
    for (const l of lines) this.term.write(`${this.colors.sub}${l}${RESET}\r\n`);
    this.term.write('\r\n');
  }

  drawInput(prompt: string, typed: string, expected: string | null): void {
    let out = '';
    for (let i = 0; i < typed.length; i++) {
      const ok = expected === null || typed[i] === expected[i];
      out += (ok ? this.colors.text : this.colors.error) + typed[i];
    }
    this.term.write(`\r\x1b[2K${this.colors.main}${prompt}${RESET}${out}${RESET}`);
  }

  commit(prompt: string, typed: string, output: string[]): void {
    this.term.write(`\r\x1b[2K${this.colors.main}${prompt}${RESET}${this.colors.text}${typed}${RESET}\r\n`);
    for (const line of output) this.term.write(`${this.colors.sub}${line}${RESET}\r\n`);
  }

  error(prompt: string, typed: string, pos: number, kind: LineKind): void {
    this.term.write(`\r\x1b[2K${this.colors.main}${prompt}${RESET}${this.colors.error}${typed}${RESET}\r\n`);
    if (kind === 'cli') {
      this.term.write(' '.repeat(prompt.length + pos) + `${this.colors.error}^${RESET}\r\n`);
      this.term.write(`${this.colors.error}% Invalid input detected at '^' marker.${RESET}\r\n\r\n`);
    } else if (kind === 'pc') {
      this.term.write(`${this.colors.error}Invalid Command.${RESET}\r\n\r\n`);
    } else {
      this.term.write(`${this.colors.error}✖ Valor o ruta incorrecta${RESET}\r\n\r\n`);
    }
  }

  hint(text: string): void {
    this.term.write(`\r\x1b[2K${this.colors.sub}  ? ${text}${RESET}\r\n`);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.term.dispose();
    this.host.innerHTML = '';
  }
}
