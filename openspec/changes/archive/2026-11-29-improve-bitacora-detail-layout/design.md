# Design: detalle de bitácora por pestañas

## Estructura

```
Dialog (max-w-3xl, max-h 85vh)
├── Cabecera fija
│   ├── Visitante + badges de acción y resultado
│   └── Fecha · Acceso · Comunidad
├── Tabs
│   ├── Detalle
│   │   ├── Alerta de salida pendiente (si existe)
│   │   ├── Bloque Acceso: comunidad, acceso, fecha, origen, turno, tipo
│   │   ├── Bloque Autorizador: nombre, unidad, documento, teléfono
│   │   ├── Bloque Visitante: nombre, documento, vehículo, consentimiento
│   │   ├── Evidencia: galería y visor, o estado vacío
│   │   ├── Bloque Reglas: guardia, destino, acción, motivo, regla
│   │   ├── Resumen del movimiento
│   │   └── Detalles técnicos (plegable)
│   └── Novedades y comentarios (contador)
│       ├── Novedad del guardia
│       ├── Comentarios (lista)
│       └── Agregar comentario
└── Sin scroll compartido: cada pestaña scrollea dentro del diálogo
```

## Decisiones

- **Dos pestañas**: el detalle tiene dos naturalezas: los datos y la conversación.
  La evidencia es parte del movimiento, no una tercera lectura, así que va al final
  de Detalle.
- **Campos en línea** (`Campo: valor`): la rejilla de dos columnas se mantiene, pero
  cada celda ocupa una línea en vez de dos. La etiqueta va en gris y el valor en
  primer plano; los valores largos envuelven dentro de su celda.
- **Cabecera fija** con lo mínimo para identificar el movimiento; no se repite en
  las pestañas.
- **Contador en la pestaña de novedades** (`Novedades y comentarios (2)`), usando
  `newsCount` y `commentCount`.
- **La alerta de salida pendiente** se queda en Detalle, arriba, porque exige
  acción y no debe quedar escondida.
- **El formulario de comentario** vive junto a la lista: se comenta donde se lee.
- **La evidencia** va después de Visitante y antes de Reglas, en una sección propia;
  si no hay fotos o la petición falla, muestra su estado en vez de desaparecer.
- **Secciones enmarcadas**: Acceso, Autorizador, Visitante, Evidencia y Reglas van
  cada una en un rectángulo redondeado con borde, para separarlas de un vistazo.
- **Reutilizar `Tabs`** del design system y `DetailField` con su variante `inline`.
- **Móvil**: el diálogo ocupa el ancho y la lista de pestañas se puede deslizar.

## Bordes

- Movimiento sin novedad: la pestaña muestra «Sin novedad registrada» y la lista de
  comentarios vacía con su estado.
- Movimiento sin evidencia: sección con estado vacío, sin visor.
- Movimiento sin comentarios: contador en 0 y el formulario disponible.
- La pestaña activa se conserva mientras el diálogo siga abierto; al abrir otro
  movimiento vuelve a Detalle.
