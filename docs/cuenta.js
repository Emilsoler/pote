// Las cuentas de POTE: el administrador, cada agencia, cada comercio y la Mutual entran con su mail y su contraseña.
// La sesión se guarda en este teléfono (como quedarse con la llave puesta) y se renueva sola.
import { NUBE } from './nube.js';

const K = 'pote-sesion';
const leer = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };
let S = leer();
const guardarS = () => { try { if (S) localStorage.setItem(K, JSON.stringify(S)); else localStorage.removeItem(K); } catch { /* sin lugar */ } };
const base = () => ({ apikey: NUBE.clave, 'content-type': 'application/json' }); // se arma al usar: nube.js y este archivo se llaman entre sí

async function pedir(ruta, { metodo = 'GET', cuerpo, token, extra = {} } = {}) {
  const r = await fetch(`${NUBE.url}${ruta}`, { method: metodo, headers: { ...base(), ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra }, body: cuerpo === undefined ? undefined : (cuerpo instanceof Blob ? cuerpo : JSON.stringify(cuerpo)) });
  const t = await r.text();
  let j = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  return { ok: r.ok, status: r.status, j };
}

function tomar(j) {
  S = { token: j.access_token, renovar: j.refresh_token, vence: Math.floor(Date.now() / 1000) + (j.expires_in || 3600), id: j.user?.id, email: j.user?.email, perfil: S?.id === j.user?.id ? S.perfil : null };
  guardarS();
}
async function renovar() {
  const r = await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: S.renovar } });
  if (r.ok && r.j?.access_token) tomar(r.j); else if (r.status >= 400 && r.status < 500) { S = null; guardarS(); }
}
/** El pase vigente de la sesión, o null si no hay nadie adentro. */
export async function token() {
  if (!S) return null;
  if (Date.now() / 1000 > S.vence - 90) { try { await renovar(); } catch { /* sin señal: se usa el que hay */ } }
  return S?.token || null;
}
export const sesion = () => S;
export const perfil = () => S?.perfil || null;
const NEGOCIOS = ['agencia', 'comercio', 'mutual'];
/** El negocio (agencia, comercio o Mutual) de la cuenta que entró, o null. */
export const negocioReal = () => (NEGOCIOS.includes(S?.perfil?.tipo) && !S.perfil.clave_temporal ? S.perfil.negocio_id : null);
/** Qué tipo de cuenta entró: 'admin', 'agencia', 'comercio' o 'mutual'. */
export const tipoCuenta = () => S?.perfil?.tipo || null;
export const soyAdmin = () => S?.perfil?.tipo === 'admin' && !S.perfil.clave_temporal;
export const debeCambiarClave = () => !!S?.perfil?.clave_temporal;

async function traerPerfil() {
  const t = await token();
  const r = await pedir(`/rest/v1/perfiles?select=tipo,negocio_id,clave_temporal,nombre&id=eq.${S.id}`, { token: t });
  if (!r.ok || !r.j?.[0]) throw new Error('No se pudo leer tu cuenta. Probá de nuevo.');
  S.perfil = r.j[0]; guardarS();
  return S.perfil;
}
/** Entra con mail y contraseña. Devuelve el perfil (tipo, negocio y si tiene que elegir contraseña). */
export async function entrar(email, clave) {
  const r = await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email: String(email).trim().toLowerCase(), password: clave } });
  if (!r.ok) throw new Error(r.status === 400 ? 'El mail o la contraseña no coinciden.' : 'No se pudo entrar. Probá de nuevo en un momento.');
  tomar(r.j);
  const p = await traerPerfil();
  if (p.tipo !== 'admin' && !NEGOCIOS.includes(p.tipo)) { await salir(); throw new Error('Esta cuenta todavía no tiene un panel en POTE.'); }
  return p;
}
export async function elegirClave(nueva) {
  const t = await token();
  const r = await pedir('/auth/v1/user', { metodo: 'PUT', cuerpo: { password: nueva }, token: t });
  if (!r.ok) throw new Error(/same|different/i.test(JSON.stringify(r.j)) ? 'Tiene que ser distinta de la provisoria.' : /weak|short|length/i.test(JSON.stringify(r.j)) ? 'Es muy fácil de adivinar. Probá con otra más larga.' : 'No se pudo guardar. Probá de nuevo.');
  await pedir('/rest/v1/rpc/clave_definida', { metodo: 'POST', cuerpo: {}, token: t });
  return traerPerfil();
}
export async function salir() {
  const t = S?.token; S = null; guardarS();
  if (t) pedir('/auth/v1/logout', { metodo: 'POST', token: t }).catch(() => {});
}

/** Pedidos a la base con la cuenta de quien entró (las reglas de la base deciden qué puede tocar). */
export async function base_(ruta, o = {}) {
  const r = await pedir(`/rest/v1/${ruta}`, { ...o, token: await token() });
  if (!r.ok) throw new Error(r.status === 401 ? 'Tu sesión venció: volvé a entrar.' : 'No se pudo guardar en la nube. Probá de nuevo.');
  return r.j;
}
export async function subirFoto(ruta, blob) {
  const r = await pedir(`/storage/v1/object/fotos/${ruta}`, { metodo: 'POST', cuerpo: blob, token: await token(), extra: { 'content-type': blob.type || 'image/jpeg' } });
  if (!r.ok) throw new Error('No se pudo subir una foto. Probá de nuevo.');
}
/** El panel máster (función «maestro» del servidor). */
export async function maestro(accion, datos = {}) {
  const t = accion === 'primer_admin' ? null : await token();
  const r = await pedir('/functions/v1/maestro', { metodo: 'POST', cuerpo: { accion, ...datos }, token: t });
  if (!r.ok) throw new Error(r.j?.error || 'No se pudo hacer. Probá de nuevo en un momento.');
  return r.j;
}
