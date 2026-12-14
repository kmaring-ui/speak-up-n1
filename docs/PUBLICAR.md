# Publicar Speak Up! en GitHub Pages

Dirección final: https://kmaring-ui.github.io/speak-up-n1/

## La primera vez

1. Entra a https://github.com/new con tu cuenta kmaring-ui.
2. En "Repository name" escribe `speak-up-n1`. Marca **Public** (GitHub Pages gratis lo pide). Toca **Create repository**.
3. En la página nueva, toca el enlace **uploading an existing file**.
4. Abre la carpeta `Documentos › App Inglés › speak-up-n1` en el Explorador. Selecciona todo **menos** `_originals`, `audio` y `Probar app.bat`, y arrástralo a la página de GitHub. Espera a que termine de subir y toca **Commit changes**.
5. Vuelve a **Add file › Upload files** y arrastra la carpeta `audio` completa. Toca **Commit changes**. (Se sube en dos partes porque GitHub acepta máximo 100 archivos por vez.)
6. Ve a **Settings › Pages**. En "Branch" elige `main` y la carpeta `/ (root)`. Toca **Save**.
7. Espera 1 o 2 minutos y abre https://kmaring-ui.github.io/speak-up-n1/ en el celular. Para instalarla: en Android, "Instalar la app"; en iPhone, desde Safari, Compartir › "Agregar a inicio".

## Cada vez que haya cambios

1. Claude sube el número de `VERSION` en `sw.js` y te dice qué archivos cambiaron.
2. En GitHub: **Add file › Upload files**, arrastra esos archivos (o carpetas) y **Commit changes**. Los que tienen el mismo nombre se reemplazan.
3. En 1 o 2 minutos la app muestra "Nueva versión disponible".

## Ojo

- El repositorio es público: cualquiera puede ver los archivos. La clave del modo docente no está en ellos, solo su huella cifrada.
- `_originals` nunca se sube (son los archivos pesados de trabajo).
