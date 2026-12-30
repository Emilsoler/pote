// Lo que tiene cada casa de repuestos. Todo inventado; cada casa lo corrige desde su panel.
import { plano } from './util.js';
import { D } from './datos.js';

// clave: [nombre, otras formas de decirlo, precio de base, ¿sirve para todos?]
export const PIEZAS = {
  pastillas: ['Pastillas de freno delanteras', 'frenos', 42000], discos: ['Discos de freno, el par', 'frenos', 118000], bomba: ['Bomba de agua', 'refrigeracion temperatura', 64000], distribucion: ['Kit de distribución', 'correa tensor', 128000],
  embrague: ['Kit de embrague', 'placa disco ruleman', 265000], amortiguador: ['Amortiguadores delanteros, el par', 'suspension tren', 196000], optica: ['Óptica delantera', 'faro luz', 148000], espejo: ['Espejo exterior', 'retrovisor', 72000],
  aceite: ['Filtro de aceite', 'service', 9800], aire: ['Filtro de aire', 'service', 13500], bujias: ['Bujías, juego de 4', 'encendido', 34000], bobina: ['Bobina de encendido', 'falla', 68000], alternador: ['Alternador', 'carga electricidad', 310000], rotula: ['Rótula', 'tren delantero suspension', 27000], paragolpes: ['Paragolpes delantero', 'chapa', 175000], radiador: ['Radiador', 'temperatura refrigeracion', 156000],
  bateria: ['Batería de 65 Ah', 'arranque electricidad', 145000, 1], lubricante: ['Aceite 5W-30, bidón de 4 litros', 'motor service lubricante', 52000, 1], escobillas: ['Escobillas limpiaparabrisas, el par', 'goma lluvia', 18500, 1], lampara: ['Lámpara H7', 'foco luz faro', 7200, 1], refrigerante: ['Refrigerante, bidón de 5 litros', 'anticongelante agua', 21000, 1], liquido: ['Líquido de frenos DOT 4', 'freno', 8900, 1],
};
export const MODELOS = [['Volkswagen', 'Gol Trend', 1], ['Peugeot', '208', 1.12], ['Fiat', 'Cronos', .98], ['Chevrolet', 'Onix', 1.08], ['Renault', 'Kangoo', .96], ['Renault', 'Sandero', .97], ['Ford', 'Ka', .95], ['Ford', 'EcoSport', 1.2], ['Toyota', 'Corolla', 1.4], ['Toyota', 'Hilux', 1.75], ['Ford', 'Ranger', 1.7], ['Volkswagen', 'Amarok', 1.85]];
// Repuestos La Terminal (k3) arranca sin stock cargado: muestra que la casa puede trabajar solo con pedidos y consultas.
const CASAS = { k19: [.94, .7, 1], k20: [1, .65, 2], k21: [1.1, .72, 3] };
const memo = {};
function arma(id) {
  if (memo[id]) return memo[id]; const casa = CASAS[id]; if (!casa) return []; const [caro, hay, sal] = casa, l = []; let s = 77 + sal * 131; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) azar();
  for (const [k, [, , base, todos]] of Object.entries(PIEZAS)) for (const [i, m] of (todos ? [null] : MODELOS).entries()) { const va = azar(), v = azar(), u = azar(), o = azar(); const fijo = sal < 2 && (todos || i < 4); if (va > hay && !fijo) continue; if (sal === 2 && !todos && i < 8 && va > .3) continue; const orig = o > .62; l.push({ id: `x${l.length}`, k, m: m ? m[1] : '', c: orig ? 'Original' : 'Alternativo', p: Math.round(base * (m ? m[2] : 1) * caro * (orig ? 1.42 : 1) * (.9 + v * .2) / 100) * 100, n: u < .15 && !fijo ? 0 : 1 + Math.floor(u * 6) }); }
  return (memo[id] = l);
}
export const stockDe = (n) => n?.stock || arma(n?.id);
export const casas = () => D.comercios.filter((c) => c.categoria === 'repuestos');
export const nombreDe = (x) => x.t || PIEZAS[x.k][0];
const marcaDe = (m) => MODELOS.find((x) => x[1] === m)?.[0] || '';
export const paraQuien = (x) => (x.m ? `${marcaDe(x.m)} ${x.m}`.trim() : 'Sirve para todos');
const palabras = (t) => plano(t).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !/^(de|del|la|el|los|las|para|un|una|mi|con|por|auto|repuestos?|19\d\d|20\d\d)$/.test(w)).map((w) => (w.length > 3 ? w.replace(/(?<=[^aeiou])es$|s$/, '') : w));
const pajar = (x) => plano(`${nombreDe(x)} ${x.k ? PIEZAS[x.k][1] : ''} ${paraQuien(x)} ${x.c}`);
/** El modelo que se nombra en el texto, si está entre los que manejamos. */
export const modeloEn = (t) => MODELOS.find(([, m]) => plano(` ${t} `).replace(/[^a-z0-9]+/g, ' ').includes(` ${plano(m)} `))?.[1] || '';
export const hablaDePieza = (t) => { const m = plano(modeloEn(t)).split(' '), w = palabras(t).filter((x) => !m.includes(x)); return w.length > 0 && w.every((x) => x.length > 2) && Object.values(PIEZAS).some(([n, o]) => w.every((x) => plano(`${n} ${o}`).includes(x))); };
/** Qué casa lo tiene y a cuánto: primero lo que está en el estante, del más barato al más caro. */
export function halla(texto, { modelo = '', calidad = '', de = casas() } = {}) {
  const m = modeloEn(texto) || modelo, wm = plano(m).split(' '), w = palabras(texto).filter((x) => !wm.includes(x));
  return de.flatMap((n) => stockDe(n).map((x) => ({ x, n }))).filter(({ x }) => (!m || !x.m || plano(x.m) === plano(m)) && (!calidad || x.c === calidad) && w.every((q) => pajar(x).includes(q))).sort((a, b) => !a.x.n - !b.x.n || a.x.p - b.x.p);
}
