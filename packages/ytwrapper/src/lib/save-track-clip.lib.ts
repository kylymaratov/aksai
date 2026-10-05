import { mkdir, rm, unlink, writeFile } from "fs/promises";
import { join } from "path";
import { exists, getCacheDirByName } from "../common/utils/cache-dir.util";
import { APPNAME } from "../common/constants/global.constant";
import { pipeProcess, spawnCmd } from "../sys/process-wrapper.sys";
import { SaveTrackFormat } from "../common/types/save-format.type";
import { getSaveFormat } from "../common/utils/save-track-format.util";
import { BASE_YT_URL } from "../common/constants/youtube.constant";
import { SaveTrackParams } from "../common/types/incoming-params.type";
import { SaveTrackStatus } from "../common/types/save-status.type";
import { SaveTrackClipReturn } from "../common/types/save-track-return.type";
import { getTrackData } from "./track-data.lib";
import { detectTrack } from "../common/utils/detect-music.util";
import { Track } from "@aksai/database";

const CLIP_SEGMENT_DURATION = 10;
const CLIP_SEGMENT_COUNT = 6;
const CLIP_DURATION = CLIP_SEGMENT_DURATION * CLIP_SEGMENT_COUNT;

const getTrackClipArgs = (params: SaveTrackParams) => [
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
  getSaveFormat(params.format),

  `${BASE_YT_URL}${params.id}`,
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

export async function saveAndGetTrackClip(
  id: string,
  track?: Track,
): Promise<SaveTrackClipReturn> {
  const cacheDir = getCacheDirByName(APPNAME);

  const trackDir = join(cacheDir, id);

  const completePath = join(trackDir, ".complete_clip");

  const filePath = join(trackDir, `${id}_clip.webm`);

  try {
    if (await exists(completePath)) {
      return {
        status: SaveTrackStatus.READY,
        filePath,
        cached: true,
      };
    }

    if (!track) {
      track = await getTrackData(id);
    }

    if (!detectTrack(track))
      return {
        status: SaveTrackStatus.FAILED,
        filePath: "",
        cached: false,
      };

    if (track.duration < CLIP_DURATION) {
      throw new Error(`Video ${id} is too short: ${track.duration}s`);
    }

    await mkdir(trackDir, {
      recursive: true,
    });

    const args = getTrackClipArgs({
      id,
      format: SaveTrackFormat.VideoOnlyLow,
    });

    const starts = getRandomSegments(track.duration);

    await saveTrackClip(filePath, args, starts);

    await writeFile(completePath, "");

    return {
      status: SaveTrackStatus.READY,
      filePath,
      cached: false,
    };
  } catch (err) {
    await unlink(filePath).catch(() => {});
    await unlink(completePath).catch(() => {});

    throw new Error(`Failed save ${filePath} file | error ${err}`);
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

async function saveTrackClip(
  filePath: string,
  args: string[],
  starts: number[],
) {
  const yt = spawnCmd("yt-dlp", args, {
    waitDone: true,
  });

  const ffmpegArgs = [...getCreateClipArgs(starts), filePath];

  const ffmpeg = spawnCmd("ffmpeg", ffmpegArgs, {
    waitDone: true,
  });

  await pipeProcess(yt, ffmpeg);
}
