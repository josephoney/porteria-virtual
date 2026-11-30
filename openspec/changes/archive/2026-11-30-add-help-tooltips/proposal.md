# Proposal: ayudas contextuales con icono

## Why

Hoy los textos de ayuda viven como párrafos debajo de los campos. Ocupan espacio
vertical, rompen el ritmo del formulario y en pantallas densas compiten con los
errores y las etiquetas. La plataforma necesita una ayuda consistente, discreta y
accesible.

## What Changes

- Un componente reutilizable **HelpHint**: icono de interrogante junto a la
  etiqueta y tooltip con el texto de ayuda.
- **Primera fase**: migrar autenticación, organización, usuarios, invitaciones,
  estructura y logo.
- El resto de áreas (accesos, residentes, pases, guardia, bitácora y plataforma)
  se migra en un change aparte.
- Mantener visibles los textos que no deben esconderse: errores, advertencias,
  consentimiento, condiciones legales y ayudas largas.
- Interacción estándar: hover con retardo, foco inmediato, cierre con `Esc`,
  soporte táctil y contenido anunciado por lectores de pantalla.
- Auditoría previa: hay ~121 coincidencias de ayuda/descripción en ~20 archivos,
  y no todas son candidatas.

## Impact

- UI kit (`HelpHint`, tooltip, popover).
- Formularios de autenticación, organización, usuarios, invitaciones y
  estructura.
- Pruebas de teclado y ayuda contextual.
- Documentación de patrones de ayuda.
