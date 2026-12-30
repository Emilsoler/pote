// POTE · Cotizar seguros de autos con Sancor: las piezas que no hablan con nadie.
// Revisar lo que llega, armar precios de prueba y ver si ya están cargadas las llaves.
// No usa nada de Deno: así se puede probar con node (pruebas/probar_sancor.mjs).

export const ASEGURADORA = 'Sancor Seguros';
export const USOS = ['particular', 'trabajo', 'aplicaciones'] as const;
export type Uso = (typeof USOS)[number];

/** Lo que manda la pantalla de POTE. Nada de nombre, DNI ni teléfono: para cotizar no hace falta. */
export type Pedido = {
  marca: string; modelo: string; version: string; anio: number;
  uso: Uso; cp: string; gnc: boolean; cero_km: boolean;
  codia: string | null; // código InfoAuto del auto, si lo tenemos (Sancor seguramente lo pida)
  agencia: string | null; auto: string | null; // de qué publicación salió, para el panel de la agencia
};

/** Una cobertura con su precio, ya traducida a nuestras palabras (venga de Sancor o de la prueba). */
export type Cobertura = {
  codigo: string; nombre: string; detalle: string;
  premio_mensual: number; // lo que se paga por mes, en pesos
  suma_asegurada: number | null; franquicia: number | null;
};

/** Las llaves, en el orden en que se las pide. Viven solo en los secretos de Supabase. */
export const SECRETOS = ['SANCOR_CLIENT_ID', 'SANCOR_CLIENT_SECRET', 'SANCOR_WS_USER', 'SANCOR_WS_PASSWORD', 'SANCOR_BASE_URL'] as const;
export type Entorno = Record<string, string | undefined>;
export const faltanSecretos = (env: Entorno) => SECRETOS.filter((k) => !env[k]?.trim());
/** Mientras falte alguna llave (o si SANCOR_MODO=prueba), los precios son inventados y se dice así. */
export const modoDe = (env: Entorno): 'prueba' | 'real' => (faltanSecretos(env).length || env.SANCOR_MODO === 'prueba' ? 'prueba' : 'real');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texto = (x: unknown, tope = 60) => String(x ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, tope);

export function validar(x: unknown): { ok: true; pedido: Pedido } | { ok: false; error: string } {
  const d = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const marca = texto(d.marca), modelo = texto(d.modelo), version = texto(d.version, 90);
  const anio = Math.trunc(Number(d.anio)), este = new Date().getFullYear();
  const cp = String(d.cp ?? '').replace(/\D/g, '');
  const uso = String(d.uso ?? 'particular').toLowerCase() as Uso;
  if (!marca || !modelo) return { ok: false, error: 'Falta la marca o el modelo del auto.' };
  if (!(anio >= este - 30 && anio <= este + 1)) return { ok: false, error: `El año tiene que estar entre ${este - 30} y ${este + 1}.` };
  if (!/^\d{4}$/.test(cp)) return { ok: false, error: 'El código postal son 4 números (Bell Ville es 2550).' };
  if (!USOS.includes(uso)) return { ok: false, error: 'El uso tiene que ser particular, trabajo o aplicaciones.' };
  const id = (v: unknown) => (UUID.test(String(v ?? '')) ? String(v) : null);
  const codia = String(d.codia ?? '').replace(/\D/g, '').slice(0, 12) || null;
  return { ok: true, pedido: { marca, modelo, version, anio, uso, cp, gnc: d.gnc === true, cero_km: d.cero_km === true, codia, agencia: id(d.agencia), auto: id(d.auto) } };
}

const redondo = (n: number) => Math.round(n / 100) * 100;
/**
 * PRECIOS DE PRUEBA. No son de Sancor: son cuentas inventadas para ver la pantalla funcionando.
 * Se usan solo mientras faltan las llaves, y la respuesta dice modo «prueba».
 */
export function simular(p: Pedido, hoy = new Date()): Cobertura[] {
  const edad = Math.max(0, hoy.getFullYear() - p.anio);
  const suma = redondo(28_000_000 * Math.max(0.35, 1 - edad * 0.06)); // valor imaginario del auto
  const k = { particular: 1, trabajo: 1.15, aplicaciones: 1.35 }[p.uso] * (p.gnc ? 1.06 : 1);
  const rc = redondo(26_000 * k), tc = redondo(rc + suma * 0.0016 * k), tcg = redondo(tc * 1.18), tr = redondo(rc + suma * 0.0042 * k);
  const lista: Cobertura[] = [
    { codigo: 'PRUEBA-RC', nombre: 'Responsabilidad civil', detalle: 'Daños a otras personas y a sus cosas. Es la obligatoria.', premio_mensual: rc, suma_asegurada: null, franquicia: null },
    { codigo: 'PRUEBA-TC', nombre: 'Terceros completo', detalle: 'Suma robo, incendio y destrucción total.', premio_mensual: tc, suma_asegurada: suma, franquicia: null },
    { codigo: 'PRUEBA-TCG', nombre: 'Terceros completo con granizo', detalle: 'Lo mismo, más granizo, cristales y cerraduras.', premio_mensual: tcg, suma_asegurada: suma, franquicia: null },
    { codigo: 'PRUEBA-TR', nombre: 'Todo riesgo con franquicia', detalle: 'Suma los choques tuyos. Una parte del arreglo la pagás vos.', premio_mensual: tr, suma_asegurada: suma, franquicia: redondo(suma * 0.02) },
  ];
  return edad > 15 ? lista.slice(0, 3) : lista; // a los autos muy viejos no se les suele ofrecer todo riesgo
}

/** Huella del que pregunta, para frenar a quien cotiza sin parar. No guardamos la dirección, solo su huella. */
export async function huella(ip: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`pote-sancor:${ip}`));
  return [...new Uint8Array(b)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
}
