import React from "react";
import { BaseStudyMaterial } from "../../types";
import GlossarySection from "./GlossarySection";

export default function BeginnerFoundation({ material }: { material: BaseStudyMaterial }) {
  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/20">
        <p className="mb-1 text-[11px] font-bold uppercase text-indigo-500">先理解为什么</p>
        <p className="text-sm leading-7 text-slate-700 dark:text-slate-300">{material.overview}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-100">学完必须做到</h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {material.learningObjectives.map((item) => <li key={item}>• {item}</li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-100">前置知识</h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {material.prerequisites.map((item) => <li key={item}>• {item}</li>)}
          </ul>
        </div>
      </div>
      <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
        <summary className="cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-200">术语表（首次学习建议展开）</summary>
        <div className="mt-3"><GlossarySection glossary={material.glossary} /></div>
      </details>
    </section>
  );
}
