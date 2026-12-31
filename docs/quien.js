// ¿Quién sos? La puerta única: cada persona elige qué es (comprador, agencia, taller, lavadero, repuestos,
// Mutual, aseguradora o administrador) y entra a su propio panel, sin mezclar.
import { ruta, acciones, nav, cabeza, av, vacio, tarjetaPedido, esc, icono, E, D, negocio } from './base.js';
import { MUTUAL, misPedidos, terminado } from './datos.js';
import { sinVer } from './pedidos.js';
import { miNegocio, recibeEnNube } from './enlace.js';
import { soyAdmin, sesion } from './cuenta.js';
import { CATEGORIAS, plural } from './util.js';

if (!document.querySelector('link[data-quien]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="quien.css?v=1" data-quien>');

/** Los rubros de comercio y qué categorías entran en cada uno. */
export const RUBRO_ROL = { taller: { t: 'Talleres mecánicos', c: ['mecanica', 'service'], uno: 'taller' }, lavadero: { t: 'Lavaderos y Car Detail', c: ['lavadero', 'detail'], uno: 'lavadero' }, repuestos: { t: 'Casas de repuestos', c: ['repuestos'], uno: 'casa de repuestos' }, seguros: { t: 'Aseguradoras y productores', c: ['seguros'], uno: 'aseguradora' }, otros: { t: 'Grúas, gomerías y gestorías', c: ['grua', 'gomeria', 'gestoria'], uno: 'comercio' } };
const ROLES = [
  ['comprador', 'Comprador', 'Busco auto o ya tengo uno', 'auto', 'violeta', '#mi-pote'],
  ['agencia', 'Agencia de autos', 'Publico autos y contesto consultas', 'local', 'noche'],
  ['taller', 'Taller mecánico', 'Turnos y presupuestos', 'mecanica', 'pino', '#soy-taller'],
  ['lavadero', 'Lavadero', 'Turnos de lavado', 'gota', 'agua', '#soy-lavadero'],
  ['repuestos', 'Casa de repuestos', 'Pedidos y entregas', 'repuestos', 'coral', '#soy-repuestos'],
  ['mutual', 'Mutual', 'Pedidos de crédito', 'cuotas', 'menta'],
  ['seguros', 'Aseguradora', 'Pedidos de cotización', 'seguros', 'lila', '#soy-seguros'],
  ['admin', 'Administrador', 'Veo todo y doy de alta', 'llave', 'ama'],
];
/** Cada recuadro lleva a un lugar: un enlace, o «ponerse» en ese negocio (si tiene cuenta, pide entrar). */
function puerta([k, t, p, i, tono, h]) {
  const mio = miNegocio(), ag = mio && D.todasAgencias.find((a) => a.id === mio);
  const accion = k === 'agencia' ? (ag ? `data-a="ponerse" data-id="${ag.id}"` : 'href="#ingresar"') : k === 'mutual' ? 'data-a="ponerse" data-id="mutual"' : k === 'admin' ? (soyAdmin() ? 'data-a="ponerse" data-id="pote"' : 'href="#ingresar"') : `href="${h}"`;
  const tag = accion.startsWith('href') ? 'a' : 'button';
  return `<${tag} class="rol ${tono}" ${accion}>${icono(i)}<b>${t}</b><small>${p}</small></${tag}>`;
}
ruta('trabajar', '', () => {
  const mio = miNegocio() && (negocio(miNegocio()) || (miNegocio() === 'mutual' ? MUTUAL : null)), admin = soyAdmin();
  const yaAdentro = mio || admin ? `<button class="franja menta" data-a="ponerse" data-id="${admin ? 'pote' : mio.id}">${icono('entra')}<span><b>Entraste como ${esc(admin ? 'administrador de POTE' : mio.nombre)}</b><small>Ir a tu panel</small></span>${icono('sigue')}</button>` : '';
  return `${cabeza({ t: '¿Quién sos?', p: 'Elegí y entrás a tu panel. Cada uno ve solo lo suyo.', tono: 'noche', volver: ['', 'Inicio'] })}<div class="ancho">${yaAdentro}<div class="roles">${ROLES.map(puerta).join('')}</div>
    <a class="franja claro-f" href="#soy-otros">${icono('camion')}<span><b>Grúa, gomería o gestoría</b><small>También tienen su panel</small></span>${icono('sigue')}</a>
    <p class="nota">Las agencias, la Mutual, el administrador y los comercios que ya tienen cuenta entran con el mail y la contraseña que les da POTE. Los comercios de prueba se abren sin cuenta y lo que pase queda en este teléfono.</p></div>`;
});

// ── Elegir el comercio dentro del rubro ─────────────────────────────────────
ruta('soy', '', (k) => {
  const R = RUBRO_ROL[k]; if (!R) return `<div class="ancho">${vacio('No encontramos ese rubro.', 'trabajar', 'Volver')}</div>`;
  const l = D.comercios.filter((c) => R.c.includes(c.categoria)), real = l.filter((c) => recibeEnNube(c.id)), prueba = l.filter((c) => !recibeEnNube(c.id));
  const li = (c, nota) => `<li><button data-a="ponerse" data-id="${c.id}">${av(c)}<span><b>${esc(c.nombre)}</b><small>${esc(CATEGORIAS[c.categoria].nombre)} · ${nota}</small></span>${icono('entra')}</button></li>`;
  return `${cabeza({ t: R.t, p: `Elegí tu ${R.uno} y entrás a su panel.`, tono: 'noche', volver: ['trabajar', '¿Quién sos?'] })}<div class="ancho">
    ${real.length ? `<h2 class="tit">Con cuenta</h2><ul class="filas">${real.map((c) => li(c, miNegocio() === c.id ? 'Ya entraste' : 'Entra con su mail')).join('')}</ul>` : ''}
    ${prueba.length ? `<h2 class="tit">De prueba</h2><p class="nota">Inventados, para mirar cómo es el panel. Lo que hagas queda en este teléfono.</p><ul class="filas">${prueba.map((c) => li(c, 'Se abre sin cuenta')).join('')}</ul>` : ''}
    ${l.length ? '' : vacio('Todavía no hay ninguno en POTE.')}<p class="nota">¿Tenés un ${R.uno} y no está en la lista? El administrador de POTE te da de alta y te pasa tu ingreso.</p></div>`;
});

// ── Mi POTE: el panel del comprador ─────────────────────────────────────────
ruta('mi-pote', 'pedidos', () => {
  const l = misPedidos(), en = l.filter((p) => !terminado(p)), nuevos = sinVer();
  const kpi = (n, t, h) => `<a href="#${h}"><b>${n}</b><span>${t}</span></a>`;
  const ir = (h, i, t, p, tono) => `<a class="rol ${tono}" href="#${h}">${icono(i)}<b>${t}</b><small>${p}</small></a>`;
  return `${cabeza({ t: 'Tu POTE', p: E.yo.nombre ? `Hola, ${esc(E.yo.nombre.split(' ')[0])}. Acá está todo lo tuyo.` : 'Lo que pediste, lo que guardaste y tu auto, en un lugar.', tono: 'violeta', volver: ['trabajar', '¿Quién sos?'] })}<div class="ancho">
    <div class="q-kpis">${kpi(en.length, en.length === 1 ? 'pedido en curso' : 'pedidos en curso', 'pedidos')}${kpi(nuevos, nuevos === 1 ? 'novedad' : 'novedades', 'pedidos')}${kpi(E.favs.length, E.favs.length === 1 ? 'auto guardado' : 'autos guardados', 'guardados')}</div>
    ${en.length ? `<h2 class="tit">En qué está lo que pediste</h2><ul class="filas">${en.slice(0, 5).map((p) => tarjetaPedido(p, `pedido-${p.id}`, 'yo')).join('')}</ul>${en.length > 5 ? `<a class="boton linea" href="#pedidos">Ver los ${en.length}</a>` : ''}` : l.length ? `<h2 class="tit">Lo último que pediste</h2><ul class="filas">${l.slice(0, 3).map((p) => tarjetaPedido(p, `pedido-${p.id}`, 'yo')).join('')}</ul>` : `<p class="nota">Todavía no pediste nada. Cuando consultes un auto, pidas un turno o un crédito, acá ves cada paso: enviado, recibido, respondido.</p>`}
    <h2 class="tit">¿Qué querés hacer?</h2><div class="roles">${ir('autos', 'auto', 'Buscar un auto', `${plural(D.vehiculos.length, 'auto', 'autos')} a la vista`, 'violeta')}${ir('financiacion', 'cuotas', 'Financiarlo', 'Con la Mutual', 'menta')}${ir('servicios', 'mecanica', 'Pedir un servicio', 'Taller, lavado, repuestos, seguro', 'pino')}${ir('mi-auto', 'llave', 'Mi auto', E.autos.length ? plural(E.autos.length, 'auto cargado', 'autos cargados') : 'Vencimientos y service', 'lila')}</div>
    <a class="franja claro-f" href="#datos">${icono('personas')}<span><b>Tus datos</b><small>${E.yo.nombre ? `${esc(E.yo.nombre)} · ${esc(E.yo.whatsapp)}` : 'Nombre y WhatsApp, para no escribirlos cada vez'}</small></span>${icono('sigue')}</a></div>`;
});
acciones['ir-quien'] = () => nav.ir(sesion() && (miNegocio() || soyAdmin()) ? 'panel' : 'trabajar');
