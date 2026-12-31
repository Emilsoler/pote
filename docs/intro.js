// Intro de POTE: un video de menos de 3 segundos al abrir la app (una vez por visita).
// Se saltea tocando la pantalla. No toca nada del resto de la app.
(function () {
  try {
    if (sessionStorage.getItem('pote-intro-vista')) return;
    sessionStorage.setItem('pote-intro-vista', '1');
  } catch (e) { /* sin almacenamiento: igual se muestra */ }

  var capa = document.createElement('div');
  capa.className = 'intro-pote';
  capa.setAttribute('aria-hidden', 'true');
  capa.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#e3e6e9;display:flex;align-items:center;justify-content:center;transition:opacity .35s ease;cursor:pointer';
  var v = document.createElement('video');
  v.src = 'intro/intro.mp4?v=3';
  v.poster = 'intro/intro-primer-cuadro.jpg?v=2';
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
  var vertical = window.innerHeight >= window.innerWidth;
  v.style.cssText = 'width:100%;height:100%;object-fit:' + (vertical ? 'cover' : 'contain') + ';background:#e3e6e9';
  capa.appendChild(v);

  // Mientras se ve la intro, la portada queda oculta, así los logos que giran arrancan recién cuando termina.
  var ocultar = document.createElement('style');
  ocultar.textContent = '#pagina{display:none!important}';
  document.head.appendChild(ocultar);

  var cerrado = false;
  function cerrar() {
    if (cerrado) return; cerrado = true;
    ocultar.remove();
    capa.style.opacity = '0';
    setTimeout(function () { capa.remove(); }, 400);
  }
  v.addEventListener('ended', function () { setTimeout(cerrar, 1000); }); // el cierre con POTE y la frase queda 1 segundo más
  v.addEventListener('error', cerrar);
  capa.addEventListener('click', cerrar);
  setTimeout(cerrar, 5500); // por si el teléfono no deja reproducir

  function poner() {
    document.body.appendChild(capa);
    var p = v.play();
    if (p && p.catch) p.catch(function () { setTimeout(cerrar, 1200); });
  }
  if (document.body) poner(); else document.addEventListener('DOMContentLoaded', poner);
})();
