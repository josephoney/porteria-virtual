# Propuesta: lenguaje visual Corporate Premium

## Por qué

La plataforma arrastra el preset `mist` de shadcn: tarjetas gris verdoso, un
secundario ámbar que aparece en badges y acentos, radios de 4 px y Geist como
tipografía. Funciona, pero no comunica lo que la plataforma es: administración de
comunidades y control de accesos para empresas. La referencia que se busca
(Linear, Stripe, Vercel) se apoya en blanco, gris suave y azul marino, con bordes
finos y jerarquía tipográfica clara.

Este cambio construye ese lenguaje una sola vez, en tokens, y lo valida en las dos
pantallas que más lo necesitan: **Administración → Usuarios** y
**Administración → Comunidades** (tabla, panel desplegable y carga de logo).

## Qué cambia

- `theme.css` pasa a una paleta Corporate Contrast: navy `#142B59` como texto y
  estructura, primario `#3157A4`, interactivo `#3478B9`, fondo `#E9EFF7`,
  superficies blancas, secundario `#DFE9F8`, acento `#D3E3F9`, bordes `#CFDCEC`
  y texto de apoyo `#55657D`. Los fondos y secundarios llevan tinte azul para que
  los bloques se distingan sin recurrir a gris puro consecutivo.
- Tokens de estado propios (`state-info`, `state-success`, `state-warning`,
  `state-danger`, `state-neutral`) con fondo suave y texto del mismo tono, usados
  por las variantes de `Badge`.
- Tipografía **Inter** autoalojada con `@fontsource-variable/inter`; Geist Mono se
  mantiene para datos técnicos.
- Radio base 8 px, bordes de 1 px y sombras discretas.
- Piloto visual: tabla de Usuarios, tabla y panel desplegable de Comunidades y el
  componente de carga de logo.
- `docs/design-system.md` documenta la paleta y el criterio.

## Fuera de alcance

- Apps móvil, kiosco y pass-web: tienen su propio tema y no entran en esta etapa.
- Cambiar la librería de íconos: Remixicon ya es lineal y consistente; migrar a
  Lucide toca cada archivo sin cambiar el resultado visual, así que queda como
  cambio aparte si se decide.
- Lógica de negocio, API, permisos, rutas o textos.
- Modo oscuro se conserva: se redefinen sus tokens con equivalentes navy, sin
  rediseñar pantallas oscuras una por una.

## Capacidades

- **Modificada**: `design-system-foundations` (_Single source of design tokens_).
- **Agregada**: `design-system-foundations` (_Corporate visual language_).

## Impacto

- `apps/dashboard/src/styles/theme.css`
- `apps/dashboard/src/index.css` e import de Inter en `package.json`
- `apps/dashboard/src/components/ui/logo-upload.tsx`
- `apps/dashboard/src/components/admin/AdminPanel.tsx` (panel desplegable)
- `docs/design-system.md`, `docs/theme-system.md`
