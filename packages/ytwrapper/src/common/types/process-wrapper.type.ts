import { ChildProcessWithoutNullStreams } from "child_process";

export interface SpawnCmdResult {
  code: number;
  signal: null;
  stdout?: any;
  stderr?: any;
}

export interface SpawnCmdReturn {
  child: ChildProcessWithoutNullStreams;
  done: Promise<SpawnCmdResult>;
}

export interface SpawnCmdOptions {
  waitDone?: boolean;
  collectStdout?: boolean;
}

export type Command = "yt-dlp" | "ffmpeg" | "ffprobe";
