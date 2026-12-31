// El panel de la agencia, simple a la vista: qué hay para hacer hoy y los créditos de la Mutual para sus autos.
// Conecta tres lados: el cliente pide el crédito, la Mutual lo evalúa y la agencia entrega el auto.
import { acciones, nav, avisar, fila, filas, redondo, foto, barraPasos, vacio, esc, icono, E, D, guardar, auto, negocio, hoyIso, fecha } from './base.js';
import { pedidosDe, terminado, estadoDe, avanzar, cambiarAuto, escribir, MUTUAL } from './datos.js';
import { financia } from './financiacion.js';

/** Los pedidos de crédito a la Mutual por autos de esta agencia (la agencia no está en «para»: los ve por el auto). */
export const creditosDe = (id) => E.pedidos.filter((p) => p.tipo === 'credito' && p.vid && auto(p.vid)?.agencia === id);
const marca = (p) => (p.cancelado ? 'x' : String(p.paso));
/** Cuántos cambiaron desde la última vez que la agencia miró la solapa. */
export const creditosNuevos = (id) => { const v = E.creditosVistos || {}; return creditosDe(id).filter((p) => v[p.id] !== marca(p)).length; };
const yaVistos = (id) => { E.creditosVistos = { ...(E.creditosVistos || {}) }; for (const p of creditosDe(id)) E.creditosVistos[p.id] = marca(p); guardar(); };

/** Lo que la agencia tiene que hacer hoy, en una lista corta. Si no hay nada, lo dice. */
export function paraHacer(id) {
  const l = [], en = pedidosDe(id).filter((p) => !terminado(p)), sin = en.filter((p) => p.sinVer.includes(id)), hoy = hoyIso();
  if (sin.length) { const n = esc(sin[0].cliente.nombre || 'un cliente'); l.push(fila(`atender-${sin[0].id}`, redondo('mensaje', 'coral'), sin.length === 1 ? `Contestá a ${n}` : `${sin.length} pedidos sin contestar`, sin.length === 1 ? esc(sin[0].titulo) : `Empezá por el de ${n}`)); }
  for (const p of en.filter((x) => x.turno?.dia === hoy).sort((a, b) => a.turno.hora.localeCompare(b.turno.hora))) l.push(fila(`atender-${p.id}`, redondo('reloj', 'pino'), `Hoy a las ${esc(p.turno.hora)}`, esc(p.titulo)));
  for (const p of creditosDe(id).filter((x) => x.paso === 2 && !x.cancelado)) { const v = auto(p.vid); l.push(fila('panel-creditos', redondo('cuotas', 'menta'), `Crédito aprobado: ${esc(v.modelo)}`, `Coordiná la entrega con ${esc(p.cliente.nombre || 'el cliente')}`)); }
  const mios = D.todos.filter((v) => v.agencia === id && v.estado === 'disponible' && !v.pausado), sinFoto = mios.filter((v) => !v.fotos?.length).length, sinPrecio = mios.filter((v) => !v.precio).length;
  if (sinFoto) l.push(fila('panel-autos', redondo('camara', 'lila'), sinFoto === 1 ? 'Un auto sin fotos' : `${sinFoto} autos sin fotos`, 'Sin fotos casi nadie entra'));
  if (sinPrecio) l.push(fila('panel-autos', redondo('etiqueta', 'ama'), sinPrecio === 1 ? 'Un auto sin precio' : `${sinPrecio} autos sin precio`, 'Con precio se guardan más'));
  return `<h2 class="tit">Para hacer hoy</h2>${l.length ? filas(l) : `<p class="al-dia">${icono('si')} Estás al día. Cuando alguien te escriba, aparece acá.</p>`}`;
}

/** La línea de cada auto en «Mis autos»: si la Mutual lo financia. */
export const etiquetaMutual = (v) => (v.estado !== 'disponible' ? '' : financia(v, D.financiacion) ? `<small class="fin si">${icono('cuotas')} La Mutual lo financia</small>` : D.financiacion?.habilitada ? `<small class="fin">${icono('cuotas')} ${v.precio ? 'La Mutual no lo financia' : 'Ponele precio para que se pueda financiar'}</small>` : '');

/** Las condiciones que comunicó la Mutual, en una frase. */
function condiciones() {
  const f = D.financiacion, c = f?.condiciones;
  if (!f?.habilitada || !c) return '<p class="nota">La Mutual todavía no tiene la financiación abierta.</p>';
  const pl = (c.plazos || []).length ? Math.max(...c.plazos) : 0;
  return `<p class="franja menta-c">${icono('mutual')}<span><b>Así financia hoy la Mutual</b><small>Hasta el ${c.pct_financiable} % del precio${pl ? `, en hasta ${pl} cuotas` : ''}${c.anio_minimo ? `, autos desde ${c.anio_minimo}` : ''}.</small></span></p>`;
}

/** La solapa «Créditos»: los pedidos a la Mutual por tus autos. La Mutual decide; la agencia ve cómo va y entrega. */
export function vistaCreditos(id) {
  const l = creditosDe(id), en = l.filter((p) => !terminado(p)), fin = l.filter(terminado), nuevos = new Set(l.filter((p) => (E.creditosVistos || {})[p.id] !== marca(p)).map((p) => p.id));
  yaVistos(id);
  const uno = (p) => { const v = auto(p.vid), pide = p.datos.find(([k]) => k === 'Pide')?.[1], cuotas = p.datos.find(([k]) => k === 'Cuotas')?.[1];
    return `<li class="credito"><a class="cr-auto" href="#auto-${esc(v.id)}"><span class="mini">${foto(v)}</span><span><b>${esc(v.marca)} ${esc(v.modelo)} ${v.anio}</b><small>${esc(p.cliente.nombre || 'Un cliente')}${pide ? ` · pide ${esc(pide)}` : ''}${cuotas ? ` en ${esc(cuotas)} cuotas` : ''}</small></span>${nuevos.has(p.id) ? '<i class="nuevo">Nuevo</i>' : ''}</a>${barraPasos(p)}<p class="cr-estado"><b>${esc(estadoDe(p))}</b> · ${fecha(p.t, { day: 'numeric', month: 'long' })}</p>${p.paso === 2 && !p.cancelado ? `<button class="boton" data-a="entregado" data-id="${p.id}">${icono('llave')} Ya lo entregamos</button>` : ''}</li>`; };
  return `${condiciones()}${D.financiacion?.habilitada ? `<a class="boton" href="#panel-credito">${icono('mas')} Pedir un crédito para un cliente</a>` : ''}${l.length ? `${en.length ? `<h2 class="tit">En curso</h2><ul class="creditos">${en.map(uno).join('')}</ul>` : ''}${fin.length ? `<h2 class="tit">Terminados</h2><ul class="creditos">${fin.map(uno).join('')}</ul>` : ''}` : vacio('Cuando alguien pida el crédito de la Mutual para uno de tus autos, lo vas a ver acá: cuándo lo pide, cuándo lo evalúan y cuándo lo aprueban.')}<p class="nota">La Mutual evalúa cada pedido. Vos ves cómo va y, cuando lo aprueba, coordinás la entrega con el cliente.</p>`;
}

/** Entregar el auto: el pedido llega a su último paso, la Mutual y el cliente se enteran y el auto pasa a Vendido. */
acciones.entregado = (b, { id }) => {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'El auto pasa a Vendido y deja de mostrarse. Tocá otra vez'; return; }
  const p = E.pedidos.find((x) => x.id === id), v = p && auto(p.vid); if (!p || !v) return;
  avanzar(p); escribir(p, v.agencia, `Entregamos el ${v.marca} ${v.modelo}. ¡Que lo disfrutes!`);
  p.sinVer = [...new Set([...p.sinVer, MUTUAL.id])]; cambiarAuto(v.id, { estado: 'vendido' }); yaVistos(v.agencia);
  avisar(`Listo. La Mutual y ${p.cliente.nombre || 'el cliente'} ya lo ven`); nav.repintar();
};

/** Para la Mutual: de qué agencia es el auto del crédito. */
export const deAgencia = (v) => { const a = v && negocio(v.agencia); return a ? ` · ${esc(a.nombre)}` : ''; };
