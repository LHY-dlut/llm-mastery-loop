import React from "react";
import { InterviewHook } from "../../types";

export default function InterviewHooksSection({ hooks }: { hooks: InterviewHook[] }) {
  return (
    <div className="space-y-2">
      {hooks.map((hook) => (
        <div key={hook.level} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-[10px] font-bold text-indigo-600">LEVEL {hook.level}</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{hook.question}</p>
          {hook.expectedEvidence && <p className="mt-1 text-[11px] text-slate-500">通过证据：{hook.expectedEvidence}</p>}
        </div>
      ))}
    </div>
  );
}
