// El panel máster de POTE (como el del cotizador de la Mutual) y la puerta de entrada de las cuentas.
// El administrador da de alta agencias, les pone logo y datos y les da su ingreso: el sistema inventa una
// contraseña provisoria que se ve una sola vez, y la agencia elige la suya la primera vez que entra.
import { $, ruta, acciones, formularios, cambios, nav, avisar, abrirHoja, hoja, cabeza, campo, opciones, vacio, esc, icono, E, D, guardar } from './base.js';
import { MUTUAL } from './datos.js';
import { CATEGORIAS } from './util.js';
import { miNegocio, recibeEnNube, olvidarMostrador } from './enlace.js';
import { entrar, elegirClave, salir, maestro, sesion, perfil, negocioReal, soyAdmin, debeCambiarClave } from './cuenta.js';

// Si en este teléfono había quedado elegida una agencia «de prueba» sin su cuenta, se suelta.
// Lo mismo con un comercio o la Mutual que ya tienen su cuenta en la base.
if (E.sombrero && ((E.sombrero === 'pote' && !soyAdmin()) || (E.sombrero !== 'pote' && (D.todasAgencias.some((a) => a.id === E.sombrero) || recibeEnNube(E.sombrero)) && miNegocio() !== E.sombrero))) { E.sombrero = null; guardar(); }

/** Después de entrar, se vuelve a leer la nube con la cuenta (trae lo oculto de la agencia) y se va al panel. */
function alPanel() {
  const p = perfil();
  if (!p) return;
  if (p.clave_temporal) return nav.ir('clave');
  E.sombrero = p.tipo === 'admin' ? 'pote' : miNegocio(); guardar();
  location.hash = 'panel'; location.reload();
}
export async function cerrarSesion() { await salir(); olvidarMostrador(); E.sombrero = null; guardar(); location.hash = ''; location.reload(); }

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

// ── Agencias ────────────────────────────────────────────────────────────────
let AGS = [], LOGO = null;
const logoDe = (a) => (a.logo_url ? `<img src="${esc(/^https?:/.test(a.logo_url) ? a.logo_url : a.logo_url)}" alt="">` : `<b>${esc(a.nombre.slice(0, 2).toUpperCase())}</b>`);
const filaAgencia = (a) => `<li class="m-ag${a.activo ? '' : ' apagada'}"><div class="m-cab"><span class="m-logo">${logoDe(a)}</span><span><b>${esc(a.nombre)}</b><small>${a.autos} ${a.autos === 1 ? 'auto' : 'autos'} a la vista · ${a.activo ? 'Se ve en la app' : 'Oculta para la gente'}</small></span></div>
  <ul class="m-cuentas">${a.cuentas.length ? a.cuentas.map((c) => `<li>${icono('llave')}<span><b>${esc(c.email || 'Sin mail')}</b><small>${c.pendiente ? 'Todavía no eligió su contraseña' : 'Ya entró con su contraseña'}</small></span><button data-a="m-clave" data-id="${c.id}">Nueva provisoria</button><button class="mal" data-a="m-quitar" data-id="${c.id}">Quitar</button></li>`).join('') : '<li class="sin">Sin ingreso todavía</li>'}</ul>
  <div class="tipos envuelve"><button data-a="m-ingreso" data-id="${a.id}">${icono('llave')} Darle un ingreso</button><button data-a="m-editar" data-id="${a.id}">${icono('editar')} Datos y logo</button><button data-a="m-activa" data-id="${a.id}" aria-pressed="${!!a.activo}">${icono(a.activo ? 'ver' : 'oculto')} ${a.activo ? 'A la vista' : 'Oculta'}</button></div></li>`;
// ── Comercios y la Mutual con cuenta ────────────────────────────────────────
let NEGS = [];
const RUBROS_ALTA = Object.entries(CATEGORIAS).map(([k, c]) => [k, c.nombre]);
const filaNegocio = (a) => filaAgencia({ ...a, autos: null }).replace(/<small>[^<]*a la vista · /, `<small>${a.tipo === 'mutual' ? 'Financiación' : esc(CATEGORIAS[a.rubro]?.nombre || 'Comercio')} · `);
async function cargarComercios() {
  const l = $('#m-lista'); if (!l) return; l.dataset.de = 'comercios';
  try { NEGS = (await maestro('negocios')).negocios.filter((n) => n.tipo !== 'agencia'); l.innerHTML = NEGS.length ? `<ul class="m-ags">${NEGS.map(filaNegocio).join('')}</ul>` : vacio('Todavía no hay comercios con cuenta.'); }
  catch (e) { l.innerHTML = vacio(esc(e.message)); }
}
async function cargarAgencias() {
  const l = $('#m-lista'); if (!l) return;
  try { AGS = (await maestro('agencias')).agencias; l.innerHTML = AGS.length ? `<ul class="m-ags">${AGS.map(filaAgencia).join('')}</ul>` : vacio('Todavía no hay agencias.', 'panel-alta', 'Dar de alta la primera'); }
  catch (e) { l.innerHTML = vacio(esc(e.message)); }
}
const datosForm = (a = {}) => `${campo('Nombre', 'nombre', { v: a.nombre, req: 1, tope: 120 })}<label class="subir alta">${icono('camara')} <span><b id="m-logo-t">${a.logo_url ? 'Cambiar el logo' : 'Subir el logo'}</b><small>PNG con fondo transparente queda mejor. JPG también sirve.</small></span><input type="file" id="f-logo" accept="image/png,image/jpeg,image/webp" data-c="m-logo"></label><div id="m-logo-v" class="m-logo-v">${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="Logo actual">` : ''}</div>${campo('Dirección', 'direccion', { v: a.direccion, ph: 'Bv. Colón 500' })}${campo('Horario', 'horario', { v: a.horario || 'Lun a vie 8:30–12:30 y 16–20 · Sáb 9–13', ayuda: 'Con este formato se arman solos los turnos' })}${campo('WhatsApp', 'whatsapp', { v: a.whatsapp, tipo: 'tel', ph: '3537 555000' })}${campo('Qué ofrece, en una línea', 'descripcion', { v: a.descripcion, largo: 2 })}${campo('Abrió en el año', 'desde', { v: a.desde || '', num: 1, tope: 4 })}`;
const datosDe = (d) => ({ nombre: d.nombre, direccion: d.direccion, horario: d.horario, whatsapp: d.whatsapp, descripcion: d.descripcion, desde: d.desde || null });

export const VISTAS_MAESTRO = {
  agencias: () => { if (!soyAdmin()) return vacio('Esto es solo para el administrador.'); setTimeout(cargarAgencias, 0); return `<p class="nota">Las agencias de verdad: cada una entra con su mail y carga sus autos, y todos los teléfonos ven lo mismo.</p><div id="m-lista"><p class="nota">Cargando…</p></div>`; },
  comercios: () => { if (!soyAdmin()) return vacio('Esto es solo para el administrador.'); setTimeout(cargarComercios, 0); return `<p class="nota">Los comercios y la Mutual con cuenta: reciben los pedidos en su panel desde cualquier teléfono.</p><div id="m-lista"><p class="nota">Cargando…</p></div><a class="boton linea" href="#panel-alta-comercio">${icono('mas')} Dar de alta un comercio</a><a class="enlace" href="#panel-negocios">Ver los comercios de prueba</a>`; },
  'alta-comercio': () => { if (!soyAdmin()) return vacio('Esto es solo para el administrador.'); LOGO = null; return `<form class="form angosto" data-f="m-alta" data-tipo="comercio"><h2 class="tit">El comercio</h2>${opciones('Rubro', 'rubro', RUBROS_ALTA, 'mecanica')}${datosForm()}<label class="uno"><input type="checkbox" name="activo" id="f-activo" checked><span>Que ya se vea en la app</span></label><h2 class="tit">Su ingreso</h2>${campo('Mail del comercio', 'email', { tipo: 'email', tope: 200, ayuda: 'Con este mail entra a su panel. Si lo dejás vacío, se lo das después.' })}<button class="boton">Dar de alta</button></form>`; },
  alta: () => { if (!soyAdmin()) return vacio('Esto es solo para el administrador.'); LOGO = null; return `<form class="form angosto" data-f="m-alta"><h2 class="tit">La agencia</h2>${datosForm()}<label class="uno"><input type="checkbox" name="activo" id="f-activo" checked><span>Que ya se vea en la app</span></label><h2 class="tit">Su ingreso</h2>${campo('Mail de la agencia', 'email', { tipo: 'email', tope: 200, ayuda: 'Con este mail entra a su panel. Si lo dejás vacío, se lo das después.' })}<button class="boton">Dar de alta</button></form>`; },
};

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
    const comercio = f.dataset.tipo === 'comercio';
    const r = await maestro('alta', { ...datosDe(d), activo: !!d.activo, email: d.email, logo: LOGO, ...(comercio ? { tipo: 'comercio', rubro: d.rubro } : {}) });
    avisar(`${d.nombre} ya está en POTE`); nav.ir(comercio ? 'panel-comercios' : 'panel-agencias');
    if (r.clave) setTimeout(() => mostrarClave(d.nombre, r.email, r.clave), 300);
  } catch (e) { avisar(e.message, true); b.disabled = false; }
};
const ag = (id) => AGS.find((a) => a.id === id) || NEGS.find((a) => a.id === id);
acciones['m-editar'] = (b, { id }) => { const a = ag(id); LOGO = null; abrirHoja(`Datos de ${esc(a.nombre)}`, `<form class="form" data-f="m-editar" data-id="${id}">${datosForm(a)}<button class="boton">Guardar</button></form>`); };
formularios['m-editar'] = async (d, f) => {
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { await maestro('editar', { id: f.dataset.id, ...datosDe(d), ...(LOGO ? { logo: LOGO } : {}) }); hoja.close(); avisar('Guardado'); recargar(); }
  catch (e) { avisar(e.message, true); b.disabled = false; }
};
acciones['m-activa'] = async (b, { id }) => { const a = ag(id); b.disabled = true; try { await maestro('editar', { id, activo: !a.activo }); avisar(a.activo ? 'Oculto: la gente ya no lo ve' : 'Ya se ve en la app'); recargar(); } catch (e) { avisar(e.message, true); b.disabled = false; } };
acciones['m-ingreso'] = (b, { id }) => { const a = ag(id); abrirHoja(`Ingreso para ${esc(a.nombre)}`, `<form class="form" data-f="m-ingreso" data-id="${id}">${campo('Mail para entrar', 'email', { tipo: 'email', req: 1, tope: 200, ayuda: 'Con este mail entra a su panel. Podés darle más de uno, por ejemplo uno por persona.' })}<button class="boton">Crear el ingreso</button></form>`); };
formularios['m-ingreso'] = async (d, f) => {
  const b = f.querySelector('button.boton'); b.disabled = true;
  try { const a = ag(f.dataset.id), r = await maestro('ingreso', { negocio: f.dataset.id, email: d.email }); hoja.close(); recargar(); setTimeout(() => mostrarClave(a.nombre, r.email, r.clave), 300); }
  catch (e) { avisar(e.message, true); b.disabled = false; }
};
const dueno = (uid) => [...AGS, ...NEGS].find((a) => a.cuentas.some((c) => c.id === uid));
const recargar = () => ($('#m-lista')?.dataset.de === 'comercios' ? cargarComercios() : cargarAgencias());
acciones['m-clave'] = async (b, { id }) => {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? La anterior deja de andar'; return; }
  b.disabled = true;
  try { const r = await maestro('nueva_clave', { usuario: id }); recargar(); mostrarClave(dueno(id)?.nombre || 'el negocio', r.email, r.clave); } catch (e) { avisar(e.message, true); b.disabled = false; }
};
acciones['m-quitar'] = async (b, { id }) => {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Quitar? Ya no podrá entrar'; return; }
  b.disabled = true;
  try { await maestro('quitar_ingreso', { usuario: id }); avisar('Ingreso quitado'); recargar(); } catch (e) { avisar(e.message, true); b.disabled = false; }
};
