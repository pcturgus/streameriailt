-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN     "lastAdminAt" TIMESTAMP(3),
ADD COLUMN     "resolvedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ContactEntry" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "fromAdmin" BOOLEAN NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContactEntry_messageId_createdAt_idx" ON "ContactEntry"("messageId", "createdAt");

-- AddForeignKey
ALTER TABLE "ContactEntry" ADD CONSTRAINT "ContactEntry_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "ContactMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
