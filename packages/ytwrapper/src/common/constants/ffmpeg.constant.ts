export const CONVERT_TO_WEBM_DECODE = [
  "-y",
  "-i",
  "pipe:0",
  "-vn",
  "-c:a",
  "libopus",
  "-b:a",
  "160k",
  "-f",
  "webm",
];

export const CONVERT_TO_WEBM = [
  "-i",
  "pipe:0",
  "-vn",
  "-c:a",
  "libopus",
  "-b:a",
  "160k",
  "-f",
  "webm",
];

export const CREATE_VIDEO_CLIPS = [
  "-i",
  "pipe:0",
  "-filter_complex",
  "",
  "-map",
  "[outv]",
  "-an",
  "-c:v",
  "libvpx-vp9",
  "-crf",
  "32",
  "-b:v",
  "0",
  "-f",
  "webm",
];
