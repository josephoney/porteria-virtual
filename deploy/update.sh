#!/usr/bin/env bash
# Actualiza el stack de staging: trae el código, reconstruye lo que cambió y
# reemplaza los contenedores. Pensado para correr en el servidor desde la raíz
# del repo.
#
#   bash deploy/update.sh              # trae el último commit de master
#   GIT_SHA=<sha> bash deploy/update.sh  # deja el repo en ese commit exacto
#
# Lo usa .github/workflows/deploy.yml con GIT_SHA para desplegar siempre el
# commit que CI validó, y con un SHA anterior para volver atrás.
#
# Requiere que .env.staging exista en la raíz (no se versiona).

set -euo pipefail

cd "$(dirname "$0")/.."

COMPOSE_FILE=docker-compose.staging.yml
ENV_FILE=${ENV_FILE:-.env.staging}

if [[ ! -f "$ENV_FILE" ]]; then
	echo "Falta $ENV_FILE. Copiá .env.staging.example y completá los secretos." >&2
	exit 1
fi

echo "==> Trayendo cambios"
if [[ -n "${GIT_SHA:-}" ]]; then
	# El despliegue automático pasa el SHA exacto que ya pasó los gates de CI.
	# `checkout -B` coloca la rama master local en ese commit: hacia adelante es
	# un avance normal y hacia atrás sirve como rollback. Falla si hay cambios
	# locales sin confirmar, así que nunca pisa trabajo hecho a mano en el server.
	git fetch origin
	echo "    dejando master en $GIT_SHA"
	git checkout -B master "$GIT_SHA"
else
	git pull --ff-only
fi

echo "==> Construyendo y levantando"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --build

# Cada rebuild deja la imagen anterior ocupando disco. Con 52 GB alcanza para
# mucho, pero es mejor no descubrirlo cuando el disco esté lleno.
echo "==> Limpiando imágenes sin uso"
docker image prune -f

echo "==> Estado"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps --format '{{.Service}} {{.Status}}'
