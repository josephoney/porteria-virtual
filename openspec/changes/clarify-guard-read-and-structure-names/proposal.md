# Proposal: Lectura del pase y nombre de la estructura

## Why

En la puerta, la lectura del ticket confunde:

- **El destino arrastra el nombre de la estructura.** El escaneo mostraba
  `Estructura principal / Torre Norte / Piso 2 / A-201`. Como una comunidad tiene una sola
  estructura (`location-structure-singleton`), ese nombre no distingue nada: sólo alarga el
  renglón y se repite en tickets, bitácora e invitaciones.
- **El nombre no se puede editar.** El API lo pide y el dashboard lo fija en "Estructura
  principal" sin campo en el formulario (`StructureForm.tsx`), así que se muestra algo que
  nadie eligió y nadie puede corregir.
- **El acceso se lee a medias.** El escaneo exponía el punto de acceso pero no la comunidad,
  y el guardia necesita las dos partes: `Comunidad · Puerta`.
- **La vigencia va en una sola línea.** `8/12/26, 14:30 → 10/12/26, 23:59` se lee de corrido y
  con el orden de fecha del locale; en la puerta hace falta `DD/MM/AA · HH:MM`, inicio en un
  renglón y fin en el siguiente.

## What Changes

- **El nombre de la estructura queda interno.** `buildLocationPath` compone el path con los
  niveles de la jerarquía (sección → … → unidad) y ya no antepone `structure.name`. El
  dashboard deja de mostrar `Estructura · {nombre}` en el árbol y titula sólo los niveles. La
  columna `name` se conserva porque el esquema la exige y la migración de unificación la usa.
- **El escaneo expone `communityName`.** `ScanPassResponse` suma la comunidad del pase para que
  el acceso se lea completo; `access-scan.service.ts` la resuelve junto con la zona horaria.
- **Destino y acceso en la app.** "Destino" muestra sólo los niveles; "Acceso" muestra
  `Comunidad · Puerta`.
- **Vigencia en dos renglones** con `formatValidityLines` (`Desde 08/12/26 · 14:30` /
  `Hasta 10/12/26 · 23:59`, o `Sin fecha de fin`), en el escaneo, en la verificación por
  documento y en los resúmenes de autorización del dashboard (alta y carga masiva).

## Non-goals

- No se elimina la columna `location_structures.name` ni se migra la base: sigue siendo el
  identificador interno de la estructura única de cada comunidad.
- No cambia el formato del destino del selector de autorizaciones (`pass-destination.service`,
  separador `›`), que ya venía sin el nombre de la estructura.
- No se reformatea la columna "Vigencia" del listado de autorizaciones, que muestra sólo fechas
  en una celda de altura fija.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `location-structure-singleton`: agrega que el nombre de la estructura es interno y no aparece
  en la interfaz ni en los paths.
- `pass-destinations`: el escenario de lectura del escaneo pasa a decir que el path empieza en
  el nivel 1 y nunca incluye el nombre de la estructura.
- `zima-guard-scan`: "Scan result" describe Destino por niveles, Acceso como comunidad · puerta
  y la vigencia en dos renglones.

## Impact

- `server/api/src/services/location-path.service.ts`
- `server/api/src/services/access-scan.service.ts`
- `packages/shared/src/dto/passes.ts`
- `apps/zima-qr-access/src/lib/format.ts`
- `apps/zima-qr-access/src/components/detail-table.tsx`
- `apps/zima-qr-access/src/components/identity-check.tsx`
- `apps/zima-qr-access/src/screens/guard-scan.tsx`
- `apps/dashboard/src/components/admin/StructureTreeWorkspace.tsx`
- `apps/dashboard/src/pages/ResidentAuthorizationNewPage.tsx`
- `apps/dashboard/src/pages/ResidentAuthorizationBulkPage.tsx`
