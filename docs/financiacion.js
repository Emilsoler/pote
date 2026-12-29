// La cuota orientativa: sale del precio que publica la agencia y de las condiciones que la Mutual comunicó.
import { simularCredito, montoMaximo, tasasDelCredito, tasaPara } from './credito.js';

/** Monto máximo a financiar de un vehículo, o null si no se financia (o no hay condiciones habilitadas). */
export function financia(v, fin, hoy = new Date().getFullYear()) {
  const c = fin?.condiciones;
  if (!fin?.habilitada || !c?.gastos || !v.precio || v.estado !== 'disponible') return null;
  if (!(c.rubros || []).includes(v.rubro) || v.anio < (Number(c.anio_minimo) || 0) || !(c.plazos || []).length) return null;
  const maximo = montoMaximo(v.precio, c), tasa = tasaPara(v.anio, c, hoy);
  return maximo && tasa >= 0 ? { maximo, minimo: Math.min(maximo, Number(c.monto_minimo) || 100000), paso: Number(c.redondeo) || 1000, plazos: c.plazos, tasa } : null;
}
export function cuotaDe(monto, cuotas, tasa, fin) {
  const s = simularCredito({ capital: monto, cuotas, g: fin.condiciones.gastos, tasa });
  return s && { cuota: s.cuota, total: s.totalCredito, ...tasasDelCredito(s) };
}
/** La cuota más baja: el máximo al plazo más largo. */
export function desde(v, fin) {
  const f = financia(v, fin);
  if (!f) return null;
  const n = Math.max(...f.plazos);
  return { n, monto: f.maximo, ...cuotaDe(f.maximo, n, f.tasa, fin) };
}

/** El plan más corto que entra en lo que la persona puede entregar y pagar por mes; null si no le alcanza. */
export function alcanza(v, entrega, mensual, fin) {
  if (!v.precio) return null;
  if (entrega >= v.precio) return { contado: true, entrega: v.precio };
  const f = financia(v, fin);
  if (!f) return null;
  const monto = Math.max(f.minimo, Math.ceil((v.precio - entrega) / f.paso) * f.paso);
  if (monto > f.maximo) return null;
  for (const n of [...f.plazos].sort((a, b) => a - b)) { const c = cuotaDe(monto, n, f.tasa, fin); if (c.cuota <= mensual) return { n, monto, entrega: v.precio - monto, ...c }; }
  return null;
}
/** Con esa cuota, cuánto habría que entregar por este vehículo; null si no se financia. */
export function entregaNecesaria(v, mensual, fin) {
  const f = financia(v, fin);
  if (!f) return null;
  const n = Math.max(...f.plazos);
  let lo = 0, hi = Math.floor(f.maximo / f.paso); // en pasos: el mayor monto cuya cuota entra
  while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (cuotaDe(m * f.paso, n, f.tasa, fin).cuota <= mensual) lo = m; else hi = m - 1; }
  return lo * f.paso >= f.minimo ? v.precio - lo * f.paso : v.precio;
}
