import assert from "node:assert/strict";
import { searchKnowledgeChunks } from "../../server/knowledge/knowledgeStore";
import { goldenCases } from "./goldenCases";

for (const testCase of goldenCases) {
  const chunks = searchKnowledgeChunks({
    query: `${testCase.input.title} ${testCase.input.tags.join(" ")}`,
    tags: testCase.input.tags,
    track: testCase.input.track,
    limit: 8,
  });

  assert.ok(chunks.length >= testCase.evaluatorRubric.minCitations, `${testCase.id}: expected enough citations`);
  const joined = chunks.map((chunk) => `${chunk.title} ${chunk.section} ${chunk.content}`).join("\n").toLowerCase();
  for (const fact of testCase.expectedFacts) {
    assert.ok(joined.includes(fact.toLowerCase()), `${testCase.id}: missing expected fact ${fact}`);
  }
  for (const claim of testCase.forbiddenClaims) {
    assert.ok(!joined.includes(claim.toLowerCase()), `${testCase.id}: contains forbidden claim ${claim}`);
  }
  if (testCase.id === "ml-svm-selection") {
    const official = chunks.find((chunk) => chunk.id === "sklearn-svm");
    const outline = chunks.find((chunk) => chunk.id === "uploaded-ml-outline");
    assert.equal(official?.trustLevel, 4, "SVM facts must include the verified T4 official reference");
    assert.equal(official?.verified, true);
    assert.equal(outline?.trustLevel, 1, "the uploaded outline must remain T1");
    assert.equal(outline?.verified, false);
    assert.equal(outline?.sourceRole, "review_outline");
  }
}

const boundSvmChunks = searchKnowledgeChunks({
  query: "SVM",
  sourceRefs: ["uploaded-ml-outline", "sklearn-svm"],
  tags: ["SVM"],
  track: "ml_foundations",
  limit: 8,
  onlyBoundSources: true,
});
assert.deepEqual(boundSvmChunks.map((chunk) => chunk.id), ["uploaded-ml-outline", "sklearn-svm"], "bound learning-card retrieval must not add unrelated sources");

console.log(`retrieval.eval passed (${goldenCases.length} cases)`);
