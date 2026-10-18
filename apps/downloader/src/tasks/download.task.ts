import { PrismaService } from "@aksai/database";
import {
  downloadTrack,
  downloadTrackClip,
  DownloadTrackFormat,
  getTrackData,
} from "@aksai/ytwrapper";
import { getCacheDirByName } from "../common/utils/cache-dir.util";
import { globalConfig } from "../common/constants/global.contant";
import { claimTasks } from "../dbQueries/claim-tasks.query";
import { downloadLogTask } from "../common/utils/download-log.util";

export const downloadTask = async (concurrency: number) => {
  const db = new PrismaService();
  const cacheDirPath = getCacheDirByName(globalConfig.APPNAME);

  try {
    await db.$connect();

    const tasks = await claimTasks(db);

    for (let i = 0; i < tasks.length; i += concurrency) {
      const batch = tasks.slice(i, i + concurrency);

      await Promise.all(
        batch.map((task) => processTask(db, task, cacheDirPath)),
      );
    }
  } catch (error) {
    console.error("Download worker failed:", error);
  } finally {
    await db.$disconnect();
  }
};

async function processTask(
  db: PrismaService,
  task: Awaited<ReturnType<typeof claimTasks>>[number],
  cacheDirPath: string,
) {
  try {
    downloadLogTask(task, "PROCESSING");

    let track = await db.track.findUnique({
      where: { eid: task.trackEid },
    });

    let rawTrack = await getTrackData(task.trackEid);

    if (!track) {
      track = await db.track.create({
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

    if (task.type === "AUDIO") {
      const audio = await downloadTrack({
        cacheDirPath,
        format: DownloadTrackFormat.AudioHigh,
        shouldConvert: rawTrack.acodec !== "opus",
        id: rawTrack.eid,
      });

      await db.trackAudio.upsert({
        where: { trackEid: task.trackEid },
        create: {
          trackEid: task.trackEid,
          filepath: audio.filePath,
          acodec: rawTrack.acodec,
          ext: rawTrack.ext,
          filesize: rawTrack.filesize,
        },
        update: {
          filepath: audio.filePath,
          acodec: rawTrack.acodec,
          ext: rawTrack.ext,
          filesize: rawTrack.filesize,
        },
      });
    } else if (task.type === "CLIP") {
      const clip = await downloadTrackClip({
        id: rawTrack.eid,
        cacheDirPath,
        duration: rawTrack.duration ?? 0,
        format: DownloadTrackFormat.VideoOnlyLow,
      });

      await db.trackClip.upsert({
        where: { trackEid: task.trackEid },
        create: {
          trackEid: task.trackEid,
          filepath: clip.filePath,
          acodec: rawTrack.acodec,
          ext: rawTrack.ext,
          filesize: rawTrack.filesize,
        },
        update: {
          filepath: clip.filePath,
          acodec: rawTrack.acodec,
          ext: rawTrack.ext,
          filesize: rawTrack.filesize,
        },
      });
    }

    await db.downloadQueue.updateMany({
      where: {
        id: task.id,
        status: "PROCESSING",
      },
      data: {
        status: "COMPLETED",
        error: null,
      },
    });

    downloadLogTask(task, "COMPLETED");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const exhausted = task.attempts >= task.maxAttempts;

    await db.downloadQueue.updateMany({
      where: {
        id: task.id,
        status: "PROCESSING",
      },
      data: {
        status: exhausted ? "FAILED" : "PENDING",
        error: message.slice(0, 255),
      },
    });

    downloadLogTask(task, "FAILED");
  }
}
