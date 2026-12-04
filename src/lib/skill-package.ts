import { createHash } from "node:crypto";
import { strFromU8, unzipSync, zipSync } from "fflate";

/** 单个 Skill 包的大小上限（请求体经过 proxy 时最多缓冲 10MB） */
export const MAX_PACKAGE_BYTES = 8 * 1024 * 1024;

export type SkillPackage = {
  /** 最终存储/下载的 zip */
  zip: Uint8Array;
  sha256: string;
  /** SKILL.md 头部的 name / description（可能缺失） */
  name?: string;
  description?: string;
};

/**
 * 读取上传的 Skill：可以是整个文件夹打成的 .zip，也可以只是一个 SKILL.md。
 * 要求包里有且只有一个 SKILL.md（任意层级）。
 */
export function readSkillPackage(bytes: Uint8Array, filename: string): SkillPackage {
  if (bytes.byteLength === 0) throw new Error("文件是空的");
  if (bytes.byteLength > MAX_PACKAGE_BYTES) throw new Error("文件太大（上限 8MB）");

  let zip: Uint8Array;
  let skillMd: string;
  if (filename.toLowerCase().endsWith(".md")) {
    skillMd = strFromU8(bytes);
    const folder = parseFrontmatter(skillMd).name ?? "skill";
    zip = zipSync({ [`${safeName(folder)}/SKILL.md`]: bytes });
  } else if (filename.toLowerCase().endsWith(".zip")) {
    let files: Record<string, Uint8Array>;
    try {
      files = unzipSync(bytes);
    } catch {
      throw new Error("无法解压，请确认是 .zip 文件");
    }
    const mdPaths = Object.keys(files).filter((p) => /(^|\/)SKILL\.md$/i.test(p) && !p.startsWith("__MACOSX/"));
    if (mdPaths.length === 0) throw new Error("压缩包里没有找到 SKILL.md");
    if (mdPaths.length > 1) throw new Error("压缩包里有多个 SKILL.md，一次只能上传一个 Skill");
    skillMd = strFromU8(files[mdPaths[0]]);
    // 去掉 macOS 打包时附带的垃圾文件
    const cleaned = Object.fromEntries(
      Object.entries(files).filter(([p]) => !p.startsWith("__MACOSX/") && !p.endsWith(".DS_Store") && !p.endsWith("/")),
    );
    zip = zipSync(cleaned);
  } else {
    throw new Error("请上传 .zip（整个 Skill 文件夹压缩）或 SKILL.md");
  }

  const fm = parseFrontmatter(skillMd);
  return { zip, sha256: createHash("sha256").update(zip).digest("hex"), ...fm };
}

/** 只解析 SKILL.md 头部 YAML 里的 name 和 description（单行或 > / | 多行） */
export function parseFrontmatter(md: string): { name?: string; description?: string } {
  const m = md.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const lines = m[1].split(/\r?\n/);
  const out: Record<string, string> = {};
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^(name|description):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (value === ">" || value === "|" || value === ">-" || value === "|-" || value === "") {
      const block: string[] = [];
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) block.push(lines[++i].trim());
      value = block.join(value.startsWith("|") ? "\n" : " ");
    }
    out[kv[1]] = value.replace(/^(["'])(.*)\1$/, "$2");
  }
  return { name: out.name || undefined, description: out.description || undefined };
}

/** 生成 URL 用的 slug：小写字母、数字、连字符 */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function safeName(s: string) {
  return slugify(s) || "skill";
}

/** 1.2.3 -> 1.2.4；无法识别时返回 1.0.0 */
export function bumpPatch(v?: string | null): string {
  const m = v?.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? `${m[1]}.${m[2]}.${Number(m[3]) + 1}` : "1.0.0";
}
