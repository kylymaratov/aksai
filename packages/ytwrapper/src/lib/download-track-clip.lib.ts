import { mkdir, unlink } from "fs/promises";
import { join } from "path";
import { pipeProcess, spawnCmd } from "../sys/process-wrapper.sys";
import { getDownloadFormat } from "../common/utils/download-track-format.util";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { DownloadtrackClipParams } from "../common/types/incoming-params.type";
import { DownloadTrackClipReturn } from "../common/types/download-track-return.type";
import { getTrackData } from "./get-track-data.lib";

const CLIP_SEGMENT_DURATION = 10;
const CLIP_SEGMENT_COUNT = 6;
const CLIP_DURATION = CLIP_SEGMENT_DURATION * CLIP_SEGMENT_COUNT;

const getTrackClipArgs = (params: DownloadtrackClipParams) => [
  "-loglevel",
  "error",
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

function getCreateClipArgs(starts: number[]) {
  const filters = starts
    .map(
      (start, index) =>
        `[0:v]trim=start=${start}:duration=${CLIP_SEGMENT_DURATION},setpts=PTS-STARTPTS[v${index}]`,
    )
    .join(";");

  const inputs = starts.map((_, index) => `[v${index}]`).join("");

  const filterComplex = `${filters};${inputs}concat=n=${starts.length}:v=1:a=0[outv]`;

  return [
    "-i",
    "pipe:0",
    "-filter_complex",
    filterComplex,
    "-map",
    "[outv]",
    "-an",
    "-c:v",
    "libvpx-vp9",
    "-crf",
    "32",
    "-b:v",
    "0",
    "-deadline",
    "good",
    "-cpu-used",
    "4",
    "-f",
    "webm",
  ];
}

export async function downloadTrackClip(
  params: DownloadtrackClipParams,
): Promise<DownloadTrackClipReturn> {
  const { eid, cacheDirPath } = params;

  const trackDir = join(cacheDirPath, eid);
  const filePath = join(trackDir, `${eid}_clip.webm`);

  try {
    const rawTrack = await getTrackData(eid);

    if (!rawTrack || !rawTrack.duration)
      throw new Error("Track data not found!");

    if (rawTrack.duration < CLIP_DURATION) {
      throw new Error(`Video ${eid} is too short: ${rawTrack.duration}s`);
    }

    await mkdir(trackDir, {
      recursive: true,
    });

    const args = getTrackClipArgs(params);

    const starts = getRandomSegments(rawTrack.duration);

    await goDownloadTrackClip(filePath, args, starts);

    return {
      rawTrack,
      filePath,
    };
  } catch (err) {
    await unlink(filePath).catch(() => {});

    throw new Error(`Failed download clip for ${filePath}, ${err}`);
  }
}

function getRandomSegments(duration: number): number[] {
  if (duration < CLIP_DURATION) {
    throw new Error(
      `Video is too short: ${duration}s, required at least ${CLIP_DURATION}s`,
    );
  }

  const maxStart = Math.floor(duration - CLIP_SEGMENT_DURATION);

  const starts = new Set<number>();

  while (starts.size < CLIP_SEGMENT_COUNT) {
    const start = Math.floor(Math.random() * (maxStart + 1));

    starts.add(start);
  }

  return [...starts];
}

async function goDownloadTrackClip(
  filePath: string,
  args: string[],
  starts: number[],
) {
  console.log(args);
  const yt = spawnCmd("yt-dlp", args, {
    waitDone: true,
  });

  const ffmpegArgs = [...getCreateClipArgs(starts), filePath];

  const ffmpeg = spawnCmd("ffmpeg", ffmpegArgs, {
    waitDone: true,
  });

  await pipeProcess(yt, ffmpeg);
}
