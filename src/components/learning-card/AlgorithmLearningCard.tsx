import React from "react";
import { AlgorithmStudyMaterial } from "../../types";
import BeginnerFoundation from "./BeginnerFoundation";
import InterviewHooksSection from "./InterviewHooksSection";
import PassCriteriaSection from "./PassCriteriaSection";
import SourceReferences from "./SourceReferences";
import { ProgressiveSection } from "./LearningCardShell";

const list = (items: string[]) => <ol className="space-y-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{items.map((item, index) => <li key={`${index}-${item}`}>{index + 1}. {item}</li>)}</ol>;

export default function AlgorithmLearningCard({ material }: { material: AlgorithmStudyMaterial }) {
  return <div className="space-y-4">
    <BeginnerFoundation material={material} />
    <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><h3 className="text-sm font-bold">题目重述</h3><p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-400">{material.problemRestatement}</p></section>
    <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50"><p className="text-xs font-bold text-indigo-600">模式识别：{material.pattern}</p>{list(material.recognitionClues)}</div><div className="rounded-xl bg-emerald-50/60 p-4 dark:bg-emerald-950/20"><p className="text-xs font-bold text-emerald-700">优化直觉</p><p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">{material.intuitiveExplanation}</p></div></section>
    <ProgressiveSection title="暴力方法"><p className="mb-2 text-sm text-slate-700 dark:text-slate-300">{material.bruteForce.idea}</p>{list(material.bruteForce.steps)}{material.bruteForce.limitations?.length ? <div className="mt-2 text-xs text-rose-600">限制：{material.bruteForce.limitations.join("；")}</div> : null}</ProgressiveSection>
    <ProgressiveSection title="优化方法与白板步骤" open><p className="mb-2 text-sm text-slate-700 dark:text-slate-300">{material.optimizedApproach.idea}</p>{list(material.optimizedApproach.steps)}</ProgressiveSection>
    <ProgressiveSection title="样例演算"><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="text-slate-400"><th className="p-2">步</th><th className="p-2">状态</th><th className="p-2">动作</th><th className="p-2">解释</th></tr></thead><tbody>{material.dryRun.map((row) => <tr key={row.step} className="border-t border-slate-100 dark:border-slate-800"><td className="p-2">{row.step}</td><td className="p-2 font-mono">{row.state}</td><td className="p-2">{row.action}</td><td className="p-2">{row.explanation}</td></tr>)}</tbody></table></div></ProgressiveSection>
    <ProgressiveSection title="复杂度"><p className="text-sm font-bold">时间 {material.complexity.time} · 空间 {material.complexity.space}</p><p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-400">{material.complexity.explanation}</p></ProgressiveSection>
    <ProgressiveSection title="边界情况">{material.edgeCases.map((item) => <div key={item.case} className="mb-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800"><b>{item.case}</b> → {item.expectedBehavior}<p className="mt-1 text-slate-500">{item.reason}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="常见错误">{material.commonMistakes.map((item) => <div key={item.mistake} className="mb-2 rounded-lg border border-rose-100 p-3 text-xs dark:border-rose-900"><b className="text-rose-600">{item.mistake}</b><p className="mt-1">{item.whyWrong}</p><p className="mt-1 text-emerald-600">修正：{item.correction}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="代码模板"><pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100"><code>{material.codeTemplate.code}</code></pre><p className="mt-2 text-xs text-slate-500">{material.codeTemplate.explanation}</p></ProgressiveSection>
    <ProgressiveSection title="面试追问"><InterviewHooksSection hooks={material.interviewHooks} /></ProgressiveSection>
    <ProgressiveSection title="通过标准"><PassCriteriaSection criteria={material.passCriteria} /></ProgressiveSection>
    <ProgressiveSection title="本卡依据"><SourceReferences material={material} /></ProgressiveSection>
  </div>;
}
