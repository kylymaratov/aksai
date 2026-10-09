import { mkdir, unlink, writeFile } from "fs/promises";
import { join } from "path";
import { exists, getCacheDirByName } from "../common/utils/cache-dir.util";
import { APPNAME } from "../common/constants/global.constant";
import { CONVERT_TO_WEBM } from "../common/constants/ffmpeg.constant";
import { pipeProcess, spawnCmd } from "../sys/process-wrapper.sys";
import { getSaveFormat } from "../common/utils/download-track-format.util";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { SaveTrackParams } from "../common/types/incoming-params.type";
import { createWriteStream } from "fs";
import { pipeline } from "stream/promises";
import { DownloadTrackStatus } from "@aksai/common";
import { DownloadTrackReturn } from "../common/types/download-track-return.type";
import { DownloadTrackFormat } from "../common/types/download-format.type";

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

export async function downloadTrack(
  id: string,
  shouldConvert: boolean = false,
): Promise<DownloadTrackReturn> {
  const cacheDir = getCacheDirByName(APPNAME);
  const trackDir = join(cacheDir, id);
  const completePath = join(trackDir, ".complete_audio");
  const filePath = join(trackDir, `${id}_audio.webm`);

  const args = getTrackAudioArgs({
    id,
    format: DownloadTrackFormat.AudioHigh,
  });

  try {
    if (await exists(completePath)) {
      return {
        status: DownloadTrackStatus.READY,
        filePath,
        cached: true,
      };
    }

    await mkdir(trackDir, { recursive: true });

    await downloadTrackAudio(filePath, args, shouldConvert);

    await writeFile(completePath, "");

    return {
      status: DownloadTrackStatus.READY,
      filePath,
      cached: false,
    };
  } catch (err) {
    await unlink(filePath).catch(() => {});
    await unlink(completePath).catch(() => {});
    throw new Error(`Failed save ${filePath} file | error ${err}`);
  }
}

async function downloadTrackAudio(
  filePath: string,
  args: string[],
  shouldConvert: boolean = false,
) {
  const yt = spawnCmd("yt-dlp", args, {
    waitDone: true,
  });

  if (!shouldConvert) {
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
