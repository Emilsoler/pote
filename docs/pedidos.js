// Mis pedidos: en qué está cada cosa, comparar respuestas y conversar.
import { $, ruta, acciones, formularios, nav, avisar, cabeza, barraPasos, tarjetaPedido, cuandoTurno, alCalendario, foto, av, hace, vacio, falta, grilla, campo, opciones, misDatos, tomarDatos, guardar, fila, filas, redondo, estrellas, queda, esc, num, pesos, icono, E, D, auto, negocio } from './base.js';
import { TIPOS, opinar, misPedidos, pedido, visto, terminado, escribir, elegir, cancelar, avanzar } from './datos.js';
import { misBusquedas, novedades, tarjetaBusqueda } from './busco.js';
import { pausa } from './movimiento.js';
import { COBERTURAS } from './saber.js';
import { recibeEnNube } from './enlace.js';

export const sinVer = () => misPedidos().filter((p) => p.sinVer.includes('yo')).length + misBusquedas().filter((b) => novedades(b).length).length;
// ── Tus datos ───────────────────────────────────────────────────────────────
ruta('datos', 'pedidos', () => `${cabeza({ t: 'Tus datos', p: 'Se completan solos en cada pedido.', volver: ['pedidos', 'Mis pedidos'] })}<div class="ancho angosto apila"><form class="form" data-f="datos">${misDatos()}<button class="boton">Guardar</button></form><section><h2>Quién los ve</h2><p>Solo los comercios a los que les mandás un pedido. Si pedís a varios, los ven esos. Nadie más.</p></section><section><h2>En este teléfono</h2><ul class="hace"><li>${E.favs.length}<small>autos guardados</small></li><li>${misPedidos().length}<small>pedidos</small></li><li>${Object.keys(E.opiniones).length}<small>opiniones</small></li></ul></section><button class="enlace" data-a="olvida-vistos">Borrar los autos que miré</button></div>`);
formularios.datos = (d) => { if (!tomarDatos(d)) return; guardar(); avisar('Datos guardados'); nav.atras?.('pedidos'); };
acciones['olvida-vistos'] = () => { E.vistos = []; E.pasados = []; guardar(); avisar('Listo, borrados'); };

ruta('pedidos', 'pedidos', () => { const l = misPedidos(), en = l.filter((p) => !terminado(p)), fin = l.filter(terminado), t = (x) => `<ul class="filas">${x.map((p) => tarjetaPedido(p, `pedido-${p.id}`, 'yo')).join('')}</ul>`;
  return `<div class="ancho busca"><div class="cuenta"><h1>Mis pedidos</h1><a href="#datos">Tus datos</a></div>${misBusquedas().length ? `<h2 class="tit">Lo que buscás</h2>${misBusquedas().map(tarjetaBusqueda).join('')}<h2 class="tit">Lo que pediste</h2>` : ''}
    ${en.length ? t(en) : l.length ? '<p class="nota">No tenés nada en curso.</p>' : vacio('Acá seguís todo lo que pidas: visitas, turnos, repuestos, grúas, seguros, créditos y trámites.', 'servicios', 'Ver qué podés pedir')}${fin.length ? `<h2 class="tit">Terminados</h2>${t(fin)}` : ''}</div>`; });

/** Las propuestas con precio: del más barato al más caro (para el usado, al revés). */
const propuestas = (p) => { const u = new Map(); for (const m of p.hilo) if (m.monto && m.de !== 'yo') u.set(m.de, m); return [...u.values()].sort((a, b) => (p.tipo === 'usado' ? b.monto - a.monto : a.monto - b.monto)); };
export const mensajes = (p, yo) => p.hilo.map((m) => { const mio = m.de === yo, n = m.de === 'yo' ? p.cliente.nombre || 'Vos' : negocio(m.de)?.nombre; return `<div class="msj${mio ? ' mio' : ''}">${mio ? '' : `<small>${esc(n)}</small>`}${m.texto ? `<p>${esc(m.texto)}</p>` : ''}${m.monto ? `<b class="monto">${pesos(m.monto)}${p.tipo === 'seguro' ? ' por mes' : ''}</b>` : ''}<time>${hace(m.t)}${m.prueba ? ' · respuesta de prueba' : ''}</time></div>`; }).join('');
export const resumen = (p) => `<dl class="resumen">${p.turno ? `<div><dt>Cuándo</dt><dd>${cuandoTurno(p.turno)}</dd></div>` : ''}${p.datos.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>${p.foto ? `<img class="adjunta" src="${esc(p.foto)}" alt="Foto que acompaña el pedido">` : ''}`;

/** El reloj de lo que tiene plazo: las ofertas por el usado y el apartado. */
export const plazo = (p) => { if (p.tipo === 'usado' && p.cierra && p.paso < 2) { const q = queda(p.cierra); return `<p class="plazo${q ? '' : ' poco'}">${icono('reloja')}<span>${q ? `Recibís ofertas por <b>${q}</b> más. Podés elegir antes.` : 'Se terminó el plazo. Elegí la que más te sirva, o ninguna.'}</span></p>`; } if (p.tipo === 'apartado' && p.paso === 1 && p.vence) return `<p class="plazo">${icono('reloja')}<span>Es tuyo por <b>${queda(p.vence) || 'unos minutos'}</b> más. Después se libera solo.</span></p>`; return ''; };
/** Cuando termina, se puede opinar una vez. */
const opina = (p) => { if (!terminado(p) || p.cancelado || p.tipo === 'credito') return ''; const o = E.opiniones[p.id], n = negocio(p.elegido || p.para[0]); return o ? `<section><h2>Tu opinión</h2><div class="op-mia">${estrellas(o.n)}${o.texto ? `<p>${esc(o.texto)}</p>` : ''}</div></section>` : `<form class="form opina" data-f="opinar" data-id="${p.id}"><h2>¿Cómo te fue con ${esc(n.nombre)}?</h2><fieldset class="pone-e"><legend class="oculto">Estrellas</legend>${[5, 4, 3, 2, 1].map((i) => `<input type="radio" name="n" id="f-n-${i}" value="${i}" required><label for="f-n-${i}">${icono('estrella')}<span class="oculto">${i} de 5</span></label>`).join('')}</fieldset>${campo('Contalo en una línea', 'texto', { largo: 2, ph: 'Opcional' })}<button class="boton">Publicar mi opinión</button><p class="nota">Se ve en su página con tu primer nombre.</p></form>`; };
formularios.opinar = (d, f) => { opinar(pedido(f.dataset.id), +d.n, d.texto.trim()); nav.fluir(); avisar('¡Gracias! Ya se ve en su página'); };

/** Qué conviene hacer después, según el pedido. */
function sigue(p) {
  const l = [];
  if (p.tipo === 'credito' && p.paso >= 2) l.push(fila(p.vid ? `cotizar-v-${p.vid}` : 'cotizar', redondo('seguros', 'lila'), 'Asegurarlo', 'Antes de retirarlo'), fila('transferencia', redondo('gestoria', 'noche'), 'Ponerlo a tu nombre', 'Qué papeles hacen falta'));
  if (p.tipo === 'visita' && !terminado(p)) l.push(fila(`revisar-${p.vid}`, redondo('tareas', 'violeta'), 'Qué mirar cuando vayas', 'La lista para llevar'));
  if (p.tipo === 'visita' && terminado(p) && p.vid) l.push(fila(`credito-${p.vid}`, redondo('cuotas', 'menta'), '¿Te gustó? Pedí el crédito', 'Si se financia'), fila('presupuesto-revision', redondo('mecanica', 'pino'), 'Que lo vea un mecánico', 'Antes de señarlo'));
  if (p.vid && p.vid === E.compra && p.tipo !== 'consulta') l.push(fila('compra', redondo('ruta', 'pino'), 'Volver a tu compra', 'Mirá qué paso sigue'));
  if (p.tipo === 'tramite' && terminado(p)) l.push(fila('mi-auto', redondo('auto', 'pino'), 'Cargalo en Mi auto', 'Y no se te pasa ningún vencimiento'));
  if ((p.tipo === 'repuesto' || p.rep) && p.paso >= 1) l.push(fila('presupuesto-mecanica', redondo('mecanica', 'pino'), '¿Quién te lo coloca?', 'Pedí precio a los talleres'));
  if (p.tipo === 'choque') l.push(fila('grua', redondo('camion', 'ama'), '¿No anda? Pedí una grúa', 'Te lo lleva al taller'), fila('presupuesto-mecanica', redondo('recibo', 'pino'), 'Pedí presupuestos del arreglo', 'La aseguradora te los va a pedir'));
  return l.length ? `<section><h2>Y ahora</h2>${filas(l)}</section>` : '';
}
ruta('pedido', 'pedidos', (id) => { const p = pedido(id); if (!p) return falta(); visto(p, 'yo');
  const demo = (p.elegido ? [negocio(p.elegido)] : p.para.map(negocio)).filter((x) => x && !recibeEnNube(x.id)), nube = (p.elegido ? [negocio(p.elegido)] : p.para.map(negocio)).filter((x) => x && recibeEnNube(x.id));
  const T = TIPOS[p.tipo], v = p.vid && auto(p.vid), pr = propuestas(p), conOfertas = T.elige && pr.length > 0, abre = !terminado(p), n = p.para.map(negocio).filter(Boolean), con = p.elegido ? [negocio(p.elegido)] : n, elige = T.elige && p.paso < 2 && abre;
  return `${cabeza({ t: p.titulo, p: `${T.n} · ${(con.length > 3 ? `Enviado a ${con.length} comercios` : con.map((x) => esc(x.nombre)).join(', '))}`, tono: T.tono, volver: ['pedidos', 'Mis pedidos'] })}<div class="ancho angosto apila">${p.cancelado ? `<p class="franja lila-c">${icono('ojo')}<span><b>${p.motivo || 'Lo cancelaste'}</b></span></p>` : barraPasos(p)}${nube.length && !p.cancelado ? `<p class="estado-n">${icono('si')} ${p.nubePendiente && !p.nube ? 'Mandándolo… si no hay señal, sale solo cuando vuelva.' : nube.map((x) => `${esc(x.nombre)} ${p.vistoPor?.includes(x.id) ? 'ya lo vio' : 'lo recibió en su panel'}`).join(' · ')}</p>` : ''}${abre ? plazo(p) : ''}
    ${v ? `<a class="franja violeta-c" href="#auto-${v.id}"><span class="mini">${foto(v)}</span><span><b>${esc(v.marca)} ${esc(v.modelo)}</b><small>Ver el auto</small></span>${icono('sigue')}</a>` : ''}${resumen(p)}${p.turno && abre ? alCalendario(`${T.n}: ${p.titulo}`, p.turno.dia, p.turno.hora) : ''}
    ${pr.length ? `<section><h2>${p.tipo === 'usado' ? 'Las ofertas' : pr.length > 1 ? 'Compará' : 'La respuesta'}</h2><ul class="ofertas">${pr.map((m, i) => { const x = negocio(m.de); return `<li class="${p.elegido === m.de && p.paso >= 2 ? 'elegida' : ''}" data-fl="o-${m.de}">${av(x)}<span><b>${esc(x.nombre)}</b><small>${esc(m.texto || '')}</small></span><strong>${pesos(m.monto)}${p.tipo === 'seguro' ? '<small>por mes</small>' : ''}</strong>${i === 0 && pr.length > 1 ? `<i class="gana">${p.tipo === 'usado' ? 'La mejor' : 'El más bajo'}</i>` : ''}${elige ? `<button class="boton chico" data-a="elegir" data-id="${p.id}" data-de="${m.de}">Elegir</button>` : ''}</li>`; }).join('')}</ul></section>` : ''}
    <section><h2>Conversación</h2><div class="chat">${mensajes(conOfertas ? { ...p, hilo: p.hilo.filter((m) => !m.monto || m.de === 'yo') } : p, 'yo') || `<p class="nota">${conOfertas ? 'Escribiles si querés arreglar algo.' : `Todavía no hay mensajes. ${con.length > 1 ? `Ya lo recibieron los ${con.length}.` : `${esc(con[0]?.nombre || '')} ya lo recibió.`}`}</p>`}</div>${abre ? `<form class="escribe" data-f="escribir" data-id="${p.id}" data-de="yo"><input name="texto" id="f-escribe" placeholder="Escribí un mensaje" aria-label="Mensaje" required maxlength="500" autocomplete="off"><button aria-label="Enviar">${icono('manda')}</button></form>` : ''}</section>
    ${opina(p)}${sigue(p)}
    ${abre && demo.length ? `<div class="prueba"><b>Esto es una prueba</b><p>${nube.length ? 'Algunos comercios de este pedido son inventados' : 'Los comercios son inventados'}: hacé que contesten, o pasá al otro lado y contestá vos.</p><div class="tipos envuelve"><button ${enCurso.has(p.id) ? 'disabled ' : ''}data-a="simular" data-id="${p.id}">${icono('chispa')} Que contesten</button>${demo.slice(0, 3).map((x) => `<button data-a="ponerse" data-id="${x.id}" data-h="atender-${p.id}">${icono('trabajo')} Ser ${esc(x.nombre)}</button>`).join('')}</div></div>` : ''}${abre ? `<button class="enlace mal" data-a="cancelar" data-id="${p.id}">Cancelar el pedido</button>` : ''}</div>`; });
acciones.elegir = (b, { id, de }) => { elegir(pedido(id), de); nav.fluir(); avisar(`Elegiste a ${negocio(de).nombre}`); };
acciones.cancelar = (b, { id }) => { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Tocá otra vez para confirmar'; return; } cancelar(pedido(id)); nav.repintar(); };
formularios.escribir = async (d, f) => { const p = pedido(f.dataset.id); escribir(p, f.dataset.de, d.texto.trim()); if (f.dataset.de === 'yo') visto(p, 'yo'); await nav.fluir(); $('#f-escribe')?.focus({ preventScroll: true }); };

/** Respuestas inventadas para probar el recorrido sin cambiar de lado. Llegan de a una, como en la vida. */
const enCurso = new Set();
acciones.simular = async (b, { id }) => {
  if (enCurso.has(id)) return;
  const p = pedido(id), quienes = (p.elegido ? [p.elegido] : p.para).filter((x) => !recibeEnNube(x)), v = p.vid && auto(p.vid), valor = v?.precio || 16000000, al = (a, z, r = 1000) => Math.round((a + Math.random() * (z - a)) / r) * r, di = (de, t, monto) => escribir(p, de, t, { prueba: true, ...(monto ? { monto } : {}) });
  const cob = p.datos.find(([k]) => k === 'Cobertura')?.[1], k = { [COBERTURAS.rc.n]: 0.0016, [COBERTURAS.tc.n]: 0.0038, [COBERTURAS.tr.n]: 0.0075 }[cob] || 0.0038, aca = () => location.hash === `#pedido-${id}`;
  const primera = p.paso === 0 || (TIPOS[p.tipo].elige && p.paso === 1) || (p.tipo === 'encuentro' && p.paso === 1);
  const una = (n, i) => ({
    consulta: () => di(n, 'Hola, ¿cómo estás? Sí, sigue disponible. ¿Querés pasar a verlo?'),
    encuentro: () => { di(n, p.paso ? 'Quedamos así. ¡Te esperamos!' : 'Hola, ¿pudiste verlo? Lo tenemos en el salón.'); if (p.paso) avanzar(p); },
    visita: () => { di(n, 'Confirmado, te esperamos. Traé el carnet si querés manejarlo.'); avanzar(p); },
    apartado: () => { di(n, 'Listo, te lo apartamos por 48 horas. Te esperamos.'); avanzar(p); },
    usado: () => di(n, ['Te lo tomamos en parte de pago.', 'Sujeto a verlo en persona.', 'Si nos comprás a nosotros, mejoramos.', 'De contado, en el día.'][i % 4], al(7000000, 9500000, 50000)),
    credito: () => { di(n, 'Recibimos tu pedido y lo estamos evaluando. Te avisamos por acá.'); avanzar(p); },
    seguro: () => di(n, [`${cob}, con auxilio mecánico y granizo hasta un tope.`, `${cob}, con descuento por pago con débito.`][i % 2], al(valor * k * 0.9, valor * k * 1.15, 500)),
    choque: () => { di(n, 'Tranquilo, ya cargué la denuncia. Mandame las fotos y dos presupuestos del arreglo.'); avanzar(p); },
    turno: () => { di(n, p.precio ? 'Turno confirmado. Dura lo que dice el pedido; te avisamos cuando esté.' : 'Turno confirmado. Dejá las llaves en el mostrador.'); avanzar(p); },
    repuesto: () => { di(n, p.encargo ? 'Lo pedimos hoy. Te avisamos apenas llega.' : 'Listo, te lo separamos hasta mañana a la noche.'); avanzar(p); },
    presupuesto: () => p.rep ? di(n, ['Lo tenemos en el local, original.', 'Alternativo de buena marca, con seis meses de garantía.', 'Llega mañana a primera hora.', 'Nos queda uno. Te lo separo si querés.'][i % 4], al(28000 * p.rep, 95000 * p.rep, 500)) : p.grua ? di(n, ['Con plataforma, seguro de carga incluido.', 'Precio cerrado, peajes incluidos.', 'Salimos a la mañana temprano.'][i % 3], al(70000, 160000, 1000)) : p.goma ? di(n, [`${p.goma.n === 1 ? 'La tenemos' : 'Las tenemos'} en ${p.goma.medida}, de primera marca.`, `En ${p.goma.medida}, nacional, con un año de garantía.`, 'Segunda marca, buena para el uso que le das. Te esperamos sin turno.'][i % 3], al(120000 * p.goma.n, 190000 * p.goma.n, 1000)) : di(n, ['Con materiales y mano de obra. Lo tenemos en el día.', 'Repuesto original, demora 48 horas.', 'Alternativo de buena marca, con seis meses de garantía.'][i % 3], al(90000, 240000)),
    auxilio: () => { p.elegido = n; di(n, 'Salimos para ahí. Llegamos en unos 20 minutos.'); avanzar(p); },
    tramite: () => { di(n, 'Me ocupo. Traeme los papeles en original y arrancamos. Te paso mis honorarios.', al(80000, 150000)); avanzar(p); },
  })[p.tipo]();
  const despues = () => { const n = p.elegido || p.para[0], t = { credito: ['', '', 'Tu crédito está aprobado. Coordinamos la firma cuando puedas.', 'Ya podés retirar el auto. ¡Que lo disfrutes!'], seguro: ['', '', '', 'La póliza ya está vigente. Llevá el comprobante en el celular.'], turno: ['', '', p.precio ? 'Ya lo estamos haciendo.' : 'Ya lo tenemos en el taller.', 'Listo, podés pasar a buscarlo.'], tramite: ['', '', 'Lo presenté en el Registro.', 'Terminado. Pasá a retirar los papeles.'], repuesto: ['', '', 'Entregado. Guardá la factura por la garantía.'], choque: ['', '', 'La compañía ya lo está viendo.', 'Resuelto: aprobaron el arreglo.'] }[p.tipo]?.[p.paso + 1] || 'Listo, terminado.'; di(n, t, p.tipo === 'repuesto' ? p.precio : p.tipo === 'turno' && p.paso === 2 ? p.precio || al(60000, 180000) : 0); avanzar(p); };
  const l = primera ? (p.tipo === 'auxilio' ? quienes.slice(0, 1) : quienes) : [null];
  enCurso.add(id); b.disabled = true;
  for (let i = 0; i < l.length; i++) {
    const n = l[i] || p.elegido || p.para[0], c = aca() && $('.chat');
    if (c) { c.insertAdjacentHTML('beforeend', `<div class="msj teclea"><small>${esc(negocio(n).nombre)}</small><span aria-label="Está escribiendo"><i></i><i></i><i></i></span></div>`); c.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    await pausa(i ? 700 : 1000); if (!E.pedidos.includes(p) || p.cancelado) { enCurso.delete(id); return; }
    if (l[i]) una(n, i); else despues();
    if (i === l.length - 1) enCurso.delete(id);
    if (aca()) await nav.fluir(); else nav.cabecera();
  }
  if (aca() && TIPOS[p.tipo].elige && p.paso === 1) $('.ofertas')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
};
