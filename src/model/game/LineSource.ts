import type { Device } from '../devices/catalog';
import type { LevelFilter, ResolvedBlock, ResolvedLine } from '../content/types';
import { ContentRepository } from '../content/ContentRepository';
import { Variator } from './Variator';

export class LineSource {
  private readonly blocks: ResolvedBlock[];
  private bag: ResolvedBlock[] = [];
  private readonly variator: Variator;

  constructor(private readonly device: Device, categories: string[], level: LevelFilter = 'todas', variety = true, repo = new ContentRepository()) {
    this.variator = new Variator(variety);
    const byLevel = repo.blocksFor(device, level);
    const all = byLevel.length ? byLevel : repo.blocksFor(device);
    const filtered = categories.length ? all.filter(b => categories.includes(b.category)) : all;
    this.blocks = filtered.length ? filtered : all;
    if (!this.blocks.length || this.blocks.every(b => !b.lines.length)) {
      throw new Error(`No hay comandos disponibles para ${device.name}`);
    }
  }

  get isCli(): boolean {
    return this.device.interaction === 'cli';
  }

  get blockCount(): number {
    return this.blocks.length;
  }

  opening(): ResolvedLine[] {
    return this.isCli ? [{ text: 'enable', kind: 'cli', blockTitle: 'Inicio de sesión', category: 'Básico' }] : [];
  }

  nextBlock(): ResolvedBlock {
    if (!this.bag.length) this.bag = shuffle(this.blocks.filter(b => b.lines.length));
    return this.variator.apply(this.bag.pop()!);
  }

  take(count: number): ResolvedLine[] {
    const out = this.opening();
    let guard = 0;
    while (out.length < count && guard++ < 1000) out.push(...this.nextBlock().lines);
    return out.slice(0, count);
  }
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
