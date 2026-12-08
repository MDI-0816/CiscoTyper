import type { ResolvedLine } from '../content/types';
import type { LineSource } from './LineSource';

export type ModeId = 'time' | 'commands' | 'scenario';

export interface GameMode {
  readonly id: ModeId;
  readonly amount: number;
  readonly label: string;
  readonly timeLimit: number | null;
  readonly hideCommand: boolean;
  readonly tolerant: boolean;
  initialLines(src: LineSource): ResolvedLine[];
  refill(src: LineSource, remaining: number): ResolvedLine[];
  isComplete(elapsed: number, committed: number, total: number): boolean;
}

export class TimeMode implements GameMode {
  readonly id = 'time';
  readonly hideCommand = false;
  readonly tolerant = false;
  constructor(readonly amount: number) {}
  get label(): string {
    return `tiempo ${this.amount}s`;
  }
  get timeLimit(): number {
    return this.amount;
  }
  initialLines(src: LineSource): ResolvedLine[] {
    const lines = src.opening();
    let guard = 0;
    while (lines.length < 20 && guard++ < 200) lines.push(...src.nextBlock().lines);
    return lines;
  }
  refill(src: LineSource, remaining: number): ResolvedLine[] {
    return remaining < 6 ? src.nextBlock().lines : [];
  }
  isComplete(elapsed: number): boolean {
    return elapsed >= this.amount;
  }
}

export class CommandsMode implements GameMode {
  readonly id = 'commands';
  readonly timeLimit = null;
  readonly hideCommand = false;
  readonly tolerant = false;
  constructor(readonly amount: number) {}
  get label(): string {
    return `${this.amount} comandos`;
  }
  initialLines(src: LineSource): ResolvedLine[] {
    return src.take(this.amount);
  }
  refill(): ResolvedLine[] {
    return [];
  }
  isComplete(_elapsed: number, committed: number, total: number): boolean {
    return committed >= total;
  }
}

export class ScenarioMode implements GameMode {
  readonly id = 'scenario';
  readonly timeLimit = null;
  readonly hideCommand = true;
  readonly tolerant = true;
  constructor(readonly amount: number) {}
  get label(): string {
    return `escenario ×${this.amount}`;
  }
  initialLines(src: LineSource): ResolvedLine[] {
    const lines = src.opening();
    for (let i = 0; i < this.amount; i++) lines.push(...src.nextBlock().lines);
    return lines;
  }
  refill(): ResolvedLine[] {
    return [];
  }
  isComplete(_elapsed: number, committed: number, total: number): boolean {
    return committed >= total;
  }
}

export const MODE_OPTIONS: Record<ModeId, number[]> = {
  time: [15, 30, 60, 120],
  commands: [10, 25, 50, 100],
  scenario: [1, 2, 3]
};

export function createMode(id: ModeId, amount: number): GameMode {
  if (id === 'time') return new TimeMode(amount);
  if (id === 'commands') return new CommandsMode(amount);
  return new ScenarioMode(amount);
}
