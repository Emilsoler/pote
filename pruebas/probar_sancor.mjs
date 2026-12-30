// Prueba la cotización con Sancor sin red: la función de Supabase (con la base y Sancor simulados) y el módulo de la página.
// Correr desde la carpeta del repositorio:  node pruebas/probar_sancor.mjs
import assert from 'node:assert/strict';
const raiz = new URL('../', import.meta.url);
const L = await import(new URL('supabase/functions/sancor-cotizar/logica.ts', raiz));
const { atender } = await import(new URL('supabase/functions/sancor-cotizar/atender.ts', raiz));
const S = await import(new URL('supabase/functions/sancor-cotizar/sancor.ts', raiz));
let ok = 0; const bien = (t) => { ok++; console.log('✓', t); };

const auto = { marca: 'Fiat', modelo: 'Cronos', version: 'Drive 1.3', anio: 2022, uso: 'particular', cp: '2550', gnc: false, cero_km: false };
// 1. Revisar lo que llega
assert.equal(L.validar({ ...auto, marca: '' }).ok, false);
assert.equal(L.validar({ ...auto, anio: 1980 }).ok, false);
assert.equal(L.validar({ ...auto, cp: '255' }).ok, false);
assert.equal(L.validar({ ...auto, uso: 'carreras' }).ok, false);
const v = L.validar({ ...auto, agencia: 'no-es-uuid', marca: ' <b>Fiat</b> ' });
assert.ok(v.ok); assert.equal(v.pedido.agencia, null); assert.ok(!v.pedido.marca.includes('<'));
bien('validar rechaza datos malos y limpia los raros');
// 2. Modo
const llaves = { SANCOR_CLIENT_ID: 'id', SANCOR_CLIENT_SECRET: 'sec', SANCOR_WS_USER: 'u', SANCOR_WS_PASSWORD: 'p', SANCOR_BASE_URL: 'https://sancor.test/api/' };
assert.equal(L.modoDe({}), 'prueba'); assert.deepEqual(L.faltanSecretos({ SANCOR_CLIENT_ID: 'x' }).length, 4);
assert.equal(L.modoDe(llaves), 'real'); assert.equal(L.modoDe({ ...llaves, SANCOR_MODO: 'prueba' }), 'prueba');
bien('sin las cinco llaves queda en modo prueba');
// 3. Precios de prueba
const sim = L.simular(L.validar(auto).pedido, new Date('2026-12-30'));
assert.equal(sim.length, 4); assert.ok(sim.every((c) => c.codigo.startsWith('PRUEBA') && c.premio_mensual > 0));
assert.ok(sim[0].premio_mensual < sim[1].premio_mensual && sim[1].premio_mensual < sim[3].premio_mensual);
assert.equal(L.simular(L.validar({ ...auto, anio: 2005 }).pedido, new Date('2026-12-30')).length, 3);
const apps = L.simular(L.validar({ ...auto, uso: 'aplicaciones' }).pedido, new Date('2026-12-30'));
assert.ok(apps[0].premio_mensual > sim[0].premio_mensual);
bien('precios de prueba ordenados, marcados PRUEBA y más caros para aplicaciones');

// Base simulada (lo que haría Supabase)
function base({ yaHay = 0 } = {}) {
  const filas = [];
  const f = async (url, op = {}) => {
    const u = String(url);
    if (u.startsWith('https://sancor.test')) return sancor(u, op);
    assert.ok(u.startsWith('https://pote.test/rest/v1/cotizaciones_seguro'));
    assert.equal(op.headers.apikey, 'servicio');
    if (op.method === 'HEAD') return new Response(null, { headers: { 'content-range': `*/${yaHay}` } });
    const fila = JSON.parse(op.body); filas.push(fila); return new Response(JSON.stringify([{ id: 'c1' }]), { status: 201 });
  };
  let sancor = async () => { throw new Error('no debería llamar a Sancor'); };
  return { f, filas, conSancor: (h) => { sancor = h; } };
}
const env = { SUPABASE_URL: 'https://pote.test', SUPABASE_SERVICE_ROLE_KEY: 'servicio' };
const pedir = (cuerpo, metodo = 'POST', origen = 'https://emilsoler.github.io') => new Request('https://x/sancor-cotizar', { method: metodo, headers: { origin: origen, 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4, 9.9.9.9' }, body: metodo === 'POST' ? JSON.stringify(cuerpo) : undefined });

// 4. Atender en modo prueba
{ const b = base(); const r = await atender(pedir({ ...auto, agencia: '11111111-1111-1111-1111-111111111111' }), env, b.f); const j = await r.json();
  assert.equal(r.status, 200); assert.equal(j.modo, 'prueba'); assert.ok(j.aviso); assert.equal(j.coberturas.length, 4); assert.equal(j.id, 'c1');
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://emilsoler.github.io');
  assert.equal(b.filas[0].modo, 'prueba'); assert.equal(b.filas[0].agencia_id, '11111111-1111-1111-1111-111111111111'); assert.ok(/^[0-9a-f]{32}$/.test(b.filas[0].ip_hash));
  assert.ok(!JSON.stringify(b.filas[0]).includes('1.2.3.4')); bien('modo prueba: contesta, anota y no guarda la dirección'); }
{ const r = await atender(pedir(null, 'OPTIONS', 'https://otro.sitio'), env, base().f); assert.equal(r.status, 204); assert.notEqual(r.headers.get('access-control-allow-origin'), 'https://otro.sitio'); bien('otro sitio no queda habilitado'); }
{ const r = await atender(pedir({ ...auto, cp: 'x' }), env, base().f); assert.equal(r.status, 400); bien('pedido malo: 400 con explicación'); }
{ const r = await atender(pedir(auto), env, base({ yaHay: 20 }).f); assert.equal(r.status, 429); bien('frena después de 20 por hora'); }
{ const r = await atender(pedir(auto), {}, async () => { throw new Error('sin base'); }); assert.equal(r.status, 200); bien('sin base igual cotiza (prueba)'); }

// 5. Modo real con Sancor simulado
{ S.olvidarPase(); const b = base(); let pases = 0, cotis = 0;
  b.conSancor(async (u, op) => {
    assert.equal(op.headers['X-IBM-Client-Id'], 'id'); assert.equal(op.headers['X-IBM-Client-Secret'], 'sec');
    if (u === 'https://sancor.test/api/autenticacion/token') { pases++; return new Response(JSON.stringify({ access_token: `t${pases}`, expires_in: 600 })); }
    if (u === 'https://sancor.test/api/automotores/cotizacion') { cotis++; if (op.headers.authorization === 'Bearer t1') return new Response('', { status: 401 });
      return new Response(JSON.stringify({ coberturas: [{ codigo: 'B1', descripcion: 'Terceros completo', premioMensual: 51000, sumaAsegurada: 20000000 }, { codigo: 'X', descripcion: 'Sin precio' }] })); }
    throw new Error('dirección inesperada ' + u);
  });
  const r = await atender(pedir(auto), { ...env, ...llaves }, b.f); const j = await r.json();
  assert.equal(r.status, 200); assert.equal(j.modo, 'real'); assert.equal(j.aviso, null); assert.equal(j.coberturas.length, 1); assert.equal(j.coberturas[0].premio_mensual, 51000);
  assert.equal(pases, 2); assert.equal(cotis, 2); assert.equal(b.filas[0].modo, 'real'); bien('modo real: pide el pase, reintenta si venció y traduce las coberturas'); }
{ S.olvidarPase(); const b = base(); b.conSancor(async () => new Response('', { status: 500 }));
  const r = await atender(pedir(auto), { ...env, ...llaves }, b.f); const j = await r.json();
  assert.equal(r.status, 502); assert.equal(j.coberturas, undefined); assert.ok(b.filas[0].error); bien('si Sancor falla no inventa precios: 502 y queda anotado el error'); }

// 6. El módulo de la página
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const P = await import(new URL('docs/cotizaciones.js', raiz));
const pd = P.armarPedido({ marca: 'Fiat ', modelo: 'Cronos', anio: '2.022', uso: 'trabajo', cp: '2550', extra: ['gnc'] }, { id: '22222222-2222-2222-2222-222222222222', agencia: 'a1' });
assert.equal(pd.anio, 2022); assert.equal(pd.gnc, true); assert.equal(pd.cero_km, false); assert.equal(pd.agencia, null); assert.equal(pd.auto, '22222222-2222-2222-2222-222222222222');
assert.equal(P.revisar({ ...pd, cp: '25' }, new Date('2026-12-30')), 'El código postal son 4 números (Bell Ville es 2550)'); assert.equal(P.revisar(pd, new Date('2026-12-30')), null);
assert.equal(P.parecida('TODO RIESGO c/franquicia'), 'tr'); assert.equal(P.parecida('Terceros Completo Premium'), 'tc'); assert.equal(P.parecida('RC'), 'rc');
// La página contra la función de verdad (atender), sin red
const puente = async (url, op) => { assert.equal(url, P.FUNCION); return atender(new Request(url, { ...op, headers: { ...op.headers, origin: 'https://emilsoler.github.io' } }), {}, async () => { throw new Error(); }); };
const res = await P.cotizar(pd, puente); assert.equal(res.modo, 'prueba'); assert.equal(res.coberturas.length, 4);
assert.ok((await P.cotizar({ ...pd, cp: '' }, puente)).error); assert.ok((await P.cotizar(pd, async () => { throw new Error('sin red'); }, false)).error);
const pre = await P.cotizar(pd, async () => { throw new Error('bloqueado'); }, true); assert.equal(pre.modo, 'prueba'); assert.ok(pre.aviso.startsWith('Vista previa'));
assert.deepEqual(P.simular(pd, new Date('2026-12-30')), L.simular(L.validar(pd).pedido, new Date('2026-12-30'))); // la copia de la página da lo mismo que la función
const todas = await P.cotizarTodas(pd, puente, false); assert.equal(todas.length, P.COMPANIAS.length); assert.equal(todas[0].compania.id, 'sancor'); assert.equal(todas[0].coberturas.length, 4);
const dos = await P.cotizarTodas(pd, async () => { throw new Error('x'); }, false, [...P.COMPANIAS, { id: 'otra', nombre: 'Otra de prueba', funcion: 'otra-cotizar' }]); assert.equal(dos.length, 2); assert.ok(dos.every((r) => r.error));
bien('la página arma el pedido, entiende la respuesta y no revienta sin red; en la vista previa cotiza sola, igual que la función');
console.log(`\n${ok} pruebas bien`);
