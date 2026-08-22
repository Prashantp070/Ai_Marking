# Backup Strategy & Data Recovery Guide

To ensure continuous system reliability and institutional compliance, a robust backup strategy is critical. This document covers MongoDB database backups and local file system recovery steps.

---

## 1. MongoDB Backup Plan

### MongoDB Atlas (Recommended Cloud Database)
If your app is deployed using MongoDB Atlas, automated backup features are managed cloud-side:
- **Shared Tier (M0/M2/M5)**: MongoDB Atlas Free Tier (`M0`) does **not** support automated backup schedules. For production use, upgrade to a dedicated cluster (`M10+`) which provides continuous cloud backups.
- **Dedicated Tier (M10+)**: 
  1. Open your cluster dashboard on MongoDB Atlas.
  2. Select the **Backup** tab.
  3. Enable **Cloud Backups**.
  4. Define your retention policy (Recommended: 7 days of daily snapshots, 4 weekly snapshots).

### Self-Hosted / Local MongoDB Backup
If you host your own MongoDB instance inside a VPS or Docker container, configure a shell script backup:
```bash
#!/bin/bash
# Local MongoDB backup script (backup_mongo.sh)

BACKUP_DIR="/var/backups/mongodb"
TIMESTAMP=$(date +"%F_%H-%M-%S")
CONTAINER_NAME="mongodb_container"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Run mongodump inside Docker container
docker exec "$CONTAINER_NAME" mongodump --out="/data/db/backup_$TIMESTAMP"

# Copy backup files out of container to host
docker cp "$CONTAINER_NAME:/data/db/backup_$TIMESTAMP" "$BACKUP_DIR/"

# Remove backup from inside container
docker exec "$CONTAINER_NAME" rm -rf "/data/db/backup_$TIMESTAMP"

# Compress backup on host
tar -czf "$BACKUP_DIR/backup_$TIMESTAMP.tar.gz" -C "$BACKUP_DIR" "backup_$TIMESTAMP"
rm -rf "$BACKUP_DIR/backup_$TIMESTAMP"

# Delete backups older than 14 days
find "$BACKUP_DIR" -type f -name "*.tar.gz" -mtime +14 -delete
```

---

## 2. File Uploads Backup Plan (Answer Sheets)

If the system is **not** configured to upload directly to AWS S3 (i.e. `AWS_ACCESS_KEY_ID` is blank), files are saved locally in the `uploads/` directory on the server disk.

### Cron Backup Script
Implement a cron job script on the server to sync local uploads to external backup drives:
```bash
#!/bin/bash
# Local uploads folder sync (backup_uploads.sh)

UPLOADS_SOURCE="/app/uploads"
BACKUP_DESTINATION="/var/backups/app_uploads"
TIMESTAMP=$(date +"%F")

mkdir -p "$BACKUP_DESTINATION"

# Create compressed tar archive
tar -czf "$BACKUP_DESTINATION/uploads_backup_$TIMESTAMP.tar.gz" "$UPLOADS_SOURCE"

# Keep backups for 30 days
find "$BACKUP_DESTINATION" -type f -name "*.tar.gz" -mtime +30 -delete
```

---

## 3. Recommended Backup Schedule & Retention Summary

| Data Type | Backup Mechanism | Frequency | Retention Period |
|-----------|------------------|-----------|------------------|
| **MongoDB Atlas** | Cloud Backups | Daily | 30 Days |
| **MongoDB Local** | `mongodump` script | Daily (at 01:00 AM) | 14 Days |
| **Uploaded Sheets** | `tar` Cron Script / S3 Versioning | Daily (at 02:00 AM) | 30 Days |
