import fs from "fs/promises";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import JSZip from "jszip";
import {
  CompiledExamPackage,
  ExamBlueprint,
  ExamQuestion,
  ExamQuestionType,
  ExamSection,
  ExamValidationReport,
  GeneratedExam,
  TheoryTask,
} from "../../src/types";

const execFileAsync = promisify(execFile);

export const EXAM_SCHEMA_VERSION = 1;
export const EXAM_BLUEPRINT_VERSION = "module-track-v1";
export const EXAM_PROMPT_VERSION = "exam-json-v2";
export const EXAM_LATEX_TEMPLATE_VERSION = "ctex-a4-v2";
export const EXAM_COMPILER_VERSION = "latexmk-xelatex-v1";

const EXAM_ROOT = path.join(process.cwd(), "artifacts", "exams");
const COMPILE_TIMEOUT_MS = 120_000;
const MAX_COMPILE_LOG_BYTES = 2_000_000;
const MAX_TEX_BYTES = 2_000_000;

export interface ExamCitation {
  id: string;
  title: string;
  sourceType: string;
  sourceRole?: string;
  trustLevel: number;
  verified: boolean;
  sourceUrl?: string;
  usedFor: string;
}

export interface ExamSlot {
  id: string;
  number: number;
  sectionId: string;
  sectionTitle: string;
  type: ExamQuestionType;
  score: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  taskIds: string[];
  competencyIds: string[];
  passCriteriaIds: string[];
  requiredCriteria: string[];
  sourceRefs: string[];
  needsVerification: boolean;
}

export interface RawExamQuestion {
  slotId: string;
  stem: string;
  options?: Array<{ id: string; content: string }>;
  formulaBlocks?: Array<{ latex: string; displayMode?: boolean }>;
  codeBlock?: { language: string; code: string };
  answer: {
    conciseAnswer: string;
    fullExplanation: string;
    correctOptionIds?: string[];
    correctBoolean?: boolean;
    derivationSteps?: Array<{ title: string; explanation: string; latex?: string }>;
    commonMistakes?: string[];
    engineeringNotes?: string[];
  };
  rubric: Array<{ criterion: string; critical?: boolean }>;
}

const sectionDefinitions: Array<{
  id: keyof ExamBlueprint["typeRatios"];
  title: string;
  types: ExamQuestionType[];
}> = [
  { id: "objective", title: "一、选择与判断", types: ["single_choice", "multiple_choice", "true_false"] },
  { id: "calculation", title: "二、填空与计算", types: ["fill_blank", "numeric_calculation", "formula_completion"] },
  { id: "reasoning", title: "三、推导与简答", types: ["short_answer", "derivation", "comparison"] },
  { id: "engineering", title: "四、工程案例", types: ["code_review", "engineering_case"] },
];

const distributeInteger = (total: number, weights: number[], minimums?: number[]) => {
  const mins = minimums || weights.map(() => 0);
  const remaining = total - mins.reduce((sum, value) => sum + value, 0);
  if (remaining < 0) throw new Error("Total is smaller than required section minimums");
  const weightSum = weights.reduce((sum, value) => sum + value, 0) || 1;
  const raw = weights.map((weight) => remaining * weight / weightSum);
  const result = raw.map((value, index) => Math.floor(value) + mins[index]);
  let rest = total - result.reduce((sum, value) => sum + value, 0);
  const order = raw.map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let index = 0; index < rest; index += 1) result[order[index % order.length].index] += 1;
  return result;
};

const criterionEntries = (task: TheoryTask) => {
  const groups = [
    ["mustExplain", task.passCriteria?.mustExplain || []],
    ["mustDerive", task.passCriteria?.mustDerive || []],
    ["mustCompare", task.passCriteria?.mustCompare || []],
    ["mustImplement", task.passCriteria?.mustImplement || []],
    ["mustDiscussTradeoff", task.passCriteria?.mustDiscussTradeoff || []],
  ] as const;
  const explicit = groups.flatMap(([group, items]) => items.map((item, index) => ({ id: `${task.id}:${group}:${index}`, text: item })));
  if (explicit.length) return explicit;
  const fallback = task.subtopics?.length ? task.subtopics.slice(0, 4) : [task.title];
  return fallback.map((item, index) => ({ id: `${task.id}:mustExplain:${index}`, text: `解释并应用：${item}` }));
};

const taskReferenceIds = (task: TheoryTask) => [...new Set([
  ...(task.sourceRefs || []),
  ...(task.sourceBindings || []).map((binding) => binding.refId).filter((value): value is string => Boolean(value)),
])];

export const createExamSlots = (
  blueprint: ExamBlueprint,
  tasks: TheoryTask[],
  trustedRefs: Set<string>,
): ExamSlot[] => {
  if (!tasks.length) throw new Error("At least one task is required to build an exam");
  const ratioValues = sectionDefinitions.map((section) => blueprint.typeRatios[section.id]);
  const activeMinimums = blueprint.questionCount >= 4 ? sectionDefinitions.map(() => 1) : sectionDefinitions.map(() => 0);
  const sectionCounts = distributeInteger(blueprint.questionCount, ratioValues, activeMinimums);
  const sectionScores = distributeInteger(blueprint.totalScore, ratioValues, sectionCounts.map((count) => count));
  const difficultyPool = [
    ...Array(Math.max(1, blueprint.difficultyRatios.basic)).fill(blueprint.examLevel === "grandmaster" ? 3 : 2),
    ...Array(Math.max(1, blueprint.difficultyRatios.intermediate)).fill(3),
    ...Array(Math.max(1, blueprint.difficultyRatios.advanced)).fill(blueprint.examLevel === "foundation" ? 4 : 5),
  ] as Array<1 | 2 | 3 | 4 | 5>;

  const slots: ExamSlot[] = [];
  let number = 1;
  sectionDefinitions.forEach((section, sectionIndex) => {
    const count = sectionCounts[sectionIndex];
    const scores = distributeInteger(sectionScores[sectionIndex], Array(count).fill(1), Array(count).fill(1));
    for (let index = 0; index < count; index += 1) {
      const task = tasks[(number - 1) % tasks.length];
      const refs = taskReferenceIds(task);
      slots.push({
        id: `slot-${number}`,
        number,
        sectionId: section.id,
        sectionTitle: section.title,
        type: section.types[index % section.types.length],
        score: scores[index],
        difficulty: difficultyPool[(number - 1) % difficultyPool.length],
        taskIds: [task.id],
        competencyIds: task.competencyId ? [task.competencyId] : [],
        passCriteriaIds: [],
        requiredCriteria: [],
        sourceRefs: refs,
        needsVerification: !refs.some((ref) => trustedRefs.has(ref)),
      });
      number += 1;
    }
  });

  const allCriteria = tasks.flatMap((task) => criterionEntries(task).map((criterion) => ({ ...criterion, taskId: task.id })));
  allCriteria.forEach((criterion, index) => {
    const preferred = slots.filter((slot) => slot.taskIds.includes(criterion.taskId));
    const slot = (preferred.length ? preferred : slots)[index % (preferred.length || slots.length)];
    slot.passCriteriaIds.push(criterion.id);
    slot.requiredCriteria.push(criterion.text);
  });
  return slots;
};

const normalizeRubric = (items: RawExamQuestion["rubric"], score: number) => {
  const safeItems = items.length ? items.slice(0, Math.max(1, score)) : [{ criterion: "答案正确且论证完整", critical: true }];
  const points = distributeInteger(score, safeItems.map(() => 1));
  return safeItems.map((item, index) => ({ criterion: item.criterion, critical: Boolean(item.critical), points: points[index] }));
};

const normalizeOptions = (type: ExamQuestionType, options?: RawExamQuestion["options"]) => {
  if (type === "true_false") return [{ id: "A", content: "正确" }, { id: "B", content: "错误" }];
  if (type !== "single_choice" && type !== "multiple_choice") return undefined;
  return (options || []).map((option, index) => ({ id: String.fromCharCode(65 + index), content: option.content }));
};

export const assembleGeneratedExam = (args: {
  examId: string;
  blueprint: ExamBlueprint;
  tasks: TheoryTask[];
  slots: ExamSlot[];
  rawQuestions: RawExamQuestion[];
  knowledgeVersion: string;
  instructions?: string[];
  symbolDefinitions?: Array<{ symbol: string; meaning: string }>;
}): GeneratedExam => {
  const bySlot = new Map(args.rawQuestions.map((question) => [question.slotId, question]));
  const questions: ExamQuestion[] = args.slots.map((slot) => {
    const raw = bySlot.get(slot.id);
    if (!raw) throw new Error(`Missing generated question for ${slot.id}`);
    const options = normalizeOptions(slot.type, raw.options);
    const answer = { ...raw.answer };
    if (options && answer.correctOptionIds) {
      answer.correctOptionIds = answer.correctOptionIds.filter((id) => options.some((option) => option.id === id));
    }
    if (slot.type === "true_false") {
      answer.correctOptionIds = [answer.correctBoolean ? "A" : "B"];
    }
    return {
      id: `${args.examId}-q${slot.number}`,
      number: slot.number,
      type: slot.type,
      stem: raw.stem,
      score: slot.score,
      difficulty: slot.difficulty,
      options,
      formulaBlocks: (raw.formulaBlocks || []).map((formula) => ({ latex: formula.latex, displayMode: formula.displayMode !== false })),
      codeBlock: raw.codeBlock,
      taskIds: slot.taskIds,
      competencyIds: slot.competencyIds,
      passCriteriaIds: slot.passCriteriaIds,
      answer,
      rubric: normalizeRubric(raw.rubric, slot.score),
      sourceRefs: slot.sourceRefs,
      needsVerification: slot.needsVerification,
    };
  });

  const sections: ExamSection[] = sectionDefinitions.map((definition) => {
    const sectionQuestions = questions.filter((question) => args.slots.find((slot) => slot.number === question.number)?.sectionId === definition.id);
    return {
      id: definition.id,
      title: definition.title,
      score: sectionQuestions.reduce((sum, question) => sum + question.score, 0),
      questions: sectionQuestions,
    };
  }).filter((section) => section.questions.length > 0);

  return {
    schemaVersion: EXAM_SCHEMA_VERSION,
    id: args.examId,
    moduleId: args.blueprint.scopeKind === "module" ? args.blueprint.scopeId : "",
    trackId: args.blueprint.scopeKind === "track" ? args.blueprint.scopeId : (args.tasks[0]?.track || "mixed"),
    scopeKind: args.blueprint.scopeKind,
    title: args.blueprint.title,
    level: args.blueprint.examLevel,
    durationMinutes: args.blueprint.durationMinutes,
    totalScore: args.blueprint.totalScore,
    questionCount: args.blueprint.questionCount,
    instructions: args.instructions?.length ? [...new Set(args.instructions)] : ["请独立完成，除特别说明外需写出必要过程。", "计算题与推导题仅写最终结果不得分。", "试卷与答案解析分离，请完成后再核对答案。"],
    symbolDefinitions: [...new Map((args.symbolDefinitions || []).map((definition) => [definition.symbol.trim(), definition])).values()],
    sections,
    sourceRefs: [...new Set(questions.flatMap((question) => question.sourceRefs))],
    generatedAt: new Date().toISOString(),
    questionSeed: args.blueprint.questionSeed,
    blueprintVersion: EXAM_BLUEPRINT_VERSION,
    promptVersion: EXAM_PROMPT_VERSION,
    knowledgeVersion: args.knowledgeVersion,
  };
};

const forbiddenLatex = /(\\write18|\\input\b|\\include\b|\\openout|\\read\b|\\catcode|\\csname|\\usepackage|\\documentclass|\\newcommand|\\renewcommand|\\immediate|\\special)/i;
const latexDelimiters = /(\$\$|\\\(|\\\)|\\\[|\\\]|```)/;
const allowedMathEnvironments = new Set(["aligned", "alignedat", "cases", "matrix", "pmatrix", "bmatrix", "vmatrix", "Vmatrix", "gathered", "split"]);

export const assertSafeFormula = (latex: string) => {
  if (!latex.trim()) throw new Error("Formula cannot be empty");
  if (forbiddenLatex.test(latex) || latexDelimiters.test(latex)) throw new Error("Formula contains forbidden LaTeX syntax");
  const environments = [...latex.matchAll(/\\(?:begin|end)\{([^}]+)\}/g)].map((match) => match[1]);
  if (environments.some((environment) => !allowedMathEnvironments.has(environment))) throw new Error("Formula contains a non-math environment");
  let balance = 0;
  for (let index = 0; index < latex.length; index += 1) {
    if (latex[index] === "{" && latex[index - 1] !== "\\") balance += 1;
    if (latex[index] === "}" && latex[index - 1] !== "\\") balance -= 1;
    if (balance < 0) throw new Error("Formula has unbalanced braces");
  }
  if (balance !== 0) throw new Error("Formula has unbalanced braces");
};

export const validateGeneratedExam = (exam: GeneratedExam): ExamValidationReport => {
  const questions = exam.sections.flatMap((section) => section.questions);
  const checks: ExamValidationReport["checks"] = [];
  const add = (name: string, passed: boolean, detail: string) => checks.push({ name, passed, detail });
  add("总分", exam.sections.reduce((sum, section) => sum + section.score, 0) === exam.totalScore, `目标 ${exam.totalScore}`);
  add("Section 分值", exam.sections.every((section) => section.questions.reduce((sum, question) => sum + question.score, 0) === section.score), "Section 分值应等于题目之和");
  add("题量", questions.length === exam.questionCount, `${questions.length} / ${exam.questionCount}`);
  add("题号连续", questions.every((question, index) => question.number === index + 1), "题号必须从 1 连续递增");
  add("答案完整", questions.every((question) => question.answer.conciseAnswer.trim() && question.answer.fullExplanation.trim()), "每题必须有简答和完整解析");
  add("评分标准", questions.every((question) => question.rubric.length > 0 && question.rubric.reduce((sum, item) => sum + item.points, 0) === question.score), "Rubric 分值必须等于题目分值");
  add("Pass Criteria", questions.every((question) => question.passCriteriaIds.length > 0), "每题至少覆盖一项通过标准");
  const normalizedStems = questions.map((question) => question.stem.replace(/\s+/g, "").toLowerCase());
  add("无重复题", new Set(normalizedStems).size === normalizedStems.length, "题干不得重复");
  add("来源完整", questions.every((question) => question.sourceRefs.length > 0), "每题必须绑定资料来源");
  const choicesValid = questions.every((question) => {
    if (!["single_choice", "multiple_choice", "true_false"].includes(question.type)) return true;
    const ids = new Set((question.options || []).map((option) => option.id));
    const correct = question.answer.correctOptionIds || [];
    if (question.type === "single_choice" || question.type === "true_false") return correct.length === 1 && ids.has(correct[0]);
    return correct.length >= 1 && correct.every((id) => ids.has(id));
  });
  add("选择题答案", choicesValid, "选择题必须有合法答案");
  let formulasSafe = true;
  try {
    questions.forEach((question) => {
      (question.formulaBlocks || []).forEach((formula) => assertSafeFormula(formula.latex));
      (question.answer.derivationSteps || []).forEach((step) => { if (step.latex) assertSafeFormula(step.latex); });
    });
  } catch {
    formulasSafe = false;
  }
  add("公式安全", formulasSafe, "公式必须为纯 LaTeX 且不包含危险命令");
  const errors = checks.filter((check) => !check.passed).map((check) => `${check.name}: ${check.detail}`);
  return { passed: errors.length === 0, checks, errors };
};

export const escapeLatexText = (value: string) => value
  .replace(/\\/g, "\u0000")
  .replace(/([#$%&_{}])/g, "\\$1")
  .replace(/~/g, "\\textasciitilde{}")
  .replace(/\^/g, "\\textasciicircum{}")
  .replace(/\u0000/g, "\\textbackslash{}")
  .replace(/\r?\n/g, "\\\\\n");

const stripMarkdownDecoration = (value: string) => value
  .replace(/\*\*([^*]+)\*\*/g, "$1")
  .replace(/__([^_]+)__/g, "$1")
  .replace(/`([^`]+)`/g, "$1")
  .replace(/^#{1,6}\s+/gm, "")
  .replace(/^\s*[-*]\s+/gm, "• ");

const unicodeMathSymbols: Record<string, string> = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", ζ: "\\zeta", η: "\\eta", θ: "\\theta",
  κ: "\\kappa", λ: "\\lambda", μ: "\\mu", ν: "\\nu", ξ: "\\xi", π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau",
  φ: "\\phi", χ: "\\chi", ψ: "\\psi", ω: "\\omega", Δ: "\\Delta", Θ: "\\Theta", Λ: "\\Lambda", Σ: "\\Sigma", Φ: "\\Phi", Ω: "\\Omega",
};

const renderPlainText = (value: string) => {
  const parts: string[] = [];
  let cursor = 0;
  for (const match of value.matchAll(/[αβγδεζηθκλμνξπρστφχψωΔΘΛΣΦΩ]/g)) {
    const index = match.index ?? 0;
    parts.push(escapeLatexText(value.slice(cursor, index)));
    parts.push(formulaTex(unicodeMathSymbols[match[0]], false));
    cursor = index + match[0].length;
  }
  parts.push(escapeLatexText(value.slice(cursor)));
  return parts.join("");
};

const renderTextWithMath = (value: string) => {
  const normalized = stripMarkdownDecoration(value);
  const tokenPattern = /(\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\$[^$\n]+\$)/g;
  const parts: string[] = [];
  let cursor = 0;
  for (const match of normalized.matchAll(tokenPattern)) {
    const index = match.index ?? 0;
    parts.push(renderPlainText(normalized.slice(cursor, index)));
    const token = match[0];
    const display = token.startsWith("\\[") || token.startsWith("$$");
    const formula = token.startsWith("\\") || token.startsWith("$$") ? token.slice(2, -2).trim() : token.slice(1, -1).trim();
    try {
      parts.push(formulaTex(formula, display));
    } catch {
      parts.push(escapeLatexText(token));
    }
    cursor = index + token.length;
  }
  parts.push(renderPlainText(normalized.slice(cursor)));
  return parts.join("");
};

const safeCode = (value: string) => value.replace(/\\end\{Verbatim\}/gi, "[blocked end marker]").slice(0, 12_000);
const formulaTex = (latex: string, display = true) => {
  assertSafeFormula(latex);
  return display ? `\\[${latex}\\]` : `\\(${latex}\\)`;
};

const questionSpace = (type: ExamQuestionType) => {
  if (["single_choice", "multiple_choice", "true_false", "fill_blank"].includes(type)) return "1.2cm";
  if (["numeric_calculation", "formula_completion"].includes(type)) return "2.8cm";
  if (["short_answer", "comparison"].includes(type)) return "4cm";
  return "6cm";
};

const latexPreamble = (title: string) => `\\documentclass[12pt,a4paper,fontset=fandol]{ctexart}
\\usepackage[a4paper,margin=2.4cm]{geometry}
\\usepackage{amsmath,amssymb,mathtools}
\\usepackage{enumitem,fancyhdr,booktabs,longtable,xcolor,lastpage,fvextra}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0.45em}
\\emergencystretch=3em
\\pagestyle{fancy}
\\fancyhf{}
\\lhead{${escapeLatexText(title)}}
\\rhead{第 \\thepage 页 / 共 \\pageref{LastPage} 页}
\\cfoot{}
\\setlist{nosep,leftmargin=2em}
\\begin{document}
`;

const renderQuestionBody = (question: ExamQuestion, includeAnswer: boolean) => {
  const parts = [`\\par\\medskip\\noindent\\textbf{${question.number}.} ${renderTextWithMath(question.stem)} \\hfill\\textbf{（${question.score} 分）}\\par`];
  (question.formulaBlocks || []).forEach((formula) => parts.push(formulaTex(formula.latex, formula.displayMode)));
  if (question.options?.length) {
    parts.push("\\begin{enumerate}[label=\\Alph*.]");
    question.options.forEach((option) => parts.push(`\\item ${renderTextWithMath(option.content)}`));
    parts.push("\\end{enumerate}");
  }
  if (question.codeBlock) {
    parts.push(`\\textbf{代码（${escapeLatexText(question.codeBlock.language)}）：}`);
    parts.push("\\begin{Verbatim}[breaklines=true,breakanywhere=true,fontsize=\\small]");
    parts.push(safeCode(question.codeBlock.code));
    parts.push("\\end{Verbatim}");
  }
  if (!includeAnswer) {
    parts.push(`\\vspace{${questionSpace(question.type)}}`);
    return parts.join("\n");
  }
  parts.push(`\\textbf{参考答案：} ${renderTextWithMath(question.answer.conciseAnswer)}`);
  parts.push(`\\textbf{详细解析：} ${renderTextWithMath(question.answer.fullExplanation)}`);
  (question.answer.derivationSteps || []).forEach((step, index) => {
    parts.push(`\\textbf{推导 ${index + 1}：${escapeLatexText(step.title)}} ${renderTextWithMath(step.explanation)}`);
    if (step.latex) parts.push(formulaTex(step.latex));
  });
  if (question.rubric.length) {
    parts.push("\\textbf{分步评分：}\\begin{itemize}");
    question.rubric.forEach((item) => parts.push(`\\item ${renderTextWithMath(item.criterion)}（${item.points} 分${item.critical ? "，关键项" : ""}）`));
    parts.push("\\end{itemize}");
  }
  if (question.answer.commonMistakes?.length) {
    parts.push("\\textbf{常见错误：}\\begin{itemize}");
    question.answer.commonMistakes.forEach((item) => parts.push(`\\item ${renderTextWithMath(item)}`));
    parts.push("\\end{itemize}");
  }
  if (question.answer.engineeringNotes?.length) {
    parts.push("\\textbf{工程补充：}\\begin{itemize}");
    question.answer.engineeringNotes.forEach((item) => parts.push(`\\item ${renderTextWithMath(item)}`));
    parts.push("\\end{itemize}");
  }
  parts.push(`\\textbf{对应任务：} ${question.taskIds.map(escapeLatexText).join("，")}`);
  parts.push(`\\textbf{来源编号：} ${question.sourceRefs.map(escapeLatexText).join("，")}`);
  return parts.join("\n");
};

export const renderExamLatex = (exam: GeneratedExam) => {
  const body = [latexPreamble(exam.title)];
  body.push(`\\begin{center}{\\zihao{2}\\bfseries ${escapeLatexText(exam.title)}}\\par\\vspace{0.5em}{\\zihao{4} 满分 ${exam.totalScore} 分 \\qquad 考试时间 ${exam.durationMinutes} 分钟}\\end{center}`);
  body.push("\\section*{考试说明}\\begin{enumerate}");
  exam.instructions.forEach((instruction) => body.push(`\\item ${escapeLatexText(instruction)}`));
  body.push("\\end{enumerate}");
  const symbolDefinitions = [...new Map(exam.symbolDefinitions.map((definition) => [definition.symbol.trim(), definition])).values()];
  if (symbolDefinitions.length) {
    body.push("\\section*{符号说明}\\begin{longtable}{p{0.2\\textwidth}p{0.7\\textwidth}}\\toprule 符号 & 含义 \\\\ \\midrule");
    symbolDefinitions.forEach((symbol) => body.push(`${formulaTex(symbol.symbol, false)} & ${escapeLatexText(symbol.meaning)} \\\\`));
    body.push("\\bottomrule\\end{longtable}");
  }
  exam.sections.forEach((section) => {
    body.push(`\\section*{${escapeLatexText(section.title)} \\hfill 共 ${section.score} 分}`);
    section.questions.forEach((question) => body.push(renderQuestionBody(question, false)));
  });
  body.push("\\end{document}");
  return body.join("\n");
};

export const renderSolutionsLatex = (exam: GeneratedExam, citations: ExamCitation[]) => {
  const body = [latexPreamble(`${exam.title} - 参考答案与解析`)];
  body.push(`\\begin{center}{\\zihao{2}\\bfseries ${escapeLatexText(exam.title)}}\\par\\vspace{0.5em}{\\zihao{3} 参考答案与教学解析}\\end{center}`);
  const objectiveQuestions = exam.sections.flatMap((section) => section.questions).filter((question) => ["single_choice", "multiple_choice", "true_false"].includes(question.type));
  if (objectiveQuestions.length) {
    body.push("\\section*{客观题答案表}\\begin{longtable}{cc}\\toprule 题号 & 答案 \\\\ \\midrule");
    objectiveQuestions.forEach((question) => body.push(`${question.number} & ${escapeLatexText((question.answer.correctOptionIds || []).join("、"))} \\\\`));
    body.push("\\bottomrule\\end{longtable}");
  }
  exam.sections.forEach((section) => {
    body.push(`\\section*{${escapeLatexText(section.title)}}`);
    section.questions.forEach((question) => body.push(renderQuestionBody(question, true)));
  });
  body.push("\\section*{参考资料}");
  body.push("以下资料仅出现在答案解析中；社区资料不作为技术结论的唯一依据。\\begin{enumerate}");
  citations.forEach((citation) => {
    body.push(`\\item \\textbf{${escapeLatexText(citation.title)}}\\\\类型：${escapeLatexText(citation.sourceType)}；可信等级：T${citation.trustLevel}；状态：${citation.verified ? "已核验" : "待核验"}\\\\用途：${escapeLatexText(citation.usedFor)}${citation.sourceUrl ? `\\\\链接：\\texttt{${escapeLatexText(citation.sourceUrl)}}` : ""}`);
  });
  body.push("\\end{enumerate}\\end{document}");
  return body.join("\n");
};

const assertExamId = (examId: string) => {
  if (!/^[a-zA-Z0-9-]{8,100}$/.test(examId)) throw new Error("Invalid exam id");
};

export const examDirectory = (examId: string) => {
  assertExamId(examId);
  return path.join(EXAM_ROOT, examId);
};

const writeJson = (filePath: string, value: unknown) => fs.writeFile(filePath, JSON.stringify(value, null, 2), "utf8");

export const persistGeneratedExam = async (exam: GeneratedExam, citations: ExamCitation[], validation: ExamValidationReport) => {
  const directory = examDirectory(exam.id);
  await fs.mkdir(directory, { recursive: true });
  const examTex = renderExamLatex(exam);
  const solutionsTex = renderSolutionsLatex(exam, citations);
  if (Buffer.byteLength(examTex) > MAX_TEX_BYTES || Buffer.byteLength(solutionsTex) > MAX_TEX_BYTES) throw new Error("Generated TeX exceeds the file size limit");
  await Promise.all([
    fs.writeFile(path.join(directory, "exam.tex"), examTex, "utf8"),
    fs.writeFile(path.join(directory, "solutions.tex"), solutionsTex, "utf8"),
    writeJson(path.join(directory, "exam-data.json"), exam),
    writeJson(path.join(directory, "citations.json"), citations),
    fs.writeFile(path.join(directory, "README.txt"), "本考试包由结构化题目 JSON 和固定 LaTeX 模板生成。exam.pdf 不含答案；solutions.pdf 包含解析和来源。\r\n", "utf8"),
  ]);
  const status: CompiledExamPackage = {
    examId: exam.id,
    status: "generated",
    previewUrls: [],
    files: {
      examTex: `/api/exams/${exam.id}/download/exam-tex`,
      solutionsTex: `/api/exams/${exam.id}/download/solutions-tex`,
    },
    validation,
    compilerVersion: EXAM_COMPILER_VERSION,
  };
  await Promise.all([
    writeJson(path.join(directory, "status.json"), status),
    writeJson(path.join(directory, "manifest.json"), {
      examId: exam.id,
      schemaVersion: EXAM_SCHEMA_VERSION,
      blueprintVersion: EXAM_BLUEPRINT_VERSION,
      promptVersion: EXAM_PROMPT_VERSION,
      latexTemplateVersion: EXAM_LATEX_TEMPLATE_VERSION,
      compilerVersion: EXAM_COMPILER_VERSION,
      knowledgeVersion: exam.knowledgeVersion,
      generatedAt: exam.generatedAt,
      files: ["exam.tex", "solutions.tex", "exam-data.json", "manifest.json", "README.txt"],
    }),
  ]);
  return status;
};

const command = async (file: string, args: string[], cwd: string) => execFileAsync(file, args, {
  cwd,
  timeout: COMPILE_TIMEOUT_MS,
  maxBuffer: MAX_COMPILE_LOG_BYTES,
  windowsHide: true,
  env: { ...process.env, openin_any: "p", openout_any: "p", shell_escape: "f" },
});

const pdfPages = async (pdfPath: string, cwd: string) => {
  const { stdout } = await command("pdfinfo", [pdfPath], cwd);
  const match = stdout.match(/^Pages:\s+(\d+)/m);
  const pages = Number(match?.[1] || 0);
  if (pages < 1) throw new Error("Compiled PDF has no pages");
  return pages;
};

const renderPreviews = async (examId: string, kind: "exam" | "solutions", pages: number, cwd: string) => {
  const selected = [...new Set([1, Math.ceil(pages / 2), pages])];
  const urls: string[] = [];
  for (const page of selected) {
    const prefix = `${kind}-preview-${page}`;
    await command("pdftoppm", ["-f", String(page), "-l", String(page), "-singlefile", "-png", "-r", "110", `${kind}.pdf`, prefix], cwd);
    urls.push(`/api/exams/${examId}/preview/${kind}/${page}`);
  }
  return urls;
};

const updateManifestFiles = async (directory: string) => {
  const manifestPath = path.join(directory, "manifest.json");
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  manifest.files = ["exam.pdf", "solutions.pdf", "exam.tex", "solutions.tex", "exam-data.json", "manifest.json", "README.txt"];
  manifest.compiledAt = new Date().toISOString();
  await writeJson(manifestPath, manifest);
};

export const compileExamPackage = async (examId: string): Promise<CompiledExamPackage> => {
  const directory = examDirectory(examId);
  const existing = await getExamStatus(examId);
  const compiling: CompiledExamPackage = { ...existing, status: "compiling", error: undefined };
  await writeJson(path.join(directory, "status.json"), compiling);
  const logs: string[] = [];
  try {
    for (const name of ["exam", "solutions"] as const) {
      const result = await command("latexmk", ["-xelatex", "-interaction=nonstopmode", "-halt-on-error", "-no-shell-escape", `-jobname=${name}`, `${name}.tex`], directory);
      logs.push(`===== ${name} =====\n${result.stdout}\n${result.stderr}`);
    }
    await fs.writeFile(path.join(directory, "compile.log"), logs.join("\n"), "utf8");
    const [examPages, solutionPages] = await Promise.all([
      pdfPages("exam.pdf", directory),
      pdfPages("solutions.pdf", directory),
    ]);
    const [examPreviews, solutionPreviews] = await Promise.all([
      renderPreviews(examId, "exam", examPages, directory),
      renderPreviews(examId, "solutions", solutionPages, directory),
    ]);
    await updateManifestFiles(directory);
    const compiled: CompiledExamPackage = {
      ...existing,
      status: "compiled",
      examPages,
      solutionPages,
      previewUrls: [...examPreviews, ...solutionPreviews],
      files: {
        examPdf: `/api/exams/${examId}/download/exam-pdf`,
        solutionsPdf: `/api/exams/${examId}/download/solutions-pdf`,
        examTex: `/api/exams/${examId}/download/exam-tex`,
        solutionsTex: `/api/exams/${examId}/download/solutions-tex`,
        package: `/api/exams/${examId}/download/package`,
      },
      compiledAt: new Date().toISOString(),
    };
    await writeJson(path.join(directory, "status.json"), compiled);
    return compiled;
  } catch (error: any) {
    const message = String(error?.stderr || error?.message || error).slice(0, 8000);
    logs.push(message);
    await fs.writeFile(path.join(directory, "compile.log"), logs.join("\n"), "utf8");
    const failed: CompiledExamPackage = { ...existing, status: "failed", previewUrls: [], error: message };
    await writeJson(path.join(directory, "status.json"), failed);
    return failed;
  }
};

export const getExamStatus = async (examId: string): Promise<CompiledExamPackage> => {
  const raw = await fs.readFile(path.join(examDirectory(examId), "status.json"), "utf8");
  return JSON.parse(raw);
};

export const loadGeneratedExam = async (examId: string): Promise<GeneratedExam> => {
  const raw = await fs.readFile(path.join(examDirectory(examId), "exam-data.json"), "utf8");
  return JSON.parse(raw);
};

const fileNames: Record<string, string> = {
  "exam-pdf": "exam.pdf",
  "solutions-pdf": "solutions.pdf",
  "exam-tex": "exam.tex",
  "solutions-tex": "solutions.tex",
};

export const getExamDownload = (examId: string, kind: string) => {
  const fileName = fileNames[kind];
  if (!fileName) throw new Error("Unknown exam file kind");
  return { path: path.join(examDirectory(examId), fileName), fileName };
};

export const getPreviewPath = (examId: string, kind: string, page: number) => {
  if (!["exam", "solutions"].includes(kind) || !Number.isInteger(page) || page < 1) throw new Error("Invalid preview request");
  return path.join(examDirectory(examId), `${kind}-preview-${page}.png`);
};

export const buildExamZip = async (examId: string) => {
  const directory = examDirectory(examId);
  const zip = new JSZip();
  for (const fileName of ["exam.pdf", "solutions.pdf", "exam.tex", "solutions.tex", "exam-data.json", "citations.json", "manifest.json", "README.txt"]) {
    zip.file(fileName, await fs.readFile(path.join(directory, fileName)));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
};
