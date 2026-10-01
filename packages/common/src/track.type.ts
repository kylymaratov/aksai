export interface Track {
  id: string;
  title: string;
  duration: string | number;
  rawTitle: string;
  thumbnail: string;
  artist: string;
}

export interface YtTrack {
  id: string;
  title?: string;
  channel?: string;
  uploader?: string;
  description?: string;
  duration?: number;
  view_count?: number;
  tags?: unknown[];
  categories?: unknown[];
  track?: unknown;
  artist?: unknown;
  album?: unknown;
  channel_is_verified?: boolean;
}
