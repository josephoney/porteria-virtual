# Imagen web: compila las cuatro apps estáticas y las sirve con Caddy.
#
# Se construye desde la raíz del repo. Un solo contenedor atiende dashboard,
# pass-web, kiosco y la PWA del residente; Caddy decide por dominio y ruta.

FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app

# El API se sirve por el mismo origen que la PWA (Caddy proxya /api ahí), así
# que este valor es la URL pública del subdominio. Queda horneado en el bundle:
# cambiarlo exige reconstruir la imagen.
ARG EXPO_PUBLIC_API_URL
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
# Enlace "app para residentes" del login. Vacío = el dashboard no lo muestra.
ARG VITE_RESIDENT_APP_URL
ENV VITE_RESIDENT_APP_URL=$VITE_RESIDENT_APP_URL
# Sin telemetría ni prompts interactivos durante el export.
ENV CI=1 \
    EXPO_NO_TELEMETRY=1

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/dashboard/package.json apps/dashboard/
COPY apps/pass-web/package.json apps/pass-web/
COPY apps/kiosk/package.json apps/kiosk/
COPY apps/zima-qr-access/package.json apps/zima-qr-access/
RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/dashboard apps/dashboard
COPY apps/pass-web apps/pass-web
COPY apps/kiosk apps/kiosk
COPY apps/zima-qr-access apps/zima-qr-access

RUN pnpm --filter @porteria/shared build \
 && pnpm --filter @porteria/dashboard build \
 && pnpm --filter @porteria/pass-web build \
 && pnpm --filter @porteria/kiosk build \
 && pnpm --filter @porteria/zima-qr-access web:export

FROM caddy:2-alpine AS runtime
COPY --from=build /app/apps/dashboard/dist /srv/dashboard
COPY --from=build /app/apps/pass-web/dist /srv/p
# El kiosco se sirve desde /srv para respetar su base /kiosk/.
COPY --from=build /app/apps/kiosk/dist /srv/kiosk
# La PWA del residente va en su propio subdominio y en la raíz: el export pide
# rutas absolutas y el manifiesto declara `scope: /`.
COPY --from=build /app/apps/zima-qr-access/dist /srv/movil
COPY deploy/Caddyfile /etc/caddy/Caddyfile
EXPOSE 80 443
