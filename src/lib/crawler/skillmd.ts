/**
 * 解析 SKILL.md：YAML frontmatter（name / description / license）+ Markdown 正文。
 * 只实现 SKILL.md 实际会用到的 YAML 子集（单行 key: value、引号、> 与 | 多行块），不引入额外依赖。
 */
export type ParsedSkillMd = {
  name?: string;
  description?: string;
  license?: string;
  body: string;
};

export function parseSkillMd(text: string): ParsedSkillMd {
  const src = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
  if (!m) return { body: src.trim() };
  const fm = parseFrontmatter(m[1]);
  return { name: fm.name, description: fm.description, license: fm.license, body: src.slice(m[0].length).trim() };
}

function parseFrontmatter(yaml: string): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = yaml.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z_][\w-]*):[ \t]*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    const key = kv[1];
    let value = kv[2].trim();
    if (/^[>|][+-]?$/.test(value)) {
      // 多行块：收集后续缩进行
      const folded = value.startsWith(">");
      const block: string[] = [];
      while (i + 1 < lines.length && (/^[ \t]+/.test(lines[i + 1]) || lines[i + 1].trim() === "")) {
        block.push(lines[++i].trim());
      }
      value = folded ? block.filter(Boolean).join(" ") : block.join("\n").trim();
    } else if (value === "") {
      // 普通多行（缩进续行）
      const block: string[] = [];
      while (i + 1 < lines.length && /^[ \t]+\S/.test(lines[i + 1]) && !/^[ \t]+-/.test(lines[i + 1])) block.push(lines[++i].trim());
      value = block.join(" ");
    } else {
      value = unquote(value);
    }
    out[key] = value;
  }
  return out;
}

function unquote(v: string): string {
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    const inner = v.slice(1, -1);
    return v.startsWith('"') ? inner.replace(/\\"/g, '"').replace(/\\n/g, "\n") : inner.replace(/''/g, "'");
  }
  return v;
}

/** "mcp-builder" → "Mcp Builder"；已经带空格或中文的名字原样返回 */
export function humanizeName(name: string): string {
  if (/[\s一-鿿]/.test(name)) return name.trim();
  return name
    .split(/[-_.]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

/** 截断到 max 个字符，尽量在句子/单词边界 */
export function truncate(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf(". "), cut.lastIndexOf(" "));
  return (at > max * 0.6 ? cut.slice(0, at + 1) : cut).trim() + "…";
}
