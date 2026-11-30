# Centro de operación del guardia

El panel `/guard` cambia según el rol:

- **Guardia**: sus datos, su turno (iniciar, cambiar acceso, cerrar) y su bitácora.
- **Admin de comunidad / org admin**: el centro de operación del acceso elegido.

## Selectores

- **Comunidad**: solo `org_admin` (y plataforma). El `community_admin` la tiene fija.
- **Acceso**: obligatorio para ver el roster y la bitácora. La selección queda en la
  URL (`?community=...&access=...`) para sobrevivir a un refresh.

## Turnos del día

Lista **solo a los guardias asignados** a ese acceso (puesto de trabajo). No hay
filas de relevo: si no está asignado, no aparece.

Cada fila muestra:

| Estado | Qué se ve |
|---|---|
| Activo | Badge verde con animación de respiración y hora de entrada |
| En otro acceso | Su turno abierto está en otro acceso |
| Sin turno hoy | Asignado, pero no abrió turno |
| Turno cerrado | Entrada y salida del día |

Los activos van primero, por hora de entrada descendente; el resto, por nombre.
La animación se desactiva con `prefers-reduced-motion`.

## Detalle del guardia

Al hacer clic en la fila se abre el detalle:

- Nombre y apellido, cédula, teléfono, correo.
- RH, jefe (nombre y teléfono) y contacto de emergencia (nombre y teléfono).
- Puesto asignado y turnos de hoy.
- Campos vacíos como `—`.

El admin puede editar el perfil desde el detalle. El guardia lo completa desde
«Mi perfil» en su propio panel. El perfil vive en `guard_profiles` (uno a uno con
la persona) y la edición queda registrada en `updated_by_person_id`/`updated_at`.

## Bitácora de hoy

- Rango `00:00` a `23:59:59` del día local de la comunidad.
- Incluye ingresos, salidas, denegaciones y eventos de inicio/fin de turno.
- Se reinicia a medianoche local.
- La bitácora general conserva todo el histórico.

## Histórico de turnos

Está en **Análisis → Turnos**, debajo de «Bitácora de ingresos»:

- Visible para `org_admin` y `community_admin`.
- Filtros: acceso, rango de fechas (última semana por defecto) y estado.
- Exportación **CSV** y **PDF** con los filtros activos.
- Un turno que cruza la medianoche pertenece al día de su entrada.

## Fuera de alcance

- El rol **operador** queda apagado por ahora.
- No hay programación de turnos futuros: el roster del día se basa en la
  asignación y en los turnos registrados.
