import React from "react";
import { StudyMaterial } from "../../types";
import LearningCardActions from "./LearningCardActions";
import LearningCardHeader from "./LearningCardHeader";

export function ProgressiveSection({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details open={open} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"><summary className="cursor-pointer text-sm font-bold text-slate-800 dark:text-slate-100">{title}</summary><div className="mt-3">{children}</div></details>;
}

export default function LearningCardShell({ material, children, actions }: { material: StudyMaterial; children: React.ReactNode; actions: { onInterview?: () => void; onNote: () => void; onRegenerate: () => void; onClose: () => void } }) {
  return (
    <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
      <LearningCardHeader material={material} />
      <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      <LearningCardActions {...actions} />
    </div>
  );
}
