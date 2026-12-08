import type { TestResult } from '../model/game/TypingSession';
import { clear, h } from './dom';
import { dayStreak } from '../services/backup';

/** Llama dibujada (constante propia). Prendida con racha, apagada sin ella. */
const FLAME = '<svg viewBox="0 0 32 40" aria-hidden="true">'
  + '<path class="flame-outer" d="M16 2 C18 10 27 14 27 25 A11 11 0 0 1 5 25 C5 18 10 15 11 9 C13 13 14 15 16 16 C17 11 16 6 16 2 Z"/>'
  + '<path class="flame-inner" d="M16 18 C17 22 22 24 22 29 A6 6 0 0 1 10 29 C10 26 12 24 13 21 C14 23 15 24 16 24 C16.5 22 16.5 20 16 18 Z"/>'
  + '</svg>';

export class HistoryView {
  constructor(host: HTMLElement, history: TestResult[], onClear: () => void) {
    clear(host);
    const total = history.length;
    const avg = total ? Math.round(history.reduce((a, r) => a + r.wpm, 0) / total) : 0;
    const best = history.reduce((m, r) => Math.max(m, r.wpm), 0);
    const time = Math.round(history.reduce((a, r) => a + r.seconds, 0) / 60);
    const streak = dayStreak(history);
    const days = new Set(history.map(r => r.date.slice(0, 10))).size;
    const bests = new Map<string, TestResult>();
    for (const r of history) {
      const k = `${r.deviceId}|${r.mode}`;
      if (!bests.has(k) || bests.get(k)!.wpm < r.wpm) bests.set(k, r);
    }
    const fmt = (iso: string) => new Date(iso).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
    const card = (label: string, value: string) => h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, label), h('div', { class: 'stat-value big-num' }, value));

    host.append(h('div', { class: 'history' },
      h('div', { class: 'stats-row' }, card('pruebas', String(total)), card('wpm promedio', String(avg)), card('mejor wpm', String(best)), card('minutos tipeando', String(time)), h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'racha de días'),
        h('div', { class: 'stat-value big-num streak-value' },
          h('span', { class: `flame ${streak ? 'on' : 'off'}`, title: streak ? 'racha encendida' : 'racha apagada: juega hoy para prenderla', html: FLAME }),
          String(streak))), card('días practicados', String(days))),
      h('p', { class: 'sub streak' }, streak >= 2 ? `¡Llevas ${streak} días seguidos practicando! Sigue así.` : total ? 'Practica un poco cada día para mantener tu racha.' : ''),
      h('div', { class: 'section-title' }, 'récords personales'),
      bests.size ? h('table', { class: 'table' },
        h('tr', {}, h('th', {}, 'dispositivo'), h('th', {}, 'modo'), h('th', {}, 'wpm'), h('th', {}, 'acc'), h('th', {}, 'fecha')),
        ...[...bests.values()].sort((a, b) => b.wpm - a.wpm).map(r => h('tr', {}, h('td', {}, r.deviceName), h('td', {}, r.modeLabel), h('td', { class: 'ok' }, String(r.wpm)), h('td', {}, `${r.accuracy}%`), h('td', {}, fmt(r.date))))) : h('p', { class: 'sub' }, 'Aún no tienes pruebas. ¡Ve a jugar!'),
      h('div', { class: 'section-title' }, 'últimas pruebas'),
      total ? h('table', { class: 'table' },
        h('tr', {}, h('th', {}, 'fecha'), h('th', {}, 'dispositivo'), h('th', {}, 'modo'), h('th', {}, 'wpm'), h('th', {}, 'raw'), h('th', {}, 'acc'), h('th', {}, 'cmds')),
        ...history.slice(0, 30).map(r => h('tr', {}, h('td', {}, fmt(r.date)), h('td', {}, r.deviceName), h('td', {}, r.modeLabel), h('td', { class: 'ok' }, String(r.wpm)), h('td', {}, String(r.raw)), h('td', {}, `${r.accuracy}%`), h('td', {}, `${r.commandsOk}/${r.commandsOk + r.commandsFailed}`)))) : null,
      total ? h('button', { class: 'opt danger', onclick: () => { if (confirm('¿Borrar todo el historial?')) onClear(); } }, 'borrar historial') : null));
  }
}
