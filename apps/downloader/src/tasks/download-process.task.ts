import { PrismaService } from "@aksai/database";
import {
  downloadTrack,
  downloadTrackClip,
  DownloadTrackFormat,
  getTrackData,
} from "@aksai/ytwrapper";

import { claimTasks } from "../dbQueries/claim-tasks.query";
import { downloadLogTask } from "../common/utils/download-log.util";

type Task = Awaited<ReturnType<typeof claimTasks>>[number];

export async function downloadProcess(
  db: PrismaService,
  task: Task,
  cacheDirPath: string,
) {
  try {
    downloadLogTask(task, "PROCESSING");

    const track = await db.track.findUnique({
      where: { eid: task.trackEid },
      select: {
        duration: true,
        audio: true,
        clip: true,
      },
    });

    if (task.type === "AUDIO" && track?.audio) {
      await markTaskCompleted(db, task);
      return;
    }

    if (task.type === "CLIP" && track?.clip) {
      await markTaskCompleted(db, task);
      return;
    }

    if (task.type === "AUDIO") {
      const { rawTrack, filePath } = await downloadTrack({
        eid: task.trackEid,
        format: DownloadTrackFormat.AudioHigh,
        cacheDirPath,
      });

      const data = {
        filepath: filePath,
        acodec: rawTrack.acodec,
        ext: rawTrack.ext,
        filesize: rawTrack.filesize,
      };

      await db.trackAudio.upsert({
        where: { trackEid: task.trackEid },
        create: { trackEid: task.trackEid, ...data },
        update: data,
      });
    }

    if (task.type === "CLIP") {
      const { rawTrack, filePath } = await downloadTrackClip({
        eid: task.trackEid,
        format: DownloadTrackFormat.VideoOnlyLow,
        cacheDirPath,
      });

      const data = {
        filepath: filePath,
        acodec: rawTrack.acodec,
        ext: rawTrack.ext,
        filesize: rawTrack.filesize,
      };
      await db.trackClip.upsert({
        where: { trackEid: task.trackEid },
        create: { trackEid: task.trackEid, ...data },
        update: data,
      });
    }

    await markTaskCompleted(db, task);
  } catch (error) {
    await processOnError(db, task, error as Error);
  }
}

const saveTrackData = async (db: PrismaService, task: Task) => {
  const rawTrack = await getTrackData(task.trackEid);

  await db.track.create({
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

  return rawTrack;
};

const markTaskCompleted = async (db: PrismaService, task: Task) => {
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
};

const processOnError = async (db: PrismaService, task: Task, error: Error) => {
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
};
