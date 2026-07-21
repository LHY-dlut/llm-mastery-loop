import React from "react";
import { AlgorithmStudyMaterial, ProjectStudyMaterial, StudyMaterial, TheoryStudyMaterial } from "../../types";

const typeLabel: Record<StudyMaterial["type"], string> = { algorithm: "算法拆解", theory: "理论推导", project: "项目答辩" };

export default function LearningCardHeader({ material }: { material: AlgorithmStudyMaterial | TheoryStudyMaterial | ProjectStudyMaterial }) {
  return (
    <header className="border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="rounded-md bg-indigo-50 px-2 py-1 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300">{typeLabel[material.type]}</span>
            <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-500 dark:bg-slate-800">{material.teachingDepth === "beginner" ? "初学者深度" : material.teachingDepth}</span>
            <span className="text-slate-400">难度：{material.difficulty}</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{material.title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{material.subtitle}</p>
        </div>
        <span className="font-mono text-[10px] text-slate-400">v{material.schemaVersion} · {material.promptVersion}</span>
      </div>
    </header>
  );
}
