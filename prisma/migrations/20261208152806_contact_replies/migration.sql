-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN     "repliedAt" TIMESTAMP(3),
ADD COLUMN     "reply" TEXT,
ADD COLUMN     "replySeenAt" TIMESTAMP(3);
