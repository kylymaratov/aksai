import {
  BASE_YT_URL,
  DEFAULT_YT_ARGS,
} from "../common/constants/youtube.constant";
import { spawnCmd } from "../sys/process-wrapper.sys";
import { normalizeTrackData } from "../common/utils/normalize-track.util";
import { RawTrack } from "@aksai/common";
import { DownloadTrackFormat } from "../common/types/download-format.type";
import { getDownloadFormat } from "../common/utils/download-track-format.util";

const getTrackDataArgs = (id: string) => [
  "-f",
  getDownloadFormat(DownloadTrackFormat.AudioHigh),
  "--print",
  "%(.{id,title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,channel_is_verified,acodec,filesize,ext,thumbnail})j",
  `${BASE_YT_URL}${id}`,
  ...DEFAULT_YT_ARGS,
];

export async function getTrackData(id: string): Promise<RawTrack> {
  const { done } = spawnCmd("yt-dlp", getTrackDataArgs(id), {
    waitDone: true,
    collectStdout: true,
  });

  const { stdout } = await done;

  const output = JSON.parse(stdout.trim());

  const [track] = normalizeTrackData(output);

  return track;
}
