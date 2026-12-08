import type { Device } from '../devices/catalog';
import type { Block, LevelFilter, ResolvedBlock, ResolvedLine } from './types';
import { levelOf } from './levels';
import { EXTRA_BLOCKS, PROBLEM_BLOCKS } from './problems';
import { toBlocks, type UserCommandSet } from './userCommands';
import { IOS_BLOCKS } from './ios';
import { ASA_BLOCKS } from './asa';
import { ENDPOINT_BLOCKS } from './endpoints';
import { GUI_BLOCKS } from './gui';

const ALL_BLOCKS: Block[] = [...IOS_BLOCKS, ...ASA_BLOCKS, ...ENDPOINT_BLOCKS, ...GUI_BLOCKS, ...EXTRA_BLOCKS, ...PROBLEM_BLOCKS];
const VAR = /\{([A-Z0-9]+)\}/g;

export class ContentRepository {
  private static userBlocks: Block[] = [];

  static setUserCommands(sets: UserCommandSet[]): void {
    ContentRepository.userBlocks = toBlocks(sets);
  }

  blocksFor(device: Device, level: LevelFilter = 'todas'): ResolvedBlock[] {
    return [...ALL_BLOCKS, ...ContentRepository.userBlocks].filter(b => b.profiles.includes(device.profile) && (level === 'todas' || levelOf(b) === level))
      .map(b => this.resolve(b, device))
      .filter((b): b is ResolvedBlock => b !== null);
  }

  categoriesFor(device: Device, level: LevelFilter = 'todas'): string[] {
    return [...new Set(this.blocksFor(device, level).map(b => b.category))];
  }

  /** Líneas disponibles por nivel para un dispositivo. */
  linesByLevel(device: Device): Record<LevelFilter, number> {
    const out: Record<LevelFilter, number> = { todas: 0, basica: 0, compleja: 0, problemas: 0, propios: 0 };
    for (const b of this.blocksFor(device)) {
      out[b.level] += b.lines.length;
      out.todas += b.lines.length;
    }
    return out;
  }

  private resolve(block: Block, device: Device): ResolvedBlock | null {
    const lines: ResolvedLine[] = [];
    for (const raw of block.lines) {
      const names = [...raw.matchAll(VAR)].map(m => m[1]);
      if (names.some(n => !(n in device.vars))) return null;
      const [cmd, ...rest] = raw.split(' // ');
      const text = cmd.replace(VAR, (_m, n: string) => device.vars[n]).replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const desc = rest.join(' // ').trim();
      lines.push({ text, kind: block.kind, blockTitle: block.title, category: block.category, ...(desc ? { desc } : {}) });
    }
    return { id: block.id, level: levelOf(block), title: block.title, category: block.category, kind: block.kind, lines };
  }

  static get totalLines(): number {
    return ALL_BLOCKS.reduce((n, b) => n + b.lines.length, 0);
  }
}
