# Tareas: ubicar la comunidad en un mapa

## 1. Componente y dependencia

- [x] 1.1 Agregar `maplibre-gl` al dashboard y crear `ui/location-picker.tsx` con
      carga diferida del motor y de su CSS.
- [x] 1.2 Implementar marcador, clic, arrastre y `onChange` con seis decimales;
      estado de error del mapa sin bloquear el formulario.
- [x] 1.3 Agregar búsqueda con Nominatim (3 caracteres, debounce 600 ms, una
      petición en vuelo, resultados acotados a 5).

## 2. Formulario de comunidad

- [x] 2.1 Insertar la sección **Ubicación** en el diálogo de alta/edición y
      sincronizar mapa ↔ inputs numéricos, incluido «Quitar ubicación».
- [x] 2.2 Actualizar la ayuda de Latitud/Longitud para mencionar el clima y el
      mapa, manteniendo los `id` existentes.
- [x] 2.3 Verificar la validación de rango y el guardado con y sin coordenadas.
- [x] 2.4 Geocodificación inversa con Nominatim al elegir el punto: completar
      Municipio, Departamento y País del formulario y anunciar la ciudad bajo el mapa.
- [x] 2.5 Arrancar el mapa en el país ya seleccionado cuando no hay coordenadas.
- [x] 2.6 Ampliar `geographySchema` a los largos de las columnas (120) para que los
      nombres del mapa no bloqueen el guardado de la comunidad.
- [x] 2.7 Agregar dirección inversa: el mapa completa **Dirección** con vía y número
      (zoom de edificio) además de municipio, departamento y país.
- [x] 2.8 Limpiar el sufijo que OSM agrega al asentamiento (`Bogotá ciudad`) y
      deduplicar municipio/departamento con `cleanPlaceName` y `placeLabel`
      compartidos; la tarjeta de clima usa la misma etiqueta.
- [x] 2.9 Vista previa de sólo lectura en el detalle de la comunidad
      (`ui/location-map-preview.tsx`), cargada al expandir la fila, con estado
      vacío que abre la edición y reserva de espacio mientras carga.
- [x] 2.10 Vista previa con mosaicos claros también en modo oscuro: la variante
      oscura de OpenFreeMap no deja leer las calles a tamaño de tarjeta. Atribución
      obligatoria visible y compacta en los dos temas.

## 3. Cierre

- [x] 3.1 Documentar el patrón en `docs/design-system.md`.
- [x] 3.2 Pasar `tsc -b`, `build` y `check:theme`; checklist manual del diálogo.
- [x] 3.3 `openspec validate add-community-location-map --strict`.
