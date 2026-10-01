import { ChildProcessWithoutNullStreams } from "child_process";

export interface SpawnCmdResult {
  code: number;
  signal: null;
  output?: any;
}

export interface SpawnCmdReturn {
  child: ChildProcessWithoutNullStreams;
  done: Promise<SpawnCmdResult>;
}

export type Command = "yt-dlp" | "ffmpeg";
