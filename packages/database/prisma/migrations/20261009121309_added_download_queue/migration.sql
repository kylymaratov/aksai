/*
  Warnings:

  - You are about to drop the column `duration` on the `TrackClip` table. All the data in the column will be lost.
  - You are about to drop the column `channel` on the `TrackSource` table. All the data in the column will be lost.
  - You are about to drop the column `uploader` on the `TrackSource` table. All the data in the column will be lost.
  - You are about to drop the column `verified` on the `TrackSource` table. All the data in the column will be lost.
  - You are about to drop the `TrackMedia` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[trackEid,formatId]` on the table `TrackClip` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `source` to the `TrackSource` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "Source" AS ENUM ('YOUTUBE', 'SPOTIFY');

-- CreateEnum
CREATE TYPE "DownloadType" AS ENUM ('AUDIO', 'CLIP');

-- CreateEnum
CREATE TYPE "DownloadStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- DropForeignKey
ALTER TABLE "TrackMedia" DROP CONSTRAINT "TrackMedia_trackEid_fkey";

-- DropIndex
DROP INDEX "TrackClip_trackEid_key";

-- DropIndex
DROP INDEX "TrackSource_channel_idx";

-- DropIndex
DROP INDEX "TrackSource_uploader_idx";

-- AlterTable
ALTER TABLE "TrackClip" DROP COLUMN "duration",
ADD COLUMN     "acodec" TEXT,
ADD COLUMN     "bitrate" INTEGER,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "formatId" TEXT,
ALTER COLUMN "ext" DROP NOT NULL;

-- AlterTable
ALTER TABLE "TrackSource" DROP COLUMN "channel",
DROP COLUMN "uploader",
DROP COLUMN "verified",
ADD COLUMN     "source" TEXT NOT NULL;

-- DropTable
DROP TABLE "TrackMedia";

-- CreateTable
CREATE TABLE "TrackAudio" (
    "id" TEXT NOT NULL,
    "trackEid" TEXT NOT NULL,
    "filepath" TEXT NOT NULL,
    "acodec" TEXT,
    "ext" TEXT,
    "filesize" BIGINT,
    "bitrate" INTEGER,
    "formatId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackAudio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DownloadQueue" (
    "id" TEXT NOT NULL,
    "trackEid" TEXT NOT NULL,
    "type" "DownloadType" NOT NULL,
    "status" "DownloadStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "error" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DownloadQueue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackAudio_trackEid_idx" ON "TrackAudio"("trackEid");

-- CreateIndex
CREATE UNIQUE INDEX "TrackAudio_trackEid_formatId_key" ON "TrackAudio"("trackEid", "formatId");

-- CreateIndex
CREATE INDEX "DownloadQueue_status_createdAt_idx" ON "DownloadQueue"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DownloadQueue_trackEid_idx" ON "DownloadQueue"("trackEid");

-- CreateIndex
CREATE UNIQUE INDEX "DownloadQueue_trackEid_type_key" ON "DownloadQueue"("trackEid", "type");

-- CreateIndex
CREATE INDEX "TrackClip_trackEid_idx" ON "TrackClip"("trackEid");

-- CreateIndex
CREATE UNIQUE INDEX "TrackClip_trackEid_formatId_key" ON "TrackClip"("trackEid", "formatId");

-- AddForeignKey
ALTER TABLE "TrackAudio" ADD CONSTRAINT "TrackAudio_trackEid_fkey" FOREIGN KEY ("trackEid") REFERENCES "Track"("eid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DownloadQueue" ADD CONSTRAINT "DownloadQueue_trackEid_fkey" FOREIGN KEY ("trackEid") REFERENCES "Track"("eid") ON DELETE CASCADE ON UPDATE CASCADE;
