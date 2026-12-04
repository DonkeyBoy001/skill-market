/**
 * 抓取时的许可证判定。规则同 src/lib/licensing.ts：只收宽松协议，保留署名；
 * copyleft、无许可证、专有/source-available 一律跳过。
 * 最终能否上架还要看数据库 License 表里该协议的 allowsCommercial / isCopyleft（canList）。
 */

/** 爬虫认可的宽松协议（SPDX ID）。不在这里的一律不收。 */
export const PERMISSIVE = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "CC-BY-4.0", "CC0-1.0", "0BSD", "Unlicense"]);

/** 明确不收录的 Skill（即使仓库整体是宽松协议）。 */
export const DENYLIST: { repo: string; pathPrefix: string; reason: string }[] = [
  // anthropics/skills 的文档类 Skills 是 source-available 授权，不是 Apache-2.0
  ...["docx", "pdf", "pptx", "xlsx"].map((p) => ({
    repo: "anthropics/skills",
    pathPrefix: `skills/${p}`,
    reason: "source-available 授权",
  })),
];

export function isDenied(repoFullName: string, dir: string): string | null {
  const hit = DENYLIST.find((d) => d.repo.toLowerCase() === repoFullName.toLowerCase() && (dir === d.pathPrefix || dir.startsWith(d.pathPrefix + "/")));
  return hit ? hit.reason : null;
}

/** 把 frontmatter 里随手写的协议名规范成 SPDX ID；认不出返回 null */
export function normalizeLicenseName(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/^the\s+/, "").replace(/\s+license$/, "");
  const table: [RegExp, string][] = [
    [/^mit$/, "MIT"],
    [/^apache[- ]?(license[- ])?(v(ersion)?[- ]?)?2(\.0)?$/, "Apache-2.0"],
    [/^bsd[- ]?3[- ]?clause$/, "BSD-3-Clause"],
    [/^bsd[- ]?2[- ]?clause$/, "BSD-2-Clause"],
    [/^isc$/, "ISC"],
    [/^0bsd$/, "0BSD"],
    [/^unlicense$/, "Unlicense"],
    [/^cc[- ]?by[- ]?4(\.0)?$/, "CC-BY-4.0"],
    [/^cc0([- ]?1(\.0)?)?$/, "CC0-1.0"],
  ];
  for (const [re, id] of table) if (re.test(s)) return id;
  return null;
}

/** 根据 LICENSE 全文识别协议；认不出返回 null（宁可漏收，不可错收） */
export function detectLicenseFromText(text: string): string | null {
  const t = text.replace(/\s+/g, " ");
  if (/GNU (AFFERO |LESSER )?GENERAL PUBLIC LICENSE/i.test(t)) return null;
  if (/Apache License,? Version 2\.0/i.test(t)) return "Apache-2.0";
  if (/Permission is hereby granted, free of charge/i.test(t) && /THE SOFTWARE IS PROVIDED "?AS IS"?/i.test(t)) return "MIT";
  if (/Redistribution and use in source and binary forms/i.test(t)) {
    return /Neither the name/i.test(t) ? "BSD-3-Clause" : "BSD-2-Clause";
  }
  if (/Permission to use, copy, modify, and\/or distribute this software for any purpose/i.test(t)) {
    return /above copyright notice/i.test(t) ? "ISC" : "0BSD";
  }
  if (/This is free and unencumbered software released into the public domain/i.test(t)) return "Unlicense";
  return null;
}

/** 从 LICENSE 全文里取出版权行，如 "Copyright (c) 2025 Jane Doe" */
export function extractCopyright(text: string): string | null {
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => /^copyright\s+(\(c\)|©|\d{4})/i.test(l));
  return line ? line.slice(0, 200) : null;
}
