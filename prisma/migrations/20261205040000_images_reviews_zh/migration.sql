-- CreateEnum
CREATE TYPE "SkillImageKind" AS ENUM ('COVER', 'SCREENSHOT');

-- AlterTable
ALTER TABLE "Skill" ADD COLUMN     "ratingAvg" DOUBLE PRECISION,
ADD COLUMN     "ratingCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "summaryZh" TEXT,
ADD COLUMN     "titleZh" TEXT;

-- CreateTable
CREATE TABLE "SkillImage" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "kind" "SkillImageKind" NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SkillImage_skillId_kind_sortOrder_idx" ON "SkillImage"("skillId", "kind", "sortOrder");

-- AddForeignKey
ALTER TABLE "SkillImage" ADD CONSTRAINT "SkillImage_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

