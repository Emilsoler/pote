// El movimiento de POTE: la luz que sigue al dedo, los números que corren y las cosas que se acomodan solas.
import { pesos, num } from './util.js';

export const quieto = matchMedia('(prefers-reduced-motion:reduce)');
export const pausa = (ms) => new Promise((r) => { setTimeout(r, quieto.matches ? 0 : ms); });

// ── La luz sigue al dedo o al mouse ─────────────────────────────────────────
const BRILLA = '.fachada,.puerta,.util,.boton,.c-tit,.c-busco,.franja';
let abajo = false, prendida = null, espera = 0;
const apuntar = (e, x, y) => { const r = e.getBoundingClientRect(); e.style.setProperty('--mx', `${x - r.left}px`); e.style.setProperty('--my', `${y - r.top}px`); };
function alumbrar(e, x, y) { if (prendida !== e) { prendida?.classList.remove('luz'); prendida = e; e?.classList.add('luz'); } if (e) apuntar(e, x, y); }

/** Los cortes de la portada: el que está bajo el dedo brilla y crece; los demás se corren y se apagan un poco. */
function encender(t, x, y) {
  clearTimeout(espera);
  for (const c of document.querySelectorAll('.cortes')) { c.classList.toggle('prendido', c.contains(t)); for (const k of c.querySelectorAll('.tajo')) k.classList.toggle('va', k === t); }
  if (t) apuntar(t, x, y);
}
const apagar = (ms) => { clearTimeout(espera); espera = setTimeout(() => encender(null), ms); };
const enCual = (ev, sel) => (ev.pointerType === 'mouse' ? ev.target : document.elementFromPoint(ev.clientX, ev.clientY))?.closest?.(sel) || null;
function seguir(ev) {
  if (ev.pointerType !== 'mouse' && !abajo) return;
  const t = enCual(ev, '.tajo'), c = document.querySelector('.cortes.prendido');
  if (t) encender(t, ev.clientX, ev.clientY); else if (c && (ev.pointerType === 'mouse' || !enCual(ev, '.cortes'))) apagar(ev.pointerType === 'mouse' ? 60 : 0);
  alumbrar(enCual(ev, BRILLA), ev.clientX, ev.clientY);
}
document.addEventListener('pointerdown', (ev) => { abajo = true; seguir(ev); }, { passive: true });
document.addEventListener('pointermove', seguir, { passive: true });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, (ev) => { abajo = false; if (ev.pointerType === 'mouse') return; if (!(t === 'pointerup' && enCual(ev, '.cortes.finos .tajo'))) apagar(900); /* en la portada, el recuadro tocado queda abierto */ setTimeout(() => alumbrar(null), 260); }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { encender(null); alumbrar(null); });

// ── Números que corren ──────────────────────────────────────────────────────
const formato = { pesos, num };
/** Cada [data-n] va desde el valor que se veía hasta el nuevo. El lector de pantalla escucha solo el final. */
export function rodar(raiz, antes = []) {
  const v = raiz._v = [];
  raiz.querySelectorAll('[data-n]').forEach((e, i) => {
    const a = +e.dataset.n, de = antes[i] ?? ('cero' in e.dataset ? 0 : a), f = formato[e.dataset.f || 'pesos']; v[i] = a; if (quieto.matches || de === a) return;
    e.innerHTML = `<span class="oculto">${f(a)}</span><span aria-hidden="true"></span>`; const s = e.lastChild, t0 = performance.now(), ms = 'cero' in e.dataset && antes[i] == null ? 900 : 380; v[i] = de;
    const paso = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)), x = 1 - (1 - k) ** 4; v[i] = de + (a - de) * x; s.textContent = f(Math.round(v[i])); if (k < 1 && e.isConnected) requestAnimationFrame(paso); };
    paso(t0); requestAnimationFrame(paso);
  });
}
export function pon(sel, html) { const e = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!e) return; const antes = e._v || [...e.querySelectorAll('[data-n]')].map((x) => +x.dataset.n); e.innerHTML = html; rodar(e, antes); }

// ── Cambios fluidos: lo que sigue estando se desliza a su nuevo lugar ───────
const nombres = () => { const ya = new Set(); for (const e of document.querySelectorAll('[data-fl]')) { const r = e.getBoundingClientRect(), k = e.dataset.fl.replace(/[^\w-]/g, ''); if (!ya.has(k) && r.width && r.bottom > 0 && r.top < innerHeight * 1.2) { ya.add(k); e.style.viewTransitionName = `fl-${k}`; } } };
const sinNombres = () => { for (const e of document.querySelectorAll('[data-fl]')) e.style.viewTransitionName = ''; };
export function fluye(hacer) {
  if (!document.startViewTransition || quieto.matches || document.hidden || document.body.classList.contains('quieta')) { hacer(); return Promise.resolve(); }
  nombres(); const t = document.startViewTransition(() => { sinNombres(); hacer(); nombres(); }); t.ready.catch(() => {});
  return t.finished.catch(() => {}).then(sinNombres);
}
