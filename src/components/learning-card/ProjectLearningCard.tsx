import React from "react";
import { ProjectStudyMaterial } from "../../types";
import BeginnerFoundation from "./BeginnerFoundation";
import InterviewHooksSection from "./InterviewHooksSection";
import PassCriteriaSection from "./PassCriteriaSection";
import SourceReferences from "./SourceReferences";
import { ProgressiveSection } from "./LearningCardShell";

export default function ProjectLearningCard({ material }: { material: ProjectStudyMaterial }) {
  return <div className="space-y-4">
    <BeginnerFoundation material={material} />
    <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><p className="text-xs font-bold">项目场景</p><p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-400">{material.projectContext}</p></div><div className="rounded-xl bg-indigo-50/50 p-4 dark:bg-indigo-950/20"><p className="text-xs font-bold text-indigo-600">业务问题</p><p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">{material.businessProblem}</p></div></section>
    <section className="rounded-xl border border-emerald-100 p-4 dark:border-emerald-900"><p className="text-xs font-bold text-emerald-600">成功标准</p>{material.successDefinition.map((item) => <p key={item} className="mt-2 text-sm text-slate-600 dark:text-slate-400">✓ {item}</p>)}</section>
    <ProgressiveSection title="架构与数据流" open><p className="text-sm leading-7 text-slate-600 dark:text-slate-400">{material.architecture.overview}</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{material.architecture.components.map((component) => <div key={component.name} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800"><b>{component.name}</b><p className="mt-1 text-slate-500">{component.responsibility}</p></div>)}</div>{material.architecture.dataFlow.map((step, index) => <p key={step} className="mt-2 text-xs text-slate-600 dark:text-slate-400">{index + 1} → {step}</p>)}</ProgressiveSection>
    <ProgressiveSection title="技术决策与 trade-off">{material.technicalDecisions.map((item) => <div key={item.decision} className="mb-3 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700"><b>{item.decision}</b><p className="mt-1">依据：{item.rationale}</p><p className="mt-1 text-slate-500">备选：{item.alternatives.join("、")}</p><p className="mt-1 text-amber-600">取舍：{item.tradeoff}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="实施计划">{material.implementationPlan.map((phase) => <div key={phase.phase} className="mb-3"><p className="text-xs font-bold">{phase.phase}</p><p className="text-xs text-slate-500">交付：{phase.deliverables.join("；")}</p><p className="text-xs text-rose-500">风险：{phase.risks.join("；")}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="指标">{material.metrics.map((metric) => <div key={metric.name} className="mb-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800"><b>{metric.name}</b> · 目标 {metric.target}<p className="mt-1 text-slate-500">{metric.whyItMatters}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="失败案例">{material.failureCases.map((item) => <div key={item.scenario} className="mb-3 rounded-lg border border-rose-100 p-3 text-xs dark:border-rose-900"><b>{item.scenario}</b><p className="mt-1">症状：{item.symptom}</p><p className="mt-1">根因：{item.rootCause}</p><p className="mt-1 text-emerald-600">处理：{item.mitigation}</p></div>)}</ProgressiveSection>
    <ProgressiveSection title="面试表达"><p className="text-xs font-bold">简历 Bullet</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{material.resumeBullet}</p><p className="mt-4 text-xs font-bold">一分钟讲述</p><p className="mt-1 text-sm leading-7 text-slate-600 dark:text-slate-400">{material.oneMinutePitch}</p><p className="mt-4 text-xs font-bold">三分钟讲述</p><p className="mt-1 text-sm leading-7 text-slate-600 dark:text-slate-400">{material.threeMinutePitch}</p></ProgressiveSection>
    <ProgressiveSection title="面试官挑战">{material.interviewerChallenges.map((item) => <div key={item.question} className="mb-2 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700"><b>{item.question}</b><p className="mt-1 text-indigo-600">回答框架：{item.answerFramework}</p></div>)}<InterviewHooksSection hooks={material.interviewHooks} /></ProgressiveSection>
    <ProgressiveSection title="通过标准"><PassCriteriaSection criteria={material.passCriteria} /></ProgressiveSection>
    <ProgressiveSection title="本卡依据"><SourceReferences material={material} /></ProgressiveSection>
  </div>;
}
