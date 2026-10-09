export interface RawTrack {
  eid: string;
  title: string;
  rawTitle: string;
  channel: string | null;
  uploader: string | null;
  description: string | null;
  duration: number | null;
  viewCount: number | null;
  tags: string[] | null;
  categories: string[] | null;
  track: string | null;
  artist: string | null;
  album: string | null;
  channelIsVerified: boolean | null;
  acodec: string | null;
  filesize: number | null;
  ext: string | null;
  thumbnail: string | null;
}
