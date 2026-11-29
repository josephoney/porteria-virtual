# Design: detalle de bitácora por pestañas

## Estructura

```
Dialog (max-w-3xl, max-h 85vh)
├── Cabecera fija
│   ├── Visitante + badges de acción y resultado
│   └── Fecha · Acceso · Comunidad
├── Tabs
│   ├── Detalles
│   │   ├── Alerta de salida pendiente (si existe)
│   │   ├── Bloque Acceso: comunidad, acceso, fecha, origen, turno, tipo
│   │   ├── Bloque Autorizador: nombre, unidad, documento, teléfono
│   │   ├── Bloque Visitante: nombre, documento, vehículo, consentimiento
│   │   ├── Bloque Reglas: destino, acción, motivo, regla
│   │   └── Resumen del movimiento
│   ├── Novedades y comentarios (contador)
│   │   ├── Novedad del guardia
│   │   ├── Comentarios (lista)
│   │   └── Agregar comentario
│   └── Evidencia (contador de fotos)
│       └── Galería y visor
└── Sin scroll compartido: cada pestaña scrollea dentro del diálogo
```

## Decisiones

- **Pestañas en lugar de dos columnas**: el detalle tiene tres naturalezas
  distintas (datos, conversación, fotos). Con pestañas cada una ocupa el ancho
  completo y no hay que atravesar las otras para llegar.
- **Cabecera fija** con lo mínimo para identificar el movimiento; no se repite en
  las pestañas.
- **Contadores en las pestañas** (`Novedades y comentarios (2)`,
  `Evidencia (1)`), usando los campos `newsCount`, `commentCount` y `photoCount`
  que ya devuelve la API.
- **La alerta de salida pendiente** se queda en Detalles, arriba, porque exige
  acción y no debe quedar escondida.
- **El formulario de comentario** vive en su pestaña, junto a la lista: se comenta
  donde se lee.
- **Reutilizar `Tabs`** del design system (ya usado en el panel de guardia), sin
  componentes nuevos.
- **Móvil**: el diálogo ocupa el ancho, la cabecera se compacta y la lista de
  pestañas se puede deslizar; el contenido se apila.
- **Sin cambios de API**: el detalle ya trae todo lo necesario.

## Bordes

- Movimiento sin novedad: la pestaña muestra «Sin novedad registrada» y la lista
  de comentarios vacía con su estado.
- Movimiento sin evidencia: la pestaña de Evidencia se muestra con un estado vacío
  y sin visor.
- Movimiento sin comentarios: contador en 0 y el formulario disponible.
- La pestaña activa se conserva mientras el diálogo siga abierto; al cerrar y abrir
  otro movimiento vuelve a Detalles.
