## ADDED Requirements

### Requirement: Pass pauses after a denied entry

The system SHALL pause the QR of a pass when a guard denies its entry.

#### Scenario: Denegación de entrada

- **WHEN** el guardia deniega una entrada
- **THEN** el pase queda con `qr_paused_at`
- **THEN** el escaneo y la bitácora conservan el motivo de la denegación

#### Scenario: Nuevo escaneo

- **WHEN** se escanea el QR de un pase pausado para entrar
- **THEN** la respuesta es denegada con `pass_paused`
- **THEN** se escribe una entrada `scan_denied` en la bitácora

#### Scenario: Denegación de salida

- **WHEN** el guardia deniega una salida
- **THEN** el pase no se pausa

### Requirement: Reactivation

The system SHALL let the resident reactivate a paused pass.

#### Scenario: Reactivar

- **WHEN** el residente pulsa reactivar sobre un pase pausado
- **THEN** `qr_paused_at` y `qr_paused_reason` quedan vacíos
- **THEN** el ticket vuelve al estado que corresponda por sus datos
- **THEN** el siguiente escaneo se evalúa con las reglas normales

#### Scenario: Rotación del token

- **WHEN** el QR rota automáticamente mientras el pase está pausado
- **THEN** la pausa se mantiene

#### Scenario: Solo el dueño

- **WHEN** otra persona intenta reactivar el pase
- **THEN** la respuesta es `403` o `404`

#### Scenario: Desde la app del residente

- **WHEN** el residente abre un pase pausado en la app móvil
- **THEN** el detalle no genera el QR y muestra el botón Reactivar QR
- **THEN** al reactivarlo el QR vuelve y el estado pasa a pendiente de ingreso

#### Scenario: El dashboard abierto se entera

- **WHEN** el residente reactiva desde la app y el dashboard está abierto
- **THEN** el dashboard recibe el evento del stream de pases
- **THEN** la fila deja de mostrar «Pausada» sin recargar la página
### Requirement: Status badge coherence

The pass status badges SHALL use the same tone on the resident app, the guard app and the
dashboard.

#### Scenario: Activo

- **WHEN** un pase está activo
- **THEN** el badge «Activo» es verde en todas las superficies

#### Scenario: Activo y pausado

- **WHEN** un pase está activo pero pausado
- **THEN** se muestran dos badges: «Activo» en verde y «Pausado» en rojo

#### Scenario: Activo y dentro

- **WHEN** un pase está activo y el visitante está dentro
- **THEN** se muestran «Activo» en verde y «Dentro» en naranja

#### Scenario: Estados finales

- **WHEN** el pase está usado, vencido o revocado
- **THEN** el badge principal usa el tono neutro o rojo correspondiente, igual en todas las superficies
