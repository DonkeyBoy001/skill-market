/**
 * 把英文开源 Skill 的标题和一句话介绍翻成中文（爬虫收录后由 scripts/translate-skills.ts 调用）。
 * 用 OpenAI 兼容接口，默认阿里云百炼（通义千问），也可以换成 DeepSeek / OpenAI 等：
 *   TRANSLATE_API_KEY   必填，没有就跳过翻译
 *   TRANSLATE_BASE_URL  默认 https://dashscope.aliyuncs.com/compatible-mode/v1
 *   TRANSLATE_MODEL     默认 qwen-flash
 */
export const CJK = /[㐀-鿿]/;

/** 已经含中文的就不用翻 */
export function needsTranslation(text: string): boolean {
  return !CJK.test(text);
}

export type TranslateItem = { id: string; title: string; summary: string };
export type Translated = { id: string; titleZh: string; summaryZh: string };

export function buildMessages(items: TranslateItem[]) {
  return [
    {
      role: "system",
      content:
        "你是专业的软件本地化译者。把 AI Agent Skill 的名称和简介翻译成简体中文，面向中国用户：准确、简洁、自然，不要逐字硬译。" +
        "产品名、品牌名、编程语言、文件格式、命令保留英文（如 Claude Code、MCP、PDF、Playwright、React）。" +
        "名称不超过 20 个汉字，简介不超过 80 个汉字。只输出 JSON：{\"items\":[{\"id\":\"...\",\"titleZh\":\"...\",\"summaryZh\":\"...\"}]}，id 原样返回。",
    },
    { role: "user", content: JSON.stringify({ items }) },
  ];
}

/** 解析模型输出：容忍外面包了 ```json 代码块；只收 id 在请求里、且确实是中文的结果 */
export function parseTranslations(raw: string, items: TranslateItem[]): Translated[] {
  const json = raw.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return [];
  }
  const list = (data as { items?: unknown })?.items;
  if (!Array.isArray(list)) return [];
  const ids = new Set(items.map((i) => i.id));
  return list.flatMap((x) => {
    const r = x as Partial<Translated>;
    if (typeof r.id !== "string" || !ids.has(r.id)) return [];
    const titleZh = typeof r.titleZh === "string" ? r.titleZh.trim().slice(0, 80) : "";
    const summaryZh = typeof r.summaryZh === "string" ? r.summaryZh.trim().slice(0, 200) : "";
    if (!CJK.test(titleZh + summaryZh)) return [];
    return [{ id: r.id, titleZh, summaryZh }];
  });
}

export async function translateBatch(items: TranslateItem[], env = process.env): Promise<Translated[]> {
  const key = env.TRANSLATE_API_KEY;
  if (!key) throw new Error("缺少 TRANSLATE_API_KEY");
  const base = (env.TRANSLATE_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode/v1").replace(/\/+$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: env.TRANSLATE_MODEL || "qwen-flash",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: buildMessages(items),
    }),
  });
  if (!res.ok) throw new Error(`翻译接口返回 ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return parseTranslations(data.choices?.[0]?.message?.content ?? "", items);
}
