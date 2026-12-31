// El panel de la Mutual en POTE: la bandeja de solicitudes de crédito (de compradores y de agencias), el estado
// de cada una y las condiciones que la Mutual edita. También la pantalla de la agencia para pedir un crédito
// por un cliente. Las solicitudes todavía son de prueba y quedan en este teléfono, como el resto de los pedidos.
import { $, ruta, acciones, formularios, cambios, nav, avisar, cabeza, campo, opciones, vacio, av, redondo, foto, hace, esc, num, pesos, numero, icono, E, D, guardar, auto, negocio } from './base.js';
import { pedido, visto, escribir, crearPedido, ahora } from './datos.js';
import { financia, cuotaDe } from './financiacion.js';
import { montoMaximo, tasaPara } from './credito.js';
import { mensajes } from './pedidos.js';
import { porc, decimal, RUBROS } from './util.js';

const yo = () => E.sombrero, soyMutual = () => yo() === 'mutual';
const cond = () => D.financiacion.condiciones;
const anioHoy = () => new Date().getFullYear();

// ── Los estados, con las palabras de la Mutual ──────────────────────────────
// El comprador sigue viendo los suyos (Enviado, En evaluación, Aprobado, Auto entregado); acá se nombran así.
export const ESTADOS = {
  nueva: { n: 'Nueva', tono: 'violeta', i: 'bandeja', p: 'Todavía nadie la miró' },
  analisis: { n: 'En análisis', tono: 'lila', i: 'lupa', p: 'Se está revisando' },
  aprobada: { n: 'Aprobada', tono: 'menta', i: 'si', p: 'Falta firmar y pagarle a la agencia' },
  liquidada: { n: 'Liquidada', tono: 'pino', i: 'plata', p: 'La agencia ya cobró' },
  rechazada: { n: 'Rechazada', tono: 'coral', i: 'no', p: 'No se aprobó' },
  cancelada: { n: 'Cancelada', tono: 'noche', i: 'cerrar', p: 'La canceló quien la pidió' },
};
export const estadoM = (p) => (p.cancelado ? (p.rechazo || /^No aprobado/.test(p.motivo || '') ? 'rechazada' : 'cancelada') : ['nueva', 'analisis', 'aprobada', 'liquidada'][p.paso] || 'nueva');
const pildora = (k) => `<i class="pild ${ESTADOS[k].tono}">${ESTADOS[k].n}</i>`;
const creditos = () => E.pedidos.filter((p) => p.tipo === 'credito' && p.para.includes('mutual'));
const origenDe = (p) => (p.origen ? negocio(p.origen) : null);

/** Los números de la solicitud. Las viejas (antes de este panel) los tienen escritos en `datos`. */
export function numeros(p) {
  if (p.cred) return p.cred;
  const d = Object.fromEntries(p.datos), n = String(d.Cuotas || '').match(/^\d+/);
  return { monto: numero(d.Pide) || 0, cuotas: n ? +n[0] : 0, socio: d.Asociado, trabajo: d.Trabajo, codeudor: d.Codeudor, ingreso: numero(d.Ingreso) || 0 };
}

/** La cuenta con las condiciones de hoy (si la Mutual cambió la tasa, se ve acá). */
function cuentaHoy(p) {
  const c = numeros(p), v = p.vid && auto(p.vid), tasa = tasaPara(v?.anio || anioHoy(), cond(), anioHoy());
  if (!(c.monto > 0) || !(c.cuotas > 0)) return null;
  return { ...cuotaDe(c.monto, c.cuotas, tasa, D.financiacion), tasa };
}

/** La revisión automática: qué cumple y qué no, contra las condiciones de la Mutual. */
export function revisar(p) {
  const a = cond(), c = numeros(p), v = p.vid && auto(p.vid), cu = cuentaHoy(p), l = [];
  const pon = (ok, t, aviso) => l.push({ ok, t: ok ? t : aviso || t });
  if (v) {
    pon(v.anio >= (Number(a.anio_minimo) || 0), `El auto es ${v.anio}: entra`, `El auto es ${v.anio} y se financian desde ${a.anio_minimo}`);
    pon((a.rubros || []).includes(v.rubro), `${RUBROS[v.rubro] || 'El tipo de vehículo'}: se financia`, `${RUBROS[v.rubro] || 'Ese tipo de vehículo'} no está entre los que se financian`);
    if (v.precio) { const max = montoMaximo(v.precio, a); pon(c.monto <= max, `Pide el ${porc(c.monto / v.precio * 100)} del valor (tope ${porc(a.pct_financiable)})`, `Pide ${pesos(c.monto)} y el tope para este auto es ${pesos(max)}`); }
  } else l.push({ ok: null, t: 'No se sabe qué auto es: hay que preguntarlo' });
  if (Number(a.monto_maximo) > 0) pon(c.monto <= a.monto_maximo, 'El monto está dentro del máximo', `Supera el máximo de ${pesos(a.monto_maximo)}`);
  if (Number(a.monto_minimo) > 0) pon(c.monto >= a.monto_minimo, 'El monto llega al mínimo', `No llega al mínimo de ${pesos(a.monto_minimo)}`);
  pon((a.plazos || []).includes(c.cuotas), `${c.cuotas} cuotas: es un plazo que se ofrece`, `${c.cuotas} cuotas no es un plazo que se ofrezca hoy`);
  if (c.ingreso > 0 && cu) { const r = cu.cuota / c.ingreso * 100, tope = Number(a.relacion_max) || 0; if (tope) pon(r <= tope, `La cuota es el ${porc(r)} del ingreso (tope ${porc(tope)})`, `La cuota es el ${porc(r)} del ingreso y el tope es ${porc(tope)}`); }
  else l.push({ ok: null, t: 'No dijo cuánto gana: pedirle el comprobante de ingresos' });
  if (c.socio) pon(c.socio === 'Sí', 'Es asociado', 'Todavía no es asociado: se tiene que asociar');
  return l;
}
const fuera = (p) => revisar(p).some((x) => x.ok === false);

// ── Datos de ejemplo para que la bandeja no arranque vacía ──────────────────
// Personas inventadas ("Ejemplo"), autos de los que ya están publicados. Se agregan una vez por teléfono.
function sembrar() {
  if (E.mutualEj || !D.financiacion) return;
  const l = D.vehiculos.filter((v) => financia(v, D.financiacion)).slice(0, 7), h = (x) => new Date(Date.now() - x * 3600e3).toISOString();
  const gente = [
    ['Laura Ejemplo', 'nueva', 3, true, 'Relación de dependencia', 3.6, 'Sí'],
    ['Martín Ejemplo', 'nueva', 20, false, 'Monotributo o autónomo', 0, 'No, me quiero asociar'],
    ['Graciela Ejemplo', 'analisis', 30, true, 'Jubilado o pensionado', 2.6, 'Sí'],
    ['Federico Ejemplo', 'analisis', 52, false, 'Relación de dependencia', 4.2, 'Sí'],
    ['Romina Ejemplo', 'aprobada', 75, true, 'Relación de dependencia', 3.4, 'Sí'],
    ['Esteban Ejemplo', 'liquidada', 190, true, 'Monotributo o autónomo', 3.9, 'Sí'],
    ['Daniela Ejemplo', 'rechazada', 120, false, 'Otro', 1.3, 'Sí'],
  ];
  gente.slice(0, Math.max(l.length, 3)).forEach(([nombre, est, horas, deAgencia, trabajo, veces, socio], i) => {
    const v = l[i], f = v && financia(v, D.financiacion), plazos = f?.plazos || cond().plazos, n = plazos[Math.min(i % plazos.length, plazos.length - 1)];
    const monto = f ? Math.max(f.minimo, Math.round(f.maximo * (0.7 + (i % 3) * 0.1) / f.paso) * f.paso) : 6000000 + i * 500000;
    const cu = cuotaDe(monto, n, f?.tasa ?? tasaPara(anioHoy(), cond(), anioHoy()), D.financiacion);
    const ingreso = cu && veces ? Math.round(cu.cuota * veces / 10000) * 10000 : 0, paso = { nueva: 0, analisis: 1, aprobada: 2, liquidada: 3, rechazada: 1 }[est];
    const p = { id: `mej${i}`, tipo: 'credito', para: ['mutual'], elegido: 'mutual', titulo: v ? `${v.marca} ${v.modelo} ${v.anio}` : 'Auto a confirmar', vid: v?.id, paso, t: h(horas), hilo: [], sinVer: est === 'nueva' ? ['mutual'] : [], cliente: { nombre, whatsapp: '' }, mio: false, prueba: true,
      origen: deAgencia && v ? v.agencia : undefined, cred: { monto, cuotas: n, cuota: cu?.cuota, cft: cu?.cft, trabajo, ingreso, socio, codeudor: i % 2 ? 'Si hace falta' : 'No' }, docsOk: paso >= 2 ? [...requisitos()] : paso === 1 ? requisitos().slice(0, 2) : [],
      datos: [['Pide', pesos(monto)], ['Cuotas', `${n} de ${pesos(cu?.cuota)}`], ['Trabajo', trabajo], ['Asociado', socio]] };
    if (paso >= 1) p.hilo.push({ de: 'mutual', t: h(horas - 1), texto: 'Recibimos tu pedido y lo estamos evaluando. Te avisamos por acá.' });
    if (est === 'aprobada' || est === 'liquidada') p.hilo.push({ de: 'mutual', t: h(horas - 6), texto: 'Tu crédito está aprobado. Coordinamos la firma cuando puedas.' });
    if (est === 'liquidada') p.liquidado = { t: h(horas - 40), monto };
    if (est === 'rechazada') { p.cancelado = true; p.motivo = 'No aprobado'; p.rechazo = 'La cuota supera lo que se puede pagar con sus ingresos'; }
    E.pedidos.push(p);
  });
  E.mutualEj = 1; guardar();
}

// ── Requisitos: la lista que pide la Mutual (la edita en Condiciones) ───────
export const REQUISITOS_BASE = ['DNI del titular (y del cónyuge, si corresponde)', 'Comprobante de ingresos (recibos, monotributo o haber jubilatorio)', 'Un servicio a su nombre, para el domicilio', 'Lo mismo del codeudor, si suma uno'];
export const requisitos = () => (Array.isArray(cond()?.requisitos) && cond().requisitos.length ? cond().requisitos : REQUISITOS_BASE);

// ── La bandeja ──────────────────────────────────────────────────────────────
const FILTROS = [['pend', 'Para hacer', ['nueva', 'analisis']], ['aprobada', 'Aprobadas', ['aprobada']], ['liquidada', 'Liquidadas', ['liquidada']], ['cerradas', 'Rechazadas', ['rechazada', 'cancelada']], ['todas', 'Todas', Object.keys(ESTADOS)]];
let filtro = 'pend', deDonde = 'todas';
const enMes = (t) => { const d = new Date(t), h = new Date(); return d.getMonth() === h.getMonth() && d.getFullYear() === h.getFullYear(); };

function tarjeta(p, quien = 'mutual') {
  const c = numeros(p), o = origenDe(p), k = estadoM(p), avi = o ? av(o) : redondo('personas', 'lila');
  return `<li><a href="#solicitud-${p.id}" class="sol">${avi}<span><b>${esc(p.cliente.nombre || 'Sin nombre')}</b><small>${esc(p.titulo)}</small><small>${c.monto ? `Pide ${pesos(c.monto)} en ${c.cuotas} cuotas` : 'Monto a definir'} · ${o ? `por ${esc(o.nombre)}` : 'directa'} · ${hace(p.t)}</small></span><span class="der">${pildora(k)}${p.sinVer.includes(quien) ? '<i class="nuevo">Nuevo</i>' : ''}${quien === 'mutual' && ['nueva', 'analisis'].includes(k) && fuera(p) ? `<i class="alerta" title="Algo no cumple las condiciones">${icono('alto')}<span class="oculto">Algo no cumple las condiciones</span></i>` : ''}</span></a></li>`;
}

function bandeja() {
  sembrar();
  const todas = creditos(), cuenta = (ks) => todas.filter((p) => ks.includes(estadoM(p))).length, [, , ks] = FILTROS.find((f) => f[0] === filtro);
  const l = todas.filter((p) => ks.includes(estadoM(p)) && (deDonde === 'todas' || (deDonde === 'agencias' ? p.origen : !p.origen))).sort((a, b) => (b.sinVer.includes('mutual') - a.sinVer.includes('mutual')) || b.t.localeCompare(a.t));
  const aprobMes = todas.filter((p) => ['aprobada', 'liquidada'].includes(estadoM(p)) && enMes(p.t)).reduce((s, p) => s + (numeros(p).monto || 0), 0);
  const liqMes = todas.filter((p) => estadoM(p) === 'liquidada' && p.liquidado && enMes(p.liquidado.t)).reduce((s, p) => s + (p.liquidado.monto || 0), 0);
  return `<dl class="kpis"><div><dd>${cuenta(['nueva'])}</dd><dt>nuevas</dt></div><div><dd>${cuenta(['analisis'])}</dd><dt>en análisis</dt></div><div><dd class="chico">${pesos(aprobMes)}</dd><dt>aprobado este mes</dt></div><div><dd class="chico">${pesos(liqMes)}</dd><dt>liquidado este mes</dt></div></dl>
    ${D.financiacion.habilitada ? '' : `<a class="franja lila-c" href="#panel-condiciones">${icono('alto')}<span><b>No están tomando pedidos</b><small>La gente no puede pedir créditos. Se cambia en Condiciones.</small></span>${icono('sigue')}</a>`}
    <div class="tipos" role="group" aria-label="Qué solicitudes ver">${FILTROS.map(([k, t, e]) => `<button data-a="mut-filtro" data-v="${k}" aria-pressed="${filtro === k}">${t} <b>${cuenta(e)}</b></button>`).join('')}</div>
    <div class="tipos de-donde" role="group" aria-label="De dónde vienen">${[['todas', 'De todos lados'], ['agencias', 'Las mandó una agencia'], ['directas', 'Las pidió el comprador']].map(([k, t]) => `<button data-a="mut-origen" data-v="${k}" aria-pressed="${deDonde === k}">${t}</button>`).join('')}</div>
    ${l.length ? `<ul class="filas sols">${l.map((p) => tarjeta(p)).join('')}</ul>` : vacio(filtro === 'pend' ? 'No hay solicitudes esperando. Cuando alguien pida un crédito, aparece acá.' : 'No hay solicitudes en esta lista.')}
    <p class="nota">${icono('alto')} quiere decir que algo de la solicitud no cumple las condiciones de hoy. Las personas con apellido «Ejemplo» son inventadas.</p>`;
}
acciones['mut-filtro'] = (b, { v }) => { filtro = v; nav.repintar(); };
acciones['mut-origen'] = (b, { v }) => { deDonde = v; nav.repintar(); };

// ── Una solicitud ───────────────────────────────────────────────────────────
const MOTIVOS = ['La cuota supera lo que se puede pagar con sus ingresos', 'Falta documentación', 'El auto no entra en las condiciones', 'Antecedentes que no permiten aprobarlo', 'Otro'];
const FRASES = ['Recibimos tu pedido, lo estamos evaluando.', 'Nos falta tu último recibo de sueldo.', 'Necesitamos que sumes un codeudor.', '¿Podés pasar por la Mutual con el DNI?'];

ruta('solicitud', '', (id) => {
  const p = pedido(id);
  if (!p || p.tipo !== 'credito') return `<div class="ancho">${vacio('Esa solicitud no está.', 'panel', 'Ir al panel')}</div>`;
  const mutual = soyMutual(), agencia = p.origen && yo() === p.origen;
  if (!mutual && !agencia) return `<div class="ancho">${vacio('Esta solicitud no es para vos.', 'panel', 'Ir al panel')}</div>`;
  visto(p, mutual ? 'mutual' : p.origen);
  const c = numeros(p), v = p.vid && auto(p.vid), o = origenDe(p), k = estadoM(p), E0 = ESTADOS[k], cu = cuentaHoy(p), rev = revisar(p), abierta = ['nueva', 'analisis', 'aprobada'].includes(k), reqs = requisitos(), ok = p.docsOk || [];
  const linea = ['nueva', 'analisis', 'aprobada', 'liquidada'], i = linea.indexOf(k);
  return `${cabeza({ t: p.cliente.nombre || 'Solicitud de crédito', p: `${esc(p.titulo)} · ${o ? `La mandó ${esc(o.nombre)}` : 'La pidió el comprador desde POTE'} · ${hace(p.t)}`, tono: 'menta', volver: ['panel', mutual ? 'Solicitudes' : 'Volver'] })}
  <div class="ancho angosto apila">
    <div class="estado-g ${E0.tono}">${icono(E0.i)}<span><b>${E0.n}</b><small>${k === 'rechazada' && p.rechazo && mutual ? esc(p.rechazo) : E0.p}</small></span></div>
    ${i >= 0 ? `<ol class="avance">${linea.map((x, j) => `<li${j <= i ? ' class="ya"' : ''}${j === i ? ' aria-current="step"' : ''}>${ESTADOS[x].n}</li>`).join('')}</ol>` : ''}
    ${mutual && abierta ? botones(p, k) : ''}
    ${v ? `<a class="franja violeta-c" href="#auto-${v.id}"><span class="mini">${foto(v)}</span><span><b>${esc(v.marca)} ${esc(v.modelo)} ${v.anio}</b><small>${v.precio ? pesos(v.precio) : 'Sin precio'}${negocio(v.agencia) ? ` · ${esc(negocio(v.agencia).nombre)}` : ''}</small></span>${icono('sigue')}</a>` : ''}
    <section><h2>Lo que pide</h2><dl class="resumen">
      <div><dt>Monto</dt><dd>${c.monto ? pesos(c.monto) : 'A definir'}</dd></div>
      <div><dt>Cuotas</dt><dd>${c.cuotas || '-'}${cu ? ` de ${pesos(cu.cuota)}` : ''}</dd></div>
      ${cu ? `<div><dt>Total a devolver</dt><dd>${pesos(cu.total)}</dd></div><div><dt>Tasa mensual · CFT</dt><dd>${porc(cu.tasa)} · ${porc(cu.cft)}</dd></div>` : ''}
      ${c.trabajo ? `<div><dt>Trabajo</dt><dd>${esc(c.trabajo)}</dd></div>` : ''}${c.ingreso ? `<div><dt>Ingreso que declaró</dt><dd>${pesos(c.ingreso)} por mes</dd></div>` : ''}
      ${c.socio ? `<div><dt>Asociado</dt><dd>${esc(c.socio)}</dd></div>` : ''}${c.codeudor ? `<div><dt>Codeudor</dt><dd>${esc(c.codeudor)}</dd></div>` : ''}
      ${p.cliente.whatsapp ? `<div><dt>WhatsApp</dt><dd>${esc(p.cliente.whatsapp)}</dd></div>` : ''}
      ${p.liquidado ? `<div><dt>Liquidada</dt><dd>${pesos(p.liquidado.monto)} el ${new Date(p.liquidado.t).toLocaleDateString('es-AR')}</dd></div>` : ''}
    </dl>${cu && c.cuota && Math.abs(cu.cuota - c.cuota) > 1 ? `<p class="nota">Cuando la pidió, la cuota era de ${pesos(c.cuota)}. Cambiaron las condiciones; arriba está la de hoy.</p>` : ''}</section>
    ${mutual ? `<section><h2>Revisión rápida</h2><ul class="revisa">${rev.map((x) => `<li class="${x.ok === true ? 'bien' : x.ok === false ? 'mal' : 'falta'}">${icono(x.ok === true ? 'si' : x.ok === false ? 'no' : 'pregunta')}<span>${x.t}</span></li>`).join('')}</ul><p class="nota">Se calcula solo con las condiciones de hoy. Decide la Mutual.</p></section>
    <section><h2>Papeles</h2><p class="nota">Tildá lo que ya entregó. Por ahora no se suben documentos a POTE.</p><ul class="tildes">${reqs.map((t, j) => `<li><label><input type="checkbox" data-c="mut-doc" data-id="${p.id}" id="d-${p.id}-${j}" value="${esc(t)}"${ok.includes(t) ? ' checked' : ''}${abierta ? '' : ' disabled'}><span><b>${esc(t)}</b></span></label></li>`).join('')}</ul><p class="nota" id="docs-n">${ok.filter((t) => reqs.includes(t)).length} de ${reqs.length} entregados</p></section>
    <section><h2>Notas de la Mutual</h2><p class="nota">Solo las ve la Mutual.</p>${(p.notas || []).length ? `<ul class="notas">${p.notas.map((n) => `<li><p>${esc(n.texto)}</p><time>${hace(n.t)}</time></li>`).join('')}</ul>` : ''}<form class="escribe" data-f="mut-nota" data-id="${p.id}"><input name="texto" id="f-nota" placeholder="Anotá algo para el equipo" aria-label="Nota" required maxlength="300" autocomplete="off"><button aria-label="Guardar nota">${icono('mas')}</button></form></section>` : `<section><h2>Papeles que pide la Mutual</h2><ul class="lista-p">${reqs.map((t) => `<li>${ok.includes(t) ? icono('si') : icono('reloj')}<span>${esc(t)}${ok.includes(t) ? ' · entregado' : ''}</span></li>`).join('')}</ul></section>`}
    <section><h2>Conversación${o ? ` con ${mutual ? esc(o.nombre) : 'la Mutual'}` : ' con el comprador'}</h2><div class="chat">${mensajes(p, mutual ? 'mutual' : p.origen) || '<p class="nota">Todavía no hay mensajes.</p>'}</div>
      ${abierta ? `<form class="form responde" data-f="mut-escribir" data-id="${p.id}">${mutual ? `<div class="tipos envuelve">${FRASES.map((t) => `<button type="button" data-a="frase" data-v="${t}">${t}</button>`).join('')}</div>` : ''}${campo('Mensaje', 'texto', { largo: 2 })}<button class="boton">${icono('manda')} Enviar</button></form>` : ''}</section>
  </div>`;
});

function botones(p, k) {
  if (k === 'nueva') return `<div class="acc"><button class="boton" data-a="mut-paso" data-id="${p.id}" data-v="analisis">${icono('lupa')} Empezar el análisis</button><p class="nota">Le avisamos ${p.origen ? 'a la agencia' : 'al comprador'} que la estás mirando.</p></div>`;
  if (k === 'analisis') return `<div class="acc dos-b"><button class="boton" data-a="mut-paso" data-id="${p.id}" data-v="aprobada">${icono('si')} Aprobar</button><button class="boton linea" data-a="mut-rechazo" data-id="${p.id}">${icono('no')} No aprobar</button></div><form class="form rechazo" data-f="mut-rechazar" data-id="${p.id}" hidden>${campo('¿Por qué? (solo lo ve la Mutual)', 'motivo', { ops: MOTIVOS })}<button class="boton oscuro">Confirmar que no se aprueba</button><p class="nota">Al cliente le decimos, con amabilidad, que esta vez no se pudo y que puede escribir para ver otra opción.</p></form>`;
  if (k === 'aprobada') return `<div class="acc"><form class="form liquida" data-f="mut-liquidar" data-id="${p.id}">${campo('Monto que se le paga a la agencia', 'monto', { plata: 1, v: num(numeros(p).monto || 0), req: 1 })}<button class="boton">${icono('plata')} Marcar como liquidada</button><p class="nota">Hacelo cuando ya esté firmado y la agencia haya cobrado. Prueba: no mueve plata.</p></form></div>`;
  return '';
}
const MENSAJE = { analisis: 'Recibimos tu pedido y lo estamos evaluando. Te avisamos por acá.', aprobada: 'Tu crédito está aprobado. Coordinamos la firma cuando puedas.' };
acciones['mut-paso'] = (b, { id, v }) => { const p = pedido(id); if (!soyMutual() || !p) return; p.paso = { analisis: 1, aprobada: 2 }[v]; p.elegido = 'mutual'; escribir(p, 'mutual', MENSAJE[v]); if (p.origen) p.sinVer = [...new Set([...p.sinVer, p.origen])]; guardar(); nav.fluir(); avisar(v === 'aprobada' ? 'Aprobada. Ya lo ve quien la pidió' : 'Pasó a «En análisis»'); };
acciones['mut-rechazo'] = () => { const f = $('form.rechazo'); f.hidden = !f.hidden; if (!f.hidden) f.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
formularios['mut-rechazar'] = (d, f) => { const p = pedido(f.dataset.id); if (!soyMutual() || !p) return; p.cancelado = true; p.motivo = 'No aprobado'; p.rechazo = d.motivo; escribir(p, 'mutual', 'Esta vez no pudimos aprobarlo. Escribinos y vemos juntos otra opción.'); if (p.origen) p.sinVer = [...new Set([...p.sinVer, p.origen])]; guardar(); nav.fluir(); avisar('Quedó como no aprobada'); };
formularios['mut-liquidar'] = (d, f) => { const p = pedido(f.dataset.id), m = numero(d.monto); if (!soyMutual() || !p) return; if (!(m > 0)) return avisar('Poné el monto que se le paga a la agencia', true); p.paso = 3; p.liquidado = { t: ahora(), monto: m }; escribir(p, 'mutual', 'Listo, ya está todo pagado. ¡Que disfrutes el auto!'); if (p.origen) p.sinVer = [...new Set([...p.sinVer, p.origen])]; guardar(); nav.fluir(); avisar('Liquidada'); };
formularios['mut-nota'] = (d, f) => { const p = pedido(f.dataset.id); if (!soyMutual() || !p || !d.texto.trim()) return; (p.notas ||= []).unshift({ t: ahora(), texto: d.texto.trim() }); guardar(); nav.repintar(); };
formularios['mut-escribir'] = (d, f) => { const p = pedido(f.dataset.id), de = soyMutual() ? 'mutual' : p.origen; if (!d.texto.trim()) return avisar('Escribí algo', true); escribir(p, de, d.texto.trim()); if (de === 'mutual' && p.origen) p.sinVer = [...new Set([...p.sinVer, p.origen])]; if (de !== 'mutual') p.sinVer = [...new Set([...p.sinVer, 'mutual'])]; guardar(); nav.fluir(); avisar('Enviado'); };
cambios['mut-doc'] = (e) => { const p = pedido(e.dataset.id); if (!soyMutual() || !p) return; const s = new Set(p.docsOk || []); if (e.checked) s.add(e.value); else s.delete(e.value); p.docsOk = [...s]; guardar(); const r = requisitos(); $('#docs-n').textContent = `${p.docsOk.filter((t) => r.includes(t)).length} de ${r.length} entregados`; };

// ── Condiciones: todo lo que la Mutual puede cambiar, en un solo lugar ──────
const PLAZOS = [6, 12, 18, 24, 30, 36, 48, 60];
const G = [['sellado', 'Sellado', '%'], ['arancel', 'Arancel del Registro', '%'], ['arancelMin', 'Arancel mínimo', '$'], ['contratos', 'Contratos y formularios', '$'], ['seguro', 'Seguro de vida, por mes', '%'], ['administrativos', 'Gastos administrativos, por cuota', '$'], ['cuotaSocial', 'Cuota social, por cuota', '$'], ['igr', 'IGR sobre los intereses', '%']];
const dec = (x) => (x == null ? '' : String(x).replace('.', ','));
function condiciones() {
  const c = cond(), g = c.gastos || {}, t = [...(c.tasas || [])].sort((a, b) => b.desde - a.desde), anios = Array.from({ length: 20 }, (_, i) => anioHoy() - i);
  return `<form class="form condi" data-f="cond-mutual">
    <p class="nota">Lo que guardes se usa al instante en todas las cuotas de POTE: en la ficha de cada auto, en el simulador y en las solicitudes. En esta prueba queda en este teléfono.</p>
    <label class="uno grande"><input type="checkbox" name="activa" id="f-activa"${D.financiacion.habilitada ? ' checked' : ''}><span><b>Estamos tomando pedidos</b><small>Si lo apagás, la gente ve las cuotas pero no puede pedir el crédito.</small></span></label>
    <fieldset class="grupo"><legend>1. Cuánto se presta</legend><div class="dos-c">
      ${campo('Hasta qué parte del valor (%)', 'pct', { v: c.pct_financiable, num: 1, tope: 3, req: 1, c: 'cond-ej' })}
      ${campo('Autos desde el año', 'anio', { v: c.anio_minimo, ops: anios, c: 'cond-ej' })}
      ${campo('Monto mínimo', 'monto_minimo', { v: c.monto_minimo ? num(c.monto_minimo) : '', plata: 1, ph: 'Sin mínimo', c: 'cond-ej' })}
      ${campo('Monto máximo', 'monto_maximo', { v: c.monto_maximo ? num(c.monto_maximo) : '', plata: 1, ph: 'Sin máximo', c: 'cond-ej' })}
    </div>${campo('El máximo se redondea para abajo de a', 'redondeo', { v: c.redondeo || 50000, ops: [[1000, '$ 1.000'], [10000, '$ 10.000'], [50000, '$ 50.000'], [100000, '$ 100.000']], c: 'cond-ej' })}
    ${opciones('Qué vehículos se financian', 'rubros', Object.entries(RUBROS).filter(([k]) => !['moto', 'maquinaria'].includes(k)), c.rubros || [], { varias: 1 })}</fieldset>
    <fieldset class="grupo"><legend>2. Cuotas y tasa</legend>
      ${opciones('Cuotas que se ofrecen', 'plazos', PLAZOS, c.plazos || [], { varias: 1, c: 'cond-ej' })}
      <p class="ayuda-g">Tasa mensual según el año del auto. Dejá vacía una fila para borrarla.</p>
      <div class="tasas">${[...t, { desde: '', tasa: '' }].map((x, i) => `<div>${campo('Autos desde', `td${i}`, { v: x.desde, ops: [['', '-'], ...anios], c: 'cond-ej' })}${campo('Tasa mensual (%)', `tt${i}`, { v: dec(x.tasa), tope: 5, c: 'cond-ej' })}</div>`).join('')}</div>
      ${campo('Tasa para los más viejos (%)', 'tasa_mensual', { v: dec(c.tasa_mensual), tope: 5, req: 1, c: 'cond-ej', ayuda: 'Se usa si el auto no entra en ninguna fila de arriba' })}</fieldset>
    <fieldset class="grupo"><legend>3. Gastos del crédito</legend><div class="dos-c">${G.map(([k, n, u]) => campo(`${n} (${u})`, `g_${k}`, { v: u === '$' ? num(g[k] || 0) : dec(g[k] ?? 0), plata: u === '$' ? 1 : 0, tope: 12, c: 'cond-ej' })).join('')}</div></fieldset>
    <fieldset class="grupo"><legend>4. Requisitos</legend>
      ${campo('La cuota no puede pasar este % del ingreso', 'relacion_max', { v: c.relacion_max ?? '', num: 1, tope: 3, ph: 'Sin tope', ayuda: 'Se usa en la revisión rápida de cada solicitud' })}
      <label class="campo" data-campo="requisitos"><span>Papeles que se piden (uno por renglón)</span><textarea id="f-requisitos" name="requisitos" rows="5" maxlength="900">${esc(requisitos().join('\n'))}</textarea><small>El comprador los ve antes de mandar el pedido, y la Mutual los tilda en cada solicitud.</small></label></fieldset>
    <section class="ejemplo" aria-live="polite"><h2>Así queda un ejemplo</h2><div id="cond-ej">${ejemplo(c)}</div></section>
    <button class="boton">Guardar las condiciones</button><button type="button" class="enlace" data-a="cond-base">Volver a las que vienen de la nube</button>
  </form>`;
}
/** Un auto de ejemplo: $ 20.000.000, del año pasado, el máximo al plazo más largo. */
function ejemplo(c) {
  const fin = { habilitada: true, condiciones: c }, v = { precio: 20000000, anio: anioHoy() - 1, rubro: (c.rubros || [])[0] || 'sedan', estado: 'disponible' }, f = financia(v, fin);
  if (!f) return '<p class="nota">Con estas condiciones, un auto de $ 20.000.000 del año pasado no se financia. Revisá el porcentaje, el año, los montos y las cuotas.</p>';
  const n = Math.max(...f.plazos), cu = cuotaDe(f.maximo, n, f.tasa, fin);
  return `<p>Un auto de <b>${pesos(v.precio)}</b>, ${v.anio}: se prestan hasta <b>${pesos(f.maximo)}</b>.</p><p class="grande">${n} cuotas de ${pesos(cu.cuota)}</p><p class="nota">Tasa ${porc(f.tasa)} mensual · CFT ${porc(cu.cft)} · total ${pesos(cu.total)}</p>`;
}
/** Lee el formulario. Devuelve [condiciones, error]. */
function leer(d) {
  const pct = numero(d.pct), pl = [].concat(d.plazos || []).map(Number).sort((a, b) => a - b), base = cond();
  const tasas = []; for (let i = 0; `td${i}` in d; i++) { const desde = Number(d[`td${i}`]), tasa = decimal(d[`tt${i}`]); if (!d[`td${i}`] && d[`tt${i}`] === '') continue; if (!desde || tasa == null) return [null, 'Cada fila de tasa necesita el año y la tasa (o dejala vacía)']; tasas.push({ desde, tasa }); }
  const tm = decimal(d.tasa_mensual), gastos = { ...(base.gastos || {}) };
  for (const [k, , u] of G) { const x = u === '$' ? numero(d[`g_${k}`]) ?? 0 : decimal(d[`g_${k}`]) ?? 0; if (x < 0 || (u === '%' && x > 50)) return [null, 'Revisá los gastos']; gastos[k] = x; }
  if (!(pct >= 5 && pct <= 100)) return [null, 'El porcentaje va de 5 a 100'];
  if (!pl.length) return [null, 'Dejá al menos un plazo'];
  if (tm == null || tm < 0 || tm >= 50 || tasas.some((t) => t.tasa < 0 || t.tasa >= 50)) return [null, 'Revisá las tasas'];
  const min = numero(d.monto_minimo) || 0, max = numero(d.monto_maximo) || 0;
  if (max && min > max) return [null, 'El mínimo es más alto que el máximo'];
  const rel = numero(d.relacion_max);
  return [{ pct_financiable: pct, anio_minimo: +d.anio, monto_minimo: min, monto_maximo: max, redondeo: +d.redondeo, rubros: d.rubros ? [].concat(d.rubros) : base.rubros, plazos: pl, tasas, tasa_mensual: tm, gastos, relacion_max: rel || null, requisitos: String(d.requisitos || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12) }, null];
}
cambios['cond-ej'] = () => { const f = $('form.condi'); if (!f) return; const d = {}; for (const [k, v] of new FormData(f)) d[k] = k in d ? [].concat(d[k], v) : v; const [c, e] = leer(d); $('#cond-ej').innerHTML = c ? ejemplo({ ...cond(), ...c }) : `<p class="nota">${e}</p>`; };
document.addEventListener('change', (ev) => { if (ev.target.closest?.('form.condi') && !ev.target.dataset.c) cambios['cond-ej'](); });
formularios['cond-mutual'] = (d) => { if (!soyMutual()) return; const [c, e] = leer(d); if (!c) return avisar(e, true); if (!c.rubros.length) return avisar('Elegí al menos un tipo de vehículo', true); E.condiciones = { ...c, apagada: !d.activa }; guardar(); nav.repintar(); avisar('Condiciones guardadas. Ya se usan en toda la app'); };
acciones['cond-base'] = (b) => { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Se pierden los cambios de este teléfono. Tocá otra vez'; return; } E.condiciones = null; guardar(); nav.repintar(); avisar('Volvieron las condiciones de la nube'); };

/** Las pantallas que suma este archivo al panel (las usa trabajo.js). */
export const VISTAS_MUTUAL = {
  solicitudes: () => (soyMutual() ? bandeja() : vacio('Esta parte es para la Mutual.', 'panel', 'Volver')),
  condiciones: () => (soyMutual() ? condiciones() : vacio('Esta parte es para la Mutual.', 'panel', 'Volver')),
  credito: () => (D.todasAgencias.some((a) => a.id === yo()) ? pedirPorCliente() : vacio('Esta parte es para las agencias.', 'panel', 'Volver')),
};
export const nuevasMutual = () => creditos().filter((p) => p.sinVer.includes('mutual') && !p.cancelado).length;

// ── La agencia pide el crédito por su cliente ───────────────────────────────
const misFinanciables = () => D.todos.filter((v) => v.agencia === yo() && financia(v, D.financiacion));
const deMiAgencia = () => creditos().filter((p) => p.origen === yo());
export const novedadesAgencia = (id) => creditos().filter((p) => p.origen === id && p.sinVer.includes(id)).length;
function pedirPorCliente() {
  const l = misFinanciables(), mias = deMiAgencia().sort((a, b) => b.t.localeCompare(a.t)), v = l[0], f = v && financia(v, D.financiacion);
  const form = !D.financiacion.habilitada ? vacio('La Mutual no está tomando pedidos en este momento.') : !l.length ? vacio('Ninguno de tus autos publicados entra hoy en las condiciones de la Mutual (año, tipo o precio).') : `<form class="form angosto" data-f="cred-agencia">
    <p class="nota">Cargá el pedido con tu cliente al lado. La Mutual lo recibe al instante y acá ves en qué está.</p>
    <div class="dos-c">${campo('Nombre del cliente', 'nombre', { req: 1, auto: 'off' })}${campo('Su WhatsApp', 'whatsapp', { req: 1, tipo: 'tel', ph: '3537 555000' })}</div>
    ${campo('Qué auto', 'vid', { ops: l.map((x) => [x.id, `${x.marca} ${x.modelo} ${x.anio} · ${pesos(x.precio)}`]), c: 'cred-ag' })}
    <div class="dos-c">${campo('Monto a financiar', 'monto', { plata: 1, v: num(f.maximo), req: 1, c: 'cred-ag' })}${campo('Cuotas', 'cuotas', { ops: f.plazos, v: Math.max(...f.plazos), c: 'cred-ag' })}</div>
    <p class="nota" id="cred-ag-n">${cuentaAg(v, f.maximo, Math.max(...f.plazos))}</p>
    ${opciones('¿Cómo trabaja?', 'trabajo', ['Relación de dependencia', 'Monotributo o autónomo', 'Jubilado o pensionado', 'Otro'], 'Relación de dependencia')}
    ${campo('Cuánto gana por mes, más o menos', 'ingreso', { plata: 1, ph: 'Opcional, ayuda a la Mutual' })}
    ${opciones('¿Es asociado de la Mutual?', 'socio', ['Sí', 'No, se quiere asociar'], 'Sí')}
    ${opciones('¿Suma un codeudor?', 'codeudor', ['No', 'Sí', 'Si hace falta'], 'Si hace falta')}
    <button class="boton">${icono('manda')} Mandar a la Mutual</button><p class="nota">Cuota orientativa, sujeta a aprobación de la Asociación Mutual Bell.</p></form>`;
  return `${form}${mias.length ? `<h2 class="tit">Las que mandaste</h2><ul class="filas sols">${mias.map((p) => tarjeta(p, yo())).join('')}</ul>` : ''}`;
}
function cuentaAg(v, monto, n) {
  const f = v && financia(v, D.financiacion);
  if (!f) return '';
  if (!(monto > 0) || monto > f.maximo) return `Para este auto, la Mutual presta hasta ${pesos(f.maximo)}.`;
  if (monto < f.minimo) return `El mínimo es ${pesos(f.minimo)}.`;
  const c = cuotaDe(monto, n, f.tasa, D.financiacion);
  return `${n} cuotas de <b>${pesos(c.cuota)}</b> · CFT ${porc(c.cft)} · el cliente pone ${pesos(v.precio - monto)}`;
}
cambios['cred-ag'] = (e) => {
  const fm = e.form, v = auto(fm.vid.value), f = v && financia(v, D.financiacion);
  if (!f) return;
  if (e.name === 'vid') { fm.monto.value = num(f.maximo); fm.cuotas.innerHTML = f.plazos.map((n) => `<option value="${n}"${n === Math.max(...f.plazos) ? ' selected' : ''}>${n}</option>`).join(''); }
  $('#cred-ag-n').innerHTML = cuentaAg(v, numero(fm.monto.value), +fm.cuotas.value);
};
formularios['cred-agencia'] = (d, fm) => {
  const ag = yo(), v = auto(d.vid), f = v && financia(v, D.financiacion), monto = numero(d.monto), n = +d.cuotas;
  if (!f || v.agencia !== ag) return avisar('Ese auto no se puede financiar', true);
  if (!(monto >= f.minimo && monto <= f.maximo)) return avisar(`El monto va de ${pesos(f.minimo)} a ${pesos(f.maximo)}`, true);
  const tel = String(d.whatsapp).replace(/\D/g, '').replace(/^0+/, '');
  if (tel.length < 10 || tel.length > 13) return avisar('Escribí el WhatsApp con la característica, sin 0 ni 15', true);
  const c = cuotaDe(monto, n, f.tasa, D.financiacion), ingreso = numero(d.ingreso) || 0, yoAntes = { ...E.yo };
  const p = crearPedido({ tipo: 'credito', para: ['mutual'], titulo: `${v.marca} ${v.modelo} ${v.anio}`, vid: v.id, origen: ag,
    cred: { monto, cuotas: n, cuota: c.cuota, cft: c.cft, trabajo: d.trabajo, ingreso, socio: d.socio, codeudor: d.codeudor },
    datos: [['Pide', pesos(monto)], ['Cuotas', `${n} de ${pesos(c.cuota)}`], ['CFT', porc(c.cft)], ['Asociado', d.socio], ['Trabajo', d.trabajo], ['Codeudor', d.codeudor], ['Ingreso', ingreso ? pesos(ingreso) : ''], ['Lo cargó', negocio(ag).nombre]] });
  Object.assign(p, { cliente: { nombre: d.nombre.trim(), whatsapp: d.whatsapp.trim() }, mio: false }); E.yo = yoAntes; guardar();
  fm.reset(); avisar('Listo, la Mutual ya la tiene'); nav.ir(`solicitud-${p.id}`);
};

