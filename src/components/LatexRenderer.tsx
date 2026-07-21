import React from "react";
import Markdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

interface LatexRendererProps {
  text: string;
}

export default function LatexRenderer({ text }: LatexRendererProps) {
  return (
    <div className="latex-note-rendered markdown-body prose dark:prose-invert max-w-none text-slate-700 dark:text-slate-300">
      <Markdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {text}
      </Markdown>
    </div>
  );
}
