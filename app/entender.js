// Entiende una búsqueda escrita como se habla: «SUV automática hasta 30 millones», «camioneta diésel desde 2018».
import { plano, num, pesos, RUBROS } from './util.js';

const TIPO = [['pickup', /\b(pick ?ups?|camionetas?|chatas?)\b/], ['suv', /\b(suvs?|todoterrenos?)\b/], ['sedan', /\b(sedan(es)?|baul grande)\b/], ['hatchback', /\b(hatch(back)?s?|autos? chicos?|chiquitos?)\b/], ['utilitario', /\b(utilitarios?|furgon(es)?|furgonetas?)\b/], ['moto', /\bmotos?\b/]];
const CIFRA = '\\$? ?(\\d[\\d.]*(?:,\\d+)?) ?(millones|millon|palos|palo|m\\b|mm\\b|mil\\b|k\\b)?';
const plata = (n, u) => { let x = Number(String(n).replace(/\./g, '').replace(',', '.')); if (/^(millon|millones|palo|palos|m|mm)$/.test(u || '')) x *= 1e6; else if (/^(mil|k)$/.test(u || '')) x *= 1e3; else if (x < 300) x *= 1e6; return x; };
/** Devuelve los filtros que entendió y lo que quedó como texto libre. */
export function entender(texto) {
  let t = ` ${plano(texto)} `; const r = {}, saca = (re, f) => { const m = t.match(re); if (m) { f(m); t = t.replace(re, ' '); } };
  saca(new RegExp(`(?:hasta|menos de|no mas de|maximo)? ?${CIFRA} ?(?:de )?(?:km|kms|kilometros)\\b`), (m) => { let k = Number(m[1].replace(/\./g, '')); if (/mil|k/.test(m[2] || '') || k < 1000) k *= 1000; r.km = num(k); });
  saca(new RegExp(`cuotas? (?:de )?(?:hasta|menos de|de)? ?${CIFRA}`), (m) => { const x = plata(m[1], m[2]); if (x >= 5e4) r.cuota = num(x < 1e6 || m[2] ? x : x >= 3e8 ? x / 1e3 : x); });
  saca(new RegExp(`(?:hasta|menos de|no mas de|maximo|por) ${CIFRA}`), (m) => { r.tope = num(plata(m[1], m[2])); });
  saca(/(?:hasta )?\$? ?(\d+(?:,\d+)?) ?(millones|palos)\b/, (m) => { r.tope = num(plata(m[1], m[2])); });
  saca(/(?:desde|modelo|del|año|ano|mas nuevo que|a partir de) ((?:19|20)\d\d)\b(?: en adelante)?/, (m) => { r.anio = m[1]; }); saca(/\b(20[1-3]\d|199\d)\b(?: en adelante| o mas)?/, (m) => { r.anio ||= m[1]; });
  saca(/\b(0 ?km|cero km|cero kilometros?|a estrenar)\b/, () => { r.km = '0'; });
  saca(/\bautomatic[oa]s?\b/, () => { r.caja = 'Automática'; }); saca(/\bmanual(es)?\b/, () => { r.caja = 'Manual'; });
  saca(/\b(diesel|gasoil|gasolero|gasolera)\b/, () => { r.comb = 'Diésel'; }); saca(/\b(gnc|a gas|con gas)\b/, () => { r.comb = 'GNC'; }); saca(/\b(nafta|naftero|naftera)\b/, () => { r.comb = 'Nafta'; });
  saca(/\b(en cuotas|financiad[oa]s?|con financiacion|que se financien?|a credito)\b/, () => { r.fin = true; });
  for (const [k, re] of TIPO) if (re.test(t)) { r.tipo = k; t = t.replace(re, ' '); break; }
  r.q = t.replace(/\b(un|una|unos|unas|quiero|busco|necesito|auto|autos|coche|usad[oa]s?|con|de|la|el|que|sea|y|en|para|algun|alguna|caja|barat[oa]s?|bell ville)\b/g, ' ').replace(/[^\p{L}\p{N}\- ]/gu, ' ').replace(/\s+/g, ' ').trim();
  return r;
}
/** Lo que entendió, en pastillas. */
export const entendido = (r) => [r.tipo && RUBROS[r.tipo], r.caja && `Caja ${r.caja.toLowerCase()}`, r.comb, r.tope && `Hasta $ ${r.tope}`, r.cuota && `Cuota hasta $ ${r.cuota}`, r.anio && `${r.anio} o más nuevo`, r.km && (r.km === '0' ? '0 km' : `Hasta ${r.km} km`), r.fin && 'Se financia'].filter(Boolean);
