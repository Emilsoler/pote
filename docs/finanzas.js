// Financiación: qué auto alcanza, cuánto sale por mes, en qué se va la cuota y el pedido a la Mutual.
import { $, $$, ruta, acciones, formularios, cambios, herramienta, nav, avisar, cabeza, utiles, grilla, foto, uso, campo, opciones, misDatos, tomarDatos, plegable, tildes, enviado, falta, vacio, esc, num, pesos, numero, nombreDe, precioDe, icono, E, D, auto, agDe } from './base.js';
import { crearPedido, miAuto } from './datos.js';
import { simularCredito } from './credito.js';
import { financia, cuotaDe, alcanza, entregaNecesaria } from './financiacion.js';
import { porc, plural, plano } from './util.js';
import { pon, rodar } from './movimiento.js';

const H = [herramienta('alcanza', '¿Qué auto me alcanza?', 'Con lo que tenés y lo que podés pagar por mes', 'auto', 'menta'), herramienta('simular', 'Simulá tu cuota', 'Con el valor y el año que quieras', 'calcula', 'violeta', 'cuotas tasa interes cft prestamo'), herramienta('credito', 'Pedí el crédito', 'Tres pasos y lo seguís desde acá', 'plata', 'pino', 'solicitud mutual prestamo prenda')];
// El primero ya está anotado por Agencias: que no salga dos veces en el buscador.
import { HERRAMIENTAS } from './base.js'; HERRAMIENTAS.splice(HERRAMIENTAS.indexOf(H[0]), 1);

export const NOTA = 'Simulación orientativa. Crédito para asociados de la Asociación Mutual Bell, sujeto a aprobación. CFT: costo financiero total, efectivo anual, con gastos y seguro.';
const cond = () => D.financiacion.condiciones, apagada = () => !D.financiacion.habilitada;
const S = { id: null, monto: 0, n: 0 }, L = { precio: 20000000, anio: 2022 }, B = { entrega: '', mensual: '' };
const libre = () => ({ id: 'libre', precio: L.precio, anio: L.anio, rubro: cond().rubros[0], estado: 'disponible' });
const elegido = () => (S.id === 'libre' ? libre() : auto(S.id));

// ── La calculadora ──────────────────────────────────────────────────────────
/** En qué se va lo que pagás: una barra partida, con sus números. */
function desglose(f) {
  const s = simularCredito({ capital: S.monto, cuotas: S.n, g: cond().gastos, tasa: f.tasa }), l = [['Lo que te prestan', s.capital, 'capital'], ['Intereses', s.intereses, 'interes'], ['Sellado, Registro y contratos', s.gastos, 'gastos'], ['Seguro, administración e impuestos', s.totalCredito - s.capital - s.intereses - s.gastos, 'otros']];
  return `<div class="partes" aria-hidden="true">${l.map(([, x, k]) => `<i class="${k}" style="flex:${x / s.totalCredito}"></i>`).join('')}</div><dl class="partes-l">${l.map(([t, x, k]) => `<div><dt><i class="${k}"></i>${t}</dt><dd>${pesos(x)}</dd></div>`).join('')}<div><dt><b>Total que pagás</b></dt><dd><b>${pesos(s.totalCredito)}</b></dd></div></dl>`;
}
const plazos = (f) => `<table class="tabla"><thead><tr><th scope="col">Cuotas</th><th scope="col">Por mes</th><th scope="col">Total</th></tr></thead><tbody>${f.plazos.map((n) => { const c = cuotaDe(S.monto, n, f.tasa, D.financiacion); return `<tr${n === S.n ? ' class="esta"' : ''}><th scope="row">${n}</th><td>${pesos(c.cuota)}</td><td>${pesos(c.total)}</td></tr>`; }).join('')}</tbody></table>`;
const cuenta = (v, f) => { const c = cuotaDe(S.monto, S.n, f.tasa, D.financiacion); return `<p>${S.n} cuotas de</p><p class="grande" data-n="${c.cuota}">${pesos(c.cuota)}</p><p class="tasa">CFT ${porc(c.cft)} · TNA ${porc(c.tna)}</p><p>Vos ponés ${pesos(v.precio - S.monto)}</p>`; };
const rehacer = () => { const v = elegido(), f = financia(v, D.financiacion); pon('#res', cuenta(v, f)); $('#o-monto').textContent = pesos(S.monto); for (const [q, g] of [['#desglose', desglose], ['#plazos', plazos]]) if ($(q)) $(q).innerHTML = g(f); };
export function calculadora(real, pedir = true) {
  const v = real || libre(), f = financia(v, D.financiacion); if (!f) return '';
  if (S.id !== v.id || S.monto > f.maximo || S.monto < f.minimo || !f.plazos.includes(S.n)) Object.assign(S, { id: v.id, monto: f.maximo, n: Math.max(...f.plazos) });
  return `<section class="calc" id="calc"><h2>${real ? 'Calculá tu cuota' : '¿Cuánto sería por mes?'}</h2><div aria-live="polite" id="res">${cuenta(v, f)}</div>
    <label class="corre" for="monto"><span>Te prestan</span><b id="o-monto">${pesos(S.monto)}</b><input type="range" id="monto" data-c="monto" min="${f.minimo}" max="${f.maximo}" step="${f.paso}" value="${S.monto}"></label>
    <div class="plazos" role="group" aria-label="Cantidad de cuotas">${f.plazos.map((n) => `<button data-a="plazo" data-v="${n}" aria-pressed="${n === S.n}">${n}</button>`).join('')}</div>
    ${plegable('Comparar los plazos', `<div id="plazos">${plazos(f)}</div>`)}${plegable('¿En qué se va la plata?', `<div id="desglose">${desglose(f)}</div>`)}
    ${real && pedir ? `<a class="boton oscuro" href="#credito-${v.id}">Pedir este crédito</a>` : ''}<p class="nota">${NOTA}</p></section>`;
}
cambios.monto = (e) => { S.monto = +e.value; rehacer(); };
acciones.plazo = (b, { v }) => { S.n = +v; for (const e of $$('[data-a=plazo]')) e.setAttribute('aria-pressed', e === b); rehacer(); };
cambios.libre = (e) => { L[e.name] = +e.value; const o = $('#o-precio'); if (o) o.textContent = pesos(L.precio); const n = S.n, abiertos = $$('#calc details').map((d) => d.open); S.id = null; const era = $('#res')._v || [+$('#res [data-n]').dataset.n], f = financia(libre(), D.financiacion); if (f) Object.assign(S, { id: 'libre', monto: f.maximo, n: f.plazos.includes(n) ? n : Math.max(...f.plazos) }); $('#calc').outerHTML = calculadora(null); $$('#calc details').forEach((d, i) => { d.open = abiertos[i]; }); rodar($('#res'), era); };

const cerrado = () => `<div class="ancho">${vacio('La Mutual no está tomando pedidos en este momento.', 'autos', 'Ver autos')}</div>`;
ruta('financiacion', 'autos', () => { if (apagada()) return cerrado(); const c = cond(), mio = E.pedidos.find((p) => p.mio && p.tipo === 'credito' && !p.cancelado); return `${cabeza({ t: 'Pagalo en cuotas', p: `La Asociación Mutual Bell financia a sus asociados hasta el ${porc(c.pct_financiable)} del valor, en autos ${c.anio_minimo} o más nuevos, en hasta ${Math.max(...c.plazos)} cuotas.`, tono: 'menta', volver: ['', 'Inicio'] })}
  <div class="ancho">${mio ? `<a class="franja menta-c arriba" href="#pedido-${mio.id}">${icono('cuotas')}<span><b>Tu pedido: ${esc(mio.titulo)}</b><small>Mirá en qué está</small></span>${icono('sigue')}</a>` : ''}${utiles(H)}<h2 class="tit">Cómo es</h2><ol class="orden"><li><b>Elegís el auto</b> en cualquier agencia de la ciudad.</li><li><b>Mandás el pedido</b> desde acá, con el monto y las cuotas que querés.</li><li><b>La Mutual lo evalúa.</b> Si hace falta, podés sumar codeudores.</li><li><b>Se firma y retirás el auto.</b> El auto queda en garantía hasta que terminás de pagar: eso es la prenda.</li></ol><button class="boton linea" data-a="financiables">Ver los autos que se financian</button></div>`; });
ruta('simular', 'autos', () => { if (apagada()) return cerrado(); const c = cond(), hoy = new Date().getFullYear(); return `${cabeza({ t: 'Simulá tu cuota', tono: 'violeta', volver: ['financiacion', 'Financiación'] })}<div class="ancho angosto"><div class="form"><label class="corre" for="f-precio"><span>Valor del auto</span><b id="o-precio">${pesos(L.precio)}</b><input type="range" id="f-precio" name="precio" data-c="libre" min="5000000" max="60000000" step="500000" value="${L.precio}"></label>${campo('Año del auto', 'anio', { v: L.anio, c: 'libre', ops: Array.from({ length: hoy - c.anio_minimo + 1 }, (_, i) => [hoy - i, hoy - i]) })}</div>${calculadora(null)}</div>`; });

// ── Qué me alcanza ──────────────────────────────────────────────────────────
function losQueAlcanzan() {
  const e = numero(B.entrega) || 0, m = numero(B.mensual) || 0; if (!e && !m) return '<p class="nota">Poné tus números y aparecen los autos.</p>';
  const l = D.vehiculos.map((v) => ({ v, p: alcanza(v, e, m, D.financiacion) })).filter((x) => x.p).sort((a, b) => b.v.precio - a.v.precio), de = new Map(l.map((x) => [x.v.id, x.p]));
  if (l.length) return `<p class="cuenta" role="status">Te ${l.length === 1 ? 'alcanza' : 'alcanzan'} ${plural(l.length, 'auto', 'autos')}</p>${grilla(l.map((x) => x.v), (v) => { const p = de.get(v.id); return `<span class="cuota">${p.contado ? 'De contado' : `${p.n} de ${pesos(p.cuota)}<small>CFT ${porc(p.cft)}</small>`}</span>`; }, true)}<p class="nota">${NOTA}</p>`;
  const c = D.vehiculos.map((v) => ({ v, e: m ? entregaNecesaria(v, m, D.financiacion) : v.precio })).filter((x) => x.e > e).sort((a, b) => a.e - b.e)[0];
  return `<p class="cuenta" role="status">Con eso todavía no llega ninguno.</p>${c ? `<a class="franja lila-c" href="#auto-${c.v.id}">${icono('auto')}<span><b>El más cerca: ${esc(c.v.marca)} ${esc(c.v.modelo)}</b><small>${m ? 'Con esa cuota te' : 'Te'} faltarían ${pesos(c.e - e)} de entrega</small></span>${icono('sigue')}</a>` : ''}<a class="mas" href="#usado">¿Tenés un usado? Pedí cuánto te dan ${icono('sigue')}</a>`;
}
ruta('alcanza', 'autos', () => `${cabeza({ t: '¿Qué auto me alcanza?', tono: 'menta', volver: ['autos', 'Autos'] })}<div class="ancho"><div class="form dos-pc">${campo('Tengo para entregar', 'entrega', { v: B.entrega, plata: 1, c: 'bolsillo', ph: '12.000.000', ayuda: 'Efectivo más lo que te den por tu usado' })}${campo('Puedo pagar por mes, hasta', 'mensual', { v: B.mensual, plata: 1, c: 'bolsillo', ph: '700.000' })}</div>
  ${plegable('¿Cuánto me conviene pagar por mes?', `${campo('Entra en tu casa por mes', 'ingreso', { plata: 1, c: 'ingreso', ph: '2.500.000', ayuda: 'No se guarda ni se manda a nadie' })}<p id="sano" aria-live="polite"></p>`, { ic: 'calcula' })}<div id="llega">${losQueAlcanzan()}</div></div>`);
cambios.bolsillo = (e) => { B[e.name] = e.value; $('#llega').innerHTML = losQueAlcanzan(); };
cambios.ingreso = (e) => { const n = numero(e.value), t = Math.round(n * 0.3 / 1000) * 1000; $('#sano').innerHTML = n ? `Una regla conocida es no pasar del 30 %: <b>${pesos(t)}</b> por mes. Es una guía, no una condición de la Mutual. <button class="mas" data-a="usar-sano" data-v="${t}">Usar ese número</button>` : ''; };
acciones['usar-sano'] = (b, { v }) => { B.mensual = num(v); $('#f-mensual').value = B.mensual; $('#llega').innerHTML = losQueAlcanzan(); };

// ── Pedir el crédito, en tres pasos ─────────────────────────────────────────
const W = { vid: '', paso: 1, d: {} };
const DOCS_EJ = [['dni', 'DNI', 'Tuyo y del cónyuge, si corresponde'], ['ingresos', 'Comprobante de ingresos', 'Recibos de sueldo, constancia de monotributo o haber jubilatorio'], ['servicio', 'Un servicio a tu nombre', 'Para acreditar el domicilio'], ['codeudor', 'Lo mismo del codeudor', 'Solo si sumás uno']];
/** Los papeles: los que la Mutual cargó en su panel (Condiciones) o, si no cargó ninguno, la lista de ejemplo. */
const deLaMutual = () => Array.isArray(cond().requisitos) && cond().requisitos.length > 0;
const docs = () => (deLaMutual() ? cond().requisitos.map((t, i) => [`m${i}`, t, '']) : DOCS_EJ);
/** Los que se financian: primero los guardados; escribiendo se achica la lista. */
function aptosHtml(q) { const p = plano(q).trim(), l = D.vehiculos.filter((v) => financia(v, D.financiacion) && plano(`${v.marca} ${v.modelo} ${v.anio}`).includes(p)).sort((a, b) => E.favs.includes(b.id) - E.favs.includes(a.id)), t = p ? l : l.slice(0, 8); return (t.map((v) => `<li><a href="#credito-${v.id}"><span class="mini">${foto(v)}</span><span><b>${esc(v.marca)} ${esc(v.modelo)}</b><small>${uso(v)} · ${precioDe(v)}</small></span>${icono('entra')}</a></li>`).join('') || '<li><p class="nota">Ninguno con ese nombre se financia.</p></li>') + (t.length < l.length ? `<li><p class="nota">Hay ${l.length - t.length} más: escribí cuál buscás.</p></li>` : ''); }
cambios['credito-q'] = (e) => { $('#cr-l').innerHTML = aptosHtml(e.value); };
ruta('credito', 'autos', (id) => {
  if (apagada()) return cerrado();
  if (!id) return `${cabeza({ t: 'Pedí el crédito', p: '¿Para qué auto? Escribí la marca o el modelo.', tono: 'pino', volver: ['financiacion', 'Financiación'] })}<div class="ancho busca"><input type="search" id="cr-q" data-c="credito-q" placeholder="Hilux, Cronos…" aria-label="Buscar el auto" autocomplete="off"><ul class="filas" id="cr-l">${aptosHtml('')}</ul></div>`;
  const v = auto(id), f = v && financia(v, D.financiacion); if (!f) return falta();
  if (W.vid !== id) Object.assign(W, { vid: id, paso: 1 });
  const barra = `<ol class="avance">${['El monto', 'Tus datos', 'Los papeles'].map((t, i) => `<li${i < W.paso ? ' class="ya"' : ''}>${t}</li>`).join('')}</ol>`, d = W.d;
  const pasos = {
    1: () => `${calculadora(v, false)}<button class="boton" data-a="credito-sigue">Seguir</button>`,
    2: () => `<form class="form" data-f="credito-datos">${misDatos()}${opciones('¿Sos asociado de la Mutual?', 'socio', ['Sí', 'No, me quiero asociar'], d.socio || 'Sí')}${opciones('¿Cómo trabajás?', 'trabajo', ['Relación de dependencia', 'Monotributo o autónomo', 'Jubilado o pensionado', 'Otro'], d.trabajo || 'Relación de dependencia')}${campo('¿Cuánto ganás por mes, más o menos?', 'ingreso', { plata: 1, v: d.ingreso || '', ph: 'Opcional', ayuda: 'Solo lo ve la Mutual. La ayuda a decidir más rápido.' })}${opciones('¿Sumás un codeudor?', 'codeudor', ['No', 'Sí', 'Si hace falta'], d.codeudor || 'Si hace falta')}<button class="boton">Seguir</button><button type="button" class="enlace" data-a="credito-vuelve">Volver al monto</button></form>`,
    3: () => { const c = cuotaDe(S.monto, S.n, f.tasa, D.financiacion); return `<p>Tildá lo que ya tenés a mano. Lo llevás cuando te llamen; <b>acá no se sube ningún documento</b>.</p>${tildes('doc', docs())}<p class="nota">${deLaMutual() ? 'Es la lista que pide la Mutual.' : 'Lista de ejemplo: la definitiva la da la Mutual.'}</p><dl class="resumen"><div><dt>Auto</dt><dd>${esc(v.marca)} ${esc(v.modelo)} ${v.anio}</dd></div><div><dt>Te prestan</dt><dd>${pesos(S.monto)}</dd></div><div><dt>Cuotas</dt><dd>${S.n} de ${pesos(c.cuota)}</dd></div><div><dt>CFT</dt><dd>${porc(c.cft)}</dd></div></dl><button class="boton" data-a="credito-manda">Mandar a la Mutual</button><button class="enlace" data-a="credito-vuelve">Volver a tus datos</button><p class="nota">${NOTA}</p>`; },
  };
  return `${cabeza({ t: 'Pedí el crédito', p: `${esc(nombreDe(v))} ${v.anio}, ${precioDe(v)}`, tono: 'pino', volver: [`auto-${id}`, 'Volver al auto'] })}<div class="ancho angosto apila">${barra}${pasos[W.paso]()}</div>`;
});
const irPaso = (n) => { W.paso = n; nav.repintar(); scrollTo(0, 0); };
acciones['credito-sigue'] = () => irPaso(2); acciones['credito-vuelve'] = () => irPaso(W.paso - 1);
formularios['credito-datos'] = (d) => { if (!tomarDatos(d)) return; W.d = d; irPaso(3); };
acciones['credito-manda'] = () => { const v = auto(W.vid), c = cuotaDe(S.monto, S.n, financia(v, D.financiacion).tasa, D.financiacion), listos = docs().filter(([k]) => E.marcas[`doc-${k}`]).map((x) => x[1]).join(', '), ingreso = numero(W.d.ingreso) || 0; W.paso = 1; const p = crearPedido({ tipo: 'credito', para: ['mutual'], titulo: `${v.marca} ${v.modelo} ${v.anio}`, vid: v.id, cred: { monto: S.monto, cuotas: S.n, cuota: c.cuota, cft: c.cft, socio: W.d.socio, trabajo: W.d.trabajo, codeudor: W.d.codeudor, ingreso }, datos: [['Pide', pesos(S.monto)], ['Cuotas', `${S.n} de ${pesos(c.cuota)}`], ['CFT', porc(c.cft)], ['Asociado', W.d.socio], ['Trabajo', W.d.trabajo], ['Codeudor', W.d.codeudor], ['Ingreso', ingreso ? pesos(ingreso) : ''], ['Tiene a mano', listos]] }); W.vid = ''; enviado(p, 'La Mutual ya tiene tu pedido'); };
