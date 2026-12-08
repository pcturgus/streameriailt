-- CreateTable
CREATE TABLE "Badge" (
    "id" TEXT NOT NULL,
    "creator" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "period" TEXT NOT NULL DEFAULT '',
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "manual" BOOLEAN NOT NULL DEFAULT false,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "Badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BadgeRun" (
    "period" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BadgeRun_pkey" PRIMARY KEY ("period")
);

-- CreateIndex
CREATE INDEX "Badge_creator_idx" ON "Badge"("creator");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_creator_code_period_key" ON "Badge"("creator", "code", "period");
