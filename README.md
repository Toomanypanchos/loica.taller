# Taller Loica

Muebles a medida de Pancho Cabrera: https://toomanypanchos.github.io/Loica.Taller/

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
- `clientes/`: revisiones para clientes, sin enlace desde la portada
