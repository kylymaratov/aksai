/*
  Warnings:

  - A unique constraint covering the columns `[trackEid]` on the table `TrackAudio` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[trackEid]` on the table `TrackClip` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "TrackAudio_trackEid_key" ON "TrackAudio"("trackEid");

-- CreateIndex
CREATE UNIQUE INDEX "TrackClip_trackEid_key" ON "TrackClip"("trackEid");
