-- AlterTable
ALTER TABLE "Channel" ADD COLUMN     "removedAt" TIMESTAMP(3),
ADD COLUMN     "removedReason" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "blockedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "SyncStatus" (
    "job" TEXT NOT NULL,
    "lastRunAt" TIMESTAMP(3) NOT NULL,
    "lastOkAt" TIMESTAMP(3),
    "lastError" TEXT,
    "note" TEXT,

    CONSTRAINT "SyncStatus_pkey" PRIMARY KEY ("job")
);

-- CreateTable
CREATE TABLE "VipSponsor" (
    "id" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "login" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "url" TEXT,
    "title" TEXT,
    "game" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VipSponsor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VipSponsor_startsAt_endsAt_idx" ON "VipSponsor"("startsAt", "endsAt");
