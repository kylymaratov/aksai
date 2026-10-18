/*
  Warnings:

  - A unique constraint covering the columns `[trackEid]` on the table `DownloadQueue` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "DownloadQueue_trackEid_key" ON "DownloadQueue"("trackEid");
