import { ChildProcessWithoutNullStreams, spawn } from "child_process";
import {
  Command,
  RunInSpawnResult,
  RunInSpawnReturn,
} from "../common/types/child-process.type";

export function runInSpawn(
  cmd: Command,
  args: string[],
  waitDone = false,
): RunInSpawnReturn {
  const child = spawn(cmd, args, {
    stdio: ["pipe", "pipe", "pipe"],
  }) as ChildProcessWithoutNullStreams;

  if (!waitDone) {
    return {
      child,
      done: Promise.resolve({
        code: 0,
        signal: null,
        output: "",
      }),
    };
  }

  const done = new Promise<RunInSpawnResult>((resolve, reject) => {
    let output = "";

    child.stdout.setEncoding("utf8");

    child.stdout.on("data", (chunk: string) => {
      output += chunk;
    });

    child.once("error", reject);

    child.once("close", (code, signal) => {
      if (signal !== null) {
        reject(new Error(`Process terminated by signal: ${signal}`));
        return;
      }

      if (code !== 0) {
        reject(new Error(`Process exited with code: ${code}`));
        return;
      }

      resolve({
        code: 0,
        signal: null,
        output,
      });
    });
  });

  return {
    child,
    done,
  };
}
