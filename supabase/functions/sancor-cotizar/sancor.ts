// POTE · La única parte que habla con Sancor de verdad. Todo lo de acá está A CONFIRMAR
// cuando tengamos la documentación del Portal de Desarrolladores (está detrás del login).
//
// Lo que ya sabemos por el mail de Sancor (29/12/2026):
//  - Las APIs se consumen por REST. La «Clave» de la app va en el encabezado X-IBM-Client-Id
//    (y el «Secreto», en X-IBM-Client-Secret, como en todo portal IBM API Connect).
//  - Antes de cotizar hay que pedir un «pase» (token) a Servicios de Autenticación
//    (GetAuthESB / TokenGenerator), con el usuario y la contraseña de WS del productor.
//  - El producto Automotores trae Cotización, Emisión y Siniestros. Acá usamos solo Cotización.
//
// Lo que falta saber (por eso hay TODO): las direcciones exactas, qué campos pide la cotización
// (seguramente el código InfoAuto del auto y la localidad) y cómo vienen las coberturas.
import type { Cobertura, Entorno, Pedido } from './logica.ts';

/** Direcciones dentro de SANCOR_BASE_URL. Se pueden cambiar con un secreto, sin tocar el código. */
const RUTAS = { token: '/autenticacion/token', cotizar: '/automotores/cotizacion' }; // TODO: confirmar en el portal

type Config = { base: string; clave: string; secreto: string; usuario: string; contrasena: string; rutaToken: string; rutaCotizar: string };
export const configDe = (env: Entorno): Config => ({
  base: String(env.SANCOR_BASE_URL).replace(/\/+$/, ''), clave: env.SANCOR_CLIENT_ID!, secreto: env.SANCOR_CLIENT_SECRET!,
  usuario: env.SANCOR_WS_USER!, contrasena: env.SANCOR_WS_PASSWORD!,
  rutaToken: env.SANCOR_RUTA_TOKEN || RUTAS.token, rutaCotizar: env.SANCOR_RUTA_COTIZAR || RUTAS.cotizar,
});
const llaves = (c: Config) => ({ 'X-IBM-Client-Id': c.clave, 'X-IBM-Client-Secret': c.secreto, accept: 'application/json', 'content-type': 'application/json' });

/** El pase dura un rato: lo guardamos en memoria para no pedir uno en cada cotización. */
let pase: { token: string; vence: number } | null = null;
export const olvidarPase = () => { pase = null; };

async function pedirPase(c: Config, f: typeof fetch): Promise<string> {
  if (pase && pase.vence > Date.now() + 30_000) return pase.token;
  // TODO: confirmar nombres de campos (¿usuario/password? ¿grant_type?) y la forma de la respuesta.
  const r = await f(c.base + c.rutaToken, { method: 'POST', headers: llaves(c), body: JSON.stringify({ usuario: c.usuario, password: c.contrasena }) });
  if (!r.ok) throw new Error(`Sancor no dio el pase (${r.status})`);
  const j = await r.json() as Record<string, unknown>;
  const token = String(j.access_token ?? j.token ?? '');
  if (!token) throw new Error('Sancor respondió sin pase');
  pase = { token, vence: Date.now() + (Number(j.expires_in) || 300) * 1000 };
  return token;
}

/** Nuestro pedido, con las palabras de Sancor. TODO: rehacer con el detalle real de la API. */
export const aSancor = (p: Pedido) => ({
  vehiculo: { marca: p.marca, modelo: p.modelo, version: p.version, anio: p.anio, codigoInfoAuto: p.codia, ceroKm: p.cero_km, gnc: p.gnc },
  uso: p.uso, codigoPostal: p.cp,
});

/** Las coberturas de Sancor, con nuestras palabras. TODO: ajustar a la respuesta real. */
export function deSancor(j: unknown): Cobertura[] {
  const d = (j ?? {}) as Record<string, unknown>;
  const l = (Array.isArray(d) ? d : d.coberturas ?? d.planes ?? d.cotizaciones ?? []) as Record<string, unknown>[];
  const n = (x: unknown) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
  return l.map((c) => ({
    codigo: String(c.codigo ?? c.codigoCobertura ?? ''), nombre: String(c.descripcion ?? c.nombre ?? 'Cobertura'), detalle: String(c.detalle ?? ''),
    premio_mensual: n(c.premioMensual ?? c.premio ?? c.cuota) ?? 0, suma_asegurada: n(c.sumaAsegurada), franquicia: n(c.franquicia),
  })).filter((c) => c.premio_mensual > 0);
}

export async function cotizarSancor(env: Entorno, p: Pedido, f: typeof fetch = fetch): Promise<Cobertura[]> {
  const c = configDe(env);
  const pedir = async () => f(c.base + c.rutaCotizar, { method: 'POST', headers: { ...llaves(c), authorization: `Bearer ${await pedirPase(c, f)}` }, body: JSON.stringify(aSancor(p)) });
  let r = await pedir();
  if (r.status === 401) { olvidarPase(); r = await pedir(); } // el pase venció antes de tiempo: uno nuevo y de nuevo
  if (!r.ok) throw new Error(`Sancor no cotizó (${r.status})`);
  const l = deSancor(await r.json());
  if (!l.length) throw new Error('Sancor no devolvió coberturas para ese auto');
  return l;
}
