import { Track } from "@aksai/common";
import {
  BASE_YT_URL,
  DEFAULT_YT_ARGS,
} from "../common/constants/youtube.constant";
import { spawnCmd } from "../sys/process-wrapper.sys";
import { getSaveFormat } from "../common/utils/save-track-format.util";
import { SaveTrackFormat } from "../common/types/save-format.type";

const getTrackInfoArgs = (id: string) => [
  "-f",
  getSaveFormat(SaveTrackFormat.AudioHigh),
  "--print",
  "%(.{id,title,channel,uploader,description,duration,view_count,tags,categories,track,artist,album,channel_is_verified,acodec,filesize,ext,thumbnail})j",
  `${BASE_YT_URL}${id}`,
  ...DEFAULT_YT_ARGS,
];

export async function getTrackInfo(id: string): Promise<Track> {
  const { done } = spawnCmd("yt-dlp", getTrackInfoArgs(id), {
    waitDone: true,
    collectStdout: true,
  });

  const { stdout } = await done;

  return JSON.parse(stdout.trim());
}
