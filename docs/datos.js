// La memoria de POTE: agencias, autos y condiciones de la Mutual salen de la nube (Supabase), iguales para todos;
// lo demás (pedidos, favoritos, comercios) todavía es de prueba y queda en este teléfono (localStorage).
import { datosDemo } from './demo.js';
import { slug, plano } from './util.js';
import { traerDeLaNube } from './nube.js';

const nube = await traerDeLaNube(), demo = datosDemo(slug, true);
/** true si los autos vienen de la base de datos compartida. */
export const EN_LA_NUBE = !!nube;
const semilla = nube ? { ...demo, agencias: nube.agencias, vehiculos: nube.vehiculos, comercios: [...(nube.comercios || []), ...demo.comercios], financiacion: nube.financiacion || demo.financiacion } : demo;
const CLAVE = nube ? 'pote-nube1' : 'pote3';
const nuevoId = (l) => l + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const ahora = () => new Date().toISOString();

// ── Pedidos: todo lo que alguien pide pasa por acá, sea una visita, un seguro o un turno ──
export const TIPOS = {
  consulta: { n: 'Consulta', i: 'mensaje', tono: 'violeta', pasos: ['Enviada', 'Respondida'] },
  visita: { n: 'Visita', i: 'agenda', tono: 'violeta', pasos: ['Pedida', 'Confirmada', 'Hecha'] },
  apartado: { n: 'Apartado', i: 'sena', tono: 'violeta', pasos: ['Pedido', 'Apartado', 'Cerrado'] },
  usado: { n: 'Tu usado', i: 'usado', tono: 'violeta', pasos: ['Enviado', 'Con ofertas', 'Oferta elegida'], elige: 1 },
  credito: { n: 'Crédito', i: 'cuotas', tono: 'menta', pasos: ['Enviado', 'En evaluación', 'Aprobado', 'Auto entregado'] },
  seguro: { n: 'Seguro', i: 'seguros', tono: 'lila', pasos: ['Enviado', 'Cotizado', 'Elegido', 'Póliza lista'], elige: 1 },
  choque: { n: 'Choque', i: 'sirena', tono: 'lila', pasos: ['Avisado', 'Denuncia cargada', 'En trámite', 'Resuelto'] },
  turno: { n: 'Turno', i: 'service', tono: 'pino', pasos: ['Pedido', 'Confirmado', 'En el taller', 'Listo'] },
  presupuesto: { n: 'Presupuesto', i: 'recibo', tono: 'pino', pasos: ['Enviado', 'Con respuestas', 'Elegido', 'Listo'], elige: 1 },
  repuesto: { n: 'Repuesto', i: 'repuestos', tono: 'coral', pasos: ['Pedido', 'Confirmado', 'Entregado'] },
  auxilio: { n: 'Auxilio', i: 'salvavidas', tono: 'pino', pasos: ['Pedido', 'En camino', 'Resuelto'] },
  encuentro: { n: 'Te lo ofrecen', i: 'chispa', tono: 'violeta', pasos: ['Te escribieron', 'En contacto', 'Cerrado'] },
  tramite: { n: 'Trámite', i: 'gestoria', tono: 'noche', pasos: ['Pedido', 'Papeles completos', 'En el Registro', 'Terminado'] },
};
const hace = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const enDias = (d) => { const x = new Date(Date.now() + d * 864e5); if (x.getDay() === 0) x.setDate(x.getDate() + 1); return isoDia(x); };
export const isoDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Pedidos de clientes inventados, para que los paneles no arranquen vacíos. */
const deOtros = () => [
  ['visita', ['a1'], 'Ver la Toyota Hilux 2021', 'Marcela Ejemplo', 3, [['Quiere probarla', 'Sí']], '¿Puedo ir con mi mecánico?', { vid: 'v0', turno: { dia: enDias(4), hora: '10:00' } }],
  ['consulta', ['a2'], 'Fiat Cronos 2022', 'Jorge Ejemplo', 7, [], '¿Aceptan una moto en parte de pago?', { vid: 'v1' }],
  ['usado', ['a0', 'a1', 'a2', 'a3'], 'VW Gol Trend 2014', 'Lucía Ejemplo', 20, [['Kilómetros', '120.000'], ['Estado', 'Bueno'], ['Lo quiere', 'Entregar en parte de pago']], 'Tiene la distribución recién hecha.', {}],
  ['credito', ['mutual'], 'Peugeot 208 2023', 'Pedro Ejemplo', 26, [['Pide', '$ 11.050.000'], ['Cuotas', '24'], ['Asociado', 'Sí'], ['Trabajo', 'Relación de dependencia']], '', { vid: 'v3' }],
  ['seguro', ['k0', 'k6'], 'Renault Duster 2022', 'Ana Ejemplo', 5, [['Cobertura', 'Terceros completo'], ['Uso', 'Particular'], ['Duerme', 'En cochera']], '', {}],
  ['turno', ['k1'], 'Ruido al frenar', 'Raúl Ejemplo', 9, [['Auto', 'Ford Ka 2017']], 'Chilla adelante, del lado derecho.', { turno: { dia: enDias(5), hora: '09:00' } }],
  ['presupuesto', ['k3'], 'Óptica derecha', 'Sofía Ejemplo', 11, [['Auto', 'Chevrolet Onix 2019']], 'Original o alternativa, me da igual.', {}],
  ['tramite', ['k5'], 'Transferencia de un auto usado', 'Tomás Ejemplo', 30, [['Auto', 'Toyota Corolla 2018'], ['Es', 'Quien compra']], '', {}],
].filter(([, para, , , , , , mas]) => !nube || (!mas.vid && para.every((x) => !/^a\d$/.test(x)))).map(([tipo, para, titulo, nombre, h, datos, texto, mas], i) => ({ id: 'ej' + i, tipo, para, titulo, datos, paso: 0, t: hace(h), hilo: texto ? [{ de: 'yo', t: hace(h), texto }] : [], sinVer: [...para], cliente: { nombre }, mio: false, elegido: para.length === 1 ? para[0] : null, ...mas }));

/** Gente inventada que busca auto. */
const buscan = () => [['Hilux', '', 48000000, 2019, 0, 0, 'Martín Ejemplo', 2], ['', 'suv', 32000000, 2020, 1, 1, 'Carla Ejemplo', 5], ['208', '', 25000000, 2021, 1, 0, 'Nicolás Ejemplo', 9], ['Cronos', '', 18500000, 2021, 2, 1, 'Paula Ejemplo', 14], ['Ranger', 'pickup', 40000000, 2018, 0, 1, 'Hugo Ejemplo', 20], ['Kangoo', '', 11000000, 2012, 0, 0, 'Diego Ejemplo', 26], ['Gol Trend', '', 16000000, 2015, 1, 0, 'Micaela Ejemplo', 31], ['Corolla', 'sedan', 24000000, 2017, 1, 2, 'Sergio Ejemplo', 44], ['EcoSport', 'suv', 17000000, 2014, 2, 1, 'Valeria Ejemplo', 50], ['Gol Trend', '', 14000000, 2013, 0, 2, 'Julián Ejemplo', 61]]
  .map(([q, tipo, tope, anio, f, c, nombre, h], i) => ({ id: 'bu' + i, q, tipo, tope, anio, forma: ['De contado', 'En cuotas', 'Entrego mi usado'][f], cuando: ['Esta semana', 'Este mes', 'Estoy mirando'][c], cliente: { nombre }, t: hace(h), mia: false, vistos: [] }));

const vacio = () => ({ busquedas: buscan(), yo: { nombre: '', whatsapp: '' }, favs: [], vistas: [], comparar: [], autos: [], pedidos: deOtros(), marcas: {}, nuevos: [], cambios: {}, comercios: [], agencias: [], ocultos: [], condiciones: null, sombrero: null, vistos: [], pasados: [], compra: null, guia: null, opiniones: {}, fichas: {}, favPrecio: {}, bajas: {}, visitas: {} });
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const E = { ...vacio(), ...(leer(CLAVE) || { favs: leer('pote2.guardados') || [], vistas: leer('pote2.vistas') || [] }) };
// Los avisos de la versión anterior pasan a ser búsquedas.
for (const w of E.avisos || []) E.busquedas.unshift({ id: w.id, q: w.f.q || '', tipo: w.f.tipo || '', tope: Number(String(w.f.tope || '').replace(/\D/g, '')) || null, anio: +w.f.anio || 0, forma: 'De contado', cuando: 'Este mes', cliente: { ...E.yo }, t: w.t, mia: true, vistos: [] });
delete E.avisos;
export function nuevaBusqueda(b) { const x = { id: nuevoId('bu'), t: ahora(), mia: true, vistos: [], cliente: { ...E.yo }, ...b }; E.busquedas.unshift(x); guardar(); return x; }
/** Guarda; devuelve false si el teléfono no tiene lugar o no deja. */
export function guardar() { rearmar(); try { localStorage.setItem(CLAVE, JSON.stringify(E)); return true; } catch { return false; } }
export function empezarDeNuevo() { const n = vacio(); for (const k of Object.keys(E)) delete E[k]; Object.assign(E, n); guardar(); }

// ── Agencias, autos y comercios ─────────────────────────────────────────────
const TONOS = ['violeta', 'pino', 'lila', 'menta', 'lila', 'menta', 'violeta', 'pino'];
export const GRUPOS = { seguros: { t: 'Asegurá tu auto', c: ['seguros'], tono: 'lila' }, arreglo: { t: 'Arreglá y cuidá tu auto', c: ['mecanica', 'service'], tono: 'pino' }, repuestos: { t: 'Casas de repuestos', c: ['repuestos'], tono: 'coral' }, gomerias: { t: 'Servicio de grúa y gomerías', c: ['grua', 'gomeria'], tono: 'ama' }, lavado: { t: 'Lavaderos y Car Detail', c: ['lavadero', 'detail'], tono: 'agua' }, gestoria: { t: 'Los papeles, sin vueltas', c: ['gestoria'], tono: 'noche' } };
const grupoDe = (cat) => Object.values(GRUPOS).find((g) => g.c.includes(cat));
const sigla = (n) => n.split(/\s+/).filter((p) => !/^(del?|la|los|el)$/i.test(p)).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
// nube: el id de la Mutual en la base (si está, los créditos le llegan a su panel con su cuenta).
export const MUTUAL = { id: 'mutual', nombre: 'Mutual Bell', slug: 'mutual', tono: 'menta', sigla: 'MB', direccion: 'Bell Ville', horario: 'Lun a vie 8–13', nube: nube?.mutual?.id || null };
/** Lo que se manda a la nube cuando cambia un pedido (lo llena enlace.js). */
export const enlace = {};
export const D = { agencias: [], todasAgencias: [], vehiculos: [], todos: [], comercios: [], todosComercios: [], financiacion: null };
export function rearmar() {
  D.financiacion = { habilitada: true, ...semilla.financiacion, condiciones: { ...semilla.financiacion.condiciones, ...(E.condiciones || {}) } };
  if (E.condiciones?.apagada) D.financiacion.habilitada = false;
  D.todos = [...E.nuevos, ...semilla.vehiculos].map((v) => ({ ...v, ...(E.cambios[v.id] || {}) })).filter((v) => !v.borrado).map((v) => (E.bajas[v.id] ? { ...v, antes: E.bajas[v.id].antes, bajo: E.bajas[v.id].t } : v)).map((v) => (v.antes > v.precio ? v : { ...v, antes: 0 }));
  D.todasAgencias = [...semilla.agencias, ...E.agencias].map((a, i) => ({ ...a, ...E.fichas[a.id], tono: TONOS[i % 8], sigla: sigla(a.nombre), activa: a.activa !== false && !E.ocultos.includes(a.id) }));
  D.agencias = D.todasAgencias.filter((a) => a.activa);
  const act = new Set(D.agencias.map((a) => a.id));
  D.vehiculos = D.todos.filter((v) => v.estado !== 'vendido' && !v.pausado && act.has(v.agencia)).sort((a, b) => b.publicado.localeCompare(a.publicado));
  for (const a of D.todasAgencias) a.autos = D.vehiculos.filter((v) => v.agencia === a.id);
  D.todosComercios = [...semilla.comercios, ...E.comercios].map((c) => ({ ...c, ...E.fichas[c.id], tono: grupoDe(c.categoria).tono, sigla: sigla(c.nombre), activo: !E.ocultos.includes(c.id) }));
  D.comercios = D.todosComercios.filter((c) => c.activo);
}
rearmar();
export const auto = (id) => D.vehiculos.find((v) => v.id === id) || D.todos.find((v) => v.id === id);
export const agDe = (v) => D.todasAgencias.find((a) => a.id === v.agencia);
export const negocio = (id) => (id === 'mutual' ? MUTUAL : D.todasAgencias.find((a) => a.id === id) || D.todosComercios.find((c) => c.id === id));
export const deRubro = (...cats) => D.comercios.filter((c) => cats.includes(c.categoria));
export const publicar = (v) => { const id = nuevoId('n'); E.nuevos.unshift({ id, estado: 'disponible', pausado: false, publicado: ahora(), ...v }); return id; };
/** Cambia el precio y, si baja, recuerda cuánto salía: la gente ve la baja. */
export function cambiarPrecio(id, precio) { const v = auto(id); if (precio && v.precio && precio < v.precio) E.bajas[id] = { antes: v.precio, t: ahora() }; else delete E.bajas[id]; cambiarAuto(id, { precio, antes: 0 }); }
/** Apartar dura 48 horas desde que la agencia dice que sí; si nadie hace nada, el auto se libera solo. */
export function soltarVencidos() { let n = 0; for (const p of E.pedidos) if (p.tipo === 'apartado' && p.paso === 1 && !p.cancelado && p.vence && p.vence < ahora()) { p.cancelado = true; p.motivo = 'Se venció el apartado'; avisarA(p, 'yo'); (E.cambios[p.vid] ||= {}).estado = 'disponible'; n++; } if (n) guardar(); }
export const cambiarAuto = (id, c) => { E.cambios[id] = { ...(E.cambios[id] || {}), ...c }; guardar(); enNube.cambiar?.(id, c); };
/** Lo que se manda a la base cuando la agencia entró con su cuenta (lo llena sincro.js). */
export const enNube = { cambiar: null };
/** Un auto que la agencia acaba de publicar en la base: pasa a ser como los demás. */
export function deLaNube(v) { semilla.vehiculos.unshift(v); rearmar(); }
/** La base ya guardó estos datos del auto: dejan de ser un cambio de este teléfono. */
export function asentar(id, campos) { const v = semilla.vehiculos.find((x) => x.id === id), c = E.cambios[id]; if (!v || !c) return; for (const k of campos) { if (k in c) { v[k] = k === 'precio' ? c[k] || 0 : c[k]; delete c[k]; } } if (!Object.keys(c).filter((k) => k !== 'antes').length) delete E.cambios[id]; guardar(); }
export function quitarDeSemilla(id) { const i = semilla.vehiculos.findIndex((x) => x.id === id); if (i >= 0) semilla.vehiculos.splice(i, 1); delete E.cambios[id]; guardar(); }
export function asentarFicha(id, campos) { const a = semilla.agencias.find((x) => x.id === id), f = E.fichas[id]; if (!a) return; Object.assign(a, campos); if (f) { for (const k of Object.keys(campos)) delete f[k]; if (!Object.keys(f).length) delete E.fichas[id]; } guardar(); }
export const alta = (donde, x) => { const id = nuevoId(donde === 'agencias' ? 'b' : 'c'); E[donde].push({ id, slug: slug(x.nombre), activa: true, activo: true, ...x }); guardar(); return id; };

// ── Pedidos ─────────────────────────────────────────────────────────────────
export const misPedidos = () => E.pedidos.filter((p) => p.mio);
export const pedidosDe = (id) => E.pedidos.filter((p) => p.para.includes(id) && (!p.elegido || p.elegido === id || p.paso < 2));
export const pedido = (id) => E.pedidos.find((p) => p.id === id);
/** Los pasos de un pedido, con las palabras de quien lo hace: un lavadero no es un taller. */
export const pasosDe = (p) => { const l = TIPOS[p.tipo].pasos; return p.tipo === 'turno' && ['lavadero', 'detail'].includes(negocio(p.para[0])?.categoria) ? l.map((x) => (x === 'En el taller' ? 'En proceso' : x)) : l; };
export const terminado = (p) => p.cancelado || p.paso >= pasosDe(p).length - 1;
/** En qué está. Para el cliente, antes de la primera respuesta, se distingue «Enviado» de «Recibido» (el negocio ya lo abrió). */
export const estadoDe = (p) => (p.cancelado ? p.motivo || 'Cancelado' : p.mio && p.paso === 0 && p.vistoPor?.length && !p.hilo.some((m) => m.de !== 'yo') ? 'Recibido: ya lo vieron' : pasosDe(p)[p.paso]);
export function crearPedido({ tipo, para, titulo, datos = [], texto = '', ...mas }) {
  const p = { id: nuevoId('p'), tipo, para, titulo, datos: datos.filter((x) => x[1]), paso: 0, t: ahora(), hilo: texto ? [{ de: 'yo', t: ahora(), texto }] : [], sinVer: [...para], cliente: { ...E.yo }, mio: true, elegido: para.length === 1 ? para[0] : null, ...mas };
  E.pedidos.unshift(p); guardar(); enlace.creado?.(p); return p;
}
const avisarA = (p, ...q) => { p.sinVer = [...new Set([...p.sinVer, ...q])]; };
export function visto(p, quien) { if (p && quien !== 'yo') enlace.visto?.(p, quien); if (p?.sinVer.includes(quien)) { p.sinVer = p.sinVer.filter((x) => x !== quien); guardar(); } }
export function escribir(p, de, texto, mas = {}) {
  p.hilo.push({ de, t: ahora(), texto, ...mas });
  if (de === 'yo') { avisarA(p, ...(p.elegido ? [p.elegido] : p.para)); if (p.tipo === 'encuentro' && p.paso === 0) p.paso = 1; }
  else { avisarA(p, 'yo'); if (p.paso === 0 && (TIPOS[p.tipo].elige || p.tipo === 'consulta')) p.paso = 1; }
  guardar(); if (!mas.prueba) enlace.escrito?.(p, de, texto, mas);
}
export function elegir(p, id) { p.elegido = id; p.paso = Math.max(2, p.paso); p.hilo.push({ de: 'yo', t: ahora(), texto: `Elegí la propuesta de ${negocio(id).nombre}.` }); avisarA(p, id); cerrarSiToca(p); guardar(); enlace.elegido?.(p, id); }
export function avanzar(p) { p.paso = Math.min(p.paso + 1, pasosDe(p).length - 1); avisarA(p, 'yo'); if (p.tipo === 'apartado' && p.paso === 1) { p.vence = new Date(Date.now() + 48 * 36e5).toISOString(); cambiarAuto(p.vid, { estado: 'reservado' }); } cerrarSiToca(p); guardar(); enlace.movido?.(p); }
/** El negocio no puede tomarlo: si se pidió a varios, siguen los demás; si era el único, el pedido se cierra y el cliente se entera. */
export function rechazar(p, id) { const n = negocio(id).nombre; p.hilo.push({ de: id, t: ahora(), texto: 'Esta vez no lo podemos tomar. ¡Gracias por escribirnos!' }); if (p.para.length > 1 && !p.elegido) { p.para = p.para.filter((x) => x !== id); p.sinVer = p.sinVer.filter((x) => x !== id); if (p.para.length === 1 && !TIPOS[p.tipo].elige) p.elegido = p.para[0]; } else { if (p.tipo === 'apartado' && p.paso === 1) cambiarAuto(p.vid, { estado: 'disponible' }); p.cancelado = true; p.motivo = `${n} no lo puede tomar`; } avisarA(p, 'yo'); guardar(); enlace.dejado?.(p, id, n); }
export function cancelar(p) { if (p.tipo === 'apartado' && p.paso === 1) cambiarAuto(p.vid, { estado: 'disponible' }); p.cancelado = true; avisarA(p, ...p.para); guardar(); enlace.cancelado?.(p); }
/** La Mutual no aprueba el crédito: se cierra y el cliente se entera. */
export function noAprobar(p, quien) { p.motivo = 'No aprobado'; p.cancelado = true; escribir(p, quien, 'Esta vez no pudimos aprobarlo. Escribinos y vemos juntos otra opción.'); enlace.movido?.(p); }
export const montoDe = (p) => [...p.hilo].reverse().find((m) => m.monto && m.de === p.elegido)?.monto || 0;
/** Lo que se termina en un taller, una gestoría o un seguro queda en el historial del auto. */
function cerrarSiToca(p) {
  if (!terminado(p) || p.cancelado || p.anotado || !p.auto || !['turno', 'presupuesto', 'seguro', 'tramite', 'auxilio', 'repuesto'].includes(p.tipo)) return;
  const m = E.autos.find((a) => a.id === p.auto); if (!m) return;
  p.anotado = true; m.historial.unshift({ dia: isoDia(new Date()), que: p.titulo, donde: negocio(p.elegido)?.nombre || '', monto: montoDe(p), km: m.km });
  if (p.goma) m.goma = p.goma.n === 4 ? { medida: p.goma.medida, km: m.km || 0, dia: isoDia(new Date()) } : m.goma;
  if (p.hecho) (m.hecho ||= {})[p.hecho] = { km: m.km || 0, dia: isoDia(new Date()) };
}

// ── Opiniones: solo de quien terminó un pedido con ese comercio ──
export const opinar = (p, n, texto) => { E.opiniones[p.id] = { de: p.elegido || p.para[0], n, texto, t: ahora(), que: TIPOS[p.tipo].n, quien: (p.cliente.nombre || '').split(' ')[0] }; guardar(); };
export const opinionesDe = (id) => Object.values(E.opiniones).filter((o) => o.de === id).sort((a, b) => b.t.localeCompare(a.t));

// ── Quién mira qué ──
export function mirar(id) { E.vistos = [id, ...E.vistos.filter((x) => x !== id)].slice(0, 12); E.visitas[id] = (E.visitas[id] || 0) + 1; guardar(); }

// ── Mi auto ─────────────────────────────────────────────────────────────────
export const miAuto = (id) => E.autos.find((a) => a.id === id) || null;
export const nombreMio = (a) => `${a.marca} ${a.modelo} ${a.anio}`;
export function guardarMio(a) { if (a.id) Object.assign(miAuto(a.id), a); else { a.id = nuevoId('m'); a.historial = a.historial || []; E.autos.push(a); } guardar(); return a.id; }

// ── Horarios: de «Lun a vie 8:30–12:30 y 16–20 · Sáb 9–13» a turnos libres ──
const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'], FERIADOS = ['01-01', '03-24', '04-02', '05-01', '05-25', '06-20', '07-09', '12-08', '12-25'];
const minutos = (h) => { const [a, b = 0] = h.trim().split(':').map(Number); return a * 60 + b; };
const siempre = (h) => /24 ?h/i.test(h || '');
export function franjas(horario, fecha) {
  if (siempre(horario)) return [[0, 1440]];
  if (FERIADOS.includes(isoDia(fecha).slice(5))) return [];
  const d = fecha.getDay();
  for (const s of String(horario || '').split('·')) {
    const m = plano(s).trim().match(/^([a-z]{3})[a-z]*(?: a ([a-z]{3})[a-z]*)? (.+)$/); if (!m) continue;
    const de = DIAS.indexOf(m[1]), a = m[2] ? DIAS.indexOf(m[2]) : de;
    if (d >= de && d <= a) return m[3].split(' y ').map((r) => r.split(/[–-]/).map(minutos)).filter((r) => r.length === 2 && r[1] > r[0]);
  }
  return [];
}
export const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function turnos(n, cada = 60, dias = 14) {
  const hoy = new Date(), r = [], tomados = new Set(E.pedidos.filter((p) => p.turno && !p.cancelado && p.para.includes(n.id)).map((p) => p.turno.dia + p.turno.hora));
  for (let i = 0; i < dias; i++) {
    const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i), dia = isoDia(f), libres = [];
    for (const [a, b] of franjas(n.horario, f)) for (let m = a; m + cada <= b; m += cada) if ((i > 0 || m > hoy.getHours() * 60 + hoy.getMinutes() + 60) && !tomados.has(dia + hhmm(m))) libres.push(hhmm(m));
    if (libres.length) r.push({ dia, f, libres });
  }
  return r;
}
export function abierto(n) { if (siempre(n.horario)) return { si: true, t: 'Abierto las 24 horas' }; const h = new Date(), m = h.getHours() * 60 + h.getMinutes(), f = franjas(n.horario, h), en = f.find(([a, b]) => m >= a && m < b); if (en) return { si: true, t: `Abierto hasta las ${hhmm(en[1])}` }; const luego = f.find(([a]) => a > m); return { si: false, t: luego ? `Abre hoy a las ${hhmm(luego[0])}` : 'Cerrado ahora' }; }

soltarVencidos();
