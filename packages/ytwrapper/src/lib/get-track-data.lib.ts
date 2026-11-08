import {
  BASE_YT_URL,
  DEFAULT_YT_ARGS,
} from "../common/constants/youtube.constant";
import { spawnCmd } from "../sys/process-wrapper.sys";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { RawTrack } from "@aksai/common";
import { GetTrackDataParams } from "../common/types/incoming-params.type";

const getTrackDataArgs = (id: string) => [
  "--print",
  "%(.{id,title,raw_title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,release_date,genre,genres,channel_is_verified,thumbnail,webpage_url})j",
  `${BASE_YT_URL}${id}`,
  ...DEFAULT_YT_ARGS,
];

export async function getTrackData(
  param: GetTrackDataParams,
): Promise<RawTrack> {
  const { eid } = param;

  const { done } = spawnCmd("yt-dlp", getTrackDataArgs(eid), {
    waitDone: true,
    collectStdout: true,
  });

  const { stdout } = await done;

  const output = JSON.parse(stdout.trim());

  const [track] = normalizeTrackData(output);

  return track;
}
