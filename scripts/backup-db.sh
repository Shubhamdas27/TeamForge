#!/usr/bin/env bash
set -euo pipefail

# TeamForge daily compressed PostgreSQL backup (mirrors managed Neon daily PITR backups)
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
TARGET_FILE="${BACKUP_DIR}/teamforge_${TIMESTAMP}.dump"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is not set." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"
pg_dump --format=custom --no-owner --no-acl "${DATABASE_URL}" --file "${TARGET_FILE}"
find "${BACKUP_DIR}" -name "teamforge_*.dump" -type f -mtime +"${RETENTION_DAYS}" -delete
echo "Backup written to ${TARGET_FILE}"
