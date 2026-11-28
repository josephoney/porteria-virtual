# Tasks: acceso a unidades de uso común

## 1. Datos y tipos

- [ ] 1.1 Migración: `location_units.usage_kind` y `shared_capacity`, con check y backfill a `private`.
- [ ] 1.2 Migración: `shared_unit_scopes` con unicidad por unidad común y nodo.
- [ ] 1.3 Migración: `shared_access_restrictions` con `target_kind`, `role_filter`, `status` e índices.
- [ ] 1.4 Esquema Drizzle y tipos compartidos (`UsageKind`, `SharedScopeRule`, `SharedAccessRestriction`).

## 2. Estructura

- [ ] 2.1 Aceptar `usageKind` en el alta y la edición de nodos, validando que no tenga hijos.
- [ ] 2.2 Rechazar invitaciones y asignaciones de residentes a unidades comunes.
- [ ] 2.3 Excluir las unidades comunes de los conteos de viviendas.
- [ ] 2.4 Exponer `usageKind` en el árbol y en el listado de unidades.
- [ ] 2.5 Rechazar el alta de hijos bajo una zona común (`shared_unit_cannot_have_children`).

## 3. Alcance

- [ ] 3.1 Servicio de alcance efectivo: padre por defecto, `allow` explícito y `deny` que gana.
- [ ] 3.2 Endpoints `GET` y `PUT /api/shared-units/:id/scope` con validación de permisos.
- [ ] 3.3 Evento `shared_scope.updated` con el detalle del cambio.

## 4. Restricciones

- [ ] 4.1 Endpoints para listar, crear y revocar restricciones.
- [ ] 4.2 Coincidencia por membresía, por nodo y por rol, con vigencia.
- [ ] 4.3 Motivo obligatorio y eventos de creación y revocación.

## 5. Emisión de pases

- [ ] 5.1 Validar alcance y restricciones al emitir un pase a una unidad común.
- [ ] 5.2 Códigos de error `shared_destination_out_of_scope`, `shared_access_restricted` y `shared_unit_not_active`.
- [ ] 5.3 Override auditado para administradores y bloqueo para plataforma.
- [ ] 5.4 Incluir las zonas comunes en el listado de destinos del residente.

## 6. Dashboard

- [ ] 6.1 Casilla "Uso común" en el diálogo de nodo, visible solo en nodos sin hijos.
- [ ] 6.2 Distintivo "Común" en el esquema con color propio.
- [ ] 6.3 Panel de alcance con alta y baja de reglas.
- [ ] 6.4 Panel de restricciones con motivo y vigencia.

## 7. App de residentes

- [ ] 7.1 Sección "Zonas comunes" en el formulario de pase.
- [ ] 7.2 Mostrar el motivo cuando la zona está restringida.

## 8. Pruebas y documentación

- [ ] 8.1 Unitarias del cálculo de alcance y de la coincidencia de restricciones.
- [ ] 8.2 Integración: autorización en alcance, fuera de alcance, restringido y override.
- [ ] 8.3 E2E: marcar un nodo sin hijos como común, restringir una membresía y comprobar el bloqueo.
- [ ] 8.4 Actualizar `docs/` con el flujo de zonas comunes.
