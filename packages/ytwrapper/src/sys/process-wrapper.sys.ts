import {
  ChildProcessWithoutNullStreams,
  spawn,
  SpawnOptions,
} from "child_process";
import {
  Command,
  SpawnCmdResult,
  SpawnCmdReturn,
  SpawnCmdOptions,
} from "../common/types/process-wrapper.type";
import { pipeline } from "stream/promises";

export function spawnCmd(
  cmd: Command,
  args: string[],
  options: SpawnCmdOptions = {},
): SpawnCmdReturn {
  const { waitDone = false, collectStdout = false } = options;

  const child = spawn(cmd, args, {
    stdio: ["pipe", "pipe", "pipe"],
  }) as ChildProcessWithoutNullStreams;

  if (!waitDone) {
    return {
      child,
      done: Promise.resolve({
        code: 0,
        signal: null,
        stdout: "",
        stderr: "",
      }),
    };
  }

  const done = new Promise<SpawnCmdResult>((resolve, reject) => {
    let stdout = "";
    let stderr = "";

    if (collectStdout) {
      child.stdout.setEncoding("utf8");

      child.stdout.on("data", (chunk: string) => {
        stdout += chunk;
      });
    }

    child.stderr.setEncoding("utf8");

    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });

    child.once("error", reject);

    child.once("close", (code, signal) => {
      if (signal !== null) {
        reject(new Error(`Process terminated by signal: ${signal}`));
        return;
      }

      if (code !== 0) {
        reject(new Error(`Process exited with code: ${code}\n${stderr}`));
        return;
      }

      resolve({
        code: 0,
        signal: null,
        stdout,
        stderr,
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

  const results = await Promise.allSettled([
    transfer,
    source.done,
    target.done,
  ]);

  const [transferResult, sourceResult, targetResult] = results;

  if (targetResult.status === "rejected") {
    source.child.kill();
    target.child.kill();

    throw targetResult.reason;
  }

  if (sourceResult.status === "rejected") {
    target.child.kill();

    throw sourceResult.reason;
  }

  if (transferResult.status === "rejected") {
    target.child.kill();

    throw transferResult.reason;
  }
}
