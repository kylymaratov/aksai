import { spawnCmd } from "../sys/process-wrapper.sys";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { RawTrack } from "@aksai/common";
import { SearchTracksByNameParams } from "../common/types/incoming-params.type";

const getSearchTrackArgs = (params: SearchTracksByNameParams) => [
  `ytsearch${params.limit ?? 10}:${params.query}`,
  "--simulate",
  "--flat-playlist",
  "--dump-json",
  "--print",
  "%(.{id,title,raw_title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,release_date,genre,genres,channel_is_verified,thumbnail,webpage_url})j",
  "--no-playlist",
  "--no-check-certificate",
  "--quiet",
  "--no-warnings",
  "--ignore-errors",
];

export async function searchTrackByName(
  params: SearchTracksByNameParams,
): Promise<RawTrack[]> {
  try {
    const { done } = spawnCmd("yt-dlp", getSearchTrackArgs(params), {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const lines: string[] = stdout.trim().split("\n").filter(Boolean);
    const parsedOutputs = lines.map((line) => JSON.parse(line));

    const tracks = normalizeTrackData(parsedOutputs);

    return tracks;
  } catch (error) {
    throw error;
  }
}
