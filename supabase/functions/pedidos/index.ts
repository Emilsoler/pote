// POTE · Pedidos del comprador sin cuenta.
// El comprador deja su nombre y su WhatsApp, y su teléfono se queda con una "llave" de cada pedido
// (como el ticket de la tintorería): con esa llave ve las respuestas, escribe, elige o cancela.
// En la base se guarda solo la huella de la llave, nunca la llave.
const URL_BASE = Deno.env.get('SUPABASE_URL') || '';
const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const ORIGENES = ['https://emilsoler.github.io', 'https://raw.githack.com', 'http://127.0.0.1:8080', 'http://localhost:8080'];
const TIPOS = ['consulta', 'visita', 'apartado', 'usado', 'credito', 'seguro', 'choque', 'turno', 'presupuesto', 'repuesto', 'auxilio', 'tramite'];
const ELIGE = ['usado', 'seguro', 'presupuesto'];

const cabeceras = (req: Request) => {
  const o = req.headers.get('origin') || '';
  return { ...(ORIGENES.includes(o) ? { 'access-control-allow-origin': o, vary: 'origin' } : {}), 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-max-age': '600' };
};
class Falla extends Error { constructor(m: string, public status = 400) { super(m); } }
const servicio = { apikey: SERVICIO, authorization: `Bearer ${SERVICIO}`, 'content-type': 'application/json', accept: 'application/json' };
async function rest(metodo: string, ruta: string, cuerpo?: unknown, extra: Record<string, string> = {}) {
  const r = await fetch(`${URL_BASE}/rest/v1/${ruta}`, { method: metodo, headers: { ...servicio, ...extra }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const t = await r.text();
  let j: any = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  return { ok: r.ok, status: r.status, j };
}
const esUuid = (x: unknown) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x ?? ''));
const texto = (x: unknown, tope = 300) => String(x ?? '').trim().slice(0, tope);
async function huella(s: string) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
function llaveNueva() { const b = crypto.getRandomValues(new Uint8Array(24)); return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); }
const COLS = 'id,tipo,para,elegido,auto_id,titulo,datos,turno,paso,cancelado,motivo,vence,cierra,extra,visto_por,creado,actualizado';

/** El pedido, si la llave es la suya. */
async function conLlave(id: unknown, llave: unknown) {
  if (!esUuid(id) || typeof llave !== 'string' || llave.length < 20) throw new Falla('Ese pedido no se encuentra.', 404);
  const r = await rest('GET', `pedidos?select=${COLS},llave_huella&id=eq.${id}`);
  const p = r.j?.[0];
  if (!p || p.llave_huella !== await huella(llave)) throw new Falla('Ese pedido no se encuentra.', 404);
  return p;
}
async function mensaje(pedido: string, t: string, de: string | null = null) {
  const r = await rest('POST', 'mensajes', { pedido_id: pedido, texto: t, de_negocio: de });
  if (!r.ok) throw new Falla('No se pudo mandar el mensaje. Probá de nuevo.', 502);
}

async function manejar(req: Request) {
  const p = await req.json().catch(() => { throw new Falla('El pedido no se pudo leer.'); });
  const accion = String(p?.accion || '');

  if (accion === 'crear') {
    const tipo = String(p.tipo || '');
    if (!TIPOS.includes(tipo)) throw new Falla('Ese tipo de pedido no existe.');
    const para = [...new Set((Array.isArray(p.para) ? p.para : []).filter(esUuid))].slice(0, 12) as string[];
    if (!para.length) throw new Falla('Falta a quién se lo mandás.');
    const neg = await rest('GET', `negocios?select=id&activo=is.true&id=in.(${para.join(',')})`);
    const ok = new Set((neg.j || []).map((x: any) => x.id)), destino = para.filter((x) => ok.has(x));
    if (!destino.length) throw new Falla('Ese negocio no está recibiendo pedidos ahora.');
    const nombre = texto(p.cliente?.nombre, 80), whatsapp = texto(p.cliente?.whatsapp, 30);
    if (!nombre) throw new Falla('Falta tu nombre.');
    // Freno contra el abuso: no más de 40 pedidos por minuto en toda la app.
    const ult = await rest('GET', `pedidos?select=id&creado=gt.${new Date(Date.now() - 60e3).toISOString()}&limit=41`);
    if ((ult.j || []).length > 40) throw new Falla('Hay muchos pedidos en este momento. Probá en un minuto.', 429);
    const datos = (Array.isArray(p.datos) ? p.datos : []).slice(0, 20).map((d: unknown) => (Array.isArray(d) ? [texto(d[0], 60), texto(d[1], 200)] : null)).filter((d: any) => d && d[0] && d[1]);
    const turno = p.turno && /^\d{4}-\d{2}-\d{2}$/.test(String(p.turno.dia)) && /^\d{2}:\d{2}$/.test(String(p.turno.hora)) ? { dia: p.turno.dia, hora: p.turno.hora } : null;
    const extra: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(p.extra && typeof p.extra === 'object' ? p.extra : {})) if (['precio', 'rep', 'encargo', 'hecho'].includes(k) && (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')) extra[k] = typeof v === 'string' ? texto(v, 80) : v;
    const cierra = Number(p.cierraHoras) > 0 && Number(p.cierraHoras) <= 168 ? new Date(Date.now() + Number(p.cierraHoras) * 36e5).toISOString() : null;
    const llave = llaveNueva();
    const fila = { tipo, para: destino, elegido: destino.length === 1 && !ELIGE.includes(tipo) ? destino[0] : null, auto_id: esUuid(p.auto_id) ? p.auto_id : null,
      titulo: texto(p.titulo, 160) || 'Pedido', datos, turno, cierra, extra, cliente_nombre: nombre, cliente_whatsapp: whatsapp || null, llave_huella: await huella(llave) };
    let r = await rest('POST', 'pedidos', fila, { prefer: 'return=representation' });
    if (!r.ok && fila.auto_id) r = await rest('POST', 'pedidos', { ...fila, auto_id: null }, { prefer: 'return=representation' }); // el auto puede ser de prueba
    if (!r.ok || !r.j?.[0]?.id) throw new Falla('No se pudo mandar el pedido. Probá de nuevo.', 502);
    const id = r.j[0].id, t = texto(p.texto, 1000);
    if (t) await mensaje(id, t);
    return { ok: true, id, llave, para: destino };
  }

  if (accion === 'mios') {
    const l = (Array.isArray(p.pedidos) ? p.pedidos : []).slice(0, 60).filter((x: any) => esUuid(x?.id) && typeof x?.llave === 'string');
    if (!l.length) return { pedidos: [] };
    const r = await rest('GET', `pedidos?select=${COLS},llave_huella,mensajes(id,de_negocio,texto,monto,creado)&id=in.(${l.map((x: any) => x.id).join(',')})`);
    if (!r.ok) throw new Falla('No se pudo leer. Probá de nuevo.', 502);
    const h = new Map<string, string>();
    for (const x of l) h.set(x.id, await huella(x.llave));
    return { pedidos: (r.j || []).filter((x: any) => h.get(x.id) === x.llave_huella).map(({ llave_huella: _, ...x }: any) => x) };
  }

  if (accion === 'escribir') {
    const x = await conLlave(p.id, p.llave), t = texto(p.texto, 1000);
    if (!t) throw new Falla('Escribí algo.');
    if (x.cancelado) throw new Falla('Este pedido está cerrado.');
    await mensaje(x.id, t);
    return { ok: true };
  }
  if (accion === 'elegir') {
    const x = await conLlave(p.id, p.llave);
    if (!esUuid(p.negocio) || !x.para.includes(p.negocio)) throw new Falla('Esa propuesta no es de este pedido.');
    if (x.cancelado) throw new Falla('Este pedido está cerrado.');
    const n = await rest('GET', `negocios?select=nombre&id=eq.${p.negocio}`);
    const r = await rest('PATCH', `pedidos?id=eq.${x.id}`, { elegido: p.negocio, paso: Math.max(2, x.paso) });
    if (!r.ok) throw new Falla('No se pudo guardar. Probá de nuevo.', 502);
    await mensaje(x.id, `Elegí la propuesta de ${n.j?.[0]?.nombre || 'este negocio'}.`);
    return { ok: true };
  }
  if (accion === 'cancelar') {
    const x = await conLlave(p.id, p.llave);
    if (!x.cancelado) { const r = await rest('PATCH', `pedidos?id=eq.${x.id}`, { cancelado: true, motivo: 'El cliente lo canceló' }); if (!r.ok) throw new Falla('No se pudo cancelar.', 502); }
    return { ok: true };
  }
  throw new Falla('No sé hacer eso.');
}

Deno.serve(async (req) => {
  const cors = cabeceras(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Solo POST' }), { status: 405, headers: { ...cors, 'content-type': 'application/json' } });
  try {
    return new Response(JSON.stringify(await manejar(req)), { headers: { ...cors, 'content-type': 'application/json' } });
  } catch (e) {
    const f = e instanceof Falla ? e : new Falla('Algo falló. Probá de nuevo en un momento.', 500);
    if (!(e instanceof Falla)) console.error(e);
    return new Response(JSON.stringify({ error: f.message }), { status: f.status, headers: { ...cors, 'content-type': 'application/json' } });
  }
});
