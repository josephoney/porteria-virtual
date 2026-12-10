# Tasks: Íconos en las acciones de escaneo del guardia

## 1. App del guardia

- [x] 1.1 `scan-icons.tsx` con `IdCardIcon` y `KeypadIcon` (viewBox 24×24, trazo 1.8).
- [x] 1.2 "Escanear QR" lleva `ScanIcon` en blanco sobre la acción primaria
      (`src/screens/guard-scan.tsx`).
- [x] 1.3 "Escanear cédula" lleva `IdCardIcon` y "Ingresar cédula" `KeypadIcon`, ambos en
      `colors.text` porque son acciones secundaria y fantasma (`src/components/identity-check.tsx`).
- [x] 1.4 La etiqueta de texto se conserva en los tres botones.

## 2. Verificación

- [x] 2.1 Gates: `tsc --noEmit` de la app, eslint, prettier y `openspec validate --strict`.
- [ ] 2.2 En el dispositivo: abrir Escaneo y confirmar que los tres botones muestran su ícono y su
      texto, y que la fila no se desborda.
