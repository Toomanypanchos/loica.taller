// Diagnóstico del visor 3D.
// Si algo falla al cargar el visor, el error se muestra dentro del visor en vez de dejarlo en blanco.
// Con ?diag en la dirección (ej. .../cama.html?diag) muestra además los datos del navegador y de WebGL.
// Se carga antes del script principal de la página.
(function () {
  const errores = [];
  const diag = /[?&#]diag\b/.test(location.search + location.hash);
  let caja = null;

  function pintar() {
    const host = document.getElementById('stagebox') || document.body;
    if (!host) return;
    if (!caja) {
      caja = document.createElement('pre');
      caja.style.cssText = 'position:absolute;z-index:2147483600;left:8px;right:8px;top:64px;max-height:70%;overflow:auto;margin:0;padding:10px 12px;' +
        'background:rgba(255,255,255,.94);color:#17191c;border:1px solid #e53333;border-radius:10px;font:11px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word;pointer-events:auto';
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.append(caja);
    }
    caja.textContent = errores.join('\n');
  }
  function anotar(t) {
    errores.push(String(t).slice(0, 600));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar, { once: true });
    else pintar();
  }

  addEventListener('error', (e) => {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) anotar('No cargó: ' + (e.target.src || e.target.href));
    else anotar('Error: ' + (e.message || e.error) + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ':' + e.colno + ')' : ''));
  }, true);
  addEventListener('unhandledrejection', (e) => anotar('Error: ' + (e.reason && (e.reason.message || e.reason))));
  const ce = console.error.bind(console);
  console.error = function () {
    const t = [].map.call(arguments, (a) => (a && a.message) || a).join(' ');
    if (/THREE|WebGL|shader|GL_/i.test(t)) anotar(t);
    return ce.apply(console, arguments);
  };

  if (!diag) return;

  function datos() {
    const cv = document.getElementById('cv');
    const L = ['Navegador: ' + navigator.userAgent, 'three.js: ' + (window.THREE ? THREE.REVISION : 'no cargó'),
      'Pantalla: ' + innerWidth + '×' + innerHeight + ' @' + devicePixelRatio];
    if (cv) {
      L.push('Lienzo: ' + cv.width + '×' + cv.height + ' (en pantalla ' + cv.clientWidth + '×' + cv.clientHeight + ')');
      const gl = cv.getContext('webgl2') || cv.getContext('webgl');
      if (!gl) L.push('WebGL: sin contexto');
      else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        L.push('WebGL: ' + (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? '2' : '1') +
          ' · ' + (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) +
          ' · perdido: ' + gl.isContextLost() + ' · error: ' + gl.getError());
        // ¿se está dibujando algo? se lee una grilla de píxeles justo después del cuadro
        requestAnimationFrame(() => requestAnimationFrame(() => {
          let n = 0, tot = 0;
          const px = new Uint8Array(4), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
          for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) {
            gl.readPixels(Math.floor(W * i / 20), Math.floor(H * j / 20), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            tot++; if (px[3] > 0) n++;
          }
          errores.push('Píxeles dibujados: ' + n + '/' + tot);
          pintar();
        }));
      }
    }
    errores.unshift.apply(errores, L);
    pintar();
  }
  addEventListener('load', () => setTimeout(datos, 2500));
})();
