// Formatos y piezas que comparten la web y los paneles.
export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const pesos = (n) => '$\u00a0' + Math.round(Number(n) || 0).toLocaleString('es-AR');
export const num = (n) => Number(n).toLocaleString('es-AR');
export const porc = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + '\u00a0%';
export const numero = (t) => { const d = String(t ?? '').replace(/\D/g, ''); return d ? Number(d) : null; };
export const decimal = (t) => { const n = Number(String(t ?? '').trim().replace(',', '.')); return String(t ?? '').trim() && Number.isFinite(n) ? n : null; };
export const plano = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const slug = (t) => plano(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
export const cuando = (f) => new Date(f).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
export const RUBROS = { hatchback: 'Hatchback', sedan: 'Sedán', suv: 'SUV', pickup: 'Pickup', utilitario: 'Utilitario', moto: 'Moto', maquinaria: 'Maquinaria' };
export const VARIOS = { hatchback: 'los hatchbacks', sedan: 'los sedanes', suv: 'las SUV', pickup: 'las pickups', utilitario: 'los utilitarios', moto: 'las motos', maquinaria: 'las máquinas' };
export const nombreDe = (v) => [v.marca, v.modelo, v.version].filter(Boolean).join(' ');
export const precioDe = (v) => (v.precio ? pesos(v.precio) : 'Consultar precio');

/** Número para wa.me: a uno de 10 cifras (característica + número) le faltan el país y el 9 de celular. */
export function whats(t) {
  const d = String(t ?? '').replace(/\D/g, '').replace(/^0+/, '');
  return d.length === 10 ? '549' + d : d;
}
export const enlaceWa = (tel, texto) => `https://wa.me/${tel ? whats(tel) : ''}?text=${encodeURIComponent(texto)}`;

const PINTURA = { blanco: '#E9ECEF', negro: '#2A2E36', gris: '#8C939E', plata: '#B9BEC6', rojo: '#B3261E', azul: '#2B4C8C', cobre: '#A85A32', verde: '#2F6B3C', amarillo: '#D9A21B' };
const rueda = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#15171B"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="#AEB4BD"/><circle cx="${x}" cy="${y}" r="${r * .48}" fill="#4B515B"/><circle cx="${x}" cy="${y}" r="${r * .16}" fill="#D5D9DF"/>`;
/** Dibujo de perfil para el vehículo que todavía no tiene fotos. */
export function dibujo(v) {
  const p = PINTURA[Object.keys(PINTURA).find((k) => plano(v.color).includes(k))] || '#8C939E';
  const vid = '#24313F', luz = '#FFFFFF';
  const piso = '<ellipse cx="200" cy="176" rx="172" ry="9" fill="#000" opacity=".28"/>';
  const chapa = (d, bajo) => `<path d="${d}" fill="${p}"/><path d="${bajo}" fill="#000" opacity=".2"/>`;
  let f;
  if (v.rubro === 'moto') f = `${rueda(98, 138, 37)}${rueda(302, 138, 37)}
    <path d="M98 138 L158 118 L226 128 L268 70 L302 138" fill="none" stroke="#6B7280" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M170 106h58l-10 38h-44z" fill="#3A404A"/><path d="M262 58l24-8" stroke="#22252B" stroke-width="8" stroke-linecap="round"/>
    <path d="M172 92c18-28 66-30 88-10l-8 26-72 6z" fill="${p}"/><path d="M84 84c22-10 62-8 92 6l-6 16c-32-6-60-8-86-12z" fill="#22252B"/>
    <path d="M180 88c18-14 44-16 62-8" stroke="${luz}" stroke-width="4" opacity=".45" fill="none" stroke-linecap="round"/><path d="M96 150h92" stroke="#B9BEC6" stroke-width="9" stroke-linecap="round"/><circle cx="276" cy="78" r="11" fill="#FFE9B0"/>`;
  else if (v.rubro === 'maquinaria') f = `<path d="M96 30h104l12 66H88z" fill="${vid}"/><path d="M88 24h118v10H88z" fill="${p}"/><path d="M150 34v62" stroke="${p}" stroke-width="6"/>
    ${chapa('M84 94h132l112-6c14 0 20 8 20 20v32H84z', 'M84 120h264v20H84z')}<path d="M296 88V44" stroke="#3A404A" stroke-width="8" stroke-linecap="round"/><path d="M240 104h84M240 114h84" stroke="#000" opacity=".3" stroke-width="4"/>${rueda(120, 122, 54)}${rueda(312, 144, 32)}`;
  else {
    const pick = v.rubro === 'pickup';
    f = pick ? `${chapa('M22 92l122-4 32-42c5-7 12-10 21-10h62c10 0 17 4 23 12l28 36 52 9c14 3 20 12 20 24v28c0 6-4 9-10 9H30c-6 0-9-3-9-9z', 'M20 126h362v19c0 6-4 9-10 9H30c-6 0-9-3-9-9z')}
      <path d="M160 86l26-33c3-4 7-6 12-6h22v39zM230 47h28c6 0 10 2 14 7l24 32h-66z" fill="${vid}"/><path d="M225 48v98M148 90v56" stroke="#000" opacity=".3" stroke-width="2"/><path d="M26 96h118" stroke="${luz}" opacity=".5" stroke-width="3"/>`
      : `${chapa('M22 128c0-20 6-32 24-36l48-8 46-36c8-6 16-9 27-9h66c12 0 21 3 31 11l44 33 50 9c16 3 24 13 24 28v22c0 6-4 9-10 9H34c-8 0-12-4-12-12z', 'M21 124h361v18c0 6-4 9-10 9H34c-8 0-12-4-12-12z')}
      <path d="M112 84l36-28c6-5 12-7 20-7h26v36zM204 49h28c9 0 15 2 22 8l34 28h-84z" fill="${vid}"/><path d="M199 50v92M126 88l4 52" stroke="#000" opacity=".28" stroke-width="2"/><path d="M60 98l270-4" stroke="${luz}" opacity=".4" stroke-width="3" stroke-linecap="round"/>`;
    f += `<path d="M206 100h18M${pick ? 158 : 138} 100h18" stroke="#000" opacity=".45" stroke-width="4" stroke-linecap="round"/><path d="M366 104l16 6v10h-20z" fill="#FFE9B0"/><path d="M22 ${pick ? 100 : 106}h8v14h-9z" fill="#D8372C"/>${rueda(92, 148, 28)}${rueda(312, 148, 28)}`;
  }
  return `<svg class="dib" viewBox="0 0 400 190" role="img" aria-label="Ilustración de ${esc(nombreDe(v))}">${piso}${f}</svg>`;
}

export const CATEGORIAS = {
  seguros: { nombre: 'Seguros', accion: 'Cotizar seguro', frase: 'Asegurá tu auto' }, mecanica: { nombre: 'Mecánica', accion: 'Pedir turno', frase: 'Ir al mecánico' },
  service: { nombre: 'Service', accion: 'Sacar turno de service', frase: 'Hacer el service' }, repuestos: { nombre: 'Repuestos', accion: 'Consultar repuesto', frase: 'Comprar un repuesto' },
  lavadero: { nombre: 'Lavadero', accion: 'Sacar turno', frase: 'Lavar el auto' }, detail: { nombre: 'Car Detail', accion: 'Sacar turno', frase: 'Dejarlo impecable' },
  grua: { nombre: 'Grúa', accion: 'Pedir la grúa', frase: 'Llamar a la grúa' }, gomeria: { nombre: 'Gomería', accion: 'Consultar', frase: 'Cambiar cubiertas' }, gestoria: { nombre: 'Gestoría', accion: 'Consultar trámite', frase: 'Hacer la transferencia' },
};
