-- AlterTable
ALTER TABLE "DownloadQueue" ALTER COLUMN "finishedAt" DROP NOT NULL,
ALTER COLUMN "startedAt" DROP NOT NULL;
