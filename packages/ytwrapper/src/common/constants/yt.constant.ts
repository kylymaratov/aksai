import { DownloadParams, SearchTracksByName } from "../types/inc-params.type";
import { getDownloadFormat } from "../utils/download-format.util";

export const BASE_YT_URL = "https://www.youtube.com/watch?v=";

const DEFAULT_ARGS = [
  "--no-playlist",
  "--no-check-certificate",
  "--quiet",
  "--no-warnings",
  "--ignore-errors",
];

export const SEARCH_TRACKS_ARGS = (params: SearchTracksByName) => [
  `ytsearch${params.limit ?? 10}:${params.query}`,
  "--simulate",
  "--flat-playlist",
  "--dump-json",
  "--print",
  '{"id":"%(id)j","title":"%(title)j","duration":%(duration)s,"webpage_url":"%(webpage_url)j","thumbnail":"%(thumbnail)j","view_count":%(view_count)s,"channel":"%(channel)j","channel_is_verified":%(channel_is_verified)s}',
  ...DEFAULT_ARGS,
];

export const DOWNLOAD_ARGS = (params: DownloadParams) => [
  "-o",
  "-",
  "--no-playlist",
  "--quiet",
  "--no-mtime",
  "--no-embed-chapters",
  "--no-embed-info-json",
  "-f",
  getDownloadFormat(params.format),
  `${BASE_YT_URL}${params.id}`,
];
