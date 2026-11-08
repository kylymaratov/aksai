/*
  Warnings:

  - The values [CLIP] on the enum `DownloadType` will be removed. If these variants are still used in the database, this will fail.
  - The primary key for the `Track` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `artist` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `duration` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `rawTitle` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `thumbnail` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `formatId` on the `TrackAudio` table. All the data in the column will be lost.
  - You are about to drop the column `trackEid` on the `TrackAudio` table. All the data in the column will be lost.
  - You are about to drop the column `trackEid` on the `TrackMetadata` table. All the data in the column will be lost.
  - You are about to drop the `TrackClip` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TrackSource` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[eid]` on the table `Track` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[trackId,ext]` on the table `TrackAudio` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[trackId]` on the table `TrackMetadata` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `finishedAt` to the `DownloadQueue` table without a default value. This is not possible if the table is not empty.
  - Added the required column `startedAt` to the `DownloadQueue` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `Track` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `trackId` to the `TrackAudio` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `TrackAudio` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rawTitle` to the `TrackMetadata` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sourceUrl` to the `TrackMetadata` table without a default value. This is not possible if the table is not empty.
  - Added the required column `trackId` to the `TrackMetadata` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `TrackMetadata` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "DownloadType_new" AS ENUM ('AUDIO', 'CANVAS');
ALTER TABLE "DownloadQueue" ALTER COLUMN "type" TYPE "DownloadType_new" USING ("type"::text::"DownloadType_new");
ALTER TYPE "DownloadType" RENAME TO "DownloadType_old";
ALTER TYPE "DownloadType_new" RENAME TO "DownloadType";
DROP TYPE "public"."DownloadType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "TrackAudio" DROP CONSTRAINT "TrackAudio_trackEid_fkey";

-- DropForeignKey
ALTER TABLE "TrackClip" DROP CONSTRAINT "TrackClip_trackEid_fkey";

-- DropForeignKey
ALTER TABLE "TrackMetadata" DROP CONSTRAINT "TrackMetadata_trackEid_fkey";

-- DropForeignKey
ALTER TABLE "TrackSource" DROP CONSTRAINT "TrackSource_trackEid_fkey";

-- DropIndex
DROP INDEX "DownloadQueue_trackEid_key";

-- DropIndex
DROP INDEX "Track_artist_idx";

-- DropIndex
DROP INDEX "Track_title_idx";

-- DropIndex
DROP INDEX "TrackAudio_trackEid_formatId_key";

-- DropIndex
DROP INDEX "TrackAudio_trackEid_idx";

-- DropIndex
DROP INDEX "TrackAudio_trackEid_key";

-- DropIndex
DROP INDEX "TrackMetadata_trackEid_key";

-- AlterTable
ALTER TABLE "DownloadQueue" ADD COLUMN     "finishedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "startedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Track" DROP CONSTRAINT "Track_pkey",
DROP COLUMN "artist",
DROP COLUMN "duration",
DROP COLUMN "rawTitle",
DROP COLUMN "thumbnail",
DROP COLUMN "title",
ADD COLUMN     "id" TEXT NOT NULL,
ADD CONSTRAINT "Track_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "TrackAudio" DROP COLUMN "formatId",
DROP COLUMN "trackEid",
ADD COLUMN     "channels" INTEGER,
ADD COLUMN     "duration" DOUBLE PRECISION,
ADD COLUMN     "hash" TEXT,
ADD COLUMN     "sampleRate" INTEGER,
ADD COLUMN     "trackId" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "TrackMetadata" DROP COLUMN "trackEid",
ADD COLUMN     "artist" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "genres" JSONB,
ADD COLUMN     "rawTitle" TEXT NOT NULL,
ADD COLUMN     "releaseDate" TEXT,
ADD COLUMN     "sourceUrl" TEXT NOT NULL,
ADD COLUMN     "thumbnail" TEXT,
ADD COLUMN     "title" TEXT,
ADD COLUMN     "trackId" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- DropTable
DROP TABLE "TrackClip";

-- DropTable
DROP TABLE "TrackSource";

-- DropEnum
DROP TYPE "SourceType";

-- CreateTable
CREATE TABLE "TrackRelation" (
    "id" TEXT NOT NULL,
    "sourceTrackId" TEXT NOT NULL,
    "targetTrackId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackRelation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackCanvas" (
    "id" TEXT NOT NULL,
    "filepath" TEXT NOT NULL,
    "ext" TEXT,
    "vcodec" TEXT,
    "acodec" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "duration" DOUBLE PRECISION,
    "filesize" BIGINT,
    "bitrate" INTEGER,
    "hash" TEXT,
    "trackId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackCanvas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackRelation_sourceTrackId_idx" ON "TrackRelation"("sourceTrackId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackRelation_sourceTrackId_targetTrackId_key" ON "TrackRelation"("sourceTrackId", "targetTrackId");

-- CreateIndex
CREATE INDEX "TrackCanvas_trackId_idx" ON "TrackCanvas"("trackId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackCanvas_trackId_ext_key" ON "TrackCanvas"("trackId", "ext");

-- CreateIndex
CREATE UNIQUE INDEX "Track_eid_key" ON "Track"("eid");

-- CreateIndex
CREATE INDEX "TrackAudio_trackId_idx" ON "TrackAudio"("trackId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackAudio_trackId_ext_key" ON "TrackAudio"("trackId", "ext");

-- CreateIndex
CREATE UNIQUE INDEX "TrackMetadata_trackId_key" ON "TrackMetadata"("trackId");

-- CreateIndex
CREATE INDEX "TrackMetadata_artist_idx" ON "TrackMetadata"("artist");

-- CreateIndex
CREATE INDEX "TrackMetadata_title_idx" ON "TrackMetadata"("title");

-- AddForeignKey
ALTER TABLE "TrackRelation" ADD CONSTRAINT "TrackRelation_sourceTrackId_fkey" FOREIGN KEY ("sourceTrackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackRelation" ADD CONSTRAINT "TrackRelation_targetTrackId_fkey" FOREIGN KEY ("targetTrackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackMetadata" ADD CONSTRAINT "TrackMetadata_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackCanvas" ADD CONSTRAINT "TrackCanvas_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackAudio" ADD CONSTRAINT "TrackAudio_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;
