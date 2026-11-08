export interface RawTrack {
  eid: string;
  sourceUrl?: string;

  title: string | null;
  rawTitle: string;
  artist: string | null;
  uploader: string | null;
  channel: string | null;
  channelIsVerified: boolean | null;
  description: string | null;
  thumbnail: string | null;
  album: string | null;
  releaseDate: string | null;
  duration: number | null;

  genres: string[] | null;
  tags: string[] | null;
  categories: string[] | null;
  viewCount: number | null;
}
