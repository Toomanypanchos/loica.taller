// Prepara las páginas de clientes/ (las exporta el Taller con todo adentro) para verse bien en celular:
//  - cambia la copia de three.js y OrbitControls que traen adentro por las de assets/ (versión más nueva, compartida)
//  - agrega assets/visor-movil.js: botón para ver el modelo a pantalla completa y en horizontal
// Es idempotente: una página ya preparada no se toca. Lo corre GitHub Actions al subir una página nueva a clientes/.
// Uso local: node scripts/clientes.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const DIR = 'clientes';
const MARCA = '<!--visor-movil-->';
let cambios = 0;

// Safari (iPhone y Mac) no deja que las funciones declaradas dentro de un bloque { } de un script global
// vean las const del mismo bloque ("Can't find variable: faceMat"). Se envuelve la parte del visor en una función.
function safari(html) {
  const a = '\nelse{\n// ---------- escena', z = 'requestAnimationFrame(loop);})(last);\n}\n}\n';
  if (!html.includes(a) || !html.includes(z)) return html;
  return html.replace(a, '\nelse{(function(){\n// ---------- escena').replace(z, 'requestAnimationFrame(loop);})(last);\n})();}\n}\n');
}

for (const f of readdirSync(DIR)) {
  if (!f.endsWith('.html') || f === 'lista-clientes.html') continue;
  const ruta = `${DIR}/${f}`;
  let html = readFileSync(ruta, 'utf8');
  if (html.includes(MARCA)) {
    // páginas ya preparadas: solo asegurar el diagnóstico y el arreglo para Safari
    const antes = html;
    if (!html.includes('assets/diag.js') && html.includes('<script src="../assets/three.min.js">'))
      html = html.replace('<script src="../assets/three.min.js">', '<script src="../assets/diag.js"></script>\n<script src="../assets/three.min.js">');
    html = safari(html);
    if (html !== antes) { writeFileSync(ruta, html); cambios++; console.log(`${f}: actualizada`); }
    continue;
  }
  if (!html.includes('new THREE.OrbitControls')) continue; // no es una página del visor

  let ok = true;
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const three = scripts.find((m) => m[1].includes('Three.js Authors'));
  const orbit = scripts.find((m) => m[1].includes('Unlike TrackballControls'));
  if (three) html = html.replace(three[0], () => '<script src="../assets/diag.js"></script>\n<script src="../assets/three.min.js"></script>');
  if (orbit) html = html.replace(orbit[0], () => '<script src="../assets/OrbitControls.js"></script>\n<script src="../assets/visor-movil.js"></script>');
  else ok = false;

  // El script principal mide el lienzo y lo registra en el visor móvil
  // (puede venir como <script> normal o como <script type="text/plain" id="main"> que otro script ejecuta después)
  const main = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].find((m) => m[2].includes('new THREE.OrbitControls'));
  if (main && main[2].includes('// ---------- bucle')) {
    const js = main[2]
      .replaceAll('cv.getBoundingClientRect()', '(window.VM?VM.rect(cv):cv.getBoundingClientRect())')
      .replace('// ---------- bucle', "if(window.VM)VM.init({stage:$('stagebox'),cv,resize,fit:()=>fitState(true),ctrl});\n// ---------- bucle");
    html = html.replace(main[0], () => `<script${main[1]}>${js}</script>`);
  } else ok = false;

  html = safari(html);
  if (!ok) { console.warn(`${f}: no tiene la estructura esperada, se deja igual`); continue; }
  html = html.replace('<head>', `<head>\n${MARCA}`);
  writeFileSync(ruta, html);
  cambios++;
  console.log(`${f}: preparada para celular`);
}
console.log(cambios ? `${cambios} página(s) de clientes actualizadas` : 'Páginas de clientes sin cambios');
