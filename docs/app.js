// POTE: la portada, el menú y el tránsito entre pantallas. Cada rubro vive en su archivo.
import { $, $$, rutas, ruta, acciones, formularios, cambios, nav, calma, hoja, avisar, conPuntos, falta, av, logoGrande, foto, uso, cora, fila, filas, redondo, esc, pesos, grilla, precioDe, icono, E, D, agDe, negocio, nombreMio } from './base.js';
import './finanzas.js';
import './autos.js';
import './servicios.js?v=4';
import { urgentes, loQueViene } from './miauto.js';
import { sinVer } from './pedidos.js';
import './trabajo.js';
import './quien.js?v=2';
import { conectar } from './enlace.js';
import { misPedidos, terminado, pedidosDe, TIPOS, estadoDe } from './datos.js';
import { financia } from './financiacion.js';
import { rodar, quieto } from './movimiento.js';
import './busco.js';
import { pasosCompra } from './elegir.js';
import { soltarVencidos, auto, EN_LA_NUBE } from './datos.js';
import { his, armar, abrir, apagar, estadoH } from './historia.js';
import { lados } from './campo.js?v=3';

document.documentElement.classList.toggle('viva', !quieto.matches);
const pag = $('#pagina'), alto = {}; // alto: dónde había quedado cada pantalla
let actual = null, fondo = null, tocada = null, bloque = null, dentro = false, vuelve = false, toco = false, base = '';

// ── Portada ─────────────────────────────────────────────────────────────────
/** Los cortes en diagonal: el logo de cada agencia, enorme, recortado por las líneas, con su nombre al pie. En el teléfono van de a cuatro por fila; en la computadora, hasta ocho. */
const pc = matchMedia('(min-width:760px)');
function tajos() {
  const l = D.agencias.filter((a) => a.autos.length), filas = 1, porFila = Math.ceil(l.length / filas), corte = (a) => `<a class="tajo ${a.tono}" href="#agencia-${a.slug}" data-ag="${a.id}">${logoGrande(a)}<b class="t-pie">${esc(a.nombre)}</b></a>`;
  return `<div class="cortes${filas > 1 ? ' varias' : l.length > 5 ? ' finos' : ''}">${Array.from({ length: filas }, (_, f) => `<div class="tajos">${l.slice(f * porFila, (f + 1) * porFila).map(corte).join('')}</div>`).join('')}</div>`;
}
pc.addEventListener('change', () => { if (fondo === '') nav.repintar(); });
/** Primero lo de comprar; después, lo del auto que ya se tiene. */
const COMPRA = [['financiacion', 'Financiarlo', 'cuotas', 'menta'], ['usado', 'Vender el tuyo', 'usado', 'lila']];
const TENES = [['servicio-seguros', 'Asegurarlo', 'seguros', 'lila'], ['servicio-arreglo', 'Arreglarlo', 'mecanica', 'pino'], ['servicio-repuestos', 'Casas de repuestos', 'repuestos', 'coral'], ['servicio-gomerias', 'Servicio de grúa y gomerías', 'camion', 'ama'], ['servicio-lavado', 'Lavaderos y Car Detail', 'gota', 'agua'], ['servicio-gestoria', 'Los papeles', 'gestoria', 'noche']];
const puertas = (l, c = '') => `<div class="puertas${c}">${l.map(([h, t, i, k]) => `<a class="puerta ${k}" href="#${h}">${icono(i)}<b>${t}</b></a>`).join('')}</div>`;
/** Lo que la persona dejó empezado o está por vencer: solo si hay algo. */
function loTuyo() {
  const l = [], p = misPedidos().find((x) => !terminado(x)), a = E.autos.map((x) => ({ x, u: loQueViene(x)[0] })).filter((x) => x.u && x.u.n <= 30).sort((x, y) => x.u.n - y.u.n)[0];
  const c = E.compra && auto(E.compra), pc = c && pasosCompra(c.id), bj = E.favs.map(auto).find((v) => v && E.favPrecio[v.id] > v.precio && v.precio);
  if (c && pc.sig) l.push(fila('compra', `<span class="av pino anillo" style="--p:${Math.round(pc.n / pc.l.length * 100)}%"><b>${pc.n}/${pc.l.length}</b></span>`, `Tu compra: ${esc(c.marca)} ${esc(c.modelo)}`, `Sigue: ${pc.sig.t.toLowerCase()}`));
  if (bj) l.push(fila(`auto-${bj.id}`, redondo('bajo', 'menta'), `Bajó el ${esc(bj.modelo)} que guardaste`, `${pesos(E.favPrecio[bj.id] - bj.precio)} menos`));
  if (p) l.push(fila(`pedido-${p.id}`, redondo(TIPOS[p.tipo].i, TIPOS[p.tipo].tono), esc(p.titulo), estadoDe(p), p.sinVer.includes('yo') ? '<i class="nuevo">Nuevo</i>' : undefined));
  if (a) l.push(fila(`mi-auto-${a.x.id}`, redondo(a.u.ic, a.u.tono), `${esc(a.u.t)} de tu ${esc(a.x.modelo)}`, a.u.txt));
  return l.length ? `<section class="tuyo"><h2 class="tit">Lo tuyo</h2>${filas(l)}</section>` : '';
}
const tarjeta = (v) => { const a = agDe(v); return `<article class="auto"><a class="quien" href="#agencia-${a.slug}">${av(a)}<span><b>${esc(a.nombre)}</b><small>${esc(a.direccion)}</small></span></a>
    <a class="foto" data-foto="${v.id}" href="#auto-${v.id}">${foto(v)}${v.estado === 'reservado' ? '<i class="cinta">Reservado</i>' : ''}</a>
    <div class="pie-a"><div><h2><a href="#auto-${v.id}">${esc(v.marca)} ${esc(v.modelo)}</a></h2><p class="suave">${uso(v)}</p></div>${cora(v)}<p class="precio">${precioDe(v)}</p></div>${financia(v, D.financiacion) ? '<span class="cuota">Se puede financiar</span>' : ''}</article>`; };
const chica = (v, extra = '') => `<a class="t-auto" href="#auto-${v.id}"><span class="foto" data-foto="${v.id}">${foto(v)}</span><b>${esc(v.marca)} ${esc(v.modelo)}</b><span class="p">${precioDe(v)}</span>${extra || `<small>${uso(v)}</small>`}</a>`;
const tira = (t, l, der = '') => (l.length ? `<div class="t-v"><h2 class="tit">${t}</h2>${der}</div><div class="tira autos-t">${l.join('')}</div>` : '');
ruta('', '', () => { const bajas = D.vehiculos.filter((v) => v.antes && v.estado === 'disponible').sort((a, b) => (b.antes - b.precio) / b.antes - (a.antes - a.precio) / a.antes), vistos = E.vistos.map(auto).filter((v) => v && D.vehiculos.includes(v)).slice(0, 8);
  return `<div class="ancho portada">${lados('autos')}<h1 class="pregunta">¿Qué necesitás hoy?</h1><label class="p-busca">${icono('lupa')}<input id="p-q" type="search" data-c="busca-p" placeholder="SUV hasta 30 millones, frenos…" aria-label="Buscá autos, servicios o comercios" autocomplete="off" enterkeyhint="search"></label><div id="p-res" aria-live="polite"></div><div id="p-resto"><section class="comprar"><a class="c-tit" href="#autos"><h2>Comprar un auto</h2><span>Ver todos ${icono('sigue')}</span></a>${tajos()}<a class="c-busco" href="#busco">${icono('chispa')}<span><b>¿No está el que querés?</b><small>Decí qué buscás y las agencias te escriben</small></span>${icono('sigue')}</a></section>
    ${puertas(COMPRA, ' dos')}${loTuyo()}<h2 class="tit">Para el auto que tenés</h2>${puertas(TENES, ' sueltas')}
    <h2 class="tit">¿No sabés qué auto comprar?</h2><a class="p-guia" href="#guia"><span><b>Cinco preguntas y te decimos cuáles mirar</b><i>Empezar ${icono('sigue')}</i></span><span class="p-fotos" aria-hidden="true">${['suv', 'hatchback', 'pickup'].map((r) => D.vehiculos.find((v) => v.rubro === r)).filter(Boolean).map((v) => `<span>${foto(v)}</span>`).join('')}</span></a>
    ${tira('Bajaron de precio', bajas.map((v) => chica(v, `<span class="bajo">${icono('bajo')} ${pesos(v.antes - v.precio)} menos</span>`)), `<button class="mas" data-a="ver-bajas">Ver ${icono('sigue')}</button>`)}
    ${tira('Los que miraste', vistos.map((v) => chica(v)))}
    <h2 class="tit">Recién publicados</h2><div class="lista">${D.vehiculos.slice(0, 3).map(tarjeta).join('')}</div><a class="boton linea todos-b" href="#autos">Ver los ${D.vehiculos.length} autos</a>
    <footer class="pie"><a href="#trabajar">${icono('trabajo')} ¿Tenés una agencia o un comercio? Entrá a tu panel</a><a href="#viaje">${icono('ruta')} Salir a la ruta</a><p class="nota">${EN_LA_NUBE ? 'Versión de prueba: los autos, los precios y los comercios son inventados. Los autos se ven igual en todos los teléfonos. Lo que les pidas a las agencias, a la Mutual y a los comercios con cuenta les llega a su panel; con los comercios de prueba, queda en este teléfono.' : 'Versión de prueba: las agencias, los comercios, los autos y los precios son inventados. Lo que hagas se guarda solo en este teléfono.'}</p></footer></div></div>`; });

// ── Cabecera y menú ─────────────────────────────────────────────────────────
const MENU = [['', 'Inicio', 'casa'], ['autos', 'Autos', 'auto'], ['servicios', 'Servicios', 'mecanica'], ['mi-auto', 'Mi auto', 'llave'], ['pedidos', 'Pedidos', 'bandeja']];
nav.cabecera = () => {
  const m = rutaDe(fondo || '')?.menu ?? '', n = { pedidos: sinVer(), 'mi-auto': urgentes() }, s = E.sombrero && (E.sombrero === 'pote' ? { nombre: 'POTE' } : negocio(E.sombrero)), sn = s && E.sombrero !== 'pote' ? pedidosDe(E.sombrero).filter((p) => p.sinVer.includes(E.sombrero) && !terminado(p)).length : 0;
  const menu = $('#menu'), k = MENU.findIndex(([x]) => !enPanel() && (x || fondo === '') && m === x);
  if (!menu.firstChild) menu.innerHTML = MENU.map(([x, t, i]) => `<a href="#${x}"><span>${icono(i)}<i class="punto" hidden></i></span>${t}</a>`).join('') + '<i class="aqui" aria-hidden="true"></i>';
  menu.classList.toggle('sin', k < 0); if (k >= 0) menu.style.setProperty('--k', k);
  MENU.forEach(([x], i) => { const a = menu.children[i], p = $('.punto', a); if (i === k) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); p.hidden = !n[x]; p.textContent = n[x] || ''; });
  // El botón de la derecha es para los negocios: «Mi negocio» lleva a entrar con su cuenta; adentro, «Mi panel».
  $('#cab-d').innerHTML = `<a href="#guardados" aria-label="Guardados: ${E.favs.length}">${icono('corazon')}${E.favs.length ? `<i class="punto">${E.favs.length}</i>` : ''}</a><a class="entrar" href="#${s ? 'panel' : 'trabajar'}" aria-label="${s ? `Panel de ${esc(s.nombre)}` : 'Mi negocio: agencias, comercios y la Mutual entran a su panel'}">${icono('trabajo')}${s ? 'Mi panel' : 'Mi negocio'}${sn ? `<i class="punto">${sn}</i>` : ''}</a>`;
  const b = $('#sombrero'); b.hidden = !s || enPanel(); if (s) b.innerHTML = `Estás como <b>${esc(s.nombre)}</b> <a href="#panel">Ir al panel</a> <button data-a="salirse">Salir</button>`;
};
const enPanel = () => /^(panel|atender|trabajar|ingresar|puntos)/.test(fondo || '');
// Lo que llega de otros teléfonos: se avisa en el menú y, si la persona está mirando esa pantalla, se redibuja.
conectar({ avisar, cambio: () => { nav.cabecera(); const f = document.activeElement, escribe = f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && f.value; if (!escribe && !hoja.open && /^(pedido|pedidos|atender|panel|$)/.test(fondo || '')) nav.repintar(); } });

// ── Tránsito ────────────────────────────────────────────────────────────────
const leer = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
function rutaDe(h) { if (rutas[h]) return { ...rutas[h] }; const k = Object.keys(rutas).filter((r) => r && h.startsWith(r + '-')).sort((a, b) => b.length - a.length)[0]; return k ? { ...rutas[k], arg: h.slice(k.length + 1) } : null; }
/** Dibuja una pantalla. `entra`: se llega hacia adelante, así que las cosas aparecen de a una. */
function pintar(h, entra = false) {
  soltarVencidos();
  const r = rutaDe(h), igual = fondo === h, antes = pag._v; fondo = h; pag.innerHTML = r ? r.vista(r.arg) : falta(); pag.className = entra ? 'entra' : '';
  if (entra || igual) rodar(pag, entra ? [] : antes); else pag._v = $$('[data-n]', pag).map((e) => +e.dataset.n);
  document.body.classList.toggle('con-fija', !!$('.fija', pag)); nav.cabecera(); nav.alEntrar(h, entra);
}
nav.enPanel = enPanel;
nav.repintar = () => { const y = scrollY; pintar(fondo); scrollTo(0, y); };
nav.ir = (h) => { toco = true; if (leer() === h) { nav.repintar(); scrollTo(0, 0); } else location.hash = h; };
nav.atras = (h) => { if (dentro && history.length > 1) history.back(); else nav.ir(h); };
nav.cerrarHistoria = () => nav.atras(fondo?.startsWith('auto-') ? base : fondo || '');
estadoH.alCambiar = (s) => { const h = `recorrer-${s}`; if (leer() !== h) { history.replaceState(null, '', `#${h}`); actual = h; } };
function navegar() {
  const antes = actual, h = leer(), rec = h.startsWith('recorrer-'), venia = antes?.startsWith('recorrer-');
  if (hoja.open) hoja.close();
  if (antes !== null) dentro = true;
  if (!venia && antes !== null) alto[antes] = scrollY;
  if (rec && !venia && !antes?.startsWith('auto-')) { if (fondo === null) pintar(''); actual = h; armar(h.slice(9)); if (antes !== null) abrir(); return; }
  if (venia && h === fondo) { apagar(true); actual = h; return; }
  // La foto tocada viaja hasta su lugar en la pantalla nueva.
  const id = (h.match(/^auto-(.+)$/) || antes?.match(/^auto-(.+)$/) || [])[1];
  const nombrar = (enHis) => { const e = [...$$('.va [data-foto]', his), ...$$('[data-foto]', enHis ? his : pag)].find((x) => x.dataset.foto === id && (enHis || !his.contains(x) || !his.hidden)), r = e?.getBoundingClientRect(); if (r && r.width && r.bottom > 0 && r.top < innerHeight) e.style.viewTransitionName = 'foto'; };
  const hacer = () => { actual = h; if (rec) { if (fondo?.startsWith('auto-')) pintar(base); armar(h.slice(9)); scrollTo(0, alto[fondo] || 0); } else { if (venia) { base = fondo; apagar(false); } pintar(h, !vuelve && !venia); scrollTo(0, vuelve ? alto[h] || 0 : 0); } if (cual) nombrarBloque(era ? $('.perfil-c', pag) : [...$$('.puerta,.util,.tajo', pag)].find((e) => e.getAttribute('href') === `#${antes}`)); vuelve = false; if (id) nombrar(rec); };
  // El recuadro tocado se estira hasta volverse la cabecera de la pantalla nueva; al volver, se achica a su lugar.
  const era = !vuelve && bloque?.isConnected ? bloque : null, cual = !id && !rec && !venia && (era || (vuelve ? $('.perfil-c', pag) : null)), aLaVista = (e) => { const r = e?.getBoundingClientRect(); return r && r.width && r.bottom > 40 && r.top < innerHeight - 40; };
  const nombrarBloque = (e) => { if (aLaVista(e)) e.style.viewTransitionName = 'bloque'; };
  const limpiar = () => { for (const e of $$('[data-foto],.puerta,.util,.tajo,.perfil-c')) e.style.viewTransitionName = ''; };
  limpiar();
  if (antes === null || !document.startViewTransition || calma.matches) hacer();
  else { if (id) { if (tocada?.isConnected && tocada.dataset.foto === id) tocada.style.viewTransitionName = 'foto'; else nombrar(!his.hidden); } if (cual) nombrarBloque(cual); document.startViewTransition(hacer).finished.finally(limpiar); }
  tocada = null; bloque = null; if (antes !== null && !rec) pag.focus({ preventScroll: true });
}
addEventListener('popstate', () => { vuelve = !toco; });
addEventListener('hashchange', () => { toco = false; navegar(); });
history.scrollRestoration = 'manual';

// ── Toques, campos y envíos ─────────────────────────────────────────────────
document.addEventListener('click', (ev) => {
  if (estadoH.arrastro) { ev.preventDefault(); return; }
  const l = ev.target.closest('a[href^="#"]');
  if (l) { const h = l.getAttribute('href').slice(1); toco = true; vuelve = false; bloque = l.closest('.puerta,.util,.tajo'); tocada = l.dataset.foto ? l : $('[data-foto]', l.hasAttribute('data-ver') ? $('.va', l.closest('.panel')) : l) || $('[data-foto]', l.closest('.auto') || l); if (h === leer()) { ev.preventDefault(); toco = false; if (hoja.open) hoja.close(); scrollTo({ top: 0, behavior: calma.matches ? 'auto' : 'smooth' }); } return; }
  const b = ev.target.closest('[data-a]'); if (b) acciones[b.dataset.a]?.(b, b.dataset, ev); else if (ev.target === hoja) hoja.close();
});
document.addEventListener('input', (ev) => { const e = ev.target; if (e.type === 'file') return; if ('plata' in e.dataset) conPuntos(e); if (e.dataset.c) cambios[e.dataset.c]?.(e, ev); });
document.addEventListener('change', (ev) => { const e = ev.target; if (e.type === 'file' && e.dataset.c) cambios[e.dataset.c]?.(e, ev); });
document.addEventListener('submit', (ev) => { ev.preventDefault(); const f = ev.target, d = {}; for (const [k, v] of new FormData(f)) { if (v instanceof File) continue; d[k] = k in d ? [].concat(d[k], v) : v; } formularios[f.dataset.f]?.(d, f, ev.submitter); });

// Si sale una versión nueva mientras alguien escribe, lo escrito vuelve a su lugar.
const hot = window.claude?.hot, campos = () => $$('input,textarea,select', pag).filter((e) => e.id && !['file', 'radio', 'checkbox'].includes(e.type)).map((e) => [e.id, e.value]);
const arranca = (d) => { navegar(); if (d?.ruta === leer()) for (const [i, x] of d.campos || []) { const e = document.getElementById(i); if (e && !e.dataset.c) e.value = x; } };
hot?.snapshot?.(() => ({ ruta: leer(), campos: campos() }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);

// Colores del logo: el tono más fuerte que tenga (rojo, azul, verde…) y si el dibujo es claro u oscuro.
// Logo claro → fondo oscuro con ese tono; logo oscuro → fondo claro con ese tono. Siempre con una franja tipo carrera.
// Emi: a algunas agencias de colores parecidos se les da vuelta la paleta (predomina el color del logo y las franjas van oscuras)
const INVERTIDAS = new Set(['albuixech', 'rovira']);
function paleta(d, claro, invertir) {
  const cubos = Array.from({ length: 24 }, () => ({ n: 0, h: 0, s: 0 }));
  for (let k = 0; k < d.length; k += 4) {
    if (d[k + 3] < 120) continue; const r = d[k] / 255, g = d[k + 1] / 255, b = d[k + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn, l = (mx + mn) / 2;
    const sat = c === 0 ? 0 : c / (1 - Math.abs(2 * l - 1)); if (sat < 0.35 || l < 0.12 || l > 0.92) continue;
    let h = c === 0 ? 0 : mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; h = (h * 60 + 360) % 360;
    const q = cubos[Math.floor(h / 15)]; q.n++; q.h += h; q.s += sat;
  }
  const m = cubos.reduce((a, q) => (q.n > a.n ? q : a)), hay = m.n > 6, h = hay ? Math.round(m.h / m.n) : 250, s = hay ? Math.min(85, Math.round((m.s / m.n) * 100)) : 8;
  const franja = `linear-gradient(162deg,transparent 58%,hsl(${h} ${s}% ${claro ? 45 : 50}% / .55) 58% 63%,transparent 63% 66%,hsl(${h} ${s}% ${claro ? 45 : 50}% / .3) 66% 68%,transparent 68%)`;
  const grupo = claro ? 'o' + (hay ? Math.round(h / 60) % 6 : 'g') : 'c';
  if (claro && invertir && hay) {
    const oscura = `linear-gradient(162deg,transparent 58%,hsl(${h} 30% 7% / .7) 58% 63%,transparent 63% 66%,hsl(${h} 30% 7% / .45) 66% 68%,transparent 68%)`;
    return { grupo: 'i' + Math.round(h / 60) % 6, fondo: `${oscura},radial-gradient(130% 75% at 35% 25%,hsl(${h} ${s}% 47%),hsl(${h} ${Math.round(s * 0.9)}% 31%) 80%)`, texto: '#fff' };
  }
  return claro
    ? { grupo, fondo: `${franja},radial-gradient(130% 75% at 35% 25%,hsl(${h} ${Math.round(s * 0.75)}% 26%),hsl(${h} ${Math.round(s * 0.5)}% 9%) 75%)`, texto: '#fff' }
    : { grupo, fondo: `${franja},radial-gradient(130% 75% at 35% 25%,hsl(${h} ${Math.round(s * 0.9)}% 95%),hsl(${h} ${Math.round(s * 0.7)}% 80%) 80%)`, texto: '#1d1530' };
}

// Cuando ya se conocen los colores de todos los recuadros, los reordena para que no queden juntos dos del mismo color
function mezclar(fila) {
  if (!fila || fila.dataset.mezclada) return; const l = [...fila.children]; if (l.some((t) => !t.dataset.grupo)) return; fila.dataset.mezclada = 1;
  const g = {}; for (const t of l) (g[t.dataset.grupo] ||= []).push(t);
  const orden = []; let ult = '';
  while (orden.length < l.length) { const k = Object.keys(g).filter((x) => g[x].length).sort((a, b) => (a === ult) - (b === ult) || g[b].length - g[a].length)[0]; orden.push(g[k].shift()); ult = k; }
  if (orden.every((t, i) => t === l[i])) return; fila.append(...orden);
}

// Placa del logo en el panel: si el logo es claro (letras blancas), la placa va oscura.
document.addEventListener('load', (e) => {
  const i = e.target; if (!(i instanceof HTMLImageElement) || !i.hasAttribute('data-tono-logo')) return;
  try {
    const c = document.createElement('canvas'), w = (c.width = 120), h = (c.height = Math.max(12, Math.round(120 * i.naturalHeight / i.naturalWidth || 30))), x = c.getContext('2d');
    x.drawImage(i, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let s = 0, n = 0;
    let bl = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 120) { s += (d[k] + d[k + 1] + d[k + 2]) / 3; n++; if (Math.min(d[k], d[k + 1], d[k + 2]) > 200) bl++; }
    const claro = n > 0 && (s / n > 150 || bl / n >= 0.25); // logo claro (o con mucho blanco): va sobre fondo oscuro i.classList.toggle('claro', claro); i.closest('.placa')?.classList.toggle('oscura', claro);
    { // Logos alargados: se giran en 3D hacia adentro del recuadro (como un cartel que se aleja), así entran enteros
      const r = i.naturalWidth / i.naturalHeight, g = 0; // Emi: todos los logos derechos, como MEYER y VITTURA (sin giro 3D)
      i.style.setProperty('--giro', g + 'deg'); i.style.setProperty('--estira', (1 / Math.cos(g * Math.PI / 180)).toFixed(2)); i.style.setProperty('--tan', Math.tan(g * Math.PI / 180).toFixed(2)); i.classList.toggle('girado', g > 0); i.classList.remove('ancho'); } // Emi: todos como MEYER y VITTURA, aunque se corten
    const t = i.closest('.tajo,.estandarte'); if (t) { const p = paleta(d, claro, INVERTIDAS.has((t.getAttribute('href') || '').replace('#agencia-', ''))); t.style.setProperty('--fondo-logo', p.fondo); t.style.setProperty('--texto-logo', p.texto); t.classList.add('paleta'); t.dataset.grupo = p.grupo; mezclar(t.parentElement); }
  } catch { /* si no se puede leer, queda la placa clara */ }
}, true);

// Solo para revisar el diseño: ?depurar muestra las medidas de los logos de la portada
if (location.search.includes('depurar')) setTimeout(() => { const p = document.createElement('pre'); p.style.cssText = 'position:fixed;inset:auto 0 0 0;z-index:99;background:#000;color:#0f0;font:11px monospace;max-height:40vh;overflow:auto;padding:6px'; p.textContent = [...document.querySelectorAll('.tajo img.logo')].map((i) => { const c = getComputedStyle(i), t = i.closest('.tajo').getBoundingClientRect(), r = i.getBoundingClientRect(); return `${i.closest('.tajo').dataset.ag?.slice(0, 6)} tajo ${t.width | 0}x${t.height | 0} img ${c.width} x ${c.height} giro ${i.style.getPropertyValue('--giro')} visto ${r.width | 0}x${r.height | 0} tf ${c.transform.slice(0, 60)}`; }).join('\n'); document.body.append(p); }, 3500);

