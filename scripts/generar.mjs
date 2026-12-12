// Genera las páginas estáticas de Taller Loica a partir de datos/portada.json y datos/proyectos.json:
//  - index.html: etiquetas para buscadores, tarjetas en el HTML y enlaces de contacto
//  - proyectos/<slug>/index.html: una página por proyecto, con su título, descripción e imagen para Google y redes
//  - sitemap.xml
// Lo corre GitHub Actions cada vez que se guarda algo en Pages CMS (.github/workflows/generar.yml).
// Uso local: node scripts/generar.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs';

const SITIO = 'https://toomanypanchos.github.io/loica.taller/';
const PORTAFOLIO = 'https://toomanypanchos.github.io/';

const leer = (f) => JSON.parse(readFileSync(f, 'utf8'));
const portada = leer('datos/portada.json');
const proyectos = (leer('datos/proyectos.json').proyectos || []).filter((p) => p && p.slug && p.publicado !== false);

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const abs = (ruta) => (ruta ? new URL(ruta.replace(/^\//, '').replace(/^loica\.taller\//, ''), SITIO).href : '');
const corto = (s, n = 158) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const bloque = (html, nombre, contenido) => {
  const re = new RegExp(`<!--g:${nombre}-->[\\s\\S]*?<!--/g:${nombre}-->`);
  if (!re.test(html)) throw new Error(`Falta el marcador g:${nombre}`);
  return html.replace(re, `<!--g:${nombre}-->\n${contenido}\n<!--/g:${nombre}-->`);
};

const marca = (portada.titulo || 'Taller Loica').trim();
const nombreMarca = 'Taller Loica';
const correo = (portada.correo || '').trim();
const ig = (portada.instagram || '').trim();
const ciudad = (portada.ciudad || '').trim();
const mailto = (asunto) => `mailto:${correo}?subject=${encodeURIComponent(asunto)}`;

const navIndex = [
  ig && `    <a href="${esc(ig)}" class="ul" target="_blank" rel="noopener">Instagram ↗</a>`,
  `    <a href="${PORTAFOLIO}" class="ul hide-sm">Portafolio ↗</a>`,
  correo && `    <a href="${esc(mailto('Consulta ' + nombreMarca))}" class="pill dark spring">Contacto</a>`,
].filter(Boolean).join('\n');
const pieIndex = [
  correo && `  <a href="${esc(mailto('Consulta ' + nombreMarca))}" class="ul">${esc(correo)}</a>`,
  ig && `  <a href="${esc(ig)}" class="ul" target="_blank" rel="noopener">Instagram</a>`,
  `  <a href="${PORTAFOLIO}" class="ul">Portafolio</a>`,
].filter(Boolean).join('\n');
const navFicha = [
  ig && `    <a href="${esc(ig)}" target="_blank" rel="noopener">Instagram ↗</a>`,
  correo && `    <a href="${esc(mailto('Consulta ' + nombreMarca))}" class="pill-d" data-mail>Contacto</a>`,
].filter(Boolean).join('\n');
const pieFicha = [
  correo && `  <a href="${esc(mailto('Consulta ' + nombreMarca))}" data-mail>${esc(correo)}</a>`,
  ig && `  <a href="${esc(ig)}" target="_blank" rel="noopener">Instagram</a>`,
  `  <a href="${PORTAFOLIO}">Portafolio</a>`,
].filter(Boolean).join('\n');

const negocio = {
  '@type': 'LocalBusiness',
  '@id': SITIO + '#taller',
  name: nombreMarca,
  url: SITIO,
  description: portada.descripcion_google || '',
  image: abs(proyectos[0]?.portada),
  ...(correo && { email: correo }),
  ...(ciudad && { areaServed: { '@type': 'City', name: ciudad }, address: { '@type': 'PostalAddress', addressLocality: ciudad, addressCountry: 'CL' } }),
  ...(ig && { sameAs: [ig] }),
  founder: { '@type': 'Person', name: 'Pancho Cabrera', url: PORTAFOLIO },
};

// ---------- portada
{
  const titulo = `${nombreMarca} · Muebles a medida en terciado${ciudad ? ', ' + ciudad : ''}`;
  const desc = corto(portada.descripcion_google || portada.presentacion || '');
  const img = abs(proyectos[0]?.portada);
  const seo = [
    `<title>${esc(titulo)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${SITIO}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="es_CL">`,
    `<meta property="og:site_name" content="${esc(nombreMarca)}">`,
    `<meta property="og:title" content="${esc(titulo)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${SITIO}">`,
    img && `<meta property="og:image" content="${esc(img)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ld({ '@context': 'https://schema.org', '@graph': [
      negocio,
      { '@type': 'ItemList', name: 'Proyectos', itemListElement: proyectos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITIO}proyectos/${p.slug}/`, name: p.titulo })) },
    ] }),
  ].filter(Boolean).join('\n');

  const tarjetas = proyectos.map((p) =>
    `<a class="card in" href="proyectos/${encodeURIComponent(p.slug)}/">` +
    (p.portada ? `<div class="card-img"><img src="${esc(p.portada)}" alt="${esc(p.titulo)}" loading="lazy" decoding="async"></div>` : '') +
    `<div class="card-row"><span class="card-t">${esc(p.titulo)}</span><span class="card-y mono">${esc(p.anio || '')}</span></div>` +
    (p.resumen ? `<p>${esc(p.resumen)}</p>` : '') + `</a>`).join('\n');

  let html = readFileSync('index.html', 'utf8');
  html = bloque(html, 'seo', seo);
  html = bloque(html, 'nav', navIndex);
  html = bloque(html, 'foot', pieIndex);
  html = bloque(html, 'cards', tarjetas);
  html = html.replace(/(<h1 class="disp h1" id="titulo">)[\s\S]*?(<\/h1>)/, `$1${esc(marca)}$2`);
  html = html.replace(/(<p class="lede" id="presentacion">)[\s\S]*?(<\/p>)/, `$1${esc((portada.presentacion || '').trim())}$2`);
  writeFileSync('index.html', html);
}

// ---------- fichas
let plantilla = readFileSync('proyecto.html', 'utf8');
plantilla = bloque(plantilla, 'nav', navFicha);
plantilla = bloque(plantilla, 'foot', pieFicha);
writeFileSync('proyecto.html', plantilla);

const vivos = new Set();
proyectos.forEach((p) => {
  const url = `${SITIO}proyectos/${p.slug}/`;
  const titulo = `${p.titulo} · Mueble a medida en terciado · ${nombreMarca}`;
  const desc = corto(p.resumen || p.descripcion || portada.descripcion_google);
  const img = abs(p.portada);
  const md = p.medidas || {};
  const medidas = [md.ancho, md.alto, md.fondo].every(Boolean) ? `${md.ancho} × ${md.alto} × ${md.fondo} mm` : '';
  const seo = [
    `<title>${esc(titulo)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:locale" content="es_CL">`,
    `<meta property="og:site_name" content="${esc(nombreMarca)}">`,
    `<meta property="og:title" content="${esc(p.titulo + ' · ' + nombreMarca)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    img && `<meta property="og:image" content="${esc(img)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ld({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'CreativeWork', '@id': url + '#mueble', name: p.titulo, url, description: p.descripcion || p.resumen || '',
        image: [p.portada, ...(p.fotos || [])].filter(Boolean).map(abs), ...(p.anio && { dateCreated: String(p.anio) }),
        material: 'Terciado', ...(medidas && { size: medidas }), creator: { '@id': SITIO + '#taller' }, inLanguage: 'es-CL' },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: nombreMarca, item: SITIO },
        { '@type': 'ListItem', position: 2, name: p.titulo, item: url },
      ] },
      negocio,
    ] }),
  ].filter(Boolean).join('\n');
  let html = bloque(plantilla, 'seo', seo);
  html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../../">');
  html = html.replace('<html lang="es">', `<html lang="es" data-slug="${esc(p.slug)}">`);
  html = html.replace('<h1 id="title"></h1>', `<h1 id="title">${esc(p.titulo)}</h1>`);
  html = html.replace('<h2 id="h2"></h2>', `<h2 id="h2">${esc(p.titular || '')}</h2>`);
  html = html.replace('<p class="desc" id="desc"></p>', `<p class="desc" id="desc">${esc(p.descripcion || '')}</p>`);
  mkdirSync(`proyectos/${p.slug}`, { recursive: true });
  writeFileSync(`proyectos/${p.slug}/index.html`, html);
  vivos.add(p.slug);
});

// carpetas de proyectos borrados o despublicados
if (existsSync('proyectos')) {
  for (const f of readdirSync('proyectos')) {
    if (statSync(`proyectos/${f}`).isDirectory() && !vivos.has(f)) rmSync(`proyectos/${f}`, { recursive: true });
  }
}

// ---------- sitemap
const hoy = new Date().toISOString().slice(0, 10);
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITIO}</loc><lastmod>${hoy}</lastmod></url>
${proyectos.map((p) => `  <url><loc>${SITIO}proyectos/${p.slug}/</loc><lastmod>${hoy}</lastmod></url>`).join('\n')}
</urlset>
`);

console.log(`Listo: portada + ${proyectos.length} proyectos + sitemap.xml`);
