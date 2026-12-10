# Proposal: Íconos en las acciones de escaneo del guardia

## Why

En la hoja de escaneo las tres entradas se distinguen sólo por el texto:

- **"Escanear QR", "Escanear cédula" e "Ingresar cédula" pesan lo mismo.** Son tres acciones
  distintas —cámara al QR, cámara al código de la cédula, teclado— y sin un dibujo el guardia
  tiene que leerlas cada vez, de pie y con el visitante esperando.
- **El botón principal no se anuncia.** "Escanear QR" es la acción primaria de la pantalla y se
  ve igual que el resto salvo por el color: un ícono de escaneo refuerza qué cámara va a abrir.

## What Changes

- **Cada botón lleva su ícono a la izquierda, sin quitar el texto.** QR reutiliza `ScanIcon` de la
  barra inferior (marco de escaneo), "Escanear cédula" usa una tarjeta de identidad y "Ingresar
  cédula" un teclado numérico. Los nuevos trazos viven en `scan-icons.tsx`, con el mismo viewBox
  24×24 y trazo de 1.8 que el resto de la app.
- **El color lo decide la variante del botón.** Blanco sobre la acción primaria, `colors.text`
  sobre la secundaria y la fantasma; el tamaño (20 px) deja la etiqueta mandando.

## Non-goals

- No cambia el orden de las acciones ni el texto de las etiquetas.
- No se agregan íconos a las hojas de cámara ni al resto de la pantalla de escaneo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `guard-id-verification`: "The guard can verify an authorization by document" suma que cada
  acción se identifica con ícono y etiqueta.

## Impact

- `apps/zima-qr-access/src/components/scan-icons.tsx` (nuevo)
- `apps/zima-qr-access/src/screens/guard-scan.tsx`
- `apps/zima-qr-access/src/components/identity-check.tsx`
