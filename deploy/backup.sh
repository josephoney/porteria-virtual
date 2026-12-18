#!/usr/bin/env bash
# Respaldo del stack de staging: base de datos, assets subidos y archivo de
# secretos. Pensado para correr todos los días desde cron en el servidor.
#
#   bash deploy/backup.sh                    # ~/backups, retención de 7 días
#   RETENTION_DAYS=30 bash deploy/backup.sh  # retención más larga
#
# Los certificados de Caddy (caddy-data/caddy-config) no se respaldan: se
# reemiten solos en cuanto el DNS apunta a esta máquina. Lo que sí es
# irrecoverable es el volumen de Postgres, el volumen de uploads y .env.staging.
#
# Ojo: mientras el único ejemplar quede en el mismo VPS, perder el servidor se
# lleva la copia también. Conviene bajar el .tar.gz a otro lado al menos una vez
# por semana; el procedimiento está en deploy/README.md, sección 4.

set -euo pipefail

cd "$(dirname "$0")/.."

COMPOSE_FILE=docker-compose.staging.yml
ENV_FILE=${ENV_FILE:-.env.staging}
PROJECT=${PROJECT:-porteria}
BACKUP_ROOT=${BACKUP_ROOT:-$HOME/backups}
RETENTION_DAYS=${RETENTION_DAYS:-7}

if [[ ! -f "$ENV_FILE" ]]; then
	echo "Falta $ENV_FILE. Sin él no hay secretos que respaldar." >&2
	exit 1
fi

STAMP=$(date +%F)
OUT="$BACKUP_ROOT/vps-backup-$STAMP"
ARCHIVE="$BACKUP_ROOT/vps-backup-$STAMP.tar.gz"

mkdir -p "$BACKUP_ROOT" "$OUT"

# Si algo falla a mitad, no dejamos un directorio parcial que el día siguiente
# se confunda con un respaldo completo.
trap 'rm -rf "$OUT"' EXIT

echo "==> Respaldando a $BACKUP_ROOT"

echo "    Volcando la base"
# pg_dump corre dentro del contenedor y toma usuario y base del entorno que
# compose ya le inyectó: no hay que adivinarlos ni parsear el archivo de env.
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T db \
	sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' >"$OUT/database.dump"

# Un dump vacío o corrupto es peor que ningún respaldo, así que cortamos acá y
# no pisamos el paquete bueno del día anterior.
[[ -s "$OUT/database.dump" ]] || {
	echo "    ERROR: el dump quedó vacío" >&2
	exit 1
}
MAGIC=$(head -c 5 "$OUT/database.dump")
[[ "$MAGIC" == "PGDMP" ]] || {
	echo "    ERROR: el dump no empieza con PGDMP; pg_dump no produjo un volcado" >&2
	exit 1
}
echo "    base: $(du -h "$OUT/database.dump" | cut -f1)"

echo "    Empaquetando assets"
docker run --rm -v "${PROJECT}_assets-data:/data:ro" -v "$OUT:/backup" alpine \
	tar czf /backup/uploads.tar.gz -C /data .

echo "    Copiando secretos"
cp "$ENV_FILE" "$OUT/.env.staging"
chmod 600 "$OUT/.env.staging"

echo "    Cerrando el paquete"
tar czf "$ARCHIVE" -C "$BACKUP_ROOT" "vps-backup-$STAMP"
[[ -s "$ARCHIVE" ]] || {
	echo "    ERROR: el paquete quedó vacío" >&2
	exit 1
}

echo "    Borrando respaldos con más de $RETENTION_DAYS días"
find "$BACKUP_ROOT" -maxdepth 1 -name 'vps-backup-*.tar.gz' -mtime +"$RETENTION_DAYS" -delete

echo "==> Listo: $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"