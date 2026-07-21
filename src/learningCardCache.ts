import { StudyMaterial, TeachingDepth } from "./types";

export const LEARNING_CARD_SCHEMA_VERSION = 3;
export const LEARNING_CARD_PROMPT_VERSION = "beginner-v3";
export const LEARNING_CARD_KNOWLEDGE_VERSION = "2026.07.11-github-sources-v1";
export const LEARNING_CARD_CACHE_PREFIX = "study_material:";

export function getLearningCardCacheKey(input: { taskId: string; taskType: StudyMaterial["type"]; teachingDepth?: TeachingDepth }) {
  return [
    LEARNING_CARD_CACHE_PREFIX,
    input.taskId,
    input.taskType,
    input.teachingDepth || "beginner",
    `v${LEARNING_CARD_SCHEMA_VERSION}`,
    LEARNING_CARD_PROMPT_VERSION,
    LEARNING_CARD_KNOWLEDGE_VERSION,
  ].join(":");
}

export function isCurrentLearningCard(value: unknown, input?: { taskId: string; taskType: StudyMaterial["type"]; teachingDepth?: TeachingDepth }): value is StudyMaterial {
  if (!value || typeof value !== "object") return false;
  const material = value as Partial<StudyMaterial>;
  if (material.schemaVersion !== LEARNING_CARD_SCHEMA_VERSION || material.promptVersion !== LEARNING_CARD_PROMPT_VERSION) return false;
  if (!input) return true;
  return material.taskId === input.taskId && material.type === input.taskType && material.teachingDepth === (input.teachingDepth || "beginner");
}

export function getLearningCardCacheKeys() {
  return Object.keys(localStorage).filter((key) => key.startsWith(LEARNING_CARD_CACHE_PREFIX));
}

export function clearLearningCardCache(mode: "all" | "legacy" = "all") {
  const keys = getLearningCardCacheKeys();
  const removed = keys.filter((key) => {
    if (mode === "all") return true;
    try {
      return !isCurrentLearningCard(JSON.parse(localStorage.getItem(key) || "null"));
    } catch {
      return true;
    }
  });
  removed.forEach((key) => localStorage.removeItem(key));
  return removed.length;
}
