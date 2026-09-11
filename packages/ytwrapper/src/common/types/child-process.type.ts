import { ChildProcessWithoutNullStreams } from "child_process";

export interface RunInSpawnResult {
  code: number;
  signal: null;
  output?: any;
}

export type Command = "yt-dlp" | "ffmpeg";

export interface RunInSpawnReturn {
  child: ChildProcessWithoutNullStreams;
  done: Promise<RunInSpawnResult>;
}
