// Piezas que comparten todas las pantallas: botones, formularios, logos, tarjetas y avisos.
import { esc, num, pesos, numero, dibujo, nombreDe, precioDe, plano } from './util.js';
import { icono } from './iconos.js';
import { fluye } from './movimiento.js';
import { E, D, guardar, auto, agDe, miAuto, nombreMio, abierto, turnos, isoDia, negocio, TIPOS, pasosDe, terminado, estadoDe, opinionesDe } from './datos.js';

export const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
export const calma = matchMedia('(prefers-reduced-motion:reduce)');

// Cada módulo anota acá sus pantallas y lo que hace cada botón, formulario o campo.
export const rutas = {}, acciones = {}, formularios = {}, cambios = {}, HERRAMIENTAS = [];
export const ruta = (nombre, menu, vista) => { rutas[nombre] = { menu, vista }; };
/** Anota una herramienta en el buscador general. */
export const herramienta = (hash, titulo, bajada, ic, tono, palabras = '') => { const h = { hash, titulo, bajada, ic, tono, palabras: plano(`${titulo} ${bajada} ${palabras}`) }; HERRAMIENTAS.push(h); return h; };
export const nav = { ir(h) { location.hash = h; }, repintar() {}, atras() {}, alEntrar() {}, tildo: [], fluir() { return fluye(() => { nav.repintar(); $('#pagina').classList.add('llego'); }); } };

// ── Avisos y hojas ──────────────────────────────────────────────────────────
let reloj;
export function avisar(t, mal) { const a = $('#aviso'); (hoja.open ? hoja : document.body).append(a); a.textContent = t; a.className = `aviso ver${mal ? ' mal' : ''}`; clearTimeout(reloj); reloj = setTimeout(() => { a.className = 'aviso'; }, mal ? 4500 : 2600); }
export const hoja = $('#hoja');
export function abrirHoja(titulo, html) { document.body.append($('#aviso')); hoja.innerHTML = `<header class="h-cab"><h2>${titulo}</h2><button data-a="cierra-hoja" aria-label="Cerrar">${icono('cerrar')}</button></header>${html}`; if (!hoja.open) hoja.showModal(); }
acciones['cierra-hoja'] = () => hoja.close();

// ── Logos ───────────────────────────────────────────────────────────────────
// Inventados para la prueba: una sola tinta; --hueco es el color de lo calado. Con agencias reales va su logo.
const LOGOS = {
  'automotores-del-centro': '<path d="M80 24a40 40 0 1 0 0 52" fill="none" stroke="currentColor" stroke-width="17"/><path d="M50 27 73 73H57l-7-15-7 15H27z" fill="currentColor"/>',
  'ruta-9-motors': '<path d="M50 3c13 8 28 10 42 8 3 40-6 70-42 87C14 81 5 51 8 11c14 2 29 0 42-8z" fill="currentColor"/><g fill="none" stroke="var(--hueco,var(--f))" stroke-width="13"><circle cx="50" cy="39" r="15"/><path d="M65 39c0 22-8 33-25 38"/></g>',
  'garage-espana': '<path d="M4 42 50 6l46 36v54H4z" fill="currentColor"/><path d="M20 53h60M20 68h60M20 83h60" stroke="var(--hueco,var(--f))" stroke-width="8"/>',
  'costanera-autos': '<path d="M18 45a32 32 0 0 1 64 0z" fill="currentColor"/><path d="M-14 59q16-13 32 0t32 0 32 0 32 0M-14 74q16-13 32 0t32 0 32 0 32 0M-14 89q16-13 32 0t32 0 32 0 32 0" fill="none" stroke="currentColor" stroke-width="9"/>',
  'doble-via-autos': '<path d="M6 8h28l26 42-26 42H6l26-42zM50 8h28l26 42-26 42H50l26-42z" fill="currentColor"/>',
  'el-molino-usados': '<path d="M50 50V2c22 0 30 14 30 26zM50 50h48c0 22-14 30-26 30zM50 50v48c-22 0-30-14-30-26zM50 50H2c0-22 14-30 26-30z" fill="currentColor"/><circle cx="50" cy="50" r="8" fill="var(--hueco,var(--f))"/>',
  'norte-automoviles': '<path d="M50 0 92 96 50 74 8 96z" fill="currentColor"/><path d="M50 24v50l26 13z" fill="var(--hueco,var(--f))"/>',
};
export const logo = (a) => (a.logo ? `<img class="logo imagen" src="${esc(a.logo)}" alt="" loading="lazy" data-tono-logo>` : LOGOS[a.slug] ? `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true">${LOGOS[a.slug]}</svg>` : null);
/** En los cortes, quien no tiene logo va con su inicial gigante. */
export const logoGrande = (a) => logo(a) || `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="86" text-anchor="middle" fill="currentColor" font-family="Display" font-weight="900" font-size="112">${esc(a.nombre[0])}</text></svg>`;
export const av = (a, clase = '') => `<span class="av ${a.tono} ${clase}" aria-hidden="true">${logo(a) || esc(a.sigla)}</span>`;
export const redondo = (ic, tono) => `<span class="av ${tono}" aria-hidden="true">${icono(ic)}</span>`;

// ── Autos ───────────────────────────────────────────────────────────────────
export const foto = (v, i = 0) => (v.fotos?.[i] ? `<img src="${esc(v.fotos[i])}" alt="${esc(nombreDe(v))} ${v.anio}" draggable="false">` : dibujo(v));
export const esCero = (v) => v.km === 0;
export const uso = (v) => `${v.anio} · ${v.km == null ? 'km a consultar' : `${num(v.km)} km`}`;
export const cora = (v) => `<button class="cora" data-a="fav" data-id="${esc(v.id)}" aria-pressed="${E.favs.includes(v.id)}" aria-label="Guardar ${esc(v.marca)} ${esc(v.modelo)}">${icono('corazon')}</button>`;
export const grilla = (l, extra = () => '', comparar = false) => `<div class="grilla">${l.map((v) => `<article class="auto" data-fl="a-${esc(v.id)}"><a href="#auto-${esc(v.id)}"><span class="foto" data-foto="${esc(v.id)}">${foto(v)}${v.estado === 'reservado' ? '<i class="cinta">Reservado</i>' : ''}</span><b>${esc(v.marca)} ${esc(v.modelo)}</b><span class="p">${precioDe(v)}</span>${v.antes ? `<span class="bajo">${icono('bajo')} Bajó ${pesos(v.antes - v.precio)}</span>` : ''}<small>${uso(v)}</small>${extra(v)}</a>${comparar ? `<button class="elige" data-a="comparar" data-id="${esc(v.id)}" aria-pressed="${E.comparar.includes(v.id)}" aria-label="Comparar ${esc(v.marca)} ${esc(v.modelo)}">${icono('comparar')}</button>` : ''}</article>`).join('')}</div>`;
/** Guarda o saca un auto. Recuerda el precio de ese día, para avisar si después baja. */
export function guardarAuto(id, si) { E.favs = E.favs.filter((x) => x !== id); if (si) { E.favs.unshift(id); E.favPrecio[id] = auto(id)?.precio || 0; } else delete E.favPrecio[id]; guardar(); }
acciones.fav = (b, { id }) => { const ya = E.favs.includes(id); guardarAuto(id, !ya); for (const e of $$('[data-a=fav]')) if (e.dataset.id === id) e.setAttribute('aria-pressed', !ya); nav.cabecera?.(); };

// ── Bloques ─────────────────────────────────────────────────────────────────
export const cabeza = ({ t, p = '', tono = 'violeta', volver, extra = '' }) => `<header class="perfil-c ${tono}"><div class="ancho">${volver ? `<button class="volver" data-a="volver" data-h="${volver[0]}">${icono('vuelve')} ${volver[1]}</button>` : ''}<h1${t.length > 22 ? ' class="largo"' : ''}>${esc(t)}</h1>${p ? `<p>${p}</p>` : ''}${extra}</div></header>`;
acciones.volver = (b, { h }) => nav.atras(h || '');
/** Botones grandes de las herramientas de un rubro: el primero ocupa todo el ancho. */
export const utiles = (l) => `<div class="utiles">${l.map((h) => `<a class="util ${h.tono}" href="#${h.hash}">${icono(h.ic)}<span><b>${h.titulo}</b><small>${h.bajada}</small></span></a>`).join('')}</div>`;
/** Las mismas herramientas, chicas y en fila, para no tapar el listado. */
export const atajos = (l) => `<nav class="atajos" aria-label="Te ayudamos">${l.map((h) => `<a class="${h.tono}" href="#${h.hash}">${icono(h.ic)}<b>${h.titulo}</b></a>`).join('')}</nav>`;
/** Opiniones de un comercio: solo opina quien terminó un pedido. */
export function opiniones(id) { const l = opinionesDe(id), m = l.length ? l.reduce((s, o) => s + o.n, 0) / l.length : 0; return `<h2 class="tit">Opiniones</h2>${l.length ? `<div class="op-t"><b>${m.toFixed(1).replace('.', ',')}</b><span>${estrellas(m)}<small>${l.length === 1 ? '1 opinión' : `${l.length} opiniones`}</small></span></div><ul class="ops-l">${l.slice(0, 6).map((o) => `<li>${estrellas(o.n)}${o.texto ? `<p>${esc(o.texto)}</p>` : ''}<small>${esc(o.quien || 'Alguien')} · ${esc(o.que)} · ${hace(o.t)}</small></li>`).join('')}</ul>` : '<p class="nota">Nadie opinó todavía. Solo puede hacerlo quien terminó un pedido acá.</p>'}`; }
export const fila = (h, izq, t, p, der = icono('entra')) => `<li><a href="#${h}">${izq}<span><b>${t}</b>${p ? `<small>${p}</small>` : ''}</span>${der}</a></li>`;
export const filas = (l) => `<ul class="filas">${l.join('')}</ul>`;
export const estado = (n) => { const a = abierto(n); return `<span class="abierto${a.si ? ' si' : ''}">${a.t}</span>`; };
export const llegar = (n) => `<a class="boton linea" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${n.direccion}, Bell Ville, Córdoba`)}">${icono('lugar')} Cómo llegar</a>`;
export const vacio = (t, h, b) => `<div class="vacio"><p>${t}</p>${h != null ? `<a class="boton" href="#${h}">${b}</a>` : ''}</div>`;
export const falta = () => `<div class="ancho">${vacio('Eso ya no está publicado.', '', 'Ir al inicio')}</div>`;
export const plegable = (t, html, { ic, abierto: ab, id = '' } = {}) => `<details class="pliega"${ab ? ' open' : ''}${id ? ` id="${id}"` : ''}><summary>${ic ? icono(ic) : ''}<span>${t}</span>${icono('baja', 'fl')}</summary><div class="dentro">${html}</div></details>`;
export const fecha = (iso, op = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(iso.length === 10 ? iso + 'T12:00' : iso).toLocaleDateString('es-AR', op);
export const hoyIso = () => isoDia(new Date());
export const faltan = (iso) => Math.round((new Date(iso + 'T12:00') - new Date(hoyIso() + 'T12:00')) / 864e5);
export function hace(t) { const m = Math.round((Date.now() - new Date(t)) / 60e3); if (m < 1) return 'recién'; if (m < 60) return `hace ${m} min`; if (m < 1440) return `hace ${Math.round(m / 60)} h`; const d = Math.round(m / 1440); return d === 1 ? 'ayer' : d < 30 ? `hace ${d} días` : fecha(t, { day: 'numeric', month: 'short' }); }

/** Lista para ir tildando; lo tildado queda guardado. `l`: [clave, texto, aclaración]. */
export const tildes = (grupo, l) => `<ul class="tildes">${l.map(([k, t, p]) => { const id = `${grupo}-${k}`; return `<li><label><input type="checkbox" data-c="tilde" id="t-${id}" value="${id}"${E.marcas[id] ? ' checked' : ''}><span><b>${t}</b>${p ? `<small>${p}</small>` : ''}</span></label></li>`; }).join('')}</ul>`;
export const tildados = (grupo, l) => l.filter(([k]) => E.marcas[`${grupo}-${k}`]).length;
cambios.tilde = (e) => { if (e.checked) E.marcas[e.value] = 1; else delete E.marcas[e.value]; guardar(); for (const f of nav.tildo) f(e); };

// ── Formularios ─────────────────────────────────────────────────────────────
export function campo(t, name, o = {}) {
  const id = `f-${name}`, comun = `id="${id}" name="${name}"${o.req ? ' required' : ''}${o.c ? ` data-c="${o.c}"` : ''}`;
  const c = o.ops ? `<select ${comun}>${o.ops.map((x) => { const [k, n] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${String(o.v ?? '') === String(k) ? ' selected' : ''}>${esc(n)}</option>`; }).join('')}</select>`
    : o.largo ? `<textarea ${comun} rows="${o.largo}" maxlength="500" placeholder="${esc(o.ph || '')}">${esc(o.v || '')}</textarea>`
    : `<input ${comun} type="${o.tipo || 'text'}" value="${esc(o.v ?? '')}" placeholder="${esc(o.ph || '')}"${o.plata || o.num ? ' inputmode="numeric"' : ''}${o.plata ? ' data-plata' : ''}${o.min ? ` min="${o.min}"` : ''}${o.max ? ` max="${o.max}"` : ''} maxlength="${o.tope || 90}" autocomplete="${o.auto || 'off'}">`;
  return `<label class="campo${o.medio ? ' medio' : ''}"${o.oculto ? ' hidden' : ''} data-campo="${name}"><span>${t}</span>${c}${o.ayuda ? `<small>${o.ayuda}</small>` : ''}</label>`;
}
/** Opciones para tocar, en vez de un menú. */
export const opciones = (t, name, l, v, o = {}) => `<fieldset class="ops"><legend>${t}</legend><div>${l.map((x, i) => { const [k, n] = Array.isArray(x) ? x : [x, x]; return `<label><input type="${o.varias ? 'checkbox' : 'radio'}" name="${name}" id="f-${name}-${i}" value="${esc(k)}"${o.c ? ` data-c="${o.c}"` : ''}${(o.varias ? (v || []).includes(k) : String(v) === String(k)) ? ' checked' : ''}${o.req && !o.varias ? ' required' : ''}><span>${n}</span></label>`; }).join('')}</div></fieldset>`;
export const misDatos = () => `<div class="dos-c">${campo('Tu nombre', 'nombre', { v: E.yo.nombre, req: 1, auto: 'name' })}${campo('Tu WhatsApp', 'whatsapp', { v: E.yo.whatsapp, req: 1, tipo: 'tel', ph: '3537 555000', auto: 'tel-national' })}</div>`;
/** Recuerda nombre y WhatsApp; devuelve false (y avisa) si el número no sirve. */
export function tomarDatos(d) { const tel = String(d.whatsapp).replace(/\D/g, '').replace(/^0+/, ''); if (tel.length < 10 || tel.length > 13) { avisar('Escribí el WhatsApp con la característica, sin 0 ni 15', true); $('#f-whatsapp')?.focus(); return false; } E.yo = { nombre: d.nombre.trim(), whatsapp: d.whatsapp.trim() }; return true; }
/** ¿De qué auto hablamos? Los míos, uno en venta u otro escrito a mano. */
export function eligeAuto(v = '', t = '¿Qué auto?') {
  const mios = E.autos.map((a) => [`m:${a.id}`, nombreMio(a)]), en = [...new Set([...(v.startsWith('v:') ? [v.slice(2)] : []), ...E.favs])].map(auto).filter(Boolean).map((x) => [`v:${x.id}`, `${x.marca} ${x.modelo} ${x.anio}`]);
  const val = v || mios[0]?.[0] || 'otro', g = (n, l) => (l.length ? `<optgroup label="${n}">${l.map(([k, x]) => `<option value="${k}"${k === val ? ' selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : '');
  return `<label class="campo"><span>${t}</span><select id="f-cual" name="cual" data-c="cual">${g('Mi auto', mios)}${g('Los que estoy mirando', en)}<option value="otro"${val === 'otro' ? ' selected' : ''}>Otro, lo escribo</option></select></label>${campo('Marca, modelo y año', 'otro', { ph: 'Ford Ka 2017', oculto: val !== 'otro' })}`;
}
cambios.cual = (e) => { const o = $('[data-campo=otro]'); if (o) { o.hidden = e.value !== 'otro'; if (!o.hidden) $('input', o).focus(); } };
export function queAuto(d) {
  const [k, id] = String(d.cual || '').split(':');
  if (k === 'm') { const a = miAuto(id); return { texto: nombreMio(a), auto: a.id, dato: a }; }
  if (k === 'v') { const v = auto(id); return { texto: `${v.marca} ${v.modelo} ${v.anio}`, vid: v.id, dato: v }; }
  if (!d.otro?.trim()) { avisar('Contanos qué auto es', true); $('#f-otro')?.focus(); return null; }
  return { texto: d.otro.trim() };
}
/** Pone los puntos de los miles mientras se escribe, sin mover el cursor de lugar. */
export function conPuntos(e) { const der = e.value.slice(e.selectionStart).replace(/\D/g, '').length, n = numero(e.value); e.value = n == null ? '' : num(n); let i = e.value.length; for (let k = der; k > 0 && i > 0; i--) if (/\d/.test(e.value[i - 1])) k--; e.setSelectionRange(i, i); }
/** A quién se le manda: todos tildados. */
/** `ya`: es urgente, así que quedan elegidos los que están abiertos (o todos, si no hay ninguno). */
export const aQuienes = (l, t = 'Se lo mandamos a', ya = false) => { const hay = ya && l.some((n) => abierto(n).si); return `<fieldset class="quienes"><legend>${t}</legend>${l.map((n) => `<label><input type="checkbox" name="para" id="f-para-${n.id}" value="${n.id}"${!hay || abierto(n).si ? ' checked' : ''}>${av(n)}<span><b>${esc(n.nombre)}</b><small>${estado(n)}</small></span></label>`).join('')}</fieldset>`; };
export const elegidos = (d) => { const l = [].concat(d.para || []); if (!l.length) avisar('Elegí al menos uno', true); return l; };

// ── Agenda: día y hora según el horario de cada negocio ─────────────────────
let agendaDe = null, agendaDia = '';
export function agenda(n, cada) {
  agendaDe = { n, cada }; const l = turnos(n, cada); agendaDia = l[0]?.dia || '';
  return l.length ? `<fieldset class="agenda"><legend>Día</legend><div class="dias">${l.map((x, i) => `<label><input type="radio" name="dia" id="f-dia-${i}" value="${x.dia}" data-c="dia"${i ? '' : ' checked'}><span><small>${fecha(x.dia, { weekday: 'short' }).replace('.', '')}</small><b>${x.f.getDate()}</b><small>${fecha(x.dia, { month: 'short' }).replace('.', '')}</small></span></label>`).join('')}</div></fieldset><fieldset class="agenda"><legend>Hora</legend><div class="horas" id="horas">${horas(l[0])}</div></fieldset>` : '<p class="nota">No quedan turnos en los próximos días.</p>';
}
const horas = (x) => x.libres.map((h, i) => `<label><input type="radio" name="hora" id="f-hora-${i}" value="${h}" required><span>${h}</span></label>`).join('');
cambios.dia = (e) => { agendaDia = e.value; $('#horas').innerHTML = horas(turnos(agendaDe.n, agendaDe.cada).find((x) => x.dia === agendaDia)); };
export const cuandoTurno = (t) => `${fecha(t.dia)} a las ${t.hora}`;

// ── Pedidos: la tarjeta y la barra de pasos ─────────────────────────────────
export const barraPasos = (p) => { const l = pasosDe(p); return `<ol class="avance${p.cancelado ? ' cancelado' : ''}">${l.map((t, i) => `<li${i <= p.paso ? ' class="ya"' : ''}${i === p.paso ? ' aria-current="step"' : ''}>${t}</li>`).join('')}</ol>`; };
export function tarjetaPedido(p, hash, quien) {
  const T = TIPOS[p.tipo], n = p.para.map(negocio).filter(Boolean), otro = quien === 'yo' ? (p.elegido ? negocio(p.elegido)?.nombre : n.length > 1 ? `${n.length} comercios` : n[0]?.nombre) : p.cliente.nombre;
  return `<li><a href="#${hash}" class="ped${terminado(p) ? ' fin' : ''}">${redondo(T.i, T.tono)}<span><b>${esc(p.titulo)}</b><small>${T.n} · ${esc(otro || '')} · ${hace(p.t)}</small><em>${estadoDe(p)}${p.turno && !terminado(p) ? ` · ${fecha(p.turno.dia, { weekday: 'short', day: 'numeric', month: 'short' })} ${p.turno.hora}` : ''}</em></span>${p.sinVer.includes(quien) ? '<i class="nuevo">Nuevo</i>' : icono('entra')}</a></li>`;
}
/** Después de mandar algo: pantalla del pedido, con un aviso. */
export const enviado = (p, t = 'Listo, ya lo mandamos') => { avisar(t); nav.ir(`pedido-${p.id}`); };
export { esc, num, pesos, numero, nombreDe, precioDe, plano, icono, E, D, guardar, auto, agDe, negocio, miAuto, nombreMio };
/** Achica una foto del teléfono antes de guardarla: el lugar es poco. */
export const achicar = (file, max = 960) => new Promise((si, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('Esa foto no se pudo abrir')); }; im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); si(c.toDataURL('image/jpeg', 0.72)); }; im.src = u; });
/** Una fecha para el calendario de Google del teléfono. */
export const alCalendario = (t, dia, hora) => { const f = (d) => d.toISOString().replace(/[-:]|\.\d+/g, ''), a = new Date(`${dia}T${hora || '12:00'}`), d = dia.replace(/-/g, ''), m = new Date(a.getTime() + 864e5); return `<a class="chip" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(t)}&dates=${hora ? `${f(a)}/${f(new Date(a.getTime() + 36e5))}` : `${d}/${isoDia(m).replace(/-/g, '')}`}">${icono('agenda')} Al calendario</a>`; };

// ── Estrellas y cuenta regresiva ────────────────────────────────────────────
export const estrellas = (n) => `<span class="estrellas" role="img" aria-label="${String(n).replace('.', ',')} de 5">${[1, 2, 3, 4, 5].map((i) => icono('estrella', i <= Math.round(n) ? 'ya' : '')).join('')}</span>`;
/** Cuánto falta para una fecha y hora, en palabras. */
export function queda(iso) { const m = Math.round((new Date(iso) - Date.now()) / 6e4); if (m <= 0) return null; if (m < 60) return `${m} min`; const h = Math.floor(m / 60); return h < 48 ? `${h} h${m % 60 && h < 6 ? ` ${m % 60} min` : ''}` : `${Math.round(h / 24)} días`; }
