import assert from "node:assert/strict";
import { searchKnowledgeChunks } from "../../server/knowledge/knowledgeStore";
import { applySourceBindings, buildUnifiedTheoryCatalog } from "../../src/sourceBindings";
import { TheoryTask } from "../../src/types";
import { SUPPLEMENTAL_CORE_TASKS, SUPPLEMENTAL_SOURCES } from "../../src/data/supplementalSources";

const attentionTask: TheoryTask = {
  id: "th-mha",
  title: "多头注意力 MHA、MQA、GQA 与 MLA 对比",
  category: "Transformer 架构",
  status: "Todo",
};

const bound = applySourceBindings(attentionTask);
assert.equal(bound.interviewWeight, 4, "title-matched hotspot coverage should raise the task without claiming an exact source hit");
assert.ok(bound.sourceBindings?.some((binding) => binding.sourceRole === "foundation"));
assert.ok(bound.sourceBindings?.some((binding) => binding.refId === "junvate-architecture-attention"));

const chunks = searchKnowledgeChunks({
  query: "MHA MQA GQA MLA",
  sourceRefs: ["junvate-architecture-attention"],
  limit: 4,
});
assert.equal(chunks[0]?.id, "junvate-architecture-attention");
assert.equal(chunks[0]?.sourceRole, "interview_hotspot");
assert.equal(chunks[0]?.verified, false, "hotspot outline must not masquerade as verified fact");

const unified = buildUnifiedTheoryCatalog(
  [
    attentionTask,
    { id: "th-attention", title: "自注意力缩放因子推导", category: "Transformer 架构", status: "Todo" },
    { id: "th-kv-cache", title: "KV Cache 显存计算与 PagedAttention", category: "LLM 推理优化", status: "Todo" },
  ],
  [
    { id: "lin-mqa-gqa", title: "MQA vs GQA vs MHA", category: "LLM 推理优化", status: "Todo" },
    { id: "lin-kvcache-calc", title: "KV Cache 显存精确计算", category: "LLM 推理优化", status: "Todo" },
    { id: "aig-attn-why", title: "为什么使用点积注意力", category: "Transformer 架构", status: "Todo" },
  ],
);
assert.equal(unified.length, 3, "aliased source topics must not create duplicate tasks");
assert.ok(unified.find((task) => task.id === "th-mha")?.sourceBindings?.some((binding) => binding.sourceTopicId === "lin-mqa-gqa"));
assert.ok(unified.find((task) => task.id === "th-kv-cache")?.sourceBindings?.some((binding) => binding.sourceTopicId === "lin-kvcache-calc"));
assert.equal(unified.find((task) => task.id === "th-mha")?.interviewWeight, 4, "foundation bindings must not masquerade as fresh hotspot evidence");
assert.equal(unified.find((task) => task.id === "th-attention")?.interviewWeight, 5, "an exact Junvate topic hit should receive maximum interview weight");

assert.equal(SUPPLEMENTAL_SOURCES.length, 10, "the curated GitHub source set must stay intentionally small");
assert.equal(SUPPLEMENTAL_CORE_TASKS.length, 7, "sources must strengthen existing tasks instead of becoming ten duplicate courses");
assert.equal(new Set(SUPPLEMENTAL_CORE_TASKS.map((task) => task.id)).size, 7, "supplemental task IDs must remain stable and unique");
const computeTask = applySourceBindings(SUPPLEMENTAL_CORE_TASKS.find((task) => task.id === "core-compute-systems")!);
assert.deepEqual(computeTask.sourceBindings?.map((binding) => binding.sourceId), ["gpu_puzzles", "pytorch_official_tutorials"], "explicit core-task bindings must not be polluted by legacy keyword rules");
const ragTask = applySourceBindings({ id: "gm-rag-chunk", title: "RAG Chunking 策略", category: "RAG 与向量数据库", status: "Todo" });
assert.ok(ragTask.sourceBindings?.some((binding) => binding.sourceId === "rag_from_scratch" && binding.sourceRole === "engineering_practice"));
const observabilityTask = applySourceBindings({ id: "gm-agent-eval", title: "Agent 评测体系与 Trace", category: "RAG 与向量数据库", status: "Todo" });
assert.ok(observabilityTask.sourceBindings?.some((binding) => binding.sourceId === "langfuse" && binding.refId === "langfuse-observability"));

console.log("source-binding.eval passed");
