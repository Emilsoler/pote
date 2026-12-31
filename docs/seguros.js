// Seguros: elegir cobertura, cotizar con todos juntos y qué hacer si chocaste.
import { $, ruta, acciones, formularios, cambios, herramienta, nav, avisar, abrirHoja, cabeza, utiles, campo, opciones, misDatos, tomarDatos, eligeAuto, queAuto, aQuienes, elegidos, enviado, tildes, tildados, fecha, plegable, esc, icono, E, guardar, auto, miAuto } from './base.js';
import { crearPedido, deRubro } from './datos.js';
import { COBERTURAS, CUBRE, CHOQUE } from './saber.js';
import { enlaceWa, pesos } from './util.js';
import { armarPedido, revisar, cotizarTodas, parecida, USOS, COMPANIAS } from './cotizaciones.js';

const vuelta = ['servicio-seguros', 'Seguros'];
// ── Aseguradoras (logos arriba de la página de seguros) ─────────────────────
const ASEG = [['sancor.png', 'SanCor', 'SANCOR'], ['sancristobal.png', 'San Cristóbal', 'SAN CRISTÓBAL'], ['lasegunda.svg', 'La Segunda', 'LA SEGUNDA'], ['elnorte.png', 'El Norte', 'EL NORTE'], ['fedpat.png', 'Federación Patronal', 'FEDERACIÓN'], ['lacaja.png', 'La Caja', 'LA CAJA', 'alto'], ['cooperacion.png', 'Cooperación', 'COOPERACIÓN']];
/** Estandartes: recuadros altos e inclinados (como las agencias), más anchos, con el logo grande y derecho y el nombre gigante de fondo, parado. Se deslizan de costado. Los colores salen del logo (app.js, data-tono-logo). */
export const aseguradoras = () => `<section class="aseguradoras" aria-labelledby="t-aseg"><h2 class="tit" id="t-aseg">Aseguradoras</h2><div class="estandartes">${ASEG.map(([f, n, g, k = '']) => `<div class="estandarte ${k}"><span class="e-nombre" aria-hidden="true">${g}</span><img class="logo imagen" src="logos-seguros/${f}?v=1" alt="${n}" data-tono-logo></div>`).join('')}</div></section>`;
export const H = [herramienta('choque', 'Tuve un choque', 'Qué hacer ahora, paso a paso', 'sirena', 'violeta', 'accidente siniestro denuncia chocaron emergencia'), herramienta('cotizar', 'Cotizá una vez, te responden todos', 'Comparás los precios acá', 'recibo', 'lila', 'seguro poliza precio cotizacion'), herramienta('cotizaciones', 'Cotizaciones', 'Cargás el auto una vez y comparás compañías', 'rayo', 'violeta', 'sancor seguro cotizacion online precio ya aseguradora companias ofertas comparar'), herramienta('coberturas', '¿Qué cobertura me conviene?', 'Cuatro preguntas y te decimos', 'escudo', 'menta', 'terceros completo todo riesgo responsabilidad civil franquicia granizo')];

// ── Cotizar ─────────────────────────────────────────────────────────────────
let sugerida = 'tc';
ruta('cotizar', 'servicios', (arg) => `${cabeza({ t: 'Cotizá tu seguro', p: 'Lo cargás una sola vez y te contestan todos los productores.', tono: 'lila', volver: vuelta })}<div class="ancho angosto"><form class="form" data-f="cotizar">${eligeAuto((arg || '').replace('-', ':'))}
  ${opciones('Cobertura', 'cobertura', Object.values(COBERTURAS).map((c) => c.n), COBERTURAS[sugerida].n)}<a class="mas" href="#coberturas">¿No sabés cuál? Te ayudamos ${icono('sigue')}</a><a class="mas" href="#cotizaciones${arg ? `-${arg}` : ''}">¿Querés ver precios ya? Mirá las cotizaciones ${icono('sigue')}</a>${opciones('¿Para qué lo usás?', 'uso', ['Particular', 'Trabajo', 'Aplicaciones de viajes'], 'Particular')}${opciones('¿Dónde duerme?', 'duerme', ['En cochera', 'En la calle'], 'En cochera')}${opciones('Además', 'extra', ['Tiene GNC', 'Está prendado', 'Quiero granizo'], [], { varias: 1 })}${aQuienes(deRubro('seguros'))}${misDatos()}<button class="boton">Pedir cotizaciones</button></form></div>`);
formularios.cotizar = (d) => { const a = queAuto(d), para = a && elegidos(d); if (!a || !para.length || !tomarDatos(d)) return; enviado(crearPedido({ tipo: 'seguro', para, titulo: a.texto, auto: a.auto, vid: a.vid, datos: [['Cobertura', d.cobertura], ['Uso', d.uso], ['Duerme', d.duerme], ['Además', [].concat(d.extra || []).join(', ')]] }), 'Pedido enviado a los productores'); };

// ── Cotizaciones: las ofertas de las compañías ──────────────────────────────
// La página le pide la cotización a la función de cada compañía en Supabase, y cada función a su compañía.
// Por ahora cotiza Sancor; la idea es llegar a cinco o más (se suman en cotizaciones.js). Sin las llaves,
// las funciones contestan con precios de prueba y lo dicen: la pantalla lo muestra bien grande.
let deDonde = '';
const vehiculo = (arg) => { const a = String(arg || ''), k = a.slice(0, 1), id = a.slice(2), x = k === 'v' ? auto(id) : k === 'm' ? miAuto(id) : null; return x ? { k, x } : null; };
const nombres = () => { const l = COMPANIAS.map((c) => c.nombre); return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]; };
ruta('cotizaciones', 'servicios', (arg) => { deDonde = arg || ''; const a = vehiculo(arg), v = a?.x || {}, gnc = /gnc/i.test(v.combustible || ''), cero = a?.k === 'v' && v.km === 0;
  return `${cabeza({ t: 'Cotizaciones', p: 'Cargás tu auto una vez y ves las ofertas de las compañías, una al lado de la otra.', tono: 'violeta', volver: E.sombrero ? ['panel-cotizaciones', 'Tu panel'] : a?.k === 'v' && E.compra === v.id ? ['compra', 'Tu compra'] : vuelta })}<div class="ancho angosto apila"><form class="form" data-f="cotizaciones">
  <div class="dos-c">${campo('Marca', 'marca', { v: v.marca, req: 1, ph: 'Fiat' })}${campo('Modelo', 'modelo', { v: v.modelo, req: 1, ph: 'Cronos' })}</div>
  <div class="dos-c">${campo('Versión', 'version', { v: v.version, ph: 'Drive 1.3' })}${campo('Año', 'anio', { v: v.anio, req: 1, num: 1, tope: 4, ph: '2022' })}</div>
  ${opciones('¿Para qué lo usás?', 'uso', USOS, 'particular')}${campo('Código postal', 'cp', { v: E.cp || '2550', req: 1, num: 1, tope: 4, ayuda: 'Donde duerme el auto. Bell Ville es 2550.' })}
  ${opciones('Además', 'extra', [['gnc', 'Tiene GNC'], ['0km', 'Es 0 km']], [gnc && 'gnc', cero && '0km'].filter(Boolean), { varias: 1 })}
  <p class="nota">Para cotizar no hace falta tu nombre ni tu teléfono. Por ahora cotiza ${esc(nombres())}; pronto se suman más compañías.</p><button class="boton">Ver ofertas</button></form><div id="cot-res" aria-live="polite"></div></div>`; });
const sigue = () => `#cotizar${deDonde ? `-${deDonde}` : ''}`;
// Desde el panel (agencia o Mutual) no se pide a un productor: se le manda la cotización al cliente.
const enPanel = () => !!E.sombrero;
const linea = (c) => `<span><b>${esc(c.nombre)}</b><small>${esc(c.detalle)}${c.suma_asegurada ? ` Asegurado por ${pesos(c.suma_asegurada)}.` : ''}${c.franquicia ? ` Franquicia: ${pesos(c.franquicia)}.` : ''}</small></span><em><b>${pesos(c.premio_mensual)}</b><small>por mes</small></em>`;
const deUna = (r) => r.error ? `<h2 class="tit">${esc(r.compania.nombre)}</h2><p class="nota">${esc(r.error)}</p>`
  : `<h2 class="tit">${esc(r.aseguradora)}</h2><ul class="filas tarifa-l">${r.coberturas.map((c) => (enPanel() ? `<li><div class="llave">${linea(c)}</div></li>` : `<li><a href="${sigue()}" data-a="cot-sigue" data-k="${parecida(c.nombre)}">${linea(c)}</a></li>`)).join('')}</ul>`;
/** El texto para el cliente: auto, y cada cobertura con su precio por mes. */
const paraCliente = (p, l) => [`Cotización de seguro para tu ${p.marca} ${p.modelo} ${p.anio}${l.some((r) => r.modo === 'prueba') ? ' (PRECIOS DE PRUEBA)' : ''}:`, ...l.filter((r) => !r.error).flatMap((r) => [`\n${r.aseguradora}`, ...r.coberturas.map((c) => `• ${c.nombre}: ${pesos(c.premio_mensual)} por mes`)]), '\nTe la confirma el productor al contratar.'].join('\n');
let ultimo = null;
const ofertas = (l) => { const ok = l.filter((r) => !r.error), prueba = ok.find((r) => r.modo === 'prueba');
  if (!ok.length) return `<div class="vacio"><p>${esc(l[0]?.error || 'No pudimos cotizar ahora.')}</p><a class="boton" href="${sigue()}">Pedir a los productores</a></div>`;
  return `${prueba ? `<div class="prueba"><b>Precios de prueba</b><p>${esc(prueba.aviso || 'Son inventados: todavía no están conectadas las llaves de las compañías.')} No los uses para decidir.</p></div>` : ''}${l.map(deUna).join('')}
  ${enPanel() ? `<a class="boton" target="_blank" rel="noopener" href="${enlaceWa('', paraCliente(ultimo, l))}">Mandárselo al cliente por WhatsApp</a>` : '<p class="nota">Tocá una para pedírsela a un productor: él te confirma el precio y hace la póliza.</p>'}`; };
formularios.cotizaciones = async (d, f, boton) => {
  const p = armarPedido(d, vehiculo(deDonde)?.k === 'v' ? vehiculo(deDonde).x : null), mal = revisar(p), res = $('#cot-res');
  if (mal) return avisar(mal, true);
  E.cp = p.cp; guardar(); if (boton) boton.disabled = true; res.innerHTML = '<p class="nota">Pidiendo las ofertas…</p>';
  const l = await cotizarTodas(p); ultimo = p; if (boton) boton.disabled = false;
  res.innerHTML = ofertas(l);
  res.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
};
acciones['cot-sigue'] = (b, { k }) => { sugerida = k; }; // el enlace ya lleva a «Cotizá tu seguro» con esa cobertura elegida

// ── Qué cobertura ───────────────────────────────────────────────────────────
const Q = { anio: 'Entre 2015 y 2021', repone: 'No', uso: 'Todos los días', prenda: 'No' };
function consejo() {
  const nuevo = Q.anio === '2022 o más nuevo', viejo = Q.anio === 'Antes de 2015', prenda = Q.prenda === 'Sí', puede = Q.repone === 'Sí';
  const k = nuevo && (!puede || Q.uso === 'Todos los días') ? 'tr' : viejo && puede && !prenda ? 'rc' : 'tc'; sugerida = k;
  const por = { tr: 'Es un auto nuevo: arreglarlo sale caro y conviene tener cubiertos también tus propios choques.', tc: 'Te cubre lo que más duele perder, el robo y la destrucción total, sin pagar por los golpes chicos.', rc: 'Por el valor del auto, y si podés reponerlo, quizás no se justifique pagar más. Nunca salgas sin esta: es la obligatoria.' }[k];
  return `<div class="veredicto lila"><small>Yo miraría</small><b>${COBERTURAS[k].n}</b><p>${por}</p>${prenda ? '<p>Como está prendado, quien te presta suele pedir una cobertura mínima. Preguntale antes de contratar.</p>' : ''}<a class="boton oscuro" href="#cotizar">Cotizar ${COBERTURAS[k].n.toLowerCase()}</a></div>`;
}
ruta('coberturas', 'servicios', () => `${cabeza({ t: '¿Qué cobertura me conviene?', tono: 'menta', volver: vuelta })}<div class="ancho dos-col"><div class="form">${opciones('¿De qué año es?', 'anio', ['Antes de 2015', 'Entre 2015 y 2021', '2022 o más nuevo'], Q.anio, { c: 'consejo' })}${opciones('Si te lo roban, ¿podrías comprar otro?', 'repone', ['Sí', 'No'], Q.repone, { c: 'consejo' })}${opciones('¿Cuánto lo usás?', 'uso', ['Todos los días', 'De vez en cuando'], Q.uso, { c: 'consejo' })}${opciones('¿Lo estás pagando en cuotas?', 'prenda', ['Sí', 'No'], Q.prenda, { c: 'consejo' })}</div><div id="consejo" aria-live="polite">${consejo()}</div></div>
  <div class="ancho"><h2 class="tit">Qué cubre cada una</h2><div class="scroll"><table class="tabla cubre"><thead><tr><td></td>${Object.values(COBERTURAS).map((c) => `<th scope="col">${c.n}</th>`).join('')}</tr></thead><tbody>${CUBRE.map(([t, ...x]) => `<tr><th scope="row">${t}</th>${x.map((n) => `<td>${n === 1 ? `<span class="si">${icono('si')}</span><span class="oculto">Sí</span>` : n ? 'Según la póliza' : '<span aria-hidden="true">—</span><span class="oculto">No</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="nota">Así suelen armarse en Argentina. Cada póliza tiene sus límites y exclusiones: pedile al productor que te las muestre.</p></div>`);
cambios.consejo = (e) => { Q[e.name] = e.value; $('#consejo').innerHTML = consejo(); };

// ── Tuve un choque ──────────────────────────────────────────────────────────
const C = () => (E.choque ||= {});
const limite = () => { const c = C(); if (!c.cuando) return ''; const f = new Date(new Date(c.cuando).getTime() + 72 * 36e5), q = Math.ceil((f - Date.now()) / 36e5); return `<p class="plazo${q < 24 ? ' poco' : ''}">${icono('reloj')} <span>${q > 0 ? `Avisale a tu aseguradora antes del <b>${fecha(f.toISOString())} a las ${f.toTimeString().slice(0, 5)}</b>: son 72 horas.` : 'Pasaron las 72 horas. Avisale igual, hoy mismo, y explicá por qué tardaste.'}</span></p>`; };
const relato = () => { const c = C(), l = [['Cuándo', c.cuando && new Date(c.cuando).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short' })], ['Dónde', c.lugar], ['El otro conductor', c.otro], ['Su auto y patente', c.patente], ['Su seguro', c.seguro], ['Testigos', c.testigos], ['Qué pasó', c.relato]].filter((x) => x[1]); return l.length ? `DATOS DEL CHOQUE\n${l.map(([k, v]) => `${k}: ${v}`).join('\n')}` : ''; };
ruta('choque', 'servicios', () => { const c = C(), k = (t, n, o = {}) => campo(t, n, { v: c[n], c: 'choque', ...o }); return `${cabeza({ t: 'Tuve un choque', p: 'Respirá. Vamos de a un paso.', tono: 'violeta', volver: vuelta })}
  <div class="ancho angosto apila"><div class="sos"><p><b>¿Hay heridos? Llamá ya.</b></p><div><a href="tel:107"><b>107</b>Ambulancia</a><a href="tel:101"><b>101</b>Policía</a><a href="tel:100"><b>100</b>Bomberos</a></div></div>
  <ol class="guia">${CHOQUE.map(([t, p], i) => `<li><label><input type="checkbox" data-c="tilde" id="t-choque-${i}" value="choque-${i}"${E.marcas[`choque-${i}`] ? ' checked' : ''}><span><b>${t}</b><small>${p}</small></span></label></li>`).join('')}</ol>
  <section class="form"><h2>Anotá todo acá</h2><p class="nota">Queda guardado solo en este teléfono.</p>${k('¿Cuándo fue?', 'cuando', { tipo: 'datetime-local' })}<div id="limite" aria-live="polite">${limite()}</div>${k('¿Dónde?', 'lugar', { ph: 'Esquina, ruta y kilómetro' })}<div class="dos-c">${k('El otro conductor', 'otro', { ph: 'Nombre, DNI y teléfono' })}${k('Su auto y patente', 'patente')}${k('Su aseguradora', 'seguro')}${k('Testigos', 'testigos', { ph: 'Nombre y teléfono' })}</div>${k('Contá qué pasó, con tus palabras', 'relato', { largo: 4 })}</section>
  <div class="acc"><button class="boton" data-a="choque-manda">Mandárselo a mi productor</button><button class="boton linea" data-a="choque-copia">${icono('copia')} Copiar</button></div><button class="enlace" data-a="choque-borra">Borrar todo y empezar de nuevo</button>
  ${plegable('¿Y si el otro se fue?', '<p>Anotá lo que recuerdes de la patente, el modelo y el color, y buscá testigos o cámaras. Hacé la denuncia policial. Irse y dejar a una persona herida es delito.</p>')}${plegable('¿Tengo que denunciar aunque la culpa sea del otro?', '<p>Sí. Tenés que avisarle a tu aseguradora igual, dentro de las 72 horas. El reclamo por tus daños va contra el seguro del otro.</p>')}
  <p class="nota">Guía orientativa, basada en la información de <a href="https://www.argentina.gob.ar/choque-con-el-auto" target="_blank" rel="noopener">argentina.gob.ar</a>.</p></div>`; });
cambios.choque = (e) => { C()[e.name] = e.value; guardar(); if (e.name === 'cuando') $('#limite').innerHTML = limite(); };
acciones['choque-copia'] = async () => { const t = relato(); if (!t) return avisar('Primero anotá algún dato', true); try { await navigator.clipboard.writeText(t); avisar('Copiado'); } catch { nav.ir('choque'); avisar('No se pudo copiar', true); } };
acciones['choque-borra'] = () => { E.choque = {}; for (const k of Object.keys(E.marcas)) if (k.startsWith('choque-')) delete E.marcas[k]; guardar(); nav.repintar(); };
acciones['choque-manda'] = () => { const c = C(); if (!c.cuando || !c.relato) return avisar('Anotá al menos cuándo fue y qué pasó', true); const l = deRubro('seguros'); abrirHoja('¿Quién es tu productor?', `<form class="form" data-f="choque">${opciones('Se lo mandamos a', 'para', l.map((x) => [x.id, esc(x.nombre)]), l[0]?.id, { req: 1 })}${misDatos()}<button class="boton">Mandar</button></form>`); };
formularios.choque = (d) => { if (!tomarDatos(d)) return; const c = C(); enviado(crearPedido({ tipo: 'choque', para: [d.para], titulo: `Choque del ${fecha(c.cuando.slice(0, 10), { day: 'numeric', month: 'long' })}`, texto: relato(), datos: [['Dónde', c.lugar]] }), 'Tu productor ya tiene los datos'); };
