export interface ContentFormat {
  format_id: string;
  format: string;
  ext: string;
  protocol: string;
  filesize: number | null;
  filesize_approx: number | null;
  quality: number | null;
  format_note: string | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  vcodec: string;
  acodec: string;
  abr: number | null;
  tbr: number | null;
  vbr: number | null;
  asr: number | null;
  channels: number | null;
  resolution: string | null;
  audio_channels: number | null;
  url: string;
  http_headers?: Record<string, string>;
}
