use rand::seq::IndexedRandom;
use sqlx::PgPool;
use std::path::PathBuf;
use std::process::Stdio;
use tokio::fs;
use tokio::process::Command;

use crate::ytwrapper::{DownloadFormat, GetStreamParams, YtWrapper};

pub struct YtProcessor {
    yt_wrapper: YtWrapper,
    base_tmp_dir: PathBuf,
    db_pool: PgPool,
}

impl YtProcessor {
    pub fn new(db_pool: PgPool) -> Self {
        let home_dir = std::env::var("HOME")
            .or_else(|_| std::env::var("USERPROFILE"))
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));

        let base_tmp_dir = home_dir.join(".cache/aksai");

        Self {
            yt_wrapper: YtWrapper::new(),
            base_tmp_dir,
            db_pool,
        }
    }

    fn get_media_dir(&self, video_id: &str) -> PathBuf {
        self.base_tmp_dir.join(video_id)
    }

    async fn get_internal_track_id(&self, video_eid: &str) -> anyhow::Result<String> {
        for _ in 0..5 {
            if let Some(record) =
                sqlx::query!(r#"SELECT id FROM "Track" WHERE eid = $1"#, video_eid)
                    .fetch_optional(&self.db_pool)
                    .await?
            {
                return Ok(record.id);
            }
            tokio::time::sleep(std::time::Duration::from_millis(200)).await;
        }
        Err(anyhow::anyhow!(
            "Track with eid '{}' not found in database",
            video_eid
        ))
    }

    pub async fn process_audio(
        &self,
        _track_id_param: &str,
        video_eid: &str,
    ) -> anyhow::Result<PathBuf> {
        let track_id = self.get_internal_track_id(video_eid).await?;

        let media_dir = self.get_media_dir(video_eid);
        fs::create_dir_all(&media_dir).await?;
        let output_path = media_dir.join("audio.webm");

        let mut yt_child = self
            .yt_wrapper
            .get_stream(
                GetStreamParams {
                    id: video_eid.to_string(),
                    format: DownloadFormat::AudioHigh,
                },
                true,
            )
            .await?;

        let mut yt_stdout = yt_child.stdout.take().unwrap();
        let mut file = fs::File::create(&output_path).await?;

        let copy_result = tokio::io::copy(&mut yt_stdout, &mut file).await;
        let yt_status = yt_child.wait().await?;

        if copy_result.is_err() || !yt_status.success() {
            let mut yt_child_fallback = self
                .yt_wrapper
                .get_stream(
                    GetStreamParams {
                        id: video_eid.to_string(),
                        format: DownloadFormat::AudioHigh,
                    },
                    false,
                )
                .await?;

            let mut yt_fallback_stdout = yt_child_fallback.stdout.take().unwrap();

            let mut ffmpeg_child = Command::new("ffmpeg")
                .args([
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-i",
                    "pipe:0",
                    "-c:a",
                    "libopus",
                    "-b:a",
                    "160k",
                    "-f",
                    "webm",
                    "-y",
                    output_path.to_str().unwrap(),
                ])
                .stdin(Stdio::piped())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()?;

            let mut ffmpeg_stdin = ffmpeg_child.stdin.take().unwrap();
            let _ = tokio::io::copy(&mut yt_fallback_stdout, &mut ffmpeg_stdin).await;
            drop(ffmpeg_stdin);

            let (_, ffmpeg_status) = tokio::join!(yt_child_fallback.wait(), ffmpeg_child.wait());
            if !ffmpeg_status?.success() {
                return Err(anyhow::anyhow!("Fallback audio transcoding failed"));
            }
        }

        let metadata = fs::metadata(&output_path).await?;
        let filesize = metadata.len() as i64;

        sqlx::query!(
            r#"
            INSERT INTO "TrackAudio" (id, filepath, ext, acodec, filesize, "trackId", "createdAt", "updatedAt")
            VALUES (gen_random_uuid()::text, $1, 'webm', 'opus', $2, $3, NOW(), NOW())
            ON CONFLICT ("trackId", ext) 
            DO UPDATE SET filepath = $1, filesize = $2, "updatedAt" = NOW()
            "#,
            output_path.to_str().unwrap(),
            filesize,
            track_id
        )
        .execute(&self.db_pool)
        .await?;

        Ok(output_path)
    }

    pub async fn process_canvas(
        &self,
        _track_id_param: &str,
        video_eid: &str,
    ) -> anyhow::Result<PathBuf> {
        let track_id = self.get_internal_track_id(video_eid).await?;

        let media_dir = self.get_media_dir(video_eid);
        fs::create_dir_all(&media_dir).await?;
        let full_video_path = media_dir.join("full_source.mp4");
        let output_canvas_path = media_dir.join("canvas.webm");

        let mut yt_child = self
            .yt_wrapper
            .get_stream(
                GetStreamParams {
                    id: video_eid.to_string(),
                    format: DownloadFormat::VideoOnlyMedium,
                },
                false,
            )
            .await?;

        let mut yt_stdout = yt_child.stdout.take().unwrap();
        let mut file = fs::File::create(&full_video_path).await?;
        tokio::io::copy(&mut yt_stdout, &mut file).await?;
        yt_child.wait().await?;

        let ffprobe_output = Command::new("ffprobe")
            .args([
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                full_video_path.to_str().unwrap(),
            ])
            .output()
            .await?;

        let duration_str = String::from_utf8_lossy(&ffprobe_output.stdout);
        let total_duration: f64 = duration_str.trim().parse().unwrap_or(60.0);

        let clip_duration = 5.0;
        let needed_clips = 8;
        let max_start_time = (total_duration - clip_duration).max(0.0);

        let ratios = [0.1, 0.3, 0.5, 0.7];
        let default_ratio = 0.2;
        let min_gap = clip_duration + 1.0;

        let start_times: Vec<f64> = {
            let mut rng = rand::rng();
            let mut times = Vec::new();
            let mut attempts = 0;

            while times.len() < needed_clips && attempts < 100 {
                attempts += 1;
                let factor = ratios.choose(&mut rng).unwrap_or(&default_ratio);
                let candidate: f64 = factor * max_start_time;

                let is_too_close = times.iter().any(|t: &f64| (t - candidate).abs() < min_gap);

                if !is_too_close || total_duration < (needed_clips as f64 * min_gap) {
                    times.push(candidate);
                }
            }

            if times.len() < needed_clips {
                let step = max_start_time / needed_clips as f64;
                times = (0..needed_clips).map(|i| i as f64 * step).collect();
            }

            times
        };

        let mut start_times = start_times;
        start_times.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));

        let mut ffmpeg_args = vec![
            "-hide_banner".to_string(),
            "-loglevel".to_string(),
            "error".to_string(),
            "-i".to_string(),
            full_video_path.to_str().unwrap().to_string(),
        ];

        let mut filter_complex = String::new();
        for (i, &time) in start_times.iter().enumerate() {
            filter_complex.push_str(&format!(
                "[0:v]trim=start={:.2}:duration={:.2},setpts=PTS-STARTPTS,scale=480:854:force_original_aspect_ratio=increase,crop=480:854[v{}];",
                time, clip_duration, i
            ));
        }

        for i in 0..needed_clips {
            filter_complex.push_str(&format!("[v{}]", i));
        }
        filter_complex.push_str(&format!("concat=n={}:v=1:a=0[outv]", needed_clips));

        ffmpeg_args.push("-filter_complex".to_string());
        ffmpeg_args.push(filter_complex);
        ffmpeg_args.push("-map".to_string());
        ffmpeg_args.push("[outv]".to_string());
        ffmpeg_args.push("-c:v".to_string());
        ffmpeg_args.push("libvpx-vp9".to_string());

        ffmpeg_args.push("-deadline".to_string());
        ffmpeg_args.push("realtime".to_string());
        ffmpeg_args.push("-cpu-used".to_string());
        ffmpeg_args.push("8".to_string());

        ffmpeg_args.push("-b:v".to_string());
        ffmpeg_args.push("400k".to_string());
        ffmpeg_args.push("-an".to_string());
        ffmpeg_args.push("-y".to_string());
        ffmpeg_args.push(output_canvas_path.to_str().unwrap().to_string());

        let status = Command::new("ffmpeg")
            .args(&ffmpeg_args)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .await?;

        if !status.success() {
            return Err(anyhow::anyhow!(
                "Failed to generate randomized canvas via ffmpeg"
            ));
        }

        let _ = fs::remove_file(&full_video_path).await;

        let metadata = fs::metadata(&output_canvas_path).await?;
        let filesize = metadata.len() as i64;

        sqlx::query!(
            r#"
            INSERT INTO "TrackCanvas" (id, filepath, ext, vcodec, width, height, duration, filesize, "trackId", "createdAt", "updatedAt")
            VALUES (gen_random_uuid()::text, $1, 'webm', 'vp9', 480, 854, 40.0, $2, $3, NOW(), NOW())
            ON CONFLICT ("trackId", ext)
            DO UPDATE SET filepath = $1, filesize = $2, "updatedAt" = NOW()
            "#,
            output_canvas_path.to_str().unwrap(),
            filesize,
            track_id
        )
        .execute(&self.db_pool)
        .await?;

        Ok(output_canvas_path)
    }
}
