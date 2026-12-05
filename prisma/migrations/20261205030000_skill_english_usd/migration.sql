-- Skill 英文版标题 / 介绍和美元价格（都可选）
ALTER TABLE "Skill" ADD COLUMN "titleEn" TEXT,
ADD COLUMN "summaryEn" TEXT,
ADD COLUMN "descriptionEn" TEXT,
ADD COLUMN "priceUsdCents" INTEGER;
