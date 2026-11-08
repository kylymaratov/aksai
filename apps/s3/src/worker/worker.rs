use sqlx::PgPool;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::fs;
use tokio::sync::Semaphore;
use tokio::time::{self, Duration};

use crate::ytwrapper::YtProcessor;

#[derive(Debug, sqlx::Type, serde::Deserialize, PartialEq, Clone, Copy)]
#[sqlx(type_name = "DownloadType", rename_all = "UPPERCASE")]
pub enum DownloadType {
    Audio,
    Canvas,
}

#[derive(Debug)]
struct CapturedTask {
    id: String,
    track_eid: String,
    task_type: DownloadType,
    attempts: i32,
    max_attempts: i32,
}

pub struct BackgroundWorker {
    db_pool: PgPool,
    semaphore: Arc<Semaphore>,
    base_tmp_dir: PathBuf,
}

impl BackgroundWorker {
    pub fn new(db_pool: PgPool, max_concurrent_tasks: usize) -> Self {
        let home_dir = std::env::var("HOME")
            .or_else(|_| std::env::var("USERPROFILE"))
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));

        let base_tmp_dir = home_dir.join(".cache/aksai");
        let semaphore = Arc::new(Semaphore::new(max_concurrent_tasks));

        Self {
            db_pool,
            semaphore,
            base_tmp_dir,
        }
    }

    pub fn start(self) {
        let pool_for_queue = self.db_pool.clone();
        let sem_for_queue = Arc::clone(&self.semaphore);

        tokio::spawn(async move {
            let mut interval = time::interval(Duration::from_secs(3));
            loop {
                interval.tick().await;
                if let Err(e) = Self::poll_and_process_queue(&pool_for_queue, &sem_for_queue).await
                {
                    eprintln!("[QueueWorker] Error processing queue: {}", e);
                }
            }
        });

        // 2. Воркер очистки зависших/старых задач (каждые 2 минуты)
        let cleanup_self = self;
        tokio::spawn(async move {
            let mut interval = time::interval(Duration::from_secs(120));
            loop {
                interval.tick().await;
                if let Err(e) = cleanup_self.cleanup_stuck_tasks().await {
                    eprintln!("[CleanupWorker] Error cleaning stuck tasks: {}", e);
                }
                if let Err(e) = cleanup_self.cleanup_old_failed_tasks().await {
                    eprintln!("[CleanupWorker] Error cleaning old failed tasks: {}", e);
                }
            }
        });
    }

    async fn poll_and_process_queue(
        db_pool: &PgPool,
        semaphore: &Arc<Semaphore>,
    ) -> anyhow::Result<()> {
        let captured_rows: Vec<CapturedTask> = match sqlx::query_as!(
            CapturedTask,
            r#"
            UPDATE "DownloadQueue"
            SET
                status = 'PROCESSING'::"DownloadStatus",
                "startedAt" = NOW(),
                attempts = attempts + 1,
                "updatedAt" = NOW()
            WHERE (status = 'PENDING'::"DownloadStatus" OR status = 'FAILED'::"DownloadStatus")
              AND attempts < "maxAttempts"
            RETURNING
                id,
                "trackEid" as "track_eid!",
                type as "task_type!: DownloadType",
                attempts::int4 as "attempts!",
                "maxAttempts"::int4 as "max_attempts!";
            "#
        )
        .fetch_all(db_pool)
        .await
        {
            Ok(rows) => rows,
            Err(e) => {
                eprintln!(
                    "[QueueWorker] Database error while capturing pending tasks: {}",
                    e
                );
                return Err(e.into());
            }
        };

        if captured_rows.is_empty() {
            return Ok(());
        }

        for row in captured_rows {
            let pool_clone = db_pool.clone();
            let sem_clone = Arc::clone(semaphore);

            let task_id = row.id;
            let track_eid = row.track_eid;
            let task_type = row.task_type;
            let current_attempt = row.attempts;
            let max_attempts = row.max_attempts;

            tokio::spawn(async move {
                let _permit = match sem_clone.acquire().await {
                    Ok(permit) => permit,
                    Err(_) => return,
                };

                println!(
                    "[QueueWorker] Starting {:?} download task for track EID: {} (Attempt {} of {})",
                    task_type, track_eid, current_attempt, max_attempts
                );

                let processor = YtProcessor::new(pool_clone.clone());

                let result = match task_type {
                    DownloadType::Audio => processor
                        .process_audio(&task_id, &track_eid)
                        .await
                        .map(|_| ())
                        .map_err(|e| e.to_string()),
                    DownloadType::Canvas => processor
                        .process_canvas(&task_id, &track_eid)
                        .await
                        .map(|_| ())
                        .map_err(|e| e.to_string()),
                };

                let (final_status, err_msg): (&str, Option<String>) = match result {
                    Ok(_) => ("COMPLETED", None),
                    Err(e) => {
                        let next_status = if current_attempt >= max_attempts {
                            "FAILED"
                        } else {
                            "PENDING"
                        };
                        (next_status, Some(format!("Error: {}", e)))
                    }
                };

                let db_update = sqlx::query!(
                    r#"
                    UPDATE "DownloadQueue"
                    SET
                        status = $2::text::"DownloadStatus",
                        error = $3,
                        "startedAt" = NULL,
                        "updatedAt" = NOW()
                    WHERE id = $1
                    "#,
                    task_id,
                    final_status,
                    err_msg
                )
                .execute(&pool_clone)
                .await;

                if let Err(err) = db_update {
                    eprintln!(
                        "[QueueWorker] Critical database error saving status for task {}: {}",
                        task_id, err
                    );
                } else {
                    println!(
                        "[QueueWorker] Task {} status updated to {}",
                        task_id, final_status
                    );
                }
            });
        }

        Ok(())
    }

    async fn cleanup_stuck_tasks(&self) -> Result<(), sqlx::Error> {
        let stuck_tasks = sqlx::query!(
            r#"
            SELECT "trackEid" as "track_eid!"
            FROM "DownloadQueue"
            WHERE status = 'PROCESSING'::"DownloadStatus"
              AND "updatedAt" < NOW() - INTERVAL '10 minutes'
            "#
        )
        .fetch_all(&self.db_pool)
        .await?;

        for task in stuck_tasks {
            let media_dir = self.base_tmp_dir.join(&task.track_eid);
            if media_dir.exists() {
                let _ = fs::remove_dir_all(&media_dir).await;
                println!(
                    "[CleanupWorker] Cleared cache dir for stuck track: {}",
                    task.track_eid
                );
            }
        }

        sqlx::query!(
            r#"
            UPDATE "DownloadQueue"
            SET status = CASE 
                    WHEN attempts >= "maxAttempts" THEN 'FAILED'::"DownloadStatus"
                    ELSE 'PENDING'::"DownloadStatus"
                END,
                error = 'Task timed out in PROCESSING (stuck for > 10m)',
                "startedAt" = NULL,
                "updatedAt" = NOW()
            WHERE status = 'PROCESSING'::"DownloadStatus"
              AND "updatedAt" < NOW() - INTERVAL '10 minutes'
            "#
        )
        .execute(&self.db_pool)
        .await?;

        Ok(())
    }

    async fn cleanup_old_failed_tasks(&self) -> Result<(), sqlx::Error> {
        let failed_tasks = sqlx::query!(
            r#"
            SELECT "trackEid" AS "track_eid!"
            FROM "DownloadQueue"
            WHERE status = 'FAILED'::"DownloadStatus"
              AND "updatedAt" < NOW() - INTERVAL '10 minutes'
            "#
        )
        .fetch_all(&self.db_pool)
        .await?;

        for task in failed_tasks {
            let media_dir = self.base_tmp_dir.join(&task.track_eid);
            if media_dir.exists() {
                let _ = fs::remove_dir_all(&media_dir).await;
                println!(
                    "[CleanupWorker] Cleared cache dir for failed track: {}",
                    task.track_eid
                );
            }
        }

        let deleted = sqlx::query!(
            r#"
            DELETE FROM "DownloadQueue"
            WHERE status = 'FAILED'::"DownloadStatus"
              AND "updatedAt" < NOW() - INTERVAL '10 minutes'
            "#
        )
        .execute(&self.db_pool)
        .await?;

        if deleted.rows_affected() > 0 {
            println!(
                "[CleanupWorker] Purged {} old FAILED task(s) from database",
                deleted.rows_affected()
            );
        }

        Ok(())
    }
}
