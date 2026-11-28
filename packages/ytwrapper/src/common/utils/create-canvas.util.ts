import { rm } from "node:fs/promises";
import { runChildProccess } from "../../sys/process-wrapper.sys";

const CLIP_DURATION = 5;
const CLIPS_COUNT = 8;
const CANVAS_DURATION = CLIP_DURATION * CLIPS_COUNT;
const MIN_GAP = 1;

export const createCanvas = async (filePath: string, tempFilePath: string) => {
  try {
    const { done: probeDone } = runChildProccess(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        tempFilePath,
      ],
      {
        waitDone: true,
        collectStdout: true,
      },
    );

    const { stdout } = await probeDone;
    const duration = Number(stdout.trim());

    if (
      !Number.isFinite(duration) ||
      duration < CLIPS_COUNT * CLIP_DURATION + (CLIPS_COUNT - 1) * MIN_GAP
    ) {
      throw new Error("Source video is too short for canvas generation");
    }

    const startTimes = generateStartTimes(duration);

    const filters = startTimes.map(
      (time, index) =>
        `[0:v]trim=start=${time.toFixed(3)}:duration=${CLIP_DURATION},` +
        `setpts=PTS-STARTPTS,` +
        `scale=480:854:force_original_aspect_ratio=increase,` +
        `crop=480:854[v${index}]`,
    );

    const inputs = startTimes.map((_, index) => `[v${index}]`).join("");

    const filterComplex =
      `${filters.join(";")};` +
      `${inputs}concat=n=${CLIPS_COUNT}:v=1:a=0[outv]`;

    const ffmpegArgs = [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      tempFilePath,
      "-filter_complex",
      filterComplex,
      "-map",
      "[outv]",
      "-an",
      "-r",
      "24",
      "-c:v",
      "libvpx-vp9",
      "-deadline",
      "realtime",
      "-cpu-used",
      "8",
      "-b:v",
      "60k",
      "-minrate",
      "30k",
      "-maxrate",
      "100k",
      "-bufsize",
      "200k",
      "-t",
      String(CANVAS_DURATION),
      "-y",
      filePath,
    ];

    const { done: ffmpegDone } = runChildProccess("ffmpeg", ffmpegArgs, {
      waitDone: true,
    });

    await ffmpegDone;
  } finally {
    await rm(tempFilePath, { force: true });
  }
};

const generateStartTimes = (duration: number): number[] => {
  const maxStart = duration - CLIP_DURATION;

  if (maxStart < 0) {
    throw new Error("Source video is too short");
  }

  const maxAttempts = 1000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const times: number[] = [];

    while (times.length < CLIPS_COUNT) {
      const candidate = Math.random() * maxStart;

      const isTooClose = times.some(
        (time) => Math.abs(time - candidate) < CLIP_DURATION + MIN_GAP,
      );

      if (!isTooClose) {
        times.push(candidate);
      }
    }

    return times.sort((a, b) => a - b);
  }

  throw new Error("Unable to generate non-overlapping clips");
};
