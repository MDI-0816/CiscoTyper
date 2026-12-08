import { CATEGORIES, Device } from '../model/devices/catalog';
import { BADGE } from './MenuView';
import { h } from './dom';
import { Sound } from '../services/SoundService';

const ITEM_H = 78;
const RADIUS = 760;
const VISIBLE = 9;

export class WheelView {
  private panels: HTMLElement[] = [];
  private index = 0;
  private wheelAcc = 0;
  private lastWheel = 0;
  private readonly onWheel = (e: WheelEvent) => this.handleWheel(e);
  private readonly onResize = () => this.layout();

  constructor(
    private readonly host: HTMLElement,
    private items: Device[],
    selectedId: string | null,
    private readonly onSelect: (d: Device) => void,
    private readonly onConfirm: () => void
  ) {
    host.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
    this.build(selectedId);
  }

  setItems(items: Device[], selectedId: string | null): void {
    this.items = items;
    this.build(selectedId);
  }

  private build(selectedId: string | null): void {
    this.host.innerHTML = '';
    this.host.classList.remove('animate');
    this.index = Math.max(0, this.items.findIndex(d => d.id === selectedId));
    this.panels = this.items.map((d, i) => {
      const cat = CATEGORIES.find(c => c.id === d.category)!;
      const el = h('div', { class: 'wheel-item', onclick: () => (i === this.index ? this.onConfirm() : this.select(i)) },
        h('div', { class: 'wheel-stripe' }),
        h('div', { class: 'wheel-main' },
          h('div', { class: 'wheel-name' }, d.name),
          h('div', { class: 'wheel-family' }, `${cat.name.split(' –')[0]} · ${d.family}`)),
        h('div', { class: 'wheel-badges' },
          h('span', { class: `badge b-${d.interaction}` }, BADGE[d.interaction]),
          d.version ? h('span', { class: 'badge b-version' }, '★ versión') : null));
      this.host.append(el);
      return el;
    });
    if (!this.items.length) this.host.append(h('div', { class: 'wheel-empty sub' }, 'Sin resultados'));
    this.layout();
    requestAnimationFrame(() => requestAnimationFrame(() => this.host.classList.add('animate')));
  }

  private layout(): void {
    const H = this.host.clientHeight || 600;
    const center = H / 2 - ITEM_H / 2;
    this.panels.forEach((el, i) => {
      const d = i - this.index;
      const dy = d * ITEM_H;
      const clamped = Math.min(Math.abs(dy), RADIUS * 0.98);
      const x = RADIUS - Math.sqrt(RADIUS * RADIUS - clamped * clamped) + (d === 0 ? 0 : 36);
      const hidden = Math.abs(d) > VISIBLE;
      el.style.transform = `translate(${x}px, ${center + dy}px)`;
      el.style.opacity = hidden ? '0' : String(Math.max(0.18, 1 - Math.abs(d) * 0.11));
      el.style.pointerEvents = hidden ? 'none' : 'auto';
      el.style.zIndex = String(100 - Math.abs(d));
      el.classList.toggle('selected', d === 0);
    });
  }

  private select(i: number): void {
    if (!this.items.length) return;
    const n = Math.max(0, Math.min(this.items.length - 1, i));
    if (n === this.index) {
      if (i !== n) Sound.play('edge'); // tope de la rueda
      return;
    }
    this.index = n;
    Sound.play('tick');
    this.layout();
    this.onSelect(this.items[n]);
  }

  move(step: number): void {
    this.select(this.index + step);
  }

  private handleWheel(e: WheelEvent): void {
    e.preventDefault();
    this.wheelAcc += e.deltaY;
    const now = performance.now();
    if (Math.abs(this.wheelAcc) >= 40 && now - this.lastWheel > 45) {
      this.move(this.wheelAcc > 0 ? 1 : -1);
      this.wheelAcc = 0;
      this.lastWheel = now;
    }
  }

  dispose(): void {
    this.host.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
  }
}
