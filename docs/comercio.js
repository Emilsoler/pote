// El lado del comercio: lavaderos, casas de repuestos, talleres, lubricentros, gomerías, grúas, gestorías y seguros.
// Es de prueba: los números de visitas y búsquedas son inventados y todo se guarda en este teléfono.
import { acciones, formularios, cambios, nav, avisar, campo, opciones, redondo, hoyIso, vacio, esc, pesos, num, numero, icono, E, D, guardar, negocio } from './base.js';
import { crearPedido, pedidosDe, terminado, rearmar, isoDia } from './datos.js';
import { CATEGORIAS, plural } from './util.js';
import { SERVICIOS, editaPrecios, leePrecios } from './lavado.js';
import { panelStock } from './repuestos.js';
import { stockDe } from './stock.js';
import { esTaller, bandejaTaller, vistaPedir, PLAN_TALLER } from './tallerpanel.js';

if (!document.querySelector('link[data-comercio]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="comercio.css?v=6" data-comercio>');

const yo = () => negocio(E.sombrero);
const lava = (n) => ['lavadero', 'detail'].includes(n.categoria);
export const esComercio = (n) => !!(n && CATEGORIAS[n.categoria]);
/** Números inventados pero fijos para cada comercio, así la prueba no cambia cada vez que se abre. */
const dado = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
const inventa = (n, k, min, max) => min + (dado(n.id + k) % (max - min + 1));
const enDias = (d) => { const x = new Date(Date.now() + d * 864e5); if (x.getDay() === 0) x.setDate(x.getDate() + 1); return isoDia(x); };

// ── Las solapas del panel según el rubro ───────────────────────────────────
export const solapasComercio = (n) => [['panel', 'Hoy'], ...(n.categoria === 'repuestos' ? [['panel-entregas', 'Entregas'], ['panel-stock', 'Mi stock']] : [['panel-agenda', 'Agenda'], ...(esTaller(n) ? [['panel-pedir', 'Repuestos']] : [])]), ...(['repuestos', 'seguros'].includes(n.categoria) ? [] : [['panel-precios', 'Precios']]), ['panel-clientes', 'Clientes'], ['panel-plan', 'Mi plan']];

// ── Hoy: cómo le va y qué le conviene hacer ────────────────────────────────
const BUSCADO = { repuestos: [['Pastillas de freno Fiat Cronos', 9], ['Batería 12 x 75', 7], ['Óptica delantera Peugeot 208', 5], ['Kit de distribución Gol Trend', 4]] };
// ── Casas de repuestos: primero pedidos y entregas; el stock es opcional ────
const conStock = (n) => stockDe(n).length > 0;
const invita = (n) => { const a = E.fichas[n.id]?.ayudaStock; return a ? `<div class="tarjeta-c suave"><h3>Pediste ayuda para subir tu stock</h3><p>${a.via === 'archivo' ? 'Recibimos tu lista.' : 'Te vamos a llamar.'} En la versión final, POTE la carga por vos y te avisa cuando esté lista. Mientras tanto, los pedidos te siguen llegando igual.</p></div>` : `<div class="tarjeta-c invita-c"><h3>¿Querés subir tu stock y lista de precios? Te ayudamos.</h3><p>No hace falta para recibir pedidos. Pero con tu lista cargada aparecés cuando alguien busca un repuesto, con tu precio, y te llegan reservas directas.</p><a class="boton" href="#panel-stock">Quiero subirla</a></div>`; };
const LLEGAN = {
  repuestos: ['No tenés que cargar tu stock para vender', ['La gente escribe qué repuesto necesita y para qué auto, o un mecánico te lo pide para el taller.', 'Le llega a todas las casas de repuestos de POTE a la vez.', 'Contestás con el precio y si lo llevás o lo pasan a buscar. La persona elige la respuesta que más le sirve.']],
  turno: ['Para empezar no tenés que cargar nada', ['La gente te encuentra en POTE y te pide un turno o te hace una consulta.', 'Te llega acá y te avisamos por WhatsApp.', 'Lo confirmás y queda en tu agenda.']],
  grua: ['Para empezar no tenés que cargar nada', ['Alguien se queda con el auto parado y pide una grúa.', 'Le llega a todas las grúas de POTE a la vez.', 'Contestás con precio cerrado y la persona elige la que más le sirve.']],
  gestoria: ['Para empezar no tenés que cargar nada', ['Alguien compra o vende un auto y pide el trámite.', 'Te llega acá con los datos del auto.', 'Le pedís los papeles y seguís el trámite desde el pedido.']],
  seguros: ['Para empezar no tenés que cargar nada', ['Alguien pide cotizar el seguro de su auto.', 'Le llega a los productores de POTE a la vez.', 'Mandás tu cotización y la persona elige.']],
};
function comoTeLlegan(n) {
  const [t, pasos] = LLEGAN[n.categoria] || LLEGAN.turno;
  return `<div class="tarjeta-c"><h3>${t}</h3><ol class="pasos-r">${pasos.map((x) => `<li>${x}</li>`).join('')}</ol></div>${n.categoria === 'repuestos' && conStock(n) ? `<div class="tarjeta-c"><h3>Lo buscaron esta semana y no lo tenés cargado</h3><ul class="buscado">${BUSCADO.repuestos.map(([x, k]) => `<li><span>${x}</span><small>${plural(k, 'búsqueda', 'búsquedas')}</small></li>`).join('')}</ul><a class="chip" href="#panel-stock">${icono('mas')} Cargar repuestos</a></div>` : ''}`;
}
/** La escalera: arranca simple y el comercio suma lo que quiera, hasta el Premium. */
const tienePrecios = (n) => (lava(n) ? Object.keys(n.precios || {}).length > 0 : (E.fichas[n.id]?.servicios || []).some((x) => x.p));
const pasosDe = (n) => [
  { t: 'Tu página y tus pedidos', d: 'Dirección, horario y WhatsApp. Te llegan consultas y turnos.', hecho: true, plan: 'Arranque', h: 'panel-ficha', b: 'Ver mi página' },
  ...(n.categoria === 'seguros' ? [] : [n.categoria === 'repuestos' ? { t: '¿Querés subir tu stock y lista de precios? Te ayudamos.', d: 'Aparecés cuando alguien busca un repuesto, con tu precio.', hecho: conStock(n) || !!E.fichas[n.id]?.ayudaStock, plan: 'Vidriera', h: 'panel-stock', b: 'Subir mi lista' } : { t: 'Tus precios', d: lava(n) ? 'Entrás en el comparador de lavaderos y te sacan turno viendo el precio.' : 'La gente ve cuánto sale antes de pedirte turno.', hecho: tienePrecios(n), plan: 'Vidriera', h: 'panel-precios', b: 'Cargar mis precios' }]),
  { t: 'Regalo de bienvenida', d: 'Lo ve cada persona que compra un auto en POTE.', hecho: regalo(n).activo, plan: 'Vidriera', h: 'panel-clientes', b: 'Armar mi regalo' },
  { t: 'Estar de lleno en POTE', d: 'Primero en tu rubro, en los avisos de Mi auto y con un resumen cada semana.', hecho: E.fichas[n.id]?.plan === 'premium', plan: 'Premium', h: 'panel-plan', b: 'Ver el Premium' },
];
function escalera(n) {
  const l = pasosDe(n), sigue = l.findIndex((x) => !x.hecho);
  return `<div class="tarjeta-c"><h3>Sumá a tu ritmo</h3><p>Cuando quieras, agregás lo que sigue. Nada es obligatorio.</p><ol class="escalera-c">${l.map((x, i) => `<li class="${x.hecho ? 'hecho' : i === sigue ? 'sigue' : ''}"><i>${x.hecho ? icono('si') : i + 1}</i><span><b>${x.t} <em class="plan-i${x.plan === 'Premium' ? ' fuerte' : x.plan === 'Arranque' ? ' libre' : ''}">${x.plan}</em></b><small>${x.d}</small>${i === sigue ? `<a class="chip" href="#${x.h}">${icono('sigue')} ${x.b}</a>` : ''}</span></li>`).join('')}</ol></div>`;
}
const entregaDe = (p) => (p.datos.find(([k]) => k === 'Entrega') || [])[1] || '';
const vistaEntregas = (n) => { const l = pedidosDe(n.id).filter((p) => ['repuesto', 'presupuesto'].includes(p.tipo) && !terminado(p) && !p.cancelado), lleva = l.filter((p) => /^(En |Que lo traigan)/.test(entregaDe(p))), retira = l.filter((p) => !lleva.includes(p));
  const fila = (p) => `<li><a href="#atender-${p.id}">${redondo(lleva.includes(p) ? 'camion' : 'local', 'coral')}<span><b>${esc(p.titulo)}</b><small>${esc(p.cliente.nombre || 'Un cliente')} · ${esc(entregaDe(p) || 'Pasa a buscarlo')}</small></span>${icono('entra')}</a></li>`;
  if (!l.length) return `${vacio('No hay entregas pendientes.')}<p class="nota">Cuando contestás un pedido y el cliente lo acepta, aparece acá: para llevar o para que lo pasen a buscar.</p>`;
  return `<p class="intro-c">Lo que tenés que llevar y lo que van a pasar a buscar, en un solo lugar.</p>${lleva.length ? `<h2 class="tit">Para llevar</h2><ul class="filas">${lleva.map(fila).join('')}</ul>` : ''}${retira.length ? `<h2 class="tit">Lo pasan a buscar</h2><ul class="filas">${retira.map(fila).join('')}</ul>` : ''}`; };
const vistaStock = (n) => { if (E.fichas[n.id]?.cargaYo || conStock(n)) return `${conStock(n) ? '' : '<p class="nota">Cargá los que más se piden. Lo que no cargues igual te lo pueden pedir.</p>'}${panelStock()}`;
  return `<div class="tarjeta-c invita-c"><h3>¿Querés subir tu stock y lista de precios? Te ayudamos.</h3><p>Es opcional. Sin tu lista igual te llegan las consultas. Con tu lista cargada, la gente ve tu precio al buscar y te reserva directo.</p></div>${E.fichas[n.id]?.ayudaStock ? invita(n) : `<ol class="opciones-r">
    <li><label class="subir">${icono('papelok')} <span><b>Mandanos tu lista como la tengas</b><small>Excel, PDF o una foto de la lista de precios. La cargamos nosotros.</small></span><input type="file" id="f-lista" accept=".xls,.xlsx,.csv,.pdf,image/*" data-c="lista-stock"></label></li>
    <li><button class="opcion-r" data-a="ayuda-stock">${icono('telefono')}<span><b>Que me llamen para ayudarme</b><small>Te llamamos y vemos juntos cómo pasar tu sistema a POTE.</small></span></button></li>
    <li><button class="opcion-r" data-a="carga-yo">${icono('editar')}<span><b>La cargo yo</b><small>Uno por uno, empezando por los que más se piden.</small></span></button></li></ol><p class="nota">Si tu sistema exporta la lista, más adelante se puede actualizar sola.</p>`}`; };
acciones['ayuda-stock'] = () => { const n = yo(); E.fichas[n.id] = { ...E.fichas[n.id], ayudaStock: { via: 'llamada', t: Date.now() } }; guardar(); nav.repintar(); avisar('Listo. En la prueba no se llama a nadie'); };
acciones['carga-yo'] = () => { const n = yo(); E.fichas[n.id] = { ...E.fichas[n.id], cargaYo: true }; guardar(); nav.repintar(); };
cambios['lista-stock'] = (e) => { if (!e.files[0]) return; const n = yo(); E.fichas[n.id] = { ...E.fichas[n.id], ayudaStock: { via: 'archivo', t: Date.now() } }; guardar(); nav.repintar(); avisar('Recibido. En la prueba el archivo no sale del teléfono'); };

const promedio = (l) => l.reduce((s, x) => s + x, 0) / (l.length || 1);
function compara(n) {
  const otros = D.comercios.filter((c) => lava(c) && c.precios), mios = Object.keys(n.precios || {}), faltan = Object.keys(SERVICIOS).filter((k) => !mios.includes(k) && otros.some((c) => c.precios[k]));
  const filas = mios.map((k) => { const l = otros.filter((c) => c.precios[k]).map((c) => c.precios[k][0]), mio = n.precios[k][0], min = Math.min(...l), pos = [...l].sort((a, b) => a - b).indexOf(mio) + 1; return `<tr><th>${SERVICIOS[k][0]}</th><td><b>${pesos(mio)}</b></td><td>${pesos(Math.round(promedio(l) / 100) * 100)}</td><td>${l.length < 2 ? '<span class="solo">Solo vos</span>' : mio <= min ? '<span class="bien">El más bajo</span>' : `${pos}.º de ${l.length}`}</td></tr>`; }).join('');
  return `<div class="tarjeta-c"><h3>Tus precios frente a los otros lavaderos</h3>${filas ? `<div class="tabla-c"><table><thead><tr><th></th><th>Vos</th><th>Promedio</th><th>Puesto por precio</th></tr></thead><tbody>${filas}</tbody></table></div>` : '<p>Todavía no cargaste precios: sin precio no aparecés en el comparador.</p>'}${faltan.length ? `<p class="falta-c">${icono('chispa')} Te falta cargar ${faltan.slice(0, 3).map((k) => SERVICIOS[k][0].toLowerCase()).join(', ')}. Quien busca eso no te ve.</p>` : ''}</div>`;
}
const saludo = () => { const h = new Date().getHours(); return h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'; };
export function hoy(n) {
  const l = pedidosDe(n.id).filter((p) => !terminado(p)), d = hoyIso(), turnos = l.filter((p) => p.turno?.dia === d).length, sin = l.filter((p) => p.sinVer.includes(n.id)).length;
  const dice = sin ? `Tenés ${plural(sin, 'pedido sin contestar', 'pedidos sin contestar')}.` : turnos ? `Hoy tenés ${plural(turnos, 'turno', 'turnos')}.` : 'No hay nada urgente.';
  return `<section class="hoy-c"><p class="saludo-c"><b>${saludo()}.</b> ${dice}</p>${esTaller(n) ? bandejaTaller(n) : comoTeLlegan(n)}${escalera(n)}${pedidosDe(n.id).length ? '' : `<div class="tarjeta-c suave"><h3>Todavía no te llegó ningún pedido</h3><p>Traé unos de ejemplo para ver cómo se contestan y se siguen.</p><button class="boton" data-a="comercio-ejemplo">Traer pedidos de ejemplo</button></div>`}<h2 class="tit">${esTaller(n) ? 'Todos los pedidos' : 'Pedidos'}</h2></section>`;
}
const semana = (n) => `<dl class="semana-c"><div><dd>${inventa(n, 'v', 38, 140)}</dd><dt>entraron a tu página</dt></div><div><dd>${inventa(n, 'b', 90, 420)}</dd><dt>veces apareciste en una búsqueda</dt></div><div><dd>${inventa(n, 'w', 4, 19)}</dd><dt>tocaron tu WhatsApp</dt></div></dl>`;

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
    { tipo: 'presupuesto', titulo: 'Batería 12 x 75', cliente: cli('Hugo'), datos: [['Repuesto', 'Batería 12 x 75'], ['Auto', 'Ford Ranger 2016'], ['Lo pide', 'El dueño'], ['Entrega', 'Pasa a buscarlo']], texto: '¿Tenés para hoy? Se me quedó en la ruta.' },
    { tipo: 'presupuesto', titulo: 'Kit de distribución', cliente: cli('Taller Los Hermanos'), datos: [['Repuesto', 'Kit de distribución'], ['Auto', 'Volkswagen Gol Trend 2018'], ['Lo pide', 'Mecánico, Taller Los Hermanos'], ['Entrega', 'En Rivadavia 942']], texto: 'Original si tenés. Si no, alternativo bueno.' },
  ];
  if (c === 'seguros') return [{ tipo: 'seguro', titulo: 'Volkswagen Gol Trend 2018', cliente: cli('Carla'), datos: [['Cobertura', 'Terceros completo'], ['Lo compró en', 'POTE, hace 3 días']], texto: 'Necesito el seguro para retirarlo de la agencia.' }];
  if (c === 'gestoria') return [{ tipo: 'tramite', titulo: 'Transferencia de Volkswagen Gol Trend 2018', cliente: cli('Carla'), datos: [['Trámite', 'Transferencia'], ['Lo compró en', 'POTE, hace 3 días'], ['Regalo', reg]], texto: 'La agencia me dijo que la hiciera con un gestor.' }];
  const t = { mecanica: ['Ruido al frenar', 'Chilla adelante, del lado derecho.'], service: ['Cambio de aceite y filtro', '¿Qué aceite le ponen?'], gomeria: ['Alineación y balanceo', 'Tira para la derecha en la ruta.'], grua: ['Traslado a Villa María', 'No arranca, está en la cochera.'] }[c] || ['Consulta', ''];
  return [
    { tipo: 'turno', titulo: t[0], cliente: cli('Raúl'), turno: { dia: enDias(0), hora: '11:00' }, datos: [['Auto', 'Ford Ka 2017']], texto: t[1] },
    { tipo: 'turno', titulo: `${t[0]} · regalo de bienvenida`, cliente: cli('Carla'), turno: { dia: enDias(2), hora: '09:30' }, datos: [['Auto', 'Volkswagen Gol Trend 2018'], ['Lo compró en', 'POTE, hace 3 días'], ['Regalo', reg]], texto: 'Me llegó el regalo cuando compré el auto.' },
    ...(esTaller(n) ? [{ tipo: 'presupuesto', titulo: c === 'service' ? 'Service de los 60.000 km' : 'Patina el embrague', cliente: cli('Lucía'), datos: [['Auto', 'Peugeot 208 2019']], texto: c === 'service' ? '¿Cuánto sale con filtros y distribución?' : 'Patina cuando acelero en cuarta. ¿Cuánto sale más o menos?' }] : []),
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
export const serviciosDe = (n) => E.fichas[n.id]?.servicios || [];
const MAX = 8;
const vistaPrecios = (n) => {
  if (lava(n)) return `${tienePrecios(n) ? compara(n) : ''}<form class="form" data-f="precios-c"><p class="nota">Tus precios aparecen en el comparador de lavaderos y en tu página. La gente saca turno viendo cuánto paga.</p>${editaPrecios(n)}<button class="boton">Guardar precios</button></form>`;
  const l = serviciosDe(n), ej = BASE[n.categoria] || [], filas = Array.from({ length: Math.min(MAX, Math.max(l.length + 2, ej.length + 1)) }, (_, i) => `<div class="serv-c">${campo(i ? '' : 'Qué hacés', `st-${i}`, { v: l[i]?.t || (l.length ? '' : ej[i]?.[0] || ''), ph: 'Otro servicio', tope: 50 })}${campo(i ? '' : 'Desde', `sp-${i}`, { v: l[i]?.p ? num(l[i].p) : '', ph: ej[i] && !l.length ? num(ej[i][1]) : '', plata: 1 })}</div>`).join('');
  return `<form class="form" data-f="precios-c"><p class="nota">Poné un precio «desde». No te compromete: es para que la gente sepa más o menos cuánto sale antes de pedirte turno. Te dejamos algunos servicios de ejemplo: poné tu precio en los que hacés y borrá los que no. Lo que quede sin precio no se muestra.</p>${filas}<button class="boton">Guardar precios</button></form>`;
};
formularios['precios-c'] = (d) => { const n = yo(); if (!esComercio(n)) return; if (lava(n)) E.fichas[n.id] = { ...E.fichas[n.id], precios: leePrecios(d, n) }; else E.fichas[n.id] = { ...E.fichas[n.id], servicios: Array.from({ length: MAX }, (_, i) => ({ t: (d[`st-${i}`] || '').trim(), p: numero(d[`sp-${i}`]) })).filter((x) => x.t) }; guardar(); rearmar(); nav.repintar(); avisar('Precios guardados. Ya se ven en tu página'); };
/** En la página pública del comercio. */
export const listaServicios = (n) => { if (lava(n) || ['repuestos', 'seguros'].includes(n.categoria)) return ''; const l = serviciosDe(n).filter((x) => x.p); return l.length ? `<h2 class="tit">Precios de referencia</h2><ul class="filas tarifa-l">${l.map((x) => `<li><span class="fila-c"><span><b>${esc(x.t)}</b></span><em><small>desde</small> <b>${pesos(x.p)}</b></em></span></li>`).join('')}</ul><p class="nota">Son precios desde. El precio final lo confirma el comercio.</p>` : ''; };

// ── Clientes: el cruce con los autos que se venden en POTE ─────────────────
const REGALO = { lavadero: 'Primer lavado completo con 20% menos', detail: 'Pulido de ópticas sin cargo con tu primer tratamiento', mecanica: 'Revisión de 20 puntos sin cargo', service: 'Primer cambio de aceite con 15% menos', repuestos: '10% menos en tu primera compra', gomeria: 'Alineación sin cargo si comprás 2 cubiertas', grua: 'Primer traslado en la ciudad con 20% menos', gestoria: 'Informe de dominio sin cargo', seguros: 'Primer mes del seguro con 20% menos' };
const PARA = [['todos', 'Todo el que compra un auto en POTE'], ['usado', 'Solo si compra un usado'], ['cero', 'Solo si compra un 0 km']];
/** En la prueba, el último comercio de cada rubro ya tiene un regalo puesto, para que el comprador vea alguno. */
const ultimo = (n) => D.comercios.filter((c) => c.categoria === n.categoria).at(-1)?.id === n.id;
export function regalo(n) { const f = E.fichas[n.id]?.regalo; return f || { activo: ultimo(n) && n.categoria !== 'seguros', texto: REGALO[n.categoria] || '', para: 'todos', dias: '60', avisos: false }; }
export const regaloDe = (n, solo) => { const r = regalo(n); if (solo) return r.texto; return r.activo && r.texto ? `<div class="regalo-c">${icono('chispa')}<span><small>Si compraste tu auto en POTE</small><b>${esc(r.texto)}</b><small>Válido ${r.dias} días desde la compra${r.para === 'todos' ? '' : r.para === 'usado' ? ', para usados' : ', para 0 km'}.</small></span></div>` : ''; };
const AVISO = { lavadero: 'cada 15 días, para que vuelva a lavarlo', detail: 'cuando el tratamiento está por vencer', mecanica: 'cuando le toca una revisión, según los kilómetros que carga', service: 'cuando le toca el cambio de aceite, según los kilómetros que carga', repuestos: 'cuando le toca cambiar pastillas, batería o correa', gomeria: 'cuando le toca rotar o cambiar las cubiertas', grua: 'cuando sale a la ruta, como número de auxilio', gestoria: 'cuando compra o vende, para la transferencia', seguros: 'cuando el seguro está por vencer' };
const vistaClientes = (n) => { const r = regalo(n), vend = inventa(n, 'vend', 14, 31), vieron = r.activo ? inventa(n, 'vr', 6, vend - 4) : 0, usaron = r.activo ? Math.max(1, Math.round(vieron / 4)) : 0;
  return `<p class="intro-c">Cada vez que alguien compra un auto en POTE, le mostramos los regalos de bienvenida de los comercios de Bell Ville. Es el mejor momento para que te conozca: auto nuevo, ganas de cuidarlo.</p>
  <dl class="semana-c"><div><dd>${vend}</dd><dt>autos vendidos este mes en POTE</dt></div><div><dd>${vieron}</dd><dt>compradores vieron tu regalo</dt></div><div><dd>${usaron}</dd><dt>lo usaron y te pidieron turno</dt></div></dl><p class="nota">Números de ejemplo.</p>
  <h2 class="tit">Tu regalo de bienvenida</h2><form class="form" data-f="regalo-c"><label class="uno"><input type="checkbox" name="activo" id="f-activo"${r.activo ? ' checked' : ''}><span>Ofrecer un regalo a los que compran <i class="plan-i">Vidriera</i></span></label>${campo('Qué regalás', 'texto', { v: r.texto, req: 1, tope: 70, ayuda: 'Algo concreto: un descuento, un servicio sin cargo.' })}${opciones('A quién', 'para', PARA, r.para)}${opciones('Lo puede usar durante', 'dias', [['30', '30 días'], ['60', '60 días'], ['90', '90 días']], r.dias)}
  <h3 class="sub-c">Así lo ve el que compra</h3><div id="vista-regalo">${regaloDe(n) || '<p class="nota">Activalo para que se vea.</p>'}</div>
  <h2 class="tit">Recordatorios</h2><label class="uno"><input type="checkbox" name="avisos" id="f-avisos"${r.avisos ? ' checked' : ''}><span>Aparecer en los avisos de Mi auto <i class="plan-i fuerte">Premium</i></span></label><p class="nota">POTE le avisa al dueño ${AVISO[n.categoria] || 'cuando le toca'}, y en ese aviso aparecés vos con tu botón para pedir turno.</p>
  <button class="boton">Guardar</button></form><p class="privado-c">${icono('escudo')} No ves el nombre ni el teléfono de quien compra. Si quiere usar el regalo, te pide turno y ahí te llegan sus datos, como cualquier pedido.</p>`; };
formularios['regalo-c'] = (d) => { const n = yo(); if (!esComercio(n)) return; E.fichas[n.id] = { ...E.fichas[n.id], regalo: { activo: !!d.activo, texto: d.texto.trim(), para: d.para, dias: d.dias, avisos: !!d.avisos } }; guardar(); rearmar(); nav.repintar(); avisar(d.activo ? 'Listo. Lo van a ver los próximos que compren' : 'Guardado. El regalo quedó apagado'); };
/** En Mi auto: los regalos que tiene quien compró su auto en POTE. */
export const regalos = () => { const l = D.comercios.filter((c) => regalo(c).activo && regalo(c).texto); return l.length ? `<h2 class="tit">Regalos por comprar en POTE</h2><ul class="filas regalos-l">${l.map((c) => `<li><a href="#comercio-${c.id}">${redondo('chispa', c.tono)}<span><b>${esc(regalo(c).texto)}</b><small>${esc(c.nombre)} · ${CATEGORIAS[c.categoria].nombre}</small></span>${icono('entra')}</a></li>`).join('')}</ul>` : ''; };

// ── Mi plan: qué paga y qué recibe ─────────────────────────────────────────
const PLANES = [
  { k: 'arranque', t: 'Arranque', p: 0, l: ['Tu página con dirección, horario y WhatsApp', 'Te llegan pedidos, consultas y turnos', 'Opiniones de tus clientes', 'No tenés que cargar nada'] },
  { k: 'vidriera', t: 'Vidriera', p: 18000, l: ['Todo lo de Arranque', 'Tus precios o tu stock a la vista y en el comparador', 'Turnos y reservas directas desde la app', 'Regalo de bienvenida para los que compran auto'] },
  { k: 'premium', t: 'Premium', p: 38000, l: ['Todo lo de Vidriera', 'Primero en tu rubro', 'Aparecés en los avisos de Mi auto', 'Resumen de visitas y búsquedas cada semana', 'Te ayudamos a cargar tus precios o tu stock'] },
];
const vistaPlan = (n) => { const va = PLANES.some((x) => x.k === E.fichas[n.id]?.plan) ? E.fichas[n.id].plan : 'arranque';
  return `<p class="intro-c">Empezás con Arranque: sin cargo y sin cargar nada. Cuando quieras estar más presente, subís un escalón. Como socio fundador, los primeros 3 meses no pagás nada.</p><div class="planes-c">${PLANES.map((x, i) => `<article class="plan-c${x.k === va ? ' va' : ''}${x.k === 'premium' ? ' fuerte' : ''}"><small class="escalon-c">Escalón ${i + 1}</small><h3>${x.t}</h3><p class="precio-c">${x.p ? `<b>${pesos(x.p)}</b><small> por mes</small>` : '<b>Sin cargo</b>'}</p><ul>${(esTaller(n) ? PLAN_TALLER[x.k] : x.l).map((t) => `<li>${icono('si')} ${t}</li>`).join('')}</ul>${x.k === va ? '<p class="elegido-c">Es el que tenés</p>' : `<button class="boton linea" data-a="plan-c" data-k="${x.k}">Pasar a ${x.t}</button>`}</article>`).join('')}</div><p class="nota">Precios de ejemplo, todavía no definidos. En la prueba no se cobra nada.</p><h2 class="tit">Así se ve el resumen del Premium <small class="inv">números de ejemplo</small></h2>${semana(n)}`; };
acciones['plan-c'] = (b, { k }) => { const n = yo(); if (!esComercio(n)) return; E.fichas[n.id] = { ...E.fichas[n.id], plan: k }; guardar(); nav.repintar(); avisar('Elegido. En la prueba no se cobra nada'); };

/** Las vistas nuevas del panel, para sumar a las del mostrador. */
export const VISTAS_COMERCIO = {
  precios: () => { const n = yo(); return esComercio(n) && !['repuestos', 'seguros'].includes(n.categoria) ? vistaPrecios(n) : vacio('Esta parte es para comercios.', 'panel', 'Volver'); },
  clientes: () => { const n = yo(); return esComercio(n) ? vistaClientes(n) : vacio('Esta parte es para comercios.', 'panel', 'Volver'); },
  entregas: () => { const n = yo(); return n?.categoria === 'repuestos' ? vistaEntregas(n) : vacio('Esta parte es para casas de repuestos.', 'panel', 'Volver'); },
  stock: () => { const n = yo(); return n?.categoria === 'repuestos' ? vistaStock(n) : vacio('Esta parte es para casas de repuestos.', 'panel', 'Volver'); },
  plan: () => { const n = yo(); return esComercio(n) ? vistaPlan(n) : vacio('Esta parte es para comercios.', 'panel', 'Volver'); },
  pedir: () => { const n = yo(); return esTaller(n) ? vistaPedir(n) : vacio('Esta parte es para talleres.', 'panel', 'Volver'); },
};
