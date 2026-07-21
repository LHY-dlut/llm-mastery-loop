import React from "react";
import { TheoryStudyMaterial } from "../../types";
import BeginnerFoundation from "./BeginnerFoundation";
import FormulaView from "./FormulaView";
import InterviewHooksSection from "./InterviewHooksSection";
import PassCriteriaSection from "./PassCriteriaSection";
import SourceReferences from "./SourceReferences";
import { ProgressiveSection } from "./LearningCardShell";

export default function TheoryLearningCard({ material }: { material: TheoryStudyMaterial }) {
  const coreFormula = material.formulas[0];
  return <div className="space-y-4">
    <BeginnerFoundation material={material} />
    <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><p className="text-xs font-bold">背景与问题</p><p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-400">{material.background}</p><p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">{material.problemItSolves}</p></div><div className="rounded-xl bg-indigo-50/50 p-4 dark:bg-indigo-950/20"><p className="text-xs font-bold text-indigo-600">核心直觉</p><p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">{material.intuitiveAnalogy}</p></div></section>
    <section className="rounded-xl border border-indigo-100 p-4 dark:border-indigo-900"><p className="text-xs font-bold text-indigo-600">核心公式：{coreFormula.caption}</p><FormulaView latex={coreFormula.latex} /><p className="text-sm leading-7 text-slate-600 dark:text-slate-400">{coreFormula.intuition}</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{coreFormula.variables.map((variable) => <div key={variable.symbol} className="rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800"><FormulaView latex={variable.symbol} inline />：{variable.meaning}{variable.shape ? ` · ${variable.shape}` : ""}</div>)}</div></section>
    <ProgressiveSection title="概念演进">{material.conceptEvolution.map((item, index) => <p key={item} className="mb-2 text-sm text-slate-600 dark:text-slate-400">{index + 1}. {item}</p>)}</ProgressiveSection>
    <ProgressiveSection title="全部公式与变量表">{material.formulas.map((formula) => <div key={formula.caption} className="mb-4 rounded-lg border border-slate-100 p-3 dark:border-slate-800"><p className="text-xs font-bold">{formula.caption}</p><FormulaView latex={formula.latex} /><p className="text-xs text-slate-500">直觉：{formula.intuition}</p><p className="mt-1 text-xs text-slate-500">假设：{formula.assumptions.join("；") || "无额外假设"}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="完整推导（3～8 步）">{material.derivationSteps.map((step) => <div key={step.step} className="mb-4 border-l-2 border-indigo-300 pl-4"><p className="text-xs font-bold text-indigo-600">第 {step.step} 步 · {step.title}</p><p className="mt-1 text-sm leading-7 text-slate-600 dark:text-slate-400">{step.explanation}</p><FormulaView latex={step.latex} /><p className="text-xs text-slate-500">为什么需要这一步：{step.whyNecessary}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="完整例子"><p className="text-sm font-medium">{material.workedExample.setup}</p>{material.workedExample.steps.map((step, index) => <p key={step} className="mt-2 text-sm text-slate-600 dark:text-slate-400">{index + 1}. {step}</p>)}<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm dark:bg-emerald-950/20">结果：{material.workedExample.result}</p></ProgressiveSection>
    <ProgressiveSection title="代码或张量视角"><p className="text-sm leading-7 text-slate-600 dark:text-slate-400">{material.implementationView.explanation}</p><div className="mt-2 flex flex-wrap gap-2">{material.implementationView.tensorShapes.map((shape) => <span key={shape} className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{shape}</span>)}</div>{material.implementationView.code && <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100"><code>{material.implementationView.code}</code></pre>}</ProgressiveSection>
    <ProgressiveSection title="工程 trade-off">{material.engineeringImplications.map((item) => <div key={item.decision} className="mb-2 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700"><b>{item.decision}</b><p className="mt-1 text-emerald-600">收益：{item.benefit}</p><p className="mt-1 text-amber-600">代价：{item.tradeoff}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="机制比较">{material.comparisons.map((comparison) => <div key={comparison.aspect} className="mb-3"><p className="text-xs font-bold">{comparison.aspect}</p>{comparison.options.map((option) => <p key={option.name} className="mt-1 text-xs text-slate-600 dark:text-slate-400"><b>{option.name}</b>：{option.description}</p>)}<p className="mt-1 text-xs text-indigo-600">结论：{comparison.conclusion}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="常见误解">{material.misconceptions.map((item) => <div key={item.claim} className="mb-2 rounded-lg border border-rose-100 p-3 text-xs dark:border-rose-900"><p className="text-rose-600">误解：{item.claim}</p><p className="mt-1 text-emerald-600">正确：{item.correction}</p><p className="mt-1 text-slate-500">{item.why}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="面试追问"><InterviewHooksSection hooks={material.interviewHooks} /></ProgressiveSection>
    <ProgressiveSection title="通过标准"><PassCriteriaSection criteria={material.passCriteria} /></ProgressiveSection>
    <ProgressiveSection title="本卡依据"><SourceReferences material={material} /></ProgressiveSection>
  </div>;
}
