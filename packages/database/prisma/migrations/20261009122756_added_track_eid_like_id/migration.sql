/*
  Warnings:

  - The primary key for the `DownloadQueue` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `DownloadQueue` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "DownloadQueue" DROP CONSTRAINT "DownloadQueue_trackEid_fkey";

-- DropIndex
DROP INDEX "DownloadQueue_trackEid_key";

-- AlterTable
ALTER TABLE "DownloadQueue" DROP CONSTRAINT "DownloadQueue_pkey",
DROP COLUMN "id",
ADD CONSTRAINT "DownloadQueue_pkey" PRIMARY KEY ("trackEid");
