// Cotizar con Sancor desde POTE: arma el pedido y se lo manda a la función «sancor-cotizar» de Supabase,
// que es la que tiene las llaves. Acá no hay ninguna clave secreta: el repositorio es público.
// Sin DOM, para poder probarlo con node (pruebas/probar_sancor.mjs).
import { NUBE } from './nube.js';

export const FUNCION = `${NUBE.url}/functions/v1/sancor-cotizar`;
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

/** Pide la cotización. Siempre devuelve { coberturas, modo, aviso } o { error }, nunca revienta. */
export async function cotizar(p, f = fetch) {
  try {
    const r = await f(FUNCION, { method: 'POST', headers: { 'content-type': 'application/json', apikey: NUBE.clave }, body: JSON.stringify(p) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(j.coberturas)) return { error: j.error || 'No pudimos cotizar ahora. Pedile la cotización a los productores.' };
    return { coberturas: j.coberturas, modo: j.modo, aviso: j.aviso || null, aseguradora: j.aseguradora || 'Sancor Seguros', id: j.id || null };
  } catch {
    return { error: 'No hay conexión con la nube. Probá de nuevo o pedile la cotización a los productores.' };
  }
}

/** A cuál de nuestras tres coberturas se parece, para seguir con un productor. */
export const parecida = (nombre) => { const n = String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return n.includes('todo riesgo') ? 'tr' : n.includes('terceros') ? 'tc' : 'rc'; };
