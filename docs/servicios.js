// La página de cada rubro, la de cada comercio y el buscador de todo POTE.
import { $, $$, ruta, acciones, cambios, HERRAMIENTAS, cabeza, utiles, fila, filas, redondo, av, opiniones, grilla, estado, llegar, foto, uso, falta, vacio, esc, pesos, plano, icono, D, nombreDe, precioDe } from './base.js';
import { GRUPOS, deRubro } from './datos.js';
import { CATEGORIAS, plural } from './util.js';
import { H as SEG, aseguradoras } from './seguros.js?v=5';
import { H as TAL } from './taller.js';
import { H as GOM } from './gomeria.js';
import { H as LAV, preciosDe } from './lavado.js';
import { regaloDe, listaServicios } from './comercio.js';
import { H as REP, vidriera } from './repuestos.js';
import { halla, hablaDePieza, nombreDe as nombreR, paraQuien } from './stock.js';
import { H as GES } from './gestoria.js';
import { HV } from './viaje.js';
import { filtrar, F } from './autos.js';
import { entender, entendido } from './entender.js';
import { nav } from './base.js';

const UTILES = { seguros: SEG, arreglo: TAL, repuestos: REP, gomerias: GOM, lavado: LAV, gestoria: GES }, BAJADA = { seguros: 'Elegí bien, compará precios y sabé qué hacer si chocás.', arreglo: 'De entender qué le pasa a sacar el turno.', repuestos: 'Buscá el que necesitás y mirá quién lo tiene.', gomerias: 'Traslados, cubiertas, alineación y ayuda si pinchaste.', lavado: 'Precios a la vista, turno y cómo llegar.', gestoria: 'Qué llevar, cuánto sale y quién te lo hace.' };
let rubro = '', de = null;
const lineas = (l) => filas(l.map((c) => fila(`comercio-${c.id}`, av(c), esc(c.nombre), `${CATEGORIAS[c.categoria].nombre} · ${estado(c)}`)));
const cual = () => (rubro ? [rubro] : GRUPOS[de].c).flatMap((c) => deRubro(c));
ruta('servicio', 'servicios', (k) => { const g = GRUPOS[k]; if (!g) return falta(); if (de !== k) rubro = ''; de = k; return `${cabeza({ t: g.t, p: BAJADA[k], tono: g.tono, volver: ['', 'Inicio'] })}<div class="ancho">${k === 'seguros' ? aseguradoras() : ''}${utiles(UTILES[k])}<h2 class="tit">En Bell Ville</h2>${g.c.length > 1 ? `<div class="tipos" role="group" aria-label="Rubro">${[['', 'Todos'], ...g.c.map((c) => [c, CATEGORIAS[c].nombre])].map(([c, t]) => `<button data-a="rubro" data-v="${c}" aria-pressed="${rubro === c}">${t}</button>`).join('')}</div>` : ''}<div id="filas">${lineas(cual())}</div></div>`; });
acciones.rubro = (b, { v }) => { rubro = v; for (const e of $$('[data-a=rubro]')) e.setAttribute('aria-pressed', e === b); $('#filas').innerHTML = lineas(cual()); };

const ACCION = { seguros: (c) => ['cotizar', 'Cotizar'], mecanica: (c) => [`turno-${c.id}`, 'Sacar turno'], service: (c) => [`turno-${c.id}`, 'Sacar turno'], repuestos: (c) => [`pedir-repuesto-${c.id}`, 'Pedir un repuesto'], lavadero: (c) => [`lavar-${c.id}`, 'Sacar turno'], detail: (c) => [`lavar-${c.id}`, 'Sacar turno'], grua: (c) => [`grua-${c.id}`, 'Pedir la grúa'], gomeria: (c) => [`alineacion-${c.id}`, 'Sacar turno'], gestoria: () => ['tramites', 'Pedir un trámite'] };
/** Lo que se le puede pedir a esa gomería, según lo que hace. */
const pideGoma = (c) => { const hace = (x) => (c.etiquetas || []).some((e) => e.toLowerCase().includes(x)); return `<div class="tipos envuelve con-aire">${hace('nuevas') ? `<a class="chip" href="#cubiertas-nuevas-${c.id}">${icono('gomeria')} Precio de cubiertas</a>` : ''}${hace('auxilio') ? `<a class="chip" href="#pinchadura-${c.id}">${icono('salvavidas')} Pinché</a>` : ''}</div>`; };
ruta('comercio', 'servicios', (id) => { const c = D.comercios.find((x) => x.id === id); if (!c) return falta(); const g = Object.keys(GRUPOS).find((k) => GRUPOS[k].c.includes(c.categoria)), [h, t] = ACCION[c.categoria](c), otros = deRubro(...GRUPOS[g].c).filter((x) => x.id !== c.id);
  return `${cabeza({ t: c.nombre, p: esc(c.descripcion), tono: c.tono, volver: [`servicio-${g}`, { seguros: 'Seguros', arreglo: 'Arreglarlo', repuestos: 'Repuestos', gomerias: 'Grúa y gomerías', lavado: 'Lavaderos', gestoria: 'Los papeles' }[g]], extra: `<p class="datos"><span>${icono('lugar')} ${esc(c.direccion)}, Bell Ville</span><span>${icono('reloj')} <span>${esc(c.horario)}<br>${estado(c)}</span></span></p><div class="dos-b"><a class="boton" href="#${h}">${t}</a>${llegar(c)}</div>` })}<div class="ancho">${c.categoria === 'gomeria' ? pideGoma(c) : ''}${regaloDe(c)}${preciosDe(c)}${listaServicios(c)}${vidriera(c)}${c.etiquetas?.length ? `<h2 class="tit">Qué hace</h2><ul class="hace">${c.etiquetas.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}${opiniones(c.id)}${otros.length ? `<h2 class="tit">También en Bell Ville</h2>${lineas(otros)}` : ''}</div>`; });

const BLOQUES = [['Comprar', 'violeta', ['autos', 'guia', 'desliza', 'busco', 'alcanza', 'compra', 'usado', 'financiacion']], ['Asegurarlo', 'lila', ['cotizar', 'cotizaciones', 'coberturas', 'choque']], ['Arreglarlo', 'pino', ['sintomas', 'presupuesto', 'auxilio', 'plan', 'viaje']], ['Casas de repuestos', 'coral', ['repuesto', 'pedir-repuesto']], ['Servicio de grúa y gomerías', 'ama', ['grua', 'cubiertas-nuevas', 'alineacion', 'pinchadura', 'cubiertas']], ['Lavaderos y Car Detail', 'agua', ['lavado', 'cuidado']], ['Los papeles', 'noche', ['transferencia', 'costo', 'tramites', 'palabras']]];
ruta('servicios', 'servicios', () => `<div class="ancho busca"><h1>Todo para tu auto</h1><input id="b-q" type="search" data-c="busca" placeholder="Frenos, transferir, granizo, Hilux…" aria-label="Buscar en POTE" autocomplete="off"><div id="busca">${mapa()}</div></div>`);
const una = (h) => HERRAMIENTAS.find((x) => x.hash === h) || { hash: h, titulo: 'Financiar un auto', bajada: 'Cuotas con la Mutual Bell', ic: 'cuotas', tono: 'menta' };
const mapa = () => BLOQUES.map(([t, tono, l]) => `<h2 class="tit">${t}</h2>${filas(l.map((h) => { const x = una(h); return fila(h, redondo(x.ic, tono), x.titulo, x.bajada); }))}`).join('') + `<h2 class="tit">Para comercios</h2>${filas([fila('trabajar', redondo('trabajo', 'noche'), 'Tengo una agencia o un comercio', 'Publicá autos y contestá pedidos')])}`;
/** Busca en todo: herramientas, autos, agencias y comercios. Los autos se buscan como en «Autos», entendiendo lo escrito. */
export function buscar(texto) {
  const p = plano(texto).split(/\s+/).filter((x) => x.length > 1).map((x) => x.replace(/s$/, '')), ok = (t) => p.every((x) => plano(t).includes(x)); if (!p.length) return '';
  const e = entendido(entender(texto)), v = filtrar({ ...VACIO, q: texto }), hayAutos = v.length && (e.length || v.length < D.vehiculos.length), h = HERRAMIENTAS.filter((x) => ok(x.palabras)), a = D.agencias.filter((x) => ok(`${x.nombre} ${x.descripcion}`)), c = D.comercios.filter((x) => ok(`${x.nombre} ${x.descripcion} ${CATEGORIAS[x.categoria].nombre} ${(x.etiquetas || []).join(' ')}`));
  const b = (t, l) => (l.length ? `<h2 class="tit">${t}</h2>${filas(l)}` : ''), autos = hayAutos ? `${e.length ? `<p class="entendido">${icono('chispa')} ${e.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : ''}${b(plural(v.length, 'auto', 'autos'), v.slice(0, 4).map((x) => fila(`auto-${x.id}`, `<span class="mini">${foto(x)}</span>`, `${esc(x.marca)} ${esc(x.modelo)}`, `${uso(x)} · ${precioDe(x)}`)))}${v.length > 4 ? `<button class="mas" data-a="ver-busqueda" data-q="${esc(texto)}">Ver los ${v.length} ${icono('sigue')}</button>` : ''}` : '', tareas = b('Podés hacer', h.slice(0, 5).map((x) => fila(x.hash, redondo(x.ic, x.tono), x.titulo, x.bajada)));
  const rp = hablaDePieza(texto) ? halla(texto) : [], piezas = rp.length ? b('Repuestos', rp.filter((a, i) => rp.findIndex((o) => nombreR(o.x) === nombreR(a.x)) === i).slice(0, 3).map(({ x, n }) => fila(`reservar-${n.id}-${x.id}`, av(n), `${esc(nombreR(x))} · ${pesos(x.p)}`, `${esc(paraQuien(x))} · ${esc(n.nombre)}`))) + `<button class="mas" data-a="ver-repuestos" data-q="${esc(texto)}">Ver ${rp.length === 1 ? 'el repuesto' : `los ${rp.length}`} ${icono('sigue')}</button>` : '';
  return (piezas ? piezas + tareas + autos : e.length ? autos + tareas : tareas + autos) + b('Comercios', [...a.map((x) => fila(`agencia-${x.slug}`, av(x), esc(x.nombre), 'Agencia')), ...c.map((x) => fila(`comercio-${x.id}`, av(x), esc(x.nombre), CATEGORIAS[x.categoria].nombre))]) || vacio('No encontramos nada con esas palabras.', 'busco', 'Pedir que me lo busquen');
}
const VACIO = { ...F };
acciones['ver-busqueda'] = (b, { q }) => { Object.assign(F, VACIO, { q }); nav.ir('autos'); };
cambios.busca = (e) => { $('#busca').innerHTML = buscar(e.value) || mapa(); };
/** El mismo buscador, en la portada: mientras se escribe, la portada le deja el lugar. */
cambios['busca-p'] = (e) => { const r = buscar(e.value); $('#p-res').innerHTML = r; $('#p-resto').hidden = !!r; };
