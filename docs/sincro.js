// Cuando una agencia entra con su cuenta, lo que hace en su panel va a la base de datos compartida:
// así todos los teléfonos ven el mismo auto, con el mismo precio. Sin cuenta, todo sigue quedando en este teléfono.
import { avisar } from './base.js';
import { EN_LA_NUBE, enNube, deLaNube, asentar, quitarDeSemilla, asentarFicha, auto } from './datos.js';
import { negocioReal, base_, subirFoto } from './cuenta.js';
import { autoDeFila } from './nube.js';

const esUuid = (x) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x || ''));
/** ¿Esta agencia es la que entró con su cuenta? Entonces sus cambios van a la base. */
export const enLaNube = (agencia) => EN_LA_NUBE && !!negocioReal() && agencia === negocioReal();
const COLUMNAS = ['precio', 'estado', 'pausado', 'puntos', 'km', 'comentario', 'color', 'version'];

enNube.cambiar = async (id, c) => {
  const v = auto(id);
  if (!v || !esUuid(id) || !enLaNube(v.agencia)) return;
  const d = {};
  for (const k of COLUMNAS) if (k in c) d[k] = k === 'precio' ? c.precio || null : c[k];
  if (!Object.keys(d).length) return;
  try { await base_(`autos?id=eq.${id}`, { metodo: 'PATCH', cuerpo: d }); asentar(id, Object.keys(d)); }
  catch (e) { avisar(`${e.message} El cambio quedó solo en este teléfono.`, true); }
};

/** Publica en la base, con las fotos. Devuelve el id nuevo del auto. */
export async function publicarEnNube(v, fotos) {
  const neg = negocioReal();
  const [fila] = await base_('autos', { metodo: 'POST', extra: { prefer: 'return=representation' }, cuerpo: {
    agencia_id: neg, rubro: v.rubro, marca: v.marca, modelo: v.modelo, version: v.version || null, anio: v.anio, km: Number.isFinite(v.km) ? v.km : null,
    color: v.color || null, combustible: v.combustible || null, caja: v.caja || null, precio: v.precio || null, comentario: v.comentario || null } });
  const filas = [];
  for (const [i, src] of fotos.entries()) {
    const blob = await (await fetch(src)).blob(), ruta = `${neg}/${fila.id}/${i + 1}-${Date.now().toString(36)}.jpg`;
    await subirFoto(ruta, blob);
    filas.push({ auto_id: fila.id, ruta, orden: i });
  }
  if (filas.length) await base_('fotos', { metodo: 'POST', cuerpo: filas });
  deLaNube(autoDeFila({ ...fila, fotos: filas, preguntas: [] }));
  return fila.id;
}
export async function borrarEnNube(id) { await base_(`autos?id=eq.${id}`, { metodo: 'DELETE' }); quitarDeSemilla(id); }
export async function fichaEnNube(campos) {
  const id = negocioReal();
  try { await base_(`negocios?id=eq.${id}`, { metodo: 'PATCH', cuerpo: campos }); asentarFicha(id, campos); return true; }
  catch (e) { avisar(`${e.message} Quedó solo en este teléfono.`, true); return false; }
}
