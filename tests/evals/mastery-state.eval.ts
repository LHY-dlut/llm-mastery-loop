import assert from "node:assert/strict";
import { applyDiagnosis, buildMasteryEvidence } from "../../src/masteryEngine";
import { InterviewDiagnosis, PassCriteria, StudyLog, TheoryTask } from "../../src/types";

const passCriteria: PassCriteria = {
  mustExplain: ["解释缩放点积注意力"],
  mustDerive: ["从方差推导 sqrt(d_k)"],
  mustCompare: ["比较 MHA 与 GQA"],
  mustDiscussTradeoff: ["讨论 KV Cache 成本"],
};

const diagnosis: InterviewDiagnosis = {
  result: "pass",
  levelReached: 3,
  failedAt: null,
  scores: { mathDerivation: 86, theoryExplanation: 85, engineeringJudgment: 84, articulation: 82 },
  criticalFlaws: [],
  weaknessReasons: [],
  passCriteriaResults: [
    { criterion: "解释缩放点积注意力", passed: true, evidence: "回答完整" },
    { criterion: "从方差推导 sqrt(d_k)", passed: true, evidence: "推导正确" },
    { criterion: "比较 MHA 与 GQA", passed: true, evidence: "差异明确" },
    { criterion: "讨论 KV Cache 成本", passed: true, evidence: "覆盖内存与吞吐" },
  ],
  shouldDemoteTask: false,
  nextReviewAction: "retry_level_3",
  referenceTrustSatisfied: true,
};

const log: StudyLog = {
  id: "log-1",
  date: "2026-07-01",
  title: "Attention",
  category: "模型架构",
  content: "推导",
  latexCode: "\\frac{QK^T}{\\sqrt{d_k}}",
  studyHours: 1,
  isLeetcode: false,
  logicCheckPassed: true,
};

const task: TheoryTask = {
  id: "attention",
  title: "Attention",
  category: "模型架构",
  status: "ReadyForExam",
  passCriteria,
};

const firstEvidence = buildMasteryEvidence({ task, diagnosis, logs: [log], now: new Date("2026-07-01T00:00:00Z") });
assert.equal(firstEvidence.passed, false, "first pass must wait for delayed review");

const firstPassTask = applyDiagnosis(task, diagnosis, [log], new Date("2026-07-01T00:00:00Z"));
assert.equal(firstPassTask.status, "ReadyForExam");
assert.equal(firstPassTask.nextReviewAt, "2026-07-08", "first pass should schedule the delayed retest");

const delayedTask = applyDiagnosis(firstPassTask, diagnosis, [log], new Date("2026-07-08T00:00:01Z"));
assert.equal(delayedTask.status, "Mastered", "seven-day retest should certify mastery");
assert.equal(delayedTask.masteryEvidence?.passed, true);

const flawed = applyDiagnosis(firstPassTask, { ...diagnosis, criticalFlaws: ["遗漏 batch 维度"] }, [log], new Date("2026-07-08T00:00:01Z"));
assert.equal(flawed.status, "Reviewing", "critical flaws must demote");

const untrusted = applyDiagnosis(firstPassTask, { ...diagnosis, referenceTrustSatisfied: false }, [log], new Date("2026-07-08T00:00:01Z"));
assert.notEqual(untrusted.status, "Mastered", "community-only evidence cannot certify mastery");

console.log("mastery-state.eval passed");
