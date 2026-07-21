import {
  InterviewDiagnosis,
  LeetcodeTask,
  MasteryEvidence,
  PassCriteria,
  StudyLog,
  TheoryTask,
} from "./types";
import { getLocalDateString } from "./utils/date";

export const MASTERY_SCORE_THRESHOLD = 80;
export const DELAYED_REVIEW_DAYS = 7;
export const EVALUATOR_VERSION = "state-engine-v1";
export const PROMPT_VERSION = "gm-v4";

type TrainingTask = LeetcodeTask | TheoryTask;

const allCriteria = (criteria?: PassCriteria): string[] =>
  criteria
    ? [
        ...criteria.mustExplain,
        ...criteria.mustDerive,
        ...criteria.mustCompare,
        ...(criteria.mustImplement || []),
        ...criteria.mustDiscussTradeoff,
      ]
    : [];

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export function passCriteriaSatisfied(diagnosis: InterviewDiagnosis, criteria?: PassCriteria): boolean {
  const required = allCriteria(criteria);
  if (required.length === 0) return false;
  const results = new Map(diagnosis.passCriteriaResults.map((item) => [normalize(item.criterion), item.passed]));
  return required.every((criterion) => results.get(normalize(criterion)) === true);
}

export function hasPassedLatex(logs: StudyLog[], task: TrainingTask): boolean {
  return logs.some(
    (log) =>
      (log.title.includes(task.title) || task.title.includes(log.title)) &&
      Boolean(log.latexCode?.trim()) &&
      log.logicCheckPassed === true,
  );
}

export function delayedReviewSatisfied(previous: MasteryEvidence | undefined, now = new Date()): boolean {
  if (!previous?.evaluatedAt || !previous.evidence.level3InterviewPassed) return false;
  const elapsed = now.getTime() - new Date(previous.evaluatedAt).getTime();
  return elapsed >= DELAYED_REVIEW_DAYS * 24 * 60 * 60 * 1000;
}

export function buildMasteryEvidence(args: {
  task: TrainingTask;
  diagnosis: InterviewDiagnosis;
  logs: StudyLog[];
  now?: Date;
}): MasteryEvidence {
  const { task, diagnosis, logs, now = new Date() } = args;
  const criteriaPassed = passCriteriaSatisfied(diagnosis, task.passCriteria);
  const latexDerivationPassed = hasPassedLatex(logs, task);
  const level3InterviewPassed = diagnosis.result === "pass" && diagnosis.levelReached === 3 && criteriaPassed;
  const delayedReviewPassed = level3InterviewPassed && delayedReviewSatisfied(task.masteryEvidence, now);
  const trustedEvaluationPassed = diagnosis.referenceTrustSatisfied === true;
  const requiresCode = Boolean(task.passCriteria?.mustImplement?.length);
  const requiresProjectDefense = "track" in task && task.track === "project_drill";
  const scoresPassed = Object.values(diagnosis.scores).every((score) => score >= MASTERY_SCORE_THRESHOLD);
  const codeDrillPassed = !requiresCode || task.codeDrillPassed === true;
  const currentProjectDefensePassed = diagnosis.result === "pass" && diagnosis.levelReached === 3;
  const projectDefensePassed = !requiresProjectDefense || task.projectDefensePassed === true || currentProjectDefensePassed;
  const passed =
    latexDerivationPassed &&
    level3InterviewPassed &&
    delayedReviewPassed &&
    codeDrillPassed &&
    projectDefensePassed &&
    trustedEvaluationPassed &&
    scoresPassed &&
    diagnosis.criticalFlaws.length === 0;

  return {
    taskId: task.id,
    taskTitle: task.title,
    evidence: {
      latexDerivationPassed,
      level3InterviewPassed,
      codeDrillPassed: requiresCode ? task.codeDrillPassed === true : undefined,
      projectDefensePassed: requiresProjectDefense ? projectDefensePassed : undefined,
      delayedReviewPassed,
      trustedEvaluationPassed,
    },
    scores: diagnosis.scores,
    criticalFlaws: diagnosis.criticalFlaws,
    evaluatedAt: now.toISOString(),
    evaluatorVersion: EVALUATOR_VERSION,
    promptVersion: PROMPT_VERSION,
    passed,
  };
}

export function applyDiagnosis<T extends TrainingTask>(
  task: T,
  diagnosis: InterviewDiagnosis,
  logs: StudyLog[],
  now = new Date(),
): T {
  const masteryEvidence = buildMasteryEvidence({ task, diagnosis, logs, now });
  const failed = diagnosis.result !== "pass" || diagnosis.shouldDemoteTask || diagnosis.criticalFlaws.length > 0;
  const delayedReviewDate = new Date(now);
  delayedReviewDate.setDate(delayedReviewDate.getDate() + DELAYED_REVIEW_DAYS);

  return {
    ...task,
    status: masteryEvidence.passed ? "Mastered" : failed ? "Reviewing" : "ReadyForExam",
    masteryScore: masteryEvidence.passed ? 2 : diagnosis.result === "pass" ? 1 : 0,
    isMistake: failed,
    weaknessReasons: diagnosis.weaknessReasons,
    latestDiagnosis: diagnosis,
    masteryEvidence,
    nextReviewAt: masteryEvidence.evidence.level3InterviewPassed && !masteryEvidence.evidence.delayedReviewPassed
      ? getLocalDateString(delayedReviewDate)
      : task.nextReviewAt,
    ...(requiresProjectTask(task) && diagnosis.result === "pass" && diagnosis.levelReached === 3
      ? { projectDefensePassed: true }
      : {}),
  };
}

function requiresProjectTask(task: TrainingTask): task is TheoryTask {
  return "track" in task && task.track === "project_drill";
}
