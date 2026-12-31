// La nube de POTE: lo que todos tienen que ver igual (agencias, autos y condiciones de la Mutual) se lee de la base
// de datos compartida en Supabase. La clave de acá es la «publicable»: como la dirección del local, no la llave de la caja.
// Si la nube no contesta, la app sigue con los datos de prueba de siempre.
import { token } from './cuenta.js';
export const NUBE = { url: 'https://mrztnswkhpsuowlxvxge.supabase.co', clave: 'sb_publishable_6rETCdQ2B6DHFh8SzSHQMw_lgqFftI1' };

async function pedir(tabla, consulta, t) {
  // Con la cuenta de una agencia, la base le devuelve también sus autos ocultos o vendidos.
  const r = await fetch(`${NUBE.url}/rest/v1/${tabla}?${consulta}`, { headers: { apikey: NUBE.clave, ...(t ? { authorization: `Bearer ${t}` } : {}) } });
  if (!r.ok) throw new Error(`${tabla}: ${r.status}`);
  return r.json();
}
/** Las fotos de prueba viven con la app (img/, logos/); las que suben las agencias, en el depósito «fotos». */
const archivo = (ruta) => (/^(https?:|img\/|logos\/)/.test(ruta) ? ruta : `${NUBE.url}/storage/v1/object/public/fotos/${ruta}`);

/** Una fila de la tabla «autos» (con sus fotos y preguntas), como la usa la app. */
export const autoDeFila = (v) => ({
  id: v.id, agencia: v.agencia_id, rubro: v.rubro, marca: v.marca, modelo: v.modelo, version: v.version || '', anio: v.anio, precio: Number(v.precio) || 0, km: v.km ?? 0,
  combustible: v.combustible || '', caja: v.caja || '', color: v.color || '', comentario: v.comentario || '',
  fotos: [...(v.fotos || [])].sort((x, y) => x.orden - y.orden).map((f) => archivo(f.ruta)),
  antes: Number(v.precio_anterior) || 0, bajo: v.bajo_en, visitas: v.visitas || 0, guardas: 0,
  preguntas: (v.preguntas || []).filter((p) => p.respuesta).map((p) => ({ q: p.texto, r: p.respuesta, t: p.respondida || p.creada })),
  puntos: v.puntos || [], estado: v.estado, pausado: v.pausado, publicado: v.publicado,
});
// Agencias, comercios y la Mutual: todos los negocios que reciben pedidos por la nube.
const NEGOCIOS = 'select=id,tipo,rubro,slug,nombre,ciudad,descripcion,direccion,horario,whatsapp,desde,logo_url,etiquetas,precios,activo,creado&order=creado';
const AUTOS = 'select=*,fotos(ruta,orden),preguntas(texto,respuesta,creada,respondida)&order=publicado.desc';
export async function traerDeLaNube() {
  try {
    const t = await token().catch(() => null);
    const [ags, autos, cond] = await Promise.all([
      t ? pedir('negocios', NEGOCIOS, t).catch(() => pedir('negocios', `${NEGOCIOS}&activo=is.true`)) : pedir('negocios', `${NEGOCIOS}&activo=is.true`),
      pedir('autos', AUTOS, t).catch(() => pedir('autos', AUTOS)), // si la sesión venció, como cualquiera
      pedir('condiciones_financiacion', 'select=habilitada,condiciones&id=eq.1'),
    ]);
    const agencias = ags.filter((a) => a.tipo === 'agencia').map((a) => ({ id: a.id, slug: a.slug, nombre: a.nombre, ciudad: a.ciudad || 'Bell Ville', descripcion: a.descripcion || '', direccion: a.direccion || '', horario: a.horario || '', whatsapp: a.whatsapp || '', desde: a.desde || null, logo: a.logo_url ? archivo(a.logo_url) + (a.logo_url.startsWith('logos/') ? '?v=6' : '') : null, activa: a.activo !== false, creada: a.creado }));
    const vehiculos = autos.map(autoDeFila);
    // Comercios de verdad (con su cuenta): se suman a los de prueba y reciben los pedidos en su panel.
    const comercios = ags.filter((a) => a.tipo === 'comercio' && a.activo !== false).map((a) => ({ id: a.id, slug: a.slug, nombre: a.nombre, categoria: a.rubro, descripcion: a.descripcion || '', direccion: a.direccion || '', horario: a.horario || 'Lun a vie 8:30–12:30 y 16–20', whatsapp: a.whatsapp || '', etiquetas: a.etiquetas || [], ...(a.precios ? { precios: a.precios } : {}), logo: a.logo_url ? archivo(a.logo_url) : null, activo: true, nube: true }));
    const mutual = ags.find((a) => a.tipo === 'mutual' && a.activo !== false);
    const f = cond[0];
    if (!agencias.some((a) => a.activa)) return null;
    return { agencias, vehiculos, comercios, mutual: mutual ? { id: mutual.id } : null, financiacion: f?.habilitada ? { habilitada: true, condiciones: f.condiciones } : null };
  } catch (e) {
    console.warn('POTE: no se pudo leer la nube; sigo con los datos de prueba.', e);
    return null;
  }
}
