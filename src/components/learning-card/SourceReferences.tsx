import React from "react";
import { BaseStudyMaterial } from "../../types";

const sourceTypeLabel: Record<string, string> = { paper: "官方论文", official_docs: "官方文档", official_code: "官方源码", community_note: "社区资料", course_outline: "课程提纲", structured_dataset: "结构化题库", personal_note: "个人笔记" };

export default function SourceReferences({ material }: { material: BaseStudyMaterial }) {
  return (
    <div className="space-y-3">
      {material.citations.length === 0 && <p className="text-xs text-amber-600">本次未检索到可展示来源。</p>}
      {material.citations.map((citation) => (
        <div key={citation.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{citation.title}</p>
            <span className={`text-[10px] font-bold ${citation.verifiedAt ? "text-emerald-600" : "text-amber-600"}`}>
              T{citation.trustLevel} · {citation.verifiedAt ? "已核验" : "部分待核验"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">{sourceTypeLabel[citation.sourceType] || citation.sourceType} · 用于：{citation.usedFor.join("、")}</p>
          {citation.url && <a className="mt-1 inline-block text-[11px] text-indigo-600 hover:underline" href={citation.url} target="_blank" rel="noreferrer">查看原始资料</a>}
        </div>
      ))}
      {material.missingEvidence.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          <p className="font-bold">仍缺少的证据</p>
          {material.missingEvidence.map((item) => <p key={item} className="mt-1">• {item}</p>)}
        </div>
      )}
    </div>
  );
}
