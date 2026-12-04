import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** 渲染 Skill 介绍。react-markdown 默认不渲染原始 HTML，可防 XSS。 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose prose-zinc max-w-none prose-headings:font-semibold prose-a:underline-offset-2 dark:prose-invert">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
