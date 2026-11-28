# Proposal: acceso a unidades de uso común

## Why

Hoy toda unidad de último nivel es una vivienda: tiene residentes y solo ellos
autorizan pases hacia ella. Pero una comunidad también tiene espacios que no son
de nadie — piscina, salón social, cancha — y que muchos residentes deben poder
autorizar.

Sin un modelo explícito, esos espacios se resuelven mal: se crean como una
vivienda más (con residentes falsos), o se dejan fuera del sistema y el control
de acceso ocurre en la puerta.

Además la administración necesita poder **bloquear** a un residente o a un grupo
(por ejemplo, por mora) la autorización de ingresos a zonas comunes, sin tocar su
acceso a su propia vivienda.

## What Changes

- **Uso común en la estructura**: un nodo **terminal** (sin hijos, en cualquier nivel)
  puede marcarse como `shared` (uso común). No tiene residentes y no recibe
  invitaciones de vivienda.
- **Alcance por niveles**: por defecto el alcance es la rama del padre de la
  unidad común. La administración puede ampliarlo, acotarlo o excluir ramas con
  reglas `allow`/`deny` por nodo.
- **Autorización por pases**: cualquier miembro activo cuya unidad esté dentro
  del alcance puede emitir un pase hacia la unidad común, con el mismo ciclo de
  vida que un pase normal.
- **Restricciones administrativas**: la administración puede bloquear a una
  membresía o a una rama completa (opcionalmente por rol) para autorizar pases a
  zonas comunes, con motivo, vigencia opcional y revocación.
- **Trazabilidad**: eventos de marcado, cambios de alcance, restricciones y
  pases hacia destinos comunes.

## Impact

- **Datos**: nueva columna en `location_units` y dos tablas (`shared_unit_scopes`,
  `shared_access_restrictions`).
- **API**: validación de alcance y restricciones al emitir un pase; endpoints de
  alcance y restricciones; el listado de destinos incluye las zonas comunes.
- **Dashboard**: casilla "uso común" al crear o editar un nodo sin hijos, distintivo en el
  esquema y panel de alcance y restricciones.
- **App de residentes**: las zonas comunes aparecen como destinos cuando el
  residente está en alcance; si está restringido, se explica el motivo.
- **Bitácora**: tipos de evento nuevos.

## Non-goals

- Reservas por franja horaria y control de aforo bloqueante.
- Cobros o integración con cartera para levantar la restricción.
- Cambios en el escaneo del guardia: el pase se valida igual que hoy.
