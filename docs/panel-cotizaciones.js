// «Cotizaciones» en los paneles de la agencia y de la Mutual: el mismo botón que ve el comprador,
// a mano para cotizar el seguro del auto que se está vendiendo o financiando. No importa seguros.js
// (lo carga servicios.js con su versión) para no tener dos copias de la misma pantalla.
import { esc, icono, foto, uso, vacio, E, D, negocio } from './base.js';
import { pedidosDe } from './datos.js';
import { pesos } from './util.js';
import { negocioReal, base_ } from './cuenta.js';
import { COMPANIAS } from './cotizaciones.js';

const yo = () => E.sombrero, esAgencia = () => D.todasAgencias?.some((a) => a.id === yo());
/** Qué solapa suma cada panel. */
export const solapaCotizaciones = () => (esAgencia() || yo() === 'mutual' ? [['panel-cotizaciones', 'Cotizaciones']] : []);
const companias = () => COMPANIAS.map((c) => c.nombre).join(', ');
const fila = (v, extra = '') => `<li><a href="#cotizaciones-v-${esc(v.id)}"><span class="mini">${foto(v)}</span><span><b>${esc(v.marca)} ${esc(v.modelo)}</b><small>${uso(v)}${extra}</small></span><em>Cotizar ${icono('sigue')}</em></a></li>`;
const intro = (t) => `<p class="nota">${t} Por ahora cotiza ${esc(companias())}, con precios de prueba hasta que estén conectadas las llaves.</p>`;
const otro = '<a class="boton linea" href="#cotizaciones">Cotizar otro auto</a>';

/** Las últimas cotizaciones de los autos de esta agencia, si entró con su cuenta (las lee de la base). */
async function ultimas(agencia) {
  const caja = document.getElementById('cot-ultimas');
  if (!caja) return;
  try {
    const l = await base_(`cotizaciones_seguro?select=creada,modo,pedido,coberturas&agencia_id=eq.${agencia}&order=creada.desc&limit=10`);
    caja.innerHTML = l.length ? `<h2 class="tit">Las últimas que pidieron</h2><ul class="filas">${l.map((c) => { const p = c.pedido || {}, min = Math.min(...(c.coberturas || []).map((x) => x.premio_mensual).filter((n) => n > 0)); return `<li><div class="llave"><span><b>${esc(p.marca)} ${esc(p.modelo)} ${esc(p.anio)}</b><small>${new Date(c.creada).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${Number.isFinite(min) ? ` · desde ${pesos(min)} por mes` : ''}${c.modo === 'prueba' ? ' · de prueba' : ''}</small></span></div></li>`; }).join('')}</ul>` : '';
  } catch { caja.innerHTML = ''; }
}

export const VISTAS_COTIZACIONES = {
  cotizaciones: () => {
    if (esAgencia()) {
      const l = D.todos.filter((v) => v.agencia === yo() && v.estado !== 'vendido');
      if (negocioReal() === yo()) setTimeout(() => ultimas(yo()), 0);
      return `${intro('Cotizá el seguro de un auto tuyo y mandáselo al cliente por WhatsApp.')}${l.length ? `<ul class="filas">${l.map((v) => fila(v)).join('')}</ul>` : vacio('Cuando publiques autos, los cotizás desde acá.', 'panel-publicar', 'Publicar un auto')}${otro}<div id="cot-ultimas"></div>`;
    }
    if (yo() === 'mutual') {
      const l = pedidosDe('mutual').filter((p) => p.tipo === 'credito' && p.vid && !p.cancelado).map((p) => ({ p, v: D.todos.find((x) => x.id === p.vid) })).filter((x) => x.v);
      return `${intro('El auto queda prendado: cotizá el seguro del crédito y mandáselo al socio. Lo habitual es pedir al menos terceros completo.')}${l.length ? `<h2 class="tit">Autos de los créditos</h2><ul class="filas">${l.map(({ p, v }) => fila(v, ` · ${esc(p.cliente?.nombre || '')}`)).join('')}</ul>` : vacio('Cuando lleguen pedidos de crédito, sus autos aparecen acá.')}${otro}`;
    }
    return vacio('Esta parte es para agencias y la Mutual.', 'panel', 'Volver');
  },
};
export { negocio };
