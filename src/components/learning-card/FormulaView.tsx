import React from "react";
import { BlockMath, InlineMath } from "react-katex";

const normalizeLatex = (latex: string) => latex
  .trim()
  .replace(/^```(?:latex|tex)?\s*/i, "")
  .replace(/```$/i, "")
  .replace(/^\$\$|\$\$$/g, "")
  .replace(/^\\\(|\\\)$/g, "")
  .replace(/^\\\[|\\\]$/g, "")
  .trim();

export default function FormulaView({ latex, inline = false }: { latex: string; inline?: boolean }) {
  const value = normalizeLatex(latex);
  if (!value) return null;
  return (
    <div className={inline ? "inline" : "my-3 overflow-x-auto rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-950/60"}>
      {inline ? <InlineMath math={value} /> : <BlockMath math={value} />}
    </div>
  );
}
