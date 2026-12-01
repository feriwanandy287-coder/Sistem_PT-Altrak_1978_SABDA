#!/bin/bash

# ==============================================================================
# MySQL Database Backup Script untuk Host VPS SABDA
# Jalankan script ini dari cron host OS, bukan dari dalam kontainer Docker.
# ==============================================================================

# Ambil direktori kerja script
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Load environment variables dari file .env di root proyek
if [ -f "$DIR/../.env" ]; then
    set -a
    # shellcheck disable=SC1090
    source "$DIR/../.env"
    set +a
else
    echo "Error: File .env tidak ditemukan di root proyek!"
    exit 1
fi

# Fallback variabel database jika nama di .env berbeda
DB_NAME_VAL="${DB_NAME:-$MYSQL_DATABASE}"
DB_USER_VAL="${DB_USER:-$MYSQL_USER}"
DB_PASS_VAL="${DB_PASSWORD:-$MYSQL_PASSWORD}"

if [ -z "$DB_NAME_VAL" ] || [ -z "$DB_USER_VAL" ]; then
    echo "Error: Konfigurasi nama database atau user kosong!"
    exit 1
fi

# Konfigurasi Backup
BACKUP_DIR="${BACKUP_DIR:-/opt/sabda-system/backups/mysql}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/backup_${DB_NAME_VAL}_${TIMESTAMP}.sql.gz"
RETENTION_DAYS=${RETENTION_DAYS:-7}

# Pastikan direktori backup ada
mkdir -p "$BACKUP_DIR"

echo "=== Memulai Proses Backup Database [$(date)] ==="
echo "Target file: $BACKUP_FILE"

# Jalankan mysqldump melalui Docker Exec ke container sabda-db
if ! docker ps --format '{{.Names}}' | grep -qx 'sabda-db'; then
    echo "❌ ERROR: Container sabda-db tidak berjalan."
    exit 1
fi

set -o pipefail
docker exec sabda-db mysqldump -u"$DB_USER_VAL" -p"$DB_PASS_VAL" --no-tablespaces "$DB_NAME_VAL" | gzip > "$BACKUP_FILE"

# Periksa status kelulusan backup
if [ ${PIPESTATUS[0]} -eq 0 ]; then
    echo "✅ Backup berhasil dibuat secara lokal!"
    
    # ── Fitur Opsional: Off-site Backup ke AWS S3 ──
    if [ -n "$BACKUP_S3_BUCKET" ]; then
        echo "Mengunggah file backup ke AWS S3 ($BACKUP_S3_BUCKET)..."
        if command -v aws &> /dev/null; then
            aws s3 cp "$BACKUP_FILE" "s3://$BACKUP_S3_BUCKET/mysql/$(basename "$BACKUP_FILE")"
            if [ $? -eq 0 ]; then
                echo "✅ Upload ke S3 berhasil!"
            else
                echo "⚠️ Warning: Gagal mengunggah ke S3."
            fi
        else
            echo "⚠️ Warning: aws-cli tidak terinstall di host. Lewati upload S3."
        fi
    fi

    # ── Fitur Opsional: Off-site Backup ke Remote Server (via SCP) ──
    if [ -n "$BACKUP_REMOTE_HOST" ] && [ -n "$BACKUP_REMOTE_USER" ] && [ -n "$BACKUP_REMOTE_DIR" ]; then
        echo "Mengirim file backup ke remote server ($BACKUP_REMOTE_HOST)..."
        scp -o ConnectTimeout=10 "$BACKUP_FILE" "$BACKUP_REMOTE_USER@$BACKUP_REMOTE_HOST:$BACKUP_REMOTE_DIR/"
        if [ $? -eq 0 ]; then
            echo "✅ Pengiriman ke remote server berhasil!"
        else
            echo "⚠️ Warning: Gagal mengirim ke remote server."
        fi
    fi
    
    # Hapus file backup yang berumur lebih dari RETENTION_DAYS hari
    echo "Pembersihan file backup lama (retensi: $RETENTION_DAYS hari)..."
    find "$BACKUP_DIR" -name "backup_${DB_NAME_VAL}_*.sql.gz" -mtime +$RETENTION_DAYS -exec rm {} \;
    echo "✅ Pembersihan selesai."
else
    echo "❌ ERROR: Gagal membuat backup database!"
    rm -f "$BACKUP_FILE"
    exit 1
fi

echo "=== Backup Selesai [$(date)] ==="
