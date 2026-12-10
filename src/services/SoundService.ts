/**
 * Sonidos sintetizados en tiempo real con Web Audio: no hay archivos de audio, ni descargas, ni micrófono.
 *
 * Protecciones:
 *  - El volumen se fuerza a 0–100 % y pasa por un tope (0.5) y un limitador, así nunca hay picos fuertes ni distorsión.
 *  - Límite de sonidos simultáneos y de frecuencia: escribir muy rápido o girar la rueda a toda velocidad
 *    no amontona cientos de sonidos ni satura el procesador.
 *  - Si el audio falla (sin tarjeta de sonido, navegador sin Web Audio…) se desactiva en silencio: el juego sigue igual.
 *  - Con el sonido apagado no se crea ningún contexto de audio.
 *  - Se pausa cuando la ventana se oculta o se minimiza y se libera al cerrar.
 */

export type SoundPack = 'mecanico' | 'suave' | 'maquina' | 'retro';
export type SoundName = 'key' | 'space' | 'back' | 'enter' | 'error' | 'tick' | 'edge' | 'scroll' | 'finish';

export interface SoundSettings {
  sound: boolean;
  volume: number;
  soundPack: SoundPack;
  uiSound: boolean;
  errorSound: boolean;
}

export const SOUND_PACKS: { id: SoundPack; name: string }[] = [
  { id: 'mecanico', name: 'mecánico' },
  { id: 'suave', name: 'suave' },
  { id: 'maquina', name: 'máquina de escribir' },
  { id: 'retro', name: 'retro 8-bit' }
];

const MAX_GAIN = 0.5;
const MAX_VOICES = 10;
/** Separación mínima entre dos sonidos del mismo tipo (ms). */
const MIN_GAP: Record<SoundName, number> = { key: 12, space: 12, back: 12, enter: 40, error: 120, tick: 30, edge: 200, scroll: 45, finish: 500 };

/** Acciones reales del usuario que habilitan el audio (clic, tecla, rueda del mouse, toque). */
const ARM_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

class SoundServiceImpl {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private failed = false;
  /**
   * El audio del sistema solo se abre después de que el usuario hace clic, pulsa una tecla o mueve la rueda.
   * Así, al abrir la app no se toca ningún dispositivo de audio (en macOS, abrir audífonos
   * Bluetooth o dispositivos virtuales con micrófono puede hacer que el sistema pregunte por el micrófono).
   * CiscoTyper solo reproduce sonido: nunca usa el micrófono.
   */
  private armed = false;
  private voices = 0;
  private readonly last = new Map<SoundName, number>();
  private cfg: SoundSettings = { sound: true, volume: 40, soundPack: 'mecanico', uiSound: true, errorSound: true };

  constructor() {
    const arm = (e: Event) => {
      if (!e.isTrusted) return;
      this.armed = true;
      for (const t of ARM_EVENTS) window.removeEventListener(t, arm, true);
    };
    for (const t of ARM_EVENTS) window.addEventListener(t, arm, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend().catch(() => undefined);
      else if (this.cfg.sound) void this.ctx.resume().catch(() => undefined);
    });
    window.addEventListener('pagehide', () => this.close());
  }

  configure(s: SoundSettings): void {
    const volume = Number.isFinite(s.volume) ? Math.min(100, Math.max(0, s.volume)) : 40;
    this.cfg = { ...s, volume };
    if (!s.sound) {
      this.close();
      return;
    }
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.gainValue(), this.ctx.currentTime, 0.02);
  }

  private gainValue(): number {
    return (this.cfg.volume / 100) * MAX_GAIN;
  }

  private ensure(): AudioContext | null {
    if (this.failed || !this.cfg.sound || this.cfg.volume === 0) return null;
    if (this.ctx) return this.ctx;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error('sin Web Audio');
      const ctx = new Ctor({ latencyHint: 'interactive' });
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;
      const master = ctx.createGain();
      master.gain.value = this.gainValue();
      master.connect(limiter).connect(ctx.destination);
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
      this.master = master;
      this.noise = buf;
      return ctx;
    } catch (err) {
      console.warn('Sonido desactivado:', err);
      this.failed = true;
      return null;
    }
  }

  private close(): void {
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.voices = 0;
    if (ctx) void ctx.close().catch(() => undefined);
  }

  /** Reproduce un sonido. Nunca lanza errores. */
  play(name: SoundName): void {
    try {
      if (!this.cfg.sound || !this.armed) return;
      if ((name === 'tick' || name === 'edge' || name === 'scroll') && !this.cfg.uiSound) return;
      if (name === 'error' && !this.cfg.errorSound) return;
      const now = performance.now();
      if (now - (this.last.get(name) ?? 0) < MIN_GAP[name]) return;
      if (this.voices >= MAX_VOICES) return;
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      this.last.set(name, now);
      this.render(ctx, this.master, name);
    } catch (err) {
      console.warn('Error de sonido (se ignora):', err);
    }
  }

  // ───── síntesis ─────

  private track(node: AudioScheduledSourceNode): void {
    this.voices++;
    node.onended = () => {
      this.voices = Math.max(0, this.voices - 1);
      node.disconnect();
    };
  }

  private env(ctx: AudioContext, out: AudioNode, peak: number, attack: number, decay: number): GainNode {
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(out);
    return g;
  }

  private tone(ctx: AudioContext, out: AudioNode, type: OscillatorType, freq: number, peak: number, decay: number, endFreq?: number, delay = 0): void {
    const o = ctx.createOscillator();
    o.type = type;
    const t = ctx.currentTime + delay;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.003 + decay);
    g.connect(out);
    o.connect(g);
    this.track(o);
    o.start(t);
    o.stop(t + decay + 0.02);
  }

  private click(ctx: AudioContext, out: AudioNode, freq: number, q: number, peak: number, decay: number): void {
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(this.env(ctx, out, peak, 0.001, decay));
    this.track(src);
    src.start(ctx.currentTime, Math.random() * 0.1);
    src.stop(ctx.currentTime + decay + 0.02);
  }

  private render(ctx: AudioContext, out: AudioNode, name: SoundName): void {
    const vary = 1 + (Math.random() - 0.5) * 0.12; // cada tecla suena un poco distinta
    const pack = this.cfg.soundPack;

    if (name === 'tick') return this.tone(ctx, out, 'triangle', 1900 * vary, 0.25, 0.025);
    if (name === 'scroll') return this.click(ctx, out, 3200 * vary, 6, 0.18, 0.012);
    if (name === 'edge') return this.tone(ctx, out, 'sine', 180, 0.35, 0.08, 120);
    if (name === 'error') {
      this.tone(ctx, out, pack === 'retro' ? 'square' : 'triangle', 220, 0.3, 0.09);
      return this.tone(ctx, out, pack === 'retro' ? 'square' : 'triangle', 165, 0.3, 0.12, undefined, 0.08);
    }
    if (name === 'finish') {
      [523, 659, 784].forEach((f, i) => this.tone(ctx, out, pack === 'retro' ? 'square' : 'sine', f, 0.22, 0.18, undefined, i * 0.07));
      return;
    }

    const heavy = name === 'space' || name === 'enter';
    switch (pack) {
      case 'mecanico':
        this.click(ctx, out, (heavy ? 1500 : 2600) * vary, 1.2, heavy ? 0.9 : 0.7, heavy ? 0.045 : 0.03);
        this.tone(ctx, out, 'sine', (heavy ? 110 : 160) * vary, heavy ? 0.5 : 0.35, 0.04, 60);
        break;
      case 'suave':
        this.tone(ctx, out, 'sine', (heavy ? 330 : name === 'back' ? 380 : 520) * vary, 0.28, 0.05, heavy ? 220 : 300);
        break;
      case 'maquina':
        this.click(ctx, out, 1800 * vary, 0.8, 0.9, 0.04);
        this.tone(ctx, out, 'square', 90 * vary, 0.12, 0.03);
        if (name === 'enter') this.tone(ctx, out, 'sine', 1760, 0.25, 0.35, undefined, 0.05); // campanita al final de línea
        break;
      case 'retro':
        this.tone(ctx, out, 'square', (heavy ? 440 : name === 'back' ? 330 : 880) * vary, 0.12, 0.03, heavy ? 660 : undefined);
        break;
    }
  }
}

export const Sound = new SoundServiceImpl();
