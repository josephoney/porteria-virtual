import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

/*
 * MapLibre calcula la URL de su worker en tiempo de ejecución a partir de
 * `import.meta.url` del bundle: en el build de producción la resolvía a
 * `/assets/maplibre-gl-worker.mjs`, un archivo que Vite no emite porque la ruta
 * se arma con un template string que no puede analizar. El worker respondía 404
 * y el mapa nunca terminaba de cargar; en desarrollo no pasaba porque el archivo
 * se sirve junto al paquete. Importarlo con `?url` lo publica como asset y
 * `setWorkerUrl` hace que el grupo de workers use esa URL.
 *
 * Se importa por efecto secundario desde los dos componentes que dibujan mapas:
 * tiene que ejecutarse antes de construir el primero.
 */
setWorkerUrl(workerUrl);
