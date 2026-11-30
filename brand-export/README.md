# Zima · assets de contornos

Copia esta carpeta al proyecto destino, por ejemplo en `public/brand/`.

## Archivos

| Archivo | Uso | Formato |
|---|---|---|
| `band-dark.svg` | Header/footer sobre fondo azul noche | 1600 × 320, horizontal |
| `band-light.svg` | Header/footer sobre fondo claro | 1600 × 320, horizontal |
| `contours-dark.svg` | Sidebar o panel oscuro (motivo original) | 600 × 1000, vertical |
| `contours-light.svg` | Tarjetas o paneles claros | 520 × 280 |

Son SVG planos: no necesitan exportación a PNG ni pérdida de calidad.

## Header o footer oscuro

```css
.brand-band {
  position: relative;
  overflow: hidden;
  background: #071640;
}

.brand-band::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url('/brand/band-dark.svg') center / cover no-repeat;
  opacity: 0.55;
  pointer-events: none;
}

.brand-band::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgb(2 6 23 / 82%), transparent 65%);
  pointer-events: none;
}

.brand-band > * {
  position: relative;
  z-index: 1;
}
```

Para el footer, cambia `background-position` a `center bottom` si quieres que la
curva cierre contra el borde inferior.

## Header o footer claro

```css
.brand-band-light {
  position: relative;
  overflow: hidden;
  background: #f4f7fc;
}

.brand-band-light::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url('/brand/band-light.svg') center / cover no-repeat;
  opacity: 0.7;
  pointer-events: none;
}
```

## Reglas prácticas

- Usa `background-image` en CSS, no un `<img>`: así el texto queda encima y el
  SVG se recorta con `cover`.
- El contenedor necesita `overflow: hidden` y `position: relative`.
- No pongas el patrón al 100 % de opacidad; en bandas anchas se vuelve ruidoso.
  Entre `0.45` y `0.65` suele ser suficiente.
- El overlay degradado es lo que garantiza contraste del texto; no lo omitas en
  headers con navegación.
- Para el footer, reutiliza `band-dark.svg` con `background-position: center bottom`.
- Si el proyecto usa Vite/Next, importa el SVG desde `public/` o desde `src/assets/`
  según su configuración; la ruta cambia, el archivo no.

## Para otra sesión / otro repo

Instrucción corta:

> Copia `brand-export/` al proyecto destino en `public/brand/`. Usa
> `band-dark.svg` como `background-image` del header/footer con `cover`,
> `overflow:hidden` y una capa de gradiente encima. Usa `band-light.svg` para
> superficies claras. No es necesario tocar DNS ni generar imágenes raster.

## Ejemplo

Abre `example.html` en el navegador para ver header y footer con el motivo.
