import type { License, SkillSource } from "@prisma/client";

/**
 * 许可证规则（来自前期调研）：
 * - MIT / Apache-2.0 / BSD 等宽松协议：允许展示和再分发，必须保留署名。
 * - GPL / AGPL 等 copyleft，以及无许可证（NOASSERTION）：不上架售卖。
 * - 开源 Skill 在本站一律免费展示，用来引流；收费的只能是自营或第三方卖家自己的作品。
 */
export type LicenseRule = Pick<License, "spdxId" | "allowsCommercial" | "requiresAttribution" | "isCopyleft">;

export function canList(license: LicenseRule): boolean {
  return license.spdxId !== "NOASSERTION" && license.allowsCommercial && !license.isCopyleft;
}

export type ListingCheck = { ok: true } | { ok: false; reason: string };

export function checkListing(input: {
  source: SkillSource;
  priceCents: number;
  license: LicenseRule;
  hasAttribution: boolean;
}): ListingCheck {
  const { source, priceCents, license, hasAttribution } = input;
  if (source === "OPEN_SOURCE") {
    if (!canList(license)) return { ok: false, reason: `许可证 ${license.spdxId} 不允许在本站上架` };
    if (priceCents > 0) return { ok: false, reason: "开源 Skill 只能免费展示" };
    if (license.requiresAttribution && !hasAttribution) return { ok: false, reason: "缺少上游署名信息" };
  }
  if (priceCents < 0) return { ok: false, reason: "价格不能为负" };
  return { ok: true };
}
