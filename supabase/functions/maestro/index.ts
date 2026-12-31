// POTE · Panel máster: el administrador da de alta agencias y comercios, y les da su ingreso (también a la Mutual).
// Como en el cotizador de la Mutual: la contraseña provisoria la inventa el sistema, se muestra UNA vez
// y la agencia elige la suya al entrar. Nadie más la guarda ni la ve.
const URL_BASE = Deno.env.get('SUPABASE_URL') || '';
const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const ORIGENES = ['https://emilsoler.github.io', 'https://raw.githack.com', 'http://127.0.0.1:8080', 'http://localhost:8080'];

function clavePublica() {
  try { const c = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'); if (c.default) return String(c.default); } catch { /* formato viejo */ }
  return Deno.env.get('SUPABASE_ANON_KEY') || '';
}
const cabeceras = (req: Request) => {
  const o = req.headers.get('origin') || '';
  return { ...(ORIGENES.includes(o) ? { 'access-control-allow-origin': o, vary: 'origin' } : {}), 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-max-age': '600' };
};
class Falla extends Error { constructor(m: string, public status = 400) { super(m); } }
const servicio = { apikey: SERVICIO, authorization: `Bearer ${SERVICIO}`, 'content-type': 'application/json', accept: 'application/json' };

async function base(metodo: string, ruta: string, cuerpo?: unknown, extra: Record<string, string> = {}) {
  const r = await fetch(`${URL_BASE}${ruta}`, { method: metodo, headers: { ...servicio, ...extra }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const t = await r.text();
  let j: any = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  return { ok: r.ok, status: r.status, j };
}
const rest = (m: string, r: string, c?: unknown, x?: Record<string, string>) => base(m, `/rest/v1/${r}`, c, x);

function claveProvisoria(): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', tope = 256 - (256 % abc.length);
  let s = '';
  while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < tope && s.length < 12) s += abc[b % abc.length];
  return s;
}
const esUuid = (x: unknown) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x ?? ''));
const mailOk = (m: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) && m.length <= 200;
const texto = (x: unknown, tope = 300) => String(x ?? '').trim().slice(0, tope);
const slugDe = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'agencia';
async function huella(s: string) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }

async function usuario(jwt: string) {
  const r = await fetch(`${URL_BASE}/auth/v1/user`, { headers: { apikey: clavePublica(), authorization: `Bearer ${jwt}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return typeof u?.id === 'string' ? u.id : null;
}

/** Sube el logo (data URL PNG, JPG o WebP de hasta 1,5 MB) y devuelve su dirección pública. */
async function subirLogo(negocio: string, dataUrl: string) {
  const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Falla('El logo tiene que ser una imagen PNG, JPG o WebP.');
  const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  if (bytes.length > 1_500_000) throw new Falla('El logo es muy pesado. Probá con uno más chico.');
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1], ruta = `${negocio}/${Date.now()}.${ext}`;
  const r = await fetch(`${URL_BASE}/storage/v1/object/logos/${ruta}`, { method: 'POST', headers: { apikey: SERVICIO, authorization: `Bearer ${SERVICIO}`, 'content-type': `image/${m[1]}`, 'x-upsert': 'true' }, body: bytes });
  if (!r.ok) throw new Falla('No se pudo guardar el logo. Probá de nuevo.', 502);
  return `${URL_BASE}/storage/v1/object/public/logos/${ruta}`;
}

/** Crea la cuenta de la agencia con una contraseña provisoria y la ata al negocio. Devuelve la contraseña. */
const RUBROS = ['seguros', 'mecanica', 'service', 'repuestos', 'grua', 'gomeria', 'lavadero', 'detail', 'gestoria'];
const TIPOS_NEG = ['agencia', 'comercio', 'mutual'];
async function crearIngreso(negocio: string, email: string, nombre: string, tipo = 'agencia') {
  if (!mailOk(email)) throw new Falla('El mail no es válido.');
  const clave = claveProvisoria();
  const c = await base('POST', '/auth/v1/admin/users', { email, password: clave, email_confirm: true, user_metadata: { nombre } });
  if (c.status === 409 || c.status === 422) throw new Falla('Ya hay una cuenta con ese mail. Usá otro.', 409);
  if (!c.ok || !esUuid(c.j?.id)) throw new Falla('No se pudo crear el ingreso. Probá de nuevo en un momento.', 502);
  const p = await rest('PATCH', `perfiles?id=eq.${c.j.id}`, { tipo: TIPOS_NEG.includes(tipo) ? tipo : 'agencia', negocio_id: negocio, email, nombre, clave_temporal: true });
  if (!p.ok) { await base('DELETE', `/auth/v1/admin/users/${c.j.id}`); throw new Falla('No se pudo atar el ingreso a la agencia.', 502); }
  return clave;
}

function datosNegocio(x: any) {
  const d: Record<string, unknown> = {};
  for (const k of ['nombre', 'descripcion', 'direccion', 'horario', 'whatsapp', 'ciudad']) if (x[k] !== undefined) d[k] = texto(x[k], k === 'descripcion' ? 500 : 160);
  if (x.desde !== undefined) { const n = Math.trunc(Number(x.desde)); d.desde = n >= 1900 && n <= 2100 ? n : null; }
  if (x.activo !== undefined) d.activo = !!x.activo;
  return d;
}

async function manejar(req: Request, cors: Record<string, string>) {
  const p = await req.json().catch(() => { throw new Falla('El pedido no se pudo leer.'); });
  const accion = String(p?.accion || '');

  // La primera vez: el administrador crea su propia cuenta con el código de un solo uso.
  if (accion === 'primer_admin') {
    const email = texto(p.email, 200).toLowerCase(), clave = String(p.clave || ''), nombre = texto(p.nombre, 120);
    if (!mailOk(email)) throw new Falla('El mail no es válido.');
    if (clave.length < 10 || clave.length > 72) throw new Falla('La contraseña tiene que tener al menos 10 caracteres.');
    const cod = texto(p.codigo, 40).toUpperCase().replace(/[^A-Z0-9]/g, ''), h = await huella(cod.match(/.{1,4}/g)?.join('-') || ''); // con o sin guiones
    const u = await rest('POST', 'rpc/usar_codigo_alta', { p_huella: h });
    if (!u.ok || u.j !== true) throw new Falla('El código no sirve o ya se usó.', 403);
    const c = await base('POST', '/auth/v1/admin/users', { email, password: clave, email_confirm: true, user_metadata: { nombre } });
    if (!c.ok || !esUuid(c.j?.id)) { await rest('POST', 'rpc/devolver_codigo_alta', { p_huella: h }); throw new Falla(c.status === 422 || c.status === 409 ? 'Ya hay una cuenta con ese mail.' : 'No se pudo crear la cuenta.', 502); }
    await rest('PATCH', `perfiles?id=eq.${c.j.id}`, { tipo: 'admin', email, nombre });
    return { ok: true };
  }

  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const uid = jwt ? await usuario(jwt) : null;
  if (!uid) throw new Falla('Volvé a entrar con tu cuenta.', 401);
  const yo = await rest('GET', `perfiles?select=tipo,clave_temporal&id=eq.${uid}`);
  if (yo.j?.[0]?.tipo !== 'admin') throw new Falla('Esto es solo para el administrador de POTE.', 403);

  if (accion === 'agencias') {
    const [ags, cuentas, autos] = await Promise.all([
      rest('GET', 'negocios?select=id,slug,nombre,descripcion,direccion,horario,whatsapp,ciudad,desde,logo_url,plan,activo,creado&tipo=eq.agencia&order=creado'),
      rest('GET', 'perfiles?select=id,email,nombre,clave_temporal,negocio_id,creado&tipo=eq.agencia'),
      rest('GET', 'autos?select=agencia_id,estado,pausado'),
    ]);
    if (!ags.ok || !cuentas.ok || !autos.ok) throw new Falla('No se pudo leer la base. Probá de nuevo.', 502);
    return { agencias: ags.j.map((a: any) => ({ ...a,
      autos: autos.j.filter((v: any) => v.agencia_id === a.id && v.estado !== 'vendido' && !v.pausado).length,
      cuentas: cuentas.j.filter((c: any) => c.negocio_id === a.id).map((c: any) => ({ id: c.id, email: c.email, nombre: c.nombre, pendiente: c.clave_temporal })) })) };
  }
  if (accion === 'negocios') {
    const tipo = TIPOS_NEG.includes(String(p.tipo)) ? String(p.tipo) : null;
    const [ns, cuentas] = await Promise.all([
      rest('GET', `negocios?select=id,tipo,rubro,slug,nombre,descripcion,direccion,horario,whatsapp,ciudad,desde,logo_url,plan,activo,creado&order=creado${tipo ? `&tipo=eq.${tipo}` : ''}`),
      rest('GET', 'perfiles?select=id,email,nombre,clave_temporal,negocio_id,creado&negocio_id=not.is.null'),
    ]);
    if (!ns.ok || !cuentas.ok) throw new Falla('No se pudo leer la base. Probá de nuevo.', 502);
    return { negocios: ns.j.map((a: any) => ({ ...a, cuentas: cuentas.j.filter((c: any) => c.negocio_id === a.id).map((c: any) => ({ id: c.id, email: c.email, nombre: c.nombre, pendiente: c.clave_temporal })) })) };
  }
  if (accion === 'alta') {
    const d = datosNegocio(p);
    const tipo = p.tipo === 'comercio' ? 'comercio' : 'agencia', rubro = tipo === 'comercio' ? String(p.rubro || '') : null;
    if (tipo === 'comercio' && !RUBROS.includes(rubro as string)) throw new Falla('Elegí el rubro del comercio.');
    if (!d.nombre) throw new Falla(tipo === 'comercio' ? 'Falta el nombre del comercio.' : 'Falta el nombre de la agencia.');
    const email = texto(p.email, 200).toLowerCase();
    if (email && !mailOk(email)) throw new Falla('El mail no es válido.');
    let slug = slugDe(String(d.nombre));
    const hay = await rest('GET', `negocios?select=slug&slug=like.${encodeURIComponent(slug)}*`);
    if (hay.ok && hay.j.some((x: any) => x.slug === slug)) { let i = 2; while (hay.j.some((x: any) => x.slug === `${slug}-${i}`)) i++; slug = `${slug}-${i}`; }
    const n = await rest('POST', 'negocios', { tipo, rubro, plan: 'Prueba', ciudad: 'Bell Ville', ...d, slug }, { prefer: 'return=representation' });
    if (!n.ok || !n.j?.[0]?.id) throw new Falla(tipo === 'comercio' ? 'No se pudo dar de alta el comercio.' : 'No se pudo dar de alta la agencia.', 502);
    const id = n.j[0].id;
    if (p.logo) { const url = await subirLogo(id, p.logo); await rest('PATCH', `negocios?id=eq.${id}`, { logo_url: url }); }
    const clave = email ? await crearIngreso(id, email, String(d.nombre), tipo) : null;
    return { ok: true, id, email: email || null, clave };
  }
  if (accion === 'editar') {
    if (!esUuid(p.id)) throw new Falla('Falta la agencia.');
    const d = datosNegocio(p);
    if (d.nombre === '') throw new Falla('El nombre no puede quedar vacío.');
    if (p.logo) d.logo_url = await subirLogo(p.id, p.logo);
    if (Object.keys(d).length) { const r = await rest('PATCH', `negocios?id=eq.${p.id}`, d); if (!r.ok) throw new Falla('No se pudo guardar.', 502); }
    return { ok: true };
  }
  if (accion === 'ingreso') {
    if (!esUuid(p.negocio)) throw new Falla('Falta la agencia.');
    const n = await rest('GET', `negocios?select=nombre,tipo&id=eq.${p.negocio}`);
    if (!n.j?.[0]) throw new Falla('No encuentro ese negocio.', 404);
    const email = texto(p.email, 200).toLowerCase();
    return { ok: true, email, clave: await crearIngreso(p.negocio, email, n.j[0].nombre, n.j[0].tipo) };
  }
  if (accion === 'nueva_clave' || accion === 'quitar_ingreso') {
    if (!esUuid(p.usuario)) throw new Falla('Falta la cuenta.');
    const c = await rest('GET', `perfiles?select=email,tipo&id=eq.${p.usuario}`);
    if (!TIPOS_NEG.includes(c.j?.[0]?.tipo)) throw new Falla('Esa cuenta no es de un negocio.', 404);
    if (accion === 'quitar_ingreso') {
      const r = await base('DELETE', `/auth/v1/admin/users/${p.usuario}`);
      if (!r.ok) throw new Falla('No se pudo quitar el ingreso.', 502);
      return { ok: true };
    }
    const clave = claveProvisoria();
    const r = await base('PUT', `/auth/v1/admin/users/${p.usuario}`, { password: clave });
    if (!r.ok) throw new Falla('No se pudo cambiar la contraseña.', 502);
    await rest('PATCH', `perfiles?id=eq.${p.usuario}`, { clave_temporal: true });
    return { ok: true, email: c.j[0].email, clave };
  }
  throw new Falla('Pedido desconocido.');
}

Deno.serve(async (req) => {
  const cors = cabeceras(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const json = (c: unknown, s: number) => new Response(JSON.stringify(c), { status: s, headers: { ...cors, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (req.method !== 'POST') return json({ error: 'Solo POST.' }, 405);
  try { return json(await manejar(req, cors), 200); }
  catch (e) { const f = e instanceof Falla ? e : new Falla('Algo falló. Probá de nuevo en un momento.', 500); if (!(e instanceof Falla)) console.error(e); return json({ error: f.message }, f.status); }
});
