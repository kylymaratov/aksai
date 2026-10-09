/*
  Warnings:

  - You are about to drop the column `acodec` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `album` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `categories` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `channel` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `channelIsVerified` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `ext` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `filesize` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `tags` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `track` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `uploader` on the `Track` table. All the data in the column will be lost.
  - You are about to drop the column `viewCount` on the `Track` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Track" DROP COLUMN "acodec",
DROP COLUMN "album",
DROP COLUMN "categories",
DROP COLUMN "channel",
DROP COLUMN "channelIsVerified",
DROP COLUMN "description",
DROP COLUMN "ext",
DROP COLUMN "filesize",
DROP COLUMN "tags",
DROP COLUMN "track",
DROP COLUMN "uploader",
DROP COLUMN "viewCount",
ALTER COLUMN "thumbnail" DROP NOT NULL;

-- CreateTable
CREATE TABLE "TrackSource" (
    "id" TEXT NOT NULL,
    "trackEid" TEXT NOT NULL,
    "channel" TEXT,
    "uploader" TEXT,
    "verified" BOOLEAN,

    CONSTRAINT "TrackSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackMetadata" (
    "id" TEXT NOT NULL,
    "trackEid" TEXT NOT NULL,
    "description" TEXT,
    "tags" JSONB,
    "categories" JSONB,
    "album" TEXT,

    CONSTRAINT "TrackMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackClip" (
    "id" TEXT NOT NULL,
    "trackEid" TEXT NOT NULL,
    "filepath" TEXT NOT NULL,
    "filesize" BIGINT,
    "ext" TEXT NOT NULL,
    "duration" INTEGER,

    CONSTRAINT "TrackClip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackMedia" (
    "id" TEXT NOT NULL,
    "trackEid" TEXT NOT NULL,
    "filepath" TEXT NOT NULL,
    "acodec" TEXT,
    "ext" TEXT,
    "filesize" BIGINT,
    "bitrate" INTEGER,
    "formatId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TrackSource_trackEid_key" ON "TrackSource"("trackEid");

-- CreateIndex
CREATE INDEX "TrackSource_channel_idx" ON "TrackSource"("channel");

-- CreateIndex
CREATE INDEX "TrackSource_uploader_idx" ON "TrackSource"("uploader");

-- CreateIndex
CREATE UNIQUE INDEX "TrackMetadata_trackEid_key" ON "TrackMetadata"("trackEid");

-- CreateIndex
CREATE UNIQUE INDEX "TrackClip_trackEid_key" ON "TrackClip"("trackEid");

-- CreateIndex
CREATE INDEX "TrackMedia_trackEid_idx" ON "TrackMedia"("trackEid");

-- CreateIndex
CREATE UNIQUE INDEX "TrackMedia_trackEid_formatId_key" ON "TrackMedia"("trackEid", "formatId");

-- CreateIndex
CREATE INDEX "Track_artist_idx" ON "Track"("artist");

-- CreateIndex
CREATE INDEX "Track_title_idx" ON "Track"("title");

-- AddForeignKey
ALTER TABLE "TrackSource" ADD CONSTRAINT "TrackSource_trackEid_fkey" FOREIGN KEY ("trackEid") REFERENCES "Track"("eid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackMetadata" ADD CONSTRAINT "TrackMetadata_trackEid_fkey" FOREIGN KEY ("trackEid") REFERENCES "Track"("eid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackClip" ADD CONSTRAINT "TrackClip_trackEid_fkey" FOREIGN KEY ("trackEid") REFERENCES "Track"("eid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackMedia" ADD CONSTRAINT "TrackMedia_trackEid_fkey" FOREIGN KEY ("trackEid") REFERENCES "Track"("eid") ON DELETE CASCADE ON UPDATE CASCADE;
