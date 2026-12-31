// Para el que no sabe qué auto quiere (cinco preguntas o deslizar) y para el que ya lo sabe (su compra, paso a paso).
import { $, $$, ruta, acciones, formularios, herramienta, nav, avisar, cabeza, foto, uso, campo, vacio, falta, tildados, guardarAuto, cambios, tildes, esc, num, pesos, numero, nombreDe, precioDe, icono, E, D, guardar, auto, agDe } from './base.js';
import { VARIOS } from './util.js';
import { financia, alcanza } from './financiacion.js';
import { misPedidos, estadoDe } from './datos.js';
import { gasta } from './precio.js';
import { REVISAR, PAPELES } from './saber.js';
import { empezarCon } from './busco.js';
import { quieto } from './movimiento.js';

export const HE = {
  guia: herramienta('guia', 'Encontrá tu auto', 'Cinco preguntas y te decimos cuáles mirar', 'chispa', 'violeta', 'no se que auto comprar ayuda elegir recomendacion test quiz primer auto'),
  desliza: herramienta('desliza', 'Deslizá y elegí', 'Un auto por vez: sí o no', 'capas', 'menta', 'swipe tinder descubrir ver autos'),
  compra: herramienta('compra', 'Tu compra, paso a paso', 'De elegirlo a tenerlo a tu nombre', 'ruta', 'pino', 'guia comprar pasos proceso checklist'),
};

// ── Cinco preguntas ─────────────────────────────────────────────────────────
const PREG = [
  { k: 'para', t: '¿Para qué lo querés?', ops: [['ciudad', 'Moverme en la ciudad', 'ciudad'], ['familia', 'La familia', 'familia'], ['ruta', 'Viajar seguido', 'ruta'], ['trabajo', 'Trabajar y cargar', 'camion'], ['campo', 'El campo y los caminos', 'campo']] },
  { k: 'gente', t: '¿Cuántos van casi siempre?', ops: [['2', 'Yo, o dos', 'auto'], ['4', 'Tres o cuatro', 'familia'], ['5', 'Cinco, y con bolsos', 'baul']] },
  { k: 'pesa', t: '¿Qué te importa más?', ops: [['gasto', 'Que gaste poco', 'surtidor'], ['nuevo', 'Que sea lo más nuevo posible', 'nuevo'], ['km', 'Que tenga pocos kilómetros', 'velocimetro'], ['precio', 'Pagar lo menos posible', 'etiqueta']] },
  { k: 'caja', t: '¿Y la caja?', ops: [['Automática', 'Automática', 'volante'], ['Manual', 'Manual', 'engranaje'], ['', 'Me da igual', 'listo']] },
];
const PARA = { ciudad: { hatchback: 1, sedan: 0.7, suv: 0.45, utilitario: 0.15, pickup: 0.1 }, familia: { suv: 1, sedan: 0.85, hatchback: 0.45, pickup: 0.35, utilitario: 0.2 }, ruta: { sedan: 1, suv: 0.95, pickup: 0.55, hatchback: 0.45, utilitario: 0.2 }, trabajo: { utilitario: 1, pickup: 0.95, suv: 0.3, sedan: 0.2, hatchback: 0.2 }, campo: { pickup: 1, suv: 0.65, utilitario: 0.4, sedan: 0.2, hatchback: 0.15 } };
const ENTRAN = { 2: { hatchback: 1, sedan: 1, suv: 0.9, pickup: 0.9, utilitario: 1 }, 4: { hatchback: 0.8, sedan: 1, suv: 1, pickup: 0.8, utilitario: 0.2 }, 5: { suv: 1, sedan: 0.8, pickup: 0.6, hatchback: 0.35, utilitario: 0.1 } };
const DICE = { ciudad: 'Cómodo para la ciudad', familia: 'Pensado para la familia', ruta: 'Bueno para la ruta', trabajo: 'Hecho para trabajar', campo: 'Se banca los caminos' };
const G = () => (E.guia ||= { paso: 0, r: {} });
/** Un puntaje de 0 a 100 y las razones, en palabras. Sin magia: cada respuesta pesa siempre lo mismo. */
function puntuar(v, r, rango) {
  const en = (x, [a, b]) => (b === a ? 1 : (x - a) / (b - a)), razones = [], peros = [];
  const uso1 = PARA[r.para]?.[v.rubro] ?? 0.3, ent = ENTRAN[r.gente]?.[v.rubro] ?? 0.5, cj = !r.caja || v.caja === r.caja ? 1 : 0;
  const pesa = { gasto: 1 - en(gasta(v), rango.gasto), nuevo: en(v.anio, rango.anio), km: 1 - en(v.km ?? rango.km[1], rango.km), precio: 1 - en(v.precio, rango.precio) }[r.pesa] ?? 0.5;
  if (uso1 >= 0.7) razones.push(DICE[r.para]); if (r.gente === '5' && ent >= 0.8) razones.push('Entran todos, con bolsos'); if (r.caja && cj) razones.push(`Caja ${r.caja.toLowerCase()}`); else if (!cj) peros.push(`La caja es ${v.caja.toLowerCase()}`);
  if (pesa >= 0.6) razones.push({ gasto: `Gasta unos ${pesos(gasta(v))} cada 1.000 km`, nuevo: `Es ${v.anio}`, km: v.km ? `Solo ${num(v.km)} km` : 'Es 0 km', precio: 'De los más baratos' }[r.pesa]);
  else if (pesa < 0.25) peros.push({ gasto: 'Gasta más que otros', nuevo: `Es ${v.anio}`, km: `Tiene ${num(v.km)} km`, precio: 'Hay más baratos' }[r.pesa]);
  const plan = r.plata ? alcanza(v, r.entrega || 0, r.mensual || 0, D.financiacion) : null; if (plan) razones.push(plan.contado ? 'Te alcanza de contado' : `Te alcanza: ${plan.n} cuotas de ${pesos(plan.cuota)}`);
  return { v, n: Math.round((uso1 * 0.4 + ent * 0.15 + pesa * 0.3 + cj * 0.15) * 100), razones, peros, plan, entra: !r.plata || !!plan };
}
function elegidosGuia(r) {
  const l = D.vehiculos.filter((v) => v.precio && v.estado === 'disponible'), ex = (f) => { const x = l.map(f); return [Math.min(...x), Math.max(...x)]; }, rango = { gasto: ex((v) => gasta(v)), anio: ex((v) => v.anio), km: ex((v) => v.km || 0), precio: ex((v) => v.precio) };
  const t = l.map((v) => puntuar(v, r, rango)).sort((a, b) => b.n - a.n || a.v.precio - b.v.precio), vistos = new Set(), unicos = t.filter((x) => { const k = x.v.marca + x.v.modelo; if (vistos.has(k)) return false; vistos.add(k); return true; });
  return { si: unicos.filter((x) => x.entra), no: unicos.filter((x) => !x.entra) };
}
const puntitos = (n) => `<div class="g-pasos" aria-hidden="true">${Array.from({ length: PREG.length + 1 }, (_, i) => `<i${i <= n ? ' class="ya"' : ''}></i>`).join('')}</div>`;
ruta('guia', 'autos', () => { const g = G(); if (g.paso > PREG.length) return resultadoGuia(g.r); const p = PREG[g.paso], atras = g.paso ? `<button class="volver" data-a="guia-atras">${icono('vuelve')} Anterior</button>` : `<button class="volver" data-a="volver" data-h="autos">${icono('vuelve')} Autos</button>`;
  return `<section class="guia-p"><div class="ancho">${atras}${puntitos(g.paso)}<p class="g-n">Pregunta ${g.paso + 1} de ${PREG.length + 1}</p>${p ? `<h1>${p.t}</h1><div class="g-ops">${p.ops.map(([k, t, ic]) => `<button data-a="guia-r" data-k="${p.k}" data-v="${k}" aria-pressed="${g.r[p.k] === k}">${icono(ic)}<span>${t}</span></button>`).join('')}</div>` : `<h1>¿Cuánto podés poner?</h1><form class="form" data-f="guia"><div class="dos-c">${campo('Para entregar', 'entrega', { plata: 1, v: g.r.entrega ? num(g.r.entrega) : '', ph: '12.000.000', ayuda: 'Efectivo más tu usado' })}${campo('Por mes, hasta', 'mensual', { plata: 1, v: g.r.mensual ? num(g.r.mensual) : '', ph: '700.000', ayuda: 'Si querés cuotas' })}</div><button class="boton">Ver mis autos</button><button type="button" class="enlace" data-a="guia-sin-plata">Todavía no lo sé</button></form>`}</div></section>`; });
const mover = (n) => { const g = G(); g.paso = n; guardar(); scrollTo(0, 0); return nav.fluir(); };
acciones['guia-r'] = (b, { k, v }) => { const g = G(); g.r[k] = v; for (const x of $$('[data-a=guia-r]')) x.setAttribute('aria-pressed', x === b); setTimeout(() => mover(g.paso + 1), quieto.matches ? 0 : 160); };
acciones['guia-atras'] = () => mover(Math.max(0, G().paso - 1));
acciones['guia-otra'] = () => { E.guia = { paso: 0, r: {} }; mover(0); };
acciones['guia-cambia'] = () => mover(0);
acciones['guia-sin-plata'] = () => { Object.assign(G().r, { plata: false, entrega: 0, mensual: 0 }); mover(PREG.length + 1); };
formularios.guia = (d) => { const e = numero(d.entrega) || 0, m = numero(d.mensual) || 0; if (!e && !m) return avisar('Poné al menos un número, o tocá «Todavía no lo sé»', true); Object.assign(G().r, { plata: true, entrega: e, mensual: m }); mover(PREG.length + 1); };
const razones = (x) => `<ul class="razones">${x.razones.map((t) => `<li>${icono('si')} ${t}</li>`).join('')}${x.peros.map((t) => `<li class="pero">${icono('ojo')} ${t}</li>`).join('')}</ul>`;
function resultadoGuia(r) {
  const { si, no } = elegidosGuia(r), top = si[0], resto = si.slice(1, 4);
  if (!top) return `${cabeza({ t: 'Con eso, todavía no', p: 'Ninguno de los que te sirven entra en esos números. Mirá cuánto falta o dejá que te busquen uno.', tono: 'lila', volver: ['autos', 'Autos'] })}<div class="ancho angosto apila">${no.slice(0, 2).map((x) => filaGuia(x)).join('')}<a class="boton" href="#alcanza">Ver cuánto me falta</a><button class="boton linea" data-a="guia-atras">Cambiar los números</button></div>`;
  return `<section class="g-top"><div class="ancho"><button class="volver" data-a="volver" data-h="autos">${icono('vuelve')} Autos</button><p class="g-n">Tu mejor opción</p><h1 style="--n:${Math.max(5, top.v.modelo.length)}"><small>${esc(top.v.marca)}</small>${esc(top.v.modelo)}</h1><div class="g-porc"><b data-n="${top.n}" data-f="num" data-cero>${top.n}</b><span>de 100<br>según lo que contestaste</span></div></div></section>
    <a class="g-foto" href="#auto-${top.v.id}"><span class="foto" data-foto="${top.v.id}">${foto(top.v)}</span></a>
    <div class="ancho angosto apila"><div class="g-dato"><p class="precio">${precioDe(top.v)}</p><p class="suave">${uso(top.v)} · ${esc(agDe(top.v).nombre)}</p></div>${razones(top)}<div class="acc"><a class="boton" href="#auto-${top.v.id}">Ver este auto</a><button class="boton linea" data-a="es-este" data-id="${top.v.id}">Es este: armá mi compra</button></div>
    ${resto.length ? `<h2>También te van</h2>${resto.map(filaGuia).join('')}` : ''}<div class="tipos envuelve"><button data-a="guia-cambia">${icono('editar')} Cambiar respuestas</button><button data-a="guia-otra">${icono('deshace')} Empezar de nuevo</button><button data-a="guia-avisen">${icono('chispa')} Que me avisen si entra otro</button></div><p class="nota">El puntaje sale de tus respuestas: para qué lo querés pesa 40, lo que más te importa 30, la caja 15 y cuántos van 15. Nadie paga por aparecer primero.</p></div>`;
}
const filaGuia = (x) => `<a class="g-fila" href="#auto-${x.v.id}"><span class="foto" data-foto="${x.v.id}">${foto(x.v)}</span><span><b>${esc(x.v.marca)} ${esc(x.v.modelo)}</b><span class="p">${precioDe(x.v)}</span><small>${uso(x.v)}</small><small class="porque">${esc(x.razones[0] || x.peros[0] || '')}</small></span><i>${x.n}</i></a>`;
acciones['guia-avisen'] = () => { const r = G().r, t = Object.entries(PARA[r.para] || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; empezarCon({ tipo: t }); };

// ── Deslizar ────────────────────────────────────────────────────────────────
/** Lo que se va guardando enseña el gusto: el mismo tipo, la misma marca y un precio parecido pasan adelante. */
function gusto() { const l = E.favs.map(auto).filter(Boolean), c = (k) => l.reduce((m, v) => { m[v[k]] = (m[v[k]] || 0) + 1; return m; }, {}), pr = l.map((v) => v.precio).filter(Boolean), medio = pr.length ? pr.reduce((a, b) => a + b, 0) / pr.length : 0; return { rubro: c('rubro'), marca: c('marca'), medio, n: l.length }; }
function mazo() { const g = gusto(), p = (v) => (g.n ? (g.rubro[v.rubro] || 0) / g.n * 3 + (g.marca[v.marca] || 0) / g.n + (g.medio && v.precio ? 1 - Math.min(1, Math.abs(v.precio - g.medio) / g.medio) : 0) : 0); return D.vehiculos.filter((v) => v.estado === 'disponible' && !E.favs.includes(v.id) && !E.pasados.includes(v.id)).map((v, i) => [v, p(v) - i / 100]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); }
const carta = (v, i) => `<article class="carta ${agDe(v).tono}" data-id="${v.id}" style="--i:${i}"${i ? ' aria-hidden="true"' : ''}><div class="foto">${foto(v)}</div><div class="c-txt"><h2 style="--n:${Math.max(5, v.modelo.length)}"><small>${esc(v.marca)}</small>${esc(v.modelo)}</h2><p><b>${precioDe(v)}</b><span>${uso(v)}</span></p></div><i class="sello-si">Me gusta</i><i class="sello-no">Paso</i></article>`;
let ultimo = null;
const mesa = () => { const l = mazo(), g = gusto(), r = Object.entries(g.rubro).sort((a, b) => b[1] - a[1])[0]; return l.length ? `<div class="mazo" id="mazo">${l.slice(0, 3).map(carta).reverse().join('')}</div><div class="d-bot"><button data-a="paso" aria-label="Paso">${icono('no')}</button><button class="chico" data-a="desdesliza" aria-label="Volver al anterior"${ultimo ? '' : ' disabled'}>${icono('deshace')}</button><a class="chico" href="#auto-${l[0].id}" aria-label="Ver la ficha">${icono('ver')}</a><button class="gusta" data-a="gusta" aria-label="Me gusta">${icono('corazon')}</button></div><p class="nota centro">${g.n ? `Guardaste ${g.n}.${r && g.n > 1 && r[1] > g.n / 2 ? ` Primero vienen ${VARIOS[r[0]].split(' ')[1]}, que es lo que más te gusta.` : ''} <a href="#guardados">Verlos</a>` : 'Arrastrá la foto o usá los botones.'}</p>` : `${vacio('Ya los viste todos.', 'guardados', 'Ver los que te gustaron')}<button class="enlace" data-a="desliza-otra">Volver a pasar los que descarté</button>`; };
ruta('desliza', 'autos', () => `<div class="ancho desliza"><div class="d-cab"><h1>Deslizá</h1><a class="chip" href="#guia">${icono('chispa')} Preguntame</a></div><div id="mesa">${mesa()}</div></div>`);
function decidir(si) { const c = $('#mazo .carta:last-child'); if (!c || c.dataset.va) return; const id = c.dataset.id, listo = () => { ultimo = { id, si }; if (si) guardarAuto(id, true); else { E.pasados.push(id); guardar(); } $('#mesa').innerHTML = mesa(); nav.cabecera(); }; c.dataset.va = 1; if (quieto.matches) return listo(); c.classList.add(si ? 'va-si' : 'va-no'); c.animate({ transform: `translateX(${(si ? 1 : -1) * innerWidth}px) rotate(${si ? 18 : -18}deg)` }, { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.then(listo, listo); }
acciones.gusta = () => decidir(true); acciones.paso = () => decidir(false);
acciones.desdesliza = () => { if (!ultimo) return; if (ultimo.si) guardarAuto(ultimo.id, false); E.pasados = E.pasados.filter((x) => x !== ultimo.id); guardar(); ultimo = null; $('#mesa').innerHTML = mesa(); nav.cabecera(); };
acciones['desliza-otra'] = () => { E.pasados = []; guardar(); $('#mesa').innerHTML = mesa(); };
let x0 = null, dx = 0, viva = null;
document.addEventListener('pointerdown', (e) => { const c = e.target.closest('.carta:last-child'); if (!c) return; viva = c; x0 = e.clientX; dx = 0; c.setPointerCapture?.(e.pointerId); });
document.addEventListener('pointermove', (e) => { if (!viva || x0 == null) return; dx = e.clientX - x0; viva.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; viva.classList.toggle('va-si', dx > 50); viva.classList.toggle('va-no', dx < -50); });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (!viva) return; const c = viva; viva = null; x0 = null; if (t === 'pointerup' && Math.abs(dx) > 90) decidir(dx > 0); else { if (t === 'pointerup' && Math.abs(dx) < 6) nav.ir(`auto-${c.dataset.id}`); c.style.transform = ''; c.classList.remove('va-si', 'va-no'); } });
document.addEventListener('keydown', (e) => { if (!$('#mazo') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; if (e.key === 'ArrowRight') decidir(true); if (e.key === 'ArrowLeft') decidir(false); });

// ── Tu compra, de punta a punta ─────────────────────────────────────────────
acciones['es-este'] = (b, { id }) => { E.compra = id; if (!E.favs.includes(id)) guardarAuto(id, true); guardar(); nav.ir('compra'); };
/** Los pasos y en qué está cada uno: se tildan solos con lo que se hace en POTE, o a mano. */
export function pasosCompra(id) {
  const v = auto(id), p = (tipo, vid = true) => misPedidos().find((x) => x.tipo === tipo && !x.cancelado && (!vid || x.vid === id)), g = `rev-${id}`, rev = tildados(g, REVISAR), pap = tildados('compra', PAPELES.compra);
  const vi = p('visita'), cr = p('credito'), se = p('seguro'), tr = p('tramite'), ap = p('apartado'), f = financia(v, D.financiacion), l = [
    ['numeros', 'Hacé los números', cr ? `Crédito: ${estadoDe(cr)}` : f ? 'Cuánto ponés y cuánto por mes' : 'Este se paga de contado', !!cr, cr ? `pedido-${cr.id}` : f ? `credito-${id}` : 'alcanza', 'calcula', cr ? 'Ver' : f ? 'Pedir el crédito' : 'Ver qué me alcanza'],
    ['verlo', 'Andá a verlo', vi ? `Visita: ${estadoDe(vi)}` : 'Pedí día y hora, y manejalo', !!vi, vi ? `pedido-${vi.id}` : `visita-${id}`, 'agenda', vi ? 'Ver' : 'Pedir la visita'],
    ...(v.km === 0 ? [] : [['revisar', 'Revisalo bien', rev ? `${rev} de ${REVISAR.length} cosas miradas` : 'La lista para llevar, o que lo vea un mecánico', rev >= REVISAR.length, `revisar-${id}`, 'tareas', 'Abrir la lista']]),
    ['apartar', 'Apartalo', ap ? estadoDe(ap) : '48 horas, sin poner plata', !!ap && ap.paso > 0, ap ? `pedido-${ap.id}` : `apartar-${id}`, 'sena', ap ? 'Ver' : 'Pedir que lo aparten'],
    ['seguro', 'Aseguralo antes de retirarlo', se ? `Seguro: ${estadoDe(se)}` : 'No salgas a la calle sin póliza', !!se && se.paso >= 2, se ? `pedido-${se.id}` : `cotizaciones-v-${id}`, 'seguros', se ? 'Ver' : 'Ver ofertas'],
    ['papeles', 'Ponelo a tu nombre', tr ? `Trámite: ${estadoDe(tr)}` : pap ? `${pap} de ${PAPELES.compra.length} papeles listos` : 'Tenés 10 días desde la firma', !!tr && tr.paso >= 3, tr ? `pedido-${tr.id}` : 'transferencia', 'gestoria', tr ? 'Ver' : 'Qué hace falta'],
    ['mio', 'Cargalo en Mi auto', 'Y no se te pasa ningún vencimiento', E.autos.some((a) => a.marca === v.marca && a.modelo === v.modelo && a.anio === v.anio), `cargar-auto-de-${id}`, 'llave', 'Cargarlo'],
  ].map(([k, t, s, auto1, h, ic, b]) => ({ k, t, s, h, ic, b, solo: auto1, ya: auto1 || !!E.marcas[`compra-${id}-${k}`] }));
  return { l, n: l.filter((x) => x.ya).length, sig: l.find((x) => !x.ya) };
}
ruta('compra', 'autos', () => { const v = E.compra && auto(E.compra), fav = E.favs.map(auto).filter(Boolean);
  if (!v) return `${cabeza({ t: 'Tu compra, paso a paso', p: 'Elegí el auto y te llevamos de los números a tenerlo a tu nombre.', tono: 'pino', volver: ['autos', 'Autos'] })}<div class="ancho angosto apila">${fav.length ? `<h2>¿Cuál es?</h2><ul class="filas">${fav.map((x) => `<li><button data-a="es-este" data-id="${x.id}"><span class="mini">${foto(x)}</span><span><b>${esc(x.marca)} ${esc(x.modelo)}</b><small>${uso(x)} · ${precioDe(x)}</small></span><em>Es este</em></button></li>`).join('')}</ul>` : '<p>Primero guardá uno que te guste, o dejá que te ayudemos a elegir.</p><div class="acc"><a class="boton" href="#guia">Encontrá tu auto</a><a class="boton linea" href="#autos">Ver todos</a></div>'}</div>`;
  const { l, n, sig } = pasosCompra(v.id);
  return `<header class="perfil-c pino compra-c"><div class="ancho"><button class="volver" data-a="volver" data-h="auto-${v.id}">${icono('vuelve')} Volver</button><p class="g-n">Tu compra</p><h1${v.modelo.length > 9 ? ' class="largo"' : ''}>${esc(v.marca)} ${esc(v.modelo)}</h1><p>${precioDe(v)} · ${esc(agDe(v).nombre)}</p></div></header>
    <div class="ancho angosto apila"><div class="ruta-g" style="--p:${n / l.length}"><div class="r-pista"><i></i><span>${icono('auto')}</span></div><p role="status">${n === l.length ? '¡Es tuyo! Que lo disfrutes.' : `<b>${n} de ${l.length}</b> ${n ? 'listos' : 'pasos. Arrancá por el primero'}`}</p></div>
    <ol class="pasos-c">${l.map((x) => `<li class="${x.ya ? 'ya' : x === sig ? 'sig' : ''}"><label class="p-n"><input type="checkbox" id="pc-${x.k}" data-c="paso-c" value="${x.k}"${x.ya ? ' checked' : ''}${x.solo ? ' disabled' : ''} aria-label="${x.t}: listo"><span>${icono(x.ya ? 'si' : x.ic)}</span></label><div><b>${x.t}</b><small>${esc(x.s)}</small><a class="${x === sig ? 'boton chico' : 'mas'}" href="#${x.h}">${x.b}</a></div></li>`).join('')}</ol>
    <a class="franja violeta-c" href="#auto-${v.id}"><span class="mini">${foto(v)}</span><span><b>Ver la ficha</b><small>${uso(v)}</small></span>${icono('sigue')}</a><button class="enlace" data-a="otra-compra">Elegí otro auto</button></div>`; });
acciones['otra-compra'] = () => { E.compra = null; guardar(); nav.repintar(); scrollTo(0, 0); };

cambios['paso-c'] = (e) => { const k = `compra-${E.compra}-${e.value}`; if (e.checked) E.marcas[k] = 1; else delete E.marcas[k]; guardar(); nav.fluir(); };
ruta('revisar', 'autos', (id) => { const v = auto(id); if (!v) return falta(); return `${cabeza({ t: 'Antes de comprarlo', p: `Llevate esta lista a ver el ${esc(v.marca)} ${esc(v.modelo)}.`, tono: 'violeta', volver: E.compra === id ? ['compra', 'Tu compra'] : [`auto-${id}`, 'Volver al auto'] })}<div class="ancho angosto apila">${tildes(`rev-${id}`, REVISAR)}<div class="acc"><a class="boton" href="#presupuesto-revision">Que lo vea un mecánico</a><a class="boton linea" href="#tramite-informe">Pedir el informe</a></div></div>`; });
