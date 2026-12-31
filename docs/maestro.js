// El panel máster de POTE (como el del cotizador de la Mutual) y la puerta de entrada de las cuentas.
// El administrador da de alta agencias, les pone logo y datos y les da su ingreso: el sistema inventa una
// contraseña provisoria que se ve una sola vez, y la agencia elige la suya la primera vez que entra.
import { $, ruta, acciones, formularios, cambios, nav, avisar, abrirHoja, hoja, cabeza, campo, opciones, vacio, esc, icono, E, D, guardar } from './base.js';
import { entrar, elegirClave, salir, maestro, sesion, perfil, negocioReal, soyAdmin, debeCambiarClave, base_ } from './cuenta.js';
import { CATEGORIAS } from './util.js';

// Si en este teléfono había quedado elegida una agencia «de prueba» sin su cuenta, se suelta.
if (E.sombrero && ((E.sombrero === 'pote' && !soyAdmin()) || (E.sombrero !== 'pote' && D.todasAgencias.some((a) => a.id === E.sombrero) && negocioReal() !== E.sombrero))) { E.sombrero = null; guardar(); }

/** Después de entrar, se vuelve a leer la nube con la cuenta (trae lo oculto de la agencia) y se va al panel. */
function alPanel() {
  const p = perfil();
  if (!p) return;
  if (p.clave_temporal) return nav.ir('clave');
  E.sombrero = p.tipo === 'admin' ? 'pote' : p.negocio_id; guardar();
  location.hash = 'panel'; location.reload();
}
export async function cerrarSesion() { await salir(); E.sombrero = null; guardar(); location.hash = ''; location.reload(); }

const clave = (t, name, auto, ayuda) => campo(t, name, { tipo: 'password', req: 1, auto, tope: 72, ayuda });
ruta('ingresar', '', () => {
  if (sesion() && perfil()) { if (debeCambiarClave()) return `<div class="ancho">${vacio('Primero elegí tu contraseña.', 'clave', 'Elegir')}</div>`; }
  return `${cabeza({ t: 'Entrar a tu panel', p: 'Con el mail y la contraseña que te dio POTE.', tono: 'noche', volver: ['trabajar', 'Volver'] })}<div class="ancho angosto"><form class="form" data-f="ingresar">${campo('Mail', 'email', { tipo: 'email', req: 1, auto: 'username', tope: 200 })}${clave('Contraseña', 'clave', 'current-password')}<button class="boton">${icono('entra')} Entrar</button></form><p class="nota">¿Te olvidaste la contraseña? Pedile una nueva a POTE.</p></div>`;
});
formularios.ingresar = async (d, f) => {
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { await entrar(d.email, d.clave); alPanel(); } catch (e) { avisar(e.message, true); b.disabled = false; }
};
ruta('clave', '', () => (!sesion() ? `<div class="ancho">${vacio('Primero entrá con tu cuenta.', 'ingresar', 'Entrar')}</div>` : `${cabeza({ t: 'Elegí tu contraseña', p: 'La que te dieron es provisoria. Elegí una tuya, de al menos 10 caracteres, y no la compartas.', tono: 'noche' })}<div class="ancho angosto"><form class="form" data-f="clave">${clave('Contraseña nueva', 'nueva', 'new-password', 'Al menos 10 caracteres')}${clave('Repetila', 'otra', 'new-password')}<button class="boton">Guardar y entrar</button></form></div>`));
formularios.clave = async (d, f) => {
  if (d.nueva.length < 10) return avisar('Tiene que tener al menos 10 caracteres', true);
  if (d.nueva !== d.otra) return avisar('Las dos no coinciden', true);
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { await elegirClave(d.nueva); avisar('Listo, ya es tuya'); alPanel(); } catch (e) { avisar(e.message, true); b.disabled = false; }
};
// La primera vez: el administrador crea su cuenta con el código de un solo uso (esta pantalla no tiene enlaces).
ruta('crear-admin', '', () => `${cabeza({ t: 'Cuenta del administrador', p: 'Una sola vez, con el código que te pasaron. Después, entrás con tu mail y esta contraseña.', tono: 'noche' })}<div class="ancho angosto"><form class="form" data-f="crear-admin">${campo('Tu nombre', 'nombre', { req: 1, auto: 'name' })}${campo('Tu mail', 'email', { tipo: 'email', req: 1, auto: 'username', tope: 200 })}${campo('Código', 'codigo', { req: 1, tope: 20, ph: 'XXXX-XXXX-XXXX' })}${clave('Elegí tu contraseña', 'nueva', 'new-password', 'Al menos 10 caracteres')}${clave('Repetila', 'otra', 'new-password')}<button class="boton">Crear mi cuenta</button></form></div>`);
formularios['crear-admin'] = async (d, f) => {
  if (d.nueva.length < 10) return avisar('La contraseña tiene que tener al menos 10 caracteres', true);
  if (d.nueva !== d.otra) return avisar('Las dos contraseñas no coinciden', true);
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { await maestro('primer_admin', { nombre: d.nombre, email: d.email, codigo: d.codigo, clave: d.nueva }); await entrar(d.email, d.nueva); avisar('Cuenta creada'); alPanel(); }
  catch (e) { avisar(e.message, true); b.disabled = false; }
};

// ── Lo que mira el administrador ────────────────────────────────────────────
// Las solapas del panel máster: Hoy (qué hay que hacer y cómo está cada panel), Agencias, Comercios y Dar de alta.
export const solapasMaestro = [['panel', 'Hoy'], ['panel-agencias', 'Agencias'], ['panel-comercios', 'Comercios'], ['panel-alta', 'Dar de alta']];
const soloAdmin = () => vacio('Esto es solo para el administrador.');
const varios = (n, uno, muchos) => `${n} ${n === 1 ? uno : muchos}`;
const nombres = (l) => esc(l.slice(0, 3).map((a) => a.nombre).join(', ') + (l.length > 3 ? ` y ${l.length - 3} más` : ''));

// ── Agencias ────────────────────────────────────────────────────────────────
let AGS = [], LOGO = null, FILTRO = 'todas';
/** Lo que le falta a una agencia para estar completa, en palabras simples. */
const faltas = (a) => [!a.cuentas.length && 'su ingreso', a.cuentas.some((c) => c.pendiente) && 'que elija su contraseña', a.activo && !a.autos && 'autos a la vista', !a.logo_url && 'el logo'].filter(Boolean);
const FILTROS = {
  todas: ['Todas', () => true], revisar: ['Para revisar', (a) => faltas(a).length > 0], ocultas: ['Ocultas', (a) => !a.activo],
  'sin-ingreso': ['Sin ingreso', (a) => !a.cuentas.length], pendiente: ['Sin elegir contraseña', (a) => a.cuentas.some((c) => c.pendiente)],
  'sin-autos': ['Sin autos a la vista', (a) => a.activo && !a.autos], 'sin-logo': ['Sin logo', (a) => !a.logo_url],
};
const logoDe = (a) => (a.logo_url ? `<img src="${esc(a.logo_url)}" alt="">` : `<b>${esc(a.nombre.slice(0, 2).toUpperCase())}</b>`);
const filaAgencia = (a) => { const f = faltas(a); return `<li class="m-ag${a.activo ? '' : ' apagada'}"><div class="m-cab"><span class="m-logo">${logoDe(a)}</span><span><b>${esc(a.nombre)}</b><small>${varios(a.autos, 'auto', 'autos')} a la vista · ${a.activo ? 'Se ve en la app' : 'Oculta para la gente'} · Abono: ${esc(a.plan || 'Prueba')}</small></span></div>
  ${f.length ? `<p class="m-falta">${icono('alto')} Le falta: ${f.join(', ')}.</p>` : `<p class="m-ok">${icono('si')} Completa</p>`}
  <ul class="m-cuentas">${a.cuentas.length ? a.cuentas.map((c) => `<li>${icono('llave')}<span><b>${esc(c.email || 'Sin mail')}</b><small>${c.pendiente ? 'Todavía no eligió su contraseña' : 'Ya entró con su contraseña'}</small></span><button data-a="m-clave" data-id="${c.id}">Nueva provisoria</button><button class="mal" data-a="m-quitar" data-id="${c.id}">Quitar</button></li>`).join('') : '<li class="sin">Sin ingreso todavía</li>'}</ul>
  <div class="tipos envuelve"><button data-a="m-ingreso" data-id="${a.id}">${icono('llave')} Darle un ingreso</button><button data-a="m-editar" data-id="${a.id}">${icono('editar')} Datos y logo</button><button data-a="m-activa" data-id="${a.id}" aria-pressed="${!!a.activo}">${icono(a.activo ? 'ver' : 'oculto')} ${a.activo ? 'A la vista' : 'Oculta'}</button></div></li>`; };
function pintarAgencias() {
  const l = $('#m-lista'); if (!l) return;
  if (!AGS.length) { l.innerHTML = vacio('Todavía no hay agencias.', 'panel-alta', 'Dar de alta la primera'); return; }
  const [, cumple] = FILTROS[FILTRO] || FILTROS.todas, ver = AGS.filter(cumple);
  const chips = ['todas', 'revisar', 'ocultas', ...(['todas', 'revisar', 'ocultas'].includes(FILTRO) ? [] : [FILTRO])];
  l.innerHTML = `<div class="tipos envuelve m-filtros" role="group" aria-label="Mostrar">${chips.map((k) => `<button data-a="m-filtro" data-filtro="${k}" aria-pressed="${k === FILTRO}">${FILTROS[k][0]} · ${AGS.filter(FILTROS[k][1]).length}</button>`).join('')}</div>${ver.length ? `<ul class="m-ags">${ver.map(filaAgencia).join('')}</ul>` : `<p class="m-ok">${icono('si')} No hay ninguna en esta lista.</p>`}`;
}
async function cargarAgencias() {
  const l = $('#m-lista'); if (!l) return;
  try { AGS = (await maestro('agencias')).agencias; pintarAgencias(); }
  catch (e) { l.innerHTML = vacio(esc(e.message)); }
}
acciones['m-filtro'] = (b, { filtro }) => { FILTRO = filtro; pintarAgencias(); };
/** Desde «Hoy»: ir a las agencias que tienen ese pendiente. */
acciones['m-ver'] = (b, { filtro }) => { FILTRO = filtro; nav.ir('panel-agencias'); };
const datosForm = (a = {}) => `${campo('Nombre', 'nombre', { v: a.nombre, req: 1, tope: 120 })}<label class="subir alta">${icono('camara')} <span><b id="m-logo-t">${a.logo_url ? 'Cambiar el logo' : 'Subir el logo'}</b><small>PNG con fondo transparente queda mejor. JPG también sirve.</small></span><input type="file" id="f-logo" accept="image/png,image/jpeg,image/webp" data-c="m-logo"></label><div id="m-logo-v" class="m-logo-v">${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="Logo actual">` : ''}</div>${campo('Dirección', 'direccion', { v: a.direccion, ph: 'Bv. Colón 500' })}${campo('Horario', 'horario', { v: a.horario || 'Lun a vie 8:30–12:30 y 16–20 · Sáb 9–13', ayuda: 'Con este formato se arman solos los turnos' })}${campo('WhatsApp', 'whatsapp', { v: a.whatsapp, tipo: 'tel', ph: '3537 555000' })}${campo('Qué ofrece, en una línea', 'descripcion', { v: a.descripcion, largo: 2 })}${campo('Abrió en el año', 'desde', { v: a.desde || '', num: 1, tope: 4 })}`;
const datosDe = (d) => ({ nombre: d.nombre, direccion: d.direccion, horario: d.horario, whatsapp: d.whatsapp, descripcion: d.descripcion, desde: d.desde || null });

// ── Comercios (talleres, lavaderos, repuestos, seguros…) ─────────────────────
// Se guardan de verdad en la base. Todavía no tienen ingreso propio ni se ven en la app: eso falta conectarlo.
let COMS = [];
const RUBRO = (r) => CATEGORIAS[r]?.nombre || r;
const filaComercio = (c) => `<li class="m-ag${c.activo ? '' : ' apagada'}"><div class="m-cab"><span class="m-logo"><b>${esc(c.nombre.slice(0, 2).toUpperCase())}</b></span><span><b>${esc(c.nombre)}</b><small>${esc(RUBRO(c.rubro))} · ${c.activo ? 'Listo para verse' : 'Oculto'} · Abono: ${esc(c.plan || 'Prueba')}</small></span></div>
  <p class="m-falta suave">${icono('llave')} El ingreso para comercios llega cuando se conecte su panel.</p>
  <div class="tipos envuelve"><button data-a="m-editar-c" data-id="${c.id}">${icono('editar')} Datos</button><button data-a="m-activa-c" data-id="${c.id}" aria-pressed="${!!c.activo}">${icono(c.activo ? 'ver' : 'oculto')} ${c.activo ? 'A la vista' : 'Oculto'}</button></div></li>`;
const leerComercios = () => base_('negocios?select=id,rubro,nombre,slug,descripcion,direccion,horario,whatsapp,etiquetas,plan,activo,creado&tipo=eq.comercio&order=creado');
async function cargarComercios() {
  const l = $('#m-coms'); if (!l) return;
  try {
    COMS = await leerComercios();
    l.innerHTML = COMS.length ? Object.keys(CATEGORIAS).filter((r) => COMS.some((c) => c.rubro === r)).map((r) => `<h2 class="tit">${esc(RUBRO(r))}</h2><ul class="m-ags">${COMS.filter((c) => c.rubro === r).map(filaComercio).join('')}</ul>`).join('') : vacio('Todavía no cargaste ningún comercio de verdad.', 'panel-alta', 'Dar de alta el primero');
  } catch (e) { l.innerHTML = vacio(esc(e.message)); }
}
const rubros = (v) => opciones('Rubro', 'rubro', Object.entries(CATEGORIAS).map(([k, c]) => [k, c.nombre]), v, { req: 1 });
const formComercio = (c = {}) => `${c.id ? '' : rubros(c.rubro)}${campo('Nombre', 'nombre', { v: c.nombre, req: 1, tope: 120 })}${campo('Dirección', 'direccion', { v: c.direccion, ph: 'Bv. Colón 500' })}${campo('Horario', 'horario', { v: c.horario || 'Lun a vie 8:30–12:30 y 16–20 · Sáb 9–13', ayuda: 'Con este formato se arman solos los turnos' })}${campo('WhatsApp', 'whatsapp', { v: c.whatsapp, tipo: 'tel', ph: '3537 555000' })}${campo('Qué hacen, en una línea', 'descripcion', { v: c.descripcion, largo: 2 })}${campo('Servicios, separados por comas', 'etiquetas', { v: (c.etiquetas || []).join(', '), ph: 'Frenos, Embrague' })}`;
const datosComercio = (d) => ({ nombre: String(d.nombre || '').trim().slice(0, 120), direccion: String(d.direccion || '').trim().slice(0, 160), horario: String(d.horario || '').trim().slice(0, 160), whatsapp: String(d.whatsapp || '').trim().slice(0, 40), descripcion: String(d.descripcion || '').trim().slice(0, 500), etiquetas: String(d.etiquetas || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12) });
const slugDe = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'comercio';
formularios['m-alta-c'] = async (d, f) => {
  if (!CATEGORIAS[d.rubro]) return avisar('Elegí el rubro', true);
  const x = datosComercio(d); if (!x.nombre) return avisar('Falta el nombre', true);
  const b = f.querySelector('button.boton'); b.disabled = true;
  try {
    let slug = slugDe(x.nombre); const hay = (await base_(`negocios?select=slug&slug=like.${slug}*`)).map((y) => y.slug);
    if (hay.includes(slug)) { let i = 2; while (hay.includes(`${slug}-${i}`)) i++; slug = `${slug}-${i}`; }
    await base_('negocios', { metodo: 'POST', cuerpo: { tipo: 'comercio', rubro: d.rubro, ciudad: 'Bell Ville', plan: 'Prueba', activo: !!d.activo, slug, ...x }, extra: { prefer: 'return=minimal' } });
    avisar(`${x.nombre} ya está cargado`); nav.ir('panel-comercios');
  } catch (e) { avisar(e.message, true); b.disabled = false; }
};
const com = (id) => COMS.find((c) => c.id === id);
acciones['m-editar-c'] = (b, { id }) => { const c = com(id); abrirHoja(`Datos de ${esc(c.nombre)}`, `<p class="nota">Rubro: ${esc(RUBRO(c.rubro))}</p><form class="form" data-f="m-editar-c" data-id="${id}">${formComercio(c)}<button class="boton">Guardar</button></form>`); };
formularios['m-editar-c'] = async (d, f) => {
  const x = datosComercio(d); if (!x.nombre) return avisar('El nombre no puede quedar vacío', true);
  const b = f.querySelector('button.boton'); b.disabled = true;
  try {
    await base_(`negocios?id=eq.${f.dataset.id}&tipo=eq.comercio`, { metodo: 'PATCH', cuerpo: x, extra: { prefer: 'return=minimal' } });
    avisar('Guardado'); hoja.close(); cargarComercios();
  } catch (e) { avisar(e.message, true); b.disabled = false; }
};
acciones['m-activa-c'] = async (b, { id }) => { const c = com(id); b.disabled = true; try { await base_('rpc/admin_negocio', { metodo: 'POST', cuerpo: { p_id: id, p_activo: !c.activo, p_plan: c.plan || 'Prueba' } }); avisar(c.activo ? 'Oculto' : 'Listo para verse'); cargarComercios(); } catch (e) { avisar(e.message, true); b.disabled = false; } };

// ── Hoy: lo que hay que hacer y cómo está cada panel ─────────────────────────
const tarea = (filtro, t, l) => `<button class="franja lila-c m-tarea" data-a="m-ver" data-filtro="${filtro}">${icono('alto')}<span><b>${t}</b><small>${nombres(l)}</small></span>${icono('sigue')}</button>`;
const ESTADOS = { si: 'Anda de verdad', parte: 'En parte', no: 'Todavía de prueba' };
const panelC = (t, que, estado, linea, h, b) => `<li class="m-panel"><div><b>${t}</b><small>${que}</small></div><span class="m-estado ${estado}">${ESTADOS[estado]}</span><p>${linea}</p>${h ? `<a class="chip" href="#${h}">${b} ${icono('sigue')}</a>` : ''}</li>`;
async function cargarHoy() {
  const l = $('#m-hoy'); if (!l) return;
  const nada = () => null;
  const [ags, coms, peds, cots, cond, comp] = await Promise.all([
    maestro('agencias').then((r) => r.agencias).catch((e) => { l.innerHTML = vacio(esc(e.message)); return null; }),
    leerComercios().catch(nada), base_('pedidos?select=paso,cancelado').catch(nada), base_('cotizaciones_seguro?select=id').catch(nada),
    base_('condiciones_financiacion?select=habilitada&id=eq.1').catch(nada), base_('perfiles?select=id&tipo=eq.comprador').catch(nada),
  ]);
  if (!ags || !$('#m-hoy')) return;
  AGS = ags; COMS = coms || [];
  const vistas = ags.filter((a) => a.activo), autos = vistas.reduce((s, a) => s + a.autos, 0), sinContestar = (peds || []).filter((p) => p.paso === 0 && !p.cancelado).length;
  const pend = [['sin-ingreso', ags.filter(FILTROS['sin-ingreso'][1]), (n) => `${varios(n, 'agencia', 'agencias')} sin ingreso`], ['pendiente', ags.filter(FILTROS.pendiente[1]), (n) => `${varios(n, 'agencia todavía no eligió', 'agencias todavía no eligieron')} su contraseña`], ['sin-autos', ags.filter(FILTROS['sin-autos'][1]), (n) => `${varios(n, 'agencia', 'agencias')} sin autos a la vista`], ['sin-logo', ags.filter(FILTROS['sin-logo'][1]), (n) => `${varios(n, 'agencia', 'agencias')} sin logo`]].filter(([, x]) => x.length);
  const conIngreso = ags.filter((a) => a.cuentas.some((c) => !c.pendiente)).length, fin = cond?.[0]?.habilitada;
  l.innerHTML = `<dl class="kpis"><div><dd>${vistas.length}</dd><dt>agencias a la vista</dt></div><div><dd>${autos}</dd><dt>autos a la vista</dt></div><div><dd>${COMS.length}</dd><dt>comercios cargados</dt></div><div><dd>${sinContestar}</dd><dt>pedidos sin contestar</dt></div></dl>
    <h2 class="tit">Para hacer</h2>${pend.length ? `<div class="m-tareas">${pend.map(([k, x, t]) => tarea(k, t(x.length), x)).join('')}</div>` : `<p class="m-ok">${icono('si')} Nada pendiente con las agencias.</p>`}
    <h2 class="tit">Cómo está cada panel</h2><ul class="m-paneles">
    ${panelC('Agencias', 'Publican sus autos', 'si', `${varios(vistas.length, 'a la vista', 'a la vista')} · ${varios(conIngreso, 'ya entró', 'ya entraron')} con su contraseña`, 'panel-agencias', 'Ver')}
    ${panelC('Comercios', 'Talleres, lavaderos, repuestos, gomerías, gestorías', COMS.length ? 'parte' : 'no', `${varios(COMS.length, 'cargado', 'cargados')} de verdad. La gente todavía ve los de ejemplo.`, 'panel-comercios', 'Ver')}
    ${panelC('La Mutual', 'Financiación de los autos', 'parte', `Condiciones del cotizador cargadas · ${fin === undefined ? 'no se pudo leer' : fin ? 'tomando pedidos' : 'pausada'}. Los pedidos de crédito todavía son de prueba.`)}
    ${panelC('Seguros', 'Botón «Cotizaciones»', cots?.length ? 'parte' : 'no', cots ? `${varios(cots.length, 'cotización pedida', 'cotizaciones pedidas')}. Por ahora, solo Sancor.` : 'No se pudo leer.')}
    ${panelC('Compradores', 'La gente que mira y pide', 'parte', `${comp ? varios(comp.length, 'cuenta creada', 'cuentas creadas') : 'Sin datos'} · ${peds ? varios(peds.length, 'pedido guardado', 'pedidos guardados') : 'pedidos sin datos'} en la nube. Los pedidos todavía quedan en cada teléfono.`)}
    </ul>`;
}

export const VISTAS_MAESTRO = {
  hoy: () => { if (!soyAdmin()) return soloAdmin(); setTimeout(cargarHoy, 0); return `<div id="m-hoy"><p class="nota">Cargando…</p></div>`; },
  agencias: () => { if (!soyAdmin()) return soloAdmin(); setTimeout(cargarAgencias, 0); return `<p class="nota">Cada agencia entra con su mail y carga sus autos, y todos los teléfonos ven lo mismo.</p><div id="m-lista"><p class="nota">Cargando…</p></div>`; },
  comercios: () => { if (!soyAdmin()) return soloAdmin(); setTimeout(cargarComercios, 0); return `<p class="nota">Acá cargás los comercios de verdad. Todavía no aparecen en la app: la gente sigue viendo los de ejemplo hasta que se conecte esa parte.</p><button class="boton linea" data-a="m-tipo" data-tipo="comercio">${icono('mas')} Dar de alta un comercio</button><div id="m-coms"><p class="nota">Cargando…</p></div>`; },
  alta: () => {
    if (!soyAdmin()) return soloAdmin(); LOGO = null;
    const elige = `<div class="m-elige" role="group" aria-label="Qué vas a dar de alta">${[['agencia', 'auto', 'Una agencia', 'Vende autos'], ['comercio', 'trabajo', 'Un comercio', 'Taller, lavadero, repuestos…']].map(([k, ic, t, p]) => `<button data-a="m-tipo" data-tipo="${k}" aria-pressed="${ALTA === k}">${icono(ic)}<b>${t}</b><small>${p}</small></button>`).join('')}</div>`;
    if (ALTA === 'comercio') return `${elige}<form class="form angosto" data-f="m-alta-c"><h2 class="tit">El comercio</h2>${formComercio()}<label class="uno"><input type="checkbox" name="activo" id="f-activo" checked><span>Que se vea en la app cuando esa parte esté lista</span></label><button class="boton">Dar de alta</button></form>`;
    return `${elige}<form class="form angosto" data-f="m-alta"><h2 class="tit">La agencia</h2>${datosForm()}<label class="uno"><input type="checkbox" name="activo" id="f-activo" checked><span>Que ya se vea en la app</span></label><h2 class="tit">Su ingreso</h2>${campo('Mail de la agencia', 'email', { tipo: 'email', tope: 200, ayuda: 'Con este mail entra a su panel. Si lo dejás vacío, se lo das después.' })}<button class="boton">Dar de alta</button></form>`;
  },
};
let ALTA = 'agencia';
acciones['m-tipo'] = (b, { tipo }) => { ALTA = tipo; if (location.hash === '#panel-alta') nav.repintar(); else nav.ir('panel-alta'); };

cambios['m-logo'] = async (e) => {
  const f = e.files[0]; e.value = '';
  if (!f) return;
  try { LOGO = await achicarLogo(f); $('#m-logo-v').innerHTML = `<img src="${LOGO}" alt="Logo nuevo">`; $('#m-logo-t').textContent = 'Cambiar el logo'; }
  catch { avisar('Esa imagen no se pudo leer. Probá con un PNG o JPG.', true); }
};
/** El logo, a 600 píxeles como mucho y en WebP: conserva la transparencia y pesa poco. */
function achicarLogo(file) {
  return new Promise((ok, mal) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const w = c.toDataURL('image/webp', 0.92); ok(w.startsWith('data:image/webp') ? w : c.toDataURL('image/png')); };
    img.onerror = () => { URL.revokeObjectURL(u); mal(new Error('imagen')); };
    img.src = u;
  });
}
/** Los datos para entrar se ven UNA vez: después ni POTE los puede volver a mostrar. */
function mostrarClave(nombre, email, clave) {
  const texto = `POTE: tu ingreso para el panel de ${nombre}.\nEntrá en https://emilsoler.github.io/pote/#ingresar\nMail: ${email}\nContraseña provisoria: ${clave}\nLa primera vez te va a pedir que elijas una tuya.`;
  abrirHoja('Datos para entrar', `<div class="m-dato"><p>Pasale esto a <b>${esc(nombre)}</b>. La contraseña se ve <b>una sola vez</b>: copiala ahora. Al entrar, la agencia elige la suya.</p><dl><dt>Mail</dt><dd>${esc(email)}</dd><dt>Contraseña provisoria</dt><dd><code>${esc(clave)}</code></dd></dl><button class="boton" data-a="m-copiar">${icono('copia')} Copiar todo</button></div>`);
  acciones['m-copiar'] = async (b) => { try { await navigator.clipboard.writeText(texto); b.textContent = 'Copiado'; } catch { avisar('No se pudo copiar: anotalo a mano', true); } };
}
formularios['m-alta'] = async (d, f) => {
  const b = f.querySelector('button.boton'); b.disabled = true;
  try {
    const r = await maestro('alta', { ...datosDe(d), activo: !!d.activo, email: d.email, logo: LOGO });
    avisar(`${d.nombre} ya está en POTE`); nav.ir('panel-agencias');
    if (r.clave) setTimeout(() => mostrarClave(d.nombre, r.email, r.clave), 300);
  } catch (e) { avisar(e.message, true); b.disabled = false; }
};
const ag = (id) => AGS.find((a) => a.id === id);
acciones['m-editar'] = (b, { id }) => { const a = ag(id); LOGO = null; abrirHoja(`Datos de ${esc(a.nombre)}`, `<form class="form" data-f="m-editar" data-id="${id}">${datosForm(a)}<button class="boton">Guardar</button></form>`); };
formularios['m-editar'] = async (d, f) => {
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { await maestro('editar', { id: f.dataset.id, ...datosDe(d), ...(LOGO ? { logo: LOGO } : {}) }); hoja.close(); avisar('Guardado'); cargarAgencias(); }
  catch (e) { avisar(e.message, true); b.disabled = false; }
};
acciones['m-activa'] = async (b, { id }) => { const a = ag(id); b.disabled = true; try { await maestro('editar', { id, activo: !a.activo }); avisar(a.activo ? 'Oculta: la gente ya no la ve' : 'Ya se ve en la app'); cargarAgencias(); } catch (e) { avisar(e.message, true); b.disabled = false; } };
acciones['m-ingreso'] = (b, { id }) => { const a = ag(id); abrirHoja(`Ingreso para ${esc(a.nombre)}`, `<form class="form" data-f="m-ingreso" data-id="${id}">${campo('Mail de la agencia', 'email', { tipo: 'email', req: 1, tope: 200, ayuda: 'Con este mail entra a su panel. Podés darle más de uno, por ejemplo uno por vendedor.' })}<button class="boton">Crear el ingreso</button></form>`); };
formularios['m-ingreso'] = async (d, f) => {
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { const a = ag(f.dataset.id), r = await maestro('ingreso', { negocio: f.dataset.id, email: d.email }); hoja.close(); cargarAgencias(); setTimeout(() => mostrarClave(a.nombre, r.email, r.clave), 300); }
  catch (e) { avisar(e.message, true); b.disabled = false; }
};
const dueno = (uid) => AGS.find((a) => a.cuentas.some((c) => c.id === uid));
acciones['m-clave'] = async (b, { id }) => {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? La anterior deja de andar'; return; }
  b.disabled = true;
  try { const r = await maestro('nueva_clave', { usuario: id }); cargarAgencias(); mostrarClave(dueno(id)?.nombre || 'la agencia', r.email, r.clave); } catch (e) { avisar(e.message, true); b.disabled = false; }
};
acciones['m-quitar'] = async (b, { id }) => {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Quitar? Ya no podrá entrar'; return; }
  b.disabled = true;
  try { await maestro('quitar_ingreso', { usuario: id }); avisar('Ingreso quitado'); cargarAgencias(); } catch (e) { avisar(e.message, true); b.disabled = false; }
};
