import type { Settings } from '../services/StorageService';
import { clear, h } from './dom';
import { Sound, SOUND_PACKS } from '../services/SoundService';
import {
  allThemes, applyAppearance, COLOR_KEYS, COLOR_LABELS, DEFAULT_APPEARANCE, findTheme, FONTS, newCustomId, parseThemeCode, themeCode,
  type Appearance, type ThemeColors, type ThemePreset
} from './themes';

interface Draft {
  name: string;
  colors: ThemeColors;
  rainbow: boolean;
  /** id del tema personalizado que se está editando (null = nuevo). */
  editing: string | null;
}

export interface DataActions {
  exportData(): Promise<string>;
  clearHistory(): Promise<void>;
  wipeAll(): Promise<boolean>;
  /** Importa un respaldo; lanza un error con mensaje legible si no es válido. */
  importData(text: string): Promise<void>;
  historyCsv(): Promise<string>;
  saveFile(name: string, text: string, mime: string): Promise<boolean>;
}

const GROUPS: { id: ThemePreset['group']; title: string }[] = [
  { id: 'oscuro', title: 'oscuros' },
  { id: 'claro', title: 'claros' },
  { id: 'retro', title: 'retro' },
  { id: 'personalizado', title: 'mis temas' }
];

export class SettingsView {
  private draft: Draft | null = null;
  private importing = false;
  private message = '';

  constructor(private readonly host: HTMLElement, private settings: Settings, private readonly onChange: (s: Settings) => void, private readonly data?: DataActions) {
    this.render();
  }

  private set(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    this.onChange(this.settings);
    this.render();
  }

  private render(): void {
    const y = window.scrollY;
    clear(this.host);
    const s = this.settings;
    const row = (title: string, help: string, control: HTMLElement) =>
      h('div', { class: 'setting' }, h('div', {}, h('div', { class: 'setting-title' }, title), h('div', { class: 'sub small' }, help)), control);
    const opts = <T>(items: { v: T; label: string }[], cur: T, pick: (v: T) => void) =>
      h('div', { class: 'group' }, ...items.map(it => h('button', { class: `opt ${cur === it.v ? 'on' : ''}`, 'aria-pressed': cur === it.v ? 'true' : 'false', onclick: () => pick(it.v) }, it.label)));
    const yesNo = (cur: boolean, pick: (v: boolean) => void) => opts([{ v: true, label: 'sí' }, { v: false, label: 'no' }], cur, pick);
    const range = (min: number, max: number, step: number, cur: number, unit: string, pick: (v: number) => void) => {
      const out = h('span', { class: 'sub' }, `${cur}${unit}`);
      const input = h('input', { type: 'range', min, max, step, value: cur, 'aria-label': unit ? `valor en ${unit.trim()}` : 'valor' });
      input.addEventListener('input', () => (out.textContent = `${input.value}${unit}`));
      input.addEventListener('change', () => pick(Number(input.value)));
      return h('div', { class: 'range' }, input, out);
    };

    const themes = allThemes(s);
    const card = (t: ThemePreset) => {
      const k = t.colors;
      return h('button', {
        class: `theme-card ${s.theme === t.id ? 'on' : ''}`,
        style: `background:${k.bg};color:${k.text};border-color:${k.subAlt}`,
        title: t.name,
        onclick: () => {
          this.draft = null;
          this.set({ theme: t.id });
        }
      },
      h('span', { class: 'tc-name' }, t.name),
      h('span', { class: 'tc-dots' }, ...[k.main, k.caret, k.sub, k.error, k.ok, k.termBg].map(col => h('i', { style: `background:${col}` }))),
      t.rainbow ? h('span', { class: 'tc-rainbow' }) : null);
    };

    const themeSection = h('div', { class: 'theme-groups' },
      ...GROUPS.map(g => {
        const list = themes.filter(t => t.group === g.id);
        if (!list.length && g.id !== 'personalizado') return null;
        return h('div', {},
          h('div', { class: 'section-title' }, g.title),
          list.length
            ? h('div', { class: 'theme-grid' }, ...list.map(card))
            : h('div', { class: 'sub small' }, 'Aún no tienes temas propios. Usa "crear tema" para hacer uno con tus colores.'));
      }));

    const current = findTheme(s);
    const isCustom = current.group === 'personalizado';

    this.host.append(h('div', { class: 'settings' },
        h('div', { class: 'section-title' }, 'tema'),
        themeSection,
        h('div', { class: 'editor-row' },
          h('button', { class: 'opt', onclick: () => this.openEditor(current, isCustom) }, isCustom ? '✎ editar este tema' : '✎ crear tema a partir de este'),
          h('button', { class: 'opt', onclick: () => { this.importing = !this.importing; this.render(); } }, '⇩ importar código'),
          h('button', { class: 'opt', onclick: () => this.copyCode(current) }, '⧉ copiar código del tema'),
          h('button', { class: 'opt', onclick: () => this.randomize() }, '🎲 tema al azar'),
          this.message ? h('span', { class: 'sub small' }, this.message) : null),
        this.importing ? this.importBox() : null,
        this.draft ? this.editor() : null,

        h('div', { class: 'section-title' }, 'apariencia'),
        row('fuente', 'Tipografía de la interfaz y la terminal ("la del tema" usa la que trae cada tema).',
          opts(FONTS.map(f => ({ v: f.id, label: f.name })), s.font, v => this.set({ font: v }))),
        row('tamaño de la interfaz', 'Escala todo el texto de la aplicación.',
          range(80, 130, 5, s.uiScale, '%', v => this.set({ uiScale: v }))),
        row('tamaño de la terminal', 'Tamaño de letra de la consola xterm.',
          range(11, 24, 1, s.termFontSize, 'px', v => this.set({ termFontSize: v }))),
        row('esquinas', 'Redondeo de tarjetas, botones y paneles.',
          opts([{ v: 'square' as const, label: '▢ cuadradas' }, { v: 'normal' as const, label: '▭ normales' }, { v: 'round' as const, label: '⬭ redondas' }], s.radius, v => this.set({ radius: v }))),
        row('cursor', 'Forma del cursor al escribir y en la terminal.',
          opts([{ v: 'bar' as const, label: '| barra' }, { v: 'block' as const, label: '█ bloque' }, { v: 'underline' as const, label: '_ subrayado' }], s.caret, v => this.set({ caret: v }))),
        row('parpadeo del cursor', 'Si el cursor parpadea o queda fijo.', yesNo(s.caretBlink, v => this.set({ caretBlink: v }))),
        row('acentos arcoíris 🌈', 'Franjas de colores en la barra superior, logo, botón de empezar, terminal y resultados.',
          opts([{ v: 'theme' as const, label: 'según el tema' }, { v: 'on' as const, label: 'siempre' }, { v: 'off' as const, label: 'nunca' }], s.rainbow, v => this.set({ rainbow: v }))),
        row('efecto de fondo', 'Decoración sobre el fondo de la ventana.',
          opts([
            { v: 'theme' as const, label: 'del tema' }, { v: 'none' as const, label: 'ninguno' }, { v: 'scanlines' as const, label: 'CRT' },
            { v: 'grid' as const, label: 'cuadrícula' }, { v: 'dots' as const, label: 'puntos' }, { v: 'glow' as const, label: 'brillo neón' }
          ], s.effect, v => this.set({ effect: v }))),
        row('animaciones', 'Transiciones y efectos de movimiento.', yesNo(s.animations, v => this.set({ animations: v }))),
        row('tema aleatorio al iniciar', 'Cada vez que abres CiscoTyper se elige un tema distinto.', yesNo(s.randomTheme, v => this.set({ randomTheme: v }))),
        row('restablecer apariencia', 'Vuelve a serika dark y a los valores por defecto (tus temas guardados se conservan).',
          h('button', { class: 'opt danger', onclick: () => { this.draft = null; this.set({ ...DEFAULT_APPEARANCE, customThemes: s.customThemes }); } }, '↺ restablecer')),

        h('div', { class: 'section-title' }, 'sonido'),
        row('sonidos', 'Sonidos generados por la app (sin archivos ni internet). Con "no" el audio queda totalmente apagado.', yesNo(s.sound, v => this.set({ sound: v }))),
        s.sound ? row('volumen', 'Tiene un tope de seguridad: nunca suena fuerte ni distorsiona.',
          range(0, 100, 5, s.volume, '%', v => { this.set({ volume: v }); Sound.play('key'); })) : null,
        s.sound ? row('sonido del teclado', 'Cómo suena cada tecla mientras escribes. Haz clic para escucharlo.',
          opts(SOUND_PACKS.map(p => ({ v: p.id, label: p.name })), s.soundPack, v => {
            this.set({ soundPack: v });
            ['key', 'key', 'space', 'enter'].forEach((n, i) => window.setTimeout(() => Sound.play(n as 'key'), i * 110));
          })) : null,
        s.sound ? row('rueda y scroll', 'Un "tic" al girar la rueda de dispositivos y al desplazarte por las listas.',
          yesNo(s.uiSound, v => { this.set({ uiSound: v }); if (v) Sound.play('tick'); })) : null,
        s.sound ? row('sonido de error', 'Aviso cuando ejecutas un comando incorrecto.',
          yesNo(s.errorSound, v => { this.set({ errorSound: v }); if (v) Sound.play('error'); })) : null,

        h('div', { class: 'section-title' }, 'juego'),
        row('partidas variadas', 'Cada partida cambia VLANs, redes, contraseñas, nombres e IDs (de forma coherente) y el orden de secciones independientes. "Mis comandos" no se modifican.', yesNo(s.variety, v => this.set({ variety: v }))),
        row('mostrar descripción', 'Muestra qué hace cada comando debajo de la línea (modos tiempo y comandos).', yesNo(s.showDescription, v => this.set({ showDescription: v }))),
        this.privacy(),
        h('div', { class: 'about' },
          h('div', { class: 'section-title' }, 'cómo se calcula'),
          h('p', { class: 'sub' }, 'WPM = caracteres correctos ÷ 5 ÷ minutos (como Monkeytype y 10fastfingers). Raw cuenta todas las pulsaciones. Enter también cuenta como pulsación. Un comando con error muestra "% Invalid input detected" y debes volver a escribirlo.'))));
    window.scrollTo(0, y);
  }

  private privacy(): HTMLElement {
    const desktop = !!window.api;
    const where = window.api?.platform === 'darwin'
      ? '~/Library/Application Support/CiscoTyper'
      : window.api?.platform === 'win32' ? '%APPDATA%\\CiscoTyper' : desktop ? '~/.config/CiscoTyper' : 'el almacenamiento local de este navegador';
    const row = (title: string, help: string, control: HTMLElement) =>
      h('div', { class: 'setting' }, h('div', {}, h('div', { class: 'setting-title' }, title), h('div', { class: 'sub small' }, help)), control);
    const d = this.data;
    return h('div', {},
      h('div', { class: 'section-title' }, 'privacidad y datos'),
      h('div', { class: 'privacy-box' },
        h('div', { class: 'setting-title' }, '🔒 tus datos no salen de esta computadora'),
        h('ul', { class: 'quirks' },
          h('li', {}, `Se guardan solo aquí: ${where} (ajustes, historial y mis comandos).`),
          h('li', {}, desktop ? 'La app bloquea cualquier conexión a internet: no hay cuentas, anuncios, estadísticas ni telemetría.' : 'La versión web no envía nada a ningún servidor; todo queda en este navegador.'),
          h('li', {}, 'No pide cámara, micrófono, ubicación ni notificaciones, y no abre páginas externas.'),
          desktop ? h('li', {}, 'Los archivos se guardan con permisos solo para tu usuario y con una copia de respaldo por si se corta la luz.') : null,
          h('li', {}, 'Solo compartes algo si tú copias un código o guardas un archivo y lo envías a alguien.'))),
      d ? row('exportar mis datos', 'Copia al portapapeles un respaldo con tus ajustes, historial y comandos.',
        h('button', { class: 'opt', onclick: async () => {
          try {
            await navigator.clipboard.writeText(await d.exportData());
            this.message = '✓ respaldo copiado al portapapeles';
          } catch {
            this.message = '✖ no se pudo copiar al portapapeles';
          }
          this.render();
        } }, '⧉ copiar respaldo')) : null,
      d ? row('guardar respaldo en un archivo', 'Un archivo .json con todo; sirve para pasar tus datos a otra computadora (Mac ↔ Windows).',
        h('button', { class: 'opt', onclick: async () => {
          const ok = await d.saveFile(`ciscotyper-respaldo-${new Date().toISOString().slice(0, 10)}.json`, await d.exportData(), 'application/json');
          this.message = ok ? '✓ respaldo guardado' : 'no se guardó el respaldo';
          this.render();
        } }, '⇪ guardar .json')) : null,
      d ? row('importar respaldo', 'Reemplaza tus ajustes, historial y mis comandos por los de un respaldo. Se revisa antes de cargarlo.',
        this.importButton(d)) : null,
      d ? row('exportar historial (CSV)', 'Para abrir tus partidas en Excel, Google Sheets o LibreOffice.',
        h('button', { class: 'opt', onclick: async () => {
          const ok = await d.saveFile(`ciscotyper-historial-${new Date().toISOString().slice(0, 10)}.csv`, await d.historyCsv(), 'text/csv');
          this.message = ok ? '✓ historial exportado' : 'no se exportó el historial';
          this.render();
        } }, '⇪ guardar .csv')) : null,
      d ? row('borrar historial', 'Elimina todas tus partidas guardadas.',
        h('button', { class: 'opt danger', style: 'margin-top:0', onclick: async () => {
          if (!confirm('¿Borrar todo el historial de partidas? No se puede deshacer.')) return;
          await d.clearHistory();
          this.message = '✓ historial borrado';
          this.render();
        } }, '🗑 borrar historial')) : null,
      d ? row('borrar todos mis datos', 'Ajustes, temas propios, historial, mis comandos, copias de respaldo y registro de errores. La app queda como recién instalada.',
        h('button', { class: 'opt danger', style: 'margin-top:0', onclick: async () => {
          if (!confirm('¿Borrar TODOS tus datos de CiscoTyper (ajustes, temas, historial y mis comandos)? No se puede deshacer.')) return;
          const ok = await d.wipeAll();
          if (ok) location.reload();
          else {
            this.message = '✖ no se pudieron borrar todos los datos';
            this.render();
          }
        } }, '🗑 borrar todo')) : null,
      this.message ? h('p', { class: 'sub small' }, this.message) : null);
  }

  private importButton(d: DataActions): HTMLElement {
    const input = h('input', { type: 'file', accept: '.json,application/json', class: 'visually-hidden', 'aria-label': 'elegir archivo de respaldo' });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error('El respaldo es demasiado grande (máx. 5 MB).');
        const text = await file.text();
        if (!confirm('¿Reemplazar tus datos actuales por los del respaldo? Te recomendamos guardar primero un respaldo de los actuales.')) return;
        await d.importData(text);
        location.reload();
      } catch (err) {
        this.message = `✖ ${err instanceof Error ? err.message : 'no se pudo importar el respaldo'}`;
        this.render();
      }
    });
    return h('label', { class: 'opt', tabindex: '0', role: 'button', onkeydown: ((e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } }) as EventListener }, '⇩ elegir .json', input);
  }

  private openEditor(t: ThemePreset, isCustom: boolean): void {
    this.importing = false;
    this.draft = { name: isCustom ? t.name : `mi ${t.name}`.slice(0, 24), colors: { ...t.colors }, rainbow: !!t.rainbow, editing: isCustom ? t.id : null };
    this.render();
  }

  /** Previsualiza el borrador sin guardar. */
  private preview(): void {
    if (!this.draft) return;
    const rainbow = this.draft.rainbow ? 'on' : this.settings.rainbow === 'on' ? 'on' : 'off';
    applyAppearance({ ...this.settings, rainbow } as Appearance, this.draft.colors);
  }

  private editor(): HTMLElement {
    const d = this.draft as Draft;
    const nameInput = h('input', { type: 'text', 'aria-label': 'nombre del tema', value: d.name, maxlength: 24, placeholder: 'nombre del tema' });
    nameInput.addEventListener('input', () => (d.name = nameInput.value));

    const sample = h('div', { class: 'preview-line' });
    const paintSample = () => {
      sample.style.background = d.colors.termBg;
      sample.style.color = d.colors.termText;
      sample.innerHTML = '';
      sample.append(
        h('span', { style: `color:${d.colors.termPrompt}` }, 'Router(config)#'),
        h('span', {}, ' interface '),
        h('span', { style: `color:${d.colors.error}` }, 'gi0/0'),
        h('span', { style: `color:${d.colors.caret}` }, '▌'));
    };
    paintSample();

    const fields = COLOR_KEYS.map(k => {
      const code = h('code', {}, d.colors[k]);
      const input = h('input', { type: 'color', value: d.colors[k], 'aria-label': COLOR_LABELS[k] });
      input.addEventListener('input', () => {
        d.colors[k] = input.value;
        code.textContent = input.value;
        paintSample();
        this.preview();
      });
      return h('label', { class: 'color-field' }, input, h('span', {}, COLOR_LABELS[k]), code);
    });

    const save = (asNew: boolean) => {
      const name = d.name.trim() || 'mi tema';
      const list = [...this.settings.customThemes];
      let id = d.editing;
      if (asNew || !id) {
        id = newCustomId();
        list.push({ id, name, colors: { ...d.colors }, rainbow: d.rainbow });
      } else {
        const i = list.findIndex(t => t.id === id);
        if (i >= 0) list[i] = { id, name, colors: { ...d.colors }, rainbow: d.rainbow };
      }
      this.draft = null;
      this.message = `✓ tema "${name}" guardado`;
      this.set({ customThemes: list, theme: id });
    };

    return h('div', { class: 'editor' },
      h('div', { class: 'editor-row' },
        h('span', { class: 'setting-title' }, d.editing ? 'editar tema' : 'nuevo tema'),
        nameInput,
        h('button', { class: `opt ${d.rainbow ? 'on' : ''}`, onclick: () => { d.rainbow = !d.rainbow; this.preview(); this.render(); } }, '🌈 arcoíris')),
      h('div', { class: 'sub small' }, 'Los cambios se ven en vivo en toda la app. Base rápida:'),
      h('div', { class: 'editor-row', style: 'margin-top:6px' },
        ...allThemes(this.settings).slice(0, 40).map(t => h('button', {
          class: 'opt', title: `copiar colores de ${t.name}`,
          style: `background:${t.colors.bg};color:${t.colors.main}`,
          onclick: () => { d.colors = { ...t.colors }; this.preview(); this.render(); }
        }, t.name))),
      h('div', { class: 'editor-grid' }, ...fields),
      sample,
      h('div', { class: 'editor-row', style: 'margin-top:14px' },
        d.editing ? h('button', { class: 'opt on', onclick: () => save(false) }, '✓ guardar cambios') : null,
        h('button', { class: `opt ${d.editing ? '' : 'on'}`, onclick: () => save(true) }, '＋ guardar como tema nuevo'),
        h('button', { class: 'opt', onclick: () => this.copyCode({ name: d.name, colors: d.colors, rainbow: d.rainbow }) }, '⧉ copiar código'),
        h('button', { class: 'opt', onclick: () => { this.draft = null; applyAppearance(this.settings); this.render(); } }, '✕ descartar'),
        d.editing ? h('button', { class: 'opt danger', style: 'margin-top:0', onclick: () => this.remove(d.editing as string) }, '🗑 eliminar tema') : null));
  }

  private importBox(): HTMLElement {
    const area = h('textarea', { 'aria-label': 'código del tema', placeholder: 'Pega aquí el código de un tema ({"name": ..., "colors": {...}})' });
    return h('div', { class: 'editor' },
      h('div', { class: 'setting-title' }, 'importar tema'),
      h('div', { class: 'sub small' }, 'Comparte tus temas copiando su código y pegándolo en otra computadora.'),
      area,
      h('div', { class: 'editor-row', style: 'margin-top:8px' },
        h('button', {
          class: 'opt on',
          onclick: () => {
            const t = parseThemeCode(area.value);
            if (!t) {
              this.message = '✖ código no válido';
              this.render();
              return;
            }
            this.importing = false;
            this.message = `✓ tema "${t.name}" importado`;
            this.set({ customThemes: [...this.settings.customThemes, t], theme: t.id });
          }
        }, '⇩ importar'),
        h('button', { class: 'opt', onclick: () => { this.importing = false; this.render(); } }, 'cancelar')));
  }

  private remove(id: string): void {
    const list = this.settings.customThemes.filter(t => t.id !== id);
    this.draft = null;
    this.message = '✓ tema eliminado';
    this.set({ customThemes: list, theme: this.settings.theme === id ? 'serika' : this.settings.theme });
  }

  private randomize(): void {
    const list = allThemes(this.settings).filter(t => t.id !== this.settings.theme);
    const pick = list[Math.floor(Math.random() * list.length)];
    this.draft = null;
    this.message = `🎲 ${pick.name}`;
    this.set({ theme: pick.id });
  }

  private async copyCode(t: { name: string; colors: ThemeColors; rainbow?: boolean }): Promise<void> {
    const code = themeCode(t);
    try {
      await navigator.clipboard.writeText(code);
      this.message = '✓ código copiado al portapapeles';
    } catch {
      this.message = code;
    }
    this.render();
  }
}
