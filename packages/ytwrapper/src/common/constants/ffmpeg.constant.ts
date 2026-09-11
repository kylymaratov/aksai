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
  "copy",
  "-f",
  "webm",
];

export const CREATE_VIDEO_CLIPS = [
  "-i",
  "pipe:0",
  "-an",
  "-c:v",
  "copy",
  "-f",
  "segment",
  "-segment_time",
  "10",
  "-reset_timestamps",
  "1",
];
