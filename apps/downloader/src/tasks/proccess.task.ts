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

export async function processAudioTask(
  db: PrismaService,
  task: Task,
  cacheDirPath: string,
) {
  try {
    downloadLogTask(task, "PROCESSING");

    const track = await db.track.findUnique({
      where: { eid: task.trackEid },
    });

    if (!track) await saveTrackData(db, task);

    const rawTrack = await getTrackData(task.trackEid);

    const trackAudio = await downloadTrack({
      cacheDirPath,
      format: DownloadTrackFormat.AudioHigh,
      shouldConvert: rawTrack?.acodec !== "opus",
      id: task.trackEid,
    });

    await db.trackAudio.upsert({
      where: { trackEid: task.trackEid },
      create: {
        trackEid: task.trackEid,
        filepath: trackAudio.filePath,
        acodec: rawTrack?.acodec,
        ext: rawTrack?.ext,
        filesize: rawTrack?.filesize,
      },
      update: {
        filepath: trackAudio.filePath,
        acodec: rawTrack?.acodec,
        ext: rawTrack?.ext,
        filesize: rawTrack?.filesize,
      },
    });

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
    processOnError(db, task, error as Error);
  }
}

export const processClipTask = async (
  db: PrismaService,
  task: Task,
  cacheDirPath: string,
) => {
  try {
    downloadLogTask(task, "PROCESSING");

    const track = await db.track.findUnique({
      where: { eid: task.trackEid },
    });

    if (!track) await saveTrackData(db, task);

    const rawTrack = await getTrackData(task.trackEid);

    const trackClip = await downloadTrackClip({
      id: task.trackEid,
      cacheDirPath,
      duration: rawTrack?.duration ?? 0,
      format: DownloadTrackFormat.VideoOnlyLow,
    });

    await db.trackClip.upsert({
      where: { trackEid: task.trackEid },
      create: {
        trackEid: task.trackEid,
        filepath: trackClip.filePath,
        acodec: rawTrack?.acodec,
        ext: rawTrack?.ext,
        filesize: rawTrack?.filesize,
      },
      update: {
        filepath: trackClip.filePath,
        acodec: rawTrack?.acodec,
        ext: rawTrack?.ext,
        filesize: rawTrack?.filesize,
      },
    });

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
    processOnError(db, task, error as Error);
  }
};

const saveTrackData = async (db: PrismaService, task: Task) => {
  const rawTrack = await getTrackData(task.trackEid);

  const savedTrack = await db.track.create({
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

  return savedTrack;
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
