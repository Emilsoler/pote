// Cotizaciones de seguro desde POTE: arma el pedido una vez y se lo manda a cada compañía a la vez.
// Cada compañía tiene su función en Supabase, que es la que guarda sus llaves. Acá no hay ninguna clave
// secreta: el repositorio es público. Sin DOM, para poder probarlo con node (pruebas/probar_sancor.mjs).
import { NUBE } from './nube.js';

/**
 * Las compañías que cotizan. Por ahora, Sancor. La idea es llegar a cinco o más: para sumar una, se le arma
 * su función en Supabase (copiando supabase/functions/sancor-cotizar) y se agrega una línea acá.
 */
export const COMPANIAS = [{ id: 'sancor', nombre: 'Sancor Seguros', funcion: 'sancor-cotizar' }];
export const direccion = (c) => `${NUBE.url}/functions/v1/${c.funcion}`;
export const FUNCION = direccion(COMPANIAS[0]);
export const USOS = [['particular', 'Particular'], ['trabajo', 'Trabajo'], ['aplicaciones', 'Aplicaciones de viajes']];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Del formulario (y del auto publicado, si se cotiza desde una publicación) al pedido que entiende la función. */
export function armarPedido(d, v = null) {
  const extra = [].concat(d.extra || []);
  return {
    marca: String(d.marca || '').trim(), modelo: String(d.modelo || '').trim(), version: String(d.version || '').trim(),
    anio: Number(String(d.anio || '').replace(/\D/g, '')), uso: d.uso || 'particular', cp: String(d.cp || '').replace(/\D/g, ''),
    gnc: extra.includes('gnc'), cero_km: extra.includes('0km'),
    agencia: v && UUID.test(v.agencia) ? v.agencia : null, auto: v && UUID.test(v.id) ? v.id : null,
  };
}

/** Lo mismo que revisa la función, para avisar antes de salir a la red. Devuelve el problema o null. */
export function revisar(p, hoy = new Date()) {
  const y = hoy.getFullYear();
  if (!p.marca || !p.modelo) return 'Contanos la marca y el modelo';
  if (!(p.anio >= y - 30 && p.anio <= y + 1)) return `El año tiene que estar entre ${y - 30} y ${y + 1}`;
  if (!/^\d{4}$/.test(p.cp)) return 'El código postal son 4 números (Bell Ville es 2550)';
  return null;
}

/**
 * Vista previa: fuera de la web publicada (por ejemplo, la copia para probar que no puede salir a internet),
 * si la función no se alcanza, la página arma sola los mismos precios de prueba. En la web publicada, nunca:
 * ahí, sin conexión, se avisa y se ofrece pedir a los productores.
 */
export const VISTA_PREVIA = typeof location !== 'undefined' && !/(^|\.)github\.io$/i.test(location.hostname);
const cien = (n) => Math.round(n / 100) * 100;
/** Copia de simular() de supabase/functions/sancor-cotizar/logica.ts. Si cambia allá, cambiarla acá. */
export function simular(p, hoy = new Date()) {
  const edad = Math.max(0, hoy.getFullYear() - p.anio), suma = cien(28_000_000 * Math.max(0.35, 1 - edad * 0.06));
  const k = ({ particular: 1, trabajo: 1.15, aplicaciones: 1.35 }[p.uso] || 1) * (p.gnc ? 1.06 : 1);
  const rc = cien(26_000 * k), tc = cien(rc + suma * 0.0016 * k), tcg = cien(tc * 1.18), tr = cien(rc + suma * 0.0042 * k);
  const l = [
    { codigo: 'PRUEBA-RC', nombre: 'Responsabilidad civil', detalle: 'Daños a otras personas y a sus cosas. Es la obligatoria.', premio_mensual: rc, suma_asegurada: null, franquicia: null },
    { codigo: 'PRUEBA-TC', nombre: 'Terceros completo', detalle: 'Suma robo, incendio y destrucción total.', premio_mensual: tc, suma_asegurada: suma, franquicia: null },
    { codigo: 'PRUEBA-TCG', nombre: 'Terceros completo con granizo', detalle: 'Lo mismo, más granizo, cristales y cerraduras.', premio_mensual: tcg, suma_asegurada: suma, franquicia: null },
    { codigo: 'PRUEBA-TR', nombre: 'Todo riesgo con franquicia', detalle: 'Suma los choques tuyos. Una parte del arreglo la pagás vos.', premio_mensual: tr, suma_asegurada: suma, franquicia: cien(suma * 0.02) },
  ];
  return edad > 15 ? l.slice(0, 3) : l;
}

/** Le pide la cotización a una compañía. Siempre devuelve { coberturas, modo, aviso } o { error }, nunca revienta. */
export async function cotizar(p, f = fetch, previa = VISTA_PREVIA, c = COMPANIAS[0]) {
  try {
    const r = await f(direccion(c), { method: 'POST', headers: { 'content-type': 'application/json', apikey: NUBE.clave }, body: JSON.stringify(p) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(j.coberturas)) return { error: j.error || `${c.nombre} no contestó ahora.` };
    return { coberturas: j.coberturas, modo: j.modo, aviso: j.aviso || null, aseguradora: j.aseguradora || c.nombre, id: j.id || null };
  } catch {
    if (previa) return { coberturas: simular(p), modo: 'prueba', aseguradora: c.nombre, id: null, aviso: 'Vista previa: precios de prueba armados en el teléfono, sin hablar con las compañías.' };
    return { error: 'No hay conexión con la nube. Probá de nuevo o pedile la cotización a los productores.' };
  }
}

/** A cuál de nuestras tres coberturas se parece, para seguir con un productor. */
export const parecida = (nombre) => { const n = String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return n.includes('todo riesgo') ? 'tr' : n.includes('terceros') ? 'tc' : 'rc'; };

/** Les pide a todas las compañías a la vez. Devuelve una respuesta por compañía, con su nombre, en el mismo orden. */
export const cotizarTodas = (p, f = fetch, previa = VISTA_PREVIA, l = COMPANIAS) => Promise.all(l.map(async (c) => ({ compania: c, ...(await cotizar(p, f, previa, c)) })));
