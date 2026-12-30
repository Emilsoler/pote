// Maquinaria agrícola: tractores, cosechadoras, sembradoras, pulverizadoras e implementos, de los concesionarios de la zona.
// Es de prueba: los concesionarios, las máquinas, los precios y los servicios son inventados y viven solo en este archivo.
import { ruta, acciones, nav, avisar, cabeza, falta, filas, redondo, herramienta, esc, num, icono } from './base.js';
import { plural } from './util.js';

if (!document.querySelector('link[data-campo]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="campo.css?v=2" data-campo>');

// ── Datos inventados ───────────────────────────────────────────────────────
const CONCESIONARIOS = [
  { id: 'c1', slug: 'agro-los-alamos', nombre: 'Agro Los Álamos', tono: 'pino', direccion: 'Ruta 9 km 501', horario: 'Lunes a viernes de 8 a 18, sábados de 8 a 12', logo: '<path d="M25 96V70M50 96V58M75 96V70" stroke="currentColor" stroke-width="7"/><path d="M25 74c-12 0-15-14-10-28 3-9 7-20 10-30 3 10 7 21 10 30 5 14 2 28-10 28zM50 62c-14 0-17-17-12-33 3-10 8-22 12-29 4 7 9 19 12 29 5 16 2 33-12 33zM75 74c-12 0-15-14-10-28 3-9 7-20 10-30 3 10 7 21 10 30 5 14 2 28-10 28z" fill="currentColor"/>' },
  { id: 'c2', slug: 'el-surco', nombre: 'El Surco Maquinarias', tono: 'ama', direccion: 'Av. Italia 1450', horario: 'Lunes a viernes de 7:30 a 17:30', logo: '<path d="M22 44a28 28 0 0 1 56 0z" fill="currentColor"/><path d="M4 60h92M10 74h80M18 88h64" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>' },
  { id: 'c3', slug: 'tierra-negra', nombre: 'Tierra Negra Agro', tono: 'noche', direccion: 'Bv. Ascasubi 2210', horario: 'Lunes a sábado de 8 a 13 y de 15 a 19', logo: '<path d="M50 98V30" stroke="currentColor" stroke-width="6"/><path d="M50 4c8 8 8 18 0 26-8-8-8-18 0-26zM50 34c14-6 26-2 30 8-12 6-24 4-30-8zM50 34c-14-6-26-2-30 8 12 6 24 4 30-8zM50 54c14-6 26-2 30 8-12 6-24 4-30-8zM50 54c-14-6-26-2-30 8 12 6 24 4 30-8zM50 74c14-6 26-2 30 8-12 6-24 4-30-8zM50 74c-14-6-26-2-30 8 12 6 24 4 30-8z" fill="currentColor"/>' },
  { id: 'c4', slug: 'pampa-usados', nombre: 'Pampa Usados Agrícolas', tono: 'coral', direccion: 'Ruta 3 y acceso norte', horario: 'Lunes a viernes de 8 a 12 y de 14 a 18', logo: '<circle cx="50" cy="50" r="44" fill="currentColor"/><circle cx="50" cy="50" r="16" fill="var(--hueco,var(--f))"/><path d="M50 6v22M50 72v22M6 50h22M72 50h22M19 19l15 15M66 66l15 15M81 19 66 34M34 66 19 81" stroke="var(--hueco,var(--f))" stroke-width="7"/>' },
];
const TIPOS = { tractor: ['Tractores', 'Tractor'], cosechadora: ['Cosechadoras', 'Cosechadora'], sembradora: ['Sembradoras', 'Sembradora'], pulverizadora: ['Pulverizadoras', 'Pulverizadora'], implemento: ['Implementos', 'Implemento'] };
// horas: de motor (null si no tiene motor). det: lo propio de cada tipo de máquina.
const MAQUINAS = [
  { id: 'm1', c: 'c1', tipo: 'tractor', marca: 'John Deere', modelo: '6110J', anio: 2019, horas: 3200, hp: 110, usd: 78000, det: [['Tracción', 'Doble'], ['Cabina', 'Con aire'], ['Rodado', '18.4 R38 traseras']], txt: 'Service al día en el concesionario. Cubiertas al 70 %.' },
  { id: 'm2', c: 'c4', tipo: 'tractor', marca: 'Pauny', modelo: '280', anio: 2015, horas: 6500, hp: 180, usd: 52000, det: [['Tracción', 'Doble'], ['Cabina', 'Con aire'], ['Rodado', 'Duales traseras']], txt: 'Motor reparado a las 5.800 horas, con factura.' },
  { id: 'm3', c: 'c3', tipo: 'tractor', marca: 'New Holland', modelo: 'T7.215', anio: 2022, horas: 1100, hp: 215, usd: 135000, det: [['Tracción', 'Doble'], ['Cabina', 'Con aire y piloto automático'], ['Toma de fuerza', '540 y 1000 vueltas']], txt: 'Un solo dueño. Con monitor y antena para piloto automático.' },
  { id: 'm4', c: 'c2', tipo: 'tractor', marca: 'Case IH', modelo: 'Farmall 100A', anio: 2026, horas: 0, hp: 100, usd: 69000, det: [['Tracción', 'Doble'], ['Cabina', 'Sin cabina'], ['Garantía', '2 años de fábrica']], txt: 'Nuevo, entrega inmediata.' },
  { id: 'm5', c: 'c3', tipo: 'cosechadora', marca: 'New Holland', modelo: 'CR 5.85', anio: 2016, horas: 4100, hp: 380, usd: 145000, det: [['Horas de trilla', '2.900'], ['Plataforma', 'Draper de 35 pies'], ['Cabezal maicero', '12 surcos a 52,5 cm']], txt: 'Hizo la última campaña completa. Monitor de rinde.' },
  { id: 'm6', c: 'c1', tipo: 'cosechadora', marca: 'John Deere', modelo: 'S760', anio: 2020, horas: 2300, hp: 420, usd: 320000, det: [['Horas de trilla', '1.600'], ['Plataforma', 'Flexible de 35 pies'], ['Agricultura de precisión', 'Sí']], txt: 'Con mantenimiento oficial y carro para la plataforma.' },
  { id: 'm7', c: 'c4', tipo: 'cosechadora', marca: 'Vassalli', modelo: 'AX 7500', anio: 2014, horas: 5600, hp: 330, usd: 88000, det: [['Horas de trilla', '4.000'], ['Plataforma', 'De 30 pies'], ['Cabezal maicero', 'No incluido']], txt: 'Lista para trabajar. Se entrega revisada.' },
  { id: 'm8', c: 'c2', tipo: 'sembradora', marca: 'Agrometal', modelo: 'TX Mega', anio: 2021, horas: null, usd: 48000, det: [['Surcos', '16 a 52,5 cm'], ['Siembra', 'Directa, grano grueso'], ['Fertilización', 'Sí, a la línea']], txt: 'Con dosificación variable y monitor de siembra.' },
  { id: 'm9', c: 'c1', tipo: 'sembradora', marca: 'Crucianelli', modelo: 'Pionera III', anio: 2019, horas: null, usd: 39000, det: [['Surcos', '22 a 35 cm'], ['Siembra', 'Directa, grano fino y grueso'], ['Fertilización', 'Sí']], txt: 'Cuchillas cambiadas en 2025.' },
  { id: 'm10', c: 'c2', tipo: 'pulverizadora', marca: 'Pla', modelo: 'MAP II 3250', anio: 2019, horas: 2400, hp: 175, usd: 95000, det: [['Tipo', 'Autopropulsada'], ['Botalón', '28 metros'], ['Tanque', '3.250 litros']], txt: 'Con corte por sección y banderillero satelital.' },
  { id: 'm11', c: 'c3', tipo: 'pulverizadora', marca: 'Metalfor', modelo: 'Multiple 3200', anio: 2026, horas: 0, hp: 180, usd: 128000, det: [['Tipo', 'Autopropulsada'], ['Botalón', '30 metros'], ['Tanque', '3.200 litros']], txt: 'Nueva, con garantía de fábrica.' },
  { id: 'm12', c: 'c4', tipo: 'implemento', marca: 'Cestari', modelo: 'Tolva autodescargable', anio: 2020, horas: null, usd: 18000, det: [['Capacidad', '22 toneladas'], ['Rodado', 'Duales'], ['Sinfín', 'Hidráulico']], txt: 'Lona nueva.' },
  { id: 'm13', c: 'c1', tipo: 'implemento', marca: 'Richiger', modelo: 'Embolsadora R-1000', anio: 2018, horas: null, usd: 14000, det: [['Bolsas', 'De 9 y 10 pies'], ['Freno', 'Hidráulico']], txt: 'Poco uso: dos campañas.' },
  { id: 'm14', c: 'c2', tipo: 'implemento', marca: 'Baldan', modelo: 'Rastra de discos', anio: 2026, horas: null, usd: 9500, det: [['Discos', '36 de 26 pulgadas'], ['Ancho de labor', '4,5 metros']], txt: 'Nueva.' },
];
const SERVICIOS = [
  ['Taller Agro Motor', 'Taller de maquinaria. Va al campo con el camión taller', 'mecanica', 'pino'],
  ['Hidráulica del Sur', 'Mangueras, bombas y cilindros hidráulicos', 'engranaje', 'noche'],
  ['Agro Repuestos Centro', 'Repuestos para tractores, cosechadoras y sembradoras', 'repuestos', 'coral'],
  ['Gomería Agrícola La Ruta', 'Cubiertas agrícolas y auxilio en el campo', 'gomeria', 'ama'],
  ['Traslados El Carretón', 'Traslado de maquinaria en carretón', 'camion', 'lila'],
];

// ── Ayudas ─────────────────────────────────────────────────────────────────
const conc = (id) => CONCESIONARIOS.find((c) => c.id === id);
const maquina = (id) => MAQUINAS.find((m) => m.id === id);
const nueva = (m) => m.horas === 0 || (m.horas == null && m.anio >= new Date().getFullYear());
const dolares = (n) => `US$ ${num(n)}`;
const uso = (m) => `${m.anio} · ${nueva(m) ? 'Nueva' : m.horas == null ? 'Usada' : `${num(m.horas)} horas`}${m.hp ? ` · ${m.hp} HP` : ''}`;
const logoC = (c) => `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true">${c.logo}</svg>`;
const avC = (c) => `<span class="av ${c.tono}" aria-hidden="true">${logoC(c)}</span>`;

/** Dibujo de la máquina hasta que el concesionario suba sus fotos. */
const SILUETAS = {
  tractor: '<rect x="70" y="26" width="46" height="42" rx="6"/><rect x="40" y="56" width="96" height="22" rx="5"/><rect x="128" y="50" width="34" height="24" rx="5"/><circle cx="72" cy="86" r="26"/><circle cx="148" cy="92" r="16"/><rect x="62" y="14" width="62" height="8" rx="3"/>',
  cosechadora: '<rect x="62" y="30" width="96" height="46" rx="8"/><rect x="74" y="12" width="40" height="26" rx="5"/><rect x="150" y="20" width="38" height="8" rx="3"/><rect x="8" y="66" width="62" height="16" rx="4"/><circle cx="90" cy="88" r="22"/><circle cx="150" cy="94" r="14"/>',
  sembradora: '<rect x="20" y="30" width="160" height="26" rx="6"/><rect x="34" y="16" width="46" height="18" rx="4"/><rect x="104" y="16" width="62" height="18" rx="4"/><path d="M30 56h10l-4 34h-4zM62 56h10l-4 34h-4zM94 56h10l-4 34h-4zM126 56h10l-4 34h-4zM158 56h10l-4 34h-4z"/><circle cx="48" cy="96" r="10"/><circle cx="152" cy="96" r="10"/>',
  pulverizadora: '<rect x="56" y="40" width="70" height="34" rx="16"/><rect x="128" y="30" width="38" height="40" rx="6"/><rect x="2" y="54" width="196" height="5" rx="2"/><circle cx="74" cy="92" r="18"/><circle cx="148" cy="92" r="18"/><path d="M20 59v8M44 59v8M156 59v8M180 59v8" stroke="currentColor" stroke-width="3"/>',
  implemento: '<path d="M40 22h120l-14 52H54z"/><rect x="150" y="40" width="44" height="8" rx="3" transform="rotate(-25 150 40)"/><rect x="14" y="70" width="40" height="6" rx="3"/><circle cx="84" cy="90" r="16"/><circle cx="122" cy="90" r="16"/>',
};
const dibujoM = (m) => `<span class="cm-dibujo ${conc(m.c).tono}"><svg viewBox="0 0 200 120" fill="currentColor" aria-hidden="true">${SILUETAS[m.tipo]}</svg><i>${TIPOS[m.tipo][1]}</i></span>`;
const tarjeta = (m) => `<article class="auto"><a href="#maquina-${m.id}"><span class="foto">${dibujoM(m)}${nueva(m) ? '<i class="cinta">Nueva</i>' : ''}</span><b>${esc(m.marca)} ${esc(m.modelo)}</b><span class="p">${dolares(m.usd)}</span><small>${uso(m)}</small></a></article>`;
const grilla = (l) => (l.length ? `<div class="grilla">${l.map(tarjeta).join('')}</div>` : '<p class="nota">No hay máquinas con ese filtro.</p>');

/** Arriba de la portada: elegir entre autos y campo. */
export const lados = (activo) => `<nav class="cm-lados" aria-label="Qué buscás"><a href="#"${activo === 'autos' ? ' aria-current="page"' : ''}>${icono('auto')} Autos</a><a href="#campo"${activo === 'campo' ? ' aria-current="page"' : ''}><svg class="ic" viewBox="0 0 200 120" fill="currentColor" aria-hidden="true">${SILUETAS.tractor}</svg> Campo</a></nav>`;

// ── Pantallas ──────────────────────────────────────────────────────────────
const F = { tipo: '', estado: '' };
const filtradas = (l = MAQUINAS) => l.filter((m) => (!F.tipo || m.tipo === F.tipo) && (!F.estado || (F.estado === 'nueva') === nueva(m)));
const chips = (k, l) => `<div class="tipos" role="group">${l.map(([v, t]) => `<button data-a="campo-filtro" data-k="${k}" data-v="${v}" aria-pressed="${F[k] === v}">${t}</button>`).join('')}</div>`;
acciones['campo-filtro'] = (b, { k, v }) => { F[k] = v; nav.repintar(); };
const tajos = () => `<div class="cortes cm-cortes"><div class="tajos">${CONCESIONARIOS.map((c) => `<a class="tajo ${c.tono}" href="#concesionario-${c.slug}">${logoC(c)}<b class="t-pie">${esc(c.nombre)}</b></a>`).join('')}</div></div>`;
const financiar = () => `<button class="franja menta cm-fin" data-a="campo-fin">${icono('mutual')}<span><b>¿Se puede financiar?</b><small>Consultá financiación con la Mutual</small></span>${icono('sigue')}</button>`;
acciones['campo-fin'] = () => avisar('Prueba: la Mutual todavía no definió condiciones para maquinaria. La consulta no se envía.');
acciones['campo-prueba'] = () => avisar('Prueba: esto todavía no se envía a nadie.');

ruta('campo', '', () => `<div class="ancho portada cm">${lados('campo')}<h1 class="pregunta">Maquinaria agrícola</h1><p class="cm-baja">Tractores, cosechadoras, sembradoras, pulverizadoras e implementos, nuevos y usados, de los concesionarios de la zona.</p>
  <section class="comprar"><h2 class="tit">Concesionarios</h2>${tajos()}</section>
  <h2 class="tit">Máquinas</h2>${chips('tipo', [['', 'Todas'], ...Object.entries(TIPOS).map(([k, [t]]) => [k, t])])}${chips('estado', [['', 'Nuevas y usadas'], ['nueva', 'Nuevas'], ['usada', 'Usadas']])}
  <p class="cm-cuenta">${plural(filtradas().length, 'máquina', 'máquinas')}</p>${grilla(filtradas())}${financiar()}
  <h2 class="tit">Servicios para el campo</h2>${filas(SERVICIOS.map(([t, p, ic, tono]) => `<li><button data-a="campo-prueba">${redondo(ic, tono)}<span><b>${t}</b><small>${p}</small></span>${icono('entra')}</button></li>`))}
  <a class="franja lila" href="#servicio-seguros">${icono('seguros')}<span><b>Asegurar la maquinaria</b><small>Cotizaciones</small></span>${icono('sigue')}</a>
  <footer class="pie"><p class="nota">Versión de prueba: los concesionarios, las máquinas, los precios y los servicios del campo son inventados.</p></footer></div>`);

ruta('concesionario', '', (s) => {
  const c = CONCESIONARIOS.find((x) => x.slug === s); if (!c) return falta(); const l = MAQUINAS.filter((m) => m.c === c.id);
  return `<header class="perfil-c fachada ${c.tono}"><div class="f-logo" aria-hidden="true">${logoC(c)}</div><div class="ancho"><button class="volver" data-a="volver" data-h="campo">${icono('vuelve')} Campo</button><div class="f-pie"><h1${c.nombre.length > 14 ? ' class="largo"' : ''}>${esc(c.nombre)}</h1><div class="dos-b"><button class="boton" data-a="campo-prueba">${icono('mensaje')} Escribir</button></div></div></div></header>
  <div class="ancho local"><h2 class="tit">${plural(l.length, 'máquina', 'máquinas')}</h2>${grilla(l)}${financiar()}<h2 class="tit">Pasá a verlas</h2><p class="datos visitanos"><span>${icono('lugar')} <span><b>${esc(c.direccion)}</b>Bell Ville</span></span><span>${icono('reloj')} <span><b>Horario</b>${esc(c.horario)}</span></span></p>
  <h2 class="tit">Otros concesionarios</h2><div class="tira">${CONCESIONARIOS.filter((x) => x.id !== c.id).map((x) => `<a class="circulo" href="#concesionario-${x.slug}">${avC(x)}<span>${esc(x.nombre)}</span></a>`).join('')}</div></div>`;
});

ruta('maquina', '', (id) => {
  const m = maquina(id); if (!m) return falta(); const c = conc(m.c);
  const datos = [['agenda', m.anio, 'Año'], ['reloj', nueva(m) ? '0' : m.horas == null ? 'Sin motor' : num(m.horas), 'Horas de motor'], ['rayo', m.hp ? `${m.hp}` : null, 'HP'], ['etiqueta', nueva(m) ? 'Nueva' : 'Usada', 'Estado']].filter((x) => x[1] != null);
  const par = MAQUINAS.filter((x) => x.tipo === m.tipo && x.id !== m.id).slice(0, 4);
  return `${cabeza({ t: `${m.marca} ${m.modelo}`, p: TIPOS[m.tipo][1], tono: c.tono, volver: ['campo', 'Campo'] })}<div class="ancho angosto apila cm-ficha"><span class="foto">${dibujoM(m)}</span><p class="cm-foto">Las fotos las sube el concesionario.</p>
  <p class="precio">${dolares(m.usd)}</p><dl class="f-datos cm-datos">${datos.map(([ic, x, t]) => `<div>${icono(ic)}<dd>${esc(String(x))}</dd><dt>${t}</dt></div>`).join('')}</dl>
  <dl class="t-filas">${m.det.map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl><p>${esc(m.txt)}</p>
  <a class="franja ${c.tono}" href="#concesionario-${c.slug}">${avC(c)}<span><b>${esc(c.nombre)}</b><small>${esc(c.direccion)}</small></span>${icono('sigue')}</a>${financiar()}
  ${par.length ? `<h2 class="tit">Parecidas</h2>${grilla(par)}` : ''}</div>
  <div class="fija"><button class="boton linea" data-a="campo-prueba">Preguntar</button><button class="boton" data-a="campo-prueba">${icono('agenda')} Ir a verla</button></div>`;
});

herramienta('campo', 'Maquinaria agrícola', 'Tractores, cosechadoras y más', 'engranaje', 'pino', 'campo agro tractor tractores cosechadora sembradora pulverizadora tolva implemento maquinaria');
