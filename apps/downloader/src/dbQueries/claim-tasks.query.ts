import { PrismaService } from "@aksai/database";

export async function claimTasks(db: PrismaService, type: "AUDIO" | "CLIP") {
  return db.$transaction(async (tx) => {
    return tx.$queryRaw<
      Array<{
        id: string;
        trackEid: string;
        type: "AUDIO" | "CLIP";
        attempts: number;
        maxAttempts: number;
      }>
    >`
      WITH picked AS (
        SELECT "id"
        FROM "DownloadQueue"
        WHERE "status" = 'PENDING'
          AND "type" = ${type}::"DownloadType"
          AND "attempts" < "maxAttempts"
        ORDER BY "createdAt" ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 10
      )
      UPDATE "DownloadQueue" AS q
      SET
        "status" = 'PROCESSING',
        "attempts" = q."attempts" + 1,
        "error" = NULL,
        "updatedAt" = NOW()
      FROM picked
      WHERE q."id" = picked."id"
      RETURNING
        q."id",
        q."trackEid",
        q."type",
        q."attempts",
        q."maxAttempts"
    `;
  });
}
