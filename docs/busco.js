// «Decí qué buscás»: la gente cuenta qué auto quiere y se cruza sola con lo que tiene cada agencia.
import { $, $$, ruta, acciones, formularios, herramienta, nav, avisar, abrirHoja, hoja, cabeza, foto, uso, campo, opciones, misDatos, tomarDatos, grilla, fila, filas, redondo, hace, falta, esc, num, pesos, numero, nombreDe, precioDe, plano, icono, E, D, guardar, auto, agDe, negocio } from './base.js';
import { crearPedido, nuevaBusqueda, ahora } from './datos.js';
import { RUBROS, plural } from './util.js';
import { financia } from './financiacion.js';
import { quieto } from './movimiento.js';

export const HB = herramienta('busco', 'Decí qué auto buscás', 'Las agencias que lo tengan te escriben a vos', 'chispa', 'violeta', 'avisame encontrar pedido busqueda alerta quiero comprar');
const FORMAS = ['De contado', 'En cuotas', 'Entrego mi usado'], CUANDO = ['Esta semana', 'Este mes', 'Estoy mirando'];

// ── El cruce ────────────────────────────────────────────────────────────────
const palabras = (b) => plano(b.q).split(/\s+/).filter(Boolean), esEse = (b, v) => { const p = palabras(b), t = plano(`${nombreDe(v)} ${RUBROS[v.rubro]}`); return p.every((x) => t.includes(x)); };
const que = (b) => (b.q ? b.q[0].toUpperCase() + b.q.slice(1) : RUBROS[b.tipo] || 'Cualquier auto');
export const dicho = (b) => [que(b), b.anio && `${b.anio} o más nuevo`, b.tope && `hasta ${pesos(b.tope)}`].filter(Boolean).join(', ');
/** 2: coincide · 1: es ese auto, pero se pasa apenas de precio o de año · 0: no. Con sus razones. */
export function cruza(b, v) {
  if (v.estado !== 'disponible' || (b.tipo && v.rubro !== b.tipo) || !esEse(b, v) || (!b.q && !b.tipo && !b.tope)) return { n: 0 };
  const si = [], pero = [];
  if (b.tope && v.precio) { if (v.precio <= b.tope) si.push('Entra en el presupuesto'); else if (v.precio <= b.tope * 1.12) pero.push(`Se pasa por ${pesos(v.precio - b.tope)}`); else return { n: 0 }; }
  if (b.anio) { if (v.anio >= b.anio) si.push(`Es ${v.anio}`); else if (v.anio === b.anio - 1) pero.push('Es un año más viejo'); else return { n: 0 }; }
  if (b.forma === 'En cuotas' && financia(v, D.financiacion)) si.push('Se financia');
  return { n: pero.length ? 1 : 2, si, pero };
}
const paraEste = (b, l = D.vehiculos) => l.map((v) => ({ v, c: cruza(b, v) })).filter((x) => x.c.n).sort((x, y) => y.c.n - x.c.n);
/** Si el modelo no está, otros del mismo tipo que entran en la plata. */
const parecidos = (b) => { const t = b.tipo || D.todos.find((v) => esEse(b, v))?.rubro; return D.vehiculos.filter((v) => v.estado === 'disponible' && (!t || v.rubro === t) && (!b.tope || (v.precio && v.precio <= b.tope * 1.1))).slice(0, 4); };
export const misBusquedas = () => E.busquedas.filter((b) => b.mia);
export const novedades = (b) => paraEste(b).filter((x) => !b.vistos.includes(x.v.id));
/** Quién busca lo que tiene una agencia (o un auto en particular), lo más parecido y apurado primero. */
export function quienBusca(autos) { return E.busquedas.map((b) => ({ b, l: paraEste(b, autos) })).filter((x) => x.l.length).sort((x, y) => y.l[0].c.n - x.l[0].c.n || CUANDO.indexOf(x.b.cuando) - CUANDO.indexOf(y.b.cuando)); }
/** Lo que se busca y no tiene nadie: sirve para saber qué auto conviene conseguir. */
export function sinNadie() { const m = new Map(); for (const b of E.busquedas) if (!paraEste(b).length) { const k = plano(b.q || b.tipo); const x = m.get(k) || { t: que(b), n: 0, tope: 0 }; x.n++; x.tope = Math.max(x.tope, b.tope || 0); m.set(k, x); } return [...m.values()].sort((a, b) => b.n - a.n); }

// ── La escena: dos columnas, líneas que se cruzan y la que prende ───────────
const ficha = (x, i) => `<li class="${x.va ? 'si' : ''}" style="--i:${i}">${x.v ? `<span class="mini">${foto(x.v)}</span>` : ''}<span><b>${esc(x.t)}</b><small>${esc(x.p)}</small></span></li>`;
function escena(izq, der, tIzq, tDer, pares) { return `<div class="cruce" data-pares='${JSON.stringify(pares)}' data-a="cruce-ya"><svg aria-hidden="true"></svg><div><h2>${tIzq}</h2><ul>${izq.map(ficha).join('')}</ul></div><span class="nudo" aria-hidden="true">${icono('chispa')}</span><div><h2>${tDer}</h2><ul>${der.map(ficha).join('')}</ul></div><p class="sello-c${pares.length ? '' : ' no'}" role="status">${pares.length ? '¡Coincide!' : 'Todavía no'}</p></div>`; }
/** Dibuja las líneas según dónde quedó cada ficha. */
function trazar(c) {
  const R = c.getBoundingClientRect(), s = $('svg', c), [a, b] = $$('ul', c), n = $('.nudo', c).getBoundingClientRect(), cx = n.left + n.width / 2 - R.left, cy = n.top + n.height / 2 - R.top, pares = JSON.parse(c.dataset.pares);
  s.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
  const linea = (li, lado, va) => { const r = li.getBoundingClientRect(), x = (lado ? r.left : r.right) - R.left, y = r.top + r.height / 2 - R.top, m = (x + cx) / 2, d = lado ? `M${cx} ${cy}C${m} ${cy} ${m} ${y} ${x} ${y}` : `M${x} ${y}C${m} ${y} ${m} ${cy} ${cx} ${cy}`; return `<path d="${d}" pathLength="1"/>${va ? `<path class="va${lado ? ' dos' : ''}" d="${d}" pathLength="1"/>` : ''}`; };
  s.innerHTML = [...a.children].map((li, i) => linea(li, 0, pares.some((p) => p[0] === i))).join('') + [...b.children].map((li, i) => linea(li, 1, pares.some((p) => p[1] === i))).join('');
}
let turno = 0;
const terminar = (c) => { turno++; c.classList.remove('corre'); c.classList.add('listo'); for (const li of $$('li', c)) li.classList.remove('mira'); };
acciones['cruce-ya'] = (c) => { if (c.classList.contains('corre')) terminar(c); };
/** Pone en marcha la escena que haya en pantalla. `corre`: con la animación completa; si no, directo al final. */
export function ponerEnMarcha(corre) {
  const c = $('.cruce'); if (!c) return; trazar(c); new ResizeObserver(() => { if (c.isConnected) trazar(c); }).observe(c);
  if (!corre || quieto.matches) return terminar(c);
  const mio = ++turno, der = $$('ul', c)[1].children, pasos = Math.max(6, der.length * 2); c.classList.add('corre');
  for (let i = 0; i < pasos; i++) setTimeout(() => { if (mio !== turno) return; for (let k = 0; k < der.length; k++) der[k].classList.toggle('mira', k === i % der.length); }, 950 + i * 130);
  setTimeout(() => { if (mio === turno) terminar(c); }, 1000 + pasos * 130);
}
const mezcla = (va, otros, n) => { const o = otros.slice(0, Math.max(0, n - va.length)), l = [...o]; va.slice(0, n).forEach((x, i) => l.splice(Math.min(l.length, 1 + i * 2), 0, x)); return l; };
const comoAuto = (v, va) => ({ v, va, t: `${v.marca} ${v.modelo}`, p: precioDe(v) }), comoGente = (b, va) => ({ va, b, t: que(b), p: b.mia && !E.sombrero ? 'Vos' : b.cliente.nombre || 'Alguien' });

// ── Del lado de quien busca ─────────────────────────────────────────────────
let previo = {}, recien = null;
export const empezarCon = (f) => { previo = f; nav.ir('busco'); };
ruta('busco', 'autos', () => { const f = previo, hoy = new Date().getFullYear(); previo = {}; const pop = [...new Set(D.vehiculos.map((v) => v.modelo))].slice(0, 6);
  return `${cabeza({ t: 'Decí qué buscás', p: 'Lo cruzamos al instante con los autos de todas las agencias. Y si hoy no está, te avisamos apenas entre.', tono: 'violeta', volver: ['autos', 'Autos'] })}<div class="ancho angosto"><form class="form" data-f="busco">${campo('¿Qué auto?', 'q', { v: f.q, ph: 'Hilux, 208, Gol Trend…', ayuda: 'O dejalo vacío y elegí el tipo' })}<div class="tipos">${pop.map((m) => `<button type="button" data-a="pone-modelo" data-v="${esc(m)}">${esc(m)}</button>`).join('')}</div>
    ${opciones('Tipo', 'tipo', [['', 'Cualquiera'], ...Object.entries(RUBROS).slice(0, 5)], f.tipo || '')}<div class="dos-c">${campo('Precio hasta', 'tope', { v: f.tope, plata: 1, ph: '20.000.000' })}${campo('Año desde', 'anio', { v: f.anio, ops: [['', 'Cualquiera'], ...Array.from({ length: 20 }, (_, i) => [hoy - i, hoy - i])] })}</div>${opciones('¿Cómo pagás?', 'forma', FORMAS, FORMAS[0])}${opciones('¿Para cuándo?', 'cuando', CUANDO, CUANDO[1])}${misDatos()}<button class="boton">${icono('chispa')} Cruzar con las agencias</button><p class="nota">Las agencias ven tu nombre y qué buscás. Tu WhatsApp, recién cuando les contestás.</p></form></div>`; });
acciones['pone-modelo'] = (b, { v }) => { const q = $('#f-q'); q.value = v; q.focus({ preventScroll: true }); };
formularios.busco = (d) => { if (!d.q.trim() && !d.tipo && !numero(d.tope)) { avisar('Decinos el auto, el tipo o hasta cuánto', true); return $('#f-q').focus(); } if (!tomarDatos(d)) return; const b = nuevaBusqueda({ q: d.q.trim(), tipo: d.tipo, tope: numero(d.tope), anio: +d.anio || 0, forma: d.forma, cuando: d.cuando }); recien = b.id; nav.ir(`cruce-${b.id}`); };

ruta('cruce', 'autos', (id) => { const b = E.busquedas.find((x) => x.id === id && x.mia); if (!b) return falta();
  const l = paraEste(b), ok = l.map((x) => x.v), otros = D.vehiculos.filter((v) => !ok.includes(v)), der = mezcla(ok.map((v) => comoAuto(v, 1)), otros.map((v) => comoAuto(v)), 5), pares = der.map((x, i) => (x.va ? [0, i] : null)).filter(Boolean), par = l.length ? [] : parecidos(b);
  b.vistos = [...new Set([...b.vistos, ...ok.map((v) => v.id)])]; guardar();
  return `${cabeza({ t: que(b), p: b.anio || b.tope ? detalle(b) : 'En todas las agencias de Bell Ville', tono: 'violeta', volver: ['pedidos', 'Mis pedidos'] })}<div class="ancho angosto apila">${escena([{ t: que(b), p: b.tope ? `Hasta ${pesos(b.tope)}` : b.cuando, va: ok.length }], der, 'Buscás', 'En las agencias', pares)}
    <div class="tras">${l.length ? `<h2>${l.length === 1 ? 'Hay uno para vos' : `Hay ${l.length} para vos`}</h2><ul class="hallados">${l.map(({ v, c }) => `<li data-fl="a-${v.id}"><a href="#auto-${v.id}"><span class="foto" data-foto="${v.id}">${foto(v)}</span></a><div><h3><a href="#auto-${v.id}">${esc(v.marca)} ${esc(v.modelo)}</a></h3><p class="suave">${uso(v)} · ${esc(agDe(v).nombre)}</p><p class="precio">${precioDe(v)}</p><p class="porque">${c.si.map((t) => `<span>${icono('si')} ${t}</span>`).join('')}${c.pero.map((t) => `<span class="pero">${t}</span>`).join('')}</p><div class="acc"><a class="boton chico" href="#visita-${v.id}">Ir a verlo</a><button class="boton linea chico" data-a="preguntar" data-id="${v.id}">Preguntar</button></div></div></li>`).join('')}</ul>` : `<h2>Hoy no lo tiene nadie</h2><p>Tu búsqueda ya les llegó a las ${D.agencias.length} agencias. Si a una le entra, te escribe y te avisamos en Pedidos.</p>${par.length ? `<h2>Mientras tanto, parecidos</h2>${grilla(par)}` : ''}`}
      <div class="tipos envuelve"><button data-a="cruzar-otra" data-id="${b.id}">${icono('deshace')} Verlo otra vez</button><button data-a="borra-busqueda" data-id="${b.id}">${icono('borrar')} Ya no busco</button></div></div></div>`; });
acciones['cruzar-otra'] = () => { scrollTo({ top: 0, behavior: 'smooth' }); $('.cruce').classList.remove('listo'); ponerEnMarcha(true); };
acciones['borra-busqueda'] = (x, { id }) => { E.busquedas = E.busquedas.filter((b) => b.id !== id); guardar(); avisar('Listo, no te buscamos más'); if (location.hash.startsWith('#cruce')) nav.ir('pedidos'); else nav.fluir(); };
/** Para «Mis pedidos». */
export const tarjetaBusqueda = (b) => { const n = novedades(b).length, t = paraEste(b).length; return `<div class="franja ${n ? 'menta' : 'violeta-c'}" data-fl="${b.id}">${icono('chispa')}<a href="#cruce-${b.id}"><b>${esc(dicho(b))}</b><small>${n ? `¡Entró ${n === 1 ? 'uno' : n}! Miralo` : t ? plural(t, 'auto coincide', 'autos coinciden') : 'Buscando en las agencias'}</small></a><button data-a="borra-busqueda" data-id="${b.id}" aria-label="Dejar de buscar">${icono('cerrar')}</button></div>`; };

// ── Del lado de la agencia ──────────────────────────────────────────────────
const misAutos = () => D.vehiculos.filter((v) => v.agencia === E.sombrero), escrito = (b) => { const p = b.contactos?.[E.sombrero]; return p && E.pedidos.some((x) => x.id === p) ? p : null; };
const May = (t) => t && t[0].toUpperCase() + t.slice(1), detalle = (b) => May([b.anio && `desde ${b.anio}`, b.tope && `hasta ${pesos(b.tope)}`].filter(Boolean).join(', ')) || 'Sin tope de precio', PAGA = { 'De contado': 'de contado', 'En cuotas': 'en cuotas', 'Entrego mi usado': 'entrega su usado' };
const quienEs = (b) => `<span><b>${esc(que(b))}</b><small>${detalle(b)}</small><small>${esc(b.cliente.nombre || 'Alguien')}, ${PAGA[b.forma]}</small></span>`, letra = (b, t) => `<span class="av ${t}" aria-hidden="true">${esc((b.cliente.nombre || '?')[0])}</span>`;
const verlo = (p) => `<a class="boton linea chico" href="#atender-${p}">Ya le escribiste. Ver</a>`;
const persona = (b, l) => { const p = escrito(b), m = l[0]; return `<li class="gente" data-fl="${b.id}"><div class="g-t">${letra(b, 'violeta')}${quienEs(b)}${b.cuando === CUANDO[0] ? '<i class="apuro">Esta semana</i>' : ''}</div><div class="g-a"><span class="mini">${foto(m.v)}</span><span><b>${esc(m.v.marca)} ${esc(m.v.modelo)} ${m.v.anio}</b><small>${precioDe(m.v)}${m.c.pero.length ? ` · ${m.c.pero.join(' · ')}` : ''}</small></span></div>${p ? verlo(p) : `<button class="boton chico" data-a="ofrecer" data-id="${b.id}" data-v="${m.v.id}">¡Lo tengo!</button>`}</li>`; };
const otra = (b) => { const p = escrito(b); return `<li class="g-t">${letra(b, 'violeta-c')}${quienEs(b)}${p ? `<a class="chip" href="#atender-${p}">Ver</a>` : `<button class="chip" data-a="ofrecer" data-id="${b.id}" data-v="">Escribirle</button>`}</li>`; };
/** La solapa «Te buscan» del panel. */
export function panelBuscan() {
  const mios = misAutos(), si = quienBusca(mios), ids = new Set(si.map((x) => x.b.id)), no = E.busquedas.filter((b) => !ids.has(b.id)), falta = sinNadie();
  const izq = si.slice(0, 4), der = [...new Set(izq.map((x) => x.l[0].v))].slice(0, 4), otros = mios.filter((v) => !der.includes(v)).slice(0, Math.max(0, 3 - der.length)), D2 = [...der, ...otros];
  return `<div class="cuantos"><b data-n="${E.busquedas.length}" data-f="num" data-cero>${E.busquedas.length}</b><span>personas buscan auto ahora en Bell Ville${si.length ? `. <strong>A ${si.length} les sirve algo tuyo.</strong>` : '.'}</span></div>
    ${si.length ? `${escena(izq.map((x) => comoGente(x.b, 1)), D2.map((v) => comoAuto(v, der.includes(v))), 'Buscan', 'Tenés', izq.map((x, i) => [i, D2.indexOf(x.l[0].v)]))}<div class="tras"><h2 class="tit">Escribiles primero vos</h2><ul class="gentes">${si.map((x) => persona(x.b, x.l)).join('')}</ul></div>` : ''}
    ${no.length ? `<h2 class="tit">${si.length ? 'Otras búsquedas' : 'Lo que buscan'}</h2><p class="nota">Hoy no tenés lo que piden, pero quizás se lo conseguís.</p><ul class="otras">${no.map(otra).join('')}</ul>` : ''}
    ${falta.length ? `<h2 class="tit">Lo que piden y nadie tiene</h2><p class="nota">Una pista para tu próxima compra.</p><ul class="hace">${falta.map((x) => `<li>${esc(x.t)}<small>${plural(x.n, 'persona', 'personas')}${x.tope ? `, hasta ${pesos(x.tope)}` : ''}</small></li>`).join('')}</ul>` : ''}`;
}
export const cuantosBuscan = () => quienBusca(misAutos()).filter((x) => !escrito(x.b)).length;
/** Recién publicado: ¿alguien ya lo estaba buscando? */
ruta('coincide', '', (vid) => { const v = auto(vid), l = v ? quienBusca([v]) : []; if (!l.length || v.agencia !== E.sombrero) return falta(); return `${cabeza({ t: l.length === 1 ? 'Alguien ya lo busca' : `${l.length} personas ya lo buscan`, p: `Recién publicaste ${esc(v.marca)} ${esc(v.modelo)} ${v.anio}.`, tono: agDe(v).tono, volver: ['panel-autos', 'Mis autos'] })}<div class="ancho angosto apila">${escena(l.slice(0, 4).map((x) => comoGente(x.b, 1)), [comoAuto(v, 1)], 'Buscan', 'Publicaste', l.slice(0, 4).map((_, i) => [i, 0]))}<div class="tras"><ul class="gentes">${l.map((x) => persona(x.b, x.l)).join('')}</ul><a class="boton linea" href="#auto-${vid}">Ver cómo quedó publicado</a></div></div>`; });
acciones.ofrecer = (x, { id, v }) => { const b = E.busquedas.find((y) => y.id === id), a = v && auto(v), n = (b.cliente.nombre || '').split(' ')[0]; abrirHoja(`Escribile a ${esc(n || 'esta persona')}`, `<form class="form" data-f="ofrecer" data-id="${id}" data-v="${v}">${campo('Mensaje', 'texto', { largo: 4, req: 1, v: a ? `Hola ${n}, vi que buscás ${b.q ? que(b) : 'auto'}. Tengo un ${nombreDe(a)} ${a.anio} por ${precioDe(a)}. ¿Querés venir a verlo?` : `Hola ${n}, hoy no lo tengo, pero te lo puedo conseguir. ¿Te aviso cuando aparezca uno?` })}<button class="boton">${icono('manda')} Enviar</button><p class="nota">Vas a ver su WhatsApp cuando te conteste.</p></form>`); };
formularios.ofrecer = (d, f) => { const b = E.busquedas.find((y) => y.id === f.dataset.id), v = f.dataset.v && auto(f.dataset.v), yo = E.sombrero; const p = crearPedido({ tipo: 'encuentro', para: [yo], titulo: v ? `${v.marca} ${v.modelo} ${v.anio}` : `Te consiguen: ${que(b)}`, vid: v?.id || null, datos: [['Buscabas', dicho(b)]], cliente: b.cliente, mio: b.mia, sinVer: ['yo'], hilo: [{ de: yo, t: ahora(), texto: d.texto.trim() }] }); (b.contactos ||= {})[yo] = p.id; guardar(); hoja.close(); nav.fluir(); avisar(`${negocio(yo).nombre} ya le escribió`); };

/** La escena se pone en marcha al entrar; si se vuelve atrás o ya se vio, aparece terminada. */
nav.alEntrar = (h, adelante) => { if (!$('.cruce')) return; const c = h.startsWith('cruce-'); ponerEnMarcha(adelante && (!c || recien === h.slice(6))); if (c) recien = null; };
