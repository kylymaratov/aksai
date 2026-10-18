import cron from "node-cron";
import { PrismaService } from "@aksai/database";
import {
  downloadTrack,
  downloadTrackClip,
  DownloadTrackFormat,
  getTrackData,
} from "@aksai/ytwrapper";
import { RawTrack } from "@aksai/common";
import { config } from "dotenv";
import { globalConfig } from "../common/constants/global.contant";
import { getCacheDirByName } from "../common/utils/cache-dir.util";

config();

const client = new PrismaService();
const cacheDirPath = getCacheDirByName(globalConfig.APPNAME);

let running = false;

cron.schedule(
  "*/30 * * * * *",
  async () => {
    if (running) return;
    running = true;

    try {
      await client.$connect();
      await recoverStaleTasks();

      const tasks = await client.downloadQueue.findMany({
        where: {
          status: "PENDING",
          attempts: { lt: 5 },
        },
        orderBy: { createdAt: "asc" },
        take: 10,
      });

      for (const task of tasks) {
        try {
          console.log(`Task ${task.trackEid} in process`);
          let rawTrack: RawTrack | null = null;

          const claimed = await client.downloadQueue.updateMany({
            where: {
              id: task.id,
              status: "PENDING",
            },
            data: {
              status: "PROCESSING",
              attempts: { increment: 1 },
              error: null,
            },
          });

          if (claimed.count === 0) continue;

          let track = await client.track.findUnique({
            where: { eid: task.trackEid },
          });

          if (!track) {
            rawTrack = await getTrackData(task.trackEid);

            track = await client.track.create({
              data: {
                eid: rawTrack.eid,
                rawTitle: rawTrack.rawTitle,
                artist: rawTrack.artist ?? "",
                duration: rawTrack.duration ?? 0,
                title: rawTrack.title,
                source: {
                  create: { source: "YOUTUBE" },
                },
                metadata: {
                  create: {
                    album: rawTrack.album,
                    categories: rawTrack.categories ?? [],
                    tags: rawTrack.tags ?? [],
                    description: rawTrack.description,
                  },
                },
              },
            });
          }

          if (!rawTrack) {
            rawTrack = await getTrackData(track.eid);
          }

          if (task.type === "AUDIO") {
            const trackAudio = await downloadTrack({
              cacheDirPath,
              format: DownloadTrackFormat.AudioHigh,
              shouldConvert: rawTrack.acodec !== "opus",
              id: rawTrack.eid,
            });

            await client.trackAudio.upsert({
              where: { trackEid: task.trackEid },
              create: {
                trackEid: task.trackEid,
                filepath: trackAudio.filePath,
                acodec: rawTrack.acodec,
                ext: rawTrack.ext,
                filesize: rawTrack.filesize,
              },
              update: {
                filepath: trackAudio.filePath,
                acodec: rawTrack.acodec,
                ext: rawTrack.ext,
                filesize: rawTrack.filesize,
              },
            });
          }

          if (task.type === "CLIP") {
            const trackClip = await downloadTrackClip({
              id: rawTrack.eid,
              cacheDirPath,
              duration: rawTrack.duration ?? 0,
              format: DownloadTrackFormat.VideoOnlyLow,
            });

            await client.trackClip.upsert({
              where: { trackEid: task.trackEid },
              create: {
                trackEid: task.trackEid,
                filepath: trackClip.filePath,
                acodec: rawTrack.acodec,
                ext: rawTrack.ext,
                filesize: rawTrack.filesize,
              },
              update: {
                filepath: trackClip.filePath,
                acodec: rawTrack.acodec,
                ext: rawTrack.ext,
                filesize: rawTrack.filesize,
              },
            });
          }

          await client.downloadQueue.update({
            where: { id: task.id },
            data: {
              status: "COMPLETED",
              error: null,
            },
          });
          console.log(`Task ${task.trackEid} completed`);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          const attemptsAfterClaim = task.attempts + 1;

          await client.downloadQueue.update({
            where: { id: task.id },
            data: {
              status:
                attemptsAfterClaim < task.maxAttempts ? "PENDING" : "FAILED",
              error: message.slice(0, 255),
            },
          });
          console.log(`Task ${task.trackEid} error ${error}`);
        }
      }
    } catch (error) {
      console.error("Download queue worker failed:", error);
    } finally {
      running = false;
    }
  },
  {
    name: "download-track",
    timezone: "Asia/Bishkek",
  },
);

const STALE_AFTER_MS = 30 * 60 * 1000;

async function recoverStaleTasks() {
  const staleBefore = new Date(Date.now() - STALE_AFTER_MS);

  const staleTasks = await client.downloadQueue.findMany({
    where: {
      status: "PROCESSING",
      updatedAt: { lt: staleBefore },
    },
    select: {
      id: true,
      attempts: true,
      maxAttempts: true,
    },
  });

  for (const task of staleTasks) {
    const exhausted = task.attempts >= task.maxAttempts;

    await client.downloadQueue.updateMany({
      where: {
        id: task.id,
        status: "PROCESSING",
        updatedAt: { lt: staleBefore },
      },
      data: {
        status: exhausted ? "FAILED" : "PENDING",
        error: exhausted
          ? "Task timed out; maximum attempts reached"
          : "Task timed out; scheduled for retry",
      },
    });
  }
}
