# Tasks: Lectura del pase y nombre de la estructura

## 1. Servidor

- [x] 1.1 `buildLocationPath` compone el path con los niveles de la jerarquía y ya no antepone
      `structure.name` (`server/api/src/services/location-path.service.ts`). La columna `name`
      sigue existiendo y la usa la migración de unificación.
- [x] 1.2 `ScanPassResponse` expone `communityName` (`packages/shared/src/dto/passes.ts`) y
      `access-scan.service.ts` la resuelve junto con la zona horaria y la devuelve en las
      respuestas autorizadas y denegadas.

## 2. App del guardia

- [x] 2.1 `formatValidityLines` (`src/lib/format.ts`) lee la vigencia en dos renglones con
      `DD/MM/AA · HH:MM`; `DetailRow` acepta `lines`.
- [x] 2.2 El escaneo muestra `Destino` por niveles, `Acceso` como
      `comunidad · puerta` y `Vigencia` en dos renglones (`src/screens/guard-scan.tsx`).
- [x] 2.3 La verificación por documento usa la misma vigencia (`src/components/identity-check.tsx`).

## 3. Dashboard

- [x] 3.1 El árbol de unidades ya no muestra `Estructura · {nombre}`: titula los niveles
      (`src/components/admin/StructureTreeWorkspace.tsx`).
- [x] 3.2 El resumen de autorización y la confirmación de carga masiva muestran la vigencia en
      dos renglones con el mismo formato corto (`ResidentAuthorizationNewPage.tsx`,
      `ResidentAuthorizationBulkPage.tsx`).

## 4. Verificación

- [x] 4.1 En la consola, la pestaña "Esquema" de Estructura ya no muestra el nombre de la
      estructura: titula "Niveles de la jerarquía" y el resumen de niveles (verificado con
      Playwright contra el dev server, 1280×900, sin errores de página).
- [ ] 4.2 En la app: escanear un pase y revisar la hoja (`Destino` sin "Estructura principal",
      `Acceso` con comunidad y puerta, `Vigencia` en dos renglones). Las baldosas de evidencia se
      verifican en el change `add-scan-extra-evidence`.
- [x] 4.3 Gates: `tsc` del API y de la app, `tsc -b` del dashboard, eslint, prettier y
      `openspec validate --strict` (124 items, 0 fallos).
