import { RawTrack } from "@aksai/common";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { SearchTracksByNameParams } from "../common/types/incoming-params.type";
import { runChildProccess } from "../sys/process-wrapper.sys";
import { parsedOutputData } from "../common/utils/parse-output.util";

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
    const args = getSearchTrackArgs(params);

    const { done } = runChildProccess("yt-dlp", args, {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const parsedOutputs = parsedOutputData(stdout);

    const tracks = normalizeTrackData(parsedOutputs);

    return tracks;
  } catch (error) {
    throw error;
  }
}
