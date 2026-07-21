import React from "react";
import { GlossaryTerm } from "../../types";

export default function GlossarySection({ glossary }: { glossary: GlossaryTerm[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {glossary.map((item) => (
        <div key={item.term} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.term}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{item.definition}</p>
          {item.example && <p className="mt-1 text-[11px] text-indigo-600 dark:text-indigo-300">例：{item.example}</p>}
        </div>
      ))}
    </div>
  );
}
