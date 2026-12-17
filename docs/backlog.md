# Backlog

Ideas y deudas anotadas a propósito, sin implementar todavía. No son un
compromiso de fecha: es el registro de lo que sabemos que falta para no
redescubrirlo cada vez.

## App móvil

### Selector de contexto en la pantalla del residente

Al ocultar el header nativo de `app/home.tsx` para dejar la marca compacta, se
perdió la única forma de volver al selector de contexto.

- **Quién lo nota**: un residente con más de una membresía (`multi@porteria.local`
  es el caso de prueba) ya no puede cambiar de contexto sin cerrar sesión.
- **Propuesta**: un control discreto en la barra de la marca — ícono o texto
  «Cambiar contexto» — que navegue a `/context`. Debe verse sólo cuando el
  usuario tiene más de una membresía activa.
- **Por qué no se hizo ya**: el cambio de diseño era sólo JavaScript y no se
  quiso sumar navegación nueva en la misma pasada.

## Despliegue

### Respaldo de Postgres y de los assets fuera del servidor

Hoy la base vive en un volumen de Docker y **no hay ningún respaldo automático**.
El volumen sobrevive a un rebuild, pero se va con el disco, con un `DELETE` sin
`WHERE` o con la cancelación de la VPS. Los procedimientos manuales existen
(`deploy/README.md` §4, `docs/runbook-produccion.md` §10), pero nadie los corre.

Lo mismo vale para el volumen `assets-data` con los logos: son bytes en el mismo
disco que la base.

- Pendiente: un script que haga `pg_dump -Fc` desde el contenedor `db`, valide el
  archivo, suba el dump y su checksum a un bucket S3 compatible con retención
  configurable, y corra por timer.
- Antes de darlo por bueno hay que restaurarlo en staging y cronometrarlo: ese
  número es el RTO real.
- No requiere comprar nada: sirve cualquier bucket barato o incluso otro VPS.

### Producción gestionada: assets en S3 y base administrada

Decisión diferida a propósito. Hoy el despliegue es **un solo VPS con Postgres
self-hosted en volumen Docker**, y así se queda hasta que haga falta de verdad.

Se evalúa cuando aparezca alguna de estas señales:

- **Más de una instancia de API.** Con volumen local, un logo subido en la
  instancia A da 404 en la B.
- **Exigencia de auditoría o continuidad.** PITR, RTO/RPO por contrato o
  retención formal de la bitácora.
- **Assets que crecen.** Foto de visitante o de documento: ~300 KB por pase
  contra ~1 KB de dato relacional. Eso no va a la base.
- **Mudanza de proveedor o de región** sin copiar bytes a mano.

Camino previsto cuando llegue:

1. `ASSET_STORAGE=s3` con las variables `S3_*`. Ya está implementado en
   `server/api/src/services/asset-storage.service.ts`; no requiere código nuevo.
2. Postgres administrado con PITR. **Bloqueante conocido:**
   `packages/database/src/connection.ts` crea el `Pool` sin opción `ssl`, y los
   managed exigen TLS. Agregar `ssl` antes de apuntar `POSTGRES_HOST` al cluster.
3. Conservar el dump lógico además del PITR: el PITR no protege de una migración
   que corrompe datos de forma consistente.

Costo estimado del stack gestionado: ~USD 35–70/mes. No se justifica con el
volumen actual (~6–10 MB de datos nuevos por día, ~4 GB al año).

### Signaling para videollamadas

El compose de staging no incluye el servicio `signaling`, y Caddy no tiene ruta
para `/socket.io/`. El navegador falla el WebSocket con un 200 en lugar de 101.

- Falta un Dockerfile para `server/signaling` y la ruta en el Caddyfile.
- Mientras tanto, la mensajería y las llamadas no funcionan en staging.

### EAS Update

Permitiría publicar cambios de JavaScript sin recompilar el APK.

- Requiere configurar `expo-updates` y una rama de publicación.
- Hoy cada ajuste visual obliga a un build nuevo y a redistribuir el APK.

## Producto

### Auditoría de diseño UI/UX pendiente de trabajar

Hallazgos de la auditoría en vivo con navegador (2026-12-16, criterios de
checklist.design) listados como checkboxes en
`docs/auditoria-diseno-checklist.md`.

- Dashboard: 2 críticos (error de login en inglés; aria-labels en acciones de
  solo-icono), 5 mayores, 4 menores.
- App Zima residente: 3 mayores, 3 menores.
- Modo guardia: sin auditar — requiere teléfono real con APK; la pasada está
  descrita en la sección 3 del documento.

### iOS

El build de iOS funciona en EAS, pero instalar en un iPhone requiere Apple
Developer Program (99 USD/año) y registrar cada dispositivo.

- Alternativa gratuita para demos: Expo Go con `--tunnel`.

## Deuda técnica conocida

- `role="button"` en `<tr>` de las tablas expandibles: se corrigió, pero quedan
  componentes nuevos que deben seguir la misma regla (mantener el rol `row`).
- Tests del camino por documento en la app: cubiertos a nivel API, sin
  automatización de la interfaz porque vive en Expo.

## Pendientes de la última entrega

### Zonas comunes

- El spec `add-shared-unit-access` está escrito y validado, **sin implementar**:
  uso común en nodos terminales, alcance por ramas y restricciones administrativas.
- Hueco detectado: hoy una hoja dentro de una rama con `section_type = 'common_area'`
  puede recibir residentes e invitaciones porque sólo se valida «hoja + activa».
  Cerrarlo es un cambio pequeño e independiente del spec grande.

### Estructura

- E2E pendientes: generar 5×6 desde la interfaz (6.1) y comprobar el renombre de la
  pestaña y «Tipo de {nivel}» (6.2).
- Extender `schema-migration.integration.test.ts` con las columnas nuevas (1.5) y
  actualizar `docs/` del flujo de estructura (6.4).

### Almacenamiento y operación

- Migrar la evidencia fotográfica a S3 + lifecycle cuando termine el piloto local.
- El dashboard no actualiza en vivo Usuarios, Unidades, Puntos de acceso ni el
  resumen de comunidad; sólo la bitácora y los pases del residente.
- La app móvil no mantiene streams: recarga al enfocar la pantalla.
- `communities.evidence_mode` todavía no tiene pantalla de configuración.
