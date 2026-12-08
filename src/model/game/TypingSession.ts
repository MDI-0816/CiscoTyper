import { EventBus } from '../../core/EventBus';
import type { ResolvedLine } from '../content/types';
import type { DeviceEngine } from '../cli/engines';
import { autocomplete, matchesWithAbbrev } from '../cli/abbrev';
import type { GameMode } from './modes';
import type { LineSource } from './LineSource';

export interface Sample {
  second: number;
  wpm: number;
  raw: number;
  errors: number;
}

export interface Failure {
  expected: string;
  typed: string;
}

export interface TestResult {
  id: string;
  date: string;
  deviceId: string;
  deviceName: string;
  mode: string;
  modeLabel: string;
  wpm: number;
  raw: number;
  accuracy: number;
  consistency: number;
  seconds: number;
  correctKeys: number;
  wrongKeys: number;
  chars: { correct: number; incorrect: number; extra: number; missed: number };
  commandsOk: number;
  commandsFailed: number;
  samples: Sample[];
  failures: Failure[];
}

export interface SubmitOutcome {
  ok: boolean;
  prompt: string;
  typed: string;
  output: string[];
  errorPos: number;
}

export type SessionEvents = {
  start: number;
  change: void;
  submit: SubmitOutcome;
  tick: number;
  finish: TestResult;
};

export class TypingSession {
  readonly bus = new EventBus<SessionEvents>();
  lines: ResolvedLine[];
  index = 0;
  typed = '';
  private startAt = 0;
  private endAt = 0;
  private correctKeys = 0;
  private wrongKeys = 0;
  private committedChars = 0;
  private chars = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
  private failures: Failure[] = [];
  private perSecond: { keys: number; errors: number; correctTotal: number }[] = [];
  private finished = false;

  constructor(
    readonly mode: GameMode,
    private readonly source: LineSource,
    readonly engine: DeviceEngine,
    private readonly meta: { deviceId: string; deviceName: string }
  ) {
    this.lines = mode.initialLines(source);
  }

  get started(): boolean {
    return this.startAt > 0;
  }

  get isFinished(): boolean {
    return this.finished;
  }

  get current(): ResolvedLine {
    return this.lines[this.index];
  }

  get upcoming(): ResolvedLine[] {
    return this.lines.slice(this.index + 1, this.index + 4);
  }

  get elapsed(): number {
    if (!this.startAt) return 0;
    return ((this.endAt || performance.now()) - this.startAt) / 1000;
  }

  get remaining(): number | null {
    return this.mode.timeLimit === null ? null : Math.max(0, this.mode.timeLimit - this.elapsed);
  }

  get progress(): string {
    return this.mode.timeLimit === null ? `${this.index}/${this.lines.length}` : `${Math.ceil(this.remaining ?? 0)}`;
  }

  prompt(): string {
    return this.engine.prompt(this.current.kind, this.current.kind === 'gui' ? this.current.blockTitle : undefined);
  }

  liveWpm(): number {
    const min = this.elapsed / 60;
    return min > 0 ? Math.round(this.correctTotal() / 5 / min) : 0;
  }

  liveAccuracy(): number {
    const total = this.correctKeys + this.wrongKeys;
    return total ? Math.round((this.correctKeys / total) * 100) : 100;
  }

  private ensureStarted(): void {
    if (!this.startAt) {
      this.startAt = performance.now();
      this.bus.emit('start', this.startAt);
    }
  }

  private bucket() {
    const s = Math.floor(this.elapsed);
    while (this.perSecond.length <= s) this.perSecond.push({ keys: 0, errors: 0, correctTotal: 0 });
    return this.perSecond[s];
  }

  private correctTotal(): number {
    const exp = this.current?.text ?? '';
    let ok = 0;
    for (let i = 0; i < this.typed.length && i < exp.length; i++) if (this.typed[i] === exp[i]) ok++;
    return this.committedChars + ok;
  }

  input(ch: string): void {
    if (this.finished) return;
    this.ensureStarted();
    const pos = this.typed.length;
    const expected = this.current.text;
    const good = this.mode.tolerant || expected[pos] === ch;
    if (good) this.correctKeys++;
    else this.wrongKeys++;
    const b = this.bucket();
    b.keys++;
    if (!good) b.errors++;
    this.typed += ch;
    this.bus.emit('change', undefined);
  }

  backspace(): void {
    if (this.finished || !this.typed) return;
    this.typed = this.typed.slice(0, -1);
    this.bus.emit('change', undefined);
  }

  deleteWord(): void {
    if (this.finished || !this.typed) return;
    this.typed = this.typed.replace(/\s*\S+\s*$/, '');
    this.bus.emit('change', undefined);
  }

  hint(): string {
    if (this.finished) return '';
    this.ensureStarted();
    this.wrongKeys++;
    this.bucket().errors++;
    this.bus.emit('change', undefined);
    return this.current.text;
  }

  tab(): boolean {
    if (!this.mode.tolerant || this.finished) return false;
    const next = autocomplete(this.typed, this.current.text);
    if (!next) return false;
    this.typed = next;
    this.bus.emit('change', undefined);
    return true;
  }

  submit(): void {
    if (this.finished) return;
    this.ensureStarted();
    const expected = this.current.text;
    const typed = this.typed.trim();
    const prompt = this.prompt();
    const ok = typed === expected || (this.mode.tolerant && matchesWithAbbrev(typed, expected));
    const b = this.bucket();
    b.keys++;
    if (ok) {
      this.correctKeys++;
      this.committedChars += (this.mode.tolerant ? typed.length : expected.length) + 1;
      this.chars.correct += expected.length;
      const { output } = this.engine.execute(this.current.kind, expected);
      this.index++;
      this.typed = '';
      const more = this.mode.refill(this.source, this.lines.length - this.index);
      if (more.length) this.lines.push(...more);
      this.bus.emit('submit', { ok, prompt, typed: this.mode.tolerant ? expected : typed, output, errorPos: -1 });
      if (this.mode.isComplete(this.elapsed, this.index, this.lines.length)) this.finish();
    } else {
      this.wrongKeys++;
      b.errors++;
      let pos = 0;
      while (pos < typed.length && typed[pos] === expected[pos]) pos++;
      this.tallyFailure(typed, expected);
      this.failures.push({ expected, typed });
      this.typed = '';
      this.bus.emit('submit', { ok, prompt, typed, output: [], errorPos: pos });
    }
    this.bus.emit('change', undefined);
  }

  private tallyFailure(typed: string, expected: string): void {
    const n = Math.min(typed.length, expected.length);
    for (let i = 0; i < n; i++) {
      if (typed[i] !== expected[i]) this.chars.incorrect++;
    }
    if (typed.length > expected.length) this.chars.extra += typed.length - expected.length;
    else this.chars.missed += expected.length - typed.length;
  }

  tick(): void {
    if (!this.startAt || this.finished) return;
    this.bucket().correctTotal = this.correctTotal();
    this.bus.emit('tick', this.elapsed);
    if (this.mode.isComplete(this.elapsed, this.index, this.lines.length)) this.finish();
  }

  finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.endAt = this.mode.timeLimit !== null ? this.startAt + this.mode.timeLimit * 1000 : performance.now();
    const seconds = Math.max(this.elapsed, 0.5);
    const exp = this.current?.text ?? '';
    for (let i = 0; i < this.typed.length && i < exp.length; i++) {
      if (this.typed[i] === exp[i]) this.chars.correct++;
      else this.chars.incorrect++;
    }
    this.bus.emit('finish', this.buildResult(seconds));
  }

  private buildResult(seconds: number): TestResult {
    const min = seconds / 60;
    const correct = this.correctTotal();
    const totalKeys = this.correctKeys + this.wrongKeys;
    const samples: Sample[] = [];
    let keysAcc = 0;
    let last = 0;
    this.perSecond.forEach((b, i) => {
      keysAcc += b.keys;
      const ct = b.correctTotal || last;
      last = ct;
      const t = (i + 1) / 60;
      samples.push({ second: i + 1, wpm: Math.round(ct / 5 / t), raw: Math.round((b.keys * 60) / 5), errors: b.errors });
    });
    const raws = samples.map(s => s.raw);
    const mean = raws.reduce((a, v) => a + v, 0) / (raws.length || 1);
    const std = Math.sqrt(raws.reduce((a, v) => a + (v - mean) ** 2, 0) / (raws.length || 1));
    const consistency = mean ? Math.max(0, Math.round(100 * (1 - std / mean))) : 0;
    return {
      id: `${Date.now()}`,
      date: new Date().toISOString(),
      deviceId: this.meta.deviceId,
      deviceName: this.meta.deviceName,
      mode: `${this.mode.id}-${this.mode.amount}`,
      modeLabel: this.mode.label,
      wpm: Math.round(correct / 5 / min),
      raw: Math.round(keysAcc / 5 / min),
      accuracy: totalKeys ? Math.round((this.correctKeys / totalKeys) * 1000) / 10 : 0,
      consistency,
      seconds: Math.round(seconds * 10) / 10,
      correctKeys: this.correctKeys,
      wrongKeys: this.wrongKeys,
      chars: { ...this.chars },
      commandsOk: this.index,
      commandsFailed: this.failures.length,
      samples,
      failures: this.failures.slice(-8)
    };
  }

  dispose(): void {
    this.bus.clear();
  }
}
