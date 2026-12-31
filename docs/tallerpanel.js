// El panel del taller mecánico (mecánica y service): turnos, presupuestos y pedidos de repuestos.
// Se suma al panel de comercio (comercio.js). Es de prueba: todo queda en este teléfono.
import { ruta, acciones, formularios, nav, avisar, abrirHoja, hoja, campo, opciones, aQuienes, elegidos, agenda, cuandoTurno, fecha, hace, redondo, vacio, esc, pesos, numero, icono, E, guardar, negocio } from './base.js';
import { crearPedido, pedido, pedidosDe, deRubro, escribir, avanzar, elegir, estadoDe, visto, ahora } from './datos.js';
import { plural } from './util.js';

if (!document.querySelector('link[data-taller]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="tallerpanel.css?v=2" data-taller>');

const yo = () => negocio(E.sombrero);
export const esTaller = (n) => !!n && ['mecanica', 'service'].includes(n.categoria);
const autoDe = (p) => (p.datos.find(([k]) => k === 'Auto') || [])[1] || '';
const dijo = (p) => p.hilo.find((m) => m.de === 'yo')?.texto || '';
const contesto = (p, id) => p.hilo.some((m) => m.de === id);
const corto = (d) => fecha(d, { weekday: 'long', day: 'numeric', month: 'long' });

// ── Lo que espera al taller ────────────────────────────────────────────────
const turnosPorConfirmar = (n) => pedidosDe(n.id).filter((p) => p.tipo === 'turno' && p.paso === 0 && !p.cancelado);
const presupuestosNuevos = (n) => pedidosDe(n.id).filter((p) => p.tipo === 'presupuesto' && !p.rep && p.paso < 2 && !p.cancelado && !contesto(p, n.id));
const presupuestosEsperan = (n) => pedidosDe(n.id).filter((p) => p.tipo === 'presupuesto' && !p.rep && p.paso < 2 && !p.cancelado && contesto(p, n.id));
const misRepuestos = (n) => E.pedidos.filter((p) => p.deTaller === n.id);
const respuestas = (p) => p.hilo.filter((m) => m.de !== 'yo' && m.monto);
const conRespuesta = (n) => misRepuestos(n).filter((p) => !p.elegido && !p.cancelado && respuestas(p).length);

function tarjetaTurno(p) {
  const pr = p.propuesta, a = autoDe(p), t = dijo(p);
  return `<article class="caso-t"><header>${redondo('agenda', 'pino')}<span><b>${esc(p.titulo)}</b><small>${esc(p.cliente.nombre || 'Un cliente')}${a ? ` · ${esc(a)}` : ''}</small></span></header>
    <p class="cuando-t">${icono('reloj')} <span>Pide el <b>${corto(p.turno.dia)} a las ${p.turno.hora}</b></span></p>
    ${t ? `<blockquote>«${esc(t)}»</blockquote>` : ''}
    ${pr ? `<p class="propuso-t">Le propusiste el <b>${corto(pr.dia)} a las ${pr.hora}</b>. Cuando te diga que sí, confirmalo.</p>` : ''}
    <div class="botones-t"><button class="boton" data-a="taller-confirma" data-id="${p.id}">${icono('si')} ${pr ? 'Confirmar el nuevo horario' : 'Confirmar'}</button><button class="boton linea" data-a="taller-otro" data-id="${p.id}">${icono('agenda')} ${pr ? 'Proponer otro' : 'Otro horario'}</button></div>
    <a class="mas-t" href="#atender-${p.id}">Ver la conversación ${icono('sigue')}</a></article>`;
}
const FRASES_P = ['Con materiales y mano de obra.', 'Lo tenemos en el día.', 'Tendría que verlo para darte un precio.'];
function tarjetaPresupuesto(p) {
  const a = autoDe(p), t = dijo(p);
  return `<article class="caso-t"><header>${redondo('recibo', 'pino')}<span><b>${esc(p.titulo)}</b><small>${esc(p.cliente.nombre || 'Un cliente')}${a ? ` · ${esc(a)}` : ''} · ${hace(p.t)}</small></span></header>
    ${t ? `<blockquote>«${esc(t)}»</blockquote>` : ''}${p.foto ? `<img class="foto-t" src="${esc(p.foto)}" alt="Foto que mandó el cliente">` : ''}
    ${p.para.length > 1 ? `<p class="nota">Se lo pidió a ${plural(p.para.length, 'taller', 'talleres')}. Elige el que más le sirva.</p>` : ''}
    <form class="form responde-t" data-f="taller-presu" data-id="${p.id}"><div class="tipos envuelve">${FRASES_P.map((x) => `<button type="button" data-a="taller-frase" data-id="${p.id}" data-v="${x}">${x}</button>`).join('')}</div>
    <div class="dos-t">${campo('Precio', `pm-${p.id}`, { plata: 1, ph: 'Si ya lo sabés' })}${campo('Mensaje', `pt-${p.id}`, { ph: 'Qué incluye, cuándo lo tenés' })}</div>
    <button class="boton">${icono('manda')} Mandar presupuesto</button></form></article>`;
}
/** En «Hoy», arriba de todo: lo que hay que contestar, con los botones a mano. */
export function bandejaTaller(n) {
  const tu = turnosPorConfirmar(n), pr = presupuestosNuevos(n), es = presupuestosEsperan(n), rep = conRespuesta(n);
  const nada = !tu.length && !pr.length && !rep.length;
  return `${tu.length ? `<h2 class="tit">Turnos para confirmar <i class="cuenta-t">${tu.length}</i></h2>${tu.map(tarjetaTurno).join('')}` : ''}
    ${pr.length ? `<h2 class="tit">Presupuestos para contestar <i class="cuenta-t">${pr.length}</i></h2>${pr.map(tarjetaPresupuesto).join('')}` : ''}
    ${es.length ? `<p class="espera-t">${icono('reloja')} <span>${plural(es.length, 'presupuesto contestado espera', 'presupuestos contestados esperan')} que el cliente elija.</span></p>` : ''}
    ${rep.length ? `<a class="aviso-t" href="#panel-pedir">${redondo('repuestos', 'coral')}<span><b>Te contestaron las casas de repuestos</b><small>${plural(rep.length, 'pedido tiene', 'pedidos tienen')} precios para elegir.</small></span>${icono('sigue')}</a>` : ''}
    ${nada ? `<div class="tarjeta-c"><h3>No hay nada para contestar</h3><p>Cuando alguien te pida un turno o un presupuesto, aparece acá con los botones para responder.</p><a class="chip" href="#panel-pedir">${icono('repuestos')} Pedir un repuesto</a></div>` : ''}`;
}

// ── Turnos: confirmar o proponer otro horario ─────────────────────────────
acciones['taller-confirma'] = (b, { id }) => {
  const p = pedido(id), n = yo(); if (!p || !esTaller(n)) return;
  if (p.propuesta) { p.turno = p.propuesta; delete p.propuesta; }
  escribir(p, n.id, `Confirmado. Te esperamos el ${cuandoTurno(p.turno)}.`); p.elegido = n.id; avanzar(p); visto(p, n.id);
  nav.repintar(); avisar('Confirmado. El cliente ya lo ve');
};
acciones['taller-otro'] = (b, { id }) => {
  const p = pedido(id), n = yo(); if (!p || !esTaller(n)) return;
  abrirHoja('Proponer otro horario', `<form class="form" data-f="taller-otro" data-id="${p.id}"><p class="nota">Pidió el ${corto(p.turno.dia)} a las ${p.turno.hora}. Elegí un horario que te quede bien y se lo mandamos.</p>${agenda(n, 60)}${campo('Algo más para decirle', 'nota', { ph: 'Ese día estoy completo' })}<button class="boton">${icono('manda')} Mandar el horario</button></form>`);
};
formularios['taller-otro'] = (d, f) => {
  const p = pedido(f.dataset.id), n = yo(); if (!p || !esTaller(n)) return; if (!d.dia || !d.hora) return avisar('Elegí día y hora', true);
  p.propuesta = { dia: d.dia, hora: d.hora };
  escribir(p, n.id, `${d.nota?.trim() ? `${d.nota.trim()} ` : ''}¿Te sirve el ${cuandoTurno(p.propuesta)}?`); visto(p, n.id);
  hoja.close(); nav.repintar(); avisar('Le mandamos el horario');
};

// ── Presupuestos: contestar sin salir de «Hoy» ────────────────────────────
acciones['taller-frase'] = (b, { id, v }) => { const t = document.getElementById(`f-pt-${id}`); if (!t) return; t.value = `${t.value ? `${t.value.trim()} ` : ''}${v}`; t.focus(); };
formularios['taller-presu'] = (d, f) => {
  const id = f.dataset.id, p = pedido(id), n = yo(); if (!p || !esTaller(n)) return;
  const m = numero(d[`pm-${id}`]), t = (d[`pt-${id}`] || '').trim(); if (!t && !m) return avisar('Poné un precio o escribí algo', true);
  escribir(p, n.id, t, m ? { monto: m } : {}); visto(p, n.id); nav.repintar(); avisar('Presupuesto enviado');
};

// ── Repuestos: el taller le pide a todas las casas de POTE a la vez ───────
const CALIDAD = ['Original', 'Alternativo bueno', 'El que haya'];
const CUANDO = ['Hoy', 'Mañana', 'Sin apuro'];
function filaPedido(p) {
  const r = respuestas(p), el = p.elegido && negocio(p.elegido);
  return `<article class="caso-t"><header>${redondo('repuestos', 'coral')}<span><b>${esc(p.titulo)}</b><small>${esc(autoDe(p))} · ${hace(p.t)}</small></span><em class="estado-t">${p.cancelado ? 'Cancelado' : el ? estadoDe(p) : r.length ? plural(r.length, 'respuesta', 'respuestas') : 'Esperando'}</em></header>
    ${el ? `<p class="propuso-t">Elegiste <b>${esc(el.nombre)}</b>${r.find((m) => m.de === el.id) ? ` por <b>${pesos(r.find((m) => m.de === el.id).monto)}</b>` : ''}. ${esc((p.datos.find(([k]) => k === 'Entrega') || [])[1] || '')}.</p>` : r.length ? `<ul class="ofertas-t">${r.sort((a, b) => a.monto - b.monto).map((m, i) => `<li><span><b>${esc(negocio(m.de)?.nombre || 'Una casa')}</b><small>${esc(m.texto || '')}</small></span><em>${i === 0 && r.length > 1 ? '<small class="barato-t">La más barata</small>' : ''}${pesos(m.monto)}</em><button class="boton chico" data-a="taller-elige" data-id="${p.id}" data-c="${m.de}">Elegir</button></li>`).join('')}</ul>` : `<p class="nota">Se lo mandamos a ${plural(p.para.length, 'casa', 'casas')}. Cuando contesten, ves los precios acá y elegís.</p>`}</article>`;
}
export function vistaPedir(n) {
  const casas = deRubro('repuestos'), l = misRepuestos(n);
  return `<p class="intro-c">Escribís qué repuesto necesitás una vez y le llega a todas las casas de repuestos de POTE. Te contestan con precio y elegís.</p>
    ${l.length ? `<h2 class="tit">Tus pedidos</h2>${l.map(filaPedido).join('')}` : `<div class="tarjeta-c suave"><h3>Todavía no pediste ningún repuesto</h3><p>Mirá un ejemplo con respuestas para ver cómo se elige.</p><button class="boton linea" data-a="taller-ejemplo-rep">Ver un ejemplo</button></div>`}
    <h2 class="tit">Pedir un repuesto</h2>${casas.length ? `<form class="form" data-f="taller-pide">${campo('¿Qué repuesto?', 'que', { largo: 2, req: 1, ph: 'Pastillas de freno delanteras', ayuda: 'Si son varios, uno por renglón.' })}${campo('¿Para qué auto?', 'auto', { req: 1, ph: 'Fiat Cronos 2022' })}${opciones('Calidad', 'cal', CALIDAD, CALIDAD[0])}${opciones('¿Para cuándo?', 'cuando', CUANDO, CUANDO[0])}${opciones('Entrega', 'llega', [['si', 'Que lo traigan al taller'], ['no', 'Lo paso a buscar']], 'si')}${aQuienes(casas)}${campo('Algo más', 'nota', { ph: 'Número de motor, medida, foto…' })}<button class="boton">${icono('manda')} Pedir precio</button></form>` : vacio('Todavía no hay casas de repuestos en POTE.')}`;
}
formularios['taller-pide'] = (d) => {
  const n = yo(); if (!esTaller(n)) return; const q = d.que.split('\n').map((x) => x.trim()).filter(Boolean), para = elegidos(d); if (!q.length || !para.length) return;
  crearPedido({ tipo: 'presupuesto', para, titulo: q.length > 1 ? `${q[0]} y ${q.length - 1} más` : q[0], texto: d.nota?.trim(), rep: q.length, deTaller: n.id, cliente: { nombre: n.nombre, whatsapp: n.whatsapp || '' }, mio: false,
    datos: [[q.length > 1 ? 'Repuestos' : 'Repuesto', q.join(', ')], ['Auto', d.auto.trim()], ['Calidad', d.cal], ['Para', d.cuando], ['Lo pide', `Mecánico, ${n.nombre}`], ['Entrega', d.llega === 'si' ? `En ${n.direccion}` : 'Pasa a buscarlo']] });
  nav.repintar(); avisar(`Se lo mandamos a ${plural(para.length, 'casa', 'casas')}`);
};
acciones['taller-elige'] = (b, { id, c }) => { const p = pedido(id), n = yo(); if (!p || p.deTaller !== n?.id) return; elegir(p, c); nav.repintar(); avisar(`Listo. ${negocio(c).nombre} ya sabe que lo elegiste`); };
acciones['taller-ejemplo-rep'] = () => {
  const n = yo(), casas = deRubro('repuestos'); if (!esTaller(n) || !casas.length) return;
  const p = crearPedido({ tipo: 'presupuesto', para: casas.map((c) => c.id), titulo: 'Pastillas de freno delanteras', rep: 1, deTaller: n.id, ejemplo: true, cliente: { nombre: n.nombre, whatsapp: n.whatsapp || '' }, mio: false,
    datos: [['Repuesto', 'Pastillas de freno delanteras'], ['Auto', 'Fiat Cronos 2022'], ['Calidad', 'El que haya'], ['Para', 'Hoy'], ['Lo pide', `Mecánico, ${n.nombre}`], ['Entrega', `En ${n.direccion}`]] });
  const r = [['Lo tenemos en el local. Te lo llevamos en una hora.', 38500], ['Alternativo bueno, llega mañana a la mañana.', 29900], ['Originales, hay 2 juegos.', 41200]];
  p.hilo = casas.slice(0, 3).map((c, i) => ({ de: c.id, t: ahora(), texto: r[i][0], monto: r[i][1] })); p.paso = 1; p.sinVer = []; guardar(); nav.repintar();
};

// ── Mi plan: qué suma cada escalón para un taller ─────────────────────────
export const PLAN_TALLER = {
  arranque: ['Tu página con dirección, horario y WhatsApp', 'Te piden turno: lo confirmás o proponés otro horario', 'Te piden presupuesto y contestás con el precio', 'Pedís repuestos a todas las casas de POTE a la vez'],
  vidriera: ['Todo lo de Arranque', 'Tus precios «desde» a la vista', 'Agenda abierta: el cliente elige un horario libre y queda reservado', 'Regalo de bienvenida para los que compran auto'],
  premium: ['Todo lo de Vidriera', 'Primero en «Arreglarlo»', 'Aparecés en los avisos de service de Mi auto', 'Lo que le hiciste a cada auto queda anotado', 'Resumen de turnos y presupuestos cada semana'],
};

// ── Atajo de la prueba: entrar directo al panel de un taller ──────────────
ruta('probar-taller', '', () => { const n = deRubro('mecanica')[0] || deRubro('service')[0]; if (!n) return vacio('No hay talleres en la prueba.'); E.sombrero = n.id; guardar(); setTimeout(() => { nav.cabecera?.(); nav.ir('panel'); }); return '<p class="nota" style="padding:48px 16px;text-align:center">Abriendo el panel del taller…</p>'; });
