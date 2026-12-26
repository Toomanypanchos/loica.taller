# Taller Loica

Muebles a medida de Pancho Cabrera: https://toomanypanchos.github.io/loica.taller/

## Cómo editar

Todo el contenido está en `datos/proyectos.json`. Se edita desde Pages CMS (app.pagescms.org → repositorio `muebles` → **Proyectos de Taller Loica**):

- Cada proyecto es una tarjeta en la portada con su foto de portada, título, año y resumen.
- El orden de la lista es el orden de la portada.
- "Publicado" desmarcado oculta el proyecto sin borrarlo.
- Las fotos que subes quedan en `fotos/`.

## Archivos

- `index.html`: portada con las tarjetas
- `proyecto.html?p=<identificador>`: ficha de cada proyecto (modelo 3D, descripción, fotos)
- `assets/modelos/`: modelos 3D en JSON, generados desde el Taller
- `proyectos/`: redirecciones de los links antiguos
- `clientes/`: revisiones para clientes, sin enlace desde la portada. Lista de todas: `clientes/lista-clientes.html` (se arma sola con los archivos de la carpeta). Al subir una página nueva, `scripts/clientes.mjs` la conecta a la versión de three.js de `assets/` y le agrega el botón para ver el modelo en horizontal en celular (`assets/visor-movil.js`)

## Páginas para buscadores

`scripts/generar.mjs` arma una página por proyecto en `proyectos/<identificador>/`, el `sitemap.xml` y las etiquetas de la portada (título, descripción, imagen al compartir, datos estructurados). Lo corre solo GitHub Actions cada vez que guardas algo en Pages CMS; no hay que hacer nada a mano. El correo, el Instagram, la ciudad y la descripción para Google se editan en "Portada de Taller Loica".
