import { mkdir, rm, writeFile } from "fs/promises";
import { join } from "path";
import { exists, getCacheDirByName } from "../common/utils/cache-dir.util";
import { APPNAME } from "../common/constants/global.constant";
import { CREATE_VIDEO_CLIPS } from "../common/constants/ffmpeg.constant";
import { pipeProcess, spawnCmd } from "../sys/process-wrapper.sys";
import { SaveTrackFormat } from "../common/types/save-format.type";
import { getSaveFormat } from "../common/utils/save-track-format.util";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { SaveTrackParams } from "../common/types/incoming-params.type";
import { createReadStream, ReadStream } from "fs";
import { SaveTrackStatus } from "../common/types/save-status.type";

export const SAVE_TRACK_ARGS = (params: SaveTrackParams) => [
  "-o",
  "-",
  "--no-playlist",
  "--quiet",
  "--no-mtime",
  "--no-embed-chapters",
  "--no-embed-info-json",
  "-f",
  getSaveFormat(params.format),
  `${BASE_YT_URL}${params.id}`,
];

export async function saveAndGetTrackClip(
  id: string,
): Promise<{ status: SaveTrackStatus; stream: ReadStream }> {
  const cacheDir = getCacheDirByName(APPNAME);
  const trackDir = join(cacheDir, id, "clip");
  const completePath = join(trackDir, ".complete_clip");
  const filePath = join(trackDir, `${id}_clip_%03d.webm`);

  const args = SAVE_TRACK_ARGS({
    id,
    format: SaveTrackFormat.VideoOnlyLow,
  });

  try {
    if (await exists(completePath)) {
      return {
        status: SaveTrackStatus.READY,
        stream: createReadStream(trackDir),
      };
    }

    await mkdir(trackDir, { recursive: true });

    await saveTrackClip(id, trackDir, args);

    await writeFile(completePath, "");

    return {
      status: SaveTrackStatus.READY,
      stream: createReadStream(filePath),
    };
  } catch (err) {
    await rm(trackDir, { recursive: true, force: true });
    throw err;
  }
}

async function saveTrackClip(id: string, filePath: string, args: string[]) {
  const yt = spawnCmd("yt-dlp", args);

  const ffmpeg = spawnCmd("ffmpeg", [...CREATE_VIDEO_CLIPS, filePath]);

  await pipeProcess(yt, ffmpeg);
}
