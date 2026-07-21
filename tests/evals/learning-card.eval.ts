import assert from "node:assert/strict";
import { getLearningCardCacheKey, isCurrentLearningCard, LEARNING_CARD_PROMPT_VERSION, LEARNING_CARD_SCHEMA_VERSION } from "../../src/learningCardCache";
import { UNIFIED_THEORY_CATALOG } from "../../src/theoryCatalog";
import { ML_FOUNDATION_INTERVIEW_POINT_COUNT, ML_FOUNDATION_TASKS } from "../../src/data/mlFoundationTopics";

const key = getLearningCardCacheKey({ taskId: "th-attention", taskType: "theory", teachingDepth: "beginner" });
assert.match(key, /th-attention:theory:beginner:v3:beginner-v3:/);

const current = {
  schemaVersion: LEARNING_CARD_SCHEMA_VERSION,
  promptVersion: LEARNING_CARD_PROMPT_VERSION,
  taskId: "th-attention",
  type: "theory",
  teachingDepth: "beginner",
};
assert.equal(isCurrentLearningCard(current, { taskId: "th-attention", taskType: "theory", teachingDepth: "beginner" }), true);
assert.equal(isCurrentLearningCard({ ...current, schemaVersion: 2 }), false, "v2 cards must be invalidated");
assert.equal(isCurrentLearningCard({ ...current, promptVersion: "gm-v4" }), false, "old prompt cards must be invalidated");
assert.equal(isCurrentLearningCard({ ...current, teachingDepth: "advanced" }, { taskId: "th-attention", taskType: "theory", teachingDepth: "beginner" }), false);
assert.equal(UNIFIED_THEORY_CATALOG.find((task) => task.id === "gm-vllm-deploy")?.track, "project_drill", "project track must survive catalog flattening");
assert.equal(ML_FOUNDATION_TASKS.length, 16, "ML foundations must remain a compact 16-topic track");
assert.ok(ML_FOUNDATION_INTERVIEW_POINT_COUNT >= 70, "ML foundations must cover the full interview outline without flattening it into tasks");
assert.equal(new Set(ML_FOUNDATION_TASKS.map((task) => task.id)).size, 16, "ML foundation task IDs must remain stable and unique");
for (const task of ML_FOUNDATION_TASKS) {
  assert.equal(task.track, "ml_foundations");
  assert.ok((task.subtopics?.length || 0) >= 4, `${task.id}: expected detailed subtopics`);
  assert.deepEqual(task.interviewHooks?.map((hook) => hook.level), [1, 2, 3], `${task.id}: expected Level 1/2/3 hooks`);
  assert.ok(task.sourceRefs?.includes("uploaded-ml-outline"), `${task.id}: expected the T1 review outline binding`);
  assert.ok(task.sourceBindings?.some((binding) => binding.sourceRole === "review_outline" && binding.trustLevel === 1), `${task.id}: outline must not be treated as verified evidence`);
}
assert.equal(UNIFIED_THEORY_CATALOG.filter((task) => task.track === "ml_foundations").length, 16, "catalog merge must preserve all ML foundation tasks");

console.log("learning-card.eval passed");
