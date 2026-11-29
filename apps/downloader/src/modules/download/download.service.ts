import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@aksai/database";
import { stat } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { downloadTrack } from "@aksai/ytwrapper";
import { performance } from "node:perf_hooks";
import { extname } from "node:path";
import { runChildProccess } from "@aksai/ytwrapper";
import { createReadStream } from "node:fs";

@Injectable()
export class DownloadService {
  private readonly logger = new Logger(DownloadService.name);

  constructor(private readonly prisma: PrismaService) {}

  async download(
    eid: string,
    onProgress?: (progress: number) => void | Promise<void>,
  ) {
    const startedAt = performance.now();

    const logElapsed = (message: string) => {
      const elapsed = ((performance.now() - startedAt) / 1000).toFixed(2);

      this.logger.log(`[${eid}] ${message} | ${elapsed}s`);
    };

    try {
      await onProgress?.(0);
      logElapsed("Download started");

      const trackId = await this.getInternalTrackId(eid);
      logElapsed(`Track found: ${trackId}`);

      await onProgress?.(30);

      logElapsed("Starting ytwrapper download");

      const { audioPath, canvasPath } = await downloadTrack({ eid });

      if (audioPath) {
        await this.saveAudio(trackId, audioPath);
      }

      if (canvasPath) {
        await this.saveCanvas(trackId, canvasPath);
      }

      logElapsed("ytwrapper download completed");

      await onProgress?.(100);

      const totalTime = ((performance.now() - startedAt) / 1000).toFixed(2);

      this.logger.log(
        `[${eid}] Download completed successfully in ${totalTime}s`,
      );
    } catch (error) {
      const totalTime = ((performance.now() - startedAt) / 1000).toFixed(2);

      this.logger.error(
        `[${eid}] Download failed after ${totalTime}s`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  private async getInternalTrackId(eid: string): Promise<string> {
    const track = await this.prisma.track.findUnique({
      where: { eid },
      select: { id: true },
    });

    if (!track) {
      throw new NotFoundException(`Track ${eid} not found`);
    }

    return track.id;
  }

  private async getMediaMetadata(filepath: string) {
    const { done } = runChildProccess(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration,bit_rate:stream=codec_type,codec_name,channels,sample_rate,width,height,bit_rate",
        "-of",
        "json",
        filepath,
      ],
      {
        waitDone: true,
        collectStdout: true,
      },
    );

    const { stdout } = await done;

    return JSON.parse(stdout) as {
      streams: Array<{
        codec_type?: string;
        codec_name?: string;
        channels?: number;
        sample_rate?: string;
        width?: number;
        height?: number;
        bit_rate?: string;
      }>;
      format?: {
        duration?: string;
        bit_rate?: string;
      };
    };
  }

  private async getFileHash(filepath: string): Promise<string> {
    const hash = createHash("sha256");

    for await (const chunk of createReadStream(filepath)) {
      hash.update(chunk);
    }

    return hash.digest("hex");
  }

  private getBitrate(...values: (string | undefined)[]): number | null {
    for (const value of values) {
      if (!value) continue;

      const bitrate = Number(value);

      if (Number.isFinite(bitrate) && bitrate > 0) {
        return Math.round(bitrate);
      }
    }

    return null;
  }

  private getDuration(value?: string): number | null {
    if (!value) return null;

    const duration = Number(value);

    return Number.isFinite(duration) && duration > 0 ? duration : null;
  }

  private async saveAudio(trackId: string, filepath: string) {
    const [file, metadata, hash] = await Promise.all([
      stat(filepath),
      this.getMediaMetadata(filepath),
      this.getFileHash(filepath),
    ]);

    const audio = metadata.streams.find(
      (stream) => stream.codec_type === "audio",
    );

    if (!audio) {
      throw new Error(`Audio stream not found: ${filepath}`);
    }

    const ext = extname(filepath).slice(1);

    if (!ext) {
      throw new Error(`Cannot determine file extension: ${filepath}`);
    }

    const data = {
      filepath,
      ext,
      acodec: audio.codec_name ?? null,
      channels: audio.channels ?? null,
      sampleRate: audio.sample_rate ? Number(audio.sample_rate) : null,
      duration: this.getDuration(metadata.format?.duration),
      filesize: BigInt(file.size),
      bitrate: this.getBitrate(audio.bit_rate, metadata.format?.bit_rate),
      hash,
    };

    await this.prisma.trackAudio.upsert({
      where: {
        trackId_ext: {
          trackId,
          ext,
        },
      },
      create: {
        id: randomUUID(),
        trackId,
        ...data,
      },
      update: data,
    });

    this.logger.log(`Audio metadata saved: ${trackId}`);
  }

  private async saveCanvas(trackId: string, filepath: string) {
    const [file, metadata, hash] = await Promise.all([
      stat(filepath),
      this.getMediaMetadata(filepath),
      this.getFileHash(filepath),
    ]);

    const video = metadata.streams.find(
      (stream) => stream.codec_type === "video",
    );

    if (!video) {
      throw new Error(`Video stream not found: ${filepath}`);
    }

    const audio = metadata.streams.find(
      (stream) => stream.codec_type === "audio",
    );

    const ext = extname(filepath).slice(1);

    if (!ext) {
      throw new Error(`Cannot determine file extension: ${filepath}`);
    }

    const data = {
      filepath,
      ext,
      vcodec: video.codec_name ?? null,
      acodec: audio?.codec_name ?? null,
      width: video.width ?? null,
      height: video.height ?? null,
      duration: this.getDuration(metadata.format?.duration),
      filesize: BigInt(file.size),
      bitrate: this.getBitrate(video.bit_rate, metadata.format?.bit_rate),
      hash,
    };

    await this.prisma.trackCanvas.upsert({
      where: {
        trackId_ext: {
          trackId,
          ext,
        },
      },
      create: {
        id: randomUUID(),
        trackId,
        ...data,
      },
      update: data,
    });

    this.logger.log(`Canvas metadata saved: ${trackId}`);
  }
}
