// El enlace entre teléfonos: lo que pide la gente le llega al panel del negocio, y lo que contesta el negocio
// le llega a quien lo pidió. Como un buzón compartido: cada uno deja y retira cartas en la misma base (Supabase).
// Solo viajan los pedidos a negocios que tienen su cuenta en POTE (agencias, comercios y la Mutual de la base).
// Los comercios de prueba siguen funcionando como antes: todo queda en este teléfono.
import { E, MUTUAL, enlace, guardar, terminado } from './datos.js';
import { NUBE } from './nube.js';
import { token, negocioReal, soyAdmin, sesion } from './cuenta.js';

const esUuid = (x) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x || ''));
/** De la app a la base: la Mutual tiene su propio id en la base. */
export const aNube = (id) => (id === 'mutual' ? MUTUAL.nube : id);
/** De la base a la app. */
export const deNube = (u) => (u && u === MUTUAL.nube ? 'mutual' : u);
/** ¿Este negocio recibe los pedidos en su panel, desde cualquier teléfono? */
export const recibeEnNube = (id) => esUuid(aNube(id));
/** El negocio de la cuenta que entró en este teléfono, con el nombre que usa la app ('mutual' para la Mutual). */
export const miNegocio = () => deNube(negocioReal());
const rid = (p) => p?.nube?.id || null;

// ── El buzón de la gente (sin cuenta, con la llave de cada pedido) ──────────
async function buzon(accion, datos = {}) {
  const r = await fetch(`${NUBE.url}/functions/v1/pedidos`, { method: 'POST', headers: { apikey: NUBE.clave, 'content-type': 'application/json' }, body: JSON.stringify({ accion, ...datos }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo conectar. Probá de nuevo.');
  return j;
}
// ── El mostrador del negocio (con su cuenta: la base decide qué puede ver y tocar) ──
async function rest(ruta, { metodo = 'GET', cuerpo, extra = {} } = {}) {
  const t = await token(); if (!t) throw new Error('Tu sesión venció: volvé a entrar.');
  const r = await fetch(`${NUBE.url}/rest/v1/${ruta}`, { method: metodo, headers: { apikey: NUBE.clave, authorization: `Bearer ${t}`, 'content-type': 'application/json', ...extra }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const x = await r.text(); let j = null; try { j = x ? JSON.parse(x) : null; } catch { j = x; }
  if (!r.ok) throw new Error(r.status === 401 ? 'Tu sesión venció: volvé a entrar.' : 'No se pudo guardar en la nube.');
  return j;
}
const enMostrador = () => !!sesion() && (!!negocioReal() || soyAdmin());

let aviso = null; // avisar() de base.js, que lo pone app.js (evita que los archivos se llamen en círculo)
let alCambiar = () => {};
export function conectar({ avisar, cambio }) { aviso = avisar; alCambiar = cambio; arrancar(); }
const falla = (t) => aviso?.(t, true);

// ── Lo que pasa en este teléfono y tiene que llegar al otro ─────────────────
enlace.creado = async (p) => {
  if (!p.mio || p.ejemplo || p.tipo === 'encuentro') return;
  const para = p.para.filter(recibeEnNube).map(aNube);
  if (!para.length) return;
  p.nubePendiente = true; guardar();
  await mandarPedido(p);
};
const enviando = new Set(); // para no mandar dos veces el mismo pedido si la señal tarda
async function mandarPedido(p) {
  if (enviando.has(p.id) || p.nube) return; enviando.add(p.id);
  const para = p.para.filter(recibeEnNube).map(aNube);
  try {
    const r = await buzon('crear', { tipo: p.tipo, para, titulo: p.titulo, datos: p.datos, texto: p.hilo.find((m) => m.de === 'yo')?.texto || '', auto_id: esUuid(p.vid) ? p.vid : null, turno: p.turno || null,
      cliente: p.cliente, extra: { precio: p.precio, rep: p.rep, encargo: p.encargo, hecho: p.hecho }, cierraHoras: p.cierra ? Math.max(1, Math.round((new Date(p.cierra) - Date.now()) / 36e5)) : null });
    p.nube = { id: r.id, llave: r.llave }; delete p.nubePendiente; guardar(); alCambiar();
  } catch (e) { falla(`${e.message} Lo volvemos a intentar solo.`); }
  enviando.delete(p.id);
}
enlace.escrito = async (p, de, texto, mas = {}) => {
  if (!rid(p)) return;
  try {
    if (de === 'yo') { if (p.nube.llave) await buzon('escribir', { id: rid(p), llave: p.nube.llave, texto }); return; }
    if (!enMostrador() || !recibeEnNube(de) || aNube(de) !== negocioReal()) return;
    await rest('mensajes', { metodo: 'POST', cuerpo: { pedido_id: rid(p), de_negocio: aNube(de), autor: sesion().id, texto: texto || '', monto: mas.monto || null } });
    await moverEnNube(p);
  } catch (e) { falla(e.message); }
  pronto();
};
enlace.elegido = async (p, id) => { if (!rid(p) || !p.nube.llave || !recibeEnNube(id)) return; try { await buzon('elegir', { id: rid(p), llave: p.nube.llave, negocio: aNube(id) }); } catch (e) { falla(e.message); } pronto(); };
enlace.cancelado = async (p) => { if (!rid(p) || !p.nube.llave) return; try { await buzon('cancelar', { id: rid(p), llave: p.nube.llave }); } catch (e) { falla(e.message); } pronto(); };
async function moverEnNube(p) { await rest(`pedidos?id=eq.${rid(p)}`, { metodo: 'PATCH', cuerpo: { paso: p.paso, elegido: p.elegido ? aNube(p.elegido) : null, cancelado: !!p.cancelado, motivo: p.motivo || null } }); }
enlace.movido = async (p) => { if (!rid(p) || !enMostrador() || soyAdmin()) return; try { await moverEnNube(p); } catch (e) { falla(e.message); } pronto(); };
enlace.dejado = async (p, id, nombre) => { if (!rid(p) || !enMostrador() || aNube(id) !== negocioReal()) return; try { await rest('rpc/dejar_pedido', { metodo: 'POST', cuerpo: { p: rid(p), p_nombre: nombre } }); } catch (e) { falla(e.message); } pronto(); };
const vistos = new Set();
enlace.visto = (p, quien) => { if (!rid(p) || vistos.has(rid(p)) || !enMostrador() || aNube(quien) !== negocioReal()) return; vistos.add(rid(p)); rest('rpc/marcar_visto', { metodo: 'POST', cuerpo: { p: rid(p) } }).catch(() => vistos.delete(rid(p))); };

// ── Traer lo nuevo de la base y mezclarlo con lo de este teléfono ───────────
const num = (x) => Number(x) || 0;
function mezclar(p, r, lado) {
  const antes = JSON.stringify([p.paso, p.cancelado, p.elegido, p.para, p.hilo.length, p.vistoPor]);
  const yo = lado === 'negocio' ? miNegocio() || 'pote' : 'yo';
  p.para = [...p.para.filter((x) => !recibeEnNube(x)), ...r.para.map(deNube)];
  if (r.elegido) p.elegido = deNube(r.elegido); else if (p.elegido && recibeEnNube(p.elegido)) p.elegido = null;
  p.paso = Math.max(p.paso || 0, r.paso || 0);
  if (r.cancelado && !p.cancelado) { p.cancelado = true; p.motivo = r.motivo || p.motivo; }
  p.vence = r.vence || p.vence; p.cierra = r.cierra || p.cierra; p.turno = r.turno || p.turno;
  p.vistoPor = (r.visto_por || []).map(deNube);
  for (const m of [...(r.mensajes || [])].sort((a, b) => a.creado.localeCompare(b.creado))) {
    if (p.hilo.some((h) => h.nid === m.id)) continue;
    const de = m.de_negocio ? deNube(m.de_negocio) : 'yo', igual = p.hilo.find((h) => !h.nid && h.de === de && (h.texto || '') === (m.texto || '') && num(h.monto) === num(m.monto));
    if (igual) { igual.nid = m.id; continue; }
    p.hilo.push({ nid: m.id, de, t: m.creado, texto: m.texto || '', ...(m.monto ? { monto: num(m.monto) } : {}) });
    if (de !== yo && (lado === 'cliente' ? de !== 'yo' : de === 'yo')) p.sinVer = [...new Set([...p.sinVer, yo])];
  }
  p.hilo.sort((a, b) => a.t.localeCompare(b.t));
  return antes !== JSON.stringify([p.paso, p.cancelado, p.elegido, p.para, p.hilo.length, p.vistoPor]);
}
/** Un pedido de la base que todavía no está en este teléfono (lo ve el negocio, o el administrador). */
function nuevoDeNube(r) {
  const yo = miNegocio();
  return { id: r.id, nube: { id: r.id }, tipo: r.tipo, para: [], titulo: r.titulo, datos: r.datos || [], paso: 0, t: r.creado, hilo: [], sinVer: yo && !(r.visto_por || []).map(deNube).includes(yo) ? [yo] : [],
    cliente: { nombre: r.cliente_nombre || 'Cliente', whatsapp: r.cliente_whatsapp || '' }, mio: false, elegido: null, vid: r.auto_id || undefined, ...(r.extra || {}) };
}
const COLS = 'id,tipo,para,elegido,auto_id,titulo,datos,turno,paso,cancelado,motivo,vence,cierra,extra,visto_por,creado,actualizado,cliente_nombre,cliente_whatsapp,mensajes(id,de_negocio,texto,monto,creado)';
let andando = false;
export async function sincronizar() {
  if (andando || !navigator.onLine) return; andando = true; let cambio = false;
  try {
    for (const p of E.pedidos.filter((x) => x.nubePendiente && !x.nube)) await mandarPedido(p);
    const mios = E.pedidos.filter((p) => p.mio && p.nube?.llave && (!terminado(p) || Date.now() - new Date(p.t) < 30 * 864e5)).slice(0, 60);
    if (mios.length) {
      const r = await buzon('mios', { pedidos: mios.map((p) => ({ id: p.nube.id, llave: p.nube.llave })) });
      for (const f of r.pedidos || []) { const p = mios.find((x) => x.nube.id === f.id); if (p && mezclar(p, f, 'cliente')) cambio = true; }
    }
    if (enMostrador()) {
      const filas = await rest(`pedidos?select=${COLS}&order=actualizado.desc&limit=100`);
      for (const f of filas || []) {
        let p = E.pedidos.find((x) => x.nube?.id === f.id);
        if (!p) { p = nuevoDeNube(f); E.pedidos.unshift(p); cambio = true; }
        if (mezclar(p, f, 'negocio')) cambio = true;
      }
    }
  } catch (e) { console.warn('POTE: no se pudo sincronizar', e); }
  andando = false;
  if (cambio) { guardar(); alCambiar(); }
}
let reloj = null;
const pronto = () => { clearTimeout(reloj); reloj = setTimeout(sincronizar, 1200); };
function arrancar() {
  setTimeout(sincronizar, 800);
  setInterval(() => { if (document.visibilityState === 'visible') sincronizar(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar(); });
  addEventListener('online', sincronizar);
}
/** Al salir de la cuenta, los pedidos de los clientes no quedan guardados en este teléfono. */
export function olvidarMostrador() { E.pedidos = E.pedidos.filter((p) => p.mio || !p.nube); guardar(); }
