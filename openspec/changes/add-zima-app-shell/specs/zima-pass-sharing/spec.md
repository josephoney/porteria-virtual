## REMOVED Requirements

### Requirement: Initial QR

**Reason**: el QR rotativo lo muestra el invitado en la página pública del pase, no el
residente. Dibujarlo en la app del residente obligaba a mantener un temporizador de 24 s y a
pedir un token que esa persona no necesita: el residente autoriza y comparte.

**Migration**: el QR sigue disponible en `/p/:token` (pass-web) y en
`GET /api/public/passes/:token/qr`. El detalle del residente conserva el estado del pase, la
pausa y la reactivación, que es lo único que esa persona puede accionar.

## MODIFIED Requirements

### Requirement: Share link

The app SHALL share the pass link with the native share sheet, using the link that is
already valid for that pass.

#### Scenario: Share

- **WHEN** the resident taps "Compartir QR"
- **THEN** the app opens the native share sheet with the `/p/:token` link of that pass
- **THEN** it does not ask to regenerate the link: the detail endpoint already returns the
  current one
- **THEN** the resident can send it by WhatsApp, email, or another installed app
- **THEN** the same sheet is where the link gets copied, so the screen has no separate copy
  button

#### Scenario: Shared text

- **WHEN** the link is shared
- **THEN** the message names who authorizes, who is authorized and where they are going:
  "<residente> autoriza a <visitante> a ingresar a <destino>. Abre el link: <url>"
- **THEN** the destination reads as a sentence, without the hierarchy separators of
  `locationPath`

#### Scenario: Link with no valid token

- **WHEN** the link already expired or the pass has no readable token
- **THEN** the app offers to generate a new one and warns that the previous link stops
  working
