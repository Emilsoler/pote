// El neumático: la medida se lee y se elige tocándola sobre la goma. La foto cambia según las proporciones de cada medida.
import { $, $$, acciones, num, esc } from './base.js';

export const G = { a: 195, p: 55, r: 16, c: 0, v: '', ve: 'a' };
export const escrita = () => `${G.a}/${G.p} R${G.r}`, completa = () => escrita() + (G.c ? ` ${G.c}${G.v}` : '');
export const lee = (m) => { const x = /^(\d+)\/(\d+) R(\d+)(?: (\d+)([A-Z]))?$/.exec(m || ''); if (x) Object.assign(G, { a: +x[1], p: +x[2], r: +x[3], c: +x[4] || 0, v: x[5] || '' }); };
export const diam = ({ a, p, r }) => r * 25.4 + 2 * a * p / 100;
const COMUNES = ['175/65 R14 82T', '175/70 R14 84T', '185/60 R15 84H', '185/65 R15 88H', '195/55 R16 87V', '195/65 R15 91H', '205/55 R16 91V', '215/65 R16 98H', '225/45 R17 91W', '265/65 R17 112T', '265/60 R18 110T'];
const ejemplo = () => /\d+[A-Z]$/.exec(COMUNES.find((m) => m.startsWith(escrita())) || '91V')[0];
// Tabla internacional de índices: kilos por cubierta y km/h.
const KILOS = Object.fromEntries('387 400 412 425 437 450 462 475 487 500 515 530 545 560 580 600 615 630 650 670 690 710 730 750 775 800 825 850 875 900 925 950 975 1000 1030 1060 1090 1120 1150 1180 1215 1250'.split(' ').map((k, i) => [75 + i, +k]));
const VEL = { Q: 160, R: 170, S: 180, T: 190, H: 210, V: 240, W: 270, Y: 300 };
const hilera = (de, a, p) => Array.from({ length: (a - de) / p + 1 }, (_, i) => de + i * p), mm = () => Math.round(G.a * G.p / 100);
const PARTES = {
  a: ['Ancho', () => G.a, () => hilera(145, 315, 10), () => [`${G.a} milímetros`, 'Lo que mide de costado a costado.']],
  p: ['Perfil', () => G.p, () => hilera(35, 85, 5), () => [`${G.p} % del ancho`, `El costado mide ${mm()} mm. Más alto, más cómodo en la tierra.`]],
  r: ['Rodado', () => `R${G.r}`, () => hilera(13, 22, 1), () => [`${G.r} pulgadas`, 'El tamaño de la llanta. Tiene que ser igual al de la tuya.']],
  c: ['Carga', () => G.c || '–', () => Object.keys(KILOS).map(Number), () => (G.c ? [`${num(KILOS[G.c])} kilos`, 'Lo que aguanta cada cubierta. No pongas una con menos.'] : ['¿Cuánto aguanta?', 'Son los dos o tres números que siguen. Si no los ves, seguí sin esto.'])],
  v: ['Velocidad', () => G.v || '–', () => Object.keys(VEL), () => (G.v ? [`Hasta ${VEL[G.v]} km/h`, 'La velocidad máxima para la que está hecha.'] : ['¿Qué letra tiene?', 'Es la última. Si no la ves, seguí sin esto.'])],
};

// ── La foto: cuatro perfiles, del más alto al más bajo; se usa el más parecido a la medida ──
const FOTOS = [
  {"q": 0.56, "an": 0.335, "o": [200.0, 194.66], "x": [142.613, 9.366], "y": [107.467, -12.43], "z": [0.0, -177.892], "yt": -0.3335, "wb": 0.2644, "yq": -0.2745},
  {"q": 0.61, "an": 0.305, "o": [200.0, 194.66], "x": [142.613, 9.366], "y": [107.467, -12.43], "z": [0.0, -177.892], "yt": -0.3036, "wb": 0.2407, "yq": -0.2499},
  {"q": 0.65, "an": 0.325, "o": [200.0, 194.66], "x": [142.613, 9.366], "y": [107.467, -12.43], "z": [0.0, -177.892], "yt": -0.3235, "wb": 0.2565, "yq": -0.2663},
  {"q": 0.705, "an": 0.35, "o": [200.0, 194.66], "x": [142.613, 9.366], "y": [107.467, -12.43], "z": [0.0, -177.892], "yt": -0.3484, "wb": 0.2762, "yq": -0.2867},
];
const llanta = () => G.r * 25.4 / diam(G), cual = () => FOTOS.reduce((m, x, i) => (Math.abs(x.q - llanta()) < Math.abs(FOTOS[m].q - llanta()) ? i : m), 0);
const src = (i) => `img/neumatico-${i}.webp`;
/** Un punto del neumático (ancho, fondo, alto; el radio es 1) puesto en la foto de 400 × 400. */
const punto = (f, x, y, z) => [0, 1].map((i) => f.o[i] + x * f.x[i] + y * f.y[i] + z * f.z[i]);

// ── Las letras, sobre el costado y con su misma perspectiva ─────────────────
let regla; const mide = (t) => { regla ||= document.createElement('canvas').getContext('2d'); regla.font = '800 100px Display, sans-serif'; return regla.measureText(t).width / 100; };
const enArco = (r, g) => [r * Math.sin(g), -r * Math.cos(g)].map((n) => n.toFixed(1)).join(' ');
function letras() {
  const F = FOTOS[cual()], k = (1 - F.q) / .328, en = (r) => 200 * (1 - (1 - r) * k), t = 31 * k ** .6, r = en(.79), base = r - t * .35, ej = ejemplo();
  const l = [['a', String(G.a)], ['', '/'], ['p', String(G.p)], ['', ' '], ['r', `R${G.r}`], ['', ' '], ['c', String(G.c || ej.slice(0, -1))], ['', '\u2009'], ['v', G.v || ej.slice(-1)]];
  const an = l.map(([, s]) => (s === ' ' ? .36 : s === '\u2009' ? .1 : [...s].reduce((n, x) => n + mide(x) + .05, 0)) * t / r); let g = -an.reduce((a, b) => a + b) / 2, h = '', z = '';
  l.forEach(([c, s], i) => { const de = g, a = g + an[i]; g = a; if (!s.trim()) return; let u = de; h += `<g class="${c && c === G.ve ? 'si' : ''}${(c === 'c' && !G.c) || (c === 'v' && !G.v) ? ' ej' : ''}">${[...s].map((x) => { const w = (mide(x) + .05) * t / r, m = u + w / 2; u += w; return `<text font-size="${t.toFixed(1)}" transform="translate(${enArco(base, m)}) rotate(${(m * 180 / Math.PI).toFixed(2)})">${x}</text>`; }).join('')}</g>`;
    if (c) { const d1 = de - .045, d2 = a + (c === 'v' ? .16 : .045), R1 = en(.9), R0 = en(.69); z += `<path d="M${enArco(R0, d1)}L${enArco(R1, d1)}A${R1} ${R1} 0 0 1 ${enArco(R1, d2)}L${enArco(R0, d2)}A${R0} ${R0} 0 0 0 ${enArco(R0, d1)}Z" class="zona${c === G.ve ? ' si' : ''}" data-a="neu-ve" data-v="${c}"/>`; } });
  const m = [F.x[0], F.x[1], -F.z[0], -F.z[1]].map((n) => (n / 200).toFixed(5)), [ox, oy] = punto(F, 0, F.yt, 0);
  const cota = (a, b, s, [dx, dy] = [0, 0]) => { const x = (a[0] + b[0]) / 2 + dx, y = (a[1] + b[1]) / 2 + dy; return `<g class="cota"><path d="M${a}L${b}M${a[0]} ${a[1] - 9}v18M${b[0]} ${b[1] - 9}v18"/><rect x="${x - s.length * 5.2 - 9}" y="${y - 15}" width="${s.length * 10.4 + 18}" height="30" rx="15"/><text x="${x}" y="${y + 6}">${s}</text></g>`; };
  const cotas = G.ve === 'r' ? cota(punto(F, -F.q, F.yq, 0), punto(F, F.q, F.yq, 0), `${G.r} pulgadas`) : G.ve === 'p' ? cota(punto(F, -1, F.yt, 0), punto(F, -F.q, F.yt, 0), `${mm()} mm`, [66, 0]) : G.ve === 'a' ? cota(punto(F, .985, -F.an, 0), punto(F, .985, F.an, 0), `${G.a} mm`, [-4, 28]) : '';
  return `<svg viewBox="0 0 400 400" aria-hidden="true"><g transform="matrix(${m} ${ox.toFixed(2)} ${oy.toFixed(2)})">${z}<g class="sombra" transform="translate(1 1.5)">${h}</g><g class="brillo" transform="translate(-.7 -.9)">${h}</g>${h}</g>${cotas}</svg>`;
}
function pinta() { const im = $('#neu img'), n = cual(); if (im && im.dataset.n !== String(n)) { im.dataset.n = n; im.src = src(n); } }
const partes = () => Object.entries(PARTES).map(([k, [n, v]]) => `<button type="button" data-a="neu-ve" data-v="${k}" aria-pressed="${k === G.ve}"><small>${n}</small><b>${v()}</b></button>`).join('');
function panel() {
  const [n, , valores, dice] = PARTES[G.ve], [t, x] = dice(), op = G.ve === 'c' || G.ve === 'v';
  const val = [...(op ? [['', 'No sé']] : []), ...valores().map((v) => [v, G.ve === 'r' ? `R${v}` : v])];
  return `<div class="neu-d"><p><b>${t}</b><span>${x}</span></p></div><div class="tipos" role="group" aria-label="${n}">${val.map(([v, s]) => `<button type="button" data-a="neu-pone" data-v="${v}" aria-pressed="${String(v) === String(G[G.ve] || '')}">${s}</button>`).join('')}</div>`;
}
const comunes = () => COMUNES.map((m) => `<button type="button" data-a="neu-comun" data-v="${m}" aria-pressed="${m.startsWith(escrita())}">${m.replace(/ \d+[A-Z]$/, '')}</button>`).join('');
let alCambiar = () => {};
const centra = (cual) => { for (const l of $$(cual)) { const b = l.querySelector('[aria-pressed=true]'); if (b) l.scrollLeft = b.offsetLeft - l.offsetLeft - (l.clientWidth - b.offsetWidth) / 2; } };
function redibuja(cambio) { if (!$('#neu')) return; $('#neu-l').innerHTML = letras(); $('#neu-p').innerHTML = partes(); $('#neu-d').innerHTML = panel(); $('#neu-m').textContent = completa(); for (const b of $$('#neu-c button')) b.setAttribute('aria-pressed', b.dataset.v.startsWith(escrita())); centra('#neu-d .tipos'); pinta(); if (cambio) alCambiar(); }
const foco = (s) => $(s)?.focus({ preventScroll: true });
acciones['neu-ve'] = (b, { v }) => { G.ve = v; redibuja(); if (b.tagName === 'BUTTON') foco(`#neu-p [data-v=${v}]`); };
acciones['neu-pone'] = (b, { v }) => { const l = b.parentNode.scrollLeft; G[G.ve] = G.ve === 'v' ? v : +v; if (G.ve === 'c' && !G.c) G.v = ''; redibuja(1); centra('#neu-c'); $('#neu-d .tipos').scrollLeft = l; foco(`#neu-d [data-v="${v}"]`); };
acciones['neu-comun'] = (b, { v }) => { lee(v); redibuja(1); };
/** `f`: qué más se actualiza cuando cambia la medida. */
export function neumatico(f = () => {}) {
  alCambiar = f; G.ve = 'a'; requestAnimationFrame(() => { redibuja(); centra('#neu-c'); document.fonts?.ready.then(() => redibuja()); setTimeout(() => FOTOS.forEach((_, i) => { new Image().src = src(i); }), 1500); });
  return `<section class="neu" id="neu"><div class="neu-f"><img src="${src(cual())}" data-n="${cual()}" width="1000" height="1000" alt="Neumático con llanta, con la medida escrita en el costado"><div id="neu-l"></div></div><p class="neu-m"><small>Tu medida</small><output id="neu-m" aria-live="polite">${esc(completa())}</output></p><div class="neu-p" id="neu-p" role="group" aria-label="Partes de la medida">${partes()}</div><div id="neu-d">${panel()}</div><h3>O elegí una medida común</h3><div class="tipos" id="neu-c" role="group" aria-label="Medidas comunes">${comunes()}</div></section>`;
}
