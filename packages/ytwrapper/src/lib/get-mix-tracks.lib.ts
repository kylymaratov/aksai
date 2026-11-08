import { DEFAULT_YT_ARGS } from "../common/constants/youtube.constant";
import { GetMixTracksParams } from "../common/types/incoming-params.type";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { RawTrack } from "@aksai/common";
import { spawnCmd } from "../sys/process-wrapper.sys";

const getMixTracksArgs = (params: GetMixTracksParams) => [
  params.playlistUrl,
  "--flat-playlist",
  "--dump-json",
  "--playlist-end",
  String(params.limit ?? 15),
  "--print",
  "%(.{id,title,raw_title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,release_date,genre,genres,channel_is_verified,thumbnail,webpage_url})j",
  ...DEFAULT_YT_ARGS,
];

export async function getTracksFromMix(
  params: GetMixTracksParams,
): Promise<RawTrack[]> {
  try {
    const { done } = spawnCmd("yt-dlp", getMixTracksArgs(params), {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const lines: string[] = stdout.trim().split("\n").filter(Boolean);
    const parsedOutputs = lines.map((line: string) => JSON.parse(line));

    const tracks = normalizeTrackData(parsedOutputs);

    return tracks;
  } catch (error) {
    throw error;
  }
}
