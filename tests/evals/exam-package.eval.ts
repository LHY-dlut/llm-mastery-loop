import assert from "node:assert/strict";
import type { ExamBlueprint, TheoryTask } from "../../src/types";
import {
  assembleGeneratedExam,
  assertSafeFormula,
  createExamSlots,
  renderExamLatex,
  renderSolutionsLatex,
  validateGeneratedExam,
  type RawExamQuestion,
} from "../../server/exams/examService";

const blueprint: ExamBlueprint = {
  scopeKind: "module",
  scopeId: "attention",
  examLevel: "standard",
  title: "Attention 模块标准专题卷",
  durationMinutes: 60,
  totalScore: 100,
  questionCount: 4,
  typeRatios: { objective: 25, calculation: 25, reasoning: 25, engineering: 25 },
  difficultyRatios: { basic: 30, intermediate: 50, advanced: 20 },
  includeWeaknesses: true,
  detailedSolutions: true,
  questionSeed: "eval-001",
};

const tasks: TheoryTask[] = [{
  id: "th-attention",
  title: "Scaled Dot-Product Attention",
  category: "Attention",
  track: "llm_fundamentals",
  competencyId: "attention-mechanism",
  status: "ReadyForExam",
  passCriteria: {
    mustExplain: ["解释缩放因子的作用"],
    mustDerive: ["从方差角度推导缩放因子"],
    mustCompare: ["比较普通 Attention 与 FlashAttention"],
    mustImplement: ["写出张量级前向过程"],
    mustDiscussTradeoff: ["讨论长序列下的显存与计算权衡"],
  },
  sourceRefs: ["attention-paper"],
}];

const slots = createExamSlots(blueprint, tasks, new Set(["attention-paper"]));
const rawQuestions: RawExamQuestion[] = slots.map((slot) => ({
  slotId: slot.id,
  stem: `题目 ${slot.number}：请针对缩放点积注意力完成本题要求，并说明第 ${slot.number} 个关键判断。`,
  options: slot.type === "single_choice" || slot.type === "multiple_choice"
    ? [{ id: "A", content: "缩放可以控制 logits 方差" }, { id: "B", content: "缩放会改变张量形状" }]
    : undefined,
  formulaBlocks: [{ latex: "\\operatorname{Attention}(Q,K,V)=\\operatorname{softmax}(QK^T/\\sqrt{d_k})V", displayMode: true }],
  codeBlock: slot.type === "code_review" ? { language: "python", code: "scores = q @ k.transpose(-2, -1) / math.sqrt(d_k)" } : undefined,
  answer: {
    conciseAnswer: "缩放项用于稳定 logits 方差，避免 softmax 过早饱和。",
    fullExplanation: "当查询和键的各维独立且方差为一时，点积方差随维度线性增长；除以维度平方根后可将方差恢复到常数量级。",
    correctOptionIds: slot.type === "single_choice" || slot.type === "multiple_choice" ? ["A"] : undefined,
    correctBoolean: slot.type === "true_false" ? true : undefined,
    derivationSteps: [{ title: "方差归一化", explanation: "计算独立乘积和的方差。", latex: "\\operatorname{Var}(q^Tk)=d_k" }],
    commonMistakes: ["把缩放因子写成维度本身", "只背结论而不说明方差假设"],
    engineeringNotes: ["混合精度下仍需关注 softmax 的数值稳定性"],
  },
  rubric: [{ criterion: "结论正确", critical: true }, { criterion: "给出可检查的论证" }],
}));

const exam = assembleGeneratedExam({
  examId: "exam-eval-001",
  blueprint,
  tasks,
  slots,
  rawQuestions,
  knowledgeVersion: "eval-knowledge-v1",
  instructions: ["在答题纸上写出必要推导。"],
  symbolDefinitions: [{ symbol: "d_k", meaning: "键向量维度" }],
});

const validation = validateGeneratedExam(exam);
assert.equal(validation.passed, true, validation.errors.join("; "));
assert.equal(exam.sections.flatMap((section) => section.questions).length, 4);
assert.equal(exam.sections.reduce((sum, section) => sum + section.score, 0), 100);
assert.ok(exam.sections.flatMap((section) => section.questions).every((question) => question.passCriteriaIds.length > 0));

const examTex = renderExamLatex(exam);
const solutionsTex = renderSolutionsLatex(exam, [{
  id: "attention-paper",
  title: "Attention Is All You Need",
  sourceType: "paper",
  trustLevel: 5,
  usedFor: "缩放点积注意力定义与推导",
  verified: true,
  sourceUrl: "https://arxiv.org/abs/1706.03762",
}]);
assert.doesNotMatch(examTex, /参考答案|来源编号|attention-paper/);
assert.match(solutionsTex, /参考答案/);
assert.match(solutionsTex, /attention-paper/);
assert.match(examTex, /\\sqrt\{d_k\}/);
assert.throws(() => assertSafeFormula("\\input{secret}"), /forbidden/);
assert.throws(() => assertSafeFormula("$$x+y$$"), /forbidden/);
assert.doesNotThrow(() => assertSafeFormula("\\begin{bmatrix}1&0\\\\0&1\\end{bmatrix}"));
assert.throws(() => assertSafeFormula("\\begin{Verbatim}secret\\end{Verbatim}"), /non-math/);

console.log("exam-package.eval passed");
