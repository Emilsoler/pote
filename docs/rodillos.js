// Rodillos de tragamonedas: al entrar a la portada, los recuadros con logos giran una sola vez,
// borrosos por la velocidad, y frenan de a uno hasta quedar quietos como siempre.
// Quien pidió "reducir movimiento" en el teléfono no ve nada de esto.
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
const yaGiro = new Set();
const anotar = (m) => { if (!/[?&]log\b/.test(location.search)) return; let p = document.getElementById('r-log'); if (!p) { p = document.createElement('pre'); p.id = 'r-log'; p.style.cssText = 'position:fixed;left:0;bottom:70px;z-index:99;background:#000c;color:#0f0;font:10px monospace;margin:0;padding:3px;max-width:100%;white-space:pre-wrap'; document.body.append(p); } p.textContent += m + '\n'; };
anotar('rodillos cargado, quieto=' + quieto.matches); // una sola vez por visita: 'autos' y 'campo' por separado
const NS = 'http://www.w3.org/2000/svg';
const lento = /[?&]lento\b/.test(location.search) ? +(location.search.match(/lento=(\d+)/) || [0, 6])[1] : 1; // solo para revisar: ?lento lo pasa en cámara lenta

document.head.insertAdjacentHTML('beforeend', `<style data-rodillos>
.r-ventana{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}
.r-tira{position:absolute;left:0;top:0;width:100%;will-change:transform}
.r-celda{position:relative;display:block;width:100%;height:var(--h)}
.tajo.girando .t-pie{opacity:0}
</style>`);

/** Desenfoque solo de arriba hacia abajo, como una foto movida. Uno por recuadro, para frenar cada uno a su ritmo. */
let nf = 0, cuadros = 0;
function filtro() {
  let s = document.getElementById('r-filtros');
  if (!s) { s = document.createElementNS(NS, 'svg'); s.id = 'r-filtros'; s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(s); }
  const f = document.createElementNS(NS, 'filter'), b = document.createElementNS(NS, 'feGaussianBlur');
  f.id = `r-f${++nf}`; f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', '1'); f.setAttribute('height', '1');
  b.setAttribute('stdDeviation', '0 0'); b.setAttribute('edgeMode', 'duplicate'); f.append(b); s.append(f);
  return { f, b };
}

/** Una celda del rodillo: el fondo y el logo de un recuadro. */
function celda(t) {
  const c = document.createElement('span'), cs = getComputedStyle(t), l = t.querySelector('.logo');
  c.className = 'r-celda'; c.style.backgroundColor = cs.backgroundColor; c.style.backgroundImage = cs.backgroundImage; c.style.color = cs.color;
  if (l) { const x = l.cloneNode(true); x.removeAttribute('data-tono-logo'); if (x.loading) x.loading = 'eager'; c.append(x); }
  return c;
}

const mezcla = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Hace girar un recuadro. `i` = su lugar en la fila: los de más a la derecha giran un poco más y frenan después. */
function girar(t, otros, i, alFin) {
  const H = t.clientHeight; if (!H || !otros.length) { alFin(); return; }
  const k = 6 + i, T = (700 + i * 120) * lento, abajo = i % 2 === 0, D = k * H, pasa = 0.08 * H; // pasa: se pasa un poquito y vuelve, como el rodillo que traba
  const lista = mezcla(otros), de = Array.from({ length: k }, (_, n) => lista[n % lista.length]), extra = lista[(k + 1) % lista.length];
  const v = document.createElement('span'), tira = document.createElement('span'), { f, b } = filtro();
  v.className = 'r-ventana'; v.setAttribute('aria-hidden', 'true'); v.style.filter = `url(#${f.id})`; tira.className = 'r-tira'; tira.style.setProperty('--h', `${H}px`);
  const celdas = abajo ? [extra, t, ...de] : [...de.reverse(), t, extra];
  tira.append(...celdas.map(celda)); v.append(tira); t.append(v); t.classList.add('girando');
  // abajo: arranca mostrando la última celda y baja hasta la del recuadro (2.ª). arriba: al revés.
  const pos = (x) => (abajo ? -(k + 1) * H + x : -x);
  const t0 = performance.now(); let antes = 0, ta = t0;
  const paso = (ahora) => {
    if (!t.isConnected) { f.remove(); return; }
    const s = Math.min(1, (ahora - t0) / T), corte = 0.84;
    const x = s < corte ? (D + pasa) * (1 - (1 - s / corte) ** 3) : D + pasa * (0.5 + 0.5 * Math.cos(Math.PI * (s - corte) / (1 - corte)));
    const vel = Math.abs(x - antes) / Math.max(1, ahora - ta) * lento; antes = x; ta = ahora; // píxeles por milésima
    tira.style.transform = `translate3d(0,${pos(x).toFixed(1)}px,0)`; b.setAttribute('stdDeviation', `0.01 ${Math.min(16, vel * 2.6).toFixed(1)}`); if (i === 0 && (++cuadros % 30 === 0)) anotar(`s=${s.toFixed(2)} vel=${vel.toFixed(2)} sd=${b.getAttribute('stdDeviation')} f=${getComputedStyle(v).filter}`);
    if (s < 1) { requestAnimationFrame(paso); return; }
    v.remove(); f.remove(); t.classList.remove('girando'); alFin();
  };
  requestAnimationFrame(paso);
}

/** Toda la fila: espera a que los logos tengan sus colores y su orden, y gira solo lo que se ve. */
function rodar(fila) {
  const todos = [...fila.querySelectorAll(':scope>.tajo')], r = fila.getBoundingClientRect();
  const vistos = todos.filter((t) => { const q = t.getBoundingClientRect(); return q.right > r.left + 8 && q.left < r.right - 8; });
  let quedan = vistos.length; const fin = () => { if (--quedan <= 0) fila.classList.remove('rodando'); };
  fila.classList.add('rodando'); anotar('gira ' + vistos.length + ' listo=' + !!fila.dataset.mezclada);
  vistos.forEach((t, i) => girar(t, todos.filter((o) => o !== t), i, fin));
}

function preparar(fila, cual) {
  yaGiro.add(cual); anotar('fila ' + cual + ' con ' + fila.children.length);
  for (const im of fila.querySelectorAll('img[loading="lazy"]')) im.loading = 'eager'; // así los colores y el orden quedan listos antes de girar
  const t0 = performance.now(), listo = () => fila.dataset.mezclada || [...fila.children].every((t) => t.dataset.grupo || !t.querySelector('img'));
  let visto = false;
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { visto = true; io.disconnect(); esperar(); } }, { threshold: 0.35 });
  const esperar = () => { if (!fila.isConnected) return; if (listo() || performance.now() - t0 > 1500) requestAnimationFrame(() => rodar(fila)); else setTimeout(esperar, 80); };
  io.observe(fila);
  setTimeout(() => { if (!visto) io.disconnect(); }, 20000); // si nunca baja hasta los logos, no gira más adelante
}

function mirar() {
  if (quieto.matches || document.body.classList.contains('quieta')) return;
  for (const fila of document.querySelectorAll('#pagina .cortes .tajos')) {
    const cual = fila.closest('.cm-cortes') ? 'campo' : 'autos';
    if (!yaGiro.has(cual) && fila.children.length > 1) preparar(fila, cual);
  }
}
new MutationObserver(mirar).observe(document.getElementById('pagina'), { childList: true });
mirar();
