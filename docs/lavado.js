// Lavaderos y Car Detail: comparar precios, sacar turno y saber qué conviene.
import { $, $$, ruta, acciones, formularios, cambios, herramienta, nav, avisar, cabeza, av, fila, filas, redondo, opciones, misDatos, tomarDatos, eligeAuto, queAuto, agenda, estado, enviado, vacio, falta, campo, esc, pesos, numero, icono, E, negocio } from './base.js';
import { crearPedido, deRubro } from './datos.js';

const vuelta = ['servicio-lavado', 'Lavaderos'];
export const H = [herramienta('lavado', 'Compará precios', 'Qué cobra cada uno, según tu auto', 'etiqueta', 'agua', 'lavadero lavar lavado limpieza pulido ceramico acrilico tapizado detailing detail encerado'), herramienta('cuidado', '¿Qué le hago?', 'Manchas, rayitas, olor u ópticas amarillas', 'chispa', 'violeta', 'rayas opaco brillo pintura detailing detail lavadero')];
export const SERVICIOS = {
  basico: ['Lavado por fuera', 'Carrocería, llantas y vidrios'], completo: ['Lavado completo', 'Por fuera, aspirado y tablero'], motor: ['Motor y chasis', 'Saca barro, grasa y sal'], tapizado: ['Limpieza de tapizados', 'Butacas, alfombras y techo'],
  pulido: ['Pulido', 'Saca lo opaco y las rayitas finas'], acrilico: ['Tratamiento acrílico', 'Brillo y protección por unos meses'], ceramico: ['Tratamiento cerámico', 'La protección que más dura'], opticas: ['Pulido de ópticas', 'Vuelven a ser transparentes'],
};
const TAM = [['0', 'Auto'], ['1', 'SUV o pickup']], L = { q: 'completo', g: 0 };
const tarda = (m) => (m >= 480 ? (m > 480 ? `${Math.round(m / 480)} días` : 'Un día') : m >= 60 ? `${String(Math.round(m / 30) / 2).replace('.', ',')} h` : `${m} min`);
const los = () => deRubro('lavadero', 'detail'), conPrecio = (k) => los().filter((n) => n.precios?.[k]).sort((a, b) => a.precios[k][L.g] - b.precios[k][L.g]);
const tamanio = (c) => opciones('Tu vehículo es', 'tam', TAM, L.g, { c });

// ── Comparar ────────────────────────────────────────────────────────────────
const tabla = () => { const l = conPrecio(L.q); return l.length ? `<p class="nota">${SERVICIOS[L.q][1]}.</p><ul class="filas tarifa-l">${l.map((n, i) => `<li><a href="#lavar-${n.id}-${L.q}">${av(n)}<span><b>${esc(n.nombre)}</b><small>${tarda(n.precios[L.q][2])} · ${estado(n)}</small></span><em><b>${pesos(n.precios[L.q][L.g])}</b>${!i && l.length > 1 ? '<small>El más bajo</small>' : ''}</em>${icono('entra')}</a></li>`).join('')}</ul>` : vacio('Todavía nadie cargó este precio.', 'servicio-lavado', 'Ver los lavaderos'); };
ruta('lavado', 'servicios', (k) => { if (SERVICIOS[k]) L.q = k; return `${cabeza({ t: 'Compará precios', p: 'Elegí qué le hacen y tocá para sacar turno.', tono: 'agua', volver: vuelta })}<div class="ancho angosto"><div class="tipos con-aire" role="group" aria-label="Servicio">${Object.entries(SERVICIOS).map(([s, [t]]) => `<button data-a="lav-q" data-v="${s}" aria-pressed="${s === L.q}">${t}</button>`).join('')}</div>${tamanio('lav-tabla')}<div id="tarifas" aria-live="polite">${tabla()}</div></div>`; });
acciones['lav-q'] = (b, { v }) => { L.q = v; for (const x of $$('[data-a=lav-q]')) x.setAttribute('aria-pressed', x === b); $('#tarifas').innerHTML = tabla(); };
cambios['lav-tabla'] = (e) => { L.g = +e.value; $('#tarifas').innerHTML = tabla(); };

// ── La lista de precios en la página del comercio ───────────────────────────
const lista = (n) => `<ul class="filas tarifa-l">${Object.entries(n.precios).map(([k, p]) => `<li><a href="#lavar-${n.id}-${k}"><span><b>${SERVICIOS[k][0]}</b><small>${SERVICIOS[k][1]} · ${tarda(p[2])}</small></span><em><b>${pesos(p[L.g])}</b></em>${icono('entra')}</a></li>`).join('')}</ul>`;
export const preciosDe = (n) => (Object.keys(n.precios || {}).length ? `<h2 class="tit">Precios</h2><div data-de="${n.id}" id="lista-p">${tamanio('lav-lista')}<div id="tarifas" aria-live="polite">${lista(n)}</div></div>` : '');
cambios['lav-lista'] = (e) => { L.g = +e.value; $('#tarifas').innerHTML = lista(negocio($('#lista-p').dataset.de)); };

// ── Turno, con el precio a la vista ─────────────────────────────────────────
let en = null, elegido = '';
const tarifas = () => Object.entries(en.precios).map(([k, p]) => `<label class="tarifa"><input type="radio" name="que" id="f-que-${k}" value="${k}" data-c="lav-que"${k === elegido ? ' checked' : ''}><span><b>${SERVICIOS[k][0]}</b><small>${tarda(p[2])}</small></span><em><b>${pesos(p[L.g])}</b></em></label>`).join('');
const total = () => `<span>${SERVICIOS[elegido][0]}</span><b>${pesos(en.precios[elegido][L.g])}</b>`;
ruta('lavar', 'servicios', (arg) => { const [id, k] = (arg || '').split('-'), n = los().find((x) => x.id === id); if (!n) return falta(); if (!Object.keys(n.precios || {}).length) return vacio('Este comercio todavía no cargó sus precios.', `turno-${n.id}`, 'Pedir turno igual');
  en = n; elegido = n.precios[k] ? k : Object.keys(n.precios)[0]; const busca = (n.etiquetas || []).some((e) => /buscar/i.test(e));
  return `${cabeza({ t: 'Sacá turno', p: `${esc(n.nombre)}, ${esc(n.direccion)}`, tono: 'agua', volver: [`comercio-${n.id}`, esc(n.nombre)] })}<div class="ancho angosto"><form class="form" data-f="lavar">${tamanio('lav-tam')}<fieldset class="tarifas-f"><legend>¿Qué le hacemos?</legend><div id="tarifas">${tarifas()}</div></fieldset>${agenda(n, 60)}${busca ? `${opciones('¿Cómo llega el auto?', 'llega', [['', 'Lo llevo'], ['si', 'Que lo busquen']], '', { c: 'lav-busca' })}${campo('¿Dónde lo buscan?', 'donde', { ph: 'Córdoba 450', oculto: 1 })}` : ''}${eligeAuto()}${campo('Algo que tengan que saber', 'texto', { largo: 2, ph: 'Tiene pelos de perro en el asiento de atrás' })}${misDatos()}<p class="total" id="total" aria-live="polite">${total()}</p><button class="boton">Pedir el turno</button><p class="nota">Pagás ahí. Si está muy sucio, el precio puede cambiar: te avisan antes de empezar.</p></form></div>`; });
cambios['lav-tam'] = (e) => { L.g = +e.value; $('#tarifas').innerHTML = tarifas(); $('#total').innerHTML = total(); };
cambios['lav-que'] = (e) => { elegido = e.value; $('#total').innerHTML = total(); };
cambios['lav-busca'] = (e) => { $('[data-campo=donde]').hidden = !e.value; $('#f-donde').required = !!e.value; };
formularios.lavar = (d) => { if (!d.dia || !d.hora) return avisar('Elegí día y hora', true); const a = queAuto(d); if (!a || !tomarDatos(d)) return; const p = en.precios[d.que][L.g]; enviado(crearPedido({ tipo: 'turno', para: [en.id], titulo: SERVICIOS[d.que][0], texto: d.texto, auto: a.auto, vid: a.vid, precio: p, turno: { dia: d.dia, hora: d.hora }, datos: [['Precio', pesos(p)], ['Tarda', tarda(en.precios[d.que][2])], ['Auto', a.texto], ['Tamaño', TAM[L.g][1]], ['Lo buscan en', d.llega ? d.donde : '']] }), 'Turno pedido'); };

// ── ¿Qué le hago? ───────────────────────────────────────────────────────────
const CASOS = [['La pintura está opaca', 'pulido', 'El pulido saca la capa quemada por el sol. Después conviene protegerla.'], ['Tiene rayitas finas', 'pulido', 'Las que no se sienten con la uña salen puliendo. Las hondas van al chapista.'], ['Es nuevo y lo quiero cuidar', 'ceramico', 'El cerámico dura más y es más caro. Si buscás gastar menos, mirá el acrílico.'], ['Quiero que brille para venderlo', 'acrilico', 'Un lavado completo y un acrílico cambian mucho las fotos.'], ['Tiene manchas u olor adentro', 'tapizado', 'Se lava con máquina y se seca bien, para que no quede humedad.'], ['Las ópticas están amarillas', 'opticas', 'Se pulen y se sellan. Además, de noche vas a ver mejor.'], ['Viene del campo, lleno de barro', 'motor', 'El barro pegado junta humedad y oxida. En el motor, que lo haga alguien con experiencia.']];
ruta('cuidado', 'servicios', () => `${cabeza({ t: '¿Qué le hago?', p: 'Elegí lo que le pasa y mirá quién lo hace.', tono: 'violeta', volver: vuelta })}<div class="ancho angosto apila">${CASOS.map(([t, k, x]) => { const l = conPrecio(k); return `<details class="pliega"><summary><span>${t}</span>${icono('baja', 'fl')}</summary><div class="dentro"><p>${x}</p><p><a class="chip" href="#lavado-${k}">${SERVICIOS[k][0]}${l.length ? ` desde ${pesos(l[0].precios[k][0])}` : ''} ${icono('sigue')}</a></p></div></details>`; }).join('')}</div>`);

// ── El comercio mantiene sus precios ────────────────────────────────────────
export const editaPrecios = (n) => `<h2 class="tit">Tus precios</h2><p class="nota">Lo que dejes vacío no se muestra.</p>${Object.entries(SERVICIOS).map(([k, [t]]) => { const p = n.precios?.[k]; return `<fieldset class="precio-e"><legend>${t}</legend><div class="dos-c">${campo('Auto', `pa-${k}`, { plata: 1, v: p ? p[0].toLocaleString('es-AR') : '' })}${campo('SUV o pickup', `pg-${k}`, { plata: 1, v: p ? p[1].toLocaleString('es-AR') : '' })}</div></fieldset>`; }).join('')}`;
const TIEMPO = { basico: 30, completo: 60, motor: 60, tapizado: 240, pulido: 480, acrilico: 480, ceramico: 960, opticas: 60 };
export const leePrecios = (d, n) => Object.fromEntries(Object.keys(SERVICIOS).map((k) => { const a = numero(d[`pa-${k}`]) || 0, g = numero(d[`pg-${k}`]) || 0; return [k, a || g ? [a || g, g || a, n.precios?.[k]?.[2] || TIEMPO[k]] : null]; }).filter((x) => x[1]));
