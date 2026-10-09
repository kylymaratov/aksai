/*
  Warnings:

  - A unique constraint covering the columns `[trackEid]` on the table `DownloadQueue` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `source` on the `TrackSource` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('YOUTUBE', 'SPOTIFY');

-- AlterTable
ALTER TABLE "TrackSource" DROP COLUMN "source",
ADD COLUMN     "source" "SourceType" NOT NULL;

-- DropEnum
DROP TYPE "Source";

-- CreateIndex
CREATE UNIQUE INDEX "DownloadQueue_trackEid_key" ON "DownloadQueue"("trackEid");
