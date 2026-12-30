// POTE · Atiende cada pedido de cotización: revisa, frena abusos, cotiza (de prueba o con Sancor) y anota.
import { ASEGURADORA, huella, modoDe, simular, validar, type Cobertura, type Entorno } from './logica.ts';
import { cotizarSancor } from './sancor.ts';

/** Desde dónde se puede llamar: la web de POTE en GitHub Pages y la computadora de prueba. */
const ORIGENES = [/^https:\/\/emilsoler\.github\.io$/i, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const TOPE_POR_HORA = 20; // cotizaciones por hora desde un mismo lugar

const cabeceras = (origen: string | null) => ({
  'access-control-allow-origin': origen && ORIGENES.some((r) => r.test(origen)) ? origen : 'https://emilsoler.github.io',
  'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin', 'content-type': 'application/json; charset=utf-8',
});

export async function atender(req: Request, env: Entorno, f: typeof fetch = fetch): Promise<Response> {
  const h = cabeceras(req.headers.get('origin'));
  const responder = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: h });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return responder({ error: 'Usá POST.' }, 405);

  let cuerpo: unknown;
  try { cuerpo = await req.json(); } catch { return responder({ error: 'No entendí el pedido.' }, 400); }
  const v = validar(cuerpo);
  if (!v.ok) return responder({ error: v.error }, 400);
  const p = v.pedido;

  // La base: la dirección y la llave de servicio las pone Supabase solo; nunca salen de acá.
  const base = env.SUPABASE_URL, llave = env.SUPABASE_SERVICE_ROLE_KEY;
  const db = (ruta: string, op: RequestInit = {}) => f(`${base}/rest/v1/${ruta}`, { ...op, headers: { apikey: llave!, authorization: `Bearer ${llave}`, 'content-type': 'application/json', ...(op.headers || {}) } });
  const ip = (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'sin-ip').split(',')[0].trim();
  const marca = await huella(ip);

  if (base && llave) {
    try {
      const desde = new Date(Date.now() - 36e5).toISOString();
      const r = await db(`cotizaciones_seguro?select=id&ip_hash=eq.${marca}&creada=gte.${desde}`, { method: 'HEAD', headers: { prefer: 'count=exact' } });
      const n = Number(r.headers.get('content-range')?.split('/')[1]);
      if (n >= TOPE_POR_HORA) return responder({ error: 'Pediste muchas cotizaciones seguidas. Probá de nuevo en un rato.' }, 429);
    } catch { /* si la cuenta falla, cotizamos igual */ }
  }

  const modo = modoDe(env);
  let coberturas: Cobertura[] = [], error: string | null = null;
  if (modo === 'prueba') coberturas = simular(p);
  else {
    try { coberturas = await cotizarSancor(env, p, f); } catch (e) { error = e instanceof Error ? e.message : String(e); }
  }

  let id: string | null = null;
  if (base && llave) {
    const fila = (agencia: string | null, auto: string | null) => ({ aseguradora: 'sancor', modo, agencia_id: agencia, auto_id: auto, pedido: p, coberturas, error, ip_hash: marca });
    try {
      let r = await db('cotizaciones_seguro?select=id', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify(fila(p.agencia, p.auto)) });
      if (!r.ok && (p.agencia || p.auto)) r = await db('cotizaciones_seguro?select=id', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify(fila(null, null)) }); // la agencia o el auto ya no están
      if (r.ok) id = (await r.json())[0]?.id ?? null;
    } catch { /* anotar es lo de menos: la persona igual ve sus precios */ }
  }

  // Si Sancor falla, no inventamos precios: avisamos y la pantalla ofrece pedirle a los productores.
  if (error) return responder({ modo, aseguradora: ASEGURADORA, id, error: 'Sancor no contestó ahora. Pedile la cotización a los productores.' }, 502);
  return responder({ modo, aseguradora: ASEGURADORA, id, coberturas, aviso: modo === 'prueba' ? 'Precios de prueba, inventados: todavía no están las llaves de Sancor.' : null });
}
