import { SearchTracksByName } from "../common/types/incoming-params.type";
import type { Track } from "@aksai/common";
import { DEFAULT_YT_ARGS } from "../common/constants/youtube.constant";
import { spawnCmd } from "../sys/process-wrapper.sys";
import { normalizeSearchTrack } from "../common/utils/normalize-track.util";

const getSearchTrackArgs = (params: SearchTracksByName) => [
  `ytsearch${params.limit ?? 10}:${params.query}`,
  "--simulate",
  "--flat-playlist",
  "--dump-json",
  "--print",
  '{"id":"%(id)j","title":"%(title)j","duration":%(duration)s,"webpage_url":"%(webpage_url)j","thumbnail":"%(thumbnail)j","view_count":%(view_count)s,"channel":"%(channel)j","channel_is_verified":%(channel_is_verified)s}',
  ...DEFAULT_YT_ARGS,
];

export async function searchTrackByName(
  params: SearchTracksByName,
): Promise<Track[]> {
  try {
    const { done } = spawnCmd("yt-dlp", getSearchTrackArgs(params), {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const tracks = normalizeSearchTrack(stdout);

    return tracks;
  } catch (error) {
    throw error;
  }
}
