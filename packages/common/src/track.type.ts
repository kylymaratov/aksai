export interface Track {
  id: string;

  title: string;
  rawTitle: string;
  artist: string;
  thumbnail: string;
  duration: number;

  acodec: string;
  filesize: number | null;
  ext: string;

  channel?: string;
  uploader?: string;
  description?: string;
  view_count?: number;
  tags?: unknown[];
  categories?: unknown[];
  track?: unknown;
  album?: unknown;
  channel_is_verified?: boolean;
}
