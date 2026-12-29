// Todo lo que ayuda a leer un aviso: cuánto hace que está, si bajó, cómo se ubica entre los parecidos, qué detalles tiene y qué preguntaron otros.
import { $, $$, acciones, cambios, foto, plegable, hace, esc, num, pesos, precioDe, nombreDe, icono, E, D, auto, agDe } from './base.js';
import { VARIOS, plural } from './util.js';
import { COMBUSTIBLE, CONSUMO } from './saber.js';

export const surtidor = (v) => COMBUSTIBLE.find((x) => x.va(v.combustible));
/** Lo que gasta en combustible para andar esos kilómetros. */
export const gasta = (v, km = 1000) => Math.round(km / CONSUMO[v.rubro] * surtidor(v).precio);
export const dias = (v) => Math.max(0, Math.floor((Date.now() - new Date(v.publicado)) / 864e5));

/** Las señales del aviso, para negociar sabiendo. */
export function senales(v) {
  const d = dias(v), l = [];
  if (v.antes) l.push(`<span class="senal baja-p">${icono('bajo')} Bajó ${pesos(v.antes - v.precio)}<small>Antes ${pesos(v.antes)}</small></span>`);
  l.push(`<span class="senal">${icono('reloj')} ${d === 0 ? 'Publicado hoy' : d === 1 ? 'Publicado ayer' : `Hace ${d} días`}<small>${v.antes && v.bajo ? `Bajó ${hace(v.bajo)}` : d > 25 ? 'Buen momento para ofertar' : 'En POTE'}</small></span>`);
  const n = (v.guardas || 0) + (E.favs.includes(v.id) ? 1 : 0); if (n > 2) l.push(`<span class="senal">${icono('corazon')} Lo guardaron ${n}<small>personas</small></span>`);
  return `<div class="senales">${l.join('')}</div>`;
}

// ── La nube: precio y año de los del mismo tipo ─────────────────────────────
const M = (n) => `$ ${num(Math.round(n / 1e6))} M`;
function lindo(max) { for (const p of [2e6, 5e6, 1e7, 2e7]) if (max / p <= 5) return p; return 5e7; }
function nube(v) {
  const l = D.vehiculos.filter((x) => x.rubro === v.rubro && x.precio), W = 340, H = 210, iz = 46, ab = 26, ar = 12, de = 12;
  const a0 = Math.min(...l.map((x) => x.anio)) - 0.6, a1 = Math.max(...l.map((x) => x.anio)) + 0.6, paso = lindo(Math.max(...l.map((x) => x.precio))), tope = Math.ceil(Math.max(...l.map((x) => x.precio)) / paso) * paso;
  const X = (a) => iz + (a - a0) / (a1 - a0) * (W - iz - de), Y = (p) => H - ab - p / tope * (H - ab - ar), anios = [...new Set(l.map((x) => x.anio))].sort(), marcas = anios.filter((a, i) => i === 0 || i === anios.length - 1 || (i % 2 === 0 && anios.length - 1 - i > 1));
  const punto = (x) => `<circle class="${x.id === v.id ? 'este' : ''}" cx="${X(x.anio).toFixed(1)}" cy="${Y(x.precio).toFixed(1)}" r="${x.id === v.id ? 8 : 5}"/>`;
  return `<svg class="nube" viewBox="0 0 ${W} ${H}" role="img" aria-label="Precio y año de ${VARIOS[v.rubro]} publicados: ${l.length}. Este sale ${pesos(v.precio)} y es ${v.anio}.">${Array.from({ length: tope / paso + 1 }, (_, i) => `<line x1="${iz}" x2="${W - de}" y1="${Y(i * paso)}" y2="${Y(i * paso)}"/><text x="${iz - 7}" y="${Y(i * paso) + 4}" text-anchor="end">${i ? M(i * paso) : '0'}</text>`).join('')}${marcas.map((a) => `<text x="${X(a)}" y="${H - 7}" text-anchor="middle">${a}</text>`).join('')}${l.filter((x) => x.id !== v.id).map(punto).join('')}${punto(v)}${l.map((x) => `<circle class="toca" data-a="nube" data-id="${x.id}" cx="${X(x.anio).toFixed(1)}" cy="${Y(x.precio).toFixed(1)}" r="13"/>`).join('')}</svg>`;
}
const elDeLaNube = (x, v) => `<a class="nube-v" href="#auto-${x.id}"><span class="mini">${foto(x)}</span><span><b>${x.id === v.id ? 'Este: ' : ''}${esc(x.marca)} ${esc(x.modelo)} ${x.anio}</b><small>${pesos(x.precio)} · ${num(x.km)} km · ${esc(agDe(x).nombre)}</small></span>${x.id === v.id ? '' : icono('entra')}</a>`;
export function comoEsta(v) {
  if (!v.precio) return '';
  const l = D.vehiculos.filter((x) => x.rubro === v.rubro && x.precio && x.id !== v.id); if (l.length < 4) return '';
  const mejores = l.filter((x) => x.precio <= v.precio && x.anio >= v.anio && (x.km ?? 1e9) <= (v.km ?? 1e9)), [art, T] = VARIOS[v.rubro].split(' ');
  const dice = mejores.length ? `Hay ${plural(mejores.length, 'que sale lo mismo o menos, es igual de nuevo o más y tiene menos kilómetros', 'que salen lo mismo o menos, son igual de nuevos o más y tienen menos kilómetros')}. Compará antes de decidir.` : `Entre los publicados, ninguno le gana a la vez en precio, año y kilómetros.`;
  return `<section class="tarj" id="como"><h2>Al lado de ${art === 'las' ? 'las otras' : 'los otros'} ${T}</h2><p>${dice}</p>${nube(v)}<div id="nube-v" aria-live="polite">${elDeLaNube(v, v)}</div>${mejores.length ? `<button class="mas" data-a="comparar-con" data-id="${v.id}" data-con="${mejores.sort((a, b) => a.precio - b.precio)[0].id}">${icono('comparar')} Comparar con el ${esc(mejores[0].marca)} ${esc(mejores[0].modelo)}</button>` : ''}<p class="nota">Cada punto es un auto publicado en POTE: tocalo para ver cuál es. Son precios de venta pedidos, no una tasación.</p></section>`;
}
acciones.nube = (c, { id }) => { const v = auto($('.fauto').dataset.id), x = auto(id), s = c.closest('svg'); $$('.elegido', s).forEach((e) => e.classList.remove('elegido')); const i = [...$$('.toca', s)].indexOf(c), l = D.vehiculos.filter((y) => y.rubro === v.rubro && y.precio); if (l[i]) { const p = $$('circle:not(.toca)', s).find((e) => e.getAttribute('cx') === c.getAttribute('cx') && e.getAttribute('cy') === c.getAttribute('cy')); p?.classList.add('elegido'); } $('#nube-v').innerHTML = elDeLaNube(x, v); };

// ── Mirala de cerca: los puntos que la agencia marcó sobre la foto ──────────
export const cerca = (v) => { const l = v.puntos || []; if (!l.length || !v.fotos?.length) return ''; return `<section class="tarj cerca"><h2>De cerca</h2><p>Lo bueno y lo que hay que saber, marcado por la agencia.</p><div class="c-foto">${foto(v)}${l.map((p, i) => `<button class="pto${p.ok ? ' ok' : ''}" data-a="punto" data-i="${i}" style="left:${p.x}%;top:${p.y}%" aria-pressed="${!i}" aria-label="${esc(p.t)}"><span>${icono(p.ok ? 'si' : 'ojo')}</span></button>`).join('')}</div><ul>${l.map((p, i) => `<li data-i="${i}" class="${i ? '' : 'va'}"><button data-a="punto" data-i="${i}"><i class="${p.ok ? 'ok' : ''}">${icono(p.ok ? 'si' : 'ojo')}</i><span><b>${esc(p.t)}</b><small>${esc(p.d)}</small></span></button></li>`).join('')}</ul></section>`; };
acciones.punto = (b, { i }) => { const s = b.closest('.cerca'); for (const e of $$('.pto', s)) e.setAttribute('aria-pressed', e.dataset.i === i); for (const e of $$('li', s)) e.classList.toggle('va', e.dataset.i === i); };

// ── Lo que preguntaron otros ────────────────────────────────────────────────
/** Las de ejemplo más las que se contestaron acá, siempre sin decir de quién son. */
export function preguntas(v) {
  const l = [...E.pedidos.filter((p) => p.tipo === 'consulta' && p.vid === v.id && p.publica).map((p) => { const q = p.hilo.find((m) => m.de === 'yo'), r = p.hilo.find((m) => m.de !== 'yo' && m.texto); return q && { q: q.texto, r: r?.texto, t: q.t, mia: p.mio }; }).filter((x) => x && (x.r || x.mia)), ...(v.preguntas || [])];
  return `<section class="tarj"><h2>Preguntas${l.length ? ` <small>${l.length}</small>` : ''}</h2>${l.length ? `<dl class="pregs">${l.slice(0, 5).map((x) => `<div><dt>${esc(x.q)}</dt><dd>${x.r ? esc(x.r) : '<em>Esperando respuesta</em>'}<small>${x.mia ? 'Tu pregunta, ' : ''}${hace(x.t)}</small></dd></div>`).join('')}</dl>` : '<p>Todavía nadie preguntó. Rompé el hielo.</p>'}<button class="boton linea" data-a="preguntar" data-id="${v.id}">${icono('dialogo')} Hacer una pregunta</button></section>`;
}
