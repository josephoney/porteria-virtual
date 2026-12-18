# Despliegue de producción — Portería Virtual

Este directorio contiene el stack mínimo para correr Portería Virtual en un servidor con Docker: Postgres, API, signaling, MQTT bridge opcional y Caddy como reverse proxy con TLS automático.

## Requisitos

- Un servidor Linux con Docker Engine 24+ y Docker Compose v2.
- Puertos **80** y **443** abiertos (Caddy gestiona los certificados Let's Encrypt).
- Tres registros DNS apuntando al servidor:
  - `app.<dominio>` → dashboard.
  - `pases.<dominio>` → página pública de pases.
  - `residente.<dominio>` → app del residente (PWA).
- Opcional: un cuarto registro `api.<dominio>` si querés exponer la API en un host separado. Por defecto el dashboard y pass-web proxyean `/api` al mismo origen, así que no es necesario.

## 1. Preparar variables

```bash
cd deploy
cp .env.production.example .env.production
```

Editá `.env.production` y cambiá como mínimo:

- `DASHBOARD_HOST`, `PASS_WEB_HOST`, `RESIDENT_APP_HOST`, `ACME_EMAIL`.
- `POSTGRES_PASSWORD`.
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, `PASS_QR_SECRET`, `INTERNAL_API_KEY`.

Generá secretos fuertes:

```bash
openssl rand -hex 32
```

La API **no arranca en producción** si detecta secretos por defecto, URLs sin HTTPS, `COOKIE_SECURE` distinto de `true`, CORS vacío o contraseña de Postgres por defecto.

## 2. Levantar el stack

```bash
cd deploy
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Servicios:

| Servicio      | Rol                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| `db`          | Postgres 16 con volumen `pgdata`.                                                                    |
| `migrate`     | Aplica migraciones Drizzle y termina.                                                                |
| `api`         | API Fastify en `:3000` (solo red interna).                                                           |
| `signaling`   | Socket.IO para llamadas y WebRTC en `:3001` (solo red interna).                                      |
| `mqtt-bridge` | Puente MQTT para relés en `:3002` (perfil opcional `mqtt`).                                          |
| `web`         | Caddy: dashboard en `app.*`, pass-web en `pases.*`, PWA del residente en `residente.*`, TLS y proxy. |

Verificá:

```bash
curl -fsS https://app.<dominio>/health
curl -fsS https://app.<dominio>/ready
curl -fsS https://app.<dominio>/api/version
```

`/ready` devuelve `503` si la base no responde. `/metrics` expone métricas Prometheus; recomendamos bloquearlo a nivel de red o firewall.

## 3. Primer administrador

El seed de demo está deshabilitado en producción (`SEED_DEMO_DATA=false`). El bootstrap crea la organización, la comunidad, el primer `org_admin`, un acceso inicial y, opcionalmente, el platform admin.

1. Completá las variables `BOOTSTRAP_*` en `.env.production`. La contraseña debe tener al menos 12 caracteres y no puede ser `porteria123`.
2. Ejecutá el bootstrap una sola vez:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml \
  --profile bootstrap run --rm bootstrap
```

3. Iniciá sesión con `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD`. Si `BOOTSTRAP_PLATFORM_ADMIN=true`, la cuenta también accede a la consola de plataforma.
4. El script es idempotente: si la cuenta ya existe, reutiliza la organización, la comunidad y el acceso. Para rotar la contraseña, poné `BOOTSTRAP_FORCE_PASSWORD=true` y volvé a ejecutarlo.

## 4. Backups

`deploy/backup.sh` arma un paquete diario con la base de datos, los assets subidos y el archivo de secretos. Corre `pg_dump` dentro del contenedor `db`, así que toma usuario y base del entorno que compose ya le inyectó en vez de hardcodearlos.

```bash
bash deploy/backup.sh                       # prueba manual
RETENTION_DAYS=30 bash deploy/backup.sh     # retención más larga
```

Para que sea diario, agregalo al cron del usuario que despliega (`crontab -e`). Los scripts del repo no llevan bit de ejecución, así que se invocan con `bash` explícito:

```text
15 3 * * * bash /home/ubuntu/porteria/deploy/backup.sh >> /home/ubuntu/backups/backup.log 2>&1
```

Guarda N días de paquetes en `~/backups` (7 por defecto) y aborta si el volcado queda vacío o no empieza con `PGDMP`: es preferible un respaldo fallido visible que un `tar.gz` corrupto que reemplace al bueno del día anterior. Los certificados de Caddy no se respaldan porque se reemiten solos en cuanto el DNS apunta al servidor.

Copiá los paquetes fuera del servidor: mientras el único ejemplar quede en el mismo VPS, una pérdida del proveedor se lleva la base y los assets juntos. Al menos una vez por semana, desde tu máquina:

```powershell
scp ubuntu@ip-del-vps:/home/ubuntu/backups/vps-backup-FECHA.tar.gz C:\Respaldos\Porteria\
```

Para restaurar, el orden que funciona es levantar la base vacía, esperar a que esté sana y recién ahí volcar:

```bash
tar xzf vps-backup-FECHA.tar.gz
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d db
# `docker compose ps` debe mostrar db como (healthy) antes de continuar
docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T db \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' \
  < vps-backup-FECHA/database.dump
docker run --rm -v porteria_assets-data:/data -v "$(pwd)/vps-backup-FECHA":/backup:ro alpine \
  tar xzf /backup/uploads.tar.gz -C /data
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build
```

- Probá una restauración al menos una vez por trimestre.
- El volumen `uploads` contiene los assets locales; también debe respaldarse. Si movés el almacenamiento a S3 (`ASSET_STORAGE=s3`), el proveedor maneja esa copia y el `tar` de assets deja de ser necesario.

## 5. Actualizaciones

```bash
git pull
cd deploy
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

El servicio `migrate` corre antes que `api`. Si una migración falla, `api` no arranca.

### 5.1 Despliegue automático desde GitHub Actions

`.github/workflows/deploy.yml` se activa cuando el workflow **CI** termina verde
en `master` y ejecuta `deploy/update.sh` en el servidor por SSH. No duplica los
gates: si el commit no pasa typecheck, migraciones o tests, no se despliega.

Se puede correr a mano desde **Actions → Deploy → Run workflow**. Con el campo
`sha` vacío despliega el último commit probado; con un SHA anterior de `master`
hace rollback (el script hace `git checkout -B master <sha>`).

**Clave SSH de despliegue.** Generá un par sin passphrase y publicá la pública
en `~/.ssh/authorized_keys` del servidor:

```bash
ssh-keygen -t ed25519 -f deploy_key -C "github-actions@porteria" -N ''
```

Opcional pero recomendado: recortar capacidades de la clave en
`authorized_keys`. **No** uses `command="..."` forzado: SSH descarta el comando que
envía el workflow, así que `GIT_SHA` no llegaría al servidor y el rollback por la
variable `sha` dejaría de funcionar (desplegaría siempre la cabeza de `master`).

```text
no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 AAAA... github-actions@porteria
```

La clave sólo debe poder ejecutar el despliegue: usá un usuario sin permisos
globales si tu proveedor lo permite, o restrictiva en el `sudoers` para el
comando de `docker compose`.

**Configurar en GitHub** (Settings → Secrets and variables → Actions):

| Nombre               | Tipo     | Valor                                                         |
| -------------------- | -------- | ------------------------------------------------------------- |
| `DEPLOY_SSH_KEY`     | Secret   | Clave **privada** completa (`deploy_key`).                    |
| `DEPLOY_SSH_HOST`    | Variable | IP o hostname del VPS.                                        |
| `DEPLOY_SSH_HOSTKEY` | Variable | Línea de `known_hosts` del host (fija la clave del servidor). |
| `DEPLOY_HEALTH_URL`  | Variable | `https://app.<dominio>/health`.                               |
| `DEPLOY_SSH_USER`    | Variable | `root` si se omite.                                           |
| `DEPLOY_SSH_PORT`    | Variable | `22` si se omite.                                             |
| `DEPLOY_REPO_PATH`   | Variable | `/root/porteria` si se omite.                                 |

La clave del host se obtiene con `ssh-keyscan <host> -p 22`. Sin
`DEPLOY_SSH_HOSTKEY`, el workflow la acepta por TOFU en la primera conexión y
avisa con un warning.

**Aprobación manual.** El job usa el environment `production`. Para que exija
confirmación: Settings → Environments → `production` → **Required reviewers**.
Hasta configurarlo, el despliegue es automático tras CI.

**Qué despliega.** `deploy/update.sh` corre el stack de staging
(`docker-compose.staging.yml` con `.env.staging`). Para el stack de producción de
este directorio hay que pasarle `COMPOSE_FILE`/`ENV_FILE` o duplicar el workflow.

**Limitaciones.** `workflow_run` sólo reconoce el archivo si ya existe en la rama
por defecto: el push que lo agrega no se despliega a sí mismo, hay que lanzarlo
una vez a mano. El runner necesita ver el puerto 443 del servidor para la
verificación de salud; si el firewall lo restringe, quitar `DEPLOY_HEALTH_URL`.

## 6. App del residente (PWA)

El mismo contenedor `web` sirve la app del residente en `RESIDENT_APP_HOST`. La construye
`deploy/web.Dockerfile` con `expo export -p web` y la deja en `/srv/movil`; Caddy la sirve
en la raíz de ese subdominio y proxya `/api` al API, así que el teléfono nunca hace
peticiones cruzadas.

Dos cosas se hornean en el bundle y exigen reconstruir la imagen si cambian:

- `EXPO_PUBLIC_API_URL` → la URL pública del subdominio.
- `VITE_RESIDENT_APP_URL` → el enlace "Abre la app en tu teléfono" del login del
  dashboard. Si queda vacío, el enlace no se muestra.

En `docker-compose.staging.yml` y `deploy/docker-compose.prod.yml` ambos salen de
`${RESIDENT_APP_HOST}`. El subdominio tiene que existir en el DNS antes de levantar el
stack: sin él Caddy no puede emitir el certificado y la interpolación de Compose falla a
propósito.

## 7. MQTT (opcional)

El perfil `mqtt` levanta `mqtt-bridge`, pero **no** levanta un broker. Configurá `MQTT_HOST`/`MQTT_PORT` para apuntar a tu Mosquitto o broker gestionado. Si no usás relés, no levantes el perfil:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

## 8. Logs y métricas

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f api
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

- Logs JSON de Fastify con `requestId`; los tokens de pases públicas se redaccionan.
- Métricas Prometheus en `/metrics`.
- Ver `docs/observability.md` para alertas recomendadas.

## 9. Troubleshooting rápido

| Síntoma                | Revisar                                                                |
| ---------------------- | ---------------------------------------------------------------------- |
| `api` no arranca       | `docker compose logs api`; casi siempre es una variable de producción. |
| `migrate` falla        | Credenciales de Postgres, conectividad `db`, migraciones pendientes.   |
| `502` en el dashboard  | `api` caído o Caddy no puede resolver `api:3000`.                      |
| QR inválido            | `PASS_QR_SECRET` distinto entre instancias o QR vencido (24 s).        |
| Socket.IO no conecta   | Caddy no está proxyeando `/socket.io/*` a `signaling:3001`.            |
| Pass-web no abre el QR | Link ya vinculado a otro dispositivo; regenerar link.                  |
| La PWA no carga datos  | `EXPO_PUBLIC_API_URL` quedó vieja en el bundle; reconstruir `web`.     |

Para incidentes detallados, ver `docs/runbook-produccion.md`.
