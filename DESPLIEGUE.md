# Monita Valley

Este repositorio contiene el código del juego y los recursos ya renderizados. Para jugar en Cloudflare Pages se publica únicamente public.

- npm run build genera public/index.html y los recursos web con Node.js 22 o superior, sin dependencias externas.
- npm run build:offline genera dist/finca.html para jugar con un solo archivo local.
- npm test compila la versión local y comprueba la física, el mapa, los acompañantes y las misiones.
- npm run test:pages requiere Playwright y Chrome instalados para la prueba de navegador.

En Cloudflare Workers usá la raíz del repositorio, rama main, compilación npm run build y despliegue npx wrangler deploy. El archivo wrangler.jsonc publica solo public. Evitá pasar --assets . porque reemplaza el directorio configurado. Para Cloudflare Pages usá main, framework None, comando npm run build, salida public y raíz por defecto. Si omitís el comando, se publicará la última versión ya compilada en public.

Para actualizar el juego, editá los módulos en finca, ejecutá npm run build y guardá los cambios de código y de public en el mismo commit. La plantilla se encuentra en finca/plantilla.html. La entrada de la raíz solo redirige a public si se sirve por error todo el repositorio.

Las texturas, alturas, colisiones, audios y profundidad necesarios para el juego están incluidos. Los originales del dron, las fotos, los archivos de Blender y las imágenes intermedias permanecen fuera del repositorio. Para volver a renderizar el escenario en Blender conservá el proyecto de producción local.
