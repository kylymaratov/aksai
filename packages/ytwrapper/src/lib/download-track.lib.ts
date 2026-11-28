import { TrackContent } from "@aksai/common";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { ContentFormat } from "../common/types/content-format.type";
import { DownloadTrackContentParam } from "../common/types/incoming-params.type";
import { runChildProccess } from "../sys/process-wrapper.sys";
import { DEFAULT_DOWNLOAD_PATH } from "../common/constants/global.constant";
import { mkdir, stat } from "node:fs/promises";
import { createCanvas } from "../common/utils/create-canvas.util";
import { checkFile } from "../common/utils/check-file.util";

const getTrackFormatsArgs = (param: DownloadTrackContentParam) => [
  "--dump-single-json",
  `${BASE_YT_URL}${param.eid}`,
  "--no-playlist",
  "--no-check-certificates",
  "--quiet",
  "--no-warnings",
  "--ignore-errors",
];

export const downloadTrack = async (param: DownloadTrackContentParam) => {
  try {
    const args = getTrackFormatsArgs(param);

    const { done } = runChildProccess("yt-dlp", args, {
      waitDone: true,
      collectStdout: true,
    });

    const { stdout } = await done;

    const parsedOutput = JSON.parse(stdout.trim());

    const formats = parsedOutput.formats as ContentFormat[];

    switch (param.type) {
      case TrackContent.AUIDO:
        await downloadTrackAudio(param, formats);
        break;

      case TrackContent.CANVAS:
        await downloadTrackCanvas(param, formats);
        break;
      default:
        await downloadTrackAudio(param, formats);
        await downloadTrackCanvas(param, formats);
    }
  } catch (error) {
    console.error(`Download error: ${error}`);
  }
};

const downloadTrackAudio = async (
  param: DownloadTrackContentParam,
  formats: ContentFormat[],
) => {
  try {
    const bestAudio = formats
      .filter(
        (f) => f.ext === "webm" && f.acodec !== "none" && f.vcodec === "none",
      )
      .sort((a, b) => (b.abr ?? b.tbr ?? 0) - (a.abr ?? a.tbr ?? 0))[0];

    const downloadPath = `${DEFAULT_DOWNLOAD_PATH}/${param.eid}`;
    const filePath = `${downloadPath}/${param.eid}_audio.${bestAudio.ext}`;
    const existsFile = await checkFile(filePath);

    if (existsFile) return;

    await mkdir(downloadPath, { recursive: true });

    const downloadArgs = [
      "-f",
      bestAudio.format_id,
      "-o",
      filePath,
      "--no-playlist",
      "--no-check-certificates",
      "--newline",
      "--progress",
      `${BASE_YT_URL}${param.eid}`,
    ];

    const { done } = runChildProccess("yt-dlp", downloadArgs, {
      waitDone: true,
    });

    await done;
  } catch (error) {
    throw error;
  }
};

const downloadTrackCanvas = async (
  param: DownloadTrackContentParam,
  formats: ContentFormat[],
) => {
  try {
    const videoMuted = formats
      .filter(
        (f) =>
          f.ext === "webm" &&
          f.vcodec !== "none" &&
          f.acodec === "none" &&
          f.height === 240,
      )
      .sort((a, b) => (a.tbr ?? Infinity) - (b.tbr ?? Infinity))[0];

    const downloadPath = `${DEFAULT_DOWNLOAD_PATH}/${param.eid}`;

    await mkdir(downloadPath, { recursive: true });

    const tempFilePath = `${downloadPath}/${param.eid}_temp.${videoMuted.ext}`;
    const filePath = `${downloadPath}/${param.eid}_canvas.${videoMuted.ext}`;

    const existsTempFile = await checkFile(tempFilePath);

    if (existsTempFile) {
      return await createCanvas(filePath, tempFilePath);
    }

    const downloadArgs = [
      "-f",
      videoMuted.format_id,
      "-o",
      tempFilePath,
      "--no-playlist",
      "--no-check-certificates",
      "--newline",
      "--progress",
      `${BASE_YT_URL}${param.eid}`,
    ];

    const { done } = runChildProccess("yt-dlp", downloadArgs, {
      waitDone: true,
    });
    await done;

    await createCanvas(filePath, tempFilePath);
  } catch (error) {
    throw error;
  }
};
