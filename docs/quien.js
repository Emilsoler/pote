// La puerta de los negocios. Nadie tiene que elegir quién es: la gente entra directo a la app,
// y cada negocio con su cuenta (agencia, comercio, la Mutual o el administrador) entra directo a su panel.
import { ruta, cabeza, campo, vacio, esc, icono, E, D, guardar } from './base.js';
import { MUTUAL } from './datos.js';
import { miNegocio, recibeEnNube } from './enlace.js';
import { soyAdmin, sesion, perfil, debeCambiarClave } from './cuenta.js';

if (!document.querySelector('link[data-quien]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="quien.css?v=2" data-quien>');

// Un negocio que ya entró con su cuenta en este teléfono: al abrir POTE va directo a su panel.
if (!location.hash.slice(1) && sesion() && !debeCambiarClave() && (miNegocio() || soyAdmin())) {
  E.sombrero = soyAdmin() ? 'pote' : miNegocio(); guardar(); history.replaceState(null, '', '#panel');
}

/** Paneles de ejemplo: los comercios inventados, para mirar cómo es cada panel sin cuenta. */
const EJEMPLOS = [['Talleres', ['mecanica', 'service']], ['Lavaderos', ['lavadero', 'detail']], ['Casas de repuestos', ['repuestos']], ['Seguros', ['seguros']], ['Grúas, gomerías y gestorías', ['grua', 'gomeria', 'gestoria']]];
function ejemplos() {
  const g = EJEMPLOS.map(([t, c]) => [t, D.comercios.filter((x) => c.includes(x.categoria) && !recibeEnNube(x.id))]).filter(([, l]) => l.length);
  if (!g.length) return '';
  return `<details class="ejemplos"><summary>${icono('ver')} Ver un panel de ejemplo</summary><p class="nota">Comercios inventados, para mirar cómo es el panel. Se abren sin cuenta y lo que hagas queda en este teléfono.</p>${g.map(([t, l]) => `<h3>${t}</h3><div class="tipos envuelve">${l.map((c) => `<button data-a="ponerse" data-id="${c.id}">${esc(c.nombre)}</button>`).join('')}</div>`).join('')}</details>`;
}
const clave = (t, name, auto) => campo(t, name, { tipo: 'password', req: 1, auto, tope: 72 });
/** La página de los negocios: entrar con la cuenta y, más abajo, los paneles de ejemplo. */
function puerta() {
  if (sesion() && perfil() && debeCambiarClave()) return `<div class="ancho">${vacio('Primero elegí tu contraseña.', 'clave', 'Elegir')}</div>`;
  const mio = miNegocio() && (miNegocio() === 'mutual' ? MUTUAL : D.todasAgencias.find((a) => a.id === miNegocio()) || D.todosComercios.find((c) => c.id === miNegocio())), admin = soyAdmin();
  const adentro = mio || admin ? `<button class="franja menta" data-a="ponerse" data-id="${admin ? 'pote' : mio.id}">${icono('entra')}<span><b>Ya entraste como ${esc(admin ? 'administrador de POTE' : mio.nombre)}</b><small>Ir a tu panel</small></span>${icono('sigue')}</button>` : '';
  return `${cabeza({ t: 'Tu negocio en POTE', p: 'Para agencias, comercios y la Mutual. Entrá con el mail y la contraseña que te dio POTE y vas directo a tu panel.', tono: 'noche', volver: ['', 'Inicio'] })}<div class="ancho angosto">${adentro || `<form class="form" data-f="ingresar">${campo('Mail', 'email', { tipo: 'email', req: 1, auto: 'username', tope: 200 })}${clave('Contraseña', 'clave', 'current-password')}<button class="boton">${icono('entra')} Entrar a mi panel</button></form><p class="nota">¿Te olvidaste la contraseña? Pedile una nueva a POTE. ¿Todavía no tenés cuenta? El administrador de POTE te da de alta.</p>`}${ejemplos()}</div>`;
}
ruta('trabajar', '', puerta);
ruta('ingresar', '', puerta);
// Por si alguien guardó una dirección de la vista previa anterior.
ruta('soy', '', puerta);
ruta('mi-pote', 'pedidos', () => `<div class="ancho">${vacio('Lo que pediste está en Mis pedidos.', 'pedidos', 'Ver mis pedidos')}</div>`);
