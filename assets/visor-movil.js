// Visor 3D en celular: botón para verlo a pantalla completa y en horizontal.
// En Android se pide pantalla completa y se bloquea la orientación horizontal.
// En iPhone (no permite bloquear la orientación) el visor se gira 90° con CSS mientras el teléfono siga vertical;
// si la persona gira el teléfono y la página pasa a horizontal, el giro se quita solo.
// Lo usan las páginas de clientes/ (scripts/clientes.mjs agrega la llamada a VM.init).
(function () {
  const css = `
.vm-btn{position:absolute;z-index:6;left:12px;top:12px;width:44px;height:44px;border-radius:999px;border:1px solid rgba(23,25,28,.14);
  background:rgba(250,250,251,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#17191c;display:grid;place-items:center;cursor:pointer;padding:0;
  box-shadow:0 8px 30px rgba(20,22,26,.1)}
.vm-btn svg{width:22px;height:22px}
.vm-full{position:fixed!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;margin:0!important;
  width:var(--vm-w,100vw)!important;height:var(--vm-h,100vh)!important;min-height:0!important;z-index:2147483000;
  background:radial-gradient(120% 90% at 50% 38%,#f6f6f7 0%,#e8e9eb 52%,#d5d7db 100%)}
html.vm-lock,html.vm-lock body{overflow:hidden!important;overscroll-behavior:none}
@media (orientation:portrait){
  .vm-full.vm-rot{width:var(--vm-h,100vh)!important;height:var(--vm-w,100vw)!important;transform-origin:0 0;transform:translateX(var(--vm-w,100vw)) rotate(90deg)}
}
.vm-full .vm-btn{left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top))}
.vm-msg{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font:15px/1.4 system-ui,sans-serif;color:#62666d;pointer-events:none}`;
  const ICON_GIRAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="11" rx="2"/><path d="M8 4.5a6 6 0 0 1 8.5.5M16.5 2v3h-3"/></svg>';
  const ICON_CERRAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  let stage = null, rotOn = false;
  const portrait = matchMedia('(orientation: portrait)');
  const girado = () => rotOn && portrait.matches;

  // Tamaño real del lienzo en su propio sistema de coordenadas (sin el giro)
  function rect(el) {
    if (girado() && stage && stage.contains(el)) {
      const w = el.clientWidth, h = el.clientHeight;
      return { left: 0, top: 0, right: w, bottom: h, width: w, height: h, x: 0, y: 0 };
    }
    return el.getBoundingClientRect();
  }

  function init(o) {
    stage = o.stage;
    const { cv, resize, fit, ctrl } = o;
    if (!stage || !cv) return;

    // Si el navegador corta el contexto WebGL, decirlo en vez de dejar el visor en blanco
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (!stage.querySelector('.vm-msg')) stage.insertAdjacentHTML('beforeend', '<div class="vm-msg">El visor 3D se detuvo. Recarga la página para verlo de nuevo.</div>');
    });

    if (!matchMedia('(pointer: coarse)').matches) return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);

    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vm-btn';
    stage.append(btn);

    let full = false, pushed = false, fs = false;
    const pintar = () => {
      btn.innerHTML = full ? ICON_CERRAR : ICON_GIRAR;
      btn.setAttribute('aria-label', full ? 'Cerrar vista horizontal' : 'Ver en horizontal');
    };
    pintar();

    const medir = () => {
      const r = document.documentElement.style;
      r.setProperty('--vm-w', innerWidth + 'px');
      r.setProperty('--vm-h', innerHeight + 'px');
    };
    const ajustar = () => {
      medir();
      requestAnimationFrame(() => requestAnimationFrame(() => { resize(); fit && fit(); }));
    };

    async function abrir() {
      full = true; rotOn = false; pintar();
      medir();
      stage.classList.add('vm-full');
      document.documentElement.classList.add('vm-lock');
      if (ctrl) { ctrl.enableZoom = true; ctrl.enablePan = true; ctrl.enabled = true; }
      if (!pushed) { history.pushState({ vm: 1 }, ''); pushed = true; }
      let fijo = false;
      const el = document.documentElement;
      if (el.requestFullscreen && screen.orientation && screen.orientation.lock) {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' }); fs = true;
          await screen.orientation.lock('landscape'); fijo = true;
        } catch (e) { /* sin bloqueo de orientación: se gira con CSS */ }
      }
      if (!fijo) { rotOn = true; stage.classList.add('vm-rot'); }
      ajustar();
    }

    function cerrar(desdeHistorial) {
      if (!full) return;
      full = false; rotOn = false; pintar();
      stage.classList.remove('vm-full', 'vm-rot');
      document.documentElement.classList.remove('vm-lock');
      try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
      if (fs && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      fs = false;
      if (pushed && !desdeHistorial) { pushed = false; history.back(); }
      pushed = false;
      ajustar();
    }

    btn.addEventListener('click', () => (full ? cerrar() : abrir()));
    addEventListener('popstate', () => { if (full) { pushed = false; cerrar(true); } });
    document.addEventListener('fullscreenchange', () => { if (fs && !document.fullscreenElement) cerrar(); });
    addEventListener('resize', () => { if (full) ajustar(); });
    portrait.addEventListener ? portrait.addEventListener('change', () => full && ajustar()) : portrait.addListener(() => full && ajustar());

    // Con el visor girado, los toques llegan en coordenadas de pantalla: se pasan a las del lienzo
    // antes de que los lean OrbitControls y la selección de piezas.
    const mapa = (e) => {
      if (!girado() || !(e.target === cv || cv.contains(e.target))) return;
      const W = innerWidth, x = e.clientY, y = W - e.clientX;
      try {
        Object.defineProperty(e, 'clientX', { value: x, configurable: true });
        Object.defineProperty(e, 'clientY', { value: y, configurable: true });
        Object.defineProperty(e, 'pageX', { value: x, configurable: true });
        Object.defineProperty(e, 'pageY', { value: y, configurable: true });
      } catch (err) {}
    };
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => stage.addEventListener(t, mapa, true));
  }

  window.VM = { init, rect };
})();
