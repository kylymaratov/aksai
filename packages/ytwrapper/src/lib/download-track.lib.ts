import { mkdir, unlink } from "fs/promises";
import { join } from "path";
import { pipeline } from "stream/promises";
import { createWriteStream } from "fs";
import { CONVERT_TO_WEBM } from "../common/constants/ffmpeg.constant";
import { pipeProcess, spawnCmd } from "../sys/process-wrapper.sys";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { DownloadTrackParams } from "../common/types/incoming-params.type";
import { DownloadTrackReturn } from "../common/types/download-track-return.type";
import { getDownloadFormat } from "../common/utils/download-track-format.util";
import { getTrackData } from "./get-track-data.lib";

const getTrackAudioArgs = (params: DownloadTrackParams) => [
  "-o",
  "-",
  "--no-playlist",
  "--quiet",
  "--no-mtime",
  "--no-embed-chapters",
  "--no-embed-info-json",
  "-f",
  getDownloadFormat(params.format),
  `${BASE_YT_URL}${params.eid}`,
];

export async function downloadTrack(
  params: DownloadTrackParams,
): Promise<DownloadTrackReturn> {
  const { eid, cacheDirPath } = params;

  const trackDir = join(cacheDirPath, eid);
  const filePath = join(trackDir, `${eid}_audio.webm`);

  const args = getTrackAudioArgs(params);

  try {
    const rawTrack = await getTrackData(eid);

    await mkdir(trackDir, { recursive: true });

    await downloadTrackAudio(filePath, args, rawTrack.acodec !== "opus");

    return {
      filePath,
      rawTrack,
    };
  } catch (err) {
    await unlink(filePath).catch(() => {});
    throw new Error(`Failed download audio for ${filePath}, ${err}`);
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
