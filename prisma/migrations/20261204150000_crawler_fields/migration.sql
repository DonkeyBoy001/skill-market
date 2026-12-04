-- AlterTable
ALTER TABLE "Attribution" ADD COLUMN     "contentHash" TEXT,
ADD COLUMN     "stars" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "upstreamUpdatedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Attribution_contentHash_idx" ON "Attribution"("contentHash");

-- CreateIndex
CREATE INDEX "Attribution_upstreamRepo_idx" ON "Attribution"("upstreamRepo");
