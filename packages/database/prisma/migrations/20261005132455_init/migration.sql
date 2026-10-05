-- CreateTable
CREATE TABLE "Track" (
    "eid" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "rawTitle" TEXT NOT NULL,
    "artist" TEXT NOT NULL,
    "thumbnail" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "acodec" TEXT NOT NULL,
    "filesize" BIGINT,
    "ext" TEXT NOT NULL,
    "channel" TEXT,
    "uploader" TEXT,
    "description" TEXT,
    "viewCount" INTEGER,
    "tags" JSONB,
    "categories" JSONB,
    "track" JSONB,
    "album" JSONB,
    "channelIsVerified" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Track_pkey" PRIMARY KEY ("eid")
);
