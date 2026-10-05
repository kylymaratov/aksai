import { mkdir, rm, unlink, writeFile } from "fs/promises";
import { join } from "path";
import { exists, getCacheDirByName } from "../common/utils/cache-dir.util";
import { APPNAME } from "../common/constants/global.constant";
import { CONVERT_TO_WEBM } from "../common/constants/ffmpeg.constant";
import { pipeProcess, spawnCmd } from "../sys/process-wrapper.sys";
import { SaveTrackFormat } from "../common/types/save-format.type";
import { getSaveFormat } from "../common/utils/save-track-format.util";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { SaveTrackParams } from "../common/types/incoming-params.type";
import { SaveTrackStatus } from "../common/types/save-status.type";
import { SaveTrackAudioReturn } from "../common/types/save-track-return.type";
import { createWriteStream } from "fs";
import { pipeline } from "stream/promises";
import { Track } from "@aksai/database";
import { detectTrack } from "../common/utils/detect-music.util";
import { getTrackData } from "./track-data.lib";

const getTrackAudioArgs = (params: SaveTrackParams) => [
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

export async function saveAndGetTrackAudio(
  id: string,
  track?: Track,
): Promise<SaveTrackAudioReturn> {
  const cacheDir = getCacheDirByName(APPNAME);
  const trackDir = join(cacheDir, id);
  const completePath = join(trackDir, ".complete_audio");
  const filePath = join(trackDir, `${id}_audio.webm`);

  const args = getTrackAudioArgs({
    id,
    format: SaveTrackFormat.AudioHigh,
  });

  try {
    if (!track) {
      track = await getTrackData(id);
    }

    if (!detectTrack(track))
      return {
        status: SaveTrackStatus.FAILED,
        filePath: "",
        cached: false,
        track,
      };

    if (await exists(completePath)) {
      return {
        status: SaveTrackStatus.READY,
        filePath,
        cached: true,
        track,
      };
    }

    await mkdir(trackDir, { recursive: true });

    const shouldConvert = track.acodec !== "opus";

    await saveTrackAudio(filePath, args, shouldConvert);

    await writeFile(completePath, "");

    return {
      status: SaveTrackStatus.READY,
      filePath,
      cached: false,
      track,
    };
  } catch (err) {
    await unlink(filePath).catch(() => {});
    await unlink(completePath).catch(() => {});
    throw new Error(`Failed save ${filePath} file | error ${err}`);
  }
}

async function saveTrackAudio(
  filePath: string,
  args: string[],
  convert = false,
) {
  const yt = spawnCmd("yt-dlp", args, {
    waitDone: true,
  });

  if (!convert) {
    await pipeline(yt.child.stdout, createWriteStream(filePath));

    await yt.done;
    return;
  }

  const ffmpegArgs = [...CONVERT_TO_WEBM, filePath];

  const ffmpeg = spawnCmd("ffmpeg", ffmpegArgs, {
    waitDone: true,
  });

  await pipeProcess(yt, ffmpeg);
}
