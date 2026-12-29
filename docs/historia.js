// El recorrido a pantalla completa: un color por agencia, un auto por toque.
import { $, $$, acciones, nav, calma, av, foto, uso, cora, precioDe, esc, icono, E, D, guardar } from './base.js';

export const his = $('#historia');
const en = {}; // qué auto se está viendo en cada agencia
export const estadoH = { arrastro: false, slug: null, alCambiar() {} };
const conAutos = () => D.agencias.filter((a) => a.autos.length), panelDe = (el) => el.closest('.panel');
export function armar(s) {
  const l = conAutos(); estadoH.slug = s;
  his.innerHTML = `<div class="carril">${l.map((a) => { const n = en[a.id] = Math.min(en[a.id] || 0, a.autos.length - 1); return `<section class="panel ${a.tono}" data-ag="${a.id}" aria-label="${esc(a.nombre)}"><div class="p-in"><div class="barras" aria-hidden="true">${a.autos.map((_, i) => `<i${i <= n ? ' class="ya"' : ''}></i>`).join('')}</div>
      <div class="p-cab"><a href="#agencia-${a.slug}">${av(a)}<span><b>${esc(a.nombre)}</b><small>Ver el perfil</small></span></a><button data-a="cerrar" aria-label="Cerrar">${icono('cerrar')}</button></div>
      <div class="cuadros">${a.autos.map((v, i) => `<div class="cuadro ${i < n ? 'antes' : i === n ? 'va' : ''}"><p class="m">${esc(v.marca)}</p><h2 style="--n:${Math.max(3, v.modelo.length)}">${esc(v.modelo)}</h2><div class="p-foto" data-foto="${esc(v.id)}">${foto(v)}</div><p class="p-datos"><span class="precio">${precioDe(v)}</span><span>${uso(v)}</span></p></div>`).join('')}</div>
      <div class="p-bot">${cora(a.autos[n])}<a class="boton" data-ver href="#auto-${esc(a.autos[n].id)}">Ver este auto</a></div></div>
      <button class="mano a" data-a="antes" aria-label="Auto anterior"></button><button class="mano s" data-a="siguiente" aria-label="Auto siguiente"></button></section>`; }).join('')}</div>`;
  his.hidden = false; document.body.classList.add('quieta');
  const c = $('.carril'), i = Math.max(0, l.findIndex((a) => a.slug === s)); c.scrollLeft = i * c.clientWidth; mirar(l[i]);
  let t; c.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const a = l[Math.round(c.scrollLeft / c.clientWidth)]; if (a && !his.hidden) { mirar(a); estadoH.slug = a.slug; estadoH.alCambiar(a.slug); } }, 90); });
}
function mirar(a) { if (!a || E.vistas.includes(a.id)) return; E.vistas.push(a.id); guardar(); for (const e of $$('.circulo')) if (e.dataset.ag === a.id) e.classList.add('vista'); }
function mover(p, d) {
  const l = conAutos(), a = l.find((x) => x.id === p.dataset.ag), n = en[a.id] + d, c = $('.carril');
  if (n < 0 || n >= a.autos.length) { const i = l.indexOf(a) + d; if (i >= l.length) return nav.atras(''); if (i >= 0) c.scrollTo({ left: i * c.clientWidth, behavior: calma.matches ? 'auto' : 'smooth' }); return; }
  en[a.id] = n;
  $$('.cuadro', p).forEach((e, i) => { e.className = `cuadro ${i < n ? 'antes' : i === n ? 'va' : ''}`; });
  $$('.barras i', p).forEach((e, i) => e.classList.toggle('ya', i <= n));
  $('.cora', p).outerHTML = cora(a.autos[n]); $('[data-ver]', p).href = `#auto-${a.autos[n].id}`;
}
acciones.siguiente = (b) => mover(panelDe(b), 1); acciones.antes = (b) => mover(panelDe(b), -1); acciones.cerrar = () => nav.cerrarHistoria();

/** De dónde sale la pantalla completa: del corte en diagonal que se tocó, o del círculo. */
function origen() {
  const a = D.agencias.find((x) => x.slug === estadoH.slug), W = innerWidth, H = innerHeight, ve = (r) => r && r.bottom > 0 && r.top < H;
  const e = a && $$('.tajo').find((x) => x.dataset.ag === a.id), r = e?.getBoundingClientRect(), todo = `polygon(0px 0px,${W}px 0px,${W}px ${H}px,0px ${H}px)`;
  if (ve(r)) { const s = parseFloat(getComputedStyle(e).getPropertyValue('--s')) || 0, izq = e.matches(':first-child') ? 0 : s, der = e.matches(':last-child') ? 0 : s; return [`polygon(${r.left + izq}px ${r.top}px,${r.right}px ${r.top}px,${r.right - der}px ${r.bottom}px,${r.left}px ${r.bottom}px)`, todo]; }
  const c = a && $$('.circulo').find((x) => x.dataset.ag === a.id)?.firstElementChild.getBoundingClientRect(), [x, y, l] = ve(c) ? [c.left + c.width / 2, c.top + c.height / 2, 34] : [W / 2, H, 0];
  return [`circle(${l}px at ${x}px ${y}px)`, `circle(${Math.hypot(W, H)}px at ${x}px ${y}px)`];
}
export function abrir() { if (calma.matches) return; const [de, a] = origen(); his.animate({ clipPath: [de, a] }, { duration: 480, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
export function apagar(anim) {
  const fin = () => { his.hidden = true; his.innerHTML = ''; his.style.transform = ''; his.style.borderRadius = ''; document.body.classList.remove('quieta'); };
  if (!anim || calma.matches) return fin();
  const [de, a] = origen(); his.animate({ clipPath: [a, de] }, { duration: 340, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.then(fin, fin);
}
// Arrastrar hacia abajo para cerrar.
let y0 = null, dy = 0; const soltar = () => { estadoH.arrastro = true; setTimeout(() => { estadoH.arrastro = false; }, 80); };
his.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; });
his.addEventListener('pointermove', (e) => { if (y0 == null || (e.pointerType === 'mouse' && !e.buttons)) return; dy = Math.max(0, e.clientY - y0); if (dy > 10) { his.style.transform = `translateY(${dy * 0.7}px) scale(${1 - dy / 4000})`; his.style.borderRadius = '26px'; } });
for (const t of ['pointerup', 'pointercancel']) his.addEventListener(t, () => { if (y0 == null) return; y0 = null; if (dy > 10) soltar(); if (t === 'pointerup' && dy > 120) nav.cerrarHistoria(); else { his.style.transform = ''; his.style.borderRadius = ''; } });
document.addEventListener('keydown', (ev) => { if (his.hidden || $('#hoja').open) return; const p = $$('.panel').find((x) => Math.abs(x.getBoundingClientRect().left) < 5); if (ev.key === 'Escape') nav.cerrarHistoria(); else if (p && /^Arrow(Right|Left)$/.test(ev.key)) { ev.preventDefault(); mover(p, ev.key === 'ArrowRight' ? 1 : -1); } });
