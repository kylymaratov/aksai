import { RawTrack } from "@aksai/common";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { runChildProccess } from "../sys/process-wrapper.sys";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { GetTrackDataParams } from "../common/types/incoming-params.type";

const getTrackDataArgs = (id: string) => [
  "--print",
  "%(.{id,title,raw_title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,release_date,genre,genres,channel_is_verified,thumbnail,webpage_url})j",
  `${BASE_YT_URL}${id}`,
  "--no-playlist",
  "--no-check-certificate",
  "--quiet",
  "--no-warnings",
  "--ignore-errors",
];

export async function getTrackData(
  param: GetTrackDataParams,
): Promise<RawTrack> {
  try {
    const { eid } = param;

    const args = getTrackDataArgs(eid);

    const { done } = runChildProccess("yt-dlp", args, {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const parsedOutput = JSON.parse(stdout.trim());

    const [track] = normalizeTrackData(parsedOutput);

    return track;
  } catch (error) {
    throw error;
  }
}
