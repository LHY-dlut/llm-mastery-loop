// ── 核心：统一任务状态机 ──

export type TaskStatus =
  | "Todo"
  | "Learning"
  | "Reviewing"
  | "ReadyForExam"
  | "Interviewing"
  | "Mastered";

/** Ebbinghaus-inspired review intervals (days after mastered) */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60, 120];
export const DEMOTION_GRACE_DAYS = 3; // days overdue before auto-demotion

export interface ReviewSchedule {
  reviewCount: number;       // how many times reviewed
  nextReviewIndex: number;   // index into REVIEW_INTERVALS
  lastReviewedAt: string;    // ISO date
  nextReviewAt: string;      // ISO date (deadline)
  masteredAt: string;        // when first mastered
}

// ── 核心：掌握证据与通过标准 ──

export interface PassCriteria {
  mustExplain: string[];
  mustDerive: string[];
  mustCompare: string[];
  mustImplement?: string[];
  mustDiscussTradeoff: string[];
}

export interface MasteryEvidence {
  taskId: string;
  taskTitle: string;
  evidence: {
    latexDerivationPassed: boolean;
    level3InterviewPassed: boolean;
    codeDrillPassed?: boolean;
    projectDefensePassed?: boolean;
    delayedReviewPassed: boolean;
    trustedEvaluationPassed: boolean;
  };
  scores: {
    mathDerivation: number;
    theoryExplanation: number;
    engineeringJudgment: number;
    articulation: number;
  };
  criticalFlaws: string[];
  evaluatedAt: string;
  evaluatorVersion: string;
  promptVersion: string;
  passed: boolean;
}

export type WeaknessReason =
  | "concept_unclear"
  | "formula_cannot_derive"
  | "code_cannot_write"
  | "complexity_wrong"
  | "engineering_tradeoff_weak"
  | "expression_unclear"
  | "forgotten"
  | "hallucinated_answer";

// ── 面试诊断 ──

export interface InterviewDiagnosis {
  result: "pass" | "partial" | "fail";
  levelReached: 1 | 2 | 3;
  failedAt?: "concept" | "derivation" | "implementation" | "engineering" | "expression" | null;
  scores: {
    mathDerivation: number;
    theoryExplanation: number;
    engineeringJudgment: number;
    articulation: number;
  };
  criticalFlaws: string[];
  weaknessReasons: WeaknessReason[];
  passCriteriaResults: Array<{
    criterion: string;
    passed: boolean;
    evidence: string;
  }>;
  shouldDemoteTask: boolean;
  nextReviewAction:
    | "rewrite_latex"
    | "retry_level_2"
    | "retry_level_3"
    | "code_drill"
    | "project_defense"
    | "review_basics";
  referenceTrustSatisfied?: boolean;
  evaluationCitations?: Array<{
    chunkId: string;
    title: string;
    section?: string;
    sourceRole?: SourceRole;
    trustLevel: 1 | 2 | 3 | 4 | 5;
    verified: boolean;
    sourceUrl?: string;
  }>;
}

export type SourceRole =
  | "foundation"
  | "interview_hotspot"
  | "review_outline"
  | "official_reference"
  | "curriculum_outline"
  | "application_tutorial"
  | "engineering_practice"
  | "code_drill";

export interface TaskSourceBinding {
  sourceId: string;
  sourceRole: SourceRole;
  sourceUrl: string;
  refId?: string;
  sourceTopicId?: string;
  trustLevel: 1 | 2 | 3 | 4 | 5;
  freshnessWeight?: number;
  lastCheckedAt?: string;
}

export interface CodeDrillDefinition {
  target: string;
  language: string;
  skeleton: string;
  hiddenChecks: string[];
}

// ── AI 生成的学习卡 v3 ──

export type TeachingDepth = "beginner" | "intermediate" | "advanced";

export interface GlossaryTerm {
  term: string;
  definition: string;
  example?: string;
}

export interface InterviewHook {
  level: 1 | 2 | 3;
  question: string;
  expectedEvidence?: string;
}

export interface SourceCitation {
  id: string;
  title: string;
  sourceType: KnowledgeChunk["sourceType"];
  url?: string;
  trustLevel: 1 | 2 | 3 | 4 | 5;
  usedFor: string[];
  verifiedAt?: string;
}

export interface BaseStudyMaterial {
  schemaVersion: 3;
  taskId: string;
  type: "algorithm" | "theory" | "project";
  title: string;
  subtitle: string;
  difficulty: string;
  teachingDepth: TeachingDepth;
  overview: string;
  learningObjectives: string[];
  prerequisites: string[];
  glossary: GlossaryTerm[];
  interviewHooks: InterviewHook[];
  passCriteria: PassCriteria;
  citations: SourceCitation[];
  needsVerification: boolean;
  missingEvidence: string[];
  generatedAt: string;
  promptVersion: "beginner-v3";
  latexNoteSeed?: string;
  codeDrill?: CodeDrillDefinition;
}

export interface AlgorithmApproach {
  idea: string;
  steps: string[];
  limitations?: string[];
}

export interface AlgorithmStudyMaterial extends BaseStudyMaterial {
  type: "algorithm";
  problemRestatement: string;
  pattern: string;
  recognitionClues: string[];
  intuitiveExplanation: string;
  bruteForce: AlgorithmApproach;
  optimizedApproach: AlgorithmApproach;
  dryRun: Array<{ step: number; state: string; action: string; explanation: string }>;
  complexity: { time: string; space: string; explanation: string };
  edgeCases: Array<{ case: string; expectedBehavior: string; reason: string }>;
  commonMistakes: Array<{ mistake: string; whyWrong: string; correction: string }>;
  codeTemplate: { language: string; code: string; explanation: string };
}

export interface FormulaBlock {
  latex: string;
  caption: string;
  variables: Array<{ symbol: string; meaning: string; shape?: string }>;
  intuition: string;
  assumptions: string[];
}

export interface DerivationStep {
  step: number;
  title: string;
  explanation: string;
  latex: string;
  whyNecessary: string;
}

export interface TheoryStudyMaterial extends BaseStudyMaterial {
  type: "theory";
  background: string;
  problemItSolves: string;
  intuitiveAnalogy: string;
  conceptEvolution: string[];
  formulas: FormulaBlock[];
  derivationSteps: DerivationStep[];
  workedExample: { setup: string; steps: string[]; result: string };
  implementationView: { explanation: string; tensorShapes: string[]; code?: string };
  engineeringImplications: Array<{ decision: string; benefit: string; tradeoff: string }>;
  comparisons: Array<{ aspect: string; options: Array<{ name: string; description: string }>; conclusion: string }>;
  misconceptions: Array<{ claim: string; correction: string; why: string }>;
}

export interface ProjectStudyMaterial extends BaseStudyMaterial {
  type: "project";
  projectContext: string;
  businessProblem: string;
  successDefinition: string[];
  architecture: { overview: string; components: Array<{ name: string; responsibility: string }>; dataFlow: string[] };
  technicalDecisions: Array<{ decision: string; rationale: string; alternatives: string[]; tradeoff: string }>;
  implementationPlan: Array<{ phase: string; deliverables: string[]; risks: string[] }>;
  metrics: Array<{ name: string; target: string; whyItMatters: string }>;
  failureCases: Array<{ scenario: string; symptom: string; rootCause: string; mitigation: string }>;
  resumeBullet: string;
  oneMinutePitch: string;
  threeMinutePitch: string;
  interviewerChallenges: Array<{ question: string; answerFramework: string }>;
}

export type StudyMaterial = AlgorithmStudyMaterial | TheoryStudyMaterial | ProjectStudyMaterial;

// ── 模块化 LaTeX 试卷 ──

export type ExamLevel = "foundation" | "standard" | "grandmaster";
export type ExamScopeKind = "module" | "track";
export type ExamQuestionType =
  | "single_choice"
  | "multiple_choice"
  | "true_false"
  | "fill_blank"
  | "numeric_calculation"
  | "formula_completion"
  | "short_answer"
  | "derivation"
  | "comparison"
  | "code_review"
  | "engineering_case";

export interface SymbolDefinition {
  symbol: string;
  meaning: string;
}

export interface RubricItem {
  criterion: string;
  points: number;
  critical: boolean;
}

export interface ExamAnswer {
  conciseAnswer: string;
  fullExplanation: string;
  correctOptionIds?: string[];
  correctBoolean?: boolean;
  derivationSteps?: Array<{ title: string; explanation: string; latex?: string }>;
  commonMistakes?: string[];
  engineeringNotes?: string[];
}

export interface ExamQuestion {
  id: string;
  number: number;
  type: ExamQuestionType;
  stem: string;
  score: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  options?: Array<{ id: string; content: string }>;
  formulaBlocks?: Array<{ latex: string; displayMode: boolean }>;
  codeBlock?: { language: string; code: string };
  taskIds: string[];
  competencyIds: string[];
  passCriteriaIds: string[];
  answer: ExamAnswer;
  rubric: RubricItem[];
  sourceRefs: string[];
  needsVerification: boolean;
}

export interface ExamSection {
  id: string;
  title: string;
  description?: string;
  score: number;
  questions: ExamQuestion[];
}

export interface GeneratedExam {
  schemaVersion: number;
  id: string;
  moduleId: string;
  trackId: string;
  scopeKind: ExamScopeKind;
  title: string;
  level: ExamLevel;
  durationMinutes: number;
  totalScore: number;
  questionCount: number;
  instructions: string[];
  symbolDefinitions: SymbolDefinition[];
  sections: ExamSection[];
  sourceRefs: string[];
  generatedAt: string;
  questionSeed: string;
  blueprintVersion: string;
  promptVersion: string;
  knowledgeVersion: string;
}

export interface ExamBlueprint {
  scopeKind: ExamScopeKind;
  scopeId: string;
  examLevel: ExamLevel;
  title: string;
  durationMinutes: number;
  totalScore: number;
  questionCount: number;
  typeRatios: { objective: number; calculation: number; reasoning: number; engineering: number };
  difficultyRatios: { basic: number; intermediate: number; advanced: number };
  includeWeaknesses: boolean;
  detailedSolutions: boolean;
  questionSeed: string;
}

export interface ExamValidationReport {
  passed: boolean;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
  errors: string[];
}

export interface CompiledExamPackage {
  examId: string;
  status: "generated" | "compiling" | "compiled" | "failed";
  examPages?: number;
  solutionPages?: number;
  previewUrls: string[];
  files: Record<string, string>;
  validation: ExamValidationReport;
  compilerVersion: string;
  compiledAt?: string;
  error?: string;
}

// ── Skeptic Check 结果 ──

export interface LogicCheckResult {
  passed: boolean;
  issues: Array<{
    type: "missing_step" | "notation_error" | "scaling_error" | "dimension_error" | "complexity_error" | "assumption_missing" | "concept_conflation" | "rote_memorization";
    location: string;
    description: string;
    suggestion: string;
  }>;
  summary: string;
}

// ── 周训练战报 ──

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  passedLevel3: string[];
  demotedTasks: string[];
  topFlaws: string[];
  mustReview: string[];
  recommendedMockCombo: string[];
  overallAssessment: string;
}

// ── 知识资料块 ──

export interface KnowledgeChunk {
  id: string;
  sourceId: string;
  documentId: string;
  title: string;
  section?: string;
  content: string;
  tags: string[];
  track?: string;
  sourceUrl?: string;
  sourceType: "paper" | "official_docs" | "official_code" | "community_note" | "course_outline" | "structured_dataset" | "personal_note";
  trustLevel: 1 | 2 | 3 | 4 | 5;
  verified: boolean;
  publishedAt?: string;
  checkedAt?: string;
  contentVersion: string;
  supersededBy?: string;
  updatedAt?: string;
  verifiedBy?: string[];
  sourceRole?: SourceRole;
  freshnessWeight?: number;
}

export interface AITrace {
  requestId: string;
  operation: "retrieve" | "study_generate" | "interview" | "evaluate" | "logic_check" | "code_review" | "expression_optimize" | "plan_generate" | "latex_convert" | "progress_analyze" | "job_analyze" | "market_summary";
  model: string;
  promptVersion: string;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
  cacheHit: boolean;
  success: boolean;
  errorCode?: string;
  createdAt: string;
}

export type TargetRole = "llm_algorithm" | "training_engineer" | "inference_engineer" | "agent_engineer";
export type EvidenceType = "latex_derivation" | "level3_interview" | "code_drill" | "project_defense" | "complexity_analysis" | "delayed_review";

export interface CompetencyNode {
  id: string;
  title: string;
  description: string;
  targetRoles: TargetRole[];
}

export interface CompetencyMapping {
  competencyId: string;
  targetRole: TargetRole;
  prerequisites: string[];
  evidenceRequired: EvidenceType[];
}

// ── 岗位雷达 (Job Radar) 类型 ──

export type RequirementStrength = "required" | "preferred" | "bonus" | "inferred";

export interface JobRequirement {
  text: string;
  strength: RequirementStrength;
  competencyId?: string;
  confidence: number; // 0-1
  evidenceExpected?: string[];
}

export interface SkillWeight {
  competencyId: string;
  weight: number; // 1-10
  evidenceExpected: string[];
}

export interface RecommendedAction {
  title: string;
  actionType: "study" | "code_drill" | "project" | "paper" | "open_source" | "internship";
  priority: 1 | 2 | 3 | 4 | 5;
  reason: string;
}

export interface JobAnalysis {
  id: string;
  url?: string;
  company: string;
  roleTitle: string;
  department?: string;
  location?: string;
  recruitmentType: "campus" | "internship" | "experienced" | "unknown";
  graduationWindow?: string;
  degreeRequirement?: string;
  majorRequirement?: string;
  publishedAt?: string;
  analyzedAt: string;
  rawText: string;
  contentHash: string;
  eligibility: {
    graduationWindow?: string;
    degree?: string;
    major?: string;
    language?: string[];
  };
  requirements: JobRequirement[];
  skillWeights: SkillWeight[];
  nonTrainingBarriers: string[];
  recommendedActions: RecommendedAction[];
  sourceEvidence: string[];
  needsManualReview: boolean;
}

export interface TargetJobProfile {
  id: string;
  name: string;
  jobIds: string[];
  competencyWeights: Record<string, number>;
  targetDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GapReport {
  profileId?: string;
  jobId: string;
  company: string;
  roleTitle: string;
  matchScore: number; // 0-100
  covered: string[];
  partial: string[];
  gaps: string[];
  nonTrainingBarriers: string[];
  recommendedActions: RecommendedAction[];
  generatedAt: string;
}

export interface MarketSummary {
  totalJobs: number;
  generatedAt: string;
  topSkills: Array<{
    competencyId: string;
    label: string;
    frequency: number;
    avgWeight: number;
    strengthDistribution: Record<RequirementStrength, number>;
  }>;
  commonGaps: string[];
  threeMonthFocus: string[];
  sixMonthFocus: string[];
  twelveMonthFocus: string[];
}

// ── Obsidian 导出相关类型 ──

export type NoteVerificationStatus =
  | "ai_draft"
  | "user_reviewed"
  | "skeptic_checked"
  | "export_ready"
  | "exported";

export interface ObsidianExportMetadata {
  noteStatus: NoteVerificationStatus;
  track: string;
  difficulty: string;
  verificationStatus: string;
  sourceRefs: string[];
  prerequisites: string[];
  followUps: string[];
  masteryScore: number;
  lastReviewed: string;
}

export interface VaultKnowledgeChunk {
  id: string;
  vaultId: string;
  filePath: string;
  noteTitle: string;
  headingPath: string;
  content: string;
  tags: string[];
  frontmatter: Record<string, unknown>;
  links: string[];
  contentHash: string;
  modifiedAt: string;
  indexedAt: string;
  sourceType: "obsidian_note";
  trustLevel: "personal";
}

export interface TaskKnowledgeBinding {
  taskId: string;
  sourceRefs: string[];
  retrievalQuery: string;
  boundAt: string;
}

// ── 原有类型 ──

export interface StudyLog {
  id: string;
  date: string;
  title: string;
  category: string;
  content: string;
  latexCode?: string;
  summary?: string;
  studyHours: number;
  isLeetcode: boolean;
  logicCheckPassed?: boolean;
  /** Obsidian 导出状态 */
  exportStatus?: NoteVerificationStatus;
  /** 上次导出到 Obsidian 的时间 */
  lastExportedAt?: string;
  /** Obsidian 导出元数据 */
  exportMetadata?: ObsidianExportMetadata;
}

export interface LeetcodeTask {
  id: string;
  title: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  status: TaskStatus;
  note?: string;
  isMistake?: boolean;
  masteryScore?: number; // 0: unverified, 1: partial, 2: mastered
  weaknessReasons?: WeaknessReason[];
  passCriteria?: PassCriteria;
  masteryEvidence?: MasteryEvidence;
  interviewWeight?: 1 | 2 | 3 | 4 | 5;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  reviewSchedule?: ReviewSchedule;
  codeDrillPassed?: boolean;
  codeDrill?: CodeDrillDefinition;
  latestDiagnosis?: InterviewDiagnosis;
  tags?: string[];
  source?: string;
  sourceRefs?: string[];
  sourceBindings?: TaskSourceBinding[];
}

export interface TheoryTask {
  id: string;
  type?: "theory";
  title: string;
  category: string;
  status: TaskStatus;
  note?: string;
  isMistake?: boolean;
  masteryScore?: number; // 0: unverified, 1: partial, 2: mastered
  weaknessReasons?: WeaknessReason[];
  passCriteria?: PassCriteria;
  masteryEvidence?: MasteryEvidence;
  interviewWeight?: 1 | 2 | 3 | 4 | 5;
  priority?: "P0" | "P1" | "P2";
  difficulty?: "Easy" | "Medium" | "Hard";
  competencyId?: string;
  hotspotTags?: string[];
  module?: string;
  subtopics?: string[];
  derivationTargets?: string[];
  comparisonTargets?: string[];
  codeDrills?: string[];
  interviewHooks?: Array<{
    level: 1 | 2 | 3;
    question: string;
    focus: "concept" | "derivation" | "implementation" | "comparison" | "engineering";
  }>;
  verificationStatus?: "needs_review" | "partially_verified" | "verified";
  lastReviewedAt?: string;
  nextReviewAt?: string;
  reviewSchedule?: ReviewSchedule;
  dateAdded?: string;
  codeDrillPassed?: boolean;
  codeDrill?: CodeDrillDefinition;
  projectDefensePassed?: boolean;
  latestDiagnosis?: InterviewDiagnosis;
  tags?: string[];
  track?: string;
  source?: string;
  sourceUrl?: string;
  sourceRefs?: string[];
  sourceBindings?: TaskSourceBinding[];
}

export interface WeeklyPlan {
  week: number;
  title: string;
  leetcodeTasks: string[];
  theoryTasks: string[];
  tips: string;
}

export interface StudyPlan {
  weeks: WeeklyPlan[];
  overallStrategy: string;
  durationDays: number;
  dailyHours: number;
  createdDate: string;
  language?: "zh-CN";
}

export interface DailyLoop {
  date: string;
  leetcode: number;
  theory: number;
  mock: number;
  latex: number;
}

export interface AppSettings {
  darkMode: boolean;
  defaultStudyHours: number;
  targetRole: string;
}

export interface AnalyticsReport {
  leetcodeTotal: number;
  theoryCompleted: number;
  theoryTotal: number;
  totalStudyHours: number;
  weeklyHours: { week: string; hours: number }[];
  categoryDistribution: { name: string; value: number }[];
}
