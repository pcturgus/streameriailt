-- AlterTable
ALTER TABLE "ChannelStat" ADD COLUMN     "viewerHours" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Ranking" ADD COLUMN     "altPlatforms" TEXT NOT NULL DEFAULT '';
