import { clear, h } from './dom';
import { LEVELS } from '../model/content/types';

/** Atajos de teclado: una sola lista para la ayuda y para la bienvenida. */
export const SHORTCUTS: [string, string][] = [
  ['Ctrl/⌘ + 1…5', 'ir a jugar, historial, mis comandos, ajustes, ayuda'],
  ['F1', 'abrir esta ayuda'],
  ['Enter', 'enviar el comando (en el menú: empezar la partida)'],
  ['Esc', 'reiniciar la partida · en resultados: volver al menú'],
  ['Ctrl + ⌫', 'borrar la palabra anterior'],
  ['Tab', 'autocompletar (modo escenario) · en resultados: siguiente partida'],
  ['?', 'ver la respuesta en modo escenario (cuenta como error)'],
  ['↑ ↓ / rueda', 'moverse por la rueda de dispositivos']
];

const section = (title: string, ...body: (Node | string | null)[]) =>
  h('section', { class: 'help-sec', 'aria-label': title }, h('h2', { class: 'section-title' }, title), ...body);

const list = (items: [string, string][]) =>
  h('dl', { class: 'help-list' }, ...items.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));

export class HelpView {
  constructor(host: HTMLElement, onStart: () => void, onWelcome: () => void) {
    clear(host);
    host.append(h('div', { class: 'help' },
      h('h1', { class: 'help-title' }, 'cómo usar CiscoTyper'),
      h('p', { class: 'sub' }, 'Practica los comandos de Cisco Packet Tracer escribiéndolos tal como en el equipo real. Todo funciona sin internet y tus datos se quedan en tu computadora.'),

      section('en 4 pasos',
        h('ol', { class: 'help-steps' },
          h('li', {}, 'Elige una categoría y un dispositivo (cuadrícula, lista o rueda).'),
          h('li', {}, 'Elige el nivel, los temas y el modo de juego en el panel del dispositivo.'),
          h('li', {}, 'Escribe cada comando y pulsa Enter. Si te equivocas aparece el error de IOS y lo vuelves a escribir.'),
          h('li', {}, 'Al terminar verás tu velocidad (WPM), precisión, consistencia y los comandos fallidos.'))),

      section('modos de juego', list([
        ['tiempo', 'escribe todos los comandos que puedas en 15, 30, 60 o 120 segundos.'],
        ['comandos', 'completa 10, 25, 50 o 100 comandos lo más rápido posible.'],
        ['escenario', 'solo ves la descripción: escribe el comando de memoria. Acepta abreviaturas (conf t, int g0/0) y Tab autocompleta.']
      ])),

      section('niveles', list(LEVELS.map(l => [l.name, l.help] as [string, string]))),

      section('atajos de teclado', list(SHORTCUTS)),

      section('la terminal',
        h('p', {}, 'El prompt cambia como en IOS: Router> → Router# → Router(config)# → Router(config-if)#. ',
          'Los comandos show muestran una salida simulada con lo que configuraste en la partida ',
          '(show running-config, show ip interface brief, show ip route, show vlan brief, show access-lists, show ip protocols…).')),

      section('resultados',
        h('p', {}, 'wpm = caracteres correctos ÷ 5 por minuto. raw cuenta también los errores. ',
          'La precisión es el porcentaje de pulsaciones correctas y la consistencia mide qué tan estable fue tu ritmo.')),

      section('tus datos',
        h('p', {}, 'Ajustes, historial y "mis comandos" se guardan solo en tu equipo. La app no se conecta a internet. ',
          'En Ajustes → privacidad y datos puedes exportar o importar un respaldo, exportar el historial a CSV o borrarlo todo.')),

      h('div', { class: 'help-actions' },
        h('button', { class: 'opt on', onclick: onStart }, '⌨ empezar a practicar'),
        h('button', { class: 'opt', onclick: onWelcome }, 'ver la bienvenida otra vez'))));
  }
}

/** Ventana de bienvenida la primera vez que se abre la app. Accesible: rol dialog, foco atrapado y Esc. */
export function showWelcome(onClose: (goHelp: boolean) => void): void {
  document.querySelector('.welcome-back')?.remove();
  const previous = document.activeElement as HTMLElement | null;
  const close = (goHelp: boolean) => {
    back.remove();
    document.removeEventListener('keydown', key, true);
    previous?.focus?.();
    onClose(goHelp);
  };
  const start = h('button', { class: 'opt on', onclick: () => close(false) }, 'empezar');
  const help = h('button', { class: 'opt', onclick: () => close(true) }, 'ver la ayuda');
  const box = h('div', { class: 'welcome', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'welcome-title' },
    h('h2', { id: 'welcome-title' }, '¡bienvenido a CiscoTyper!'),
    h('p', {}, 'Aprende los comandos de Cisco Packet Tracer escribiéndolos rápido y sin errores.'),
    h('ol', { class: 'help-steps' },
      h('li', {}, 'Elige un dispositivo del menú (router, switch, ASA, PC…).'),
      h('li', {}, 'Elige nivel: básica, compleja, problemas o tus propios comandos.'),
      h('li', {}, 'Escribe en la terminal y pulsa Enter. Esc reinicia.')),
    h('p', { class: 'sub' }, 'Pulsa F1 cuando quieras ver la ayuda. Nada sale de tu computadora.'),
    h('div', { class: 'help-actions' }, start, help));
  const back = h('div', { class: 'welcome-back' }, box);
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close(false);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      (document.activeElement === start ? help : start).focus();
    }
  };
  document.addEventListener('keydown', key, true);
  document.body.append(back);
  start.focus();
}
