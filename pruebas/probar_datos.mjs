// Prueba la capa de datos de POTE en node: dos "celulares" (dos cargas separadas) con la nube simulada.
import fs from 'fs';
const mock = '/tmp/mock', app = process.argv[2], caida = process.argv[3] === 'caida';
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => delete mem[k] };
globalThis.fetch = async (url, opt) => {
  if (caida) throw new Error('sin red');
  if (!opt?.headers?.apikey) throw new Error('falta la clave');
  const t = new URL(url).pathname.split('/').pop();
  return { ok: true, json: async () => JSON.parse(fs.readFileSync(`${mock}/${t}.json`, 'utf8')) };
};
const d = await import(`${app}/datos.js?${Math.random()}`);
const { D, EN_LA_NUBE, E } = d;
console.log('en la nube:', EN_LA_NUBE);
console.log('agencias:', D.agencias.map((a) => `${a.nombre} (${a.autos.length} autos, logo ${a.logo || '-'})`).join(', '));
console.log('autos visibles:', D.vehiculos.length, '| con baja de precio:', D.vehiculos.filter((v) => v.antes).length, '| con fotos:', D.vehiculos.filter((v) => v.fotos.length).length);
console.log('financiación habilitada:', D.financiacion.habilitada, 'pct', D.financiacion.condiciones.pct_financiable);
console.log('pedidos de ejemplo que quedan:', E.pedidos.map((p) => p.tipo + '→' + p.para.join('/')).join(', '));
const v = D.vehiculos.find((x) => x.marca === 'Fiat' && x.modelo === 'Cronos' && x.anio === 2022);
console.log('ejemplo:', v.marca, v.modelo, v.anio, v.precio, d.agDe(v).nombre, v.fotos[0], v.preguntas.length, 'preguntas');
const { financia, desde } = await import(`${app}/financiacion.js`);
console.log('cuota desde:', JSON.stringify(desde(v, D.financiacion))?.slice(0, 120));
