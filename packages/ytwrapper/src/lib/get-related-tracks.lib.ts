import { RawTrack } from "@aksai/common";
import { getYtPlaylistUrl } from "../common/constants/youtube.constant";
import { GetTrackFromRelatedParam } from "../common/types/incoming-params.type";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { runChildProccess } from "../sys/process-wrapper.sys";
import { parsedOutputData } from "../common/utils/parse-output.util";

const getRelatedTracksArgs = (params: GetTrackFromRelatedParam) => [
  getYtPlaylistUrl(params.eid),
  "--flat-playlist",
  "--no-check-certificate",
  "--quiet",
  "--no-warnings",
  "--ignore-errors",
  "--playlist-end",
  String(params.limit ?? 15),
  "--print",
  "%(.{id,title,raw_title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,release_date,genre,genres,channel_is_verified,thumbnail,webpage_url})j",
];

export async function getTracksFromRelated(
  params: GetTrackFromRelatedParam,
): Promise<RawTrack[]> {
  try {
    const args = getRelatedTracksArgs(params);

    const { done } = runChildProccess("yt-dlp", args, {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const parsedOutputs = parsedOutputData(stdout);

    const tracks = normalizeTrackData(parsedOutputs);

    return tracks.filter((track) => track.eid !== params.eid);
  } catch (error) {
    throw error;
  }
}
