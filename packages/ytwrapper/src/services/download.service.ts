import { mkdir, rm, writeFile } from "fs/promises";
import { join } from "path";
import { runInSpawn } from "../wrapper/child-process.wrapper";
import { exists, getCacheDirByName } from "../common/utils/cache-dir.util";
import { APPNAME } from "../common/constants/main.constant";
import {
  CONVERT_TO_WEBM,
  CREATE_VIDEO_CLIPS,
} from "../common/constants/ffmpeg.constant";
import { pipeline } from "stream/promises";
import { DOWNLOAD_ARGS } from "../common/constants/yt.constant";
import { DownloadFormat } from "../common/types/download-format.type";

export async function startDownload(id: string) {
  const cacheDir = getCacheDirByName(APPNAME);
  const generalDir = join(cacheDir, id);
  const audioDir = join(generalDir, "audio");
  const clipsDir = join(generalDir, "clips");
  const completePath = join(generalDir, ".complete");
  const audioDownloadArgs = DOWNLOAD_ARGS({
    id,
    format: DownloadFormat.AudioHigh,
  });
  const clipsDownloadArgs = DOWNLOAD_ARGS({
    id,
    format: DownloadFormat.VideoOnlyLow,
  });

  try {
    if (await exists(completePath)) {
      return {
        generalDir,
        audioDir,
        clipsDir,
      };
    }

    await mkdir(generalDir, { recursive: true });

    await Promise.all([
      downloadAudioById(id, audioDir, audioDownloadArgs),
      downloadClipsById(id, clipsDir, clipsDownloadArgs),
    ]);

    await writeFile(completePath, "");

    return {
      generalDir,
      audioDir,
      clipsDir,
    };
  } catch (err) {
    await rm(generalDir, { recursive: true, force: true });
    throw err;
  }
}

async function downloadAudioById(
  id: string,
  audioDir: string,
  downloadArgs: string[],
) {
  await mkdir(audioDir, { recursive: true });

  const yt = runInSpawn("yt-dlp", downloadArgs);

  const audioPath = join(audioDir, `${id}_audio.webm`);

  const ffmpegArgs = [...CONVERT_TO_WEBM, audioPath];

  const ffmpeg = runInSpawn("ffmpeg", ffmpegArgs);

  await pipeProcess(yt, ffmpeg);

  return audioPath;
}

async function downloadClipsById(
  id: string,
  clipsDir: string,
  downloadArgs: string[],
) {
  await mkdir(clipsDir, { recursive: true });

  const yt = runInSpawn("yt-dlp", downloadArgs);

  const clipsPattern = join(clipsDir, `${id}_clip_%03d.webm`);

  const ffmpeg = runInSpawn("ffmpeg", [...CREATE_VIDEO_CLIPS, clipsPattern]);

  await pipeProcess(yt, ffmpeg);

  return clipsPattern;
}

async function pipeProcess(
  source: ReturnType<typeof runInSpawn>,
  target: ReturnType<typeof runInSpawn>,
) {
  const transfer = pipeline(source.child.stdout, target.child.stdin);

  try {
    await Promise.all([transfer, source.done, target.done]);
  } catch (err) {
    source.child.kill();
    target.child.kill();

    await Promise.allSettled([transfer, source.done, target.done]);

    throw err;
  }
}
