import type { TestResult } from '../model/game/TypingSession';
import { clear, cssVar, h } from './dom';

export class ResultView {
  constructor(host: HTMLElement, r: TestResult, isBest: boolean, actions: { next: () => void; repeat: () => void; menu: () => void }) {
    clear(host);
    const canvas = h('canvas', { class: 'chart' }) as HTMLCanvasElement;
    const stat = (label: string, value: string, title?: string) =>
      h('div', { class: 'stat', title }, h('div', { class: 'stat-label' }, label), h('div', { class: 'stat-value' }, value));

    host.append(h('div', { class: 'result' },
      h('div', { class: 'result-top' },
        h('div', { class: 'big' },
          h('div', { class: 'big-label' }, 'wpm'), h('div', { class: 'big-value' }, String(r.wpm)),
          h('div', { class: 'big-label' }, 'acc'), h('div', { class: 'big-value' }, `${Math.round(r.accuracy)}%`),
          isBest && r.wpm > 0 ? h('div', { class: 'pb' }, '★ nuevo récord personal') : null),
        h('div', { class: 'chart-wrap' }, canvas)),
      h('div', { class: 'stats-row' },
        stat('tipo de prueba', `${r.deviceName}\n${r.modeLabel}`),
        stat('raw', String(r.raw), 'pulsaciones totales / 5 / minuto'),
        stat('caracteres', `${r.chars.correct}/${r.chars.incorrect}/${r.chars.extra}/${r.chars.missed}`, 'correctos / incorrectos / extra / faltantes'),
        stat('consistencia', `${r.consistency}%`),
        stat('tiempo', `${r.seconds}s`)),
      h('div', { class: 'tff' },
        h('div', { class: 'tff-head' }, 'resultado'),
        h('table', {},
          h('tr', {}, h('td', {}, 'Pulsaciones'), h('td', {}, h('span', { class: 'ok' }, String(r.correctKeys)), ' | ', h('span', { class: 'bad' }, String(r.wrongKeys)))),
          h('tr', {}, h('td', {}, 'Precisión'), h('td', {}, `${r.accuracy}%`)),
          h('tr', {}, h('td', {}, 'Comandos correctos'), h('td', { class: 'ok' }, String(r.commandsOk))),
          h('tr', {}, h('td', {}, 'Comandos fallidos'), h('td', { class: 'bad' }, String(r.commandsFailed))))),
      r.failures.length ? h('div', { class: 'failures' },
        h('div', { class: 'section-title' }, 'comandos que fallaste'),
        ...r.failures.map(f => h('div', { class: 'fail' }, h('span', { class: 'bad' }, f.typed || '(vacío)'), h('span', { class: 'arrow' }, '→'), h('span', { class: 'ok' }, f.expected)))) : null,
      h('div', { class: 'result-actions' },
        h('button', { class: 'start', onclick: actions.next }, '→ siguiente'),
        h('button', { class: 'opt', onclick: actions.repeat }, '↻ repetir'),
        h('button', { class: 'opt', onclick: actions.menu }, '☰ menú')),
      h('div', { class: 'hint-bar' }, h('kbd', {}, 'enter'), ' siguiente  ', h('kbd', {}, 'esc'), ' menú')));

    requestAnimationFrame(() => drawChart(canvas, r));
  }
}

function drawChart(canvas: HTMLCanvasElement, r: TestResult): void {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 600;
  const hgt = canvas.clientHeight || 200;
  canvas.width = w * dpr;
  canvas.height = hgt * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  const pad = { l: 36, r: 12, t: 12, b: 24 };
  const s = r.samples.length ? r.samples : [{ second: 1, wpm: r.wpm, raw: r.raw, errors: 0 }];
  const maxY = Math.max(10, ...s.map(x => Math.max(x.wpm, x.raw))) * 1.1;
  const maxX = Math.max(1, s.length);
  const X = (i: number) => pad.l + ((w - pad.l - pad.r) * i) / Math.max(1, maxX - 1 || 1);
  const Y = (v: number) => hgt - pad.b - ((hgt - pad.t - pad.b) * v) / maxY;
  const sub = cssVar('--sub') || '#646669';
  ctx.font = '11px monospace';
  ctx.fillStyle = sub;
  ctx.strokeStyle = sub + '44';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const v = (maxY / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.l, Y(v));
    ctx.lineTo(w - pad.r, Y(v));
    ctx.stroke();
    ctx.fillText(String(Math.round(v)), 4, Y(v) + 4);
  }
  const step = Math.max(1, Math.ceil(maxX / 10));
  for (let i = 0; i < maxX; i += step) ctx.fillText(String(i + 1), X(i) - 3, hgt - 6);
  const line = (key: 'wpm' | 'raw', color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    s.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p[key])) : ctx.moveTo(X(i), Y(p[key]))));
    ctx.stroke();
  };
  line('raw', sub, 1.5);
  line('wpm', cssVar('--main') || '#e2b714', 2.5);
  ctx.strokeStyle = cssVar('--error') || '#ca4754';
  ctx.lineWidth = 2;
  s.forEach((p, i) => {
    if (!p.errors) return;
    const x = X(i);
    const y = Y(maxY * 0.08);
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x - 4, y + 4);
    ctx.stroke();
  });
}
