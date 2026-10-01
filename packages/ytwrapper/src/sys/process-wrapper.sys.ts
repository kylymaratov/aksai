import { ChildProcessWithoutNullStreams, spawn } from "child_process";
import {
  Command,
  SpawnCmdResult,
  SpawnCmdReturn,
} from "../common/types/process-wrapper.type";
import { pipeline } from "stream/promises";

export function spawnCmd(
  cmd: Command,
  args: string[],
  waitDone = false,
): SpawnCmdReturn {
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

  const done = new Promise<SpawnCmdResult>((resolve, reject) => {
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

export async function pipeProcess(
  source: ReturnType<typeof spawnCmd>,
  target: ReturnType<typeof spawnCmd>,
) {
  const transfer = pipeline(source.child.stdout, target.child.stdin);

  try {
    await Promise.all([transfer, source.done, target.done]);
  } catch (err) {
    source.child.kill();
    target.child.kill();

    await Promise.allSettled([transfer, source.done, target.done]);

    throw err;
  }
}
