import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@aksai/database";
import { stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { downloadTrack } from "@aksai/ytwrapper";
import { performance } from "node:perf_hooks";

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

      await downloadTrack({ eid });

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

  private async saveAudio(trackId: string, filepath: string) {
    const metadata = await stat(filepath);

    await this.prisma.trackAudio.upsert({
      where: {
        trackId_ext: {
          trackId,
          ext: "webm",
        },
      },
      create: {
        id: randomUUID(),
        trackId,
        filepath,
        ext: "webm",
        acodec: "opus",
        filesize: BigInt(metadata.size),
      },
      update: {
        filepath,
        filesize: BigInt(metadata.size),
      },
    });

    this.logger.log(`Audio metadata saved: ${trackId}`);
  }

  private async saveCanvas(trackId: string, filepath: string) {
    const metadata = await stat(filepath);

    await this.prisma.trackCanvas.upsert({
      where: {
        trackId_ext: {
          trackId,
          ext: "webm",
        },
      },
      create: {
        id: randomUUID(),
        trackId,
        filepath,
        ext: "webm",
        vcodec: "vp9",
        width: 480,
        height: 854,
        duration: 40,
        filesize: BigInt(metadata.size),
      },
      update: {
        filepath,
        filesize: BigInt(metadata.size),
      },
    });

    this.logger.log(`Canvas metadata saved: ${trackId}`);
  }
}
