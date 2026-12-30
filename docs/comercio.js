// El lado del comercio: lavaderos, casas de repuestos, talleres, lubricentros, gomerías, grúas, gestorías y seguros.
// Es de prueba: los números de visitas y búsquedas son inventados y todo se guarda en este teléfono.
import { acciones, formularios, nav, avisar, campo, opciones, redondo, hoyIso, vacio, esc, pesos, num, numero, icono, E, D, guardar, negocio } from './base.js';
import { crearPedido, pedidosDe, terminado, rearmar, isoDia } from './datos.js';
import { CATEGORIAS, plural } from './util.js';
import { SERVICIOS, editaPrecios, leePrecios } from './lavado.js';

if (!document.querySelector('link[data-comercio]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="comercio.css?v=1" data-comercio>');

const yo = () => negocio(E.sombrero);
const lava = (n) => ['lavadero', 'detail'].includes(n.categoria);
export const esComercio = (n) => !!(n && CATEGORIAS[n.categoria]);
/** Números inventados pero fijos para cada comercio, así la prueba no cambia cada vez que se abre. */
const dado = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
const inventa = (n, k, min, max) => min + (dado(n.id + k) % (max - min + 1));
const enDias = (d) => { const x = new Date(Date.now() + d * 864e5); if (x.getDay() === 0) x.setDate(x.getDate() + 1); return isoDia(x); };

// ── Las solapas del panel según el rubro ───────────────────────────────────
export const solapasComercio = (n) => [['panel', 'Hoy'], n.categoria === 'repuestos' ? ['panel-stock', 'Mis repuestos'] : ['panel-agenda', 'Agenda'], ...(['repuestos', 'seguros'].includes(n.categoria) ? [] : [['panel-precios', 'Precios']]), ['panel-clientes', 'Clientes'], ['panel-plan', 'Mi plan']];

// ── Hoy: cómo le va y qué le conviene hacer ────────────────────────────────
const BUSCADO = { repuestos: [['Pastillas de freno Fiat Cronos', 9], ['Batería 12 x 75', 7], ['Óptica delantera Peugeot 208', 5], ['Kit de distribución Gol Trend', 4]] };
const promedio = (l) => l.reduce((s, x) => s + x, 0) / (l.length || 1);
function compara(n) {
  const otros = D.comercios.filter((c) => lava(c) && c.precios), mios = Object.keys(n.precios || {}), faltan = Object.keys(SERVICIOS).filter((k) => !mios.includes(k) && otros.some((c) => c.precios[k]));
  const filas = mios.map((k) => { const l = otros.filter((c) => c.precios[k]).map((c) => c.precios[k][0]), mio = n.precios[k][0], min = Math.min(...l), pos = [...l].sort((a, b) => a - b).indexOf(mio) + 1; return `<tr><th>${SERVICIOS[k][0]}</th><td><b>${pesos(mio)}</b></td><td>${pesos(Math.round(promedio(l) / 100) * 100)}</td><td>${l.length < 2 ? '<span class="solo">Solo vos</span>' : mio <= min ? '<span class="bien">El más bajo</span>' : `${pos}.º de ${l.length}`}</td></tr>`; }).join('');
  return `<div class="tarjeta-c"><h3>Tus precios frente a los otros lavaderos</h3>${filas ? `<div class="tabla-c"><table><thead><tr><th></th><th>Vos</th><th>Promedio</th><th>Lugar</th></tr></thead><tbody>${filas}</tbody></table></div>` : '<p>Todavía no cargaste precios: sin precio no aparecés en el comparador.</p>'}${faltan.length ? `<p class="falta-c">${icono('chispa')} Te falta cargar ${faltan.slice(0, 3).map((k) => SERVICIOS[k][0].toLowerCase()).join(', ')}. Quien busca eso no te ve.</p>` : ''}<a class="chip" href="#panel-precios">${icono('editar')} Cambiar mis precios</a></div>`;
}
function consejo(n) {
  const c = n.categoria, vendidos = inventa(n, 'vend', 14, 31);
  if (lava(n)) return compara(n);
  if (c === 'repuestos') return `<div class="tarjeta-c"><h3>Lo buscaron esta semana y no lo tenés cargado</h3><ul class="buscado">${BUSCADO.repuestos.map(([t, k]) => `<li><span>${t}</span><small>${plural(k, 'búsqueda', 'búsquedas')}</small></li>`).join('')}</ul><a class="chip" href="#panel-stock">${icono('mas')} Cargar repuestos</a></div>`;
  const t = {
    mecanica: [`${inventa(n, 'mi', 40, 90)} autos cargados en Mi auto tienen un service o una revisión este mes.`, 'Si cargás tus precios, POTE te muestra como opción cuando les avisa.'],
    service: [`${inventa(n, 'mi', 40, 90)} autos cargados en Mi auto tienen que cambiar el aceite este mes.`, 'Si cargás tus precios, POTE te muestra como opción cuando les avisa.'],
    gomeria: [`Este mes se vendieron ${vendidos} autos usados en POTE.`, 'Muchos van a necesitar alineación o cubiertas. Ofreceles un regalo de bienvenida.'],
    grua: [`Contestás en ${inventa(n, 'r', 6, 14)} minutos, en promedio.`, 'Quien pide una grúa elige al primero que contesta con precio cerrado.'],
    gestoria: [`Este mes se vendieron ${vendidos} autos en POTE: cada uno es una transferencia.`, 'Con un regalo de bienvenida aparecés justo cuando la necesitan.'],
    seguros: [`${inventa(n, 'cot', 20, 60)} personas cotizaron un seguro en POTE este mes.`, 'Contestar en el día duplica las pólizas que se cierran.'],
  }[c] || ['', ''];
  return t[0] ? `<div class="tarjeta-c"><h3>${t[0]}</h3><p>${t[1]}</p>${['repuestos', 'seguros', 'grua'].includes(c) ? '' : `<a class="chip" href="#panel-${c === 'mecanica' || c === 'service' ? 'precios' : 'clientes'}">${icono('sigue')} ${c === 'mecanica' || c === 'service' ? 'Cargar mis precios' : 'Armar mi regalo'}</a>`}</div>` : '';
}
const saludo = () => { const h = new Date().getHours(); return h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'; };
export function hoy(n) {
  const l = pedidosDe(n.id).filter((p) => !terminado(p)), d = hoyIso(), turnos = l.filter((p) => p.turno?.dia === d).length, sin = l.filter((p) => p.sinVer.includes(n.id)).length;
  const dice = sin ? `Tenés ${plural(sin, 'pedido sin contestar', 'pedidos sin contestar')}.` : turnos ? `Hoy tenés ${plural(turnos, 'turno', 'turnos')}.` : 'No hay nada urgente.';
  return `<section class="hoy-c"><p class="saludo-c"><b>${saludo()}.</b> ${dice}</p><h2 class="tit">Tu semana en POTE <small class="inv">números de ejemplo</small></h2><dl class="semana-c"><div><dd>${inventa(n, 'v', 38, 140)}</dd><dt>entraron a tu página</dt></div><div><dd>${inventa(n, 'b', 90, 420)}</dd><dt>veces apareciste en una búsqueda</dt></div><div><dd>${inventa(n, 'w', 4, 19)}</dd><dt>tocaron tu WhatsApp</dt></div></dl>${consejo(n)}${pedidosDe(n.id).length ? '' : `<div class="tarjeta-c suave"><h3>Todavía no te llegó ningún pedido</h3><p>Traé unos de ejemplo para ver cómo se contestan, se confirman y quedan en la agenda.</p><button class="boton" data-a="comercio-ejemplo">Traer pedidos de ejemplo</button></div>`}<h2 class="tit">Pedidos</h2></section>`;
}

// ── Pedidos de ejemplo, para que la prueba no arranque vacía ───────────────
const cli = (nombre) => ({ nombre: `${nombre} Ejemplo`, whatsapp: '3537 55-0000' });
function ejemplos(n) {
  const c = n.categoria, reg = regaloDe(n, true), p = (k) => n.precios?.[k]?.[0];
  if (lava(n)) return [
    { tipo: 'turno', titulo: SERVICIOS.completo[0], cliente: cli('Sofía'), precio: p('completo'), turno: { dia: enDias(0), hora: '10:00' }, datos: [['Auto', 'Fiat Cronos 2022'], ['Tamaño', 'Auto'], ['Precio', p('completo') && pesos(p('completo'))]], texto: '¿Puedo dejarlo y buscarlo al mediodía?' },
    { tipo: 'turno', titulo: SERVICIOS.acrilico[0], cliente: cli('Martín'), turno: { dia: enDias(1), hora: '09:00' }, datos: [['Auto', 'Toyota Hilux 2019'], ['Tamaño', 'SUV o pickup']], texto: 'Lo quiero vender y que brille para las fotos.' },
    { tipo: 'turno', titulo: `${SERVICIOS.completo[0]} · regalo de bienvenida`, cliente: cli('Carla'), turno: { dia: enDias(2), hora: '16:00' }, datos: [['Auto', 'Volkswagen Gol Trend 2018'], ['Lo compró en', 'POTE, hace 3 días'], ['Regalo', reg]], texto: 'Me llegó el regalo cuando compré el auto. ¿Sigue vigente?' },
  ];
  if (c === 'repuestos') return [
    { tipo: 'presupuesto', titulo: 'Pastillas de freno delanteras', cliente: cli('Taller Rivadavia'), datos: [['Repuesto', 'Pastillas de freno delanteras'], ['Auto', 'Fiat Cronos 2022'], ['Lo pide', 'Mecánico, Taller Rivadavia'], ['Entrega', 'Que lo traigan']], texto: 'Lo necesito para hoy a la tarde.' },
    { tipo: 'repuesto', titulo: 'Batería 12 x 75', cliente: cli('Hugo'), precio: 168000, datos: [['Cantidad', '1'], ['Precio', pesos(168000)], ['Auto', 'Ford Ranger 2016'], ['Entrega', 'Pasa a buscarlo']] },
  ];
  if (c === 'seguros') return [{ tipo: 'seguro', titulo: 'Volkswagen Gol Trend 2018', cliente: cli('Carla'), datos: [['Cobertura', 'Terceros completo'], ['Lo compró en', 'POTE, hace 3 días']], texto: 'Necesito el seguro para retirarlo de la agencia.' }];
  if (c === 'gestoria') return [{ tipo: 'tramite', titulo: 'Transferencia de Volkswagen Gol Trend 2018', cliente: cli('Carla'), datos: [['Trámite', 'Transferencia'], ['Lo compró en', 'POTE, hace 3 días'], ['Regalo', reg]], texto: 'La agencia me dijo que la hiciera con un gestor.' }];
  const t = { mecanica: ['Ruido al frenar', 'Chilla adelante, del lado derecho.'], service: ['Cambio de aceite y filtro', '¿Qué aceite le ponen?'], gomeria: ['Alineación y balanceo', 'Tira para la derecha en la ruta.'], grua: ['Traslado a Villa María', 'No arranca, está en la cochera.'] }[c] || ['Consulta', ''];
  return [
    { tipo: 'turno', titulo: t[0], cliente: cli('Raúl'), turno: { dia: enDias(0), hora: '11:00' }, datos: [['Auto', 'Ford Ka 2017']], texto: t[1] },
    { tipo: 'turno', titulo: `${t[0]} · regalo de bienvenida`, cliente: cli('Carla'), turno: { dia: enDias(2), hora: '09:30' }, datos: [['Auto', 'Volkswagen Gol Trend 2018'], ['Lo compró en', 'POTE, hace 3 días'], ['Regalo', reg]], texto: 'Me llegó el regalo cuando compré el auto.' },
  ];
}
acciones['comercio-ejemplo'] = () => { const n = yo(); if (!esComercio(n)) return; for (const x of ejemplos(n).reverse()) crearPedido({ ...x, para: [n.id], mio: false, ejemplo: true }); nav.repintar(); avisar('Listo. Tocá uno para contestarlo'); };

// ── Precios: lo que la gente ve antes de pedir ─────────────────────────────
const BASE = {
  mecanica: [['Diagnóstico con escáner', 25000], ['Cambio de pastillas delanteras', 45000], ['Revisión de tren delantero', 20000], ['Cambio de embrague', 260000]],
  service: [['Cambio de aceite y filtro', 38000], ['Service completo', 95000], ['Cambio de distribución', 210000], ['Revisión antes de la ITV', 30000]],
  gomeria: [['Alineación', 22000], ['Balanceo de las 4 ruedas', 18000], ['Pinchadura', 8000], ['Rotación de cubiertas', 12000]],
  grua: [['Traslado dentro de la ciudad', 45000], ['Por kilómetro en ruta', 1400]],
  gestoria: [['Transferencia (honorarios)', 90000], ['Informe de dominio', 15000], ['Cédula para autorizado', 25000]],
};
export const serviciosDe = (n) => E.fichas[n.id]?.servicios || (BASE[n.categoria] || []).map(([t, p]) => ({ t, p }));
const MAX = 8;
const vistaPrecios = (n) => {
  if (lava(n)) return `<form class="form" data-f="precios-c"><p class="nota">Tus precios aparecen en el comparador de lavaderos y en tu página. La gente saca turno viendo cuánto paga.</p>${editaPrecios(n)}<button class="boton">Guardar precios</button></form>`;
  const l = serviciosDe(n), filas = Array.from({ length: Math.min(MAX, l.length + 2) }, (_, i) => `<div class="serv-c">${campo(i ? '' : 'Qué hacés', `st-${i}`, { v: l[i]?.t || '', ph: i < l.length ? '' : 'Otro servicio', tope: 50 })}${campo(i ? '' : 'Desde', `sp-${i}`, { v: l[i]?.p ? num(l[i].p) : '', plata: 1 })}</div>`).join('');
  return `<form class="form" data-f="precios-c"><p class="nota">Poné un precio «desde». No te compromete: es para que la gente sepa más o menos cuánto sale antes de pedirte turno. Lo que dejes vacío no se muestra.</p>${filas}<button class="boton">Guardar precios</button></form>`;
};
formularios['precios-c'] = (d) => { const n = yo(); if (!esComercio(n)) return; if (lava(n)) E.fichas[n.id] = { ...E.fichas[n.id], precios: leePrecios(d, n) }; else E.fichas[n.id] = { ...E.fichas[n.id], servicios: Array.from({ length: MAX }, (_, i) => ({ t: (d[`st-${i}`] || '').trim(), p: numero(d[`sp-${i}`]) })).filter((x) => x.t) }; guardar(); rearmar(); nav.repintar(); avisar('Precios guardados. Ya se ven en tu página'); };
/** En la página pública del comercio. */
export const listaServicios = (n) => { if (lava(n) || ['repuestos', 'seguros'].includes(n.categoria)) return ''; const l = serviciosDe(n).filter((x) => x.p); return l.length ? `<h2 class="tit">Precios de referencia</h2><ul class="filas tarifa-l">${l.map((x) => `<li><span class="fila-c"><span><b>${esc(x.t)}</b></span><em><small>desde</small> <b>${pesos(x.p)}</b></em></span></li>`).join('')}</ul><p class="nota">Son precios desde. El precio final lo confirma el comercio.</p>` : ''; };

// ── Clientes: el cruce con los autos que se venden en POTE ─────────────────
const REGALO = { lavadero: 'Primer lavado completo con 20% menos', detail: 'Pulido de ópticas sin cargo con tu primer tratamiento', mecanica: 'Revisión de 20 puntos sin cargo', service: 'Primer cambio de aceite con 15% menos', repuestos: '10% menos en tu primera compra', gomeria: 'Alineación sin cargo si comprás 2 cubiertas', grua: 'Primer traslado en la ciudad con 20% menos', gestoria: 'Informe de dominio sin cargo', seguros: 'Primer mes del seguro con 20% menos' };
const PARA = [['todos', 'Todo el que compra un auto en POTE'], ['usado', 'Solo si compra un usado'], ['cero', 'Solo si compra un 0 km']];
/** Por defecto, en la prueba, el primer comercio de cada rubro ya tiene un regalo puesto. */
const primero = (n) => D.comercios.find((c) => c.categoria === n.categoria)?.id === n.id;
export function regalo(n) { const f = E.fichas[n.id]?.regalo; return f || { activo: primero(n) && n.categoria !== 'seguros', texto: REGALO[n.categoria] || '', para: 'todos', dias: '60', avisos: false }; }
export const regaloDe = (n, solo) => { const r = regalo(n); if (solo) return r.texto; return r.activo && r.texto ? `<div class="regalo-c">${icono('chispa')}<span><small>Si compraste tu auto en POTE</small><b>${esc(r.texto)}</b><small>Válido ${r.dias} días desde la compra${r.para === 'todos' ? '' : r.para === 'usado' ? ', para usados' : ', para 0 km'}.</small></span></div>` : ''; };
const AVISO = { lavadero: 'cada 15 días, para que vuelva a lavarlo', detail: 'cuando el tratamiento está por vencer', mecanica: 'cuando le toca una revisión, según los kilómetros que carga', service: 'cuando le toca el cambio de aceite, según los kilómetros que carga', repuestos: 'cuando le toca cambiar pastillas, batería o correa', gomeria: 'cuando le toca rotar o cambiar las cubiertas', grua: 'cuando sale a la ruta, como número de auxilio', gestoria: 'cuando compra o vende, para la transferencia', seguros: 'cuando el seguro está por vencer' };
const vistaClientes = (n) => { const r = regalo(n), vend = inventa(n, 'vend', 14, 31), vieron = r.activo ? inventa(n, 'vr', 8, vend) : 0, usaron = r.activo ? Math.max(1, Math.round(vieron / 4)) : 0;
  return `<p class="intro-c">Cada vez que alguien compra un auto en POTE, le mostramos los regalos de bienvenida de los comercios de Bell Ville. Es el mejor momento para que te conozca: auto nuevo, ganas de cuidarlo.</p>
  <dl class="semana-c"><div><dd>${vend}</dd><dt>autos vendidos este mes en POTE</dt></div><div><dd>${vieron}</dd><dt>compradores vieron tu regalo</dt></div><div><dd>${usaron}</dd><dt>lo usaron y te pidieron turno</dt></div></dl><p class="nota">Números de ejemplo.</p>
  <h2 class="tit">Tu regalo de bienvenida</h2><form class="form" data-f="regalo-c"><label class="uno"><input type="checkbox" name="activo" id="f-activo"${r.activo ? ' checked' : ''}><span>Ofrecer un regalo a los que compran</span></label>${campo('Qué regalás', 'texto', { v: r.texto, req: 1, tope: 70, ayuda: 'Algo concreto: un descuento, un servicio sin cargo.' })}${opciones('A quién', 'para', PARA, r.para)}${opciones('Lo puede usar durante', 'dias', [['30', '30 días'], ['60', '60 días'], ['90', '90 días']], r.dias)}
  <h3 class="sub-c">Así lo ve el que compra</h3><div id="vista-regalo">${regaloDe(n) || '<p class="nota">Activalo para que se vea.</p>'}</div>
  <h2 class="tit">Recordatorios</h2><label class="uno"><input type="checkbox" name="avisos" id="f-avisos"${r.avisos ? ' checked' : ''}><span>Aparecer en los avisos de Mi auto <i class="plan-i">Destacado</i></span></label><p class="nota">POTE le avisa al dueño ${AVISO[n.categoria] || 'cuando le toca'}, y en ese aviso aparecés vos con tu botón para pedir turno.</p>
  <button class="boton">Guardar</button></form><p class="privado-c">${icono('escudo')} No ves el nombre ni el teléfono de quien compra. Si quiere usar el regalo, te pide turno y ahí te llegan sus datos, como cualquier pedido.</p>`; };
formularios['regalo-c'] = (d) => { const n = yo(); if (!esComercio(n)) return; E.fichas[n.id] = { ...E.fichas[n.id], regalo: { activo: !!d.activo, texto: d.texto.trim(), para: d.para, dias: d.dias, avisos: !!d.avisos } }; guardar(); rearmar(); nav.repintar(); avisar(d.activo ? 'Listo. Lo van a ver los próximos que compren' : 'Guardado. El regalo quedó apagado'); };
/** En Mi auto: los regalos que tiene quien compró su auto en POTE. */
export const regalos = () => { const l = D.comercios.filter((c) => regalo(c).activo && regalo(c).texto); return l.length ? `<h2 class="tit">Regalos por comprar en POTE</h2><ul class="filas regalos-l">${l.map((c) => `<li><a href="#comercio-${c.id}">${redondo('chispa', c.tono)}<span><b>${esc(regalo(c).texto)}</b><small>${esc(c.nombre)} · ${CATEGORIAS[c.categoria].nombre}</small></span>${icono('entra')}</a></li>`).join('')}</ul>` : ''; };

// ── Mi plan: qué paga y qué recibe ─────────────────────────────────────────
const PLANES = [
  { k: 'guia', t: 'En la guía', p: 0, l: ['Tu página con dirección, horario y WhatsApp', 'Te llegan pedidos y turnos', 'Opiniones de tus clientes'] },
  { k: 'turnos', t: 'Turnos y precios', p: 18000, l: ['Todo lo de En la guía', 'Tus precios en el comparador', 'Agenda con turnos desde la app', 'Regalo de bienvenida para los que compran auto'] },
  { k: 'destacado', t: 'Destacado', p: 38000, l: ['Todo lo de Turnos y precios', 'Primero en tu rubro', 'Aparecés en los avisos de Mi auto', 'Resumen de visitas y búsquedas cada semana'] },
];
const vistaPlan = (n) => { const va = E.fichas[n.id]?.plan || 'turnos';
  return `<p class="intro-c">Estás en la prueba de socio fundador: los primeros 3 meses no pagás nada. Después elegís uno de estos planes.</p><div class="planes-c">${PLANES.map((x) => `<article class="plan-c${x.k === va ? ' va' : ''}${x.k === 'destacado' ? ' fuerte' : ''}"><h3>${x.t}</h3><p class="precio-c">${x.p ? `<b>${pesos(x.p)}</b><small> por mes</small>` : '<b>Sin cargo</b>'}</p><ul>${x.l.map((t) => `<li>${icono('si')} ${t}</li>`).join('')}</ul>${x.k === va ? '<p class="elegido-c">Es el que elegiste</p>' : `<button class="boton linea" data-a="plan-c" data-k="${x.k}">Elegir este</button>`}</article>`).join('')}</div><p class="nota">Precios de ejemplo, todavía no definidos. Sin comisión por turno ni por venta. En la prueba no se cobra nada.</p>`; };
acciones['plan-c'] = (b, { k }) => { const n = yo(); if (!esComercio(n)) return; E.fichas[n.id] = { ...E.fichas[n.id], plan: k }; guardar(); nav.repintar(); avisar('Elegido. En la prueba no se cobra nada'); };

/** Las vistas nuevas del panel, para sumar a las del mostrador. */
export const VISTAS_COMERCIO = {
  precios: () => { const n = yo(); return esComercio(n) && !['repuestos', 'seguros'].includes(n.categoria) ? vistaPrecios(n) : vacio('Esta parte es para comercios.', 'panel', 'Volver'); },
  clientes: () => { const n = yo(); return esComercio(n) ? vistaClientes(n) : vacio('Esta parte es para comercios.', 'panel', 'Volver'); },
  plan: () => { const n = yo(); return esComercio(n) ? vistaPlan(n) : vacio('Esta parte es para comercios.', 'panel', 'Volver'); },
};
