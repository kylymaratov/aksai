import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export const downloadFile = async (
  url: string,
  filePath: string,
  headers?: Record<string, string>,
) => {
  const response = await fetch(url, { headers });

  if (!response.ok || !response.body) {
    throw new Error(`Download failed: ${response.status}`);
  }

  await pipeline(
    Readable.fromWeb(response.body as any),
    createWriteStream(filePath),
  );
};
