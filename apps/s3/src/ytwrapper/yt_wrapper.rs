pub struct YtWrapper {
    cmd: String,
    base_url: &'static str,
}

#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub enum DownloadFormat {
    AudioLow,
    #[default]
    AudioHigh,

    VideoOnlyLow,
    VideoOnlyMedium,
    VideoOnlyHigh,
    VideoOnly1080p,

    WithAudioLow,
    WithAudioMedium,
    WithAudioHigh,
    WithAudio1080p,
}

pub struct GetStreamParams {
    pub id: String,
    pub format: DownloadFormat,
}

impl YtWrapper {
    pub fn new() -> Self {
        Self {
            cmd: "yt-dlp".to_string(),
            base_url: "https://youtube.com/watch?v=",
        }
    }

    pub async fn get_stream(
        &self,
        params: GetStreamParams,
        force_webm: bool,
    ) -> anyhow::Result<tokio::process::Child> {
        let mut args = vec![
            "-o".to_string(),
            "-".to_string(),
            "--no-playlist".to_string(),
            "--quiet".to_string(),
            "--no-mtime".to_string(),
            "--no-embed-chapters".to_string(),
            "--no-embed-info-json".to_string(),
        ];

        let format_string = match params.format {
            DownloadFormat::AudioLow => {
                if force_webm {
                    "wa[ext=webm]".to_string()
                } else {
                    "wa/worstaudio".to_string()
                }
            }
            DownloadFormat::AudioHigh => {
                if force_webm {
                    "ba[ext=webm]".to_string()
                } else {
                    "ba/bestaudio".to_string()
                }
            }

            DownloadFormat::VideoOnlyLow => {
                if force_webm {
                    "wv[ext=webm]".to_string()
                } else {
                    "wv/worstvideo".to_string()
                }
            }
            DownloadFormat::VideoOnlyMedium => {
                if force_webm {
                    "bv[ext=webm][height<=720]".to_string()
                } else {
                    "bv[height<=720]/bv/bestvideo".to_string()
                }
            }
            DownloadFormat::VideoOnlyHigh => {
                if force_webm {
                    "bv[ext=webm]".to_string()
                } else {
                    "bv/bestvideo".to_string()
                }
            }
            DownloadFormat::VideoOnly1080p => {
                if force_webm {
                    "bv[ext=webm][height<=1080]".to_string()
                } else {
                    "bv[height<=1080]/bv/bestvideo".to_string()
                }
            }
            _ => "best".to_string(),
        };

        args.push("-f".to_string());
        args.push(format_string);
        args.push(format!("{}{}", self.base_url, params.id));

        let child = tokio::process::Command::new(&self.cmd)
            .args(args)
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::null())
            .spawn()?;

        Ok(child)
    }
}
