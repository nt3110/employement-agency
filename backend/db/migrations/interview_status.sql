-- BUG-06: run this once on an existing Verda database before deploying the patched app.
-- Stop the app during migration; this script does not drop or recreate the database.
-- If your DB uses a different name, select it in place of verda_jobs.
USE verda_jobs;

-- The new schema already has this column; allow the migration to be safely rerun.
SET @add_interview_status = IF(
  EXISTS(
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'interviews' AND COLUMN_NAME = 'status'
  ),
  'SELECT 1',
  'ALTER TABLE interviews ADD COLUMN status ENUM(''scheduled'',''cancelled'') NOT NULL DEFAULT ''scheduled'' AFTER scheduled_at'
);
PREPARE verda_add_interview_status FROM @add_interview_status;
EXECUTE verda_add_interview_status;
DEALLOCATE PREPARE verda_add_interview_status;

-- Cancel future schedules on already-withdrawn/rejected applications, preserving past records.
SET @migration_utc = UTC_TIMESTAMP();
UPDATE interviews i
JOIN applications a ON a.id = i.application_id
SET i.status = 'cancelled', i.updated_at = @migration_utc, i.updated_by = NULL
WHERE a.status IN ('withdrawn','rejected')
  AND i.status = 'scheduled'
  AND i.scheduled_at > @migration_utc;
